'use client';

import React, { useState } from 'react';
import { useUIStore } from '@/stores/uiStore';
import { useErrorLogStore } from '@/stores/errorLogStore';
import { useCpuStore } from '@/stores/cpuStore';
import { StackView } from '@/features/execution/StackView';
import { ExecutionSnapshot } from '@/features/execution/ExecutionSnapshot';
import { ErrorLogPanel } from '@/features/error-log/ErrorLogPanel';
import { PortBindingPanel } from '@/features/io-ports/PortBindingPanel';
import {
  Layers,
  Activity,
  Terminal,
  Sliders,
  Maximize2,
  ChevronDown,
  ChevronUp,
} from 'lucide-react';

export type BottomTabType = 'stack' | 'snapshot' | 'console' | 'ports';

interface BottomDockProps {
  height: number;
  isCollapsed: boolean;
  onToggleCollapse: () => void;
  onSelectTab?: (tab: BottomTabType) => void;
}

export function BottomDock({ height, isCollapsed, onToggleCollapse, onSelectTab }: BottomDockProps) {
  const [activeTab, setActiveTab] = useState<BottomTabType>('console');
  const { openModal } = useUIStore();
  const errorLogs = useErrorLogStore((state) => state.entries);
  const touchedMemory = useCpuStore((state) => state.touchedMemory);

  const errorCount = errorLogs.filter((e) => e.severity === 'error').length;
  const touchedCount = touchedMemory.size;

  const handleTabClick = (tab: BottomTabType) => {
    if (isCollapsed) {
      onToggleCollapse();
    } else if (activeTab === tab) {
      // Toggle collapse on clicking already active tab
      onToggleCollapse();
      return;
    }
    setActiveTab(tab);
    onSelectTab?.(tab);
  };

  const handlePopout = () => {
    switch (activeTab) {
      case 'stack':
        openModal('stack');
        break;
      case 'snapshot':
        openModal('snapshot');
        break;
      case 'console':
        openModal('console');
        break;
      case 'ports':
        openModal('ports');
        break;
    }
  };

  return (
    <div
      style={{ height: isCollapsed ? '38px' : `${height}px` }}
      className="w-full bg-[var(--bg-panel)] border-t border-[var(--border-default)] flex flex-col min-w-0 select-none overflow-hidden flex-none shadow-sm"
    >
      {/* Dock Top Tab Bar (LeetCode Testcase / Test Result Style) */}
      <div className="h-[36px] px-2 bg-[var(--bg-panel-raised)] border-b border-[var(--border-subtle)] flex items-center justify-between gap-2 flex-none min-w-0 font-sans text-xs">
        {/* Left: Tab Chips */}
        <div className="flex items-center gap-1 flex-1 min-w-0 overflow-x-auto scrollbar-none py-1">
          {/* Tab 1: Console Output */}
          <button
            onClick={() => handleTabClick('console')}
            className={`flex items-center gap-1.5 px-2.5 py-1 rounded-[var(--radius-sm)] text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap flex-none ${
              activeTab === 'console' && !isCollapsed
                ? 'bg-[var(--bg-panel)] text-[var(--text-primary)] border-b-2 border-[var(--accent)]'
                : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-panel-hover)]'
            }`}
          >
            <Terminal className="w-3.5 h-3.5 text-[var(--accent)]" />
            <span>Console</span>
            {errorCount > 0 ? (
              <span className="px-1.5 py-0.2 rounded bg-rose-500 text-white font-extrabold text-[10px]">
                {errorCount}
              </span>
            ) : errorLogs.length > 0 ? (
              <span className="px-1.5 py-0.2 rounded bg-[var(--bg-panel-raised)] text-[var(--text-muted)] font-bold text-[10px]">
                {errorLogs.length}
              </span>
            ) : null}
          </button>

          {/* Tab 2: Post-Run Snapshot */}
          <button
            onClick={() => handleTabClick('snapshot')}
            className={`flex items-center gap-1.5 px-2.5 py-1 rounded-[var(--radius-sm)] text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap flex-none ${
              activeTab === 'snapshot' && !isCollapsed
                ? 'bg-[var(--bg-panel)] text-[var(--text-primary)] border-b-2 border-[var(--accent)]'
                : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-panel-hover)]'
            }`}
          >
            <Activity className="w-3.5 h-3.5 text-[var(--accent)]" />
            <span>Snapshot</span>
            {touchedCount > 0 && (
              <span className="px-1.5 py-0.2 rounded bg-[var(--accent-surface)] text-[var(--accent)] font-extrabold text-[10px]">
                {touchedCount}
              </span>
            )}
          </button>

          {/* Tab 3: Stack Inspector (SP) */}
          <button
            onClick={() => handleTabClick('stack')}
            className={`flex items-center gap-1.5 px-2.5 py-1 rounded-[var(--radius-sm)] text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap flex-none ${
              activeTab === 'stack' && !isCollapsed
                ? 'bg-[var(--bg-panel)] text-[var(--text-primary)] border-b-2 border-[var(--syntax-opcode)]'
                : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-panel-hover)]'
            }`}
          >
            <Layers className="w-3.5 h-3.5 text-[var(--syntax-opcode)]" />
            <span>Stack (SP)</span>
          </button>

          {/* Tab 4: I/O Ports Binding */}
          <button
            onClick={() => handleTabClick('ports')}
            className={`flex items-center gap-1.5 px-2.5 py-1 rounded-[var(--radius-sm)] text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap flex-none ${
              activeTab === 'ports' && !isCollapsed
                ? 'bg-[var(--bg-panel)] text-[var(--text-primary)] border-b-2 border-[var(--accent)]'
                : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-panel-hover)]'
            }`}
          >
            <Sliders className="w-3.5 h-3.5" />
            <span>I/O Ports</span>
          </button>
        </div>

        {/* Right: Dock Actions (Popout, Collapse / Expand) */}
        <div className="flex items-center gap-1 flex-none ml-2">
          <button
            onClick={handlePopout}
            className="p-1.5 rounded-[var(--radius-sm)] text-[var(--text-muted)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-panel-hover)] transition-colors cursor-pointer"
            title="Popout tab in full view"
          >
            <Maximize2 className="w-3.5 h-3.5" />
          </button>

          <button
            onClick={onToggleCollapse}
            className="p-1.5 rounded-[var(--radius-sm)] text-[var(--text-muted)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-panel-hover)] transition-colors cursor-pointer"
            title={isCollapsed ? 'Expand Bottom Panel' : 'Collapse Bottom Panel'}
          >
            {isCollapsed ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
          </button>
        </div>
      </div>

      {/* Dock Content Body */}
      {!isCollapsed && (
        <div className="flex-1 min-h-0 bg-[var(--bg-panel)] overflow-hidden flex flex-col w-full">
          {activeTab === 'stack' && (
            <div className="h-full w-full min-w-0 overflow-hidden">
              <StackView />
            </div>
          )}

          {activeTab === 'snapshot' && (
            <div className="h-full w-full min-w-0 overflow-hidden">
              <ExecutionSnapshot />
            </div>
          )}

          {activeTab === 'console' && (
            <div className="h-full w-full min-w-0 overflow-hidden">
              <ErrorLogPanel />
            </div>
          )}

          {activeTab === 'ports' && (
            <div className="h-full w-full min-w-0 overflow-y-auto">
              <PortBindingPanel />
            </div>
          )}
        </div>
      )}
    </div>
  );
}
