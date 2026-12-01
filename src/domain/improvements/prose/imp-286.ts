/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The written explanation for IMP-286, kept out of the boot payload.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Lazily resolved prose for one frozen-part entry: `loadImprovementsProse()` dynamic-imports the
 * generated `./index.ts` beside this file, so the ledger renders the same words without them
 * riding in the data chunk.
 */
import type { ImprovementProse } from '../types';

export const PROSE_IMP_286: ImprovementProse = {
  summary: '`useSpeciesSelection.ts` now owns the derivation: `buildSpeciesBaseData` runs the selector pass and the non-species short-circuit, `buildSpeciesConflictSummary` counts the herd badges and `buildSpeciesCoiMap` evaluates only the shown animal. `WorkspaceRoute` and `NON_SPECIES_ROUTES` move to a leaf `workspaceRoutes.ts` (re-exported by the store) so no slice imports the store back.',
  userIntent: 'The species view every screen consumes was derived inline in `useWorkspaceStore` across two banner sections, so the isolation rules — which route counts as outside a species, which records belong to it, which animal gets a COI figure — could only be checked by mounting the store.',
  restorePlaybook: [
    'Keep the three builders pure and port-free; if the store needs a new derived collection, add it to `SpeciesBaseData` and its selector here rather than in the store.',
    'Never import `useWorkspaceStore` from a slice: shared route vocabulary belongs in `workspaceRoutes.ts`, because a slice-to-store import closes a cycle the layer gate rejects.',
  ],
};
