/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The storage, sync, scheduler and worker failure arms that coverage showed
 * dead now run, so a refused write, a refused handle store or a failed archive surfaces its
 * reporter instead of silence.
 * PART 2 — FOR AI / DEVELOPERS: IMP-533, rows 2 and 3 of `handoff-dead-catch-arms`.
 */
import type { ImprovementEntry } from '../types';

export const IMP_533: ImprovementEntry = {
  id: 'IMP-533',
  claimToken: 'b7dbbc78-8686-4ea9-a826-85494ff87b93',
  title: 'Storage, Sync And Worker Failure Arms Actually Run',
  category: 'persistence',
  release: 'post-alpha.3',
  source: 'session',
  decidedOn: '2026-12-02',
  status: 'active',
  files: [
    'src/storage/__tests__/opfsDeadArms.test.ts',
    'src/storage/__tests__/webSqliteAdapterRecovery.test.ts',
    'src/storage/__tests__/archiveWorkerFallback.test.ts',
    'src/storage/__tests__/capturedIdeasReadFailure.test.ts',
    'src/storage/__tests__/localSyncHandleStoreFailure.test.ts',
    'src/engine/storage/__tests__/opfsStream.test.ts',
    'src/engine/storage/__tests__/storageOperationParity.test.ts',
    'src/domain/improvements/claims/IMP-533.json',
    'src/domain/improvements/entries/imp-533.ts',
    'src/domain/improvements/prose/imp-533.ts',
    'IMPROVEMENTS.md',
  ],
  invariants: [
    {
      filePath: 'src/storage/__tests__/opfsDeadArms.test.ts',
      requiredSubstrings: ['Could not list OPFS /backups vault entries safely', 'Failed writing OPFS recovery dump'],
    },
    {
      filePath: 'src/engine/storage/__tests__/opfsStream.test.ts',
      requiredSubstrings: ['QuotaExceededError during streamed OPFS write'],
    },
    {
      filePath: 'src/storage/__tests__/archiveWorkerFallback.test.ts',
      requiredSubstrings: ['Web Worker unavailable in this browser context'],
    },
  ],
};
