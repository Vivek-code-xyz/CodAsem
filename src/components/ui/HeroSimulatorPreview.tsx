'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import { Play, StepForward, RotateCcw, ArrowRight } from 'lucide-react';

interface SimStep {
  line: number;
  pc: string;
  a: string;
  b: string;
  sp: string;
  mem2050: string;
  port05: string;
  flags: { S: number; Z: number; AC: number; P: number; CY: number };
  note: string;
}

const CODE_LINES = [
  { num: 1, code: 'ORG  0800H', comment: '; Program origin' },
  { num: 2, code: 'MVI  A, 04H', comment: '; Load 04H into A' },
  { num: 3, code: 'MOV  B, A', comment: '; Copy A to B' },
  { num: 4, code: 'ADI  02H', comment: '; A = 04H + 02H = 06H' },
  { num: 5, code: 'STA  2050H', comment: '; Store result at 2050H' },
  { num: 6, code: 'OUT  05H', comment: '; Send 06H to Port 05H' },
  { num: 7, code: 'HLT', comment: '; Halt CPU' },
];

const TRACE: SimStep[] = [
  {
    line: 2,
    pc: '0x0800',
    a: '0x00',
    b: '0x00',
    sp: '0x27FF',
    mem2050: '0x00',
    port05: '—',
    flags: { S: 0, Z: 0, AC: 0, P: 0, CY: 0 },
    note: 'Ready at 0800H',
  },
  {
    line: 3,
    pc: '0x0802',
    a: '0x04',
    b: '0x00',
    sp: '0x27FF',
    mem2050: '0x00',
    port05: '—',
    flags: { S: 0, Z: 0, AC: 0, P: 0, CY: 0 },
    note: 'MVI A, 04H → A = 0x04',
  },
  {
    line: 4,
    pc: '0x0803',
    a: '0x04',
    b: '0x04',
    sp: '0x27FF',
    mem2050: '0x00',
    port05: '—',
    flags: { S: 0, Z: 0, AC: 0, P: 0, CY: 0 },
    note: 'MOV B, A → B = 0x04',
  },
  {
    line: 5,
    pc: '0x0805',
    a: '0x06',
    b: '0x04',
    sp: '0x27FF',
    mem2050: '0x00',
    port05: '—',
    flags: { S: 0, Z: 0, AC: 0, P: 1, CY: 0 },
    note: 'ADI 02H → A = 0x06, Parity = 1',
  },
  {
    line: 6,
    pc: '0x0808',
    a: '0x06',
    b: '0x04',
    sp: '0x27FF',
    mem2050: '0x06',
    port05: '—',
    flags: { S: 0, Z: 0, AC: 0, P: 1, CY: 0 },
    note: 'STA 2050H → [2050H] = 0x06',
  },
  {
    line: 7,
    pc: '0x080A',
    a: '0x06',
    b: '0x04',
    sp: '0x27FF',
    mem2050: '0x06',
    port05: '0x06',
    flags: { S: 0, Z: 0, AC: 0, P: 1, CY: 0 },
    note: 'OUT 05H → Port 05H = 0x06',
  },
  {
    line: 7,
    pc: '0x080B',
    a: '0x06',
    b: '0x04',
    sp: '0x27FF',
    mem2050: '0x06',
    port05: '0x06',
    flags: { S: 0, Z: 0, AC: 0, P: 1, CY: 0 },
    note: 'Halted cleanly at 080AH',
  },
];

