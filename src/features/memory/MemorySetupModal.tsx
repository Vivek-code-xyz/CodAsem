'use client';

import React, { useState, useEffect, useMemo, useCallback } from 'react';
import { useUIStore } from '@/stores/uiStore';
import { useCpuStore, CustomMemoryRow } from '@/stores/cpuStore';
import { useErrorLogStore } from '@/stores/errorLogStore';
import { useFilesStore } from '@/stores/filesStore';
import { usePortsStore } from '@/stores/portsStore';
import { ScrollRegion } from '@/components/ui/ScrollRegion';
import { toHex8Pad, toHex16Pad, toHex16Suffix } from '@/lib/utils/formatters';
import { INSTRUCTION_TABLE } from '@/lib/emulator/instructions/table';
import { Play, StepForward, X, Plus, Trash2, ChevronDown, ChevronRight } from 'lucide-react';

interface MemoryRowItem {
  address: number;
  label: string;
  source: 'code' | 'operand' | 'symbol' | 'custom';
  isCustom?: boolean;
}

/** Parse various hex string formats (e.g. "2050H", "0x2050", "$2050", "2050") to integer */
function parseHexInput(input: string): number | null {
  const trimmed = input.trim();
  if (!trimmed) return null;

  // Suffix 'H' or 'h'
  if (/^[0-9a-fA-F]+[hH]$/.test(trimmed)) {
    const val = parseInt(trimmed.slice(0, -1), 16);
    return isNaN(val) ? null : val;
  }
  // Prefix '0x' or '0X'
  if (/^0[xX][0-9a-fA-F]+$/.test(trimmed)) {
    const val = parseInt(trimmed.slice(2), 16);
    return isNaN(val) ? null : val;
  }
  // Prefix '$'
  if (/^\$[0-9a-fA-F]+$/.test(trimmed)) {
    const val = parseInt(trimmed.slice(1), 16);
    return isNaN(val) ? null : val;
  }
  // Pure Hex or Dec: if contains A-F, parse as Hex, else if <= 65535 parse as hex or dec
  if (/^[0-9a-fA-F]+$/.test(trimmed)) {
    const val = parseInt(trimmed, 16);
    return isNaN(val) ? null : val;
  }
  return null;
}

type AssembleResult = NonNullable<ReturnType<typeof useUIStore.getState>['pendingAssembleResult']>;

/**
 * Scan assembled instructions for IN (0xDB) and OUT (0xD3) hardware ports.
 */
function detectProgramPorts(pendingAssembleResult: AssembleResult): {
  inPorts: number[];
  outPorts: number[];
} {
  const inSet = new Set<number>();
  const outSet = new Set<number>();
  const instructionAddrs = new Set((pendingAssembleResult.addressMap ?? []).map((m) => m.address & 0xffff));

  if (pendingAssembleResult.placedChunks && pendingAssembleResult.placedChunks.length > 0) {
    pendingAssembleResult.placedChunks.forEach((chunk) => {
      const addr = chunk.address & 0xffff;
      if (instructionAddrs.size > 0 && !instructionAddrs.has(addr)) return;
      if (chunk.bytes.length === 2) {
        const opcode = (chunk.bytes[0] ?? 0) & 0xff;
        const port = (chunk.bytes[1] ?? 0) & 0xff;
        if (opcode === 0xdb) inSet.add(port);
        if (opcode === 0xd3) outSet.add(port);
      }
    });
  } else if (pendingAssembleResult.bytes && pendingAssembleResult.bytes.length > 0) {
    const bytes = pendingAssembleResult.bytes;
    let i = 0;
    while (i < bytes.length) {
      const op = (bytes[i] ?? 0) & 0xff;
      const def = INSTRUCTION_TABLE.find((d) => d.opcodeBase === op);
      const size = def?.sizeBytes ?? 1;
      if (op === 0xdb && i + 1 < bytes.length) inSet.add((bytes[i + 1] ?? 0) & 0xff);
      if (op === 0xd3 && i + 1 < bytes.length) outSet.add((bytes[i + 1] ?? 0) & 0xff);
      i += Math.max(1, size);
    }
  }

  return {
    inPorts: Array.from(inSet).sort((a, b) => a - b),
    outPorts: Array.from(outSet).sort((a, b) => a - b),
  };
}

