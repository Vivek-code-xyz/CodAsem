import { create } from 'zustand';
import {
  saveFileStorage,
  deleteFileStorage,
  loadAllFilesStorage,
  saveTabsStateStorage,
  loadTabsStateStorage,
} from '@/lib/storage/fileStorage';

export interface CodeFile {
  id: string;
  name: string;
  content: string;
  isDirty: boolean;
}

interface FilesState {
  files: Record<string, CodeFile>;
  openTabIds: string[];
  activeTabId: string | null;
  isHydrated: boolean;

  // Actions
  /** Create a new code file with unique incremented filename and add to open tabs */
  createFile: (name?: string, content?: string) => string;
  /** Close specified tab and cancel any pending debounced saves */
  closeTab: (id: string) => void;
  /** Set active open editor tab */
  setActiveTab: (id: string | null) => void;
  /** Update file content and trigger debounced persist to IndexedDB */
  updateFileContent: (id: string, content: string) => void;
  /** Rename file and persist change */
  renameFile: (id: string, name: string) => void;
  /** Delete file from memory and IndexedDB storage */
  deleteFile: (id: string) => void;
  /** Hydrate files store from IndexedDB storage */
  hydrateFilesStore: () => Promise<void>;
  /** Download active file to disk as .asm file */
  exportActiveFile: () => void;
  /** Import external .asm file into workspace */
  importFile: (name: string, content: string) => string;
}

const DEFAULT_FILE_ID = 'file-main';
const DEFAULT_CONTENT = `; 8085 Assembly Code Example
ORG 0800H
MVI A, 05H
MVI B, 03H
ADD B
HLT
`;

const debounceTimers: Record<string, NodeJS.Timeout> = {};

