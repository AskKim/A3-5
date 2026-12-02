/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: An exported calendar entry with a long description is now a legal .ics file
 * that every calendar app reads back whole, and its timestamp is a real UTC instant.
 * PART 2 — FOR AI / DEVELOPERS: IMP-564, row 3 of `handoff-provably-wrong-outputs`.
 */
import type { ImprovementEntry } from '../types';

export const IMP_564: ImprovementEntry = {
  id: 'IMP-564',
  claimToken: 'b7e95665-1c7d-4195-9bba-23839b39344a',
  title: 'Calendar Exports Fold Content Lines And Normalise An Offset Stamp',
  category: 'stability-pwa',
  release: 'post-alpha.3',
  source: 'session',
  decidedOn: '2026-12-02',
  status: 'active',
  files: [
    'src/features/ics-calendar/icsBuilder.ts',
    'src/features/ics-calendar/__tests__/icsLineFolding.test.ts',
    'src/domain/improvements/claims/IMP-564.json',
    'src/domain/improvements/prose/imp-564.ts',
    'IMPROVEMENTS.md',
  ],
  invariants: [
    {
      filePath: 'src/features/ics-calendar/icsBuilder.ts',
      requiredSubstrings: [
        'const ICS_MAX_LINE_OCTETS = 75;',
        'function foldContentLines(lines: readonly string[]): string[]',
        'foldContentLines(lines).join',
      ],
    },
    {
      filePath: 'src/features/ics-calendar/__tests__/icsLineFolding.test.ts',
      requiredSubstrings: [
        "expect(stamp).toBe('DTSTAMP:20261201T080000Z');",
        'folds multi-byte text without splitting a code point',
      ],
    },
  ],
};
