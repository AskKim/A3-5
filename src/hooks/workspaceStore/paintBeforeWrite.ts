/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * Wait for the browser to paint what is already committed to the DOM.
 *
 * The restore, import, species-migration and OPFS paths all set a status note and then run a
 * synchronous SQLite write in the same task, so the note never reaches the screen until the write
 * is done — the user sees a frozen app with no progress. Awaiting one frame between the two splits
 * the work: the note paints, then the write runs.
 */
export function nextPaint(): Promise<void> {
  return new Promise((resolve) => {
    const afterFrame = () => setTimeout(resolve, 0);
    if (typeof requestAnimationFrame === 'function') {
      requestAnimationFrame(afterFrame);
      return;
    }
    setTimeout(resolve, 0);
  });
}