export const useFilesStore = create<FilesState>((set, get) => ({
  files: {
    [DEFAULT_FILE_ID]: {
      id: DEFAULT_FILE_ID,
      name: 'main.asm',
      content: DEFAULT_CONTENT,
      isDirty: false,
    },
  },
  openTabIds: [DEFAULT_FILE_ID],
  activeTabId: DEFAULT_FILE_ID,
  isHydrated: false,

  hydrateFilesStore: async () => {
    try {
      const storedFiles = await loadAllFilesStorage();
      const tabsState = await loadTabsStateStorage();

      if (storedFiles.length > 0) {
        const fileMap: Record<string, CodeFile> = {};
        storedFiles.forEach((f) => {
          fileMap[f.id] = f;
        });

        const openTabIds = tabsState
          ? tabsState.openTabIds.filter((id) => !!fileMap[id])
          : [storedFiles[0]?.id ?? DEFAULT_FILE_ID].filter((id) => !!fileMap[id]);

        const activeTabId =
          tabsState?.activeTabId && openTabIds.includes(tabsState.activeTabId)
            ? tabsState.activeTabId
            : (openTabIds[0] ?? null);

        set({
          files: fileMap,
          openTabIds,
          activeTabId,
          isHydrated: true,
        });
      } else {
        // Save initial default file
        const defaultFile: CodeFile = {
          id: DEFAULT_FILE_ID,
          name: 'main.asm',
          content: DEFAULT_CONTENT,
          isDirty: false,
        };
        await saveFileStorage(defaultFile);
        await saveTabsStateStorage(DEFAULT_FILE_ID, [DEFAULT_FILE_ID]);
        set({ isHydrated: true });
      }
    } catch {
      set({ isHydrated: true });
    }
  },

  createFile: (rawName, content = '') => {
    const state = get();
    let fileName = rawName;
    if (!fileName || fileName === 'untitled.asm') {
      const existingNames = new Set(Object.values(state.files).map((f) => f.name.toLowerCase()));
      if (!existingNames.has('untitled.asm')) {
        fileName = 'untitled.asm';
      } else {
        let count = 2;
        while (existingNames.has(`untitled-${count}.asm`)) {
          count++;
        }
        fileName = `untitled-${count}.asm`;
      }
    }

    const id = `file-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`;
    const newFile: CodeFile = { id, name: fileName, content, isDirty: false };

    const updatedFiles = { ...state.files, [id]: newFile };
    const updatedOpenTabs = [...state.openTabIds, id];

    set({
      files: updatedFiles,
      openTabIds: updatedOpenTabs,
      activeTabId: id,
    });

    saveFileStorage(newFile);
    saveTabsStateStorage(id, updatedOpenTabs);

    return id;
  },

  closeTab: (id) => {
    if (debounceTimers[id]) {
      clearTimeout(debounceTimers[id]);
      delete debounceTimers[id];
    }
    const state = get();
    const closedIdx = state.openTabIds.indexOf(id);
    const openTabIds = state.openTabIds.filter((tabId) => tabId !== id);
    let activeTabId = state.activeTabId;

    if (activeTabId === id) {
      activeTabId =
        openTabIds.length > 0
          ? (openTabIds[Math.min(closedIdx, openTabIds.length - 1)] ?? null)
          : null;
    }

    set({ openTabIds, activeTabId });
    saveTabsStateStorage(activeTabId, openTabIds);
  },

  setActiveTab: (id) => {
    const state = get();
    if (id === null) {
      set({ activeTabId: null });
      saveTabsStateStorage(null, state.openTabIds);
      return;
    }
    if (!state.files[id]) return;
    const openTabIds = state.openTabIds.includes(id)
      ? state.openTabIds
      : [...state.openTabIds, id];
    set({ activeTabId: id, openTabIds });
    saveTabsStateStorage(id, openTabIds);
  },

  updateFileContent: (id, content) => {
    set((state) => {
      const file = state.files[id];
      if (!file) return state;
      const updatedFile = { ...file, content, isDirty: true };

      // Debounce saving to IndexedDB (~600ms) and clear isDirty in Zustand store
      if (debounceTimers[id]) clearTimeout(debounceTimers[id]);
      debounceTimers[id] = setTimeout(() => {
        const currentFile = get().files[id];
        if (currentFile) {
          saveFileStorage({ ...currentFile, isDirty: false });
          set((s) => {
            if (!s.files[id]) return s;
            return {
              files: {
                ...s.files,
                [id]: { ...s.files[id], isDirty: false },
              },
            };
          });
        }
        delete debounceTimers[id];
      }, 600);

      return {
        files: {
          ...state.files,
          [id]: updatedFile,
        },
      };
    });
  },

  renameFile: (id, name) => {
    set((state) => {
      const file = state.files[id];
      if (!file) return state;
      const updatedFile = { ...file, name };
      saveFileStorage(updatedFile);
      return {
        files: {
          ...state.files,
          [id]: updatedFile,
        },
      };
    });
  },

  deleteFile: (id) => {
    if (debounceTimers[id]) {
      clearTimeout(debounceTimers[id]);
      delete debounceTimers[id];
    }
    const state = get();
    const remainingFiles = { ...state.files };
    delete remainingFiles[id];
    const openTabIds = state.openTabIds.filter((tabId) => tabId !== id);
    let activeTabId = state.activeTabId;

    if (activeTabId === id) {
      activeTabId = openTabIds.length > 0 ? (openTabIds[openTabIds.length - 1] ?? null) : null;
    }

    set({ files: remainingFiles, openTabIds, activeTabId });
    deleteFileStorage(id);
    saveTabsStateStorage(activeTabId, openTabIds);

    // Clean up deleted file's isolated console, snapshot & memory setup
    import('./errorLogStore').then(({ useErrorLogStore }) => {
      useErrorLogStore.getState().removeFileLogs(id);
      useErrorLogStore.getState().setActiveFile(activeTabId);
    });
    import('./cpuStore').then(({ useCpuStore }) => {
      useCpuStore.getState().removeFileState(id);
      useCpuStore.getState().setActiveFile(activeTabId);
    });
  },

  exportActiveFile: () => {
    const state = get();
    if (!state.activeTabId) return;
    const file = state.files[state.activeTabId];
    if (!file) return;

    const blob = new Blob([file.content], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = file.name.endsWith('.asm') ? file.name : `${file.name}.asm`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    setTimeout(() => {
      URL.revokeObjectURL(url);
    }, 1000);
  },

  importFile: (name, content) => {
    return get().createFile(name, content);
  },
}));
