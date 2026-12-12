'use client';

import React, { useState, useEffect, useCallback, useRef } from 'react';

interface DraggableSplitterProps {
  direction: 'horizontal' | 'vertical'; // horizontal = row-resize (drag up/down); vertical = col-resize (drag left/right)
  onDrag: (delta: number) => void;
  onDragStart?: () => void;
  onDragEnd?: () => void;
  onDoubleClick?: () => void;
  className?: string;
  title?: string;
}

export function DraggableSplitter({
  direction,
  onDrag,
  onDragStart,
  onDragEnd,
  onDoubleClick,
  className = '',
  title,
}: DraggableSplitterProps) {
  const [isDragging, setIsDragging] = useState(false);
  const dragStartRef = useRef<{ x: number; y: number } | null>(null);
  const onDragRef = useRef(onDrag);
  const onDragStartRef = useRef(onDragStart);
  const onDragEndRef = useRef(onDragEnd);

  useEffect(() => {
    onDragRef.current = onDrag;
    onDragStartRef.current = onDragStart;
    onDragEndRef.current = onDragEnd;
  });

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.currentTarget.setPointerCapture(e.pointerId);
    setIsDragging(true);
    dragStartRef.current = { x: e.clientX, y: e.clientY };
    onDragStartRef.current?.();

    document.body.style.userSelect = 'none';
    document.body.style.cursor = direction === 'vertical' ? 'col-resize' : 'row-resize';
  };

  const handlePointerMove = useCallback(
    (e: PointerEvent) => {
      if (!dragStartRef.current) return;

      const deltaX = e.clientX - dragStartRef.current.x;
      const deltaY = e.clientY - dragStartRef.current.y;
      dragStartRef.current = { x: e.clientX, y: e.clientY };

      const delta = direction === 'vertical' ? deltaX : deltaY;
      onDragRef.current(delta);
    },
    [direction]
  );

  const handlePointerUp = useCallback(() => {
    setIsDragging(false);
    dragStartRef.current = null;
    document.body.style.userSelect = '';
    document.body.style.cursor = '';
    onDragEndRef.current?.();
  }, []);

  useEffect(() => {
    if (isDragging) {
      window.addEventListener('pointermove', handlePointerMove);
      window.addEventListener('pointerup', handlePointerUp);
      window.addEventListener('pointercancel', handlePointerUp);
    }
    return () => {
      window.removeEventListener('pointermove', handlePointerMove);
      window.removeEventListener('pointerup', handlePointerUp);
      window.removeEventListener('pointercancel', handlePointerUp);
    };
  }, [isDragging, handlePointerMove, handlePointerUp]);

  return (
    <div
      onPointerDown={handlePointerDown}
      onDoubleClick={onDoubleClick}
      title={title ?? (direction === 'vertical' ? 'Drag left / right (double-click to reset)' : 'Drag up / down (double-click to collapse/expand)')}
      className={`relative select-none touch-none transition-colors z-30 group flex items-center justify-center flex-none before:content-[''] before:absolute ${
        direction === 'vertical'
          ? 'w-1.5 cursor-col-resize h-full bg-[var(--border-subtle)] hover:bg-[var(--accent)] active:bg-[var(--accent)] before:-inset-x-1 before:inset-y-0'
          : 'h-1.5 cursor-row-resize w-full bg-[var(--border-subtle)] hover:bg-[var(--accent)] active:bg-[var(--accent)] before:-inset-y-1 before:inset-x-0'
      } ${isDragging ? 'bg-[var(--accent)] opacity-100' : ''} ${className}`}
    >
      {/* Visual Grip Handle Indicator */}
      <div
        className={`rounded-full transition-transform ${
          direction === 'vertical'
            ? 'w-0.5 h-6 bg-[var(--text-muted)] group-hover:bg-white group-active:bg-white'
            : 'h-0.5 w-8 bg-[var(--text-muted)] group-hover:bg-white group-active:bg-white'
        } ${isDragging ? 'bg-white scale-125' : ''}`}
      />

      {/* Invisible Overlay to block iframe/editor focus stealing while dragging */}
      {isDragging && (
        <div
          className={`fixed inset-0 z-50 pointer-events-auto ${
            direction === 'vertical' ? 'cursor-col-resize' : 'cursor-row-resize'
          }`}
        />
      )}
    </div>
  );
}
