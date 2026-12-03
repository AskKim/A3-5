/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: A chore whose due date was impossible (month 13, February 30) used to be
 * exported into the calendar anyway, as a date no calendar can read — so the chore silently vanished
 * from the phone's calendar instead of being reported.
 * PART 2 — FOR AI / DEVELOPERS: IMP-591, a calendar due date must be a real day, not just a shape.
 */
import type { ImprovementEntry } from '../types';

export const IMP_591: ImprovementEntry = {
  id: 'IMP-591',
  claimToken: '36fe3107-59ee-4d5e-928b-5e6c10671a16',
  title: 'A Calendar Due Date Must Be A Real Day, Not Just YYYY-MM-DD',
  category: 'diagnostics-sync',
  release: 'post-alpha.3',
  source: 'session',
  decidedOn: '2026-12-03',
  status: 'active',
  files: [
    'src/domain/calendarExport.ts',
    'src/domain/__tests__/calendarImpossibleDueDate.test.ts',
    'src/domain/improvements/claims/IMP-591.json',
    'src/domain/improvements/entries/imp-591.ts',
    'src/domain/improvements/prose/imp-591.ts',
    'IMPROVEMENTS.md',
    'EXTRACTION_INVENTORY.md',
  ],
  invariants: [
    {
      filePath: 'src/domain/calendarExport.ts',
      requiredSubstrings: ['function isRealIsoCalendarDate', 'utc.getUTCDate() === day'],
    },
    {
      filePath: 'src/domain/__tests__/calendarImpossibleDueDate.test.ts',
      requiredSubstrings: [
        'refuses a month 13 date instead of emitting DTSTART:20261301',
        'still exports a real leap day and its neighbours',
      ],
    },
  ],
};
