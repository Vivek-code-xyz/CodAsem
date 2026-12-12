import { create } from 'zustand';
import { AssembleResult } from '@/lib/emulator/assembler';

export type ThemeMode = 'light' | 'dark';
export type ModalType = 'memory' | 'console' | 'ports' | 'registers' | 'manual' | 'memory-setup' | 'stack' | 'snapshot' | null;

interface UIState {
  theme: ThemeMode;
  isSidebarOpen: boolean;
  activeModal: ModalType;
  fileToDeleteId: string | null;
  pendingAssembleResult: AssembleResult | null;
  isNewFileModalOpen: boolean;

  /** Set active application theme ('light' | 'dark') and persist to localStorage */
  setTheme: (theme: ThemeMode) => void;
  /** Toggle between light and dark theme modes */
  toggleTheme: () => void;
  /** Initialize theme mode and sidebar collapsed state from localStorage */
  initTheme: () => void;
  /** Toggle sidebar visibility state */
  toggleSidebar: () => void;
  /** Explicitly set sidebar open state */
  setSidebarOpen: (open: boolean) => void;
  /** Open popout modal window by view name */
  openModal: (modal: ModalType) => void;
  /** Close active popout modal window */
  closeModal: () => void;
  /** Set file ID pending deletion modal confirmation */
  setFileToDeleteId: (id: string | null) => void;
  /** Open Pre-Execution Memory Setup modal with assembled result */
  openMemorySetupModal: (result: AssembleResult) => void;
  /** Close Pre-Execution Memory Setup modal */
  closeMemorySetupModal: () => void;
  /** Open New File naming modal */
  openNewFileModal: () => void;
  /** Close New File naming modal */
  closeNewFileModal: () => void;
}

const STORAGE_KEY = '8085_theme';
const SIDEBAR_KEY = '8085_sidebar_open';

const applyThemeToDOM = (theme: ThemeMode) => {
  if (typeof document === 'undefined') return;
  const root = document.documentElement;
  if (theme === 'dark') {
    root.classList.add('dark');
  } else {
    root.classList.remove('dark');
  }
};

export const useUIStore = create<UIState>((set, get) => ({
  theme: 'dark',
  isSidebarOpen: true,
  activeModal: null,
  fileToDeleteId: null,
  pendingAssembleResult: null,
  isNewFileModalOpen: false,

  setTheme: (theme) => {
    applyThemeToDOM(theme);
    if (typeof window !== 'undefined') {
      try {
        localStorage.setItem(STORAGE_KEY, theme);
      } catch {
        // Safe fallback for quota or disabled storage
      }
    }
    set({ theme });
  },

  toggleTheme: () => {
    const currentTheme = get().theme;
    const nextTheme: ThemeMode = currentTheme === 'dark' ? 'light' : 'dark';
    get().setTheme(nextTheme);
  },

  initTheme: () => {
    if (typeof window === 'undefined') return;
    try {
      const stored = localStorage.getItem(STORAGE_KEY) as ThemeMode | null;
      if (stored === 'light' || stored === 'dark') {
        applyThemeToDOM(stored);
        set({ theme: stored });
      } else {
        const prefersDark = window.matchMedia('(prefers-color-scheme: dark)').matches;
        const initialTheme: ThemeMode = prefersDark ? 'dark' : 'light';
        applyThemeToDOM(initialTheme);
        set({ theme: initialTheme });
      }

      const storedSidebar = localStorage.getItem(SIDEBAR_KEY);
      if (storedSidebar !== null) {
        set({ isSidebarOpen: storedSidebar === 'true' });
      }
    } catch {
      applyThemeToDOM('dark');
      set({ theme: 'dark' });
    }
  },

  toggleSidebar: () => {
    const nextState = !get().isSidebarOpen;
    if (typeof window !== 'undefined') {
      try {
        localStorage.setItem(SIDEBAR_KEY, String(nextState));
      } catch {
        // Fallback
      }
    }
    set({ isSidebarOpen: nextState });
  },

  setSidebarOpen: (open) => {
    if (typeof window !== 'undefined') {
      try {
        localStorage.setItem(SIDEBAR_KEY, String(open));
      } catch {
        // Fallback
      }
    }
    set({ isSidebarOpen: open });
  },

  openModal: (modal) => set({ activeModal: modal }),
  closeModal: () => set({ activeModal: null }),
  setFileToDeleteId: (id) => set({ fileToDeleteId: id }),

  openMemorySetupModal: (result) => set({ activeModal: 'memory-setup', pendingAssembleResult: result }),
  closeMemorySetupModal: () => set({ activeModal: null, pendingAssembleResult: null }),

  openNewFileModal: () => set({ isNewFileModalOpen: true }),
  closeNewFileModal: () => set({ isNewFileModalOpen: false }),
}));
