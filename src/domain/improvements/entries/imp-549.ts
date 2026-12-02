/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Every supported species now names its varieties in a test — swine, alpaca,
 * guinea pig, chinchilla and ferret included — along with the rabbit colour arms that were unchecked.
 * PART 2 — FOR AI / DEVELOPERS: IMP-549, the remaining species-classifier suite.
 */

import type { ImprovementEntry } from '../types';

export const IMP_549: ImprovementEntry = {
  id: 'IMP-549',
  claimToken: '81fc31bc-931e-4576-90df-bfa53271582d',
  title: 'The Last Species Name Their Varieties',
  category: 'species-ux',
  release: 'post-alpha.3',
  source: 'session',
  decidedOn: '2026-12-02',
  status: 'active',
  files: [
    'src/domain/geneticsEngine.ts',
    'src/domain/__tests__/geneticsEngineSpeciesVarieties.test.ts',
    'docs/plans/handoff-coverage-genetics-remainder.yaml',
    'src/domain/improvements/claims/IMP-549.json',
    'src/domain/improvements/entries/imp-549.ts',
    'src/domain/improvements/prose/imp-549.ts',
    'IMPROVEMENTS.md',
    'PROMPT_CHANGES.md',
    'EXTRACTION_INVENTORY.md',
  ],
  invariants: [
    {
      filePath: 'src/domain/geneticsEngine.ts',
      requiredSubstrings: [
        'export function getGeneticsSpecForSpecies',
        'function classifySwinePhenotype',
        'function classifyFerretPhenotype',
      ],
    },
    {
      filePath: 'src/domain/__tests__/geneticsEngineSpeciesVarieties.test.ts',
      requiredSubstrings: [
        'stacks the Hampshire belt and roan on a black pig',
        'names both embryonic lethals instead of a colour',
        'puts the lethal-white warning in front of the grey roan coat',
      ],
    },
  ],
};
