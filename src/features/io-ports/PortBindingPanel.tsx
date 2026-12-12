'use client';

import { useState } from 'react';
import { usePortsStore, PortNumber } from '@/stores/portsStore';
import { parseAssemblyNumber } from '@/lib/emulator/assembler/lexer';
import { Plus, Trash2 } from 'lucide-react';

function formatPortHex(val: number): string {
  return `0x${(val & 0xff).toString(16).padStart(2, '0').toUpperCase()}`;
}

function formatPortAddr(portNum: number): string {
  return `${(portNum & 0xff).toString(16).padStart(2, '0').toUpperCase()}H`;
}

export function PortBindingPanel() {
  const {
    ports,
    addPort,
    removePort,
    setBoundLabel,
    setInputValue,
    toggleScreenVisible,
    clearPort,
  } = usePortsStore();

  const portNumbers = Object.keys(ports)
    .map(Number)
    .sort((a, b) => a - b);

  // Track active editing buffer for the currently focused port input
  const [editingInput, setEditingInput] = useState<{ port: PortNumber; text: string } | null>(null);

  // Add port form state
  const [newPortInput, setNewPortInput] = useState('');
  const [newPortLabel, setNewPortLabel] = useState('');
  const [portError, setPortError] = useState<string | null>(null);

  const handleAddPort = (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = newPortInput.trim().toUpperCase().replace(/^0X/, '').replace(/H$/, '');
    if (!cleaned || !/^[0-9A-F]{1,2}$/.test(cleaned)) {
      setPortError('Enter a valid 8-bit hex port (00H–FFH).');
      return;
    }
    const portNum = parseInt(cleaned, 16);
    if (isNaN(portNum) || portNum < 0 || portNum > 255) {
      setPortError('Port must be between 00H and FFH.');
      return;
    }
    addPort(portNum, newPortLabel);
    setNewPortInput('');
    setNewPortLabel('');
    setPortError(null);
  };

  const handleInputChange = (portNum: PortNumber, text: string) => {
    setEditingInput({ port: portNum, text });

    const trimmed = text.trim().toUpperCase();
    if (!trimmed) return;

    let parsed: number | null = null;
    if (trimmed.startsWith('0X')) {
      const hexVal = parseInt(trimmed.slice(2), 16);
      if (!isNaN(hexVal)) parsed = hexVal;
    } else if (trimmed.endsWith('H')) {
      const hexVal = parseInt(trimmed.slice(0, -1), 16);
      if (!isNaN(hexVal)) parsed = hexVal;
    } else {
      const std = parseAssemblyNumber(trimmed);
      if (std !== null) {
        parsed = std;
      } else {
        const hexVal = parseInt(trimmed, 16);
        if (!isNaN(hexVal)) parsed = hexVal;
      }
    }

    if (parsed !== null && parsed >= 0 && parsed <= 255) {
      setInputValue(portNum, parsed & 0xff);
    }
  };

  const handleInputBlur = () => {
    setEditingInput(null);
  };

  return (
    <div className="w-full font-sans text-sm select-none">
      {/* Add Port Bar */}
      <form
        onSubmit={handleAddPort}
        className="px-4 py-2.5 border-b border-[var(--border-subtle)] bg-[var(--bg-panel-raised)]/40 flex flex-col gap-1.5"
      >
        <div className="flex flex-wrap items-center gap-2">
          <div className="flex items-center rounded-[var(--radius-sm)] border border-[var(--border-default)] bg-[var(--bg-base)] focus-within:border-[var(--accent)] overflow-hidden w-32">
            <input
              type="text"
              maxLength={4}
              placeholder="Port (00–FF)"
              value={newPortInput}
              onChange={(e) => {
                setNewPortInput(e.target.value.replace(/^0x/i, '').replace(/h$/i, ''));
                if (portError) setPortError(null);
              }}
              className="flex-1 min-w-0 px-2.5 py-1 bg-transparent font-mono text-xs text-[var(--text-primary)] placeholder:text-[var(--text-muted)] outline-none uppercase"
            />
            <span className="px-2 py-1 text-xs font-mono font-semibold text-[var(--text-muted)] bg-[var(--bg-panel-raised)] border-l border-[var(--border-subtle)] select-none">
              H
            </span>
          </div>

          <input
            type="text"
            placeholder="Label (optional)"
            value={newPortLabel}
            onChange={(e) => setNewPortLabel(e.target.value)}
            className="flex-1 min-w-[140px] px-2.5 py-1 rounded-[var(--radius-sm)] bg-[var(--bg-base)] border border-[var(--border-default)] text-xs text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:outline-none focus:border-[var(--accent)]"
          />

          <button
            type="submit"
            className="px-3 py-1 rounded-[var(--radius-sm)] bg-[var(--bg-panel)] border border-[var(--border-default)] hover:border-[var(--accent)] text-xs font-medium text-[var(--text-primary)] hover:text-[var(--accent-text)] transition-colors flex items-center gap-1 cursor-pointer whitespace-nowrap"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Add port</span>
          </button>

          <span className="text-xs text-[var(--text-muted)] ml-auto hidden sm:inline">
            Range: 00H–FFH (256 ports)
          </span>
        </div>
        {portError && <p className="text-xs text-[var(--chip-rose-bg)] font-medium">{portError}</p>}
      </form>

      {/* Active Ports List */}
      {portNumbers.length === 0 ? (
        <div className="p-6 text-center text-sm text-[var(--text-secondary)]">
          No ports configured. Add a port (00H–FFH) above or run an IN/OUT instruction.
        </div>
      ) : (
        <div className="divide-y divide-[var(--border-subtle)]">
          {portNumbers.map((portNum) => {
            const port = ports[portNum];
            if (!port) return null;

            return (
              <div
                key={portNum}
                className="flex flex-wrap items-center justify-between gap-3 px-4 py-2.5 hover:bg-[var(--bg-panel-raised)]/50 transition-colors"
              >
                {/* Port Number & Label Binding Input */}
                <div className="flex items-center gap-2.5 flex-1 min-w-[180px]">
                  <span className="font-mono font-semibold text-[var(--accent-text)] text-sm w-10 flex-none">
                    {formatPortAddr(portNum)}
                  </span>
                  <input
                    type="text"
                    value={port.boundLabel}
                    onChange={(e) => setBoundLabel(portNum, e.target.value)}
                    className="flex-1 min-w-0 px-2.5 py-1 rounded-[var(--radius-sm)] bg-[var(--bg-base)] border border-[var(--border-default)] text-sm text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:outline-none focus:border-[var(--accent)]"
                    placeholder={`Port ${formatPortAddr(portNum)} label`}
                  />
                </div>

                {/* IN Value Input & Actions */}
                <div className="flex items-center gap-2 flex-none">
                  <div className="flex items-center gap-1.5">
                    <span className="text-xs font-medium text-[var(--text-secondary)] whitespace-nowrap">
                      IN
                    </span>
                    <input
                      type="text"
                      maxLength={6}
                      value={editingInput?.port === portNum ? editingInput.text : formatPortHex(port.inputValue ?? 0)}
                      onChange={(e) => handleInputChange(portNum, e.target.value)}
                      onFocus={() => setEditingInput({ port: portNum, text: formatPortHex(port.inputValue ?? 0) })}
                      onBlur={handleInputBlur}
                      className="w-20 px-2 py-1 rounded-[var(--radius-sm)] bg-[var(--bg-base)] border border-[var(--border-default)] font-mono text-sm font-semibold text-[var(--text-primary)] text-center focus:outline-none focus:border-[var(--accent)]"
                      placeholder="0x00"
                    />
                  </div>

                  <button
                    onClick={() => toggleScreenVisible(portNum)}
                    className={`px-3 py-1 rounded-[var(--radius-sm)] border text-xs font-medium transition-colors cursor-pointer whitespace-nowrap ${
                      port.isVisible
                        ? 'bg-[var(--accent)] border-[var(--accent)] text-white'
                        : 'bg-[var(--bg-panel-raised)] border-[var(--border-default)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-panel-hover)]'
                    }`}
                  >
                    {port.isVisible ? 'Screen on' : 'Screen off'}
                  </button>

                  <button
                    onClick={() => clearPort(portNum)}
                    className="px-2.5 py-1 text-xs font-medium rounded-[var(--radius-sm)] border border-[var(--border-subtle)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-panel-hover)] transition-colors cursor-pointer whitespace-nowrap"
                    title="Clear port output"
                  >
                    Clear
                  </button>

                  <button
                    onClick={() => removePort(portNum)}
                    className="p-1.5 rounded-[var(--radius-sm)] text-[var(--text-muted)] hover:text-[var(--chip-rose-bg)] hover:bg-[var(--bg-panel-hover)] transition-colors cursor-pointer"
                    title={`Remove port ${formatPortAddr(portNum)}`}
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
