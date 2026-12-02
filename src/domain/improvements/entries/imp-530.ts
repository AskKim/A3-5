/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: What a breeder is told their rabbit, cat, dog, goat, sheep or cow looks
 * like is now pinned species by species, along with the variety presets and the contradictions
 * hidden-allele inference refuses to record.
 * PART 2 — FOR AI / DEVELOPERS: IMP-530, the geneticsEngine taxonomy, preset and inference suite.
 */

import type { ImprovementEntry } from '../types';

export const IMP_530: ImprovementEntry = {
  id: 'IMP-530',
  claimToken: 'bb0c8598-1914-4734-9882-b6112dc28637',
  title: 'Every Species Names Its Own Variety',
  category: 'species-ux',
  release: 'post-alpha.3',
  source: 'session',
  decidedOn: '2026-12-02',
  status: 'active',
  files: [
    'src/domain/geneticsEngine.ts',
    'src/domain/__tests__/geneticsEngineTaxonomy.test.ts',
    'docs/plans/handoff-coverage-genetics-taxonomy.yaml',
    'src/domain/improvements/claims/IMP-530.json',
    'src/domain/improvements/entries/imp-530.ts',
    'src/domain/improvements/prose/imp-530.ts',
    'IMPROVEMENTS.md',
    'PROMPT_CHANGES.md',
    'EXTRACTION_INVENTORY.md',
  ],
  invariants: [
    {
      filePath: 'src/domain/geneticsEngine.ts',
      requiredSubstrings: [
        'export function getSpeciesVarietyPresets',
        'export function buildPresetGenotypeWithConfirmations',
        'export function inferHiddenAlleles',
      ],
    },
    {
      filePath: 'src/domain/__tests__/geneticsEngineTaxonomy.test.ts',
      requiredSubstrings: [
        'names a cat %s (%s) as "%s"',
        'merges the goat codominant agouti for %s into "%s"',
        'keeps a conservative preset open until the breeder confirms the uncertain locus',
        'flags a queen whose recorded pair cannot come from her sire',
        'flags a son whose X allele the dam cannot carry',
      ],
    },
  ],
};
