'use client';

import React from 'react';
import { useUIStore, ModalType } from '@/stores/uiStore';
import { X, Maximize2 } from 'lucide-react';
import { MemoryTable } from '@/features/memory/MemoryTable';
import { ErrorLogPanel } from '@/features/error-log/ErrorLogPanel';
import { PortBindingPanel } from '@/features/io-ports/PortBindingPanel';
import { PcSpDisplay } from '@/features/registers/PcSpDisplay';
import { RegisterCard } from '@/features/registers/RegisterCard';
import { FlagsPanel } from '@/features/flags/FlagsPanel';
import { StackView } from '@/features/execution/StackView';
import { ExecutionSnapshot } from '@/features/execution/ExecutionSnapshot';

export function PopoutModal() {
  const { activeModal, closeModal } = useUIStore();

  if (!activeModal) return null;

  const getTitle = (type: ModalType) => {
    switch (type) {
      case 'memory':
        return 'Memory Inspector (64K RAM)';
      case 'console':
        return 'Unified Console & Error Log';
      case 'ports':
        return 'I/O Ports Binding (0-3)';
      case 'registers':
        return 'CPU Registers, Pointers & Flags';
      case 'stack':
        return 'Stack Inspector (SP)';
      case 'snapshot':
        return 'Execution Snapshot & Delta';
      default:
        return 'Panel';
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-[rgba(0,0,0,0.85)] flex items-center justify-center p-4 lg:p-8 animate-in fade-in duration-150 select-none">
      <div className="bg-[var(--bg-panel)] border border-[var(--border-default)] rounded-[var(--radius-lg)] shadow-xl w-full max-w-5xl h-[85vh] flex flex-col overflow-hidden transform transition-all font-mono">
        {/* Header */}
        <div className="px-4 py-2.5 border-b border-[var(--border-subtle)] bg-[var(--bg-panel-raised)] flex items-center justify-between flex-none">
          <div className="flex items-center gap-2 font-bold text-sm text-[var(--text-primary)]">
            <Maximize2 className="w-4 h-4 text-[var(--accent)]" />
            <span>{getTitle(activeModal)}</span>
          </div>
          <button
            onClick={closeModal}
            className="text-[var(--text-muted)] hover:text-[var(--text-primary)] p-1 rounded-[var(--radius-sm)] hover:bg-[var(--bg-panel-hover)] transition-colors cursor-pointer"
            title="Close modal (Esc)"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Content Body */}
        <div className="flex-1 min-h-0 p-4 bg-[var(--bg-base)] overflow-hidden flex flex-col">
          {activeModal === 'memory' && (
            <div className="h-full w-full border border-[var(--border-default)] rounded-xl overflow-hidden bg-[var(--bg-panel)] shadow-sm">
              <MemoryTable />
            </div>
          )}

          {activeModal === 'console' && (
            <div className="h-full w-full border border-[var(--border-default)] rounded-xl overflow-hidden bg-[var(--bg-panel)] shadow-sm">
              <ErrorLogPanel />
            </div>
          )}

          {activeModal === 'ports' && (
            <div className="h-full w-full border border-[var(--border-default)] rounded-xl overflow-hidden bg-[var(--bg-panel)] p-4 overflow-y-auto shadow-sm">
              <PortBindingPanel />
            </div>
          )}

          {activeModal === 'stack' && (
            <div className="h-full w-full border border-[var(--border-default)] rounded-xl overflow-hidden bg-[var(--bg-panel)] p-4 overflow-y-auto shadow-sm">
              <StackView />
            </div>
          )}

          {activeModal === 'snapshot' && (
            <div className="h-full w-full border border-[var(--border-default)] rounded-xl overflow-hidden bg-[var(--bg-panel)] p-4 overflow-y-auto shadow-sm">
              <ExecutionSnapshot />
            </div>
          )}

          {activeModal === 'registers' && (
            <div className="h-full w-full border border-[var(--border-default)] rounded-xl overflow-hidden bg-[var(--bg-panel)] p-4 overflow-y-auto space-y-4 font-mono shadow-sm">
              <div>
                <h3 className="text-xs font-bold uppercase tracking-wide text-[var(--text-primary)] mb-2">Program Counter & Stack Pointer</h3>
                <PcSpDisplay />
              </div>

              <div>
                <h3 className="text-xs font-bold uppercase tracking-wide text-[var(--text-primary)] mb-2">General Purpose Registers</h3>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  <RegisterCard singleReg="A" />
                  <RegisterCard pairName="BC" />
                  <RegisterCard pairName="DE" />
                  <RegisterCard pairName="HL" />
                </div>
              </div>

              <div>
                <h3 className="text-xs font-bold uppercase tracking-wide text-[var(--text-primary)] mb-2">Status Flags</h3>
                <div className="p-3 bg-[var(--bg-panel-raised)] border border-[var(--border-subtle)] rounded-xl">
                  <FlagsPanel />
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
