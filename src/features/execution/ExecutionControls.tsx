'use client';

import { useCpuStore } from '@/stores/cpuStore';
import { useFilesStore } from '@/stores/filesStore';
import { useUIStore } from '@/stores/uiStore';
import { useErrorLogStore } from '@/stores/errorLogStore';
import { assemble } from '@/lib/emulator/assembler';
import { formatAssemblyCode } from '@/lib/emulator/assembler/formatter';
import { Play, Pause, StepForward, RotateCcw, Cpu, Wand2 } from 'lucide-react';

export function assembleAndOpenSetup(source: string): void {
  const { addEntries, clear } = useErrorLogStore.getState();
  clear('assembler');
  const res = assemble(source);
  if (res.success && res.bytes) {
    useUIStore.getState().openMemorySetupModal(res);
  } else {
    addEntries(
      res.errors.map((e) => ({
        severity: 'error',
        message: e.message,
        line: e.line,
        source: 'assembler',
      }))
    );
  }
}

export function ExecutionControls() {
  const { files, activeTabId, updateFileContent } = useFilesStore();
  const {
    isAssembled,
    isRunning,
    halted,
    stepOnce,
    run,
    pause,
    reset,
  } = useCpuStore();

  const handleFormat = () => {
    if (!activeTabId) return;
    const activeFile = files[activeTabId];
    if (!activeFile) return;
    const formatted = formatAssemblyCode(activeFile.content);
    updateFileContent(activeTabId, formatted);
  };

  const handleAssemble = () => {
    if (!activeTabId) return;
    const activeFile = files[activeTabId];
    if (!activeFile) return;
    assembleAndOpenSetup(activeFile.content);
  };

  return (
    <div className="flex items-center gap-1.5 font-sans text-xs select-none overflow-x-auto scrollbar-none py-1 max-w-full">
      {/* Assemble Button */}
      <button
        onClick={handleAssemble}
        className="px-3 py-1.5 rounded-[var(--radius-sm)] bg-[var(--bg-panel-raised)] border border-[var(--border-default)] hover:border-[var(--accent)] text-[var(--text-primary)] font-semibold hover:bg-[var(--bg-panel-hover)] transition-all whitespace-nowrap flex items-center gap-1.5 cursor-pointer"
        title="Assemble Code (Ctrl + Enter)"
      >
        <Cpu className="w-3.5 h-3.5 text-[var(--accent)]" />
        <span>Assemble</span>
      </button>

      {/* Run / Pause Button (LeetCode Green) */}
      {isRunning ? (
        <button
          onClick={pause}
          className="px-3.5 py-1.5 rounded-[var(--radius-sm)] bg-[var(--chip-amber-bg)] text-white font-bold hover:opacity-90 transition-all whitespace-nowrap flex items-center gap-1.5 cursor-pointer"
          title="Pause Execution"
        >
          <Pause className="w-3.5 h-3.5 fill-current" />
          <span>Pause</span>
        </button>
      ) : (
        <button
          onClick={run}
          disabled={!isAssembled || halted}
          className="px-3.5 py-1.5 rounded-[var(--radius-sm)] bg-[var(--accent)] hover:bg-[var(--accent-hover)] text-white font-bold disabled:opacity-35 disabled:cursor-not-allowed transition-colors whitespace-nowrap flex items-center gap-1.5 cursor-pointer shadow-2xs"
          title="Run Code (F5)"
        >
          <Play className="w-3.5 h-3.5 fill-current" />
          <span>Run</span>
        </button>
      )}

      {/* Step Button */}
      <button
        onClick={() => stepOnce()}
        disabled={!isAssembled || halted || isRunning}
        className="px-3 py-1.5 rounded-[var(--radius-sm)] bg-[var(--bg-panel-raised)] border border-[var(--border-default)] hover:border-[var(--border-strong)] text-[var(--text-primary)] font-semibold disabled:opacity-35 disabled:cursor-not-allowed hover:bg-[var(--bg-panel-hover)] transition-all whitespace-nowrap flex items-center gap-1.5 cursor-pointer"
        title="Step One Instruction (F10)"
      >
        <StepForward className="w-3.5 h-3.5 text-[var(--syntax-opcode)]" />
        <span>Step</span>
      </button>

      {/* Format Code Button */}
      <button
        onClick={handleFormat}
        disabled={!activeTabId}
        className="px-2.5 py-1.5 rounded-[var(--radius-sm)] bg-[var(--bg-panel-raised)] border border-[var(--border-default)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] font-medium disabled:opacity-35 disabled:cursor-not-allowed hover:bg-[var(--bg-panel-hover)] transition-colors whitespace-nowrap flex items-center gap-1.5 cursor-pointer"
        title="Format Code (3 Aligned Columns)"
      >
        <Wand2 className="w-3.5 h-3.5 text-[var(--accent)]" />
        <span className="hidden sm:inline">Format</span>
      </button>

      {/* Reset Button */}
      <button
        onClick={() => reset()}
        disabled={!isAssembled}
        className="px-2.5 py-1.5 rounded-[var(--radius-sm)] bg-[var(--bg-panel-raised)] border border-[var(--border-default)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] font-medium disabled:opacity-35 disabled:cursor-not-allowed hover:bg-[var(--bg-panel-hover)] transition-colors whitespace-nowrap flex items-center gap-1.5 cursor-pointer"
        title="Reset CPU (Ctrl + R)"
      >
        <RotateCcw className="w-3.5 h-3.5" />
        <span className="hidden sm:inline">Reset</span>
      </button>

      {/* Speed Selector */}
      <select
        value={useCpuStore((s) => s.executionDelayMs)}
        onChange={(e) => useCpuStore.getState().setExecutionDelayMs(Number(e.target.value))}
        className="px-2 py-1 rounded-[var(--radius-sm)] bg-[var(--bg-panel-raised)] border border-[var(--border-default)] text-[var(--text-secondary)] font-sans font-medium text-xs cursor-pointer outline-none hover:text-[var(--text-primary)] hover:border-[var(--border-strong)]"
        title="Execution Speed"
      >
        <option value={500}>2 Hz</option>
        <option value={50}>20 Hz</option>
        <option value={10}>100 Hz</option>
      </select>

      {halted && (
        <span className="ml-1 px-2 py-0.5 rounded-[var(--radius-sm)] bg-[var(--chip-rose-bg)] text-[var(--chip-rose-text)] text-[11px] font-bold whitespace-nowrap flex-none">
          Halted
        </span>
      )}
    </div>
  );
}
