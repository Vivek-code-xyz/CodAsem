'use client';

import React, { useRef, useEffect } from 'react';
import { useFilesStore } from '@/stores/filesStore';
import { FileCode, X } from 'lucide-react';

export function TabBar() {
  const {
    files,
    openTabIds,
    activeTabId,
    setActiveTab,
    closeTab,
  } = useFilesStore();

  const scrollRef = useRef<HTMLDivElement | null>(null);
  const activeTabRef = useRef<HTMLDivElement | null>(null);

  // Keep active tab visible when switching or opening tabs
  useEffect(() => {
    activeTabRef.current?.scrollIntoView({ block: 'nearest', inline: 'nearest' });
  }, [activeTabId, openTabIds.length]);

  const handleWheel = (e: React.WheelEvent<HTMLDivElement>) => {
    const el = scrollRef.current;
    if (!el || el.scrollWidth <= el.clientWidth) return;
    if (Math.abs(e.deltaY) > Math.abs(e.deltaX)) {
      el.scrollLeft += e.deltaY;
    }
  };

  return (
    <div className="flex items-center bg-[var(--bg-panel-raised)] border-b border-[var(--border-subtle)] px-2 h-9 select-none overflow-hidden w-full min-w-0">
      {/* Scrollable Tab Row (scrollbar hidden) */}
      <div
        ref={scrollRef}
        onWheel={handleWheel}
        className="flex items-center gap-1 overflow-x-auto scrollbar-none flex-1 min-w-0"
      >
        {openTabIds.map((id) => {
          const file = files[id];
          if (!file) return null;
          const isActive = activeTabId === id;

          return (
            <div
              key={id}
              ref={isActive ? activeTabRef : undefined}
              onClick={() => setActiveTab(id)}
              className={`group flex items-center gap-2 px-3 py-1.5 text-[13px] font-sans cursor-pointer transition-colors flex-none rounded-t-[var(--radius-sm)] border-b-2 ${
                isActive
                  ? 'bg-[var(--bg-panel)] text-[var(--text-primary)] font-medium border-[var(--accent)]'
                  : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-panel-hover)] border-transparent font-normal'
              }`}
            >
              <FileCode className={`w-3.5 h-3.5 flex-none ${isActive ? 'text-[var(--accent)]' : 'text-[var(--text-muted)]'}`} />
              <span className="whitespace-nowrap">{file.name}</span>
              {file.isDirty && (
                <span className="w-1.5 h-1.5 rounded-full flex-none bg-[var(--accent)]" title="Unsaved changes" />
              )}
              <button
                onClick={(e) => {
                  e.stopPropagation();
                  closeTab(id);
                }}
                className="p-0.5 rounded text-[var(--text-muted)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-panel-hover)] transition-colors flex-none cursor-pointer"
                title="Close tab"
              >
                <X className="w-3 h-3" />
              </button>
            </div>
          );
        })}
      </div>
    </div>
  );
}
