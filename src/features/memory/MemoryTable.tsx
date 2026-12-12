'use client';

import { useState, useRef, useEffect } from 'react';
import { useCpuStore } from '@/stores/cpuStore';
import { useMemoryUiStore, PAGE_SIZE } from './memoryUiStore';
import { ScrollRegion } from '@/components/ui/ScrollRegion';
import { MemoryControls } from './MemoryControls';
import { useErrorLogStore } from '@/stores/errorLogStore';

export function MemoryTable() {
  const memory = useCpuStore((state) => state.memory);
  const pc = useCpuStore((state) => state.pc);
  const sp = useCpuStore((state) => state.sp);
  const symbols = useCpuStore((state) => state.symbols);
  const addressMap = useCpuStore((state) => state.addressMap);
  const touchedMemory = useCpuStore((state) => state.touchedMemory);
  const writeMemoryByte = useCpuStore((state) => state.writeMemoryByte);

  const { pageStartAddress, highlightedAddress, displayMode, setHighlightedAddress } = useMemoryUiStore();

  const [editingAddr, setEditingAddr] = useState<number | null>(null);
  const [editVal, setEditVal] = useState('');
  const editInputRef = useRef<HTMLInputElement | null>(null);

  // Map of row element references for internal scroll container auto-centering
  const rowRefs = useRef<Record<number, HTMLTableRowElement | null>>({});

  // Invert symbols map to quickly lookup label by address (address -> label name)
  const labelByAddress: Record<number, string> = {};
  if (symbols) {
    Object.entries(symbols).forEach(([lbl, addr]) => {
      labelByAddress[addr] = lbl;
    });
  }

  // Address map set for code detection
  const codeAddresses = new Set(addressMap.map((m) => m.address));

  // Slice memory to visible page of 2000 bytes
  const sliceLength = Math.min(PAGE_SIZE, 65536 - pageStartAddress);
  const visibleSlice = Array.from({ length: sliceLength }).map((_, idx) => {
    const addr = (pageStartAddress + idx) & 0xffff;
    const byteVal = memory[addr] ?? 0;
    return { addr, byteVal };
  });

  const handleCellClick = (addr: number, currentVal: number) => {
    setEditingAddr(addr);
    setHighlightedAddress(addr);
    if (displayMode === 'HEX') {
      setEditVal(currentVal.toString(16).padStart(2, '0').toUpperCase());
    } else {
      setEditVal(currentVal.toString(10));
    }
  };

  const handleSaveEdit = (addr: number) => {
    if (editingAddr !== addr) return;
    const trimmed = editVal.trim().replace(/^0x/i, '').replace(/h$/i, '');
    const radix = displayMode === 'HEX' ? 16 : 10;
    const parsed = parseInt(trimmed, radix);
    if (!isNaN(parsed) && parsed >= 0 && parsed <= 255) {
      writeMemoryByte(addr, parsed & 0xff);
    } else {
      useErrorLogStore.getState().addEntries([
        {
          severity: 'error',
          message: `Memory Edit Error at address 0x${addr.toString(16).padStart(4, '0').toUpperCase()}: '${trimmed}' is not a valid 8-bit byte value (${displayMode === 'HEX' ? '00-FF hex' : '0-255 dec'}).`,
          source: 'runtime',
        },
      ]);
    }
    setEditingAddr(null);
  };

  // Focus input when editing starts
  useEffect(() => {
    if (editingAddr !== null) {
      editInputRef.current?.focus();
      editInputRef.current?.select();
    }
  }, [editingAddr]);

  // Auto-scroll internal scroll container when highlightedAddress changes
  useEffect(() => {
    if (highlightedAddress !== null) {
      const targetRow = rowRefs.current[highlightedAddress];
      if (targetRow) {
        targetRow.scrollIntoView({ block: 'center', behavior: 'smooth' });
      }
    }
  }, [highlightedAddress, pageStartAddress]);

  return (
    <div className="flex flex-col h-full w-full overflow-hidden bg-[var(--bg-panel)] font-mono text-xs select-none">
      {/* Top Controls & Pagination Toolbar */}
      <MemoryControls />

      {/* Internal Scroll Container for Flat Memory Table */}
      <div className="flex-1 min-h-0">
        <ScrollRegion className="p-0">
          <table className="w-full text-left font-mono text-xs border-collapse">
            <thead className="sticky top-0 bg-[var(--bg-panel-raised)] border-b border-[var(--border-subtle)] z-10 font-sans">
              <tr className="text-xs text-[var(--text-muted)] font-medium select-none">
                <th className="py-2 px-3 w-24 border-r border-[var(--border-subtle)]">Addr</th>
                <th className="py-2 px-3 border-r border-[var(--border-subtle)]">Label</th>
                <th className="py-2 px-3 w-24 border-r border-[var(--border-subtle)]">Data</th>
                <th className="py-2 px-3">Role</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--border-subtle)]">
              {visibleSlice.map(({ addr, byteVal }) => {
                const isPc = addr === pc;
                const isHighlighted = highlightedAddress === addr;
                const isEditing = editingAddr === addr;

                // Format Address
                const addrStr =
                  displayMode === 'HEX'
                    ? `${addr.toString(16).padStart(4, '0').toUpperCase()}H`
                    : addr.toString(10);

                // Format Label
                const labelName = labelByAddress[addr] ?? '-';

                // Format Data Value
                const dataStr =
                  displayMode === 'HEX'
                    ? byteVal.toString(16).padStart(2, '0').toUpperCase()
                    : byteVal.toString(10);

                // Determine Role
                let roleStr = '-';
                if (isPc) {
                  roleStr = 'PC / Opcode';
                } else if (addr === sp) {
                  roleStr = 'SP / Stack Top';
                } else if (addr > sp && addr <= 0xffff) {
                  roleStr = 'Stack';
                } else if (codeAddresses.has(addr)) {
                  roleStr = 'Instruction';
                } else if (touchedMemory.has(addr)) {
                  roleStr = 'Data';
                }

                // Highlighted row styling
                let rowBgClass = 'hover:bg-[var(--bg-panel-hover)] transition-colors';
                if (isPc) {
                  rowBgClass = 'bg-[var(--accent-surface)] font-semibold';
                } else if (isHighlighted) {
                  rowBgClass = 'bg-[var(--bg-panel-raised)] font-semibold';
                }

                return (
                  <tr
                    key={addr}
                    ref={(el) => {
                      rowRefs.current[addr] = el;
                    }}
                    onClick={() => setHighlightedAddress(addr)}
                    className={`h-8 text-xs font-mono cursor-pointer ${rowBgClass}`}
                  >
                    {/* ADDR Cell */}
                    <td className={`py-1.5 px-3 w-24 border-r border-[var(--border-subtle)] font-medium ${isPc ? 'text-[var(--accent-text)] border-l-2 border-l-[var(--accent)]' : 'text-[var(--text-secondary)]'}`}>
                      {addrStr}
                    </td>

                    {/* LABEL Cell */}
                    <td className="py-1.5 px-3 border-r border-[var(--border-subtle)] truncate">
                      {labelName !== '-' ? (
                        <span className="text-[var(--syntax-special)] font-medium">{labelName}</span>
                      ) : (
                        <span className="text-[var(--text-muted)]">-</span>
                      )}
                    </td>

                    {/* DATA Cell (Click to edit) */}
                    <td
                      className="py-1.5 px-3 w-24 border-r border-[var(--border-subtle)] cursor-pointer font-semibold"
                      onClick={(e) => {
                        e.stopPropagation();
                        handleCellClick(addr, byteVal);
                      }}
                    >
                      {isEditing ? (
                        <div className="flex items-center rounded border border-[var(--accent)] bg-[var(--bg-panel)] overflow-hidden">
                          <input
                            ref={editInputRef}
                            type="text"
                            value={editVal}
                            onChange={(e) => {
                              const raw = displayMode === 'HEX' ? e.target.value.replace(/0x/i, '').replace(/h$/i, '') : e.target.value;
                              setEditVal(raw);
                            }}
                            onBlur={() => handleSaveEdit(addr)}
                            onKeyDown={(e) => {
                              if (e.key === 'Enter') handleSaveEdit(addr);
                              if (e.key === 'Escape') setEditingAddr(null);
                            }}
                            maxLength={displayMode === 'HEX' ? 2 : 3}
                            className="w-12 px-1.5 py-0.5 text-right bg-transparent text-[var(--text-primary)] font-mono font-semibold text-xs outline-none uppercase"
                          />
                          {displayMode === 'HEX' && (
                            <span className="px-1.5 py-0.5 text-[10px] font-semibold text-[var(--text-muted)] bg-[var(--bg-panel-raised)] border-l border-[var(--border-subtle)] select-none">
                              H
                            </span>
                          )}
                        </div>
                      ) : (
                        <span className={`${isPc ? 'text-[var(--accent-text)]' : 'text-[var(--text-primary)]'} font-semibold text-xs flex items-center gap-0.5`}>
                          <span>{dataStr}</span>
                          {displayMode === 'HEX' && (
                            <span className="text-[11px] font-medium text-[var(--text-muted)]">H</span>
                          )}
                        </span>
                      )}
                    </td>

                    {/* ROLE Cell */}
                    <td className="py-1.5 px-3 truncate font-sans text-xs">
                      {isPc ? (
                        <span className="text-[var(--accent-text)] font-medium">PC / Opcode</span>
                      ) : roleStr !== '-' ? (
                        <span className={isHighlighted ? 'text-[var(--text-primary)] font-medium' : 'text-[var(--text-secondary)]'}>{roleStr}</span>
                      ) : (
                        <span className="text-[var(--text-muted)]">-</span>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </ScrollRegion>
      </div>
    </div>
  );
}
