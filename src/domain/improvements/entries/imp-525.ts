/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The animal editor's genetics block becomes a file and its form state becomes one reducer.
 * PART 2 — FOR AI / DEVELOPERS: IMP-525, the last two slices of the AnimalEditorModal row.
 */

import type { ImprovementEntry } from '../types';

export const IMP_525: ImprovementEntry = {
  id: 'IMP-525',
  claimToken: '2becad11-358e-4880-b273-c64e9395eb9a',
  title: 'The Animal Editor Genetics Leave, and the Form State Becomes One Reducer',
  category: 'workflow-polish',
  release: 'post-alpha.3',
  source: 'session',
  decidedOn: '2026-12-02',
  status: 'active',
  files: [
    'src/components/AnimalEditorModal.tsx',
    'src/components/animalEditor/AnimalEditorGeneticsSection.tsx',
    'src/components/animalEditor/useAnimalEditorForm.ts',
    'src/components/__tests__/animalEditorForm.test.tsx',
    'src/components/README.md',
    'docs/plans/handoff-component-decomposition.yaml',
    'src/domain/improvements/claims/IMP-525.json',
    'src/domain/improvements/entries/imp-525.ts',
    'src/domain/improvements/prose/imp-525.ts',
    'MODULES.md',
    'IMPROVEMENTS.md',
  ],
  invariants: [
    {
      filePath: 'src/components/animalEditor/AnimalEditorGeneticsSection.tsx',
      requiredSubstrings: [
        'export const AnimalEditorGeneticsSection',
        'Hidden Genetic Traits, Carrier Disclosures &amp; Branch Clearances',
        'setLocusInGenotypeString',
      ],
    },
    {
      filePath: 'src/components/animalEditor/useAnimalEditorForm.ts',
      requiredSubstrings: [
        'export function useAnimalEditorForm',
        "case 'genotypeRaw':",
        'buildAnimalEditorFormState',
      ],
    },
    {
      filePath: 'src/components/AnimalEditorModal.tsx',
      requiredSubstrings: [
        '<AnimalEditorGeneticsSection',
        'useAnimalEditorForm({',
        'const [stagedPhotos, setStagedPhotos]',
      ],
    },
  ],
};
