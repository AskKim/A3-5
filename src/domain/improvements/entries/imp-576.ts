/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: A background job that hangs now fails with a timeout instead of leaving the
 * export spinner up forever.
 * PART 2 — FOR AI / DEVELOPERS: IMP-576, row 1 of `handoff-worker-and-photo-integrity`.
 */
import type { ImprovementEntry } from '../types';

export const IMP_576: ImprovementEntry = {
  id: 'IMP-576',
  claimToken: '0414a8d5-0a96-4574-b501-2e4da7f36ddf',
  title: 'A Timed-Out Background Job Rejects Instead Of Hanging Forever',
  category: 'stability-pwa',
  release: 'post-alpha.3',
  source: 'session',
  decidedOn: '2026-12-02',
  status: 'active',
  files: [
    'src/storage/offThreadWorkerClient.ts',
    'src/storage/__tests__/workerTimeoutRejectsJob.test.ts',
    'src/domain/improvements/claims/IMP-576.json',
    'src/domain/improvements/prose/imp-576.ts',
    'IMPROVEMENTS.md',
  ],
  invariants: [
    {
      filePath: 'src/storage/offThreadWorkerClient.ts',
      requiredSubstrings: [
        '      // Do NOT delete this job first',
        'Archive operation timed out in background worker.',
      ],
    },
    {
      filePath: 'src/storage/__tests__/workerTimeoutRejectsJob.test.ts',
      requiredSubstrings: [
        'rejects the timed-out job with the timeout reason instead of leaving it pending',
        'rejects every job in flight when one of them times out',
      ],
    },
  ],
};
