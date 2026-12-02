/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: A note with an inch mark in it no longer swallows the rest of the
 * spreadsheet, so an animal listed after it still imports.
 * PART 2 — FOR AI / DEVELOPERS: IMP-569, row 1 of `handoff-csv-import-shapes`.
 */
import type { ImprovementEntry } from '../types';

export const IMP_569: ImprovementEntry = {
  id: 'IMP-569',
  claimToken: '50faa2c8-9d05-4f40-8c4f-a65a5bc0d16a',
  title: 'An Inch Mark In A Cell Stops Swallowing The Next Row',
  category: 'workflow-polish',
  release: 'post-alpha.3',
  source: 'session',
  decidedOn: '2026-12-02',
  status: 'active',
  files: [
    'src/features/csv-importer/csvParser.ts',
    'src/features/csv-importer/__tests__/csvImportQuotingAndNumbers.test.ts',
    'src/domain/improvements/claims/IMP-569.json',
    'src/domain/improvements/prose/imp-569.ts',
    'IMPROVEMENTS.md',
  ],
  invariants: [
    {
      filePath: 'src/features/csv-importer/csvParser.ts',
      requiredSubstrings: ["else if (ch === '\"' && currentCell === '') {"],
    },
    {
      filePath: 'src/features/csv-importer/__tests__/csvImportQuotingAndNumbers.test.ts',
      requiredSubstrings: [
        'keeps every row when a value carries an inch mark',
        'still reads a quoted delimiter and a doubled quote',
      ],
    },
  ],
};
