/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The written explanation for IMP-459, kept out of the boot payload.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Lazily resolved prose for one frozen-part entry: `loadImprovementsProse()` dynamic-imports the
 * generated `./index.ts` beside this file, so the ledger renders the same words without them
 * riding in the data chunk.
 */
import type { ImprovementProse } from '../types';

export const PROSE_IMP_459: ImprovementProse = {
  summary: "The shared teardown for a tracked IndexedDB connection now lives in `closeTrackedDb(db)`: it removes the connection from the active set and then closes it, swallowing close errors exactly as the six hand-written `finally` blocks did. Six call sites in `capturedIdeasStore.ts` and `sqliteIdbPersistence.ts` use it; connection tracking at open time is untouched, so `releaseOpenIdbResources()` still sees and closes whatever is open.",
  userIntent: "Make closing a tracked database connection a single call, so a future store cannot close a connection while leaving it in the set the force-release path walks.",
  restorePlaybook: [
    "`closeTrackedDb` drops the connection from `activeIdbConnections` and then closes it; order matters, because a throw from `close()` must not skip the untrack.",
    "The four focused tests in `src/engine/storage/__tests__/closeTrackedDb.test.ts` pin the untrack-then-close order, the never-tracked case, a throwing close and a null connection.",
    "If a store needs to keep its connection open, it should not call this helper; tracking at open time is unchanged.",
  ],
};
