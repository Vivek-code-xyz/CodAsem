'use client';

import { useState } from 'react';
import { useCpuStore } from '@/stores/cpuStore';
import { ScrollRegion } from '@/components/ui/ScrollRegion';
import { toHex16Pad, toHex16Prefix, toHex8Prefix } from '@/lib/utils/formatters';

export function StackView() {
  const sp = useCpuStore((state) => state.sp & 0xffff);
  const memory = useCpuStore((state) => state.memory);
  const placedChunks = useCpuStore((state) => state.placedChunks);
  const setSp = useCpuStore((state) => state.setSp);

  const [editingSp, setEditingSp] = useState<string | null>(null);
  const [spError, setSpError] = useState<string | null>(null);

  const programAddrs = new Set<number>();
  placedChunks.forEach((chunk) => {
    chunk.bytes.forEach((_, idx) => {
      programAddrs.add((chunk.address + idx) & 0xffff);
    });
  });

  const nextPushLow = (sp - 2) & 0xffff;
  const nextPushHigh = (sp - 1) & 0xffff;
  const pushWillCollide =
    programAddrs.size > 0 && (programAddrs.has(nextPushLow) || programAddrs.has(nextPushHigh));

  const commitSpEdit = (raw: string) => {
    const cleaned = raw.trim().toUpperCase().replace(/^0X/, '').replace(/H$/, '');
    if (!cleaned || !/^[0-9A-F]{1,4}$/.test(cleaned)) {
      setSpError('Enter a valid 16-bit hex address (0000H–FFFFH).');
      setEditingSp(null);
      return;
    }
    const parsed = parseInt(cleaned, 16);
    if (!isNaN(parsed) && parsed >= 0 && parsed <= 0xffff) {
      setSp(parsed);
      setSpError(null);
    }
    setEditingSp(null);
  };

  // Generate top 8 memory 16-bit words starting at SP
  const stackEntries = Array.from({ length: 8 }).map((_, idx) => {
    const addr = (sp + idx * 2) & 0xffff;
    const low = memory[addr] ?? 0;
    const high = memory[(addr + 1) & 0xffff] ?? 0;
    const val16 = ((high << 8) | low) & 0xffff;

    return {
      offset: idx * 2,
      addr,
      low,
      high,
      val16,
      isTop: idx === 0,
      isProgramOverlap: programAddrs.has(addr) || programAddrs.has((addr + 1) & 0xffff),
    };
  });

  return (
    <div className="w-full h-full flex flex-col min-w-0 font-sans select-none overflow-hidden">
      {/* Header Summary & Editable SP Strip */}
      <div className="px-5 py-2.5 border-b border-[var(--border-subtle)] bg-[var(--bg-panel-raised)]/40 flex flex-wrap items-center justify-between gap-3 flex-none">
        <div className="flex items-center gap-2.5">
          <span className="text-xs font-medium text-[var(--text-secondary)]">Stack pointer (SP)</span>
          <div className="inline-flex items-center rounded-[var(--radius-sm)] border border-[var(--border-default)] bg-[var(--bg-base)] focus-within:border-[var(--accent)] overflow-hidden">
            <input
              type="text"
              maxLength={6}
              value={editingSp !== null ? editingSp : toHex16Pad(sp)}
              onFocus={() => setEditingSp(toHex16Pad(sp))}
              onChange={(e) => {
                setEditingSp(e.target.value.replace(/^0x/i, '').replace(/h$/i, ''));
                if (spError) setSpError(null);
              }}
              onBlur={() => {
                if (editingSp !== null) commitSpEdit(editingSp);
              }}
              onKeyDown={(e) => {
                if (e.key === 'Enter' && editingSp !== null) {
                  commitSpEdit(editingSp);
                  (e.target as HTMLInputElement).blur();
                } else if (e.key === 'Escape') {
                  setEditingSp(null);
                  setSpError(null);
                }
              }}
              className="w-16 px-2 py-1 bg-transparent font-mono text-sm font-semibold text-[var(--accent-text)] text-right outline-none uppercase"
              title="Set custom 16-bit Stack Pointer address (0000H–FFFFH)"
            />
            <span className="px-1.5 py-1 text-xs font-mono font-semibold text-[var(--text-muted)] bg-[var(--bg-panel-raised)] border-l border-[var(--border-subtle)] select-none">
              H
            </span>
          </div>

          {sp !== 0xffff && (
            <button
              type="button"
              onClick={() => {
                setSp(0xffff);
                setSpError(null);
              }}
              className="text-xs text-[var(--text-muted)] hover:text-[var(--text-primary)] px-2 py-1 rounded-[var(--radius-sm)] hover:bg-[var(--bg-panel-hover)] transition-colors cursor-pointer"
              title="Reset SP to top of memory (FFFFH)"
            >
              Reset (FFFFH)
            </button>
          )}
        </div>

        <div className="flex items-baseline gap-2.5">
          <span className="text-xs font-medium text-[var(--text-secondary)]">Top word [SP]</span>
          <span className="font-mono text-sm font-semibold text-[var(--syntax-opcode)]">
            {toHex16Prefix(stackEntries[0]?.val16 ?? 0)}
          </span>
        </div>
      </div>

      {/* Collision / Validation Notice */}
      {(spError || pushWillCollide) && (
        <div className="px-5 py-2 border-b border-[var(--border-subtle)] bg-[var(--chip-rose-bg)]/10 text-xs font-medium text-[var(--chip-rose-bg)] flex-none">
          {spError
            ? spError
            : `Warning: Next PUSH/CALL (writes ${toHex16Prefix(nextPushLow)}–${toHex16Prefix(nextPushHigh)}) will collide with program memory.`}
        </div>
      )}

      {/* Column Headers */}
      <div className="grid grid-cols-12 gap-2 px-5 py-2 border-b border-[var(--border-subtle)] text-xs font-medium text-[var(--text-muted)] flex-none">
        <div className="col-span-3">Offset</div>
        <div className="col-span-3">Address</div>
        <div className="col-span-3 hidden sm:block text-right">Bytes (L / H)</div>
        <div className="col-span-6 sm:col-span-3 text-right">Word (16-bit)</div>
      </div>

      {/* Stack Frames */}
      <ScrollRegion className="flex-1 min-h-0">
        {sp === 0xffff && memory[0xffff] === 0 && memory[0x0000] === 0 ? (
          <div className="p-6 text-center text-sm text-[var(--text-secondary)]">
            Stack is empty at top of memory (<span className="font-mono">0xFFFF</span>). Initialize <span className="font-mono">SP</span> above or in code (e.g. <span className="font-mono">LXI SP, 27FFH</span>).
          </div>
        ) : (
          <div className="divide-y divide-[var(--border-subtle)]">
            {stackEntries.map((entry) => (
              <div
                key={entry.addr}
                className={`grid grid-cols-12 gap-2 items-center px-5 py-2.5 font-mono text-sm transition-colors ${
                  entry.isTop
                    ? 'bg-[var(--accent-surface)] border-l-2 border-l-[var(--accent)]'
                    : 'hover:bg-[var(--bg-panel-raised)]/60'
                }`}
              >
                <div className="col-span-3 flex items-center gap-2 min-w-0">
                  <span
                    className={`text-xs font-semibold whitespace-nowrap ${
                      entry.isTop ? 'text-[var(--accent-text)]' : 'text-[var(--text-muted)]'
                    }`}
                  >
                    {entry.isTop ? 'SP (top)' : `+0x${entry.offset.toString(16).toUpperCase()}`}
                  </span>
                  {entry.isProgramOverlap && (
                    <span className="text-[11px] font-sans font-medium text-[var(--chip-rose-bg)]">
                      Code
                    </span>
                  )}
                </div>

                <div className="col-span-3 text-[var(--text-primary)] font-medium whitespace-nowrap">
                  {toHex16Prefix(entry.addr)}
                </div>

                <div className="col-span-3 hidden sm:flex items-center justify-end gap-2 text-xs text-[var(--text-secondary)] whitespace-nowrap">
                  <span>{toHex8Prefix(entry.low)}</span>
                  <span className="text-[var(--text-muted)]">/</span>
                  <span>{toHex8Prefix(entry.high)}</span>
                </div>

                <div
                  className={`col-span-6 sm:col-span-3 text-right font-semibold whitespace-nowrap ${
                    entry.isTop ? 'text-[var(--accent-text)]' : 'text-[var(--syntax-opcode)]'
                  }`}
                >
                  {toHex16Prefix(entry.val16)}
                </div>
              </div>
            ))}
          </div>
        )}
      </ScrollRegion>
    </div>
  );
}
