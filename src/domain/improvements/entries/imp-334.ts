/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The workspace-store split is closed at 1,790 lines: state, ports, wiring and
 * the 200-key return stay, and a test stops any hook body from growing past 80 lines again.
 * PART 2 — FOR AI / DEVELOPERS: IMP-334, allocated from `claims/IMP-334.json` (claimToken below).
 * Registered through the generated `./index.ts`; do not move it into a `registry-part-0N.ts` file.
 */
import type { ImprovementEntry } from '../types';

export const IMP_334: ImprovementEntry = {
  id: 'IMP-334',
  claimToken: '712a5637-8bcb-4d65-9400-562fb0ce7c4c',
  title: 'Close the Workspace Store Split at the Wiring Boundary',
  category: 'workflow-polish',
  release: 'alpha-3',
  source: 'session',
  decidedOn: '2026-11-30',
  status: 'active',
  userIntent:
    'The Q7 store split had one step left, and it was deliberately not another slice: with the snapshot reload and the shell effects already out, what remained was state, ports, wiring and the return literal. The owner asked for that close-out to be finished rather than queueing another round of extraction.',
  summary:
    'The series ends at 1,790 lines, down from 2,033 when the first batch started, and the boundary is now named instead of implied. Three things stay in `useWorkspaceStore.ts` on purpose: the `sliceCorePorts` memo every wiring call spreads, the per-slice wiring calls themselves as the assembly point, and the 200-key return literal with its frozen contract. `src/hooks/__tests__/storeSliceBoundary.test.ts` enforces it by measuring every `useEffect`, `useMemo` and `useCallback` body to its balanced closing paren: one over 80 lines fails with its line range, and the longest remaining is 57. The scanner has its own guard (at least twenty measured blocks) so an empty scan cannot pass the ceiling. The README now carries the closure decision, the add-a-slice rule and an eighth rule that says a new body belongs in a slice file. Runtime behaviour is unchanged and the contract keys stay at 200; the measured graph after the close-out is 113 chunks, 637 static edges, 379 KiB largest chunk, 128 precache entries / 5,263 KiB, and the data chunk ceiling was re-recorded at 960 KiB for the entry text this adds.',
  files: [
    'src/hooks/workspaceStore/README.md',
    'src/hooks/__tests__/storeSliceBoundary.test.ts',
    'src/hooks/useWorkspaceStore.ts',
    'docs/plans/handoff-workspace-store-slices.yaml',
    'src/domain/improvements/claims/IMP-334.json',
    'src/domain/improvements/entries/imp-334.ts',
    'scripts/chunk-budget.json',
    'MODULES.md',
    'IMPROVEMENTS.md',
  ],
  invariants: [
    {
      filePath: 'src/hooks/__tests__/storeSliceBoundary.test.ts',
      requiredSubstrings: [
        'const MAX_INLINE_LINES = 80;',
        "const BOUNDARY_BLOCKS = new Set(['sliceCorePorts']);",
        'expect(blocks.length).toBeGreaterThanOrEqual(20);',
      ],
      rationale:
        'A ceiling with no named exception would force the port bundle out of the store, and a scan with no floor could pass by measuring nothing.',
    },
    {
      filePath: 'src/hooks/workspaceStore/README.md',
      requiredSubstrings: ['The boundary (the split is closed)', 'No new body in the store.'],
      rationale:
        'The next author reads the map before adding a slice; the closure and the rule have to be on that page, not only in a test failure message.',
    },
  ],
  restorePlaybook: [
    'Check the closure with `npx vitest run src/hooks/__tests__/storeSliceBoundary.test.ts`; a failure names the block and its line range.',
    'New behaviour goes in a slice under `src/hooks/workspaceStore/` with tests beside it; the store may gain a wiring call and a key, never a body.',
    'When a key genuinely changes, update `storeContract.keys.json` and `docs/contracts/store-contract.md` together and run `npm run verify:contract`.',
    'Re-measure with `npm run build` then `npm run verify:chunks`; only `--write-budget` may move the ceilings, and the raise is stated in the commit that needs it.',
  ],
};
