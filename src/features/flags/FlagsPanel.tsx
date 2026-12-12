'use client';

import { useCpuStore } from '@/stores/cpuStore';

export function FlagsPanel() {
  const flags = useCpuStore((state) => state.flags);

  const flagList = [
    { key: 'S', label: 'S', name: 'Sign flag', value: flags.S },
    { key: 'Z', label: 'Z', name: 'Zero flag', value: flags.Z },
    { key: 'AC', label: 'AC', name: 'Auxiliary carry', value: flags.AC },
    { key: 'P', label: 'P', name: 'Parity flag', value: flags.P },
    { key: 'CY', label: 'CY', name: 'Carry flag', value: flags.CY },
  ];

  return (
    <div className="grid grid-cols-5 border border-[var(--border-subtle)] rounded-[var(--radius-sm)] overflow-hidden divide-x divide-[var(--border-subtle)] bg-[var(--bg-panel)] select-none">
      {flagList.map((f) => (
        <div
          key={f.key}
          title={`${f.name}: ${f.value ? '1 (Set)' : '0 (Reset)'}`}
          className={`px-2 py-2.5 flex flex-col items-center justify-center gap-0.5 font-mono transition-colors ${
            f.value ? 'bg-[var(--accent-surface)]' : ''
          }`}
        >
          <span className="text-xs text-[var(--text-muted)]">{f.label}</span>
          <span
            className={`text-base font-semibold ${
              f.value ? 'text-[var(--accent-text)]' : 'text-[var(--text-secondary)]'
            }`}
          >
            {f.value ? '1' : '0'}
          </span>
        </div>
      ))}
    </div>
  );
}
