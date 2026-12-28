/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Small browser UI helpers shared by more than one screen: wait one paint, stop the browser leaving with unsaved work, resolve a plain or updater state value, and cancel a timeout when its parent signal cancels.
 * PART 2 — FOR AI / DEVELOPERS: Shared component and UI helpers for the browser screens.
 */

/** True when a single word is too long to fit a narrow heading or row without shrinking. */
export const hasVeryLongWord = (value: string) => /\S{16,}/.test(value);

/** One paint before a heavy write, so a phone shows the busy note instead of a frozen screen. */
export const afterPaint = () => new Promise<void>((resolve) => requestAnimationFrame(() => resolve()));

/** Ask the browser to confirm before leaving while there are unsaved typed fields. */
export const onBeforeUnload = (event: BeforeUnloadEvent) => {
  event.preventDefault();
  event.returnValue = '';
};

/** The next reducer value when a setter receives either a plain value or an updater. */
export const resolveStateUpdate = <T,>(prev: T, value: T | ((p: T) => T)): T =>
  typeof value === 'function' ? (value as (p: T) => T)(prev) : value;

/** Aborts the timeout controller when the parent signal aborts. */
export const createAbortOnParent = (timeoutController: AbortController | null) => () => {
  timeoutController?.abort();
};
