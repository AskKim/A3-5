/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Store Entity CRUD and Backup Import Controllers.
 * PART 2 — FOR AI / DEVELOPERS: IMP-140, retired verbatim from `registry-part-05.ts` into its own
 * module on 2026-12-02 (slice 2 of the file-size handoff). The object and its
 * `prose/imp-140.ts` are unchanged; `IMPROVEMENTS.md` must render identically, and
 * `npm run verify:improvements` is what proves the move was lossless.
 */
import type { ImprovementEntry } from '../types';

export const IMP_140: ImprovementEntry = {
  id: 'IMP-140',
  title: 'Store Entity CRUD and Backup Import Controllers',
  category: 'stability-pwa',
  release: 'alpha-3',
  source: 'session',
  decidedOn: '2026-11-28',
  status: 'active',
  files: [
    'src/hooks/workspaceStore/entityCrudController.ts',
    'src/hooks/workspaceStore/backupImportController.ts',
    'src/hooks/__tests__/entityCrudController.test.ts',
    'src/hooks/__tests__/backupImportController.test.ts',
    'src/hooks/useWorkspaceStore.ts',
    'IMPROVEMENTS.md',
    'MODULES.md',
    'docs/plans/handoff-modularity-reusability.yaml',
    'src/domain/improvements/registry-part-05.ts',
  ],
  invariants: [
    {
      filePath: 'src/hooks/workspaceStore/entityCrudController.ts',
      requiredSubstrings: ['saveEntityRecord', 'deleteEntityRecord', '__delete__'],
      rationale:
        'Every flat collection must write through this one path; a collection that hand-rolls its own queue/revision/outbox order is how the copies drifted apart.',
    },
    {
      filePath: 'src/hooks/useWorkspaceStore.ts',
      requiredSubstrings: ['saveEntityRecord', 'deleteEntityRecord', 'installImportedSnapshot'],
      rationale:
        'The store must keep delegating to the controllers rather than re-growing inline CRUD bodies or a second import install order.',
    },
    {
      filePath: 'src/hooks/workspaceStore/backupImportController.ts',
      requiredSubstrings: ['installImportedSnapshot', 'stripRestoredBackupBookkeeping', 'clearLocalSyncAndBackupReminderState'],
      rationale:
        'A destructive replace must always take the safety snapshot, strip backup bookkeeping and reset sync state; that order only stays correct while there is one implementation of it.',
    },
  ],
};
