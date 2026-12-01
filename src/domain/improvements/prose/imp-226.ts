/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The written explanation for IMP-226, kept out of the boot payload.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Lazily resolved prose for one frozen-part entry: `loadImprovementsProse()` dynamic-imports the
 * generated `./index.ts` beside this file, so the ledger renders the same words without them
 * riding in the data chunk.
 */
import type { ImprovementProse } from '../types';

export const PROSE_IMP_226: ImprovementProse = {
  summary: '`DevelopmentScreen` refreshes its OPFS inspector and sync counters by awaiting IndexedDB and storage probes, then setting React state. Nothing stopped those promises from landing after the screen had unmounted, which is harmless in the running app but threw `ReferenceError: window is not defined` from React DOM when a render test tore its environment down first. A mounted ref now gates both async refreshers after their awaits, so a late resolution stops instead of dispatching into a dead environment. The two errors appeared only in the coverage run (coverage instrumentation shifts the timing); the guard fixes the cause rather than the symptom, and the suite is clean under coverage again.',
  userIntent: 'The full coverage run of the naming sweep exited non-zero on two unhandled rejections instead of a failing test, and an unhandled rejection must not be waved through as flakiness.',
  restorePlaybook: [
    'Any async refresh that ends in a state setter needs a liveness check after its last await, not just a dependency array. `useEffect` cleanup alone does not stop an already-queued promise.',
    'Treat an unhandled rejection with two passing test files as a real failure: coverage and instrumentation change timing, so a race that hides in `npm test` can surface in `verify:coverage` without any assertion changing.',
  ],
};
