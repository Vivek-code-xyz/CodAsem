'use client';

import { useState } from 'react';
import { useCpuStore } from '@/stores/cpuStore';
import { CpuRegisters } from '@/lib/emulator/core/types';
import { toHex8Prefix, toHex16Prefix } from '@/lib/utils/formatters';

interface RegisterCardProps {
  pairName?: 'BC' | 'DE' | 'HL';
  singleReg?: keyof CpuRegisters;
}

export function RegisterCard({ pairName, singleReg }: RegisterCardProps) {
  const registers = useCpuStore((state) => state.registers);
  const [show16Bit, setShow16Bit] = useState(false);

  const cellClass = 'flex flex-col justify-between px-3.5 py-3 min-h-[76px] select-none';

  if (singleReg) {
    const val8 = (registers[singleReg] ?? 0) & 0xff;
    const hex8 = toHex8Prefix(val8);

    return (
      <div className={cellClass}>
        <div className="flex items-center justify-between">
          <span className="text-xs font-medium text-[var(--syntax-opcode)]">A (Acc)</span>
          <span className="text-xs font-mono text-[var(--text-muted)]">8-bit</span>
        </div>
        <span className="font-mono font-semibold text-[var(--text-primary)] text-lg">
          {hex8}
        </span>
      </div>
    );
  }

  if (!pairName) return null;

  const regHigh = pairName[0] as keyof CpuRegisters;
  const regLow = pairName[1] as keyof CpuRegisters;

  const valHigh = (registers[regHigh] ?? 0) & 0xff;
  const valLow = (registers[regLow] ?? 0) & 0xff;
  const val16 = ((valHigh << 8) | valLow) & 0xffff;

  const hexHigh = toHex8Prefix(valHigh);
  const hexLow = toHex8Prefix(valLow);
  const hex16 = toHex16Prefix(val16);

  return (
    <div className={cellClass}>
      <div className="flex items-center justify-between">
        <span className="text-xs font-medium text-[var(--accent-text)]">Pair {pairName}</span>
        <button
          onClick={() => setShow16Bit(!show16Bit)}
          className="text-xs font-mono px-1.5 py-0.5 rounded-[var(--radius-sm)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-panel-hover)] transition-colors cursor-pointer"
          title="Toggle 8-bit / 16-bit view"
        >
          {show16Bit ? '16-bit' : '8-bit'}
        </button>
      </div>

      <div className="flex items-center font-mono w-full">
        {show16Bit ? (
          <span className="font-semibold text-[var(--text-primary)] text-lg">
            {hex16}
          </span>
        ) : (
          <div className="grid grid-cols-2 gap-2 w-full items-center">
            <div className="flex items-baseline gap-1">
              <span className="text-[var(--text-muted)] text-xs">{regHigh}</span>
              <span className="font-semibold text-[var(--text-primary)] text-base">{hexHigh}</span>
            </div>
            <div className="flex items-baseline gap-1">
              <span className="text-[var(--text-muted)] text-xs">{regLow}</span>
              <span className="font-semibold text-[var(--text-primary)] text-base">{hexLow}</span>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
