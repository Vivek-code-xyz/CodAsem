'use client';

import { useState, useEffect, useRef } from 'react';
import { useFilesStore } from '@/stores/filesStore';
import { useUIStore } from '@/stores/uiStore';
import { FilePlus, X, AlertCircle, CheckCircle2 } from 'lucide-react';

export function NewFileModal() {
  const { isNewFileModalOpen, closeNewFileModal } = useUIStore();
  if (!isNewFileModalOpen) return null;
  return <NewFileModalContent closeNewFileModal={closeNewFileModal} />;
}

function NewFileModalContent({ closeNewFileModal }: { closeNewFileModal: () => void }) {
  const { files, createFile } = useFilesStore();

  const [filename, setFilename] = useState(() => {
    const existingNames = new Set(
      Object.values(files).map((f) => f.name.toLowerCase())
    );
    if (!existingNames.has('program.asm')) return 'program';
    let count = 1;
    while (existingNames.has(`program_${count}.asm`)) {
      count++;
    }
    return `program_${count}`;
  });
  const [error, setError] = useState<string | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const timer = setTimeout(() => {
      if (inputRef.current) {
        inputRef.current.focus();
        inputRef.current.select();
      }
    }, 50);
    return () => clearTimeout(timer);
  }, []);

  // Clean filename: remove illegal chars and trailing .asm if typed by user
  const sanitizedBase = filename
    .trim()
    .replace(/\.asm$/i, '')
    .replace(/[<>:"/\\|?*\x00-\x1F]/g, '');

  const fullFilename = sanitizedBase ? `${sanitizedBase}.asm` : '';

  const isDuplicate = Object.values(files).some(
    (f) => f.name.toLowerCase() === fullFilename.toLowerCase()
  );

  const isValid = sanitizedBase.length > 0 && !isDuplicate;

  const handleCreate = () => {
    if (!sanitizedBase) {
      setError('Please provide a file name.');
      return;
    }

    if (isDuplicate) {
      setError(`A file named "${fullFilename}" already exists.`);
      return;
    }

    const defaultContent = `; 8085 Assembly - ${fullFilename}
ORG 0800H

START:
  MVI A, 00H
  HLT
`;

    createFile(fullFilename, defaultContent);
    closeNewFileModal();
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter') {
      e.preventDefault();
      if (isValid) {
        handleCreate();
      }
    } else if (e.key === 'Escape') {
      e.preventDefault();
      closeNewFileModal();
    }
  };

  return (
    <div
      className="fixed inset-0 z-[9999] bg-[rgba(0,0,0,0.85)] backdrop-blur-xs flex items-center justify-center p-4 animate-in fade-in duration-150 select-none"
      onClick={(e) => {
        if (e.target === e.currentTarget) closeNewFileModal();
      }}
    >
      <div
        className="bg-[var(--bg-panel)] border border-[var(--border-default)] rounded-[var(--radius-lg)] shadow-xl w-[440px] max-w-[92vw] min-w-[320px] overflow-hidden flex flex-col transform transition-all font-mono"
        onKeyDown={handleKeyDown}
      >
        {/* Modal Header */}
        <div className="px-4 py-3 border-b border-[var(--border-subtle)] flex items-center justify-between bg-[var(--bg-panel-raised)]">
          <div className="flex items-center gap-2 text-[var(--accent)] font-bold text-sm">
            <FilePlus className="w-4 h-4 flex-none" />
            <span>New Assembly File</span>
          </div>
          <button
            onClick={closeNewFileModal}
            className="text-[var(--text-muted)] hover:text-[var(--text-primary)] p-1 rounded-[var(--radius-sm)] hover:bg-[var(--bg-panel-hover)] transition-colors cursor-pointer"
            title="Close (Esc)"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Modal Body */}
        <div className="p-4 space-y-3">
          <div>
            <label className="block text-xs font-bold text-[var(--text-secondary)] mb-1.5 font-sans">
              File Name
            </label>
            <div className="flex items-center rounded-[var(--radius-sm)] border border-[var(--border-default)] focus-within:border-[var(--accent)] bg-[var(--bg-panel-raised)] px-3 py-1.5 transition-colors">
              <input
                ref={inputRef}
                type="text"
                value={filename}
                onChange={(e) => {
                  setFilename(e.target.value);
                  setError(null);
                }}
                placeholder="e.g. counter, fibonacci"
                className="bg-transparent text-xs font-mono font-bold text-[var(--text-primary)] outline-none flex-1 min-w-0"
              />
              <span className="text-[11px] font-mono font-bold text-[var(--syntax-opcode)] bg-[var(--bg-panel)] px-2 py-0.5 rounded border border-[var(--border-subtle)] select-none ml-2">
                .asm
              </span>
            </div>
          </div>

          {/* Validation & Preview status */}
          <div className="text-xs">
            {error || isDuplicate ? (
              <div className="flex items-center gap-1.5 text-rose-400 font-medium">
                <AlertCircle className="w-3.5 h-3.5 flex-none" />
                <span>{error || `A file named "${fullFilename}" already exists.`}</span>
              </div>
            ) : sanitizedBase ? (
              <div className="flex items-center gap-1.5 text-[#2cbb5d] font-medium">
                <CheckCircle2 className="w-3.5 h-3.5 flex-none" />
                <span className="truncate">
                  Creates: <span className="font-bold text-[var(--text-primary)]">{fullFilename}</span>
                </span>
              </div>
            ) : (
              <span className="text-[var(--text-muted)] italic font-sans text-[11px]">
                The strict .asm extension is automatically applied.
              </span>
            )}
          </div>
        </div>

        {/* Modal Footer */}
        <div className="px-4 py-3 border-t border-[var(--border-subtle)] bg-[var(--bg-panel-raised)] flex items-center justify-end gap-2">
          <button
            type="button"
            onClick={closeNewFileModal}
            className="px-3 py-1.5 rounded-[var(--radius-sm)] text-xs font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-panel-hover)] border border-[var(--border-default)] transition-colors cursor-pointer"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={handleCreate}
            disabled={!isValid}
            className={`px-3.5 py-1.5 rounded-[var(--radius-sm)] text-xs font-bold flex items-center gap-1.5 transition-all cursor-pointer ${
              isValid
                ? 'bg-[#2cbb5d] hover:bg-[#26a653] text-white shadow-2xs'
                : 'bg-[var(--bg-panel-hover)] text-[var(--text-muted)] opacity-50 cursor-not-allowed'
            }`}
          >
            <FilePlus className="w-3.5 h-3.5" />
            <span>Create File</span>
          </button>
        </div>
      </div>
    </div>
  );
}
