/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: A fix entry, in its own file: one helper now owns the revision/timestamp
 * checks that five record normalisers used to copy line for line.
 * PART 2 — FOR AI / DEVELOPERS: IMP-313. Registered through `./index.ts`; do not move it into a
 * `registry-part-0N.ts` file.
 */
import type { ImprovementEntry } from '../types';

export const IMP_313: ImprovementEntry = {
  id: 'IMP-313',
  title: 'One normalizeRecordStamps Helper Replaces Five Copied Stamp Blocks',
  category: 'workflow-polish',
  release: 'alpha-3',
  source: 'session',
  decidedOn: '2026-11-30',
  status: 'active',
  userIntent:
    'The spaghetti audit found the same six-line `_rev` / `createdAt` / `updatedAt` coercion copied five times across journal, judge notebook and mileage normalisers, so a change to the stamp rule had five places to miss.',
  summary:
    '`normalizeRecordStamps(obj, fallbackIso)` in `src/domain/models.ts` now owns the rule — a finite non-negative `_rev` is floored, a missing or empty `createdAt`/`updatedAt` falls back to the caller\'s `ts` — and the five normalisers spread it: `normalizeJournalEntry`, `normalizeJudgeClubContact`, `normalizeJudgeAssignment` and the two other judge normalisers, plus `normalizeMileageLog`. The emitted record shape is identical, so this is a pure dedupe with no data migration: 25 lines removed, one rule left. `woolFiber.ts` keeps its own `_rev > 0` variant, which is a different rule and was deliberately left alone.',
  files: [
    'src/domain/models.ts',
    'src/domain/journal.ts',
    'src/domain/judgeNotebook.ts',
    'src/domain/mileageTaxLog.ts',
    'src/domain/improvements/entries/imp-313.ts',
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
  restorePlaybook: [
    'A new record normaliser spreads `normalizeRecordStamps(obj, ts)`; it does not re-type the three stamp checks.',
    'A record type that needs a different revision rule (for example `_rev > 0`) keeps its own inline block and says why in a comment.',
    'This slice must stay behaviour-neutral: the migration and normaliser suites are the check, not a manual read of the diff.',
  ],
};
