/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The written explanation for IMP-501, kept out of the boot payload.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Lazily resolved prose for one frozen-part entry: `loadImprovementsProse()` dynamic-imports the
 * generated `./index.ts` beside this file, so the ledger renders the same words without them
 * riding in the data chunk.
 */
import type { ImprovementProse } from '../types';

export const PROSE_IMP_501: ImprovementProse = {
  summary:
    '`runTrackedTx` now takes an optional sixth argument, `RunTrackedTxOptions<T>`, with `valueAtComplete` (the result produced once the transaction commits) and `settleOnFailure(error, phase)` (a resolved fallback for a read or best-effort delete that must not reject). Sixteen call sites in `localSyncChannels.ts` stopped reassigning `tx.oncomplete`/`tx.onerror`/`tx.onabort`: eleven identical trios disappeared, `appendSyncOperationsToIdb` passes `valueAtComplete`, and the five read/best-effort paths pass `settleOnFailure` while keeping their existing diagnostic messages.',
  userIntent:
    'Keep transaction tracking in one place, so a call site cannot replace the untracking arms by accident and the two legitimate non-default settlements are stated instead of hand-coded.',
  restorePlaybook: [
    'The runner installs `oncomplete`/`onerror`/`onabort` before the body runs; a body that assigns them again replaces the untracking arms, which is the defect this removed.',
    '`settleOnFailure` receives the phase so a read can keep its separate abort and error diagnostic messages without a second handler.',
    '`appendSyncOperationsToIdb` hoists `writtenOps` above the transaction so `valueAtComplete` can read the values written by the async `getAll` handler at commit time.',
    'The focused test drives the fake transaction arms directly; no real IndexedDB is needed.',
  ],
};
