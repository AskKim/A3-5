/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Prove the Storage Quota, Abort and Web-Lock Fallback Paths Adversarially.
 * PART 2 — FOR AI / DEVELOPERS: IMP-204, retired verbatim from `registry-part-05.ts` into its own
 * module on 2026-12-02 (slice 3 of the file-size handoff). The object and its
 * `prose/imp-204.ts` are unchanged; `IMPROVEMENTS.md` must render identically, and
 * `npm run verify:improvements` is what proves the move was lossless.
 */
import type { ImprovementEntry } from '../types';

export const IMP_204: ImprovementEntry = {
  id: 'IMP-204',
  title: 'Prove the Storage Quota, Abort and Web-Lock Fallback Paths Adversarially',
  category: 'stability-pwa',
  release: 'alpha-3',
  source: 'session',
  decidedOn: '2026-11-28',
  status: 'active',
  files: [
    'src/storage/__tests__/quotaRecovery.test.ts',
    'src/domain/improvements/registry-part-05.ts',
    'docs/plans/handoff-platform-depth.yaml',
    'IMPROVEMENTS.md',
  ],
  invariants: [
    {
      filePath: 'src/storage/__tests__/quotaRecovery.test.ts',
      requiredSubstrings: [
        'purges the temp hook and the fallback snapshot before retrying a failed primary write',
        'keeps the fallback snapshot when the failed write was not the primary database',
        'propagates a mid-transaction abort that is not a quota error without touching caches',
        'retries a signal-carrying request that throws TypeError without the signal',
      ],
      rationale:
        'These four cases are the decisions this suite exists to protect — which cleanup a failed write triggers, that a non-primary write leaves the fallback alone, that a non-quota abort is not retried, and that a never-granted lock still lets the write through. Deleting or renaming one would drop the proof while the suite still passed.',
    },
  ],
};
