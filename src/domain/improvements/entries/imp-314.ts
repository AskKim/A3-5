/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: A fix entry, in its own file: one helper now owns the revision/timestamp
 * checks that five record normalisers used to copy line for line.
 * PART 2 — FOR AI / DEVELOPERS: IMP-314. Registered through `./index.ts`; do not move it into a
 * `registry-part-0N.ts` file. A concurrent slice claimed 313 while this branch was merging, so the
 * entry took the next free id rather than being renumbered in place.
 */
import type { ImprovementEntry } from '../types';

export const IMP_314: ImprovementEntry = {
  id: 'IMP-314',
  title: 'One normalizeRecordStamps Helper Replaces Five Copied Stamp Blocks',
  category: 'workflow-polish',
  release: 'alpha-3',
  source: 'session',
  decidedOn: '2026-11-30',
  status: 'active',
  files: [
    'src/domain/models.ts',
    'src/domain/journal.ts',
    'src/domain/judgeNotebook.ts',
    'src/domain/mileageTaxLog.ts',
    'src/domain/__tests__/recordStamps.test.ts',
    'src/domain/improvements/entries/imp-314.ts',
    'src/domain/improvements/entries/index.ts',
    'EXTRACTION_INVENTORY.md',
    'IMPROVEMENTS.md',
  ],
  invariants: [
    {
      filePath: 'src/domain/models.ts',
      requiredSubstrings: ['export function normalizeRecordStamps(', 'Number.isFinite(rev) && rev >= 0'],
      rationale:
        'One stamp rule: without the finite/non-negative guard a corrupt `_rev` reaches storage and sync ordering breaks.',
    },
    {
      filePath: 'src/domain/journal.ts',
      requiredSubstrings: ['...normalizeRecordStamps(obj, ts)'],
      rationale:
        'The call site is the dedupe: a copied block coming back here means the rule has two owners again.',
    },
  ],
};