function buildInitialMemoryValues(
  pendingAssembleResult: AssembleResult,
  currentCpuMemory: Uint8Array,
  savedOverrides: Record<number, number>,
  savedCustomRows: CustomMemoryRow[]
): Record<number, number> {
  const initialVals: Record<number, number> = {};
  const codeAddresses = new Set<number>();

  if (pendingAssembleResult.placedChunks && pendingAssembleResult.placedChunks.length > 0) {
    pendingAssembleResult.placedChunks.forEach((chunk) => {
      chunk.bytes.forEach((b, idx) => {
        const addr = (chunk.address + idx) & 0xffff;
        initialVals[addr] = b & 0xff;
        codeAddresses.add(addr);
      });
    });
  } else if (pendingAssembleResult.bytes) {
    const start = pendingAssembleResult.startAddress ?? 0x0000;
    pendingAssembleResult.bytes.forEach((b, idx) => {
      const addr = (start + idx) & 0xffff;
      initialVals[addr] = b & 0xff;
      codeAddresses.add(addr);
    });
  }

  const buffer = new Uint8Array(65536);
  Object.entries(initialVals).forEach(([addr, val]) => {
    buffer[Number(addr)] = val;
  });

  const checkOpcodesWithAddresses = [0x3a, 0x32, 0x2a, 0x22, 0x21, 0x01, 0x11];
  const instructionStartAddrs =
    pendingAssembleResult.placedChunks && pendingAssembleResult.placedChunks.length > 0
      ? pendingAssembleResult.placedChunks.map((c) => c.address & 0xffff)
      : Array.from(codeAddresses);

  instructionStartAddrs.forEach((addr) => {
    if (checkOpcodesWithAddresses.includes(buffer[addr] ?? 0)) {
      const low = buffer[(addr + 1) & 0xffff] ?? 0;
      const high = buffer[(addr + 2) & 0xffff] ?? 0;
      const targetAddr = (high << 8) | low;
      if (targetAddr > 0 && !codeAddresses.has(targetAddr)) {
        initialVals[targetAddr] = (savedOverrides[targetAddr] ?? currentCpuMemory[targetAddr] ?? 0x00) & 0xff;
      }
    }
  });

  savedCustomRows.forEach((cr) => {
    const addr = cr.address & 0xffff;
    if (!codeAddresses.has(addr)) {
      initialVals[addr] = (savedOverrides[addr] ?? currentCpuMemory[addr] ?? 0x00) & 0xff;
    }
  });

  return initialVals;
}

export function MemorySetupModal() {
  const { activeModal, pendingAssembleResult, closeMemorySetupModal } = useUIStore();
  const activeTabId = useFilesStore((state) => state.activeTabId);
  if (activeModal !== 'memory-setup' || !pendingAssembleResult) return null;

  const fileKey = activeTabId ?? '__global__';

  return (
    <MemorySetupModalContent
      key={`${fileKey}-${pendingAssembleResult.startAddress ?? 0}-${pendingAssembleResult.bytes?.length ?? 0}`}
      fileKey={fileKey}
      pendingAssembleResult={pendingAssembleResult}
      closeMemorySetupModal={closeMemorySetupModal}
    />
  );
}

