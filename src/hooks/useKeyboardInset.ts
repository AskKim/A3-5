/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: When the keyboard opens over a tall sheet, the sheet shortens instead of
 * hiding the field you are typing in.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Keyboard inset (`src/hooks/useKeyboardInset.ts`).
 *
 * `interactive-widget=resizes-content` in the viewport meta is the browser-native answer, but Safari
 * ignores it: the layout viewport keeps its full height and the keyboard is drawn over the page.
 * `window.visualViewport` still reports the covered height, so this hook publishes it as
 * `--kb-inset` on `<html>` and the sheet utilities in `src/index.css` subtract it from their own
 * `dvh` caps. Nothing reads the variable when the viewport is stable, because the inset is 0 then —
 * a few pixels of toolbar jitter are deliberately floored to 0 so the layout cannot drift.
 */
import { useEffect } from 'react';

/** Anything smaller than this is browser chrome moving, not a keyboard. */
export const KEYBOARD_INSET_FLOOR_PX = 24;

export interface ViewportMetrics {
  /** `window.innerHeight` — the layout viewport the page is laid out in. */
  layoutHeight: number;
  /** `visualViewport.height` — what is actually visible. */
  viewportHeight: number;
  /** `visualViewport.offsetTop` — how far the visible area is scrolled down the layout viewport. */
  viewportOffsetTop?: number;
}

/**
 * How many pixels the on-screen keyboard (or anything else overlaying the page) is covering.
 *
 * Pure so it can be tested without a browser, and floored so a toolbar sliding away does not
 * resize every sheet.
 */
export function keyboardInsetFor({
  layoutHeight,
  viewportHeight,
  viewportOffsetTop = 0,
}: ViewportMetrics): number {
  if (!Number.isFinite(layoutHeight) || !Number.isFinite(viewportHeight)) return 0;
  const covered = layoutHeight - (viewportHeight + viewportOffsetTop);
  if (!Number.isFinite(covered) || covered < KEYBOARD_INSET_FLOOR_PX) return 0;
  return Math.round(covered);
}

/** Publishes the covered height as `--kb-inset` for as long as the shell is mounted. */
export function useKeyboardInset(): void {
  useEffect(() => {
    if (typeof window === 'undefined' || !window.visualViewport) return;
    const viewport = window.visualViewport;
    const root = document.documentElement;
    let frame = 0;

    const apply = (): void => {
      frame = 0;
      const inset = keyboardInsetFor({
        layoutHeight: window.innerHeight,
        viewportHeight: viewport.height,
        viewportOffsetTop: viewport.offsetTop,
      });
      root.style.setProperty('--kb-inset', `${inset}px`);
    };

    const schedule = (): void => {
      if (frame) return;
      frame = window.requestAnimationFrame(apply);
    };

    apply();
    viewport.addEventListener('resize', schedule);
    viewport.addEventListener('scroll', schedule);
    window.addEventListener('orientationchange', schedule);

    return () => {
      if (frame) window.cancelAnimationFrame(frame);
      viewport.removeEventListener('resize', schedule);
      viewport.removeEventListener('scroll', schedule);
      window.removeEventListener('orientationchange', schedule);
      root.style.removeProperty('--kb-inset');
    };
  }, []);
}
