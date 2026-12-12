'use client';

import React from 'react';
import { Cpu, Database, Maximize2, ChevronRight, ChevronLeft } from 'lucide-react';
import { CpuRegistersFlagsPanel } from '@/features/registers/CpuRegistersFlagsPanel';
import { MemoryTable } from '@/features/memory/MemoryTable';

export type RightPanelTab = 'cpu' | 'memory';

interface RightInspectorPanelProps {
  width: number;
  isCollapsed: boolean;
  activeTab: RightPanelTab;
  onSelectTab: (tab: RightPanelTab) => void;
  onToggleCollapse: () => void;
  onOpenPopout: () => void;
}

export function RightInspectorPanel({
  width,
  isCollapsed,
  activeTab,
  onSelectTab,
  onToggleCollapse,
  onOpenPopout,
}: RightInspectorPanelProps) {
  if (isCollapsed) {
    return (
      <aside
        className="w-10 h-full bg-[var(--bg-panel-raised)] border-l border-[var(--border-default)] flex flex-col items-center py-2 flex-none select-none z-20 font-sans"
        title="Right Inspector Panel (Collapsed)"
      >
        {/* Expand Toggle Button */}
        <button
          onClick={onToggleCollapse}
          className="p-1 rounded-[var(--radius-sm)] text-[var(--text-muted)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-panel-hover)] transition-colors cursor-pointer mb-2"
          title="Expand Right Panel"
        >
          <ChevronLeft className="w-4 h-4" />
        </button>

        <div className="w-5 h-px bg-[var(--border-subtle)] mb-2 flex-none" />

        {/* Vertical Tab Strips */}
        <div className="flex flex-col items-center gap-2 flex-1">
          {/* Tab 1: CPU & Flags */}
          <button
            onClick={() => {
              onSelectTab('cpu');
              onToggleCollapse();
            }}
            className={`flex flex-col items-center py-2.5 px-1 rounded-[var(--radius-sm)] transition-colors cursor-pointer ${
              activeTab === 'cpu'
                ? 'bg-[var(--bg-panel)] text-[var(--accent)] border-l-2 border-[var(--accent)]'
                : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-panel-hover)]'
            }`}
            title="CPU Registers & Flags (Click to open)"
          >
            <Cpu className="w-4 h-4 mb-2 flex-none" />
            <span className="[writing-mode:vertical-rl] text-[10px] font-bold tracking-wider whitespace-nowrap">
              CPU & Flags
            </span>
          </button>

          {/* Tab 2: Memory Inspector */}
          <button
            onClick={() => {
              onSelectTab('memory');
              onToggleCollapse();
            }}
            className={`flex flex-col items-center py-2.5 px-1 rounded-[var(--radius-sm)] transition-colors cursor-pointer ${
              activeTab === 'memory'
                ? 'bg-[var(--bg-panel)] text-[var(--accent)] border-l-2 border-[var(--accent)]'
                : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-panel-hover)]'
            }`}
            title="Memory Inspector (Click to open)"
          >
            <Database className="w-4 h-4 mb-2 flex-none" />
            <span className="[writing-mode:vertical-rl] text-[10px] font-bold tracking-wider whitespace-nowrap">
              Memory
            </span>
          </button>
        </div>
      </aside>
    );
  }

  return (
    <aside
      style={{ width: `${width}px` }}
      className="h-full bg-[var(--bg-panel)] border-l border-[var(--border-default)] flex flex-col min-w-0 flex-none overflow-hidden z-20 font-sans"
    >
      {/* Header Row: Tab Buttons + Popout + Collapse Icon */}
      <div className="flex items-center justify-between px-2 bg-[var(--bg-panel-raised)] border-b border-[var(--border-subtle)] h-9 flex-none text-xs font-sans">
        {/* Left Tabs */}
        <div className="flex items-center gap-1">
          <button
            onClick={() => onSelectTab('cpu')}
            className={`flex items-center gap-1.5 px-3 py-1.5 rounded-t-[var(--radius-sm)] text-xs font-bold transition-colors cursor-pointer border-b-2 ${
              activeTab === 'cpu'
                ? 'bg-[var(--bg-panel)] text-[var(--text-primary)] border-[var(--accent)]'
                : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-panel-hover)] border-transparent'
            }`}
          >
            <Cpu className="w-3.5 h-3.5 text-[var(--accent)]" />
            <span>CPU & Flags</span>
          </button>

          <button
            onClick={() => onSelectTab('memory')}
            className={`flex items-center gap-1.5 px-3 py-1.5 rounded-t-[var(--radius-sm)] text-xs font-bold transition-colors cursor-pointer border-b-2 ${
              activeTab === 'memory'
                ? 'bg-[var(--bg-panel)] text-[var(--text-primary)] border-[var(--accent)]'
                : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-panel-hover)] border-transparent'
            }`}
          >
            <Database className="w-3.5 h-3.5 text-[var(--accent)]" />
            <span>Memory</span>
          </button>
        </div>

        {/* Right Actions: Popout & Collapse */}
        <div className="flex items-center gap-1">
          <button
            onClick={onOpenPopout}
            className="text-[var(--text-muted)] hover:text-[var(--text-primary)] p-1.5 rounded-[var(--radius-sm)] hover:bg-[var(--bg-panel-hover)] transition-colors cursor-pointer"
            title="Popout Full View"
          >
            <Maximize2 className="w-3.5 h-3.5" />
          </button>

          <button
            onClick={onToggleCollapse}
            className="text-[var(--text-muted)] hover:text-[var(--text-primary)] p-1.5 rounded-[var(--radius-sm)] hover:bg-[var(--bg-panel-hover)] transition-colors cursor-pointer"
            title="Collapse Right Panel"
          >
            <ChevronRight className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Tab Content Body */}
      <div className="flex-1 min-h-0 bg-[var(--bg-panel)] overflow-hidden">
        {activeTab === 'cpu' ? <CpuRegistersFlagsPanel /> : <MemoryTable />}
      </div>
    </aside>
  );
}
