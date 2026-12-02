/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Lift the Species Profile Save Out of useBarnStore.
 * PART 2 — FOR AI / DEVELOPERS: IMP-149, retired verbatim from `registry-part-05.ts` into its own
 * module on 2026-12-02 (slice 2 of the file-size handoff). The object and its
 * `prose/imp-149.ts` are unchanged; `IMPROVEMENTS.md` must render identically, and
 * `npm run verify:improvements` is what proves the move was lossless.
 */
import type { ImprovementEntry } from '../types';

export const IMP_149: ImprovementEntry = {
  id: 'IMP-149',
  title: 'Lift the Species Profile Save Out of useBarnStore',
  category: 'species-ux',
  release: 'alpha-3',
  source: 'session',
  decidedOn: '2026-11-28',
  status: 'active',
  files: [
    'src/hooks/workspaceStore/useSpeciesProfileActions.ts',
    'src/hooks/useWorkspaceStore.ts',
    'src/hooks/__tests__/speciesProfileActions.test.ts',
    'src/hooks/workspaceStore/README.md',
    'src/domain/improvements/registry-part-05.ts',
    'IMPROVEMENTS.md',
    'MODULES.md',
    'EXTRACTION_INVENTORY.md',
  ],
  invariants: [
    {
      filePath: 'src/hooks/useWorkspaceStore.ts',
      requiredSubstrings: ['useSpeciesProfileActions'],
      rationale:
        'The species save must stay in its own slice; the hook is a composer and must not take the rename cascade back inline.',
    },
    {
      filePath: 'src/hooks/__tests__/storeContract.keys.json',
      requiredSubstrings: ['saveSpeciesProfile'],
      rationale:
        'The public key stays part of the frozen 200-key surface even though its implementation now lives in barnStore/.',
    },
  ],
};
