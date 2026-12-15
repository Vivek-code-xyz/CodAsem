'use client';

import React, { useState, useRef } from 'react';
import Link from 'next/link';
import { useFilesStore } from '@/stores/filesStore';
import { useUIStore } from '@/stores/uiStore';
import {
  FileCode,
  Plus,
  Trash2,
  Upload,
  Download,
  ChevronLeft,
  ChevronRight,
  Edit2,
  Check,
  X,
  Search,
  FolderOpen,
  Cpu,
} from 'lucide-react';

interface SidebarProps {
  width?: number;
}

export function Sidebar({ width }: SidebarProps) {
  const { isSidebarOpen, toggleSidebar, setFileToDeleteId, openNewFileModal } = useUIStore();
  const {
    files,
    activeTabId,
    setActiveTab,
    renameFile,
    exportActiveFile,
    importFile,
  } = useFilesStore();

  const [editingId, setEditingId] = useState<string | null>(null);
  const [editingName, setEditingName] = useState('');
  const [searchQuery, setSearchQuery] = useState('');
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const fileList = Object.values(files).filter((f) =>
    f.name.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const handleStartRename = (id: string, name: string) => {
    setEditingId(id);
    setEditingName(name);
  };

  const handleSaveRename = (id: string) => {
    if (editingName.trim()) {
      renameFile(id, editingName.trim());
    }
    setEditingId(null);
  };

  const handleFileImport = (e: React.ChangeEvent<HTMLInputElement>) => {
    const selectedFile = e.target.files?.[0];
    if (!selectedFile) return;

    const reader = new FileReader();
    reader.onload = (evt) => {
      const textContent = evt.target?.result as string;
      if (textContent !== undefined) {
        importFile(selectedFile.name, textContent);
      }
    };
    reader.readAsText(selectedFile);
    e.target.value = '';
  };

  if (!isSidebarOpen) {
    return (
      <aside
        className="w-10 h-full bg-[var(--bg-panel-raised)] border-r border-[var(--border-default)] flex flex-col items-center py-2 flex-none select-none z-20 font-sans"
        title="Explorer (Collapsed)"
      >
        <button
          onClick={toggleSidebar}
          className="p-1.5 rounded-[var(--radius-sm)] text-[var(--text-muted)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-panel-hover)] transition-colors cursor-pointer mb-2"
          title="Expand Explorer"
        >
          <ChevronRight className="w-4 h-4" />
        </button>
        <div className="w-5 h-px bg-[var(--border-subtle)] mb-2 flex-none" />
        <button
          onClick={toggleSidebar}
          className="flex flex-col items-center py-2.5 px-1 rounded-[var(--radius-sm)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-panel-hover)] transition-colors cursor-pointer"
          title="Open Explorer"
        >
          <FolderOpen className="w-4 h-4 mb-2 flex-none text-[var(--syntax-opcode)]" />
          <span className="[writing-mode:vertical-rl] text-[10px] font-medium whitespace-nowrap">
            Explorer
          </span>
        </button>

        <Link
          href="/architecture"
          className="mt-auto p-1.5 rounded-[var(--radius-sm)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-panel-hover)] transition-colors cursor-pointer"
          title="8085 Architecture"
          aria-label="Open 8085 Architecture diagram"
        >
          <Cpu className="w-4 h-4 text-[var(--accent)]" />
        </Link>
      </aside>
    );
  }

  return (
    <aside
      style={{ width: width ? `${width}px` : undefined }}
      className={`${width ? '' : 'w-64'} bg-[var(--bg-panel)] border-r border-[var(--border-default)] flex flex-col h-full flex-none select-none z-20 overflow-hidden`}
    >
      {/* Sidebar Header */}
      <div className="p-3 border-b border-[var(--border-subtle)] flex items-center justify-between bg-[var(--bg-panel-raised)] flex-none">
        <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-[var(--text-secondary)]">
          <FolderOpen className="w-4 h-4 text-[var(--syntax-opcode)]" />
          <span>Explorer</span>
        </div>
        <div className="flex items-center gap-1">
          <button
            onClick={openNewFileModal}
            className="p-1 rounded text-[var(--text-muted)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-panel)] transition-colors cursor-pointer"
            title="Create New File"
          >
            <Plus className="w-4 h-4" />
          </button>
          <button
            onClick={toggleSidebar}
            className="p-1 rounded text-[var(--text-muted)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-panel)] transition-colors cursor-pointer"
            title="Collapse Sidebar"
          >
            <ChevronLeft className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Action Toolbar (New, Import, Export) */}
      <div className="p-2 border-b border-[var(--border-subtle)] bg-[var(--bg-panel)] grid grid-cols-3 gap-1.5 flex-none">
        <input
          ref={fileInputRef}
          type="file"
          accept=".asm,.txt"
          onChange={handleFileImport}
          className="hidden"
        />
        <button
          onClick={openNewFileModal}
          className="min-w-0 py-1.5 px-1.5 rounded border border-[var(--border-subtle)] bg-[var(--bg-panel-raised)] hover:bg-[var(--bg-panel-hover)] text-[11px] font-medium text-[var(--text-primary)] flex items-center justify-center gap-1 transition-colors cursor-pointer"
          title="New Assembly File"
        >
          <Plus className="w-3.5 h-3.5 flex-none text-[var(--syntax-opcode)]" />
          {(!width || width >= 220) && <span className="truncate">New</span>}
        </button>
        <button
          onClick={() => fileInputRef.current?.click()}
          className="min-w-0 py-1.5 px-1.5 rounded border border-[var(--border-subtle)] bg-[var(--bg-panel-raised)] hover:bg-[var(--bg-panel-hover)] text-[11px] font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)] flex items-center justify-center gap-1 transition-colors cursor-pointer"
          title="Import .asm File"
        >
          <Upload className="w-3.5 h-3.5 flex-none" />
          {(!width || width >= 220) && <span className="truncate">Import</span>}
        </button>
        <button
          onClick={exportActiveFile}
          className="min-w-0 py-1.5 px-1.5 rounded border border-[var(--border-subtle)] bg-[var(--bg-panel-raised)] hover:bg-[var(--bg-panel-hover)] text-[11px] font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)] flex items-center justify-center gap-1 transition-colors cursor-pointer"
          title="Export Active File"
        >
          <Download className="w-3.5 h-3.5 flex-none" />
          {(!width || width >= 220) && <span className="truncate">Export</span>}
        </button>
      </div>

      {/* Filter / Search Input */}
      <div className="p-2 border-b border-[var(--border-subtle)] flex-none">
        <div className="relative">
          <Search className="w-3.5 h-3.5 absolute left-2 top-2 text-[var(--text-muted)] pointer-events-none" />
          <input
            type="text"
            placeholder="Filter files..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full pl-7 pr-2 py-1 text-xs font-mono rounded bg-[var(--bg-panel-raised)] border border-[var(--border-subtle)] text-[var(--text-primary)] focus:outline-none focus:border-[var(--syntax-opcode)]"
          />
        </div>
      </div>

      {/* File List */}
      <div className="flex-1 overflow-y-auto p-2 space-y-1 scrollbar-thin">
        {fileList.length === 0 ? (
          <div className="p-4 text-center text-xs text-[var(--text-muted)] font-mono italic">
            No files found
          </div>
        ) : (
          fileList.map((file) => {
            const isActive = activeTabId === file.id;
            const isEditing = editingId === file.id;

            return (
              <div
                key={file.id}
                onClick={() => {
                  if (!isEditing) setActiveTab(file.id);
                }}
                className={`group flex items-center justify-between px-2.5 py-1.5 rounded-[var(--radius-sm)] text-[13px] font-sans cursor-pointer transition-colors ${
                  isActive
                    ? 'bg-[var(--bg-panel-hover)] text-[var(--text-primary)] font-medium border-l-2 border-[var(--accent)]'
                    : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-panel-hover)] font-normal border-l-2 border-transparent'
                }`}
              >
                <div className="flex items-center gap-2 min-w-0 flex-1">
                  <FileCode className={`w-3.5 h-3.5 flex-none ${isActive ? 'text-[var(--accent)]' : 'text-[var(--text-muted)]'}`} />

                  {isEditing ? (
                    <input
                      type="text"
                      value={editingName}
                      onChange={(e) => setEditingName(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter') handleSaveRename(file.id);
                        if (e.key === 'Escape') setEditingId(null);
                      }}
                      autoFocus
                      onClick={(e) => e.stopPropagation()}
                      className="w-full px-1.5 py-0.5 text-[13px] font-sans bg-[var(--bg-panel)] border border-[var(--accent)] rounded text-[var(--text-primary)] focus:outline-none"
                    />
                  ) : (
                    <span className="truncate">{file.name}</span>
                  )}

                  {file.isDirty && (
                    <span className="w-1.5 h-1.5 rounded-full flex-none bg-[var(--accent)]" title="Unsaved changes" />
                  )}
                </div>

                {/* File Action Controls (Rename & Delete) */}
                <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity flex-none ml-1">
                  {isEditing ? (
                    <>
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          handleSaveRename(file.id);
                        }}
                        className="p-1 rounded bg-[#2cbb5d] text-white hover:bg-[#28a745]"
                        title="Save name"
                      >
                        <Check className="w-3 h-3" />
                      </button>
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          setEditingId(null);
                        }}
                        className="p-1 rounded bg-rose-600 text-white hover:bg-rose-700"
                        title="Cancel"
                      >
                        <X className="w-3 h-3" />
                      </button>
                    </>
                  ) : (
                    <>
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          handleStartRename(file.id, file.name);
                        }}
                        className="p-1 rounded text-[var(--text-muted)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-panel)] transition-colors"
                        title="Rename file"
                      >
                        <Edit2 className="w-3 h-3" />
                      </button>
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          setFileToDeleteId(file.id);
                        }}
                        className="p-1 rounded text-[var(--text-muted)] hover:text-rose-400 hover:bg-rose-500/10 transition-colors"
                        title="Delete file"
                      >
                        <Trash2 className="w-3 h-3" />
                      </button>
                    </>
                  )}
                </div>
              </div>
            );
          })
        )}
      </div>

      {/* Bottom-Left Integration: 8085 Architecture Button & File Count */}
      <div className="p-2 border-t border-[var(--border-subtle)] bg-[var(--bg-panel)] space-y-2 flex-none">
        <Link
          href="/architecture"
          className="w-full px-2.5 py-2 rounded-[var(--radius-sm)] border border-[var(--border-default)] bg-[var(--bg-panel-raised)] hover:bg-[var(--bg-panel-hover)] hover:border-[var(--accent)]/60 text-xs font-medium text-[var(--text-primary)] flex items-center justify-between gap-2 transition-colors cursor-pointer"
          title="Open interactive 8085 Microprocessor Architecture diagram"
        >
          <span className="flex items-center gap-2 min-w-0">
            <Cpu className="w-3.5 h-3.5 text-[var(--accent)] flex-none" />
            <span className="truncate">8085 Architecture</span>
          </span>
          <ChevronRight className="w-3.5 h-3.5 text-[var(--text-muted)] flex-none" />
        </Link>

        <div className="px-1 text-[11px] text-[var(--text-muted)] font-sans flex items-center justify-between">
          <span>{Object.keys(files).length} file{Object.keys(files).length === 1 ? '' : 's'}</span>
        </div>
      </div>
    </aside>
  );
}
