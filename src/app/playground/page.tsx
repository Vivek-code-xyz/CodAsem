'use client';

import { useEffect, useState, useCallback, useSyncExternalStore } from 'react';
import { TopBar } from '@/components/ui/TopBar';
import { Sidebar } from '@/components/ui/Sidebar';
import { DeleteFileModal } from '@/components/ui/DeleteFileModal';
import { NewFileModal } from '@/components/ui/NewFileModal';
import { PopoutModal } from '@/components/ui/PopoutModal';
import { TabBar } from '@/features/file-tabs/TabBar';
import { AssemblyEditor } from '@/features/editor/AssemblyEditor';
import { EmptyEditorState } from '@/features/editor/EmptyEditorState';
import { BottomDock } from '@/features/dock/BottomDock';
import { RightInspectorPanel, RightPanelTab } from '@/features/right-panel/RightInspectorPanel';
import { DraggableSplitter } from '@/components/ui/DraggableSplitter';
import { PortOverlayContainer } from '@/features/io-ports/PortOverlayContainer';
import { useFilesStore } from '@/stores/filesStore';
import { useUIStore } from '@/stores/uiStore';

import { useCpuStore } from '@/stores/cpuStore';
import { useErrorLogStore } from '@/stores/errorLogStore';
import { assembleAndOpenSetup } from '@/features/execution/ExecutionControls';
import { saveFileStorage } from '@/lib/storage/fileStorage';
import { ManualModal } from '@/components/ui/ManualModal';
import { MemorySetupModal } from '@/features/memory/MemorySetupModal';

const LAYOUT_STORAGE_KEY = '8085_layout_sizes';

interface LayoutSizes {
  sidebarWidth: number;
  rightPanelWidth: number;
  bottomHeight: number;
  isBottomCollapsed: boolean;
  isRightCollapsed: boolean;
}

const DEFAULT_LAYOUT: LayoutSizes = {
  sidebarWidth: 240,
  rightPanelWidth: 380,
  bottomHeight: 230,
  isBottomCollapsed: false,
  isRightCollapsed: false,
};

let cachedLayout: LayoutSizes | null = null;
const layoutListeners = new Set<() => void>();

function readLayoutFromStorage(): LayoutSizes {
  if (typeof window === 'undefined') return DEFAULT_LAYOUT;
  try {
    const saved = localStorage.getItem(LAYOUT_STORAGE_KEY);
    if (!saved) return DEFAULT_LAYOUT;
    const parsed = JSON.parse(saved) as Partial<LayoutSizes>;
    return {
      sidebarWidth:
        parsed.sidebarWidth && parsed.sidebarWidth >= 160 && parsed.sidebarWidth <= 500
          ? parsed.sidebarWidth
          : DEFAULT_LAYOUT.sidebarWidth,
      rightPanelWidth:
        parsed.rightPanelWidth && parsed.rightPanelWidth >= 260 && parsed.rightPanelWidth <= 700
          ? parsed.rightPanelWidth
          : DEFAULT_LAYOUT.rightPanelWidth,
      bottomHeight:
        parsed.bottomHeight && parsed.bottomHeight >= 80 && parsed.bottomHeight <= 600
          ? parsed.bottomHeight
          : DEFAULT_LAYOUT.bottomHeight,
      isBottomCollapsed:
        typeof parsed.isBottomCollapsed === 'boolean'
          ? parsed.isBottomCollapsed
          : DEFAULT_LAYOUT.isBottomCollapsed,
      isRightCollapsed:
        typeof parsed.isRightCollapsed === 'boolean'
          ? parsed.isRightCollapsed
          : DEFAULT_LAYOUT.isRightCollapsed,
    };
  } catch {
    return DEFAULT_LAYOUT;
  }
}

function getClientLayoutSnapshot(): LayoutSizes {
  if (!cachedLayout) {
    cachedLayout = readLayoutFromStorage();
  }
  return cachedLayout;
}

function getServerLayoutSnapshot(): LayoutSizes {
  return DEFAULT_LAYOUT;
}

function subscribeLayout(listener: () => void): () => void {
  layoutListeners.add(listener);
  return () => layoutListeners.delete(listener);
}

function updateLayout(updater: (prev: LayoutSizes) => LayoutSizes, persist = true): void {
  const next = updater(getClientLayoutSnapshot());
  cachedLayout = next;
  if (persist && typeof window !== 'undefined') {
    try {
      localStorage.setItem(LAYOUT_STORAGE_KEY, JSON.stringify(next));
    } catch {
      // Safe fallback
    }
  }
  layoutListeners.forEach((l) => l());
}

