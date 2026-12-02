/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Species Profile Writes Get Their Own Slice.
 * PART 2 — FOR AI / DEVELOPERS: IMP-273, retired verbatim from `registry-part-05.ts` into its own
 * module on 2026-12-02 (slice 4 of the file-size handoff). The object and its
 * `prose/imp-273.ts` are unchanged; `IMPROVEMENTS.md` must render identically, and
 * `npm run verify:improvements` is what proves the move was lossless.
 */
import type { ImprovementEntry } from '../types';

export const IMP_273: ImprovementEntry = {
  id: 'IMP-273',
  title: 'Species Profile Writes Get Their Own Slice',
  category: 'workflow-polish',
  release: 'alpha-3',
  source: 'session',
  decidedOn: '2026-11-29',
  status: 'active',
  files: [
    'src/hooks/workspaceStore/useSpeciesProfileWrites.ts',
    'src/hooks/useWorkspaceStore.ts',
    'src/hooks/__tests__/speciesProfileWrites.test.ts',
    'src/hooks/workspaceStore/README.md',
    'EXTRACTION_INVENTORY.md',
    'MODULES.md',
    'src/domain/improvements/registry-part-05.ts',
    'IMPROVEMENTS.md',
    'docs/code-spaghetti-audit.md',
  ],
  invariants: [
    {
      filePath: 'src/hooks/workspaceStore/useSpeciesProfileWrites.ts',
      requiredSubstrings: [
        'export async function deleteSpeciesProfileAction',
        'countAllSpeciesRecords',
        'goHome',
      ],
      forbiddenSubstrings: ["from '../../hooks/useWorkspaceStore'"],
      rationale:
        'Removal must keep its records guard, and the slice may never import from the store it is split out of — that is the cycle the narrowed `goHome` port exists to avoid.',
    },
    {
      filePath: 'src/hooks/useWorkspaceStore.ts',
      requiredSubstrings: ['useSpeciesProfileWrites({'],
      forbiddenSubstrings: ['const deleteSpeciesProfile = useCallback('],
      rationale:
        'A second inline delete would bypass the safety snapshot and the pin cleanup that the removal path owns.',
    },
  ],
};
