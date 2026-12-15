import { create } from 'zustand';

export interface LogEntry {
  id: string;
  severity: 'error' | 'warning' | 'info';
  message: string;
  line?: number;
  source: 'assembler' | 'runtime';
}

export type NewLogEntry = Omit<LogEntry, 'id'>;

const DEFAULT_FILE_KEY = '__global__';

interface ErrorLogState {
  activeFileId: string;
  entriesByFile: Record<string, LogEntry[]>;
  entries: LogEntry[];
  setActiveFile: (fileId: string | null) => void;
  addEntries: (entries: NewLogEntry[], fileId?: string) => void;
  clear: (source?: 'assembler' | 'runtime', fileId?: string) => void;
  clearBySource: (source: 'assembler' | 'runtime', fileId?: string) => void;
  removeFileLogs: (fileId: string) => void;
}

export const useErrorLogStore = create<ErrorLogState>((set) => ({
  activeFileId: DEFAULT_FILE_KEY,
  entriesByFile: {},
  entries: [],

  setActiveFile: (fileId) => {
    const key = fileId || DEFAULT_FILE_KEY;
    set((state) => ({
      activeFileId: key,
      entries: state.entriesByFile[key] ?? [],
    }));
  },

  addEntries: (newEntries, fileId) => {
    const formattedEntries: LogEntry[] = newEntries.map((e) => ({
      ...e,
      id: `log-${Date.now()}-${Math.random().toString(36).substring(2, 7)}`,
    }));

    set((state) => {
      const key = fileId || state.activeFileId || DEFAULT_FILE_KEY;
      const prevList = state.entriesByFile[key] ?? [];
      const nextList = [...prevList, ...formattedEntries];
      const nextByFile = { ...state.entriesByFile, [key]: nextList };

      return {
        entriesByFile: nextByFile,
        entries: key === state.activeFileId ? nextList : state.entries,
      };
    });
  },

  clear: (source, fileId) => {
    set((state) => {
      const key = fileId || state.activeFileId || DEFAULT_FILE_KEY;
      const prevList = state.entriesByFile[key] ?? [];
      const nextList = source ? prevList.filter((e) => e.source !== source) : [];
      const nextByFile = { ...state.entriesByFile, [key]: nextList };

      return {
        entriesByFile: nextByFile,
        entries: key === state.activeFileId ? nextList : state.entries,
      };
    });
  },

  clearBySource: (source, fileId) => {
    set((state) => {
      const key = fileId || state.activeFileId || DEFAULT_FILE_KEY;
      const prevList = state.entriesByFile[key] ?? [];
      const nextList = prevList.filter((e) => e.source !== source);
      const nextByFile = { ...state.entriesByFile, [key]: nextList };

      return {
        entriesByFile: nextByFile,
        entries: key === state.activeFileId ? nextList : state.entries,
      };
    });
  },

  removeFileLogs: (fileId) => {
    set((state) => {
      if (!(fileId in state.entriesByFile)) return state;
      const nextByFile = { ...state.entriesByFile };
      delete nextByFile[fileId];
      return {
        entriesByFile: nextByFile,
        entries: state.activeFileId === fileId ? [] : state.entries,
      };
    });
  },
}));
