/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: An exported calendar entry with a long description is now a legal .ics file
 * that every calendar app reads back whole — on the feed the app actually downloads, not only on the
 * generic builder — and its timestamp is a real UTC instant.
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
    'src/engine/codecs/textFormats.ts',
    'src/domain/calendarExport.ts',
    'src/domain/__tests__/calendarExport.test.ts',
    'src/app/README.md',
    'docs/knowledge/05-engine-features-app.md',
    'src/app/pedigreeAppWiring.ts',
    'src/app/moduleSharedCode.ts',
    'src/app/adminModuleReference.ts',
    'src/domain/improvements/claims/IMP-564.json',
    'src/domain/improvements/prose/imp-564.ts',
    'IMPROVEMENTS.md',
  ],
  invariants: [
    {
      filePath: 'src/engine/codecs/textFormats.ts',
      requiredSubstrings: [
        'export const ICS_MAX_CONTENT_LINE_OCTETS = 75;',
        'export function foldIcsContentLines(lines: readonly string[]): string[]',
      ],
    },
    {
      filePath: 'src/features/ics-calendar/icsBuilder.ts',
      requiredSubstrings: ['foldIcsContentLines(lines).join'],
    },
    {
      filePath: 'src/domain/calendarExport.ts',
      requiredSubstrings: ['foldIcsContentLines(lines).join'],
    },
    {
      filePath: 'src/domain/__tests__/calendarExport.test.ts',
      requiredSubstrings: ['folds the shipped task feed to the 75-octet cap'],
    },
    {
      filePath: 'src/app/README.md',
      requiredSubstrings: ["gives it each task's event payload from `@domain/calendarExport`"],
    },
    {
      filePath: 'docs/knowledge/05-engine-features-app.md',
      requiredSubstrings: ['the Google Calendar transport re-exported for the app'],
    },
    {
      filePath: 'src/app/pedigreeAppWiring.ts',
      requiredSubstrings: ['no screen calls it yet', 'buildIcsCalendarForTasks'],
    },
    {
      filePath: 'src/app/moduleSharedCode.ts',
      requiredSubstrings: ['task-to-feed adapter'],
    },
    {
      filePath: 'src/app/adminModuleReference.ts',
      requiredSubstrings: ['the .ics builder code stays with the boot wiring that imports it'],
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
