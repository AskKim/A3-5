/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The portable backup's fingerprint now covers the actual entries instead of a
 * text layout a stored value can imitate, so a rebuilt or edited bundle cannot restore different
 * data under the original fingerprint.
 * PART 2 — FOR AI / DEVELOPERS: IMP-563, row 2 of `handoff-provably-wrong-outputs`.
 */
import type { ImprovementEntry } from '../types';

export const IMP_563: ImprovementEntry = {
  id: 'IMP-563',
  claimToken: '88bdb5fb-f9a9-4b9f-9df2-4d9e0d915d73',
  title: 'The Portable Bundle Fingerprint Binds The Entries, Not A Line Layout',
  category: 'backup-safety',
  release: 'post-alpha.3',
  source: 'session',
  decidedOn: '2026-12-02',
  status: 'active',
  files: [
    'src/engine/storage/resilientStorageAdapter.ts',
    'src/engine/storage/__tests__/portableBundleIntegrity.test.ts',
    'src/domain/improvements/claims/IMP-563.json',
    'src/domain/improvements/prose/imp-563.ts',
    'IMPROVEMENTS.md',
  ],
  invariants: [
    {
      filePath: 'src/engine/storage/resilientStorageAdapter.ts',
      requiredSubstrings: [
        '.map((e) => [e.key, e.encoding, e.value])',
        'function legacyCanonicalEntriesBytes(',
        'Portable storage bundle entry count does not match its entries',
        "entry.encoding === 'utf8' || entry.encoding === 'base64'",
      ],
    },
    {
      filePath: 'src/engine/storage/__tests__/portableBundleIntegrity.test.ts',
      requiredSubstrings: [
        'cannot be spoofed by a value that imitates the line layout',
        'still restores a backup exported under the legacy line layout',
        'rejects an entry encoding it cannot decode instead of restoring the raw text',
      ],
    },
  ],
};
