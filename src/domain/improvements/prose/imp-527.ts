/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The written explanation for IMP-527.
 * PART 2 — FOR AI / DEVELOPERS: Lazily resolved prose for one entry.
 */
import type { ImprovementProse } from '../types';

export const PROSE_IMP_527: ImprovementProse = {
  summary:
    'A documentation survey found the app had no page describing its own joints. `prompts/preflight/uni/pf-launcher-uni-wiring.md` is generated and covers the preflight launcher only, so the nine seams a contributor actually crosses — boot and the composition root, the storage adapter choice, the native bridge, routes and module hiding, the improvement registry, the service worker, the prompts manifest, and the importer/exporter registry — were only inferable by reading `pedigreeAppWiring.ts` and the folders. `docs/WIRING_GUIDE.md` now documents each seam in one place, in the same dual-audience form as the rest of `docs/`, with the files that meet, the order they are built in and the gate each seam answers to. `docs/README.md` indexes it and each owning README (`src/app`, `src/storage`, `src/native`, `src/hooks/workspaceStore`, `src/features`) links its own section, and the wiring files carry a one-line `Wiring:` pointer in their PART 2 head. `src/App.tsx` is boot-locked and cannot carry one, which the guide states. The same pass corrected documentation that no longer matched the tree: the store contract is 205 keys (not 200) and `useWorkspaceStore.ts` is 1,726 lines; the restore ADR points at `workspaceStore/restoreOrchestrator.ts`; ledger byte sizes were re-measured; the workflow `uses:` count is 107 (not 90); `AGENTS.md` is 84.8% of its ceiling; the chunk-cycle row records that IMP-427 emptied the allowlist; the architecture guide names the entries folder and `regen:entries`; the threat model sections run 1…10 in order; and the new `SANDBOX_GIT_REFS.md`, which was the only docs-audit failure on the tip, gained its PART 1 half and its index row. Merge-duplicated README rows were removed: `useLastRouteMemory`/`useKeyboardInset` (three copies each), the six `collection*Actions` pairs, `importedAnimalCompleteness` (five copies), `binderSections` (two), `cloudAppFolderSync` (three), the duplicated `SpeciesShowFieldsGrid`/`SpeciesShowFooter` rows, and the blank line that split the components herd table in two.',
  userIntent:
    'A contributor adding a storage backend, a bridge verb, a screen, a format or a worker should not have to reverse-engineer the order the parts are plugged in, and a reader should not be told the store has 200 keys when it has 205.',
  restorePlaybook: [
    'Keep the guide and the links in step: when a seam moves, change its section, the folder README line and the `Wiring:` head pointer in the same commit.',
    'Re-measure a number before editing it back into a page; a count copied from another page is how these gaps started.',
    'The audit gate is the check: `npm run audit:docs -- --check` fails an unindexed docs page, a missing half or a stale citation.',
    '`src/App.tsx`, `src/main.tsx` and `index.html` stay boot-locked: no head pointer goes on them.',
  ],
};
