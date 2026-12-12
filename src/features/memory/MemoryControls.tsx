'use client';

import { useState } from 'react';
import { useMemoryUiStore, PAGE_SIZE } from './memoryUiStore';
import { parseAssemblyNumber } from '@/lib/emulator/assembler/lexer';
import { ChevronLeft, ChevronRight, CornerDownLeft } from 'lucide-react';

/**
 * Robust helper to parse memory address input in hex (0800, 0800H, 0x0800) or dec (2000)
 */
export function parseMemoryAddressInput(input: string, displayMode: 'HEX' | 'DEC'): number | null {
  const trimmed = input.trim().toUpperCase();
  if (!trimmed) return null;

  let cleaned = trimmed;
  if (cleaned.startsWith('0X')) {
    cleaned = cleaned.slice(2);
    const val = parseInt(cleaned, 16);
    return !isNaN(val) && val >= 0 && val <= 65535 ? val : null;
  }
  if (cleaned.endsWith('H')) {
    cleaned = cleaned.slice(0, -1);
    const val = parseInt(cleaned, 16);
    return !isNaN(val) && val >= 0 && val <= 65535 ? val : null;
  }

  // 1. If in HEX mode, treat all hex alphanumeric strings (e.g. "4050", "2000", "ABCD") as Hexadecimal
  if (displayMode === 'HEX') {
    if (/^[0-9A-F]+$/i.test(cleaned)) {
      const val = parseInt(cleaned, 16);
      return !isNaN(val) && val >= 0 && val <= 65535 ? val : null;
    }
  }

  // 2. If in DEC mode, treat digits as Decimal
  if (displayMode === 'DEC') {
    if (/^\d+$/.test(cleaned)) {
      const val = parseInt(cleaned, 10);
      return !isNaN(val) && val >= 0 && val <= 65535 ? val : null;
    }
  }

  // 3. Fallback to standard assembly number parser
  const std = parseAssemblyNumber(trimmed);
  if (std !== null && std >= 0 && std <= 65535) {
    return std;
  }

  return null;
}