export default function Home() {
  const { isHydrated, openTabIds, activeTabId, hydrateFilesStore } = useFilesStore();
  const { isSidebarOpen, activeModal, openModal, closeModal, openNewFileModal } = useUIStore();

  // Tab State for Right Panel (CPU & Flags vs Memory)
  const [rightTab, setRightTab] = useState<RightPanelTab>('cpu');

  // Resizable Layout Dimensions (SSR-safe via useSyncExternalStore)
  const { sidebarWidth, rightPanelWidth, bottomHeight, isBottomCollapsed, isRightCollapsed } =
    useSyncExternalStore(subscribeLayout, getClientLayoutSnapshot, getServerLayoutSnapshot);

  // Hydrate files store on mount
  useEffect(() => {
    hydrateFilesStore();
  }, [hydrateFilesStore]);

  // Keep per-file Console, Snapshot, and CPU state isolated per active tab
  useEffect(() => {
    useErrorLogStore.getState().setActiveFile(activeTabId);
    useCpuStore.getState().setActiveFile(activeTabId);
  }, [activeTabId]);

  const persistLatestLayout = useCallback(() => {
    if (typeof window === 'undefined') return;
    try {
      localStorage.setItem(LAYOUT_STORAGE_KEY, JSON.stringify(getClientLayoutSnapshot()));
    } catch {
      // Safe fallback
    }
  }, []);

  // Drag Handlers (functional updaters avoid stale closure jitter; persisted on drag end)
  const handleSidebarDrag = useCallback((delta: number) => {
    updateLayout(
      (prev) => ({
        ...prev,
        sidebarWidth: Math.max(160, Math.min(480, prev.sidebarWidth + delta)),
      }),
      false
    );
  }, []);

  const handleSidebarReset = useCallback(() => {
    updateLayout((prev) => ({ ...prev, sidebarWidth: DEFAULT_LAYOUT.sidebarWidth }));
  }, []);

  const handleRightPanelDrag = useCallback((delta: number) => {
    updateLayout(
      (prev) => ({
        ...prev,
        rightPanelWidth: Math.max(260, Math.min(680, prev.rightPanelWidth - delta)),
      }),
      false
    );
  }, []);

  const handleToggleRightCollapse = useCallback(() => {
    updateLayout((prev) => ({ ...prev, isRightCollapsed: !prev.isRightCollapsed }));
  }, []);

  const handleBottomDrag = useCallback((delta: number) => {
    const maxH = typeof window !== 'undefined' ? Math.floor(window.innerHeight * 0.75) : 600;
    updateLayout(
      (prev) => ({
        ...prev,
        isBottomCollapsed: false,
        bottomHeight: Math.max(80, Math.min(maxH, prev.bottomHeight - delta)),
      }),
      false
    );
  }, []);

  const handleToggleBottomCollapse = useCallback(() => {
    updateLayout((prev) => ({ ...prev, isBottomCollapsed: !prev.isBottomCollapsed }));
  }, []);

  // Global Keyboard Shortcuts (F5/Ctrl+Enter = Run, F10 = Step, Ctrl+R = Reset, Ctrl+N = New, Ctrl+S = Save, Esc = Close Modal)
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      // 1. Close Modals on Escape
      if (e.key === 'Escape') {
        if (activeModal) {
          e.preventDefault();
          closeModal();
        }
        return;
      }

      // 2. F5 or Ctrl+Enter: Assemble & Run
      if (e.key === 'F5' || ((e.ctrlKey || e.metaKey) && e.key === 'Enter')) {
        e.preventDefault();
        const state = useCpuStore.getState();
        const activeFile = activeTabId ? useFilesStore.getState().files[activeTabId] : null;

        if (state.isAssembled && !state.halted) {
          if (state.isRunning) {
            state.pause();
          } else {
            state.run();
          }
        } else if (activeFile) {
          assembleAndOpenSetup(activeFile.content);
        }
        return;
      }

      // 3. F10: Step 1 instruction
      if (e.key === 'F10') {
        e.preventDefault();
        const state = useCpuStore.getState();
        if (state.isAssembled && !state.halted && !state.isRunning) {
          state.stepOnce();
        }
        return;
      }

      // 4. Ctrl + R: Reset CPU State
      if ((e.ctrlKey || e.metaKey) && (e.key === 'r' || e.key === 'R') && !e.shiftKey && !e.altKey) {
        e.preventDefault();
        useCpuStore.getState().reset();
        return;
      }

      // 5. Ctrl + N: Create New Assembly File
      if ((e.ctrlKey || e.metaKey) && (e.key === 'n' || e.key === 'N') && !e.shiftKey && !e.altKey) {
        e.preventDefault();
        openNewFileModal();
        return;
      }

      // 6. Ctrl + S: Save Active File immediately
      if ((e.ctrlKey || e.metaKey) && (e.key === 's' || e.key === 'S') && !e.shiftKey && !e.altKey) {
        e.preventDefault();
        const activeFile = activeTabId ? useFilesStore.getState().files[activeTabId] : null;
        if (activeFile && activeFile.isDirty) {
          saveFileStorage({ ...activeFile, isDirty: false });
          useFilesStore.setState((s) => ({
            files: { ...s.files, [activeFile.id]: { ...activeFile, isDirty: false } },
          }));
        }
        return;
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [activeTabId, activeModal, closeModal, openNewFileModal]);

  return (
    <div className="h-screen w-screen overflow-hidden bg-[var(--bg-base)] text-[var(--text-primary)] flex flex-col relative select-none">
      {/* Top Bar Header */}
      <TopBar />

      {/* Main Workspace Layout (Full Height VS Code / Antigravity Style Multi-Splitter Grid) */}
      <div className="flex-1 flex min-h-0 w-full overflow-hidden relative">
        {/* 1. Collapsible & Draggable Left Sidebar */}
        <Sidebar width={sidebarWidth} />
        {isSidebarOpen && (
          <DraggableSplitter
            direction="vertical"
            onDrag={handleSidebarDrag}
            onDragEnd={persistLatestLayout}
            onDoubleClick={handleSidebarReset}
            title="Drag to resize sidebar (double-click to reset)"
          />
        )}

        {/* 2. Center Work Area: Monaco Assembly Editor (Top) + Merged 4-Tab Bottom Dock (Bottom) */}
        <div className="flex-1 flex flex-col min-w-0 h-full overflow-hidden relative">
          {/* Top: Assembly Code Editor */}
          <div className="flex-1 min-h-0 flex flex-col bg-[var(--bg-panel)] overflow-hidden">
            {!isHydrated ? (
              <div className="h-full w-full bg-[var(--bg-panel)] flex items-center justify-center text-sm text-[var(--text-muted)] font-mono">
                Loading editor workspace...
              </div>
            ) : openTabIds.length === 0 ? (
              <EmptyEditorState />
            ) : (
              <div className="flex flex-col h-full w-full">
                <TabBar />
                <div className="flex-1 min-h-0">
                  <AssemblyEditor />
                </div>
              </div>
            )}
          </div>

          {/* Horizontal Splitter between Editor and Bottom Dock */}
          <DraggableSplitter
            direction="horizontal"
            onDrag={handleBottomDrag}
            onDragEnd={persistLatestLayout}
            onDoubleClick={handleToggleBottomCollapse}
            title="Drag to resize bottom panel (double-click to collapse/expand)"
          />

          {/* Bottom Dock: All 4 Sections Merged into Tabbed Drawer */}
          <BottomDock
            height={bottomHeight}
            isCollapsed={isBottomCollapsed}
            onToggleCollapse={handleToggleBottomCollapse}
            onSelectTab={() => {
              if (isBottomCollapsed) updateLayout((prev) => ({ ...prev, isBottomCollapsed: false }));
            }}
          />
        </div>

        {/* 3. Vertical Splitter between Center Work Area and Right Panel (Visible when expanded) */}
        {!isRightCollapsed && (
          <DraggableSplitter
            direction="vertical"
            onDrag={handleRightPanelDrag}
            onDragEnd={persistLatestLayout}
            onDoubleClick={handleToggleRightCollapse}
            title="Drag to resize right panel (double-click to collapse)"
          />
        )}

        {/* 4. Full-Height Right Side Panel (Collapsible to Slim Vertical Tab Strip) */}
        <RightInspectorPanel
          width={rightPanelWidth}
          isCollapsed={isRightCollapsed}
          activeTab={rightTab}
          onSelectTab={setRightTab}
          onToggleCollapse={handleToggleRightCollapse}
          onOpenPopout={() => openModal(rightTab === 'cpu' ? 'registers' : 'memory')}
        />
      </div>

      {/* Floating CRT Output Screens Overlay */}
      <PortOverlayContainer />

      {/* Popout Fullscreen Panel Modal */}
      <PopoutModal />

      {/* Warning Confirmation Modal for File Deletion */}
      <DeleteFileModal />

      {/* New File Creation Modal with Strict .asm Naming */}
      <NewFileModal />

      {/* 8085 Reference Manual & Keyboard Shortcuts Modal */}
      <ManualModal />

      {/* Pre-Execution Memory & Input Setup Modal */}
      <MemorySetupModal />
    </div>
  );
}
