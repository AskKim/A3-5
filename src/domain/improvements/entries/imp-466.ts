/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The last explanations leave the eager registry: 909 rationale strings move
 * into the lazy map, 31 stale keys are pruned, and the ledger renders exactly the same sentences.
 * PART 2 — FOR AI / DEVELOPERS: IMP-466, row 2 of `handoff-improvement-log-hygiene`. Registered
 * through `./index.ts`, which is generated; the prose lives in `../prose/imp-466.ts`.
 */

import type { ImprovementEntry } from '../types';

export const IMP_466: ImprovementEntry = {
  id: 'IMP-466',
  claimToken: 'ab614760-c596-40c5-b12f-5ee4d27a7bf4',
  title: 'Every Explanation Lives In The Lazy Map, And The Registry Cannot Take It Back',
  category: 'ci-tooling',
  topic: 'ledger-registry',
  release: 'post-alpha.3',
  source: 'session',
  decidedOn: '2026-12-02',
  status: 'active',
  files: [
    'src/domain/improvements/entries/imp-001.ts',
    'src/domain/improvements/entries/imp-453.ts',
    'src/domain/improvements/registry-part-01.ts',
    'src/domain/improvements/rationales.ts',
    'src/domain/__tests__/improvementRegistry.test.ts',
    'src/domain/__tests__/registryBudget.test.ts',
    'src/domain/improvements/README.md',
    'docs/AGENT_RULES_GENERATED_FILES.md',
    'src/domain/improvements/claims/IMP-466.json',
    'src/domain/improvements/entries/imp-466.ts',
    'src/domain/improvements/prose/imp-466.ts',
    'IMPROVEMENTS.md',
    'MODULES.md',
    'EXTRACTION_INVENTORY.md',
  ],
  invariants: [
    {
      filePath: 'src/domain/improvements/rationales.ts',
      requiredSubstrings: ['INVARIANT_RATIONALES', "'IMP-001#", "'IMP-453#src/domain/binder.ts#1'"],
    },
    {
      filePath: 'src/domain/improvements/registryBudget.ts',
      requiredSubstrings: ['inlineRationaleBytes', 'deadRationaleKeys', 'collectUsedRationaleKeys'],
    },
    {
      filePath: 'src/domain/improvements/README.md',
      requiredSubstrings: ['rationales.ts', 'must not carry'],
    },
  ],
};
