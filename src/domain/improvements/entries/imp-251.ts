/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Cover the Platform Import Write and the Archived Herd Bundle Restore Paths.
 * PART 2 — FOR AI / DEVELOPERS: IMP-251, retired verbatim from `registry-part-05.ts` into its own
 * module on 2026-12-02 (slice 4 of the file-size handoff). The object and its
 * `prose/imp-251.ts` are unchanged; `IMPROVEMENTS.md` must render identically, and
 * `npm run verify:improvements` is what proves the move was lossless.
 */
import type { ImprovementEntry } from '../types';

export const IMP_251: ImprovementEntry = {
  id: 'IMP-251',
  title: 'Cover the Platform Import Write and the Archived Herd Bundle Restore Paths',
  category: 'backup-safety',
  release: 'alpha-3',
  source: 'session',
  decidedOn: '2026-11-29',
  status: 'active',
  files: [
    'src/hooks/__tests__/platformImportApply.test.tsx',
    'src/hooks/__tests__/archivedHerdBundles.test.tsx',
    'src/domain/improvements/registry-part-05.ts',
    'docs/plans/handoff-coverage-ratchet.yaml',
    'vitest.config.ts',
    'IMPROVEMENTS.md',
  ],
  invariants: [
    {
      filePath: 'src/hooks/__tests__/platformImportApply.test.tsx',
      requiredSubstrings: [
        'import complete: 2 animals (3 parent links), 1 breedings, 1 logs.',
        'Could not import HerdBoss data: disk full',
        'applyPlatformImportPreview',
      ],
    },
    {
      filePath: 'src/hooks/__tests__/archivedHerdBundles.test.tsx',
      requiredSubstrings: [
        'Archived herd bundle could not be loaded or verified.',
        'Deleted archive bundle from OPFS /archives.',
        'offloadedArchiveKey',
      ],
    },
    {
      filePath: 'vitest.config.ts',
      requiredSubstrings: ["'src/hooks/**': { statements:", "'src/storage/**': { statements:"],
    },
  ],
};
