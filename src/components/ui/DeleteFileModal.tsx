'use client';

import React, { useEffect, useRef } from 'react';
import { useFilesStore } from '@/stores/filesStore';
import { useUIStore } from '@/stores/uiStore';
import { Trash2, X } from 'lucide-react';

export function DeleteFileModal() {
  const { fileToDeleteId, setFileToDeleteId } = useUIStore();
  const { files, deleteFile } = useFilesStore();
  const deleteBtnRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (fileToDeleteId) {
      setTimeout(() => {
        deleteBtnRef.current?.focus();
      }, 50);
    }
  }, [fileToDeleteId]);

  if (!fileToDeleteId) return null;

  const file = files[fileToDeleteId];

  const handleConfirmDelete = () => {
    if (fileToDeleteId) {
      deleteFile(fileToDeleteId);
      setFileToDeleteId(null);
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Escape') {
      e.preventDefault();
      setFileToDeleteId(null);
    } else if (e.key === 'Enter') {
      e.preventDefault();
      handleConfirmDelete();
    }
  };

  return (
    <div
      className="fixed inset-0 z-[9999] bg-black/75 backdrop-blur-xs flex items-center justify-center p-4 select-none"
      onClick={(e) => {
        if (e.target === e.currentTarget) setFileToDeleteId(null);
      }}
    >
      <div
        className="bg-[var(--bg-panel)] border border-[var(--border-default)] rounded-[var(--radius-lg)] shadow-2xl w-[420px] max-w-[92vw] overflow-hidden flex flex-col font-sans"
        onKeyDown={handleKeyDown}
      >
        {/* Header */}
        <div className="px-6 py-4 border-b border-[var(--border-subtle)] flex items-center justify-between">
          <h3 className="text-base font-semibold text-[var(--text-primary)]">
            Delete file
          </h3>
          <button
            onClick={() => setFileToDeleteId(null)}
            className="text-[var(--text-muted)] hover:text-[var(--text-primary)] p-1.5 rounded-[var(--radius-sm)] hover:bg-[var(--bg-panel-hover)] transition-colors cursor-pointer"
            title="Cancel (Esc)"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Content */}
        <div className="px-6 py-4 space-y-2">
          <p className="text-sm text-[var(--text-primary)] leading-relaxed">
            Delete <span className="font-semibold">{file?.name || 'this file'}</span>?
          </p>
          <p className="text-xs text-[var(--text-secondary)] leading-relaxed">
            This action cannot be undone. Any unsaved edits in this file will be permanently removed.
          </p>
        </div>

        {/* Footer Actions */}
        <div className="px-6 py-3.5 border-t border-[var(--border-subtle)] flex items-center justify-end gap-2.5">
          <button
            type="button"
            onClick={() => setFileToDeleteId(null)}
            className="px-3.5 py-1.5 rounded-[var(--radius-sm)] text-sm font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-panel-hover)] border border-[var(--border-default)] transition-colors cursor-pointer"
          >
            Cancel
          </button>
          <button
            ref={deleteBtnRef}
            type="button"
            onClick={handleConfirmDelete}
            className="px-3.5 py-1.5 rounded-[var(--radius-sm)] text-sm font-medium bg-[var(--chip-rose-bg)] hover:opacity-90 text-[var(--chip-rose-text)] flex items-center gap-1.5 transition-opacity cursor-pointer"
          >
            <Trash2 className="w-4 h-4" />
            <span>Delete file</span>
          </button>
        </div>
      </div>
    </div>
  );
}

