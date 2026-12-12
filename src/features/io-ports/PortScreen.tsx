'use client';

import { useEffect, useRef, useState } from 'react';
import { usePortsStore, PortNumber } from '@/stores/portsStore';
import { ScrollRegion } from '@/components/ui/ScrollRegion';
import { Move, X } from 'lucide-react';

interface PortScreenProps {
  portNumber: PortNumber;
  stackIndex?: number;
  onClose?: () => void;
}

export function PortScreen({ portNumber, stackIndex = 0, onClose }: PortScreenProps) {
  const port = usePortsStore((state) => state.ports[portNumber]);
  const clearPort = usePortsStore((state) => state.clearPort);
  const bottomRef = useRef<HTMLDivElement | null>(null);
  const screenRef = useRef<HTMLDivElement | null>(null);

  // Position state (null before hydration / initial placement)
  const [position, setPosition] = useState<{ x: number; y: number } | null>(null);
  const [isDragging, setIsDragging] = useState(false);
  const dragStartRef = useRef<{ mouseX: number; mouseY: number; startX: number; startY: number } | null>(null);

  const outputLines = port?.outputLines ?? [];
  const boundLabel = port?.boundLabel ?? `PORT ${portNumber}`;

  // Handle Dragging via Mouse Events on CRT Bezel Header
  const handleMouseDown = (e: React.MouseEvent<HTMLDivElement>) => {
    // Don't drag if clicking buttons inside header
    if ((e.target as HTMLElement).closest('button')) return;
    const rect = screenRef.current?.getBoundingClientRect();
    const startX = position?.x ?? rect?.left ?? 16;
    const startY = position?.y ?? rect?.top ?? 16;

    setIsDragging(true);
    dragStartRef.current = {
      mouseX: e.clientX,
      mouseY: e.clientY,
      startX,
      startY,
    };
  };

  useEffect(() => {
    if (!isDragging) return;

    const handleMouseMove = (e: MouseEvent) => {
      if (!dragStartRef.current) return;
      const { mouseX, mouseY, startX, startY } = dragStartRef.current;
      const deltaX = e.clientX - mouseX;
      const deltaY = e.clientY - mouseY;

      const screenWidth = screenRef.current?.offsetWidth ?? 352;
      const screenHeight = screenRef.current?.offsetHeight ?? 256;

      // Clamp position strictly within viewport boundaries
      const clampedX = Math.max(8, Math.min(window.innerWidth - screenWidth - 8, startX + deltaX));
      const clampedY = Math.max(8, Math.min(window.innerHeight - screenHeight - 8, startY + deltaY));

      setPosition({ x: clampedX, y: clampedY });
    };

    const handleMouseUp = () => {
      setIsDragging(false);
      dragStartRef.current = null;
    };

    window.addEventListener('mousemove', handleMouseMove);
    window.addEventListener('mouseup', handleMouseUp);

    return () => {
      window.removeEventListener('mousemove', handleMouseMove);
      window.removeEventListener('mouseup', handleMouseUp);
    };
  }, [isDragging]);

  // Auto-scroll output lines to bottom
  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [outputLines.length]);

  if (!port?.isVisible) return null;

  return (
    <div
      ref={screenRef}
      style={
        position
          ? { left: `${position.x}px`, top: `${position.y}px` }
          : { bottom: `${16 + (stackIndex % 4) * 56}px`, right: '16px' }
      }
      className={`fixed z-50 w-88 max-w-[calc(100vw-1rem)] h-64 bg-[var(--bg-panel)] border border-[var(--border-default)] rounded-[var(--radius-lg)] shadow-2xl flex flex-col overflow-hidden font-sans select-none ${
        isDragging ? 'opacity-95 transition-none' : ''
      }`}
    >
      {/* Draggable Header */}
      <div
        onMouseDown={handleMouseDown}
        className="flex items-center justify-between px-3.5 py-2.5 bg-[var(--bg-panel-raised)] border-b border-[var(--border-subtle)] text-xs font-medium text-[var(--text-primary)] cursor-grab active:cursor-grabbing select-none"
        title="Click and drag to move port display"
      >
        <div className="flex items-center gap-2 truncate">
          <Move className="w-3.5 h-3.5 text-[var(--text-muted)] flex-none" />
          <span className="font-mono text-xs font-semibold text-[var(--accent-text)] flex-none">
            {portNumber.toString(16).padStart(2, '0').toUpperCase()}H
          </span>
          <span className="truncate text-sm font-medium text-[var(--text-primary)]">
            {boundLabel}
          </span>
        </div>
        <div className="flex items-center gap-1.5 flex-none">
          <button
            onClick={() => clearPort(portNumber)}
            className="px-2 py-1 text-xs font-medium rounded-[var(--radius-sm)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-panel-hover)] transition-colors cursor-pointer"
            title="Clear output screen"
          >
            Clear
          </button>
          <button
            onClick={onClose}
            className="p-1 rounded-[var(--radius-sm)] text-[var(--text-muted)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-panel-hover)] transition-colors cursor-pointer"
            title="Hide screen"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {/* Output Content */}
      <div className="flex-1 min-h-0 bg-[var(--bg-base)] p-3.5">
        <ScrollRegion className="h-full">
          {outputLines.length === 0 ? (
            <div className="h-full flex items-center justify-center p-4 text-center">
              <p className="text-sm text-[var(--text-secondary)]">
                Ready. Awaiting <span className="font-mono text-[var(--text-primary)]">OUT</span> instruction output.
              </p>
            </div>
          ) : (
            <div className="space-y-1">
              {outputLines.map((line, idx) => (
                <div
                  key={idx}
                  className="leading-relaxed font-mono text-sm font-medium text-[var(--accent-text)] break-all"
                >
                  {line}
                </div>
              ))}
              <div ref={bottomRef} />
            </div>
          )}
        </ScrollRegion>
      </div>
    </div>
  );
}
