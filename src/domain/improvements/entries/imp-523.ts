/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The animal editor's photo strip, archive prompt and species fields become files.
 * PART 2 — FOR AI / DEVELOPERS: IMP-523, three presentational modules carved from AnimalEditorModal.
 */

import type { ImprovementEntry } from '../types';

export const IMP_523: ImprovementEntry = {
  id: 'IMP-523',
  claimToken: 'a0456b4f-0257-444c-bdae-923e3649b911',
  title: 'The Animal Editor Loses Its Photo, Archive and Species Bodies',
  category: 'workflow-polish',
  release: 'post-alpha.3',
  source: 'session',
  decidedOn: '2026-12-02',
  status: 'active',
  files: [
    'src/components/AnimalEditorModal.tsx',
    'src/components/animalEditor/AnimalEditorArchivePrompt.tsx',
    'src/components/animalEditor/AnimalEditorPhotoSection.tsx',
    'src/components/animalEditor/AnimalEditorSpeciesFields.tsx',
    'src/components/README.md',
    'docs/plans/handoff-component-decomposition.yaml',
    'src/domain/improvements/claims/IMP-523.json',
    'src/domain/improvements/entries/imp-523.ts',
    'src/domain/improvements/prose/imp-523.ts',
    'MODULES.md',
    'IMPROVEMENTS.md',
  ],
  invariants: [
    {
      filePath: 'src/components/animalEditor/AnimalEditorPhotoSection.tsx',
      requiredSubstrings: [
        'export const AnimalEditorPhotoSection',
        "'+ Select Photo(s)'",
        'onRemovePhoto(idx)',
      ],
    },
    {
      filePath: 'src/components/animalEditor/AnimalEditorArchivePrompt.tsx',
      requiredSubstrings: [
        'export const AnimalEditorArchivePrompt',
        'Offload full photos &amp; logs to OPFS',
        'onOffloadingChange(false)',
      ],
    },
    {
      filePath: 'src/components/animalEditor/AnimalEditorSpeciesFields.tsx',
      requiredSubstrings: [
        'export const AnimalEditorSpeciesFields',
        'Cage / Pen Location',
        'liveCageCapacityWarning?.wouldExceed',
      ],
    },
    {
      filePath: 'src/components/AnimalEditorModal.tsx',
      requiredSubstrings: [
        '<AnimalEditorPhotoSection',
        '<AnimalEditorArchivePrompt',
        '<AnimalEditorSpeciesFields',
      ],
    },
  ],
};
