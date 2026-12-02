/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The written explanation for IMP-461, kept out of the boot payload.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Lazily resolved prose for one frozen-part entry: `loadImprovementsProse()` dynamic-imports the
 * generated `./index.ts` beside this file, so the ledger renders the same words without them
 * riding in the data chunk.
 */
import type { ImprovementProse } from '../types';

export const PROSE_IMP_461: ImprovementProse = {
  summary: "The sixteen hand-written `new Promise` transaction bodies in `localSyncChannels.ts` now call one `runTrackedTx(db, stores, mode, body, abortMessage)`. It opens the same single transaction on the same stores and mode, tracks it once, and settles from `complete`/`error`/`abort` after untracking; a body that resolves from a request handler still wins, and a body that resolves `null` on abort still does. No store name, mode, write order or abort message changed.",
  userIntent: "Keep the active-transaction bookkeeping in one place so a new sync-channel write cannot forget to untrack on one of the three arms.",
  restorePlaybook: [
    "The default arms are installed before `body` runs, so a body that needs different behaviour on abort (the read paths resolve `null`) assigns its own handler over them.",
    "`settle` is one-shot: the first resolve or reject wins and untracks exactly once; a later `complete` is a no-op.",
    "The focused tests in `src/storage/__tests__/runTrackedTx.test.ts` pin complete, error, bare abort with the caller's message, and body-settles-first.",
  ],
};
