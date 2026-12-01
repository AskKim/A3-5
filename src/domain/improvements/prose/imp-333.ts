/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The written explanation for IMP-333, kept out of the boot payload.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Lazily resolved prose for one entry: `loadImprovementsProse()` dynamic-imports the generated
 * `./index.ts` beside this file, so the ledger renders exactly what this module holds without
 * these strings riding in the data chunk. Moved here by S2 of `handoff-registry-prose-split`.
 */
import type { ImprovementProse } from '../types';

export const PROSE_IMP_333: ImprovementProse = {
  summary: 'Freezes `src/hooks/useWorkspaceStore.ts` at 1,790 lines as the documented boundary. Everything above the return literal is now one of five things and nothing else: the store shell (refs, routing history, notice state, memory-pressure effect), the persistence primitives (revision index, mutation queue, outbox retention, toasts, failure reporting, sync-state reset), the `sliceCorePorts` memo, one wiring call per slice, and the frozen 200-key return. No inline block over 80 lines remains apart from the import header, the one-line state declarations and that return; the largest single statement is a 55-line `useSyncActions` wiring call. `src/hooks/workspaceStore/` holds 49 modules, 36 of them sub-hooks. The README gains a `What stays in the store` section stating the boundary and the rule for adding a slice, so the next extraction starts from a decision instead of a line count. Measured on the merged tree: 200 contract keys, 113 chunks / 637 static edges / 379 KiB largest / 128 precache entries at 5,263 KiB / 953 KiB data chunk / boot 30 chunks at 1,227 KiB.',
  userIntent: 'Batch 3 of the Q7 workspace-store split: close the series instead of queueing another round. What remained after the reload, idle and shell-effect extractions is state, wiring and the return literal — slicing further would move the contract, not behaviour.',
  restorePlaybook: [
    'Add behaviour as a sub-hook in `src/hooks/workspaceStore/` and wire it in the store; do not grow the store body, and do not move `sliceCorePorts` into a slice — every slice depends on that bundle and its position in the hook.',
    'Keep the return literal and `storeContract.keys.json` frozen at 200 keys; a new key needs a facade decision and a contract changelog entry, not a patch to the test fixture.',
    'Keep the persistence primitives (`enqueueStoreMutation`, `nextEntityRev`, `recordOutboxOps`, `replaceSyncOperationsWithRetention`, the max-rev index) in the store: they are the ordering guarantee every slice write relies on.',
  ],
};
