/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The last unverified genetics answers now have a test — the shorthand a saved
 * genotype is written in, what a parent's own genotype proves about a half-filled pair, and the
 * chinchilla lethal-white / ferret deafness warnings the Coat Explorer shows before a breeding.
 * PART 2 — FOR AI / DEVELOPERS: IMP-554, the genetics remainder suite.
 */

import type { ImprovementEntry } from '../types';

export const IMP_554: ImprovementEntry = {
  id: 'IMP-554',
  claimToken: 'b3ed701a-531e-4b96-88b4-837467befef0',
  title: 'The Last Genetics Answers Have A Test',
  category: 'species-ux',
  release: 'post-alpha.3',
  source: 'session',
  decidedOn: '2026-12-02',
  status: 'active',
  files: [
    'src/domain/geneticsEngine.ts',
    'src/domain/__tests__/geneticsEngineRemainder.test.ts',
    'docs/plans/handoff-coverage-genetics-rest.yaml',
    'src/domain/improvements/claims/IMP-554.json',
    'src/domain/improvements/entries/imp-554.ts',
    'src/domain/improvements/prose/imp-554.ts',
    'IMPROVEMENTS.md',
    'PROMPT_CHANGES.md',
    'EXTRACTION_INVENTORY.md',
  ],
  invariants: [
    {
      filePath: 'src/domain/geneticsEngine.ts',
      requiredSubstrings: [
        'export function evaluateSingleGenotypeSandbox',
        'export function inferHiddenAlleles',
        'export function setLocusInGenotypeString',
      ],
    },
    {
      filePath: 'src/domain/__tests__/geneticsEngineRemainder.test.ts',
      requiredSubstrings: [
        'flags a homozygous Wilson White chinchilla as an embryonic lethal',
        'fills a male’s empty X from a homozygous dam, since he can only get an X from her',
        'keeps an allele the locus does not list instead of silently reordering it',
      ],
    },
  ],
};
