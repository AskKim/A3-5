/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: A fix entry, in its own file: the report-body split, kept at the id the
 * merge gave it after two concurrent chats claimed 298 and 308.
 * PART 2 — FOR AI / DEVELOPERS: IMP-311. Registered through `./index.ts`; do not move it into a
 * `registry-part-0N.ts` file.
 */
import type { ImprovementEntry } from '../types';

export const IMP_311: ImprovementEntry = {
  id: 'IMP-311',
  title: 'Report Body Switch Split into 28 Named Report Builders',
  category: 'workflow-polish',
  release: 'alpha-3',
  source: 'session',
  decidedOn: '2026-11-30',
  status: 'active',
  files: [
    'src/domain/reportGenerators.ts',
    'scripts/chunk-budget.json',
    'src/domain/improvements/entries/imp-311.ts',
  'src/domain/improvements/entries/index.ts',
    'IMPROVEMENTS.md',
  ],
  invariants: [
    {
      filePath: 'src/domain/reportGenerators.ts',
      requiredSubstrings: [
        'interface ReportBodyHelpers {',
        'return birthCalendarMarksReport(ctx, helpers);',
        "case 'crm-reservations-deposits-report':",
      ],
      forbiddenSubstrings: ["case 'birth-calendar-marks': {"],
      rationale:
        'A case body pasted back into the switch is the state this entry replaces; the builder call is what keeps one report template readable on its own.',
    },
  ],
};
