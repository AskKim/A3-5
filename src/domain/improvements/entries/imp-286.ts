/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Species Selection Is a Derived, Tested Slice.
 * PART 2 — FOR AI / DEVELOPERS: IMP-286, retired verbatim from `registry-part-05.ts` into its own
 * module on 2026-12-02 (slice 4 of the file-size handoff). The object and its
 * `prose/imp-286.ts` are unchanged; `IMPROVEMENTS.md` must render identically, and
 * `npm run verify:improvements` is what proves the move was lossless.
 */
import type { ImprovementEntry } from '../types';

export const IMP_286: ImprovementEntry = {
  id: 'IMP-286',
  title: 'Species Selection Is a Derived, Tested Slice',
  category: 'workflow-polish',
  release: 'alpha-3',
  source: 'session',
  decidedOn: '2026-11-30',
  status: 'active',
  files: [
    'src/hooks/useWorkspaceStore.ts',
    'src/hooks/workspaceStore/useSpeciesSelection.ts',
    'src/hooks/workspaceStore/workspaceRoutes.ts',
    'src/hooks/__tests__/speciesSelection.test.ts',
    'src/domain/improvements/registry-part-05.ts',
    'IMPROVEMENTS.md',
  ],
  invariants: [
    {
      filePath: 'src/hooks/useWorkspaceStore.ts',
      requiredSubstrings: ['useSpeciesSelection({', 'extends SpeciesBaseData', 'export type { WorkspaceRoute } from'],
      forbiddenSubstrings: ['const isNonSpeciesRoute = NON_SPECIES_ROUTES.has(route);'],
    },
    {
      filePath: 'src/hooks/workspaceStore/useSpeciesSelection.ts',
      requiredSubstrings: [
        'buildSpeciesBaseData',
        'buildSpeciesConflictSummary',
        'buildSpeciesCoiMap',
        'NON_SPECIES_ROUTES',
      ],
    },
    {
      filePath: 'src/hooks/workspaceStore/workspaceRoutes.ts',
      requiredSubstrings: ['export type WorkspaceRoute', 'export const NON_SPECIES_ROUTES'],
    },
    {
      filePath: 'src/hooks/__tests__/speciesSelection.test.ts',
      requiredSubstrings: ['buildSpeciesBaseData', 'buildSpeciesConflictSummary', 'buildSpeciesCoiMap'],
    },
    {
      filePath: 'scripts/chunk-budget.json',
      requiredSubstrings: [
        '"chunkCount"',
        '"staticEdges"',
        '"largestChunkKiB"',
        '"precacheKiB"',
        '"maxKiB"',
        '"dataChunkKiB"',
      ],
    },
  ],
};
