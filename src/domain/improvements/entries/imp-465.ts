/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The registry can no longer grow a field on every entry without somebody
 * deciding it: a new field has to be classified, and its bytes have to fit a recorded budget that
 * distinguishes one more entry from one more field on all of them.
 * PART 2 — FOR AI / DEVELOPERS: IMP-465. Registered through `./index.ts`, which is generated; the
 * prose lives in `../prose/imp-465.ts`.
 */

import type { ImprovementEntry } from '../types';

export const IMP_465: ImprovementEntry = {
  id: 'IMP-465',
  claimToken: '74958d89-b9dc-4962-83e8-7610fc420924',
  title: 'A New Field Must Be Classified Before It Multiplies',
  category: 'ci-tooling',
  topic: 'ledger-registry',
  release: 'post-alpha.3',
  source: 'session',
  decidedOn: '2026-12-02',
  status: 'active',
  files: [
    'src/domain/improvements/registryBudget.ts',
    'src/domain/improvements/budget.json',
    'src/domain/__tests__/registryBudget.test.ts',
    'scripts/verify-improvements.ts',
    'src/domain/improvements/README.md',
    'src/domain/improvements/claims/IMP-465.json',
    'src/domain/improvements/entries/imp-465.ts',
    'src/domain/improvements/prose/imp-465.ts',
    'IMPROVEMENTS.md',
    'MODULES.md',
    'EXTRACTION_INVENTORY.md',
  ],
  invariants: [
    {
      filePath: 'src/domain/improvements/registryBudget.ts',
      requiredSubstrings: ['REGISTRY_FIELD_POLICY', 'evaluateRegistryBudget', 'eagerBytesPerExtraEntry'],
      rationale:
        'The policy is what makes a new field a compile error, and the per-entry allowance is what separates one more fix from one more field on all of them; removing either returns the registry to runaway growth.',
    },
    {
      filePath: 'scripts/verify-improvements.ts',
      requiredSubstrings: ['measureRegistryBudget', '--write-budget', 'evaluateRegistryBudget'],
      rationale:
        'The gate has to measure the tree itself and be the only way a cap moves, or the budget becomes a comment that drifts from the payload it describes.',
    },
    {
      filePath: 'src/domain/improvements/README.md',
      requiredSubstrings: ['registryBudget.ts', 'budget.json'],
      rationale:
        'The folder README is what a chat reads before adding a field; a guard it does not mention is a surprise failure in somebody else’s commit.',
    },
  ],
};
