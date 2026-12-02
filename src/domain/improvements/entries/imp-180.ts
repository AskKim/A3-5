/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Cover the Import & Export Hub Backup and Restore Paths.
 * PART 2 — FOR AI / DEVELOPERS: IMP-180, retired verbatim from `registry-part-05.ts` into its own
 * module on 2026-12-02 (slice 3 of the file-size handoff). The object and its
 * `prose/imp-180.ts` are unchanged; `IMPROVEMENTS.md` must render identically, and
 * `npm run verify:improvements` is what proves the move was lossless.
 */
import type { ImprovementEntry } from '../types';

export const IMP_180: ImprovementEntry = {
  id: 'IMP-180',
  title: 'Cover the Import & Export Hub Backup and Restore Paths',
  category: 'diagnostics-sync',
  release: 'alpha-3',
  source: 'session',
  decidedOn: '2026-11-28',
  status: 'active',
  files: [
    'vitest.config.ts',
    'src/components/__tests__/importExportHubBackupRestore.render.test.tsx',
    'src/domain/improvements/registry-part-05.ts',
    'docs/plans/handoff-coverage-ratchet.yaml',
    'IMPROVEMENTS.md',
  ],
  invariants: [
    {
      filePath: 'vitest.config.ts',
      requiredSubstrings: ['thresholds:', "'src/components/**'", "'src/storage/**'"],
      rationale:
        'The newest entry owns the numbers so a later ratchet does not break this one; the shape check keeps the per-area threshold block itself from being deleted.',
    },
    {
      filePath: 'src/components/__tests__/importExportHubBackupRestore.render.test.tsx',
      requiredSubstrings: [
        'downloadTextChunks',
        'inspectBackupArchiveOffThread',
        'Confirm & Merge Into Workspace',
      ],
      rationale:
        'The chunk downloader, the inspection worker and the confirm control are the three seams that make this a test of the hub contract rather than of the download or restore implementations.',
    },
  ],
};