function MemorySetupModalContent({
  fileKey,
  pendingAssembleResult,
  closeMemorySetupModal,
}: {
  fileKey: string;
  pendingAssembleResult: AssembleResult;
  closeMemorySetupModal: () => void;
}) {
  const { loadProgram, run, memory: currentCpuMemory, memorySetupByFile, saveMemorySetupForFile } = useCpuStore();
  const { addEntries, clear } = useErrorLogStore();
  const { ports, setInputValue, setScreenVisible } = usePortsStore();

  const savedFileSetup = memorySetupByFile[fileKey];
  const { inPorts, outPorts } = useMemo(
    () => detectProgramPorts(pendingAssembleResult),
    [pendingAssembleResult]
  );

  const [memoryValues, setMemoryValues] = useState<Record<number, number>>(() =>
    buildInitialMemoryValues(
      pendingAssembleResult,
      currentCpuMemory,
      savedFileSetup?.overrides ?? {},
      savedFileSetup?.customRows ?? []
    )
  );
  const [customRows, setCustomRows] = useState<CustomMemoryRow[]>(
    () => savedFileSetup?.customRows ?? []
  );
  const [portInputs, setPortInputs] = useState<Record<number, number>>(() => {
    const initial: Record<number, number> = {};
    inPorts.forEach((p) => {
      initial[p] = ports[p]?.inputValue ?? 0x00;
    });
    return initial;
  });

  // New Custom Location Form State
  const [newAddrInput, setNewAddrInput] = useState('');
  const [newLabelInput, setNewLabelInput] = useState('');
  const [inputError, setInputError] = useState<string | null>(null);
  const [showProgramBytes, setShowProgramBytes] = useState(false);

  // Real-time preview of fetched byte for currently typed address
  const parsedPreviewAddr = parseHexInput(newAddrInput);
  const fetchedPreviewByte =
    parsedPreviewAddr !== null && parsedPreviewAddr >= 0 && parsedPreviewAddr <= 0xffff
      ? (memoryValues[parsedPreviewAddr] ?? currentCpuMemory[parsedPreviewAddr] ?? 0x00)
      : null;

  // Combine automatic rows and custom added rows
  const allRows: MemoryRowItem[] = useMemo(() => {
    const rows: MemoryRowItem[] = [];
    const seen = new Set<number>();

    // 1. Code & Operand Rows
    if (pendingAssembleResult.placedChunks && pendingAssembleResult.placedChunks.length > 0) {
      const startAddr = pendingAssembleResult.startAddress ?? 0x0000;
      pendingAssembleResult.placedChunks.forEach((chunk) => {
        const opcodeDef = INSTRUCTION_TABLE.find((d) => d.opcodeBase === chunk.bytes[0]);
        const isEntry = chunk.address === startAddr;
        chunk.bytes.forEach((_, idx) => {
          const addr = (chunk.address + idx) & 0xffff;
          if (!seen.has(addr)) {
            seen.add(addr);
            const firstLabel = isEntry
              ? `Entry (${opcodeDef?.mnemonic ?? `0x${toHex16Pad(addr)}`})`
              : opcodeDef
                ? `Instruction (${opcodeDef.mnemonic})`
                : `Data @ 0x${toHex16Pad(addr)}`;
            rows.push({
              address: addr,
              label: idx === 0 ? firstLabel : 'Operand / Data',
              source: 'code',
            });
          }
        });
      });
    } else if (pendingAssembleResult.bytes) {
      const start = pendingAssembleResult.startAddress ?? 0x0000;
      pendingAssembleResult.bytes.forEach((_, idx) => {
        const addr = (start + idx) & 0xffff;
        if (!seen.has(addr)) {
          seen.add(addr);
          rows.push({
            address: addr,
            label: idx === 0 ? `Entry 0x${toHex16Pad(start)}` : 'Opcode / Operand',
            source: 'code',
          });
        }
      });
    }

    // 2. Scan referenced addresses in code
    const buffer = new Uint8Array(65536);
    Object.entries(memoryValues).forEach(([addr, val]) => {
      buffer[Number(addr)] = val;
    });

    const checkOpcodesWithAddresses = [
      { op: 0x3a, name: 'LDA' },
      { op: 0x32, name: 'STA' },
      { op: 0x2a, name: 'LHLD' },
      { op: 0x22, name: 'SHLD' },
      { op: 0x21, name: 'LXI H' },
      { op: 0x01, name: 'LXI B' },
      { op: 0x11, name: 'LXI D' },
    ];

    rows.forEach((r) => {
      if (r.label === 'Operand / Data') return;
      const op = buffer[r.address];
      const match = checkOpcodesWithAddresses.find((item) => item.op === op);
      if (match) {
        const low = buffer[(r.address + 1) & 0xffff] ?? 0;
        const high = buffer[(r.address + 2) & 0xffff] ?? 0;
        const targetAddr = (high << 8) | low;
        if (targetAddr > 0 && !seen.has(targetAddr)) {
          seen.add(targetAddr);
          rows.push({
            address: targetAddr,
            label: `Target of ${match.name} [0x${toHex16Pad(targetAddr)}]`,
            source: 'operand',
          });
        }
      }
    });

    // 3. Custom added rows
    customRows.forEach((cr) => {
      if (!seen.has(cr.address)) {
        seen.add(cr.address);
        rows.push({
          address: cr.address,
          label: cr.label || 'Custom Data Location',
          source: 'custom',
          isCustom: true,
        });
      }
    });

    // 4. Any additional configured or modified addresses in memoryValues
    Object.keys(memoryValues).forEach((addrStr) => {
      const addr = Number(addrStr);
      if (!seen.has(addr)) {
        seen.add(addr);
        rows.push({
          address: addr,
          label: 'Data / Custom Location',
          source: 'custom',
          isCustom: true,
        });
      }
    });

    return rows.sort((a, b) => a.address - b.address);
  }, [pendingAssembleResult, memoryValues, customRows]);

  const handleValueChange = (addr: number, valStr: string) => {
    const parsed = parseHexInput(valStr);
    if (parsed !== null) {
      setMemoryValues((prev) => ({
        ...prev,
        [addr]: parsed & 0xff,
      }));
    }
  };

  const handleAddCustomRow = (e: React.FormEvent) => {
    e.preventDefault();
    setInputError(null);

    const addr = parseHexInput(newAddrInput);
    if (addr === null || addr < 0 || addr > 0xffff) {
      setInputError('Please enter a valid 16-bit address (e.g. 2050H or 0x2050).');
      return;
    }

    const fetchedVal = memoryValues[addr] ?? currentCpuMemory[addr] ?? 0x00;

    setCustomRows((prev) => [
      ...prev.filter((r) => r.address !== addr),
      { address: addr, label: newLabelInput.trim() || 'Custom Memory Location' },
    ]);

    setMemoryValues((prev) => ({
      ...prev,
      [addr]: fetchedVal & 0xff,
    }));

    setNewAddrInput('');
    setNewLabelInput('');
  };

  const handleRemoveRow = (addr: number) => {
    setCustomRows((prev) => prev.filter((r) => r.address !== addr));
    setMemoryValues((prev) => {
      const next = { ...prev };
      delete next[addr];
      return next;
    });
  };

  const applyAndProceed = useCallback(
    (shouldRun: boolean) => {
      if (!pendingAssembleResult.bytes) return;

      const codeAddrSet = new Set<number>();
      if (pendingAssembleResult.placedChunks && pendingAssembleResult.placedChunks.length > 0) {
        pendingAssembleResult.placedChunks.forEach((chunk) => {
          chunk.bytes.forEach((_, idx) => codeAddrSet.add((chunk.address + idx) & 0xffff));
        });
      } else {
        const start = pendingAssembleResult.startAddress ?? 0x0000;
        pendingAssembleResult.bytes.forEach((_, idx) => codeAddrSet.add((start + idx) & 0xffff));
      }

      const dataOverrides: Record<number, number> = {};
      Object.entries(memoryValues).forEach(([addrStr, val]) => {
        const addr = Number(addrStr) & 0xffff;
        if (!codeAddrSet.has(addr)) {
          dataOverrides[addr] = val & 0xff;
        }
      });

      saveMemorySetupForFile(fileKey, dataOverrides, customRows);

      // Apply IN port pre-execution values
      inPorts.forEach((p) => {
        setInputValue(p, (portInputs[p] ?? 0x00) & 0xff);
      });

      // Automatically display OUT port popups without requiring "Screen On"
      outPorts.forEach((p) => {
        setScreenVisible(p, true);
      });

      loadProgram(
        pendingAssembleResult.bytes,
        pendingAssembleResult.startAddress ?? 0x0000,
        pendingAssembleResult.addressMap ?? [],
        pendingAssembleResult.symbols ?? {},
        pendingAssembleResult.placedChunks ?? [],
        memoryValues
      );

      clear('runtime');
      addEntries([
        {
          severity: 'info',
          message: `Loaded program and initialized ${Object.keys(memoryValues).length} memory location(s)${inPorts.length > 0 ? ` and ${inPorts.length} IN port(s)` : ''}.`,
          source: 'runtime',
        },
      ]);

      closeMemorySetupModal();

      if (shouldRun) {
        setTimeout(() => {
          run();
        }, 50);
      }
    },
    [
      pendingAssembleResult,
      memoryValues,
      saveMemorySetupForFile,
      fileKey,
      customRows,
      inPorts,
      portInputs,
      setInputValue,
      outPorts,
      setScreenVisible,
      loadProgram,
      clear,
      addEntries,
      closeMemorySetupModal,
      run,
    ]
  );

  // Global Keyboard Shortcuts inside Modal (Esc = Close, F5/Ctrl+Enter = Run)
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        closeMemorySetupModal();
      } else if (e.key === 'F5' || ((e.ctrlKey || e.metaKey) && e.key === 'Enter')) {
        e.preventDefault();
        applyAndProceed(true);
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [applyAndProceed, closeMemorySetupModal]);

  const dataRows = useMemo(() => allRows.filter((r) => r.source !== 'code'), [allRows]);
  const codeRows = useMemo(() => allRows.filter((r) => r.source === 'code'), [allRows]);

  const renderRow = (row: MemoryRowItem) => {
    const val = memoryValues[row.address] ?? 0x00;
    const isCustom = row.isCustom || row.source === 'custom';

    return (
      <div
        key={row.address}
        className="grid grid-cols-12 gap-3 items-center px-6 py-2.5 hover:bg-[var(--bg-panel-raised)]/60 transition-colors"
      >
        <div className="col-span-3 flex items-baseline gap-2 min-w-0">
          <span className="font-mono font-semibold text-sm text-[var(--text-primary)]">
            {toHex16Suffix(row.address)}
          </span>
          <span className="font-mono text-xs text-[var(--text-muted)]">
            0x{toHex16Pad(row.address)}
          </span>
        </div>

        <div className="col-span-5 min-w-0">
          <span
            className={`block truncate text-sm ${
              row.source === 'operand'
                ? 'text-[var(--syntax-special)] font-medium'
                : isCustom
                  ? 'text-[var(--accent-text)] font-medium'
                  : 'text-[var(--text-secondary)]'
            }`}
          >
            {row.label}
          </span>
        </div>

        <div className="col-span-3 flex items-center justify-end">
          <div className="inline-flex items-center rounded-[var(--radius-sm)] border border-[var(--border-default)] bg-[var(--bg-base)] focus-within:border-[var(--accent)] overflow-hidden">
            <input
              type="text"
              defaultValue={toHex8Pad(val)}
              key={`${row.address}-${val}`}
              onBlur={(e) => {
                handleValueChange(row.address, e.target.value);
                const updatedVal = memoryValues[row.address] ?? val;
                e.target.value = toHex8Pad(updatedVal);
              }}
              onKeyDown={(e) => {
                if (e.key === 'Enter') {
                  (e.target as HTMLInputElement).blur();
                }
              }}
              maxLength={2}
              className="w-12 px-2 py-1 text-right font-mono font-semibold text-sm bg-transparent text-[var(--text-primary)] outline-none uppercase"
              title="Edit byte value in hex (e.g. 05, 2A, FF)"
            />
            <span className="px-2 py-1 text-xs font-mono font-semibold text-[var(--text-muted)] bg-[var(--bg-panel-raised)] border-l border-[var(--border-subtle)] select-none">
              H
            </span>
          </div>
        </div>

        <div className="col-span-1 flex items-center justify-end">
          {isCustom ? (
            <button
              onClick={() => handleRemoveRow(row.address)}
              className="p-1.5 rounded-[var(--radius-sm)] text-[var(--text-muted)] hover:text-[var(--chip-rose-bg)] hover:bg-[var(--bg-panel-hover)] transition-colors cursor-pointer"
              title="Remove memory location"
            >
              <Trash2 className="w-4 h-4" />
            </button>
          ) : (
            <span className="text-xs text-[var(--text-muted)] pr-2">—</span>
          )}
        </div>
      </div>
    );
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-6 bg-black/75 backdrop-blur-xs select-none">
      <div className="w-full max-w-3xl max-h-[86vh] bg-[var(--bg-panel)] border border-[var(--border-default)] rounded-[var(--radius-lg)] shadow-2xl flex flex-col overflow-hidden font-sans">
        {/* Header */}
        <div className="flex items-start justify-between px-6 py-4 border-b border-[var(--border-subtle)] flex-none">
          <div>
            <h3 className="text-base font-semibold text-[var(--text-primary)]">
              Pre-execution memory setup
            </h3>
            <p className="text-sm text-[var(--text-secondary)] mt-0.5">
              Configure initial data bytes before running.
            </p>
          </div>

          <button
            onClick={closeMemorySetupModal}
            className="p-1.5 rounded-[var(--radius-sm)] text-[var(--text-muted)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-panel-hover)] transition-colors cursor-pointer"
            title="Close setup (Esc)"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Scrollable Content */}
        <div className="flex-1 min-h-0 flex flex-col overflow-hidden">
          {/* Column Headers */}
          <div className="grid grid-cols-12 gap-3 px-6 py-2.5 border-b border-[var(--border-subtle)] bg-[var(--bg-panel-raised)]/50 text-xs font-medium text-[var(--text-muted)] flex-none">
            <div className="col-span-3">Address</div>
            <div className="col-span-5">Role</div>
            <div className="col-span-3 text-right">Byte (hex)</div>
            <div className="col-span-1" />
          </div>

          <ScrollRegion className="flex-1 min-h-0">
            {/* Primary Section: User-Focused Data / Target / Custom Locations */}
            {dataRows.length > 0 ? (
              <div className="divide-y divide-[var(--border-subtle)]">
                {dataRows.map(renderRow)}
              </div>
            ) : inPorts.length === 0 ? (
              <div className="px-6 py-6 text-sm text-[var(--text-secondary)] border-b border-[var(--border-subtle)]">
                No data addresses referenced in code. Add an address below or run as-is.
              </div>
            ) : null}

            {/* Input Ports (IN instructions) Section */}
            {inPorts.length > 0 && (
              <div className="border-t border-[var(--border-subtle)]">
                <div className="px-6 py-2 bg-[var(--bg-panel-raised)]/40 border-b border-[var(--border-subtle)] text-xs font-medium text-[var(--text-secondary)]">
                  Input ports (IN)
                </div>
                <div className="divide-y divide-[var(--border-subtle)]">
                  {inPorts.map((port) => {
                    const pVal = portInputs[port] ?? 0x00;
                    const portHex = toHex8Pad(port);
                    return (
                      <div
                        key={`in-port-${port}`}
                        className="grid grid-cols-12 gap-3 items-center px-6 py-2.5 hover:bg-[var(--bg-panel-raised)]/60 transition-colors"
                      >
                        <div className="col-span-3 flex items-baseline gap-2 min-w-0">
                          <span className="font-mono font-semibold text-sm text-[var(--text-primary)]">
                            {portHex}H
                          </span>
                          <span className="font-mono text-xs text-[var(--text-muted)]">
                            0x{portHex}
                          </span>
                        </div>
                        <div className="col-span-5 min-w-0">
                          <span className="block truncate text-sm text-[var(--accent-text)] font-medium">
                            Input Port for IN [{portHex}H]
                          </span>
                        </div>
                        <div className="col-span-3 flex items-center justify-end">
                          <div className="inline-flex items-center rounded-[var(--radius-sm)] border border-[var(--border-default)] bg-[var(--bg-base)] focus-within:border-[var(--accent)] overflow-hidden">
                            <input
                              type="text"
                              defaultValue={toHex8Pad(pVal)}
                              key={`in-port-input-${port}-${pVal}`}
                              onBlur={(e) => {
                                const parsed = parseHexInput(e.target.value);
                                if (parsed !== null) {
                                  const nextVal = parsed & 0xff;
                                  setPortInputs((prev) => ({ ...prev, [port]: nextVal }));
                                  e.target.value = toHex8Pad(nextVal);
                                } else {
                                  e.target.value = toHex8Pad(pVal);
                                }
                              }}
                              onKeyDown={(e) => {
                                if (e.key === 'Enter') {
                                  (e.target as HTMLInputElement).blur();
                                }
                              }}
                              maxLength={2}
                              aria-label={`Input byte for port ${portHex}H`}
                              className="w-12 px-2 py-1 text-right font-mono font-semibold text-sm bg-transparent text-[var(--text-primary)] outline-none uppercase"
                              title="Edit IN port byte value in hex"
                            />
                            <span className="px-2 py-1 text-xs font-mono font-semibold text-[var(--text-muted)] bg-[var(--bg-panel-raised)] border-l border-[var(--border-subtle)] select-none">
                              H
                            </span>
                          </div>
                        </div>
                        <div className="col-span-1 flex items-center justify-end">
                          <span className="text-xs text-[var(--text-muted)] pr-2">—</span>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}

            {/* Output Ports Auto-Display Notice */}
            {outPorts.length > 0 && (
              <div className="px-6 py-2.5 border-t border-[var(--border-subtle)] bg-[var(--accent-surface)]/40 text-xs text-[var(--text-secondary)]">
                Output port screen{outPorts.length > 1 ? 's' : ''} ({outPorts.map((p) => `${toHex8Pad(p)}H`).join(', ')}) will open automatically on execution.
              </div>
            )}

            {/* Collapsible Program Bytes Section (Collapsed by Default) */}
            {codeRows.length > 0 && (
              <div className="border-t border-[var(--border-subtle)]">
                <button
                  type="button"
                  onClick={() => setShowProgramBytes((prev) => !prev)}
                  className="w-full px-6 py-3 flex items-center justify-between text-sm font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-panel-raised)]/60 transition-colors cursor-pointer"
                >
                  <span className="flex items-center gap-2">
                    {showProgramBytes ? (
                      <ChevronDown className="w-4 h-4 text-[var(--text-muted)]" />
                    ) : (
                      <ChevronRight className="w-4 h-4 text-[var(--text-muted)]" />
                    )}
                    <span>Program bytes ({codeRows.length})</span>
                  </span>
                  <span className="font-mono text-xs text-[var(--text-muted)]">
                    {toHex16Suffix(codeRows[0]!.address)} – {toHex16Suffix(codeRows[codeRows.length - 1]!.address)}
                  </span>
                </button>

                {showProgramBytes && (
                  <div className="divide-y divide-[var(--border-subtle)] border-t border-[var(--border-subtle)] bg-[var(--bg-base)]/30">
                    {codeRows.map(renderRow)}
                  </div>
                )}
              </div>
            )}
          </ScrollRegion>
        </div>

        {/* Inline Add Memory Location Bar */}
        <form
          onSubmit={handleAddCustomRow}
          className="px-6 py-3.5 border-t border-[var(--border-subtle)] bg-[var(--bg-panel-raised)]/40 flex flex-col gap-2 flex-none"
        >
          <div className="flex flex-wrap items-center gap-2.5">
            <div className="flex items-center rounded-[var(--radius-sm)] border border-[var(--border-default)] bg-[var(--bg-base)] focus-within:border-[var(--accent)] overflow-hidden w-44">
              <input
                type="text"
                placeholder="Address (e.g. 2050)"
                value={newAddrInput}
                onChange={(e) => {
                  const raw = e.target.value.replace(/0x/i, '').replace(/h$/i, '');
                  setNewAddrInput(raw);
                  if (inputError) setInputError(null);
                }}
                className="flex-1 min-w-0 px-3 py-1.5 bg-transparent text-[var(--text-primary)] placeholder:text-[var(--text-muted)] font-mono text-sm outline-none uppercase"
              />
              <span className="px-2 py-1.5 text-xs font-mono font-semibold text-[var(--text-muted)] bg-[var(--bg-panel-raised)] border-l border-[var(--border-subtle)] select-none">
                H
              </span>
            </div>

            <span className="text-xs font-mono text-[var(--text-secondary)] min-w-[92px]">
              {fetchedPreviewByte !== null ? `Current: ${toHex8Pad(fetchedPreviewByte)}H` : 'Current: —'}
            </span>

            <input
              type="text"
              placeholder="Label (optional)"
              value={newLabelInput}
              onChange={(e) => setNewLabelInput(e.target.value)}
              className="flex-1 min-w-[140px] px-3 py-1.5 rounded-[var(--radius-sm)] bg-[var(--bg-base)] border border-[var(--border-default)] text-[var(--text-primary)] placeholder:text-[var(--text-muted)] text-sm focus:border-[var(--accent)] outline-none"
            />

            <button
              type="submit"
              className="px-3.5 py-1.5 rounded-[var(--radius-sm)] bg-[var(--bg-panel)] border border-[var(--border-strong)] text-[var(--text-primary)] hover:border-[var(--accent)] hover:text-[var(--accent-text)] text-sm font-medium transition-colors flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
            >
              <Plus className="w-4 h-4" />
              <span>Add</span>
            </button>
          </div>
          {inputError && <p className="text-xs text-[var(--chip-rose-bg)] font-medium">{inputError}</p>}
        </form>

        {/* Action Footer */}
        <div className="px-6 py-3.5 border-t border-[var(--border-subtle)] bg-[var(--bg-panel)] flex items-center justify-between gap-4 flex-none">
          <span className="text-xs text-[var(--text-muted)] whitespace-nowrap">
            {dataRows.length} data · {codeRows.length} program
          </span>

          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={closeMemorySetupModal}
              className="px-3.5 py-1.5 rounded-[var(--radius-sm)] border border-[var(--border-default)] text-sm font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-panel-hover)] transition-colors cursor-pointer whitespace-nowrap"
            >
              Cancel
            </button>

            <button
              type="button"
              onClick={() => applyAndProceed(false)}
              className="px-3.5 py-1.5 rounded-[var(--radius-sm)] bg-[var(--bg-panel-raised)] border border-[var(--border-strong)] text-sm font-medium text-[var(--text-primary)] hover:bg-[var(--bg-panel-hover)] transition-colors flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
              title="Load configured memory without starting execution loop"
            >
              <StepForward className="w-4 h-4 text-[var(--syntax-opcode)]" />
              <span>Load & Step</span>
            </button>

            <button
              type="button"
              onClick={() => applyAndProceed(true)}
              className="px-4 py-1.5 rounded-[var(--radius-sm)] bg-[var(--accent)] hover:bg-[var(--accent-hover)] text-white text-sm font-semibold transition-colors flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
              title="Apply memory changes and run immediately (F5)"
            >
              <Play className="w-3.5 h-3.5 fill-current" />
              <span>Run (F5)</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
