/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Storage Adapters Exercised Through Their Failure Arms.
 * PART 2 — FOR AI / DEVELOPERS: IMP-132, retired verbatim from `registry-part-05.ts` into its own
 * module on 2026-12-02 (slice 2 of the file-size handoff). The object and its
 * `prose/imp-132.ts` are unchanged; `IMPROVEMENTS.md` must render identically, and
 * `npm run verify:improvements` is what proves the move was lossless.
 */
import type { ImprovementEntry } from '../types';

export const IMP_132: ImprovementEntry = {
  id: 'IMP-132',
  title: 'Storage Adapters Exercised Through Their Failure Arms',
  category: 'stability-pwa',
  release: 'alpha-3',
  source: 'session',
  decidedOn: '2026-11-28',
  status: 'active',
  files: [
    'src/storage/__tests__/quotaRecoveryAndIdbAdapters.test.ts',
    'src/storage/__tests__/opfsVaultCorruption.test.ts',
    'src/domain/improvements/registry-part-05.ts',
  ],
  invariants: [
    {
      filePath: 'src/storage/__tests__/quotaRecoveryAndIdbAdapters.test.ts',
      requiredSubstrings: ['executeIdbWriteWithQuotaRecovery', 'onQuotaExceeded', 'resetOnVersionError'],
      rationale:
        'The quota-retry and VersionError-reset branches are the ones that silently regress when an adapter is refactored.',
    },
    {
      filePath: 'src/storage/__tests__/opfsVaultCorruption.test.ts',
      requiredSubstrings: ['loadOpfsVaultBackup', 'detectReturningUserWipedStorage', 'dumpIndexedDbDatabaseToOpfs'],
      rationale:
        'A corrupt backup must fail loudly and an evicted user must still be recognised; both are data-loss paths if untested.',
    },
  ],
};
