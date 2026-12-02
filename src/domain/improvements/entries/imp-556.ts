/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The coat names, the tentative X-linked note and the parent/offspring proofs a
 * breeder reads now have tests behind them.
 * PART 2 — FOR AI / DEVELOPERS: IMP-556, the genetics provenance/display remainder suite.
 */

import type { ImprovementEntry } from '../types';

export const IMP_556: ImprovementEntry = {
  id: 'IMP-556',
  claimToken: '60fc8954-77aa-43ec-8fd9-999aa28e2e78',
  title: 'The Genetics Remainder Reads Like The Screen',
  category: 'species-ux',
  release: 'post-alpha.3',
  source: 'session',
  decidedOn: '2026-12-02',
  status: 'active',
  files: [
    'src/domain/geneticsEngine.ts',
    'src/domain/__tests__/geneticsEngineProvenanceRemainder.test.ts',
    'docs/plans/handoff-coverage-genetics-provenance.yaml',
    'src/domain/improvements/claims/IMP-556.json',
    'src/domain/improvements/entries/imp-556.ts',
    'src/domain/improvements/prose/imp-556.ts',
    'IMPROVEMENTS.md',
    'PROMPT_CHANGES.md',
    'EXTRACTION_INVENTORY.md',
  ],
  invariants: [
    {
      filePath: 'src/domain/geneticsEngine.ts',
      requiredSubstrings: [
        'export function simulatePairingGenetics',
        'export function analyzeAlleleProvenance',
        'export function inferHiddenAlleles',
      ],
    },
    {
      filePath: 'src/domain/__tests__/geneticsEngineProvenanceRemainder.test.ts',
      requiredSubstrings: [
        'names a chocolate dilute point rabbit',
        'says the sex-linked percentages are tentative',
        'credits a kit who proves the allele no parent explained',
      ],
    },
  ],
};
