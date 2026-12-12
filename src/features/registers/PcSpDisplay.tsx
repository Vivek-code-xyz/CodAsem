'use client';

import { useCpuStore } from '@/stores/cpuStore';
import { toHex16Prefix } from '@/lib/utils/formatters';

export function PcSpDisplay() {
  const pc = useCpuStore((state) => state.pc & 0xffff);
  const sp = useCpuStore((state) => state.sp & 0xffff);

  const pcHex = toHex16Prefix(pc);
  const spHex = toHex16Prefix(sp);
  return (
    <div className="grid grid-cols-2 border border-[var(--border-subtle)] rounded-[var(--radius-sm)] overflow-hidden divide-x divide-[var(--border-subtle)] bg-[var(--bg-panel)] select-none">
      {/* PC */}
      <div className="px-3.5 py-3 flex flex-col gap-1">
        <div className="flex items-center justify-between">
          <span className="text-xs font-medium text-[var(--text-secondary)]">PC</span>
          <span className="text-xs font-mono text-[var(--text-muted)]">16-bit</span>
        </div>
        <span className="font-mono font-semibold text-[var(--accent-text)] text-lg">
          {pcHex}
        </span>
      </div>

      {/* SP */}
      <div className="px-3.5 py-3 flex flex-col gap-1">
        <div className="flex items-center justify-between">
          <span className="text-xs font-medium text-[var(--text-secondary)]">SP</span>
          <span className="text-xs font-mono text-[var(--text-muted)]">16-bit</span>
        </div>
        <span className="font-mono font-semibold text-[var(--syntax-opcode)] text-lg">
          {spHex}
        </span>
      </div>
    </div>
  );
}
