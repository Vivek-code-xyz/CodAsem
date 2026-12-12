'use client';

import { useUIStore } from '@/stores/uiStore';
import { FilePlus, BookOpen } from 'lucide-react';

export function EmptyEditorState() {
  const openNewFileModal = useUIStore((state) => state.openNewFileModal);
  const openModal = useUIStore((state) => state.openModal);

  return (
    <div className="h-full w-full bg-[var(--bg-panel)] flex flex-col items-center justify-center p-8 text-center select-none font-sans">
      <div className="max-w-sm w-full space-y-5">
        <div className="space-y-1.5">
          <h3 className="text-lg font-semibold text-[var(--text-primary)]">
            No file open
          </h3>
          <p className="text-sm text-[var(--text-secondary)] leading-relaxed">
            Create a new 8085 assembly file or select one from Explorer to start coding.
          </p>
        </div>

        <div className="flex items-center justify-center gap-2.5">
          <button
            onClick={openNewFileModal}
            className="px-4 py-2 rounded-[var(--radius-sm)] bg-[var(--accent)] hover:bg-[var(--accent-hover)] text-white text-sm font-medium transition-colors flex items-center gap-2 cursor-pointer"
          >
            <FilePlus className="w-4 h-4" />
            <span>New file</span>
          </button>

          <button
            onClick={() => openModal('manual')}
            className="px-4 py-2 rounded-[var(--radius-sm)] bg-[var(--bg-panel-raised)] hover:bg-[var(--bg-panel-hover)] border border-[var(--border-default)] text-[var(--text-primary)] text-sm font-medium transition-colors flex items-center gap-2 cursor-pointer"
          >
            <BookOpen className="w-4 h-4 text-[var(--accent-text)]" />
            <span>How to use</span>
          </button>
        </div>

        <div className="pt-2 border-t border-[var(--border-subtle)] flex items-center justify-center gap-4 text-xs text-[var(--text-muted)]">
          <span>
            <kbd className="font-mono text-[var(--text-secondary)]">Ctrl + N</kbd> New file
          </span>
          <span>
            <kbd className="font-mono text-[var(--text-secondary)]">Ctrl + Enter</kbd> Assemble
          </span>
        </div>
      </div>
    </div>
  );
}

