'use client';

import { useCpuStore } from '@/stores/cpuStore';
import { ScrollRegion } from '@/components/ui/ScrollRegion';
import { toHex8Prefix, toHex16Prefix } from '@/lib/utils/formatters';

export function ExecutionSnapshot() {
  const {
    registers,
    flags,
    pc,
    sp,
    memory,
    initialMemorySnapshot,
    touchedMemory,
    configuredMemoryOverrides,
    isAssembled,
    addressMap,
  } = useCpuStore();

  if (!isAssembled) {
    return (
      <div className="h-full w-full p-6 flex items-center justify-center text-center font-sans select-none">
        <p className="text-sm text-[var(--text-secondary)] max-w-[380px] w-full">
          Assemble and run a program to inspect registers, flags, and modified memory.
        </p>
      </div>
    );
  }

  const codeAddresses = new Set(addressMap.map((m) => m.address));
  const addressSet = new Set<number>();

  touchedMemory.forEach((addr) => {
    if (!codeAddresses.has(addr)) addressSet.add(addr);
  });

  if (configuredMemoryOverrides) {
    Object.keys(configuredMemoryOverrides).forEach((addrStr) => {
      const addr = Number(addrStr);
      if (!codeAddresses.has(addr)) addressSet.add(addr);
    });
  }

  const modifiedAddresses = Array.from(addressSet).sort((a, b) => a - b);

  const regItems = [
    { label: 'A', val: toHex8Prefix(registers.A) },
    { label: 'B', val: toHex8Prefix(registers.B) },
    { label: 'C', val: toHex8Prefix(registers.C) },
    { label: 'D', val: toHex8Prefix(registers.D) },
    { label: 'E', val: toHex8Prefix(registers.E) },
    { label: 'H', val: toHex8Prefix(registers.H) },
    { label: 'L', val: toHex8Prefix(registers.L) },
    { label: 'PC', val: toHex16Prefix(pc), highlight: true },
  ];

  const flagItems = [
    { label: 'CY', active: flags.CY },
    { label: 'Z', active: flags.Z },
    { label: 'S', active: flags.S },
    { label: 'P', active: flags.P },
    { label: 'AC', active: flags.AC },
  ];

  return (
    <ScrollRegion className="h-full">
      <div className="grid grid-cols-1 md:grid-cols-12 md:divide-x divide-[var(--border-subtle)] min-h-full font-sans select-none">
        {/* Left: Registers, Pointers & Flags */}
        <div className="md:col-span-6 p-4 space-y-4">
          <div>
            <div className="flex items-center justify-between mb-2">
              <h4 className="text-xs font-medium text-[var(--text-secondary)]">
                Registers & pointers
              </h4>
              <span className="font-mono text-xs text-[var(--text-muted)]">
                SP {toHex16Prefix(sp)}
              </span>
            </div>

            <div className="grid grid-cols-4 border border-[var(--border-subtle)] rounded-[var(--radius-sm)] overflow-hidden divide-x divide-y divide-[var(--border-subtle)]">
              {regItems.map((item) => (
                <div
                  key={item.label}
                  className={`px-2.5 py-2 flex items-center justify-between gap-1.5 font-mono text-xs sm:text-sm ${
                    item.highlight ? 'bg-[var(--accent-surface)]' : 'bg-[var(--bg-panel)]'
                  }`}
                >
                  <span className="text-xs font-medium text-[var(--text-muted)] flex-none">{item.label}</span>
                  <span
                    className={`font-semibold truncate ${
                      item.highlight ? 'text-[var(--accent-text)] text-xs' : 'text-[var(--text-primary)]'
                    }`}
                  >
                    {item.val}
                  </span>
                </div>
              ))}
            </div>
          </div>

          <div>
            <h4 className="text-xs font-medium text-[var(--text-secondary)] mb-2">
              Flags
            </h4>
            <div className="grid grid-cols-5 border border-[var(--border-subtle)] rounded-[var(--radius-sm)] overflow-hidden divide-x divide-[var(--border-subtle)]">
              {flagItems.map((f) => (
                <div
                  key={f.label}
                  className={`px-2 py-1.5 flex items-center justify-between font-mono text-sm ${
                    f.active ? 'bg-[var(--accent-surface)]' : 'bg-[var(--bg-panel)]'
                  }`}
                >
                  <span className="text-xs text-[var(--text-muted)]">{f.label}</span>
                  <span
                    className={`font-semibold ${
                      f.active ? 'text-[var(--accent-text)]' : 'text-[var(--text-secondary)]'
                    }`}
                  >
                    {f.active ? '1' : '0'}
                  </span>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Right: Modified Memory */}
        <div className="md:col-span-6 p-4 flex flex-col min-w-0 border-t md:border-t-0 border-[var(--border-subtle)]">
          <div className="flex items-center justify-between mb-2">
            <h4 className="text-xs font-medium text-[var(--text-secondary)]">
              Data memory ({modifiedAddresses.length})
            </h4>
            <span className="text-xs text-[var(--text-muted)]">Initial / Final</span>
          </div>

          {modifiedAddresses.length === 0 ? (
            <div className="py-6 text-sm text-[var(--text-secondary)]">
              No data memory locations modified in this run.
            </div>
          ) : (
            <div className="border border-[var(--border-subtle)] rounded-[var(--radius-sm)] divide-y divide-[var(--border-subtle)] overflow-hidden">
              {modifiedAddresses.map((addr) => {
                const prevVal = initialMemorySnapshot ? (initialMemorySnapshot[addr] ?? 0) : 0;
                const currentVal = memory[addr] ?? 0;
                const hasChanged = prevVal !== currentVal;

                return (
                  <div
                    key={addr}
                    className={`px-3 py-2 flex items-center justify-between gap-3 font-mono text-sm ${
                      hasChanged ? 'bg-[var(--accent-surface)]' : 'bg-[var(--bg-panel)]'
                    }`}
                  >
                    <span className="font-semibold text-[var(--syntax-opcode)]">
                      {toHex16Prefix(addr)}
                    </span>

                    <div className="flex items-center gap-3">
                      <span className="text-xs text-[var(--text-muted)]">
                        {toHex8Prefix(prevVal)}
                      </span>
                      <span className="text-xs text-[var(--text-muted)]">/</span>
                      <span
                        className={`font-semibold ${
                          hasChanged ? 'text-[var(--accent-text)]' : 'text-[var(--text-primary)]'
                        }`}
                      >
                        {toHex8Prefix(currentVal)} ({currentVal})
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </ScrollRegion>
  );
}
