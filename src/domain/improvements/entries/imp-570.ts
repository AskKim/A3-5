/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: A weight written "12,5" in a European export imports as 12.5, not 125.
 * PART 2 — FOR AI / DEVELOPERS: IMP-570, row 2 of `handoff-csv-import-shapes`.
 */
import type { ImprovementEntry } from '../types';

export const IMP_570: ImprovementEntry = {
  id: 'IMP-570',
  claimToken: 'a5700995-7cc2-4fd9-b65b-5d24501474a9',
  title: 'Imported Numbers Read A Decimal Comma Instead Of Rescaling It',
  category: 'workflow-polish',
  release: 'post-alpha.3',
  source: 'session',
  decidedOn: '2026-12-02',
  status: 'active',
  files: [
    'src/features/csv-importer/csvParser.ts',
    'src/features/csv-importer/csvImporter.ts',
    'src/features/csv-importer/__tests__/csvImportQuotingAndNumbers.test.ts',
    'src/domain/improvements/claims/IMP-570.json',
    'src/domain/improvements/prose/imp-570.ts',
    'IMPROVEMENTS.md',
  ],
  invariants: [
    {
      filePath: 'src/features/csv-importer/csvParser.ts',
      requiredSubstrings: [
        'export function parseCsvNumber(raw: string): number {',
        '(,\\d{3})+(\\.\\d+)?$/.test(s)',
      ],
    },
    {
      filePath: 'src/features/csv-importer/csvImporter.ts',
      requiredSubstrings: ['const n = parseCsvNumber(trimmed);'],
    },
    {
      filePath: 'src/features/csv-importer/__tests__/csvImportQuotingAndNumbers.test.ts',
      requiredSubstrings: [
        'treats a comma as a decimal mark unless it groups three digits',
        'rejects an unreadable number instead of importing a guess',
      ],
    },
  ],
};
