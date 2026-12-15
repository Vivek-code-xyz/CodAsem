'use client';

import React, { useState, useRef, useEffect, useCallback, useId } from 'react';
import cardsJson from './cards.json';
import {
  OPEN_DELAY_MS,
  CLOSE_DELAY_MS,
  observeTooltipPosition,
  type ArchCardData,
} from './tooltip';
import './tokens.css';

interface ArchitectureDiagramProps {
  theme?: 'dark' | 'light';
}

const CARDS = cardsJson as ArchCardData[];
const CARD_BY_ID = new Map<string, ArchCardData>(CARDS.map((c) => [c.id, c]));

const DATA_PATHS: Array<{
  id: string;
  d: string;
  bidi?: boolean;
  end?: boolean;
  tag?: { x: number; y: number; text: string };
}> = [
  // Top blocks <-> Internal Bus
  { id: 'path-int-bus', d: 'M 268 112 L 268 144', bidi: true },
  { id: 'path-serial-bus', d: 'M 852 112 L 852 144', bidi: true },
  // Internal Bus <-> Row 2 blocks
  { id: 'path-acc-bus', d: 'M 132 160 L 132 200', bidi: true },
  { id: 'path-temp-bus', d: 'M 292 160 L 292 200', end: true },
  { id: 'path-flags-bus', d: 'M 460 160 L 460 200', bidi: true },
  { id: 'path-ir-bus', d: 'M 684 160 L 684 200', end: true },
  { id: 'path-reg-bus', d: 'M 952 160 L 952 200', bidi: true },
  // Right vertical bus: Internal Bus <-> Data/Address Buffer
  { id: 'path-data-bus', d: 'M 1112 160 L 1112 568', bidi: true },
  // Accumulator -> ALU (90 deg rounded corner)
  {
    id: 'path-acc-alu',
    d: 'M 132 264 L 132 280 Q 132 284 136 284 L 196 284 Q 200 284 200 288 L 200 304',
    end: true,
  },
  // Temp Register -> ALU
  { id: 'path-temp-alu', d: 'M 292 264 L 292 304', end: true },
  // ALU <-> Flags
  {
    id: 'path-alu-flags',
    d: 'M 340 344 L 456 344 Q 460 344 460 340 L 460 264',
    bidi: true,
  },
  // ALU -> Internal Bus (corridor x = 568 between Flags 536 and IR 600)
  {
    id: 'path-alu-bus',
    d: 'M 332 376 L 564 376 Q 568 376 568 372 L 568 160',
    end: true,
  },
  // Register Array -> Address & Data Buffers (/16 split)
  {
    id: 'path-reg-buf',
    d: 'M 952 512 L 952 540 M 952 540 L 904 540 Q 900 540 900 544 L 900 568 M 952 540 L 1044 540 Q 1048 540 1048 544 L 1048 568',
    end: true,
    tag: { x: 966, y: 530, text: '/16' },
  },
];

const CTRL_PATHS: Array<{ id: string; d: string; end?: boolean }> = [
  // IR -> Instruction Decoder
  { id: 'path-ir-dec', d: 'M 684 264 L 684 304', end: true },
  // Instruction Decoder -> Timing & Control
  { id: 'path-dec-ctrl', d: 'M 684 384 L 684 464', end: true },
  // Interrupt Control -> Timing & Control (clean left margin)
  {
    id: 'path-int-ctrl',
    d: 'M 96 84 L 36 84 Q 32 84 32 88 L 32 424 Q 32 428 36 428 L 204 428 Q 208 428 208 432 L 208 464',
    end: true,
  },
  // Timing & Control -> ALU
  {
    id: 'path-ctrl-alu',
    d: 'M 328 464 L 328 436 Q 328 432 324 432 L 248 432 Q 244 432 244 428 L 244 408',
    end: true,
  },
  // Timing & Control -> Register Array
  { id: 'path-ctrl-reg', d: 'M 768 496 L 832 496', end: true },
];

const TOP_INT_PINS = [
  { id: 'pin-intr', x: 128, label: 'INTR', overline: false, dir: 'in' as const },
  { id: 'pin-inta', x: 176, label: 'INTA', overline: true, dir: 'out' as const },
  { id: 'pin-rst55', x: 232, label: 'RST 5.5', overline: false, dir: 'in' as const },
  { id: 'pin-rst65', x: 296, label: 'RST 6.5', overline: false, dir: 'in' as const },
  { id: 'pin-rst75', x: 360, label: 'RST 7.5', overline: false, dir: 'in' as const },
  { id: 'pin-trap', x: 416, label: 'TRAP', overline: false, dir: 'in' as const },
];

const TOP_SERIAL_PINS = [
  { id: 'pin-sid', x: 808, label: 'SID', dir: 'in' as const },
  { id: 'pin-sod', x: 888, label: 'SOD', dir: 'out' as const },
];

const LEFT_PINS = [
  { id: 'pin-vcc', y: 484, label: '+5V' },
  { id: 'pin-gnd', y: 508, label: 'GND' },
  { id: 'pin-x1', y: 536, label: 'X1' },
  { id: 'pin-x2', y: 560, label: 'X2' },
];

