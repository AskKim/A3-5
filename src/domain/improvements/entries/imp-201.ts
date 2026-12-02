/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Let Improvement Ids Skip Claimed Numbers, Up To Ten In A Row.
 * PART 2 — FOR AI / DEVELOPERS: IMP-201, retired verbatim from `registry-part-05.ts` into its own
 * module on 2026-12-02 (slice 3 of the file-size handoff). The object and its
 * `prose/imp-201.ts` are unchanged; `IMPROVEMENTS.md` must render identically, and
 * `npm run verify:improvements` is what proves the move was lossless.
 */
import type { ImprovementEntry } from '../types';

export const IMP_201: ImprovementEntry = {
  id: 'IMP-201',
  title: 'Let Improvement Ids Skip Claimed Numbers, Up To Ten In A Row',
  category: 'ci-tooling',
  release: 'alpha-3',
  source: 'session',
  decidedOn: '2026-11-28',
  status: 'active',
  files: [
    'src/domain/improvementRegistry.ts',
    'scripts/verify-improvements.ts',
    'src/domain/__tests__/improvementRegistry.test.ts',
    'src/domain/improvements/README.md',
    'AGENTS.md',
    'src/domain/improvements/registry-part-05.ts',
    'IMPROVEMENTS.md',
  ],
  invariants: [
    {
      filePath: 'src/domain/improvementRegistry.ts',
      requiredSubstrings: [
        'export const IMPROVEMENT_ID_MAX_SKIP = 10;',
        'export function findImprovementIdViolations(',
      ],
    },
    {
      filePath: 'scripts/verify-improvements.ts',
      requiredSubstrings: ['findImprovementIdViolations(IMPROVEMENTS_REGISTRY)'],
    },
    {
      filePath: 'src/domain/__tests__/improvementRegistry.test.ts',
      requiredSubstrings: ["withIds(['IMP-001', 'IMP-012'])", "withIds(['IMP-001', 'IMP-013'])"],
    },
    {
      filePath: 'src/domain/improvements/README.md',
      requiredSubstrings: ['IMPROVEMENT_ID_MAX_SKIP'],
    },
  ],
};
