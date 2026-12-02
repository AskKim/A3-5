/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The last provenance questions and the iPhone install guide now have answers on
 * record — who is credited when only one parent carries the hidden allele, and what the dialog does.
 * PART 2 — FOR AI / DEVELOPERS: IMP-571, the residual genetics provenance plus the install-guide dialog.
 */

import type { ImprovementEntry } from '../types';

export const IMP_571: ImprovementEntry = {
  id: 'IMP-571',
  claimToken: 'cdb1357b-2862-4b34-a6fb-4975c04756f3',
  title: 'The Last Provenance Questions And The iPhone Install Guide',
  category: 'species-ux',
  release: 'post-alpha.3',
  source: 'session',
  decidedOn: '2026-12-02',
  status: 'active',
  files: [
    'src/domain/__tests__/geneticsEngineFinalArms.test.ts',
    'src/components/__tests__/pwaInstallDialog.render.test.tsx',
    'src/domain/geneticsEngine.ts',
    'src/components/PWAInstallButton.tsx',
    'docs/plans/handoff-coverage-genetics-final.yaml',
    'src/domain/improvements/claims/IMP-571.json',
    'src/domain/improvements/entries/imp-571.ts',
    'src/domain/improvements/prose/imp-571.ts',
    'IMPROVEMENTS.md',
    'PROMPT_CHANGES.md',
    'EXTRACTION_INVENTORY.md',
  ],
  invariants: [
    {
      filePath: 'src/domain/geneticsEngine.ts',
      requiredSubstrings: [
        'export function analyzeAlleleProvenance',
        'export function setLocusInGenotypeString',
      ],
    },
    {
      filePath: 'src/domain/__tests__/geneticsEngineFinalArms.test.ts',
      requiredSubstrings: [
        'credits the kit when neither parent carries the inferred allele',
        'credits a homozygous dam the X and the son the proof, in one locus',
      ],
    },
    {
      filePath: 'src/components/PWAInstallButton.tsx',
      requiredSubstrings: ['export function PWAInstallButton'],
    },
    {
      filePath: 'src/components/__tests__/pwaInstallDialog.render.test.tsx',
      requiredSubstrings: [
        'opens the instructions and closes them from the Done button',
        'closes the instructions from the X in the corner',
      ],
    },
  ],
};