const BOTTOM_CTRL_PINS = [
  { id: 'pin-clk', x: 96, label: 'CLK', over: null, dir: 'out' as const },
  { id: 'pin-ready', x: 152, label: 'READY', over: null, dir: 'in' as const },
  { id: 'pin-rd', x: 208, label: 'RD', over: [-7, 7] as [number, number], dir: 'out' as const },
  { id: 'pin-wr', x: 264, label: 'WR', over: [-7, 7] as [number, number], dir: 'out' as const },
  { id: 'pin-ale', x: 320, label: 'ALE', over: null, dir: 'out' as const },
  { id: 'pin-s0', x: 376, label: 'S0', over: null, dir: 'out' as const },
  { id: 'pin-s1', x: 432, label: 'S1', over: null, dir: 'out' as const },
  { id: 'pin-iom', x: 488, label: 'IO/M', over: [3, 14] as [number, number], dir: 'out' as const },
  { id: 'pin-hold', x: 544, label: 'HOLD', over: null, dir: 'in' as const },
  { id: 'pin-hlda', x: 600, label: 'HLDA', over: null, dir: 'out' as const },
  { id: 'pin-reset-in', x: 664, label: 'RESET IN', over: [-26, 26] as [number, number], dir: 'in' as const },
  { id: 'pin-reset-out', x: 744, label: 'RESET OUT', over: null, dir: 'out' as const },
];

const REG_GRID = [
  { id: 'reg-wz', left: 'W', right: 'Z', y: 232, isTemp: true },
  { id: 'reg-bc', left: 'B', right: 'C', y: 272, isTemp: false },
  { id: 'reg-de', left: 'D', right: 'E', y: 312, isTemp: false },
  { id: 'reg-hl', left: 'H', right: 'L', y: 352, isTemp: false },
];

const NODE_EDGE_COLOR: Record<string, string> = {
  'interrupt-control': 'var(--edge-interrupt)',
  'serial-control': 'var(--edge-serial)',
  'internal-bus': 'var(--edge-bus)',
  accumulator: 'var(--edge-acc)',
  'temp-register': 'var(--edge-temp)',
  flags: 'var(--edge-flags)',
  alu: 'var(--edge-alu)',
  'instruction-register': 'var(--edge-ir)',
  'instruction-decoder': 'var(--edge-decoder)',
  'register-array': 'var(--edge-regs)',
  'reg-wz': 'var(--edge-regs)',
  'reg-bc': 'var(--edge-regs)',
  'reg-de': 'var(--edge-regs)',
  'reg-hl': 'var(--edge-regs)',
  'reg-sp': 'var(--edge-regs)',
  'reg-pc': 'var(--edge-regs)',
  'reg-latch': 'var(--edge-regs)',
  'address-buffer': 'var(--edge-addr-buf)',
  'data-address-buffer': 'var(--edge-data-buf)',
  'bus-a15-a8': 'var(--edge-addr-buf)',
  'bus-ad7-ad0': 'var(--edge-data-buf)',
  'timing-control': 'var(--edge-timing)',
  'pin-intr': 'var(--edge-interrupt)',
  'pin-inta': 'var(--edge-interrupt)',
  'pin-rst55': 'var(--edge-interrupt)',
  'pin-rst65': 'var(--edge-interrupt)',
  'pin-rst75': 'var(--edge-interrupt)',
  'pin-trap': 'var(--edge-interrupt)',
  'pin-sid': 'var(--edge-serial)',
  'pin-sod': 'var(--edge-serial)',
  'pin-vcc': 'var(--edge-timing)',
  'pin-gnd': 'var(--edge-timing)',
  'pin-x1': 'var(--edge-timing)',
  'pin-x2': 'var(--edge-timing)',
  'pin-clk': 'var(--edge-timing)',
  'pin-ready': 'var(--edge-timing)',
  'pin-rd': 'var(--edge-timing)',
  'pin-wr': 'var(--edge-timing)',
  'pin-ale': 'var(--edge-timing)',
  'pin-s0': 'var(--edge-timing)',
  'pin-s1': 'var(--edge-timing)',
  'pin-iom': 'var(--edge-timing)',
  'pin-hold': 'var(--edge-timing)',
  'pin-hlda': 'var(--edge-timing)',
  'pin-reset-in': 'var(--edge-timing)',
  'pin-reset-out': 'var(--edge-timing)',
};

/**
 * Datasheet-style interactive 8085 Microprocessor Architecture diagram.
 * Lives entirely inside `.arch`, styled only by scoped CSS tokens.
 */
