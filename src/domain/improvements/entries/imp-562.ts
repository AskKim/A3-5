/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: A rabbit that turns six months old on the day of the show now competes as a
 * six-month-old, not as a five-month-old, and the "today" the form uses is the breeder's own date.
 * PART 2 — FOR AI / DEVELOPERS: IMP-562, row 1 of `handoff-provably-wrong-outputs`.
 */
import type { ImprovementEntry } from '../types';

export const IMP_562: ImprovementEntry = {
  id: 'IMP-562',
  claimToken: 'af342b07-2274-4b50-aa95-9643e2889cae',
  title: 'Show Class Brackets Use Calendar Months And The Local Day',
  category: 'stability-pwa',
  release: 'post-alpha.3',
  source: 'session',
  decidedOn: '2026-12-02',
  status: 'active',
  files: [
    'src/domain/woolFiber.ts',
    'src/domain/showDocuments.ts',
    'src/domain/__tests__/showClassAgeBrackets.test.ts',
    'src/domain/improvements/claims/IMP-562.json',
    'src/domain/improvements/prose/imp-562.ts',
    'IMPROVEMENTS.md',
  ],
  invariants: [
    {
      filePath: 'src/domain/showDocuments.ts',
      requiredSubstrings: ['calendarMonthsBetweenIso(animal.birthDateIso, refDate)'],
    },
    {
      filePath: 'src/domain/woolFiber.ts',
      requiredSubstrings: ['export function calendarMonthsBetweenIso(', 'if (d2 < Math.min(d1, daysInTargetMonth)) months -= 1;'],
    },
    {
      filePath: 'src/domain/__tests__/showClassAgeBrackets.test.ts',
      requiredSubstrings: [
        "expect(bracketOn('2025-02-10', '2025-08-10')).toBe('Intermediate')",
        "expect(bracketOn('2025-12-05', '2026-03-04')).toBe('Pre-Junior')",
      ],
    },
  ],
};
