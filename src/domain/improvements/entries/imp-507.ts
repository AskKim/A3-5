/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The "your save failed" paths now have tests that produce the failure, so the
 * channel a keeper relies on cannot go dark without a red suite.
 * PART 2 — FOR AI / DEVELOPERS: IMP-507, row 3 of `handoff-error-reporting`. Allocated from
 * `claims/IMP-507.json` (claimToken below); registered through the generated `./index.ts`.
 */

import type { ImprovementEntry } from '../types';

export const IMP_507: ImprovementEntry = {
  id: 'IMP-507',
  claimToken: '49130f42-37bc-4bf4-b471-fda07eae3d6b',
  title: 'Every Persistence Failure Path Has A Test That Produces It',
  category: 'backup-safety',
  release: 'post-alpha.3',
  source: 'session',
  decidedOn: '2026-12-02',
  status: 'active',
  files: [
    'src/hooks/__tests__/breeding.test.ts',
    'src/hooks/__tests__/careLogActions.test.ts',
    'src/hooks/__tests__/taskAndCareLogWrites.test.tsx',
    'src/hooks/__tests__/animalsCrud.test.ts',
    'src/hooks/__tests__/entityAdapters.test.ts',
    'src/hooks/__tests__/photoMutations.test.ts',
    'src/hooks/__tests__/reservationSale.test.ts',
    'src/hooks/__tests__/speciesDataActions.test.ts',
    'src/hooks/__tests__/speciesProfileWrites.test.ts',
    'src/hooks/__tests__/syncOrchestration.test.tsx',
    'docs/plans/handoff-error-reporting.yaml',
    'src/domain/improvements/claims/IMP-507.json',
    'src/domain/improvements/entries/imp-507.ts',
    'src/domain/improvements/prose/imp-507.ts',
    'IMPROVEMENTS.md',
  ],
  invariants: [
    {
      filePath: 'src/hooks/__tests__/breeding.test.ts',
      requiredSubstrings: ["'save breeding record'", "'recalculate post-birth chores'"],
    },
    {
      filePath: 'src/hooks/__tests__/careLogActions.test.ts',
      requiredSubstrings: ['save Bench entry for', "'delete care log entry'"],
    },
    {
      filePath: 'src/hooks/__tests__/taskAndCareLogWrites.test.tsx',
      requiredSubstrings: ['Could not reschedule chore', 'Could not escalate chores'],
    },
    {
      filePath: 'src/hooks/__tests__/animalsCrud.test.ts',
      requiredSubstrings: ["'archive animal(s)'", "'save New Doe'"],
    },
    {
      filePath: 'src/hooks/__tests__/entityAdapters.test.ts',
      requiredSubstrings: ["'ignore conflict for a1'"],
    },
    {
      filePath: 'src/hooks/__tests__/photoMutations.test.ts',
      requiredSubstrings: ["'update primary cover photo'", "'update photo caption'"],
    },
    {
      filePath: 'src/hooks/__tests__/reservationSale.test.ts',
      requiredSubstrings: ["'complete sale AGR-7'"],
    },
    {
      filePath: 'src/hooks/__tests__/speciesDataActions.test.ts',
      requiredSubstrings: ["'clear all animal data'", "'restore factory defaults'"],
    },
    {
      filePath: 'src/hooks/__tests__/speciesProfileWrites.test.ts',
      requiredSubstrings: ["'save Rabbit memo pad'", "'remove Rabbit species'"],
    },
    {
      filePath: 'src/hooks/__tests__/syncOrchestration.test.tsx',
      requiredSubstrings: ["'mirror the pre-upgrade backup into the OPFS vault'"],
    },
  ],
};
