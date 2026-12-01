/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The written explanation for IMP-174, kept out of the boot payload.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Lazily resolved prose for one frozen-part entry: `loadImprovementsProse()` dynamic-imports the
 * generated `./index.ts` beside this file, so the ledger renders the same words without them
 * riding in the data chunk.
 */
import type { ImprovementProse } from '../types';

export const PROSE_IMP_174: ImprovementProse = {
  summary: 'Adds `crashLogger.test.ts` with `fake-indexeddb` for the verbose store and real jsdom storage for the ring buffer: config defaults against missing/corrupt/invalid values, patches persisted with `supportEmail` forced empty, the Vite websocket noise filter, memory-fault classification for Errors and strings, heap sampling, toast emission with dedupe/dismiss/subscriber notification, verbose-off suppression with errors still recorded, quota reclassification to the memory category, React crash entries, base64 scrubbing and message truncation, newest-first listing with summary counts and clearing, subscriber notification, and the emergency trace compaction/dedupe/clear paths including a corrupt blob. Coverage 54.1% → 68.3%; storage rises to 57.9/44.7/51.9/59.8, so storage floors move to 56/43/50/58 and the global function floor to 49.',
  userIntent: 'The crash logger only got exercised incidentally, yet it decides what survives a dying tab: which messages are kept, how long, what a breeder sees as a toast, and whether the next boot reports an unclean exit.',
  restorePlaybook: [
    'Import `fake-indexeddb/auto` first: `listDiagnosticLogs`, pruning and clearing all open the verbose store, and without the shim the IDB branches silently fall back to the ring buffer.',
    '`isMemoryLikeError` only classifies strings and `Error` instances — a plain object stringifies to "[object Object]", so pass a real `RangeError`.',
    'The config storage key is private; seed it with `updateDiagnosticConfig(...)` and then find the `diagnostic`-named key instead of hard-coding it.',
  ],
};
