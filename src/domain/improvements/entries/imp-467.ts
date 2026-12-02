/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The ledger is greppable and about half its former length: every entry
 * carries its id, legacy blocks keep the decision not the checklist, and the stale milestone
 * section is gone.
 * PART 2 — FOR AI / DEVELOPERS: IMP-467, row 3 of `handoff-improvement-log-hygiene`. Registered
 * through `./index.ts`, which is generated; the prose lives in `../prose/imp-467.ts`.
 */

import type { ImprovementEntry } from '../types';

export const IMP_467: ImprovementEntry = {
  id: 'IMP-467',
  claimToken: '576567a7-44ad-47b4-99d0-174b061fa031',
  title: 'The Ledger Keeps Decisions And Greps By Id',
  category: 'ci-tooling',
  topic: 'ledger-registry',
  release: 'post-alpha.3',
  source: 'session',
  decidedOn: '2026-12-02',
  status: 'active',
  files: [
    'src/domain/ledgerContract.ts',
    'src/domain/improvementRegistry.ts',
    'src/domain/improvements/types.ts',
    'src/domain/improvements/registryBudget.ts',
    'src/domain/improvements/rationales.ts',
    'src/domain/__tests__/ledgerContract.test.ts',
    'src/domain/__tests__/improvementRegistry.test.ts',
    'src/domain/improvements/README.md',
    'docs/AGENT_RULES_GENERATED_FILES.md',
    'src/domain/improvements/claims/IMP-467.json',
    'src/domain/improvements/entries/imp-467.ts',
    'src/domain/improvements/prose/imp-467.ts',
    'IMPROVEMENTS.md',
    'MODULES.md',
    'EXTRACTION_INVENTORY.md',
  ],
  invariants: [
    {
      filePath: 'src/domain/ledgerContract.ts',
      requiredSubstrings: ['Id:         IMP-NNN', 'invalid Id ', 'Id|Why|Changed'],
    },
    {
      filePath: 'src/domain/improvementRegistry.ts',
      requiredSubstrings: ['Id:         ${entry.id}', '### ${entry.id}: ${entry.title}'],
    },
    {
      filePath: 'src/domain/improvements/types.ts',
      requiredSubstrings: ['export interface ImprovementEntry'],
      forbiddenSubstrings: ['commitSha'],
    },
    {
      filePath: 'IMPROVEMENTS.md',
      requiredSubstrings: ['Id:         IMP-'],
      forbiddenSubstrings: ['## Release Milestone Classification'],
    },
  ],
};
