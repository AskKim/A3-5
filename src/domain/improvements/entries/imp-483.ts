/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The collection actions are returned from one place but written in six family
 * files now, and every action came out byte-identical.
 * PART 2 — FOR AI / DEVELOPERS: IMP-483, row 5 of `handoff-component-decomposition`. Allocated from
 * `claims/IMP-483.json` (claimToken below). Registered through the generated `./index.ts`; do not
 * move this entry into a `registry-0N.ts` part file.
 */

import type { ImprovementEntry } from '../types';

export const IMP_483: ImprovementEntry = {
  id: 'IMP-483',
  claimToken: '42c06615-0510-40c9-8f48-bae8e624dad0',
  title: 'One Collection Action Family Per Hook',
  category: 'workflow-polish',
  release: 'post-alpha.3',
  source: 'session',
  decidedOn: '2026-12-02',
  status: 'active',
  files: [
    'src/hooks/workspaceStore/useCollectionActions.ts',
    'src/hooks/workspaceStore/collectionActionDeps.ts',
    'src/hooks/workspaceStore/collectionFinanceActions.ts',
    'src/hooks/workspaceStore/collectionClientRegisterActions.ts',
    'src/hooks/workspaceStore/collectionLogActions.ts',
    'src/hooks/workspaceStore/collectionJudgeNotebookActions.ts',
    'src/hooks/workspaceStore/collectionCrmReminderActions.ts',
    'src/hooks/workspaceStore/collectionBackupImportActions.ts',
    'src/hooks/workspaceStore/README.md',
    'docs/plans/handoff-component-decomposition.yaml',
    'src/domain/improvements/claims/IMP-483.json',
    'src/domain/improvements/entries/imp-483.ts',
    'src/domain/improvements/prose/imp-483.ts',
    'EXTRACTION_INVENTORY.md',
    'MODULES.md',
    'IMPROVEMENTS.md',
  ],
  invariants: [
    {
      filePath: 'src/hooks/workspaceStore/useCollectionActions.ts',
      requiredSubstrings: [
        'export type { CollectionActionsDeps }',
        'useCollectionFinanceActions(',
        'useCollectionClientRegisterActions(',
        'useCollectionLogActions(',
        'useCollectionJudgeNotebookActions(',
        'useCollectionCrmReminderActions(',
        'useCollectionBackupImportActions(',
        'completeReservationSale,',
      ],
    },
    {
      filePath: 'src/hooks/workspaceStore/collectionFinanceActions.ts',
      requiredSubstrings: ['export function useCollectionFinanceActions', 'saveLedgerEntry', 'deleteYouthProjectBook'],
    },
    {
      filePath: 'src/hooks/workspaceStore/collectionClientRegisterActions.ts',
      requiredSubstrings: ['export function useCollectionClientRegisterActions', 'saveAnimalReservation', 'deleteWaitlistEntry'],
    },
    {
      filePath: 'src/hooks/workspaceStore/collectionLogActions.ts',
      requiredSubstrings: ['export function useCollectionLogActions', 'saveWoolHarvest', 'deleteJournalEntry'],
    },
    {
      filePath: 'src/hooks/workspaceStore/collectionJudgeNotebookActions.ts',
      requiredSubstrings: ['export function useCollectionJudgeNotebookActions', 'saveJudgeClub', 'deleteJudgeExpense'],
    },
    {
      filePath: 'src/hooks/workspaceStore/collectionCrmReminderActions.ts',
      requiredSubstrings: ['export function useCollectionCrmReminderActions', 'createCrmReminderTask'],
    },
    {
      filePath: 'src/hooks/workspaceStore/collectionBackupImportActions.ts',
      requiredSubstrings: ['export function useCollectionBackupImportActions', 'importJsonBackup', 'importBackupArchiveBytes'],
    },
    {
      filePath: 'src/hooks/__tests__/collectionActions.test.tsx',
      requiredSubstrings: ['useCollectionActions', 'createHarness', 'CollectionActionsDeps'],
    },
  ],
};
