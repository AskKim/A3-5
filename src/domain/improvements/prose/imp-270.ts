/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The written explanation for IMP-270, kept out of the boot payload.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Lazily resolved prose for one frozen-part entry: `loadImprovementsProse()` dynamic-imports the
 * generated `./index.ts` beside this file, so the ledger renders the same words without them
 * riding in the data chunk.
 */
import type { ImprovementProse } from '../types';

export const PROSE_IMP_270: ImprovementProse = {
  summary: 'Slice 1 of Q7: `addCareLog`, `commitBenchEntry` and `deleteCareLog` move to `src/hooks/workspaceStore/useCareLogActions.ts` as plain action functions plus a `useCallback` sub-hook, following the `useAlertDismissals` shape. The slice takes a four-method `CareLogAdapterPort` instead of the 86-member `StorageAdapter`, so a test supplies plain functions; the store passes its ref, which is structurally compatible, and the `adapterRef.current!` assertions become explicit guards (a null adapter is reported as a failure rather than thrown). `useWorkspaceStore.ts` 6,533 → 6,350 lines and the function 6,101 → 5,915, with the key set untouched (`verify:contract` PASS) and the new `careLogActions.test.ts` covering cascade, no-cascade, rejected write, missing snapshot and delete (5/5). Measured: 107 chunks / 635 edges / 25 cycles, largest 704 KiB, precache 144 / 7,201 KiB, boot 31 chunks / 1,191 KiB — the split adds ~1 KiB to boot (a port bundle plus factory call per action) and that byte cost is inherent to extracting from a boot-imported hook, not a chunk-placement choice; later Q7 slices will carry a similar cost. Ratchet R7 partial: −186 function lines.',
  userIntent: '`useWorkspaceStore` is a 6,101-line function returning 187 keys, and every fix around it is risky because one edit can move any of them. The care-log block is the clearest first seam: three mutations that share one animal weight/leg cascade, read only the snapshot and the adapter, and touch nothing else in the store.',
  restorePlaybook: [
    'Care-log writes go through `useCareLogActions`; the store owns the queue, revisions, outbox and reload, the slice owns the cascade.',
    'Keep the adapter dependency narrow (`CareLogAdapterPort`). Widening it back to `StorageAdapter` makes the slice untestable without the 86-member double.',
    'Q7 continues one section at a time: run `npm run verify:contract` plus the hook suites after each slice, and never move the frozen return literal.',
  ],
};
