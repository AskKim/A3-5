/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Cover the Backup Sync Folder Connect, Reauthorize and Sync-Now Outcomes.
 * PART 2 — FOR AI / DEVELOPERS: IMP-244, retired verbatim from `registry-part-05.ts` into its own
 * module on 2026-12-02 (slice 4 of the file-size handoff). The object and its
 * `prose/imp-244.ts` are unchanged; `IMPROVEMENTS.md` must render identically, and
 * `npm run verify:improvements` is what proves the move was lossless.
 */
import type { ImprovementEntry } from '../types';

export const IMP_244: ImprovementEntry = {
  id: 'IMP-244',
  title: 'Cover the Backup Sync Folder Connect, Reauthorize and Sync-Now Outcomes',
  category: 'backup-safety',
  release: 'alpha-3',
  source: 'session',
  decidedOn: '2026-11-29',
  status: 'active',
  files: [
    'src/hooks/__tests__/backupSyncFolderActions.test.tsx',
    'src/domain/improvements/registry-part-05.ts',
    'docs/plans/handoff-coverage-ratchet.yaml',
    'vitest.config.ts',
    'IMPROVEMENTS.md',
  ],
  invariants: [
    {
      filePath: 'src/hooks/__tests__/backupSyncFolderActions.test.tsx',
      requiredSubstrings: [
        'pedigree-vault-archive',
        'Folder permission was not granted.',
        "skippedReason: 'permission_required'",
        'Could not sync vault backups',
      ],
      rationale:
        'These are the four outcomes a breeder acts on — where backups land, a refused permission, a folder needing re-authorization and a failing flush; removing any leaves a false belief that backups were copied.',
    },
    {
      filePath: 'vitest.config.ts',
      requiredSubstrings: ["'src/hooks/**': { statements:", "'src/storage/**': { statements:"],
      rationale:
        'Shape tokens, not numbers: the newest entry that raises a floor owns its value, so an older pin would break the next ratchet. Deleting the block is what this catches.',
    },
  ],
};
