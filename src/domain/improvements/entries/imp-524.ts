/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Each coat-colour allele's origin — sire, dam, offspring, manual or unknown —
 * is now tested, along with the coat sandbox's "insufficient loci" and carrier answers.
 * PART 2 — FOR AI / DEVELOPERS: IMP-524, the geneticsEngine provenance and sandbox suite.
 */

import type { ImprovementEntry } from '../types';

export const IMP_524: ImprovementEntry = {
  id: 'IMP-524',
  claimToken: '4c352d15-332c-4207-831e-b6f680c3b813',
  title: 'The Provenance Of Every Allele Is Proven',
  category: 'species-ux',
  release: 'post-alpha.3',
  source: 'session',
  decidedOn: '2026-12-02',
  status: 'active',
  files: [
    'src/domain/geneticsEngine.ts',
    'src/domain/__tests__/geneticsEngineProvenance.test.ts',
    'docs/plans/handoff-coverage-genetics-engine.yaml',
    'src/domain/improvements/claims/IMP-524.json',
    'src/domain/improvements/entries/imp-524.ts',
    'src/domain/improvements/prose/imp-524.ts',
    'IMPROVEMENTS.md',
    'PROMPT_CHANGES.md',
    'EXTRACTION_INVENTORY.md',
  ],
  invariants: [
    {
      filePath: 'src/domain/geneticsEngine.ts',
      requiredSubstrings: [
        'export function analyzeAlleleProvenance',
        'export function evaluateSingleGenotypeSandbox',
        'export function buildSandboxHypotheticalAnimal',
      ],
    },
    {
      filePath: 'src/domain/__tests__/geneticsEngineProvenance.test.ts',
      requiredSubstrings: [
        'credits a single known allele to the only parent that could pass it',
        'follows the X chromosome: a tom inherits his X from the dam and his Y from the sire',
        'refuses to name a variety when no allele is selected',
      ],
    },
  ],
};
