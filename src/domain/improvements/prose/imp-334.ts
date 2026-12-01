/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The written explanation for IMP-334, kept out of the boot payload.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Lazily resolved prose for one entry: `loadImprovementsProse()` dynamic-imports the generated
 * `./index.ts` beside this file, so the ledger renders exactly what this module holds without
 * these strings riding in the data chunk. Moved here by S2 of `handoff-registry-prose-split`.
 */
import type { ImprovementProse } from '../types';

export const PROSE_IMP_334: ImprovementProse = {
  summary: 'The series ends at 1,790 lines, down from 2,033 when the first batch started, and the boundary is now named instead of implied. Three things stay in `useWorkspaceStore.ts` on purpose: the `sliceCorePorts` memo every wiring call spreads, the per-slice wiring calls themselves as the assembly point, and the 200-key return literal with its frozen contract. `src/hooks/__tests__/storeSliceBoundary.test.ts` enforces it by measuring every `useEffect`, `useMemo` and `useCallback` body to its balanced closing paren: one over 80 lines fails with its line range, and the longest remaining is 57. The scanner has its own guard (at least twenty measured blocks) so an empty scan cannot pass the ceiling. The README now carries the closure decision, the add-a-slice rule and an eighth rule that says a new body belongs in a slice file. Runtime behaviour is unchanged and the contract keys stay at 200; the measured graph after the close-out is 113 chunks, 637 static edges, 379 KiB largest chunk, 128 precache entries / 5,263 KiB, and the data chunk ceiling was re-recorded at 960 KiB for the entry text this adds.',
  userIntent: 'The Q7 store split had one step left, and it was deliberately not another slice: with the snapshot reload and the shell effects already out, what remained was state, ports, wiring and the return literal. The owner asked for that close-out to be finished rather than queueing another round of extraction.',
  restorePlaybook: [
    'Check the closure with `npx vitest run src/hooks/__tests__/storeSliceBoundary.test.ts`; a failure names the block and its line range.',
    'New behaviour goes in a slice under `src/hooks/workspaceStore/` with tests beside it; the store may gain a wiring call and a key, never a body.',
    'When a key genuinely changes, update `storeContract.keys.json` and `docs/contracts/store-contract.md` together and run `npm run verify:contract`.',
    'Re-measure with `npm run build` then `npm run verify:chunks`; only `--write-budget` may move the ceilings, and the raise is stated in the commit that needs it.',
  ],
};
