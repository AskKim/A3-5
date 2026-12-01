/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The written explanation for IMP-273, kept out of the boot payload.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Lazily resolved prose for one frozen-part entry: `loadImprovementsProse()` dynamic-imports the
 * generated `./index.ts` beside this file, so the ledger renders the same words without them
 * riding in the data chunk.
 */
import type { ImprovementProse } from '../types';

export const PROSE_IMP_273: ImprovementProse = {
  summary: 'Q7 slice 4: `updateSpeciesTargetWeightCurve`, `saveSpeciesMemo` and `deleteSpeciesProfile` move to `src/hooks/workspaceStore/useSpeciesProfileWrites.ts` behind a narrow save/delete port. The route reset became `goHome()` rather than the store\'s `WorkspaceRoute` union — importing that type from the store would make a type-level cycle, and the slice only ever navigates home. `useWorkspaceStore.ts` 6,174 → 6,030 lines and the function 5,736 → 5,592; key set unchanged (`verify:contract` PASS); `speciesProfileWrites.test.ts` 11/11 (curve normalised and sorted, cleared curve, unknown species, rejected write, memo sanitised and unchanged-memo no-op, silent memo, records guard, last-species guard, full removal with pin clear + active-species fallback, removal of an inactive species). Ratchet R7 partial: −509 function lines across slices 1–4.',
  userIntent: 'Saving a target-weight curve, saving a memo pad and deleting a species were three near-identical inline write protocols in the store, and the delete path mixed user-facing guards with cleanup that is easy to forget (clearing a landing pin that points at the removed species).',
  restorePlaybook: [
    'Species writes always bump the revision, record the field diff and reload; the delete path uses `__delete__` outbox ops instead.',
    'Never remove a species with records or the last one; always take `saveSafetyRollingBackup` first.',
    'After a removal: clear the landing pin when it named this species, and fall back to another species plus `home` when the active one was removed.',
  ],
};
