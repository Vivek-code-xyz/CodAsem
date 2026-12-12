import { create } from 'zustand';

export const PAGE_SIZE = 2000; // Clean 2000-byte slice as specified in requirements

export type MemoryDisplayMode = 'HEX' | 'DEC';

interface MemoryUiState {
  pageStartAddress: number;
  highlightedAddress: number | null;
  displayMode: MemoryDisplayMode;

  /** Set memory page start address (aligned to 2000-byte boundary) */
  setPageStartAddress: (addr: number) => void;
  /** Navigate to next 2000-byte memory page */
  nextPage: () => void;
  /** Navigate to previous 2000-byte memory page */
  prevPage: () => void;
  /** Jump directly to page containing target address and highlight cell */
  jumpToAddress: (targetAddr: number) => void;
  /** Highlight specific memory address cell */
  setHighlightedAddress: (addr: number | null) => void;
  /** Set display mode ('HEX' | 'DEC') */
  setDisplayMode: (mode: MemoryDisplayMode) => void;
  /** Toggle between HEX and DEC memory value display modes */
  toggleDisplayMode: () => void;
}

const MAX_PAGE_START = Math.floor(65535 / PAGE_SIZE) * PAGE_SIZE; // 64000

/**
 * Helper to round address down to clean page boundary (nearest multiple of 2000)
 */
export function alignToPageBoundary(addr: number): number {
  const clamped = Math.max(0, Math.min(65535, addr & 0xffff));
  return Math.floor(clamped / PAGE_SIZE) * PAGE_SIZE;
}

export const useMemoryUiStore = create<MemoryUiState>((set, get) => ({
  pageStartAddress: 0x0000,
  highlightedAddress: null,
  displayMode: 'HEX',

  setPageStartAddress: (addr) => {
    set({ pageStartAddress: alignToPageBoundary(addr) });
  },

  nextPage: () => {
    set((state) => {
      const nextAddr = Math.min(MAX_PAGE_START, state.pageStartAddress + PAGE_SIZE);
      return { pageStartAddress: nextAddr };
    });
  },

  prevPage: () => {
    set((state) => {
      const prevAddr = Math.max(0, state.pageStartAddress - PAGE_SIZE);
      return { pageStartAddress: prevAddr };
    });
  },

  jumpToAddress: (targetAddr) => {
    const clamped = Math.max(0, Math.min(65535, targetAddr & 0xffff));
    const targetPageStart = alignToPageBoundary(clamped);
    set({
      pageStartAddress: targetPageStart,
      highlightedAddress: clamped,
    });
  },

  setHighlightedAddress: (addr) => {
    set({ highlightedAddress: addr !== null ? addr & 0xffff : null });
  },

  setDisplayMode: (mode) => set({ displayMode: mode }),

  toggleDisplayMode: () => {
    const current = get().displayMode;
    set({ displayMode: current === 'HEX' ? 'DEC' : 'HEX' });
  },
}));
