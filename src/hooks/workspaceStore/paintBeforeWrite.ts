/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: PART 1 — FOR HUMANS: Makes a status note appear on screen before a long save starts, so the app never freezes with no message.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * yields one animation frame so a just-committed note is painted before a synchronous SQLite write.
 *
 * Wait for the browser to paint what is already committed to the DOM.
 *
 * The restore, import, species-migration and OPFS paths all set a status note and then run a
 * synchronous SQLite write in the same task, so the note never reaches the screen until the write
 * is done — the user sees a frozen app with no progress. Awaiting one frame between the two splits
 * the work: the note paints, then the write runs.
 */
import { UI_YIELD_MS } from '@utils/timingConstants';

export function nextPaint(): Promise<void> {
  return new Promise((resolve) => {
    const afterFrame = () => setTimeout(resolve, UI_YIELD_MS);
    if (typeof requestAnimationFrame === 'function') {
      requestAnimationFrame(afterFrame);
      return;
    }
    setTimeout(resolve, UI_YIELD_MS);
  });
}