export function ArchitectureDiagram({ theme = 'dark' }: ArchitectureDiagramProps) {
  const rootRef = useRef<HTMLDivElement | null>(null);
  const cardRef = useRef<HTMLDivElement | null>(null);
  const arrowRef = useRef<HTMLDivElement | null>(null);
  const openTimerRef = useRef<number | null>(null);
  const closeTimerRef = useRef<number | null>(null);
  const cleanupAutoUpdateRef = useRef<(() => void) | null>(null);

  const [hoveredId, setHoveredId] = useState<string | null>(null);
  const [pinnedId, setPinnedId] = useState<string | null>(null);
  const [activeTargetEl, setActiveTargetEl] = useState<Element | null>(null);

  const headingId = useId();
  const tooltipId = useId();

  const activeId = pinnedId ?? hoveredId;
  const activeCard = activeId ? CARD_BY_ID.get(activeId) ?? null : null;
  const relatedSet = new Set(activeCard?.related ?? []);

  const clearTimers = useCallback(() => {
    if (openTimerRef.current !== null) {
      window.clearTimeout(openTimerRef.current);
      openTimerRef.current = null;
    }
    if (closeTimerRef.current !== null) {
      window.clearTimeout(closeTimerRef.current);
      closeTimerRef.current = null;
    }
  }, []);

  const closeAll = useCallback(() => {
    clearTimers();
    setPinnedId(null);
    setHoveredId(null);
    setActiveTargetEl(null);
  }, [clearTimers]);

  useEffect(() => {
    cleanupAutoUpdateRef.current?.();
    cleanupAutoUpdateRef.current = null;

    if (!activeCard || !activeTargetEl || !cardRef.current) return;

    cleanupAutoUpdateRef.current = observeTooltipPosition(
      activeTargetEl,
      cardRef.current,
      arrowRef.current
    );

    return () => {
      cleanupAutoUpdateRef.current?.();
      cleanupAutoUpdateRef.current = null;
    };
  }, [activeCard, activeTargetEl]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') closeAll();
    };
    const onPointerDown = (e: PointerEvent) => {
      const target = e.target as Node | null;
      if (!target) return;
      if (cardRef.current?.contains(target)) return;
      if ((e.target as Element | null)?.closest?.('.node')) return;
      closeAll();
    };
    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('pointerdown', onPointerDown);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('pointerdown', onPointerDown);
      clearTimers();
    };
  }, [closeAll, clearTimers]);

  const scheduleOpen = (id: string, el: Element, immediate = false) => {
    if (pinnedId && pinnedId !== id) return;
    clearTimers();
    if (immediate) {
      setHoveredId(id);
      setActiveTargetEl(el);
      return;
    }
    openTimerRef.current = window.setTimeout(() => {
      setHoveredId(id);
      setActiveTargetEl(el);
    }, OPEN_DELAY_MS);
  };

  const scheduleClose = () => {
    if (pinnedId) return;
    clearTimers();
    closeTimerRef.current = window.setTimeout(() => {
      setHoveredId(null);
      setActiveTargetEl(null);
    }, CLOSE_DELAY_MS);
  };

  const togglePin = (id: string, el: Element, e: React.SyntheticEvent) => {
    e.stopPropagation();
    clearTimers();
    if (pinnedId === id) {
      setPinnedId(null);
      setHoveredId(null);
      setActiveTargetEl(null);
    } else {
      setPinnedId(id);
      setHoveredId(id);
      setActiveTargetEl(el);
    }
  };

  const findNodeTarget = (target: EventTarget | null): { id: string; el: Element } | null => {
    const el = (target as Element | null)?.closest?.('.node[data-id]') ?? null;
    const id = el?.getAttribute('data-id') ?? null;
    return el && id ? { id, el } : null;
  };

  const nodeProps = (id: string, label: string) => ({
    className: `node ${activeId === id ? 'is-active' : ''} ${relatedSet.has(id) ? 'is-related' : ''}`,
    'data-id': id,
    style: { '--node-color': NODE_EDGE_COLOR[id] ?? 'var(--accent)' } as React.CSSProperties,
    role: 'button' as const,
    tabIndex: 0,
    'aria-label': label,
    'aria-describedby': activeId === id ? tooltipId : undefined,
  });

  const pathClass = (id: string, kind: 'data' | 'ctrl') =>
    `arch-path ${kind === 'data' ? 'path-data' : 'path-ctrl'} ${relatedSet.has(id) ? 'is-related' : ''}`;

  return (
    <div
      ref={rootRef}
      className={`arch ${activeCard ? 'has-active' : ''}`}
      data-theme={theme}
      style={
        activeId
          ? ({ '--active-color': NODE_EDGE_COLOR[activeId] ?? 'var(--accent)' } as React.CSSProperties)
          : undefined
      }
      aria-labelledby={headingId}
    >
      {/* Header + Strictly 3-Item Legend */}
      <div className="arch-header">
        <h1 id={headingId} className="arch-title">
          Architecture of the 8085 Microprocessor
        </h1>
        <div className="arch-legend" aria-label="Diagram legend">
          <span className="arch-legend-item">
            <svg width="24" height="8" aria-hidden="true">
              <line x1="0" y1="4" x2="24" y2="4" stroke="var(--bus)" strokeWidth="1.5" />
            </svg>
            <span>Data bus</span>
          </span>
          <span className="arch-legend-item">
            <svg width="24" height="8" aria-hidden="true">
              <line x1="0" y1="4" x2="24" y2="4" stroke="var(--bus)" strokeWidth="1" strokeDasharray="4 3" />
            </svg>
            <span>Control / Signal</span>
          </span>
          <span className="arch-legend-item">
            <svg width="24" height="8" aria-hidden="true">
              <line x1="0" y1="4" x2="24" y2="4" stroke="var(--accent)" strokeWidth="1.75" strokeDasharray="4 3" />
            </svg>
            <span>Selected path</span>
          </span>
        </div>
      </div>

      {/* Responsive SVG Container */}
      <div className="arch-viewport">
        <svg
          viewBox="0 0 1200 720"
          preserveAspectRatio="xMidYMid meet"
          className="arch-svg"
          role="img"
          aria-label="Interactive Intel 8085 Microprocessor block diagram"
          onMouseOver={(e) => {
            const hit = findNodeTarget(e.target);
            if (hit) scheduleOpen(hit.id, hit.el);
          }}
          onMouseOut={(e) => {
            const nextHit = findNodeTarget(e.relatedTarget);
            if (!nextHit) scheduleClose();
          }}
          onFocus={(e) => {
            const hit = findNodeTarget(e.target);
            if (hit) scheduleOpen(hit.id, hit.el, true);
          }}
          onBlur={(e) => {
            const nextHit = findNodeTarget(e.relatedTarget);
            if (!nextHit) scheduleClose();
          }}
          onClick={(e) => {
            const hit = findNodeTarget(e.target);
            if (hit) togglePin(hit.id, hit.el, e);
          }}
          onKeyDown={(e) => {
            if (e.key === 'Enter' || e.key === ' ') {
              const hit = findNodeTarget(e.target);
              if (hit) {
                e.preventDefault();
                togglePin(hit.id, hit.el, e);
              }
            }
          }}
        >
          <defs>
            <pattern id="arch-dot-grid" width="24" height="24" patternUnits="userSpaceOnUse">
              <circle cx="12" cy="12" r="1" fill="var(--grid-dot)" />
            </pattern>

            {/* Single shared arrowhead: 6px long x 5px wide */}
            <marker
              id="arch-arrow"
              viewBox="0 0 6 5"
              refX="5.5"
              refY="2.5"
              markerWidth="6"
              markerHeight="5"
              orient="auto-start-reverse"
              markerUnits="userSpaceOnUse"
            >
              <polygon points="0,0 6,2.5 0,5" fill="context-stroke" />
            </marker>
          </defs>

          <rect width="1200" height="720" fill="url(#arch-dot-grid)" />

          {/* Orthogonal Control Signal Paths */}
          <g className="arch-reveal-group" style={{ animationDelay: '50ms' }}>
            {CTRL_PATHS.map((p) => (
              <path
                key={p.id}
                d={p.d}
                className={pathClass(p.id, 'ctrl')}
                markerEnd={p.end ? 'url(#arch-arrow)' : undefined}
              />
            ))}
          </g>

          {/* Orthogonal Data Paths */}
          <g className="arch-reveal-group" style={{ animationDelay: '75ms' }}>
            {DATA_PATHS.map((p) => (
              <g key={p.id}>
                <path
                  d={p.d}
                  className={pathClass(p.id, 'data')}
                  markerStart={p.bidi ? 'url(#arch-arrow)' : undefined}
                  markerEnd={p.bidi || p.end ? 'url(#arch-arrow)' : undefined}
                />
                {p.tag && (
                  <g>
                    <line
                      x1={p.tag.x - 18}
                      y1={p.tag.y + 14}
                      x2={p.tag.x - 10}
                      y2={p.tag.y + 6}
                      stroke="var(--bus)"
                      strokeWidth="1.25"
                    />
                    <text
                      x={p.tag.x}
                      y={p.tag.y + 4}
                      fontSize="11"
                      fontFamily="var(--font-mono)"
                      fontWeight="500"
                      fill="var(--text-muted)"
                    >
                      {p.tag.text}
                    </text>
                  </g>
                )}
              </g>
            ))}
          </g>

          {/* Section Micro-Labels (rendered above paths with clean bg mask) */}
          <text
            x="64"
            y="188"
            fontSize="10.5"
            fontWeight="600"
            fontFamily="var(--font-ui)"
            fill="var(--text-muted)"
            stroke="var(--bg)"
            strokeWidth="6"
            paintOrder="stroke"
            letterSpacing="0.06em"
          >
            DATAPATH &amp; ALU
          </text>
          <text
            x="600"
            y="188"
            fontSize="10.5"
            fontWeight="600"
            fontFamily="var(--font-ui)"
            fill="var(--text-muted)"
            stroke="var(--bg)"
            strokeWidth="6"
            paintOrder="stroke"
            letterSpacing="0.06em"
          >
            DECODE &amp; CONTROL
          </text>
          <text
            x="832"
            y="188"
            fontSize="10.5"
            fontWeight="600"
            fontFamily="var(--font-ui)"
            fill="var(--text-muted)"
            stroke="var(--bg)"
            strokeWidth="6"
            paintOrder="stroke"
            letterSpacing="0.06em"
          >
            REGISTER ARRAY
          </text>

          {/* Top External Pins */}
          <g className="arch-reveal-group" style={{ animationDelay: '100ms' }}>
            {TOP_INT_PINS.map((pin) => (
              <g key={pin.id} {...nodeProps(pin.id, `${pin.label} interrupt pin`)}>
                <rect
                  x={pin.x - 24}
                  y="14"
                  width="48"
                  height="24"
                  rx="3"
                  fill="transparent"
                  stroke="transparent"
                  strokeWidth="1"
                  className="pin-hit"
                />
                <text
                  x={pin.x}
                  y="31"
                  textAnchor="middle"
                  fontSize="11"
                  fontWeight="500"
                  fontFamily="var(--font-mono)"
                  fill="var(--text-muted)"
                  className="pin-label"
                >
                  {pin.label}
                </text>
                {pin.overline && (
                  <line
                    x1={pin.x - 14}
                    y1="20"
                    x2={pin.x + 14}
                    y2="20"
                    stroke="var(--text-muted)"
                    strokeWidth="1"
                  />
                )}
                <line
                  x1={pin.x}
                  y1={pin.dir === 'in' ? 40 : 56}
                  x2={pin.x}
                  y2={pin.dir === 'in' ? 56 : 40}
                  stroke="var(--bus)"
                  strokeWidth="1.25"
                  markerEnd="url(#arch-arrow)"
                />
              </g>
            ))}

            {TOP_SERIAL_PINS.map((pin) => (
              <g key={pin.id} {...nodeProps(pin.id, `${pin.label} serial pin`)}>
                <rect
                  x={pin.x - 20}
                  y="14"
                  width="40"
                  height="24"
                  rx="3"
                  fill="transparent"
                  stroke="transparent"
                  strokeWidth="1"
                  className="pin-hit"
                />
                <text
                  x={pin.x}
                  y="31"
                  textAnchor="middle"
                  fontSize="11"
                  fontWeight="500"
                  fontFamily="var(--font-mono)"
                  fill="var(--text-muted)"
                  className="pin-label"
                >
                  {pin.label}
                </text>
                <line
                  x1={pin.x}
                  y1={pin.dir === 'in' ? 40 : 56}
                  x2={pin.x}
                  y2={pin.dir === 'in' ? 56 : 40}
                  stroke="var(--bus)"
                  strokeWidth="1.25"
                  markerEnd="url(#arch-arrow)"
                />
              </g>
            ))}
          </g>

          {/* Row 1: Interrupt Control & Serial I/O Control */}
          <g className="arch-reveal-group" style={{ animationDelay: '125ms' }}>
            <g {...nodeProps('interrupt-control', 'Interrupt Control')}>
              <rect x="96" y="56" width="344" height="56" rx="4" className="node-box arch-hairline" />
              <rect x="96" y="56" width="3" height="56" rx="1" fill="var(--edge-interrupt)" />
              <text x="112" y="79" fontSize="13" fontWeight="600" fontFamily="var(--font-ui)" fill="var(--text)">
                Interrupt Control
              </text>
              <text x="112" y="97" fontSize="11" fontWeight="400" fontFamily="var(--font-ui)" fill="var(--text-muted)">
                TRAP · RST 7.5–5.5 · INTR priority logic
              </text>
            </g>

            <g {...nodeProps('serial-control', 'Serial I/O Control')}>
              <rect x="760" y="56" width="184" height="56" rx="4" className="node-box arch-hairline" />
              <rect x="760" y="56" width="3" height="56" rx="1" fill="var(--edge-serial)" />
              <text x="776" y="79" fontSize="13" fontWeight="600" fontFamily="var(--font-ui)" fill="var(--text)">
                Serial I/O Control
              </text>
              <text x="776" y="97" fontSize="11" fontWeight="400" fontFamily="var(--font-ui)" fill="var(--text-muted)">
                Bit-serial SID / SOD control
              </text>
            </g>
          </g>

          {/* 8-Bit Internal Data Bus */}
          <g className="arch-reveal-group" style={{ animationDelay: '150ms' }}>
            <g {...nodeProps('internal-bus', '8-Bit Internal Data Bus')}>
              <rect x="64" y="144" width="1088" height="16" rx="3" className="node-box-alt arch-hairline" />
              <rect x="64" y="144" width="3" height="16" rx="1" fill="var(--edge-bus)" />
              <text
                x="608"
                y="155.5"
                textAnchor="middle"
                fontSize="11"
                fontWeight="500"
                fontFamily="var(--font-mono)"
                letterSpacing="0.06em"
                fill="var(--text)"
              >
                8-BIT INTERNAL DATA BUS
              </text>
            </g>
          </g>

          {/* Row 2: Accumulator, Temp Register, Flag Register, Instruction Register */}
          <g className="arch-reveal-group" style={{ animationDelay: '175ms' }}>
            <g {...nodeProps('accumulator', 'Accumulator (A)')}>
              <rect x="64" y="200" width="136" height="64" rx="4" className="node-box arch-hairline" />
              <rect x="64" y="200" width="3" height="64" rx="1" fill="var(--edge-acc)" />
              <text x="80" y="226" fontSize="13" fontWeight="600" fontFamily="var(--font-ui)" fill="var(--text)">
                Accumulator
              </text>
              <text x="80" y="245" fontSize="11" fontWeight="400" fontFamily="var(--font-ui)" fill="var(--text-muted)">
                8-bit register A
              </text>
            </g>

            <g {...nodeProps('temp-register', 'Temporary Register')}>
              <rect x="224" y="200" width="136" height="64" rx="4" className="node-box arch-hairline" />
              <rect x="224" y="200" width="3" height="64" rx="1" fill="var(--edge-temp)" />
              <text x="240" y="226" fontSize="13" fontWeight="600" fontFamily="var(--font-ui)" fill="var(--text)">
                Temp Register
              </text>
              <text x="240" y="245" fontSize="11" fontWeight="400" fontFamily="var(--font-ui)" fill="var(--text-muted)">
                8-bit ALU operand
              </text>
            </g>

            <g {...nodeProps('flags', 'Flag Register')}>
              <rect x="384" y="200" width="152" height="64" rx="4" className="node-box arch-hairline" />
              <rect x="384" y="200" width="3" height="64" rx="1" fill="var(--edge-flags)" />
              <text x="400" y="226" fontSize="13" fontWeight="600" fontFamily="var(--font-ui)" fill="var(--text)">
                Flag Register
              </text>
              <text x="400" y="245" fontSize="11" fontWeight="400" fontFamily="var(--font-mono)" fill="var(--text-muted)">
                S · Z · AC · P · CY
              </text>
            </g>

            <g {...nodeProps('instruction-register', 'Instruction Register (IR)')}>
              <rect x="600" y="200" width="168" height="64" rx="4" className="node-box arch-hairline" />
              <rect x="600" y="200" width="3" height="64" rx="1" fill="var(--edge-ir)" />
              <text x="616" y="226" fontSize="13" fontWeight="600" fontFamily="var(--font-ui)" fill="var(--text)">
                Instruction Reg
              </text>
              <text x="616" y="245" fontSize="11" fontWeight="400" fontFamily="var(--font-ui)" fill="var(--text-muted)">
                8-bit fetched opcode
              </text>
            </g>
          </g>

          {/* Row 3: Classic Trapezoid ALU & Instruction Decoder */}
          <g className="arch-reveal-group" style={{ animationDelay: '225ms' }}>
            <g {...nodeProps('alu', 'Arithmetic & Logic Unit')}>
              <polygon
                points="136,304 220,304 244,328 268,304 352,304 324,408 164,408"
                className="node-box arch-hairline"
              />
              <line
                x1="137"
                y1="305"
                x2="165"
                y2="407"
                stroke="var(--edge-alu)"
                strokeWidth="3"
                strokeLinecap="round"
              />
              <text
                x="244"
                y="364"
                textAnchor="middle"
                fontSize="13"
                fontWeight="600"
                fontFamily="var(--font-ui)"
                fill="var(--text)"
              >
                Arithmetic &amp; Logic Unit
              </text>
              <text
                x="244"
                y="383"
                textAnchor="middle"
                fontSize="11"
                fontWeight="400"
                fontFamily="var(--font-ui)"
                fill="var(--text-muted)"
              >
                8-bit ALU engine
              </text>
            </g>

            <g {...nodeProps('instruction-decoder', 'Instruction Decoder')}>
              <rect x="600" y="304" width="168" height="80" rx="4" className="node-box arch-hairline" />
              <rect x="600" y="304" width="3" height="80" rx="1" fill="var(--edge-decoder)" />
              <text x="616" y="334" fontSize="13" fontWeight="600" fontFamily="var(--font-ui)" fill="var(--text)">
                Instruction Decoder
              </text>
              <text x="616" y="354" fontSize="11" fontWeight="400" fontFamily="var(--font-ui)" fill="var(--text-muted)">
                &amp; machine cycle encode
              </text>
            </g>
          </g>

          {/* Right Column: Register Array & Address/Data Buffers */}
          <g className="arch-reveal-group" style={{ animationDelay: '275ms' }}>
            <g {...nodeProps('register-array', 'Register Array')}>
              <rect x="832" y="200" width="240" height="312" rx="4" className="node-box arch-hairline" />
              <rect x="832" y="200" width="3" height="312" rx="1" fill="var(--edge-regs)" />
              <text x="848" y="221" fontSize="13" fontWeight="600" fontFamily="var(--font-ui)" fill="var(--text)">
                Register Array
              </text>
              <line x1="832" y1="232" x2="1072" y2="232" stroke="var(--stroke)" strokeWidth="1" className="arch-hairline" />
              <line x1="952" y1="232" x2="952" y2="392" stroke="var(--stroke)" strokeWidth="1" className="arch-hairline" />
            </g>

            {REG_GRID.map((row) => (
              <g key={row.id} {...nodeProps(row.id, `${row.left} & ${row.right} registers`)}>
                <rect x="833" y={row.y} width="238" height="40" className="node-cell" />
                <text x="848" y={row.y + 24} fontSize="12" fontWeight="500" fontFamily="var(--font-mono)" fill="var(--text)">
                  {row.left}
                </text>
                {row.isTemp && (
                  <text x="866" y={row.y + 24} fontSize="11" fontFamily="var(--font-mono)" fill="var(--text-muted)">
                    temp
                  </text>
                )}
                <text x="938" y={row.y + 24} textAnchor="end" fontSize="11" fontFamily="var(--font-mono)" fill="var(--text-muted)">
                  8
                </text>

                <text x="968" y={row.y + 24} fontSize="12" fontWeight="500" fontFamily="var(--font-mono)" fill="var(--text)">
                  {row.right}
                </text>
                {row.isTemp && (
                  <text x="986" y={row.y + 24} fontSize="11" fontFamily="var(--font-mono)" fill="var(--text-muted)">
                    temp
                  </text>
                )}
                <text x="1058" y={row.y + 24} textAnchor="end" fontSize="11" fontFamily="var(--font-mono)" fill="var(--text-muted)">
                  8
                </text>

                <line x1="832" y1={row.y + 40} x2="1072" y2={row.y + 40} stroke="var(--stroke)" strokeWidth="1" className="arch-hairline" />
              </g>
            ))}

            <g {...nodeProps('reg-sp', 'Stack Pointer (SP)')}>
              <rect x="833" y="392" width="238" height="40" className="node-cell" />
              <text x="848" y="416" fontSize="12" fontWeight="500" fontFamily="var(--font-mono)" fill="var(--text)">
                Stack Pointer (SP)
              </text>
              <text x="1058" y="416" textAnchor="end" fontSize="11" fontFamily="var(--font-mono)" fill="var(--text-muted)">
                16
              </text>
              <line x1="832" y1="432" x2="1072" y2="432" stroke="var(--stroke)" strokeWidth="1" className="arch-hairline" />
            </g>

            <g {...nodeProps('reg-pc', 'Program Counter (PC)')}>
              <rect x="833" y="432" width="238" height="40" className="node-cell" />
              <text x="848" y="456" fontSize="12" fontWeight="500" fontFamily="var(--font-mono)" fill="var(--text)">
                Program Counter (PC)
              </text>
              <text x="1058" y="456" textAnchor="end" fontSize="11" fontFamily="var(--font-mono)" fill="var(--text-muted)">
                16
              </text>
              <line x1="832" y1="472" x2="1072" y2="472" stroke="var(--stroke)" strokeWidth="1" className="arch-hairline" />
            </g>

            <g {...nodeProps('reg-latch', 'Increment / Decrement Latch')}>
              <rect x="833" y="472" width="238" height="40" className="node-cell" />
              <text x="848" y="496" fontSize="12" fontWeight="500" fontFamily="var(--font-mono)" fill="var(--text)">
                Inc / Dec Latch
              </text>
              <text x="1058" y="496" textAnchor="end" fontSize="11" fontFamily="var(--font-mono)" fill="var(--text-muted)">
                16
              </text>
            </g>

            {/* Address Buffer */}
            <g {...nodeProps('address-buffer', 'Address Buffer')}>
              <rect x="832" y="568" width="136" height="64" rx="4" className="node-box arch-hairline" />
              <rect x="832" y="568" width="3" height="64" rx="1" fill="var(--edge-addr-buf)" />
              <text x="848" y="594" fontSize="13" fontWeight="600" fontFamily="var(--font-ui)" fill="var(--text)">
                Address Buffer
              </text>
              <text x="848" y="613" fontSize="11" fontWeight="400" fontFamily="var(--font-mono)" fill="var(--text-muted)">
                8-bit · A15–A8
              </text>
            </g>

            {/* Data / Address Buffer */}
            <g {...nodeProps('data-address-buffer', 'Data / Address Buffer')}>
              <rect x="1000" y="568" width="152" height="64" rx="4" className="node-box arch-hairline" />
              <rect x="1000" y="568" width="3" height="64" rx="1" fill="var(--edge-data-buf)" />
              <text x="1016" y="594" fontSize="13" fontWeight="600" fontFamily="var(--font-ui)" fill="var(--text)">
                Data / Addr Buffer
              </text>
              <text x="1016" y="613" fontSize="11" fontWeight="400" fontFamily="var(--font-mono)" fill="var(--text-muted)">
                8-bit · AD7–AD0
              </text>
            </g>

            {/* External Address & Data Buses */}
            <g {...nodeProps('bus-a15-a8', 'Address Bus A15–A8')}>
              <line x1="900" y1="632" x2="900" y2="672" stroke="var(--bus)" strokeWidth="1.5" markerEnd="url(#arch-arrow)" />
              <line x1="896" y1="654" x2="904" y2="646" stroke="var(--bus)" strokeWidth="1.25" />
              <text x="910" y="654" fontSize="11" fontFamily="var(--font-mono)" fill="var(--text-muted)">/8</text>
              <rect x="836" y="676" width="128" height="24" rx="3" fill="transparent" stroke="transparent" className="pin-hit" />
              <text x="900" y="692" textAnchor="middle" fontSize="11" fontWeight="500" fontFamily="var(--font-mono)" fill="var(--text-muted)" className="pin-label">
                A15–A8 Address
              </text>
            </g>

            <g {...nodeProps('bus-ad7-ad0', 'Multiplexed Address/Data Bus AD7–AD0')}>
              <line x1="1076" y1="632" x2="1076" y2="672" stroke="var(--bus)" strokeWidth="1.5" markerStart="url(#arch-arrow)" markerEnd="url(#arch-arrow)" />
              <line x1="1072" y1="654" x2="1080" y2="646" stroke="var(--bus)" strokeWidth="1.25" />
              <text x="1086" y="654" fontSize="11" fontFamily="var(--font-mono)" fill="var(--text-muted)">/8</text>
              <rect x="1008" y="676" width="136" height="24" rx="3" fill="transparent" stroke="transparent" className="pin-hit" />
              <text x="1076" y="692" textAnchor="middle" fontSize="11" fontWeight="500" fontFamily="var(--font-mono)" fill="var(--text-muted)" className="pin-label">
                AD7–AD0 Addr/Data
              </text>
            </g>
          </g>

          {/* Bottom Left: Timing & Control Unit + Power/Clock/Control Pins */}
          <g className="arch-reveal-group" style={{ animationDelay: '325ms' }}>
            <g {...nodeProps('timing-control', 'Timing and Control Unit')}>
              <rect x="64" y="464" width="704" height="112" rx="4" className="node-box arch-hairline" />
              <rect x="64" y="464" width="3" height="112" rx="1" fill="var(--edge-timing)" />
              <text x="80" y="492" fontSize="13" fontWeight="600" fontFamily="var(--font-ui)" fill="var(--text)">
                Timing &amp; Control Unit
              </text>
              <text x="80" y="512" fontSize="11" fontWeight="400" fontFamily="var(--font-ui)" fill="var(--text-muted)">
                Clock generator, read/write strobes, machine status, DMA handshake &amp; reset
              </text>

              {[
                { x: 80, w: 112, t: 'CLK GEN' },
                { x: 204, w: 136, t: 'CONTROL STROBES' },
                { x: 352, w: 144, t: 'MACHINE STATUS' },
                { x: 508, w: 108, t: 'DMA' },
                { x: 628, w: 124, t: 'RESET' },
              ].map((cell) => (
                <g key={cell.t}>
                  <rect
                    x={cell.x}
                    y="528"
                    width={cell.w}
                    height="32"
                    rx="3"
                    fill="var(--surface-2)"
                    stroke="var(--stroke)"
                    strokeWidth="1"
                    className="arch-hairline"
                  />
                  <text
                    x={cell.x + cell.w / 2}
                    y="548"
                    textAnchor="middle"
                    fontSize="11"
                    fontWeight="500"
                    fontFamily="var(--font-mono)"
                    fill="var(--text-muted)"
                  >
                    {cell.t}
                  </text>
                </g>
              ))}
            </g>

            {/* Left Power & Clock Stubs (16px: x=48..64) */}
            {LEFT_PINS.map((pin) => (
              <g key={pin.id} {...nodeProps(pin.id, `${pin.label} pin`)}>
                <rect x="10" y={pin.y - 11} width="36" height="22" rx="3" fill="transparent" stroke="transparent" className="pin-hit" />
                <text
                  x="42"
                  y={pin.y + 4}
                  textAnchor="end"
                  fontSize="11"
                  fontWeight="500"
                  fontFamily="var(--font-mono)"
                  fill="var(--text-muted)"
                  className="pin-label"
                >
                  {pin.label}
                </text>
                <line x1="48" y1={pin.y} x2="64" y2={pin.y} stroke="var(--bus)" strokeWidth="1.25" markerEnd="url(#arch-arrow)" />
              </g>
            ))}

            {/* Bottom Timing & Control Stubs (16px: y=576..592) */}
            {BOTTOM_CTRL_PINS.map((pin) => (
              <g key={pin.id} {...nodeProps(pin.id, `${pin.label} control pin`)}>
                <line
                  x1={pin.x}
                  y1={pin.dir === 'in' ? 592 : 576}
                  x2={pin.x}
                  y2={pin.dir === 'in' ? 576 : 592}
                  stroke="var(--bus)"
                  strokeWidth="1.25"
                  markerEnd="url(#arch-arrow)"
                />
                <rect
                  x={pin.x - 28}
                  y="596"
                  width="56"
                  height="24"
                  rx="3"
                  fill="transparent"
                  stroke="transparent"
                  className="pin-hit"
                />
                <text
                  x={pin.x}
                  y="612"
                  textAnchor="middle"
                  fontSize="11"
                  fontWeight="500"
                  fontFamily="var(--font-mono)"
                  fill="var(--text-muted)"
                  className="pin-label"
                >
                  {pin.label}
                </text>
                {pin.over && (
                  <line
                    x1={pin.x + pin.over[0]}
                    y1="600"
                    x2={pin.x + pin.over[1]}
                    y2="600"
                    stroke="var(--text-muted)"
                    strokeWidth="1"
                  />
                )}
              </g>
            ))}
          </g>
        </svg>
      </div>

      {/* Single Floating Tooltip / Pinned Card */}
      <div
        ref={cardRef}
        id={tooltipId}
        role="tooltip"
        aria-hidden={!activeCard}
        className={`arch-card ${activeCard ? 'is-open' : ''}`}
        onMouseEnter={clearTimers}
        onMouseLeave={scheduleClose}
      >
        <div ref={arrowRef} className="arch-card-arrow" aria-hidden="true" />
        {activeCard && (
          <>
            <div className="arch-card-head">
              <h2 className="arch-card-title">{activeCard.name}</h2>
              <div className="arch-card-head-right">
                <span className="arch-card-cat">{activeCard.category}</span>
                {pinnedId && (
                  <>
                    <span className="arch-card-pin-badge">Pinned</span>
                    <button
                      type="button"
                      className="arch-card-close"
                      onClick={closeAll}
                      aria-label="Close card"
                    >
                      ×
                    </button>
                  </>
                )}
              </div>
            </div>

            <p className="arch-card-desc">{activeCard.description}</p>

            <dl className="arch-card-facts">
              {activeCard.facts.map((fact) => (
                <React.Fragment key={fact.label}>
                  <dt>{fact.label}</dt>
                  <dd>{fact.value}</dd>
                </React.Fragment>
              ))}
            </dl>

            {activeCard.usedIn && activeCard.usedIn.length > 0 && (
              <div className="arch-card-used">
                <span>Used in:</span>
                {activeCard.usedIn.slice(0, 3).map((mnemonic) => (
                  <span key={mnemonic} className="arch-card-mnemonic">
                    {mnemonic}
                  </span>
                ))}
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
}
