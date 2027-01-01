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

// Captured before any test framework can replace the globals, so `nextPaint` keeps
// resolving even when a suite has left fake timers switched on.
const realSetTimeout = globalThis.setTimeout.bind(globalThis);
// requestAnimationFrame is intentionally read from the global at call time, so tests can
// mock/spy on `window.requestAnimationFrame` and observe the call.

export function nextPaint(): Promise<void> {
  return new Promise((resolve) => {
    let done = false;
    const finish = () => {
      if (done) return;
      done = true;
      resolve();
    };
    // Guaranteed to resolve even if a suite has left fake timers on, because the
    // timer below is the real one captured at module load.
    realSetTimeout(finish, UI_YIELD_MS);
    const raf =
      typeof globalThis.requestAnimationFrame === 'function'
        ? globalThis.requestAnimationFrame.bind(globalThis)
        : null;
    if (raf) {
      try {
        raf(() => realSetTimeout(finish, 0));
      } catch {
        /* ignore: the real timer above still resolves */
      }
    }
  });
}