export function HeroSimulatorPreview() {
  const [stepIdx, setStepIdx] = useState(3);
  const [isPlaying, setIsPlaying] = useState(false);

  const current = TRACE[stepIdx] ?? TRACE[0]!;
  const isHalted = stepIdx >= TRACE.length - 1;

  useEffect(() => {
    if (!isPlaying) return;
    if (stepIdx >= TRACE.length - 1) {
      const stopTimer = setTimeout(() => setIsPlaying(false), 0);
      return () => clearTimeout(stopTimer);
    }
    const timer = setTimeout(() => {
      setStepIdx((prev) => Math.min(TRACE.length - 1, prev + 1));
    }, 650);
    return () => clearTimeout(timer);
  }, [isPlaying, stepIdx]);

  const handleRun = () => {
    if (isHalted) {
      setStepIdx(0);
    }
    setIsPlaying(true);
  };

  const handleStep = () => {
    setIsPlaying(false);
    setStepIdx((prev) => (prev >= TRACE.length - 1 ? 0 : prev + 1));
  };

  const handleReset = () => {
    setIsPlaying(false);
    setStepIdx(0);
  };

  return (
    <div className="rounded-[var(--radius-lg)] border border-[var(--border-default)] bg-[var(--bg-panel)] overflow-hidden shadow-2xl text-left">
      {/* Control Strip */}
      <div className="px-5 py-3 border-b border-[var(--border-subtle)] bg-[var(--bg-panel-raised)]/50 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3 min-w-0">
          <span className="font-mono text-sm font-semibold text-[var(--text-primary)]">
            demo.asm
          </span>
          <span className="text-xs font-mono text-[var(--text-secondary)] truncate hidden sm:inline">
            {current.note}
          </span>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={handleRun}
            className="px-3.5 py-1.5 rounded-[var(--radius-sm)] bg-[var(--accent)] hover:bg-[var(--accent-hover)] text-white text-xs font-semibold transition-colors flex items-center gap-1.5 cursor-pointer"
          >
            <Play className="w-3.5 h-3.5 fill-current" />
            <span>{isHalted ? 'Replay' : isPlaying ? 'Running' : 'Run'}</span>
          </button>

          <button
            type="button"
            onClick={handleStep}
            className="px-3 py-1.5 rounded-[var(--radius-sm)] bg-[var(--bg-panel)] hover:bg-[var(--bg-panel-hover)] border border-[var(--border-default)] text-[var(--text-primary)] text-xs font-medium transition-colors flex items-center gap-1.5 cursor-pointer"
          >
            <StepForward className="w-3.5 h-3.5 text-[var(--syntax-opcode)]" />
            <span>Step</span>
          </button>

          <button
            type="button"
            onClick={handleReset}
            className="px-3 py-1.5 rounded-[var(--radius-sm)] bg-[var(--bg-panel)] hover:bg-[var(--bg-panel-hover)] border border-[var(--border-default)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] text-xs font-medium transition-colors flex items-center gap-1.5 cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>Reset</span>
          </button>
        </div>
      </div>

      {/* Interactive Split View: Assembly Trace + Live Hardware State */}
      <div className="grid grid-cols-1 lg:grid-cols-12 divide-y lg:divide-y-0 lg:divide-x divide-[var(--border-subtle)]">
        {/* Left: Assembly Code */}
        <div className="lg:col-span-7 bg-[var(--bg-base)] p-4 sm:p-5 font-mono text-sm">
          <div className="space-y-1">
            {CODE_LINES.map((row) => {
              const isActive = current.line === row.num;
              return (
                <div
                  key={row.num}
                  className={`flex items-center gap-4 px-3 py-1.5 rounded-[var(--radius-sm)] transition-colors ${
                    isActive
                      ? 'bg-[var(--accent-surface)] border-l-2 border-l-[var(--accent)]'
                      : 'border-l-2 border-l-transparent'
                  }`}
                >
                  <span className="w-5 text-right text-xs text-[var(--text-muted)] select-none flex-none">
                    {row.num}
                  </span>
                  <span
                    className={`min-w-[130px] font-medium ${
                      isActive ? 'text-[var(--accent-text)]' : 'text-[var(--text-primary)]'
                    }`}
                  >
                    {row.code}
                  </span>
                  <span className="text-xs text-[var(--text-muted)] truncate hidden sm:inline">
                    {row.comment}
                  </span>
                </div>
              );
            })}
          </div>
        </div>

        {/* Right: Live Hardware State */}
        <div className="lg:col-span-5 bg-[var(--bg-panel)] p-4 sm:p-5 space-y-4">
          {/* Registers & Pointers */}
          <div>
            <div className="text-xs font-medium text-[var(--text-secondary)] mb-2">
              Registers & pointers
            </div>
            <div className="grid grid-cols-4 border border-[var(--border-subtle)] rounded-[var(--radius-sm)] divide-x divide-[var(--border-subtle)] bg-[var(--bg-base)] font-mono">
              <div className="p-2.5 flex flex-col gap-0.5">
                <span className="text-[11px] text-[var(--text-muted)]">A</span>
                <span className="text-sm font-semibold text-[var(--text-primary)]">{current.a}</span>
              </div>
              <div className="p-2.5 flex flex-col gap-0.5">
                <span className="text-[11px] text-[var(--text-muted)]">B</span>
                <span className="text-sm font-semibold text-[var(--text-primary)]">{current.b}</span>
              </div>
              <div className="p-2.5 flex flex-col gap-0.5">
                <span className="text-[11px] text-[var(--text-muted)]">PC</span>
                <span className="text-sm font-semibold text-[var(--accent-text)]">{current.pc}</span>
              </div>
              <div className="p-2.5 flex flex-col gap-0.5">
                <span className="text-[11px] text-[var(--text-muted)]">SP</span>
                <span className="text-sm font-semibold text-[var(--syntax-opcode)]">{current.sp}</span>
              </div>
            </div>
          </div>

          {/* Flags */}
          <div>
            <div className="text-xs font-medium text-[var(--text-secondary)] mb-2">
              Status flags
            </div>
            <div className="grid grid-cols-5 border border-[var(--border-subtle)] rounded-[var(--radius-sm)] divide-x divide-[var(--border-subtle)] bg-[var(--bg-base)] font-mono text-center">
              {(['S', 'Z', 'AC', 'P', 'CY'] as const).map((flagKey) => {
                const val = current.flags[flagKey];
                return (
                  <div
                    key={flagKey}
                    className={`py-2 transition-colors ${val ? 'bg-[var(--accent-surface)]' : ''}`}
                  >
                    <div className="text-[11px] text-[var(--text-muted)]">{flagKey}</div>
                    <div
                      className={`text-sm font-semibold ${
                        val ? 'text-[var(--accent-text)]' : 'text-[var(--text-secondary)]'
                      }`}
                    >
                      {val}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Memory & I/O Port Output */}
          <div className="grid grid-cols-2 border border-[var(--border-subtle)] rounded-[var(--radius-sm)] divide-x divide-[var(--border-subtle)] bg-[var(--bg-base)] font-mono">
            <div className="px-3 py-2.5 flex items-center justify-between">
              <span className="text-xs text-[var(--syntax-opcode)]">2050H</span>
              <span className="text-sm font-semibold text-[var(--text-primary)]">
                {current.mem2050}
              </span>
            </div>
            <div className="px-3 py-2.5 flex items-center justify-between">
              <span className="text-xs text-[var(--accent-text)]">Port 05H</span>
              <span className="text-sm font-semibold text-[var(--text-primary)]">
                {current.port05}
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* Bottom Link Bar */}
      <div className="px-5 py-2.5 border-t border-[var(--border-subtle)] bg-[var(--bg-panel-raised)]/30 flex items-center justify-between text-xs text-[var(--text-secondary)]">
        <span>Interactive preview · 256 opcodes · 64 KB memory</span>
        <Link
          href="/playground"
          className="text-[var(--accent-text)] hover:text-[var(--accent-hover)] font-medium inline-flex items-center gap-1.5 transition-colors"
        >
          <span>Open full IDE</span>
          <ArrowRight className="w-3.5 h-3.5" />
        </Link>
      </div>
    </div>
  );
}
