/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The store split is finished on purpose, not abandoned. What is left in the
 * giant hook is the part that cannot move without moving the contract: state, the persistence
 * primitives, the port bundle, the wiring calls and the 200-key return.
 * PART 2 — FOR AI / DEVELOPERS: IMP-331, allocated from `claims/IMP-331.json` (claimToken below).
 * Registered through `./index.ts`; do not move it into a `registry-part-0N.ts` file.
 */
import type { ImprovementEntry } from '../types';

export const IMP_331: ImprovementEntry = {
  id: 'IMP-331',
  claimToken: '554d848b-f385-4d57-9f26-0dd4be04608e',
  title: 'The Store Split Ends Where the Contract Begins',
  category: 'workflow-polish',
  release: 'alpha-3',
  source: 'session',
  decidedOn: '2026-11-30',
  status: 'active',
  userIntent:
    'Batch 3 of the Q7 workspace-store split: close the series instead of queueing another round. What remained after the reload, idle and shell-effect extractions is state, wiring and the return literal — slicing further would move the contract, not behaviour.',
  summary:
    'Freezes `src/hooks/useWorkspaceStore.ts` at 1,790 lines as the documented boundary. Everything above the return literal is now one of five things and nothing else: the store shell (refs, routing history, notice state, memory-pressure effect), the persistence primitives (revision index, mutation queue, outbox retention, toasts, failure reporting, sync-state reset), the `sliceCorePorts` memo, one wiring call per slice, and the frozen 200-key return. No inline block over 80 lines remains apart from the import header, the one-line state declarations and that return; the largest single statement is a 55-line `useSyncActions` wiring call. `src/hooks/workspaceStore/` holds 49 modules, 36 of them sub-hooks. The README gains a `What stays in the store` section stating the boundary and the rule for adding a slice, so the next extraction starts from a decision instead of a line count. Measured on the merged tree: 200 contract keys, 113 chunks / 637 static edges / 379 KiB largest / 128 precache entries at 5,261 KiB / 939 KiB data chunk / boot 30 chunks at 1,226 KiB.',
  files: [
    'src/hooks/useWorkspaceStore.ts',
    'src/hooks/workspaceStore/README.md',
    'EXTRACTION_INVENTORY.md',
    'src/domain/improvements/claims/IMP-331.json',
    'MODULES.md',
    'IMPROVEMENTS.md',
  ],
  invariants: [
    {
      filePath: 'src/hooks/workspaceStore/README.md',
      requiredSubstrings: [
        'What stays in the store',
        'Slicing stops at the contract',
      ],
      rationale:
        'The boundary is the only thing that keeps this from being sliced again in six months: state, the port bundle, the wiring calls and the return literal stay, because moving any of them moves the 200-key contract rather than behaviour.',
    },
    {
      filePath: 'src/hooks/useWorkspaceStore.ts',
      requiredSubstrings: [
        'Public surface: the 200-key contract consumed through the store context',
        'const sliceCorePorts = useMemo<SliceCorePorts>(',
      ],
      rationale:
        'These two markers are the bottom of the store: the port bundle every slice is wired with and the return literal the contract freezes. A slice that reaches past them is a slice that owns state.',
    },
  ],
  restorePlaybook: [
    'Add behaviour as a sub-hook in `src/hooks/workspaceStore/` and wire it in the store; do not grow the store body, and do not move `sliceCorePorts` into a slice — every slice depends on that bundle and its position in the hook.',
    'Keep the return literal and `storeContract.keys.json` frozen at 200 keys; a new key needs a facade decision and a contract changelog entry, not a patch to the test fixture.',
    'Keep the persistence primitives (`enqueueStoreMutation`, `nextEntityRev`, `recordOutboxOps`, `replaceSyncOperationsWithRetention`, the max-rev index) in the store: they are the ordering guarantee every slice write relies on.',
  ],
};
