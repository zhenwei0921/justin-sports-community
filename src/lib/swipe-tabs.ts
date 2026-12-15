import { useRef } from 'react';

/** Horizontal swipe direction: -1 = finger moved left (go forward), 1 = moved right (go back), 0 = not a deliberate sideways swipe. */
export function swipeDirection(start: { x: number; y: number }, end: { x: number; y: number }, minDistance = 70): -1 | 0 | 1 {
  const dx = end.x - start.x; const dy = end.y - start.y;
  if (Math.abs(dx) < minDistance || Math.abs(dx) < Math.abs(dy) * 2) return 0;
  return dx < 0 ? -1 : 1;
}

/** The tab next to `current` in the swipe direction (finger left → next tab), or undefined at either end. */
export function neighbourTab<T>(tabs: readonly T[], current: T, direction: -1 | 1): T | undefined {
  const at = tabs.indexOf(current);
  return at < 0 ? undefined : tabs[at + (direction < 0 ? 1 : -1)];
}

/** Things that scroll or swipe sideways on their own, or live in a dialog: a swipe that starts there never changes the page tab. */
const OWN_SWIPE = '.plaza-tabs, .arena-tabs, .arena-subtabs, .post-carousel, .slider-row, .amb-carousel, .arena-leaflet, .leaflet-container, select, input, textarea, video, audio, [role="dialog"], [role="slider"]';

/**
 * Touch handlers for a page that moves between its main tabs on a sideways swipe.
 * - A swipe that starts in the optional `subTabs` strip while the page is scrolled to the very top moves between the second-level tabs instead (`level: 'sub'`).
 * - Touches that belong to something drawn above the page (post viewer, dialogs and sheets are portals, but React still bubbles their events here) never count.
 */
export function usePrimarySwipe(onSwipe: (direction: -1 | 1, level: 'main' | 'sub') => void, subTabs?: string) {
  const start = useRef<{ x: number; y: number; level: 'main' | 'sub' } | null>(null);
  return {
    onTouchStart(e: React.TouchEvent) {
      start.current = null;
      const p = e.touches[0]; const target = e.target as Element;
      if (!p || e.touches.length !== 1 || !e.currentTarget.contains(target)) return;
      if (document.querySelector('[role="dialog"][data-state="open"], [data-radix-popper-content-wrapper]')) return;
      const sub = !!subTabs && !!target.closest?.(subTabs) && window.scrollY <= 8;
      if (!sub && target.closest?.(OWN_SWIPE)) return;
      start.current = { x: p.clientX, y: p.clientY, level: sub ? 'sub' : 'main' };
    },
    onTouchEnd(e: React.TouchEvent) { const from = start.current; start.current = null; const p = e.changedTouches[0]; if (!from || !p) return; const direction = swipeDirection(from, { x: p.clientX, y: p.clientY }); if (direction) onSwipe(direction, from.level); },
    onTouchCancel() { start.current = null; },
  };
}
