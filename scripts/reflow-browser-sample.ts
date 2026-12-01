/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: A screen that renders nothing counts as a broken screen, not a screen with
 * nothing to reflow. These are the numbers that separate the two, kept out of the browser script so
 * they can be tested without one.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Blank-render verdict for `scripts/verify-reflow-browser.ts`.
 *
 * The reflow gate measures overflow; on its own it passes a page that drew nothing at all, because a
 * blank page has no content past the viewport and no horizontal scroll. This module answers the other
 * half of the question — did the route actually render? — so the gate fails on a crash instead of
 * reporting a clean sweep of empty screens.
 *
 * Floors are deliberately far below every real screen: the emptiest route in the shipped app renders
 * ~17 characters of text into a 402px-tall panel, so 8 characters, 2 visible elements and 40px of
 * main height only trip on a page that never painted.
 */

/** What a route's `#main-content` looked like once the page had settled. */
export type RenderSample = {
  /** `#main-content` exists at all. */
  present: boolean;
  /** Visible text inside `#main-content`, whitespace collapsed (`innerText`). */
  textLength: number;
  /** Descendant elements of `#main-content` that occupy any area at all. */
  visibleElements: number;
  /** `#main-content`'s rendered height in CSS pixels. */
  height: number;
};

/** Fewest characters of text a rendered screen can plausibly show. */
export const MIN_RENDERED_TEXT = 8;
/** Fewest visible descendants a rendered screen can plausibly have. */
export const MIN_RENDERED_ELEMENTS = 2;
/** Shortest main region a rendered screen can plausibly paint. */
export const MIN_RENDERED_HEIGHT = 40;

/**
 * Null when `sample` shows a rendered screen, otherwise the reason it did not render.
 *
 * The message names the measurement that failed so a CI log says whether the app crashed, mounted an
 * empty shell, or never replaced the static HTML.
 */
export const blankRouteProblem = (sample: RenderSample): string | null => {
  if (!sample.present) return '#main-content never rendered (the app did not mount)';
  if (sample.height < MIN_RENDERED_HEIGHT) {
    return `#main-content painted ${Math.round(sample.height)}px tall (blank below ${MIN_RENDERED_HEIGHT}px)`;
  }
  if (sample.visibleElements < MIN_RENDERED_ELEMENTS) {
    return `#main-content rendered ${sample.visibleElements} visible element(s) (needs ${MIN_RENDERED_ELEMENTS})`;
  }
  if (sample.textLength < MIN_RENDERED_TEXT) {
    return `#main-content rendered ${sample.textLength} character(s) of text (needs ${MIN_RENDERED_TEXT})`;
  }
  return null;
};
