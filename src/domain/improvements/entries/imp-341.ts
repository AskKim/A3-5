/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The fold-in advice was counting each entry's own bookkeeping as shared work, so
 * two unrelated entries scored 50% just by both listing their registry part and the ledger. The ratio
 * now looks only at working files and needs two of them, so today's twelve fold-in notes become eight,
 * and the pair that started this — two entries sharing nothing but a registry part — is gone.
 * PART 2 — FOR AI / DEVELOPERS: IMP-341. Registered through the generated `./index.ts`; do not move
 * this entry into a `registry-part-0N.ts` file. Advisory only: `auditGranularity` still never changes
 * the verifier's exit status.
 */

import type { ImprovementEntry } from '../types';

export const IMP_341: ImprovementEntry = {
  id: 'IMP-341',
  claimToken: '17f96775-544b-4227-b92a-7edb91921fdc',
  title: 'Granularity Advice Compares Working Files, Not Ledger Bookkeeping',
  category: 'workflow-polish',
  release: 'post-alpha.3',
  source: 'session',
  decidedOn: '2026-11-30',
  files: [
    'src/domain/improvements/granularity.ts',
    'src/domain/__tests__/granularity.test.ts',
    'src/domain/improvements/README.md',
    'EXTRACTION_INVENTORY.md',
    'IMPROVEMENTS.md',
  ],
  invariants: [
    {
      filePath: 'src/domain/improvements/granularity.ts',
      requiredSubstrings: [
        'IGNORED_OVERLAP_PATHS',
        'isIgnoredOverlapPath',
        'sharedWorkingFiles',
        'minSharedFiles',
        'overlapThreshold: 0.5',
      ],
      rationale:
        'All five pieces are the fix: drop bookkeeping, keep working files, require two of them, and keep the half-the-work ratio. Removing any one brings back the false alarms this entry measured.',
    },
    {
      filePath: 'src/domain/improvements/README.md',
      requiredSubstrings: ['working-file overlap', 'never fails a gate'],
      rationale:
        'The folder README is where a chat reads what the advisory measures; it has to say that bookkeeping is excluded and that the advice is still not a gate.',
    },
  ],
  rejected:
    'Scoring by containment (`shared / smaller file list`): it held the store-split pair IMP-278 ~ IMP-270 at 0.60, but on 2026-11-30 it also flagged 22 pairs, including old entries with no shared outcome (IMP-283 ~ IMP-074 at 0.67, where IMP-074 is nine days older). Jaccard over working files at 0.5 keeps the clusters this audit cares about with far less noise, so the simpler metric was kept.',
};
