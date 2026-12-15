import {
  computePosition,
  offset,
  flip,
  shift,
  arrow,
  autoUpdate,
  type Placement,
} from '@floating-ui/dom';

export interface TooltipFact {
  label: string;
  value: string;
}

export interface ArchCardData {
  id: string;
  name: string;
  category: 'Datapath' | 'Control';
  description: string;
  facts: TooltipFact[];
  related: string[];
  usedIn?: string[];
}

export const OPEN_DELAY_MS = 120;
export const CLOSE_DELAY_MS = 80;

/**
 * Computes and applies Floating UI coordinates for the architecture hover card
 * so it never overlaps the hovered SVG target or clips outside the viewport.
 * Preferred placement order: right -> left -> bottom -> top.
 */
export async function positionArchTooltip(
  referenceEl: Element,
  floatingEl: HTMLElement,
  arrowEl: HTMLElement | null
): Promise<Placement> {
  const middleware = [
    offset(10),
    flip({
      fallbackPlacements: ['left', 'bottom', 'top'],
      padding: 12,
    }),
    shift({ padding: 12 }),
    ...(arrowEl ? [arrow({ element: arrowEl, padding: 8 })] : []),
  ];

  const { x, y, placement, middlewareData } = await computePosition(
    referenceEl,
    floatingEl,
    {
      placement: 'right',
      strategy: 'absolute',
      middleware,
    }
  );

  Object.assign(floatingEl.style, {
    left: `${Math.round(x)}px`,
    top: `${Math.round(y)}px`,
  });

  if (arrowEl && middlewareData.arrow) {
    const { x: arrowX, y: arrowY } = middlewareData.arrow;
    const baseSide = placement.split('-')[0] as 'top' | 'right' | 'bottom' | 'left';
    const sideMap: Record<'top' | 'right' | 'bottom' | 'left', string> = {
      top: 'bottom',
      right: 'left',
      bottom: 'top',
      left: 'right',
    };
    const staticSide = sideMap[baseSide] ?? 'left';

    const borderBySide: Record<string, { borderLeft: string; borderTop: string; borderRight: string; borderBottom: string }> = {
      top: { borderLeft: '1px solid var(--card-border)', borderTop: '1px solid var(--card-border)', borderRight: 'none', borderBottom: 'none' },
      bottom: { borderLeft: 'none', borderTop: 'none', borderRight: '1px solid var(--card-border)', borderBottom: '1px solid var(--card-border)' },
      left: { borderLeft: '1px solid var(--card-border)', borderTop: 'none', borderRight: 'none', borderBottom: '1px solid var(--card-border)' },
      right: { borderLeft: 'none', borderTop: '1px solid var(--card-border)', borderRight: '1px solid var(--card-border)', borderBottom: 'none' },
    };

    Object.assign(arrowEl.style, {
      left: arrowX != null ? `${Math.round(arrowX)}px` : '',
      top: arrowY != null ? `${Math.round(arrowY)}px` : '',
      right: '',
      bottom: '',
      [staticSide]: '-5px',
      ...(borderBySide[staticSide] ?? {}),
    });
  }

  return placement;
}

/**
 * Attaches Floating UI autoUpdate loop while a tooltip target is active.
 */
export function observeTooltipPosition(
  referenceEl: Element,
  floatingEl: HTMLElement,
  arrowEl: HTMLElement | null
): () => void {
  return autoUpdate(referenceEl, floatingEl, () => {
    void positionArchTooltip(referenceEl, floatingEl, arrowEl);
  });
}
