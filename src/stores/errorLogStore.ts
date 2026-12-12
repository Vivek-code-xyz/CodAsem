import { create } from 'zustand';

export interface LogEntry {
  id: string;
  severity: 'error' | 'warning' | 'info';
  message: string;
  line?: number;
  source: 'assembler' | 'runtime';
}

export type NewLogEntry = Omit<LogEntry, 'id'>;

interface ErrorLogState {
  entries: LogEntry[];
  addEntries: (entries: NewLogEntry[]) => void;
  clear: (source?: 'assembler' | 'runtime') => void;
  clearBySource: (source: 'assembler' | 'runtime') => void;
}

export const useErrorLogStore = create<ErrorLogState>((set) => ({
  entries: [],

  addEntries: (newEntries) => {
    const formattedEntries: LogEntry[] = newEntries.map((e) => ({
      ...e,
      id: `log-${Date.now()}-${Math.random().toString(36).substring(2, 7)}`,
    }));

    set((state) => ({
      entries: [...state.entries, ...formattedEntries],
    }));
  },

  clear: (source) => {
    if (source) {
      set((state) => ({
        entries: state.entries.filter((e) => e.source !== source),
      }));
    } else {
      set({ entries: [] });
    }
  },

  clearBySource: (source) => {
    set((state) => ({
      entries: state.entries.filter((e) => e.source !== source),
    }));
  },
}));
