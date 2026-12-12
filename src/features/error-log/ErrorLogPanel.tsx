'use client';

import { useErrorLogStore, LogEntry } from '@/stores/errorLogStore';
import { useCpuStore } from '@/stores/cpuStore';
import { ScrollRegion } from '@/components/ui/ScrollRegion';
import { Trash2, AlertCircle, Info } from 'lucide-react';

export function ErrorLogPanel() {
  const { entries, clear } = useErrorLogStore();
  const executingLineCallback = useCpuStore((state) => state.executingLineCallback);

  const handleRowClick = (entry: LogEntry) => {
    if (entry.line && executingLineCallback) {
      executingLineCallback(entry.line);
    }
  };

  return (
    <div className="flex flex-col h-full w-full font-sans select-none">
      {/* Header Toolbar */}
      <div className="flex items-center justify-between px-4 py-2 border-b border-[var(--border-subtle)] bg-[var(--bg-panel-raised)]/40 flex-none">
        <span className="text-xs font-medium text-[var(--text-secondary)]">
          Console output ({entries.length})
        </span>
        {entries.length > 0 && (
          <button
            onClick={() => clear()}
            className="text-xs font-medium text-[var(--text-secondary)] hover:text-[var(--chip-rose-bg)] transition-colors flex items-center gap-1.5 px-2 py-1 rounded-[var(--radius-sm)] hover:bg-[var(--bg-panel-hover)] cursor-pointer whitespace-nowrap"
            title="Clear console output"
          >
            <Trash2 className="w-3.5 h-3.5" />
            <span>Clear</span>
          </button>
        )}
      </div>

      {/* Log Entry Rows */}
      <div className="flex-1 min-h-0">
        <ScrollRegion className="h-full">
          {entries.length === 0 ? (
            <div className="h-full p-6 flex items-center justify-center text-center">
              <p className="text-sm text-[var(--text-secondary)]">
                Console ready. Assemble and run a program to view output or errors.
              </p>
            </div>
          ) : (
            <div className="divide-y divide-[var(--border-subtle)]">
              {entries.map((entry) => {
                const isError = entry.severity === 'error';

                return (
                  <div
                    key={entry.id}
                    onClick={() => handleRowClick(entry)}
                    className={`flex items-start gap-3 px-4 py-3 transition-colors ${
                      entry.line ? 'cursor-pointer hover:bg-[var(--bg-panel-raised)]/60' : ''
                    } ${
                      isError
                        ? 'border-l-2 border-l-[var(--chip-rose-bg)] bg-[var(--chip-rose-bg)]/5'
                        : 'border-l-2 border-l-transparent'
                    }`}
                  >
                    <div className="mt-0.5 flex-none">
                      {isError ? (
                        <AlertCircle className="w-4 h-4 text-[var(--chip-rose-bg)]" />
                      ) : (
                        <Info className="w-4 h-4 text-[var(--syntax-opcode)]" />
                      )}
                    </div>

                    <div className="flex-1 min-w-0 space-y-1">
                      <div className="flex items-center gap-2.5 text-xs">
                        <span
                          className={`font-semibold ${
                            isError ? 'text-[var(--chip-rose-bg)]' : 'text-[var(--syntax-opcode)]'
                          }`}
                        >
                          {isError ? 'Error' : 'Info'}
                        </span>
                        <span className="text-[var(--text-muted)] capitalize">
                          {entry.source}
                        </span>
                        {entry.line && (
                          <span className="font-mono font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)] underline decoration-[var(--border-strong)] underline-offset-2">
                            Line {entry.line}
                          </span>
                        )}
                      </div>
                      <p className="font-mono text-sm text-[var(--text-primary)] leading-relaxed break-words">
                        {entry.message}
                      </p>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </ScrollRegion>
      </div>
    </div>
  );
}