export function MemoryControls() {
  const {
    pageStartAddress,
    nextPage,
    prevPage,
    setPageStartAddress,
    jumpToAddress,
    displayMode,
    setDisplayMode,
  } = useMemoryUiStore();

  const [jumpInput, setJumpInput] = useState('');
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const endAddress = Math.min(65535, pageStartAddress + PAGE_SIZE - 1);

  // Formatted Range Indicator
  const rangeLabel =
    displayMode === 'HEX'
      ? `${pageStartAddress.toString(16).padStart(4, '0').toUpperCase()}H – ${endAddress.toString(16).padStart(4, '0').toUpperCase()}H`
      : `${pageStartAddress} – ${endAddress}`;

  const handleJumpSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!jumpInput.trim()) return;

    const val = parseMemoryAddressInput(jumpInput, displayMode);
    if (val === null) {
      setErrorMessage('Invalid addr (0000H–FFFFH)');
      return;
    }

    setErrorMessage(null);
    jumpToAddress(val);
  };

  const handleGoTop = () => {
    setErrorMessage(null);
    setPageStartAddress(0x0000);
    jumpToAddress(0x0000);
  };

  return (
    <div className="flex flex-col gap-1.5 p-2 bg-[var(--bg-panel-raised)] border-b border-[var(--border-subtle)] font-mono text-xs select-none flex-none">
      {/* Row 1: Search / Go / Error & HEX/DEC Mode Toggle */}
      <div className="flex items-center justify-between gap-1.5">
        {/* Go to Address Form */}
        <form onSubmit={handleJumpSubmit} className="flex items-center gap-1.5 flex-1 min-w-0">
          <div
            className={`flex items-center flex-1 min-w-0 rounded-md bg-[var(--bg-panel)] border text-[var(--text-primary)] overflow-hidden ${
              errorMessage
                ? 'border-rose-500'
                : 'border-[var(--border-default)] focus-within:border-[var(--accent)]'
            }`}
          >
            <input
              type="text"
              placeholder={displayMode === 'HEX' ? 'HEX ADDR (e.g. 2000)' : 'DEC ADDR (e.g. 2000)'}
              value={jumpInput}
              onChange={(e) => {
                const raw = displayMode === 'HEX' ? e.target.value.replace(/0x/i, '').replace(/h$/i, '') : e.target.value;
                setJumpInput(raw);
                if (errorMessage) setErrorMessage(null);
              }}
              className="flex-1 min-w-0 px-2.5 py-1 text-xs font-mono bg-transparent outline-none text-[var(--text-primary)] placeholder:text-[var(--text-muted)] uppercase"
            />
            {displayMode === 'HEX' && (
              <span className="px-2 py-1 text-[11px] font-black text-[var(--accent)] bg-[var(--bg-panel-raised)] border-l border-[var(--border-subtle)] select-none">
                H
              </span>
            )}
          </div>
          <button
            type="submit"
            className="px-2.5 py-1 rounded-md bg-[var(--accent)] text-white hover:bg-[var(--accent-hover)] font-bold text-xs flex items-center gap-1 transition-all shadow-xs cursor-pointer flex-none"
          >
            <span>Go</span>
            <CornerDownLeft className="w-3.5 h-3.5" />
          </button>
        </form>

        {/* HEX / DEC Mode Toggle */}
        <div className="flex items-center p-0.5 rounded-md bg-[var(--bg-panel)] border border-[var(--border-default)] flex-none">
          <button
            onClick={() => setDisplayMode('HEX')}
            className={`px-2.5 py-0.5 text-xs font-bold rounded transition-all cursor-pointer ${
              displayMode === 'HEX'
                ? 'bg-[var(--accent)] text-white shadow-xs'
                : 'text-[var(--text-muted)] hover:text-[var(--text-primary)]'
            }`}
          >
            HEX
          </button>
          <button
            onClick={() => setDisplayMode('DEC')}
            className={`px-2.5 py-0.5 text-xs font-bold rounded transition-all cursor-pointer ${
              displayMode === 'DEC'
                ? 'bg-[var(--accent)] text-white shadow-xs'
                : 'text-[var(--text-muted)] hover:text-[var(--text-primary)]'
            }`}
          >
            DEC
          </button>
        </div>
      </div>

      {/* Inline Error Message */}
      {errorMessage && (
        <div className="text-xs font-bold text-rose-500 px-1">
          {errorMessage}
        </div>
      )}

      {/* Row 2: Top Button + Prev Page + Range Badge + Next Page (Single Consolidated Row) */}
      <div className="flex items-center justify-between gap-1.5 pt-1 border-t border-[var(--border-subtle)]">
        {/* Top Reset Button (Only says "Top") */}
        <button
          onClick={handleGoTop}
          className="px-2.5 py-1 rounded-md bg-[var(--bg-panel)] border border-[var(--border-strong)] text-[var(--text-primary)] hover:bg-[var(--bg-panel-hover)] text-xs font-extrabold transition-all cursor-pointer flex-none"
          title="Reset to Top (0000H)"
        >
          Top
        </button>

        {/* Prev Page Button (<- Prev Page) */}
        <button
          onClick={() => {
            setErrorMessage(null);
            prevPage();
          }}
          disabled={pageStartAddress <= 0}
          className="px-2 py-1 rounded-md bg-[var(--bg-panel)] border border-[var(--border-default)] text-[var(--text-primary)] disabled:opacity-40 hover:bg-[var(--bg-panel-hover)] transition-all font-bold text-xs flex items-center gap-1 cursor-pointer flex-none"
          title="Previous 2000 Addresses"
        >
          <ChevronLeft className="w-3.5 h-3.5" />
          <span className="hidden sm:inline">Prev Page</span>
          <span className="sm:hidden">Prev</span>
        </button>

        {/* Visible Page Range Indicator */}
        <span className="font-extrabold text-[var(--accent)] px-2 py-1 rounded-md bg-[var(--bg-panel)] border border-[var(--border-default)] text-xs truncate min-w-0 text-center flex-1">
          {rangeLabel}
        </span>

        {/* Next Page Button (Next Page ->) */}
        <button
          onClick={() => {
            setErrorMessage(null);
            nextPage();
          }}
          disabled={pageStartAddress + PAGE_SIZE >= 65536}
          className="px-2 py-1 rounded-md bg-[var(--bg-panel)] border border-[var(--border-default)] text-[var(--text-primary)] disabled:opacity-40 hover:bg-[var(--bg-panel-hover)] transition-all font-bold text-xs flex items-center gap-1 cursor-pointer flex-none"
          title="Next 2000 Addresses"
        >
          <span className="hidden sm:inline">Next Page</span>
          <span className="sm:hidden">Next</span>
          <ChevronRight className="w-3.5 h-3.5" />
        </button>
      </div>
    </div>
  );
}
