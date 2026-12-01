/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The written explanation for IMP-234, kept out of the boot payload.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Lazily resolved prose for one frozen-part entry: `loadImprovementsProse()` dynamic-imports the
 * generated `./index.ts` beside this file, so the ledger renders the same words without them
 * riding in the data chunk.
 */
import type { ImprovementProse } from '../types';

export const PROSE_IMP_234: ImprovementProse = {
  summary: 'Moves `src/hooks/useBarnStore.ts` to `src/hooks/useWorkspaceStore.ts` and the `src/hooks/barnStore/` folder to `src/hooks/workspaceStore/`, renaming `useBarnStore` to `useWorkspaceStore`, the `BarnStore` type with its `BarnStore*Facade` / `WorkspaceStoreUnfacetedKeys` / `WorkspaceStoreFacadeCoverage` companions to `WorkspaceStore*`, and the `BarnHealth*` result types to `Health*`. The two store test files move to `workspaceStoreIntegration.test.tsx` and `workspaceStoreActions.test.tsx`, and the contract gate reads the new source path and function name. `storeContract.keys.json` is untouched - same bytes, same 200 keys, so the public surface did not move even though the file did - and `docs/contracts/store-contract.md` is retitled. Every registry pin, rationale key and module-catalog path that names the hook file moves with it, and `MODULES.md` is regenerated. No persisted key changed.',
  userIntent: 'Last slice of the rename: the hook that owns every action, its 28 slice files and the types consumers annotate with were still called the barn store, and the contract gate hard-coded the old filename.',
  restorePlaybook: [
    'Move the hook and the whole slice folder together, then the two store test files, and point the contract gate at the new path in the same change; the snapshot content is frozen.',
    'Rename the `BarnStore*` and `BarnHealth*` types with the file so no consumer annotates with a name that no longer exists.',
    'Registry pins, rationale keys and the module catalog follow the path; run `npm run regen:ledgers` and `npx tsx scripts/list-modules.ts --write` rather than editing generated files.',
  ],
};
