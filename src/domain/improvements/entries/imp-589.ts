/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: A spreadsheet truncated mid-quote used to import as a tidy-looking row with
 * the rest of the file swallowed into one cell, and a 1.234 lb weight imported as 1,234 lb. Both now
 * behave the way a person reading the file would expect.
 * PART 2 — FOR AI / DEVELOPERS: IMP-589, lone dot triplet is a decimal and an unclosed quote fails.
 */
import type { ImprovementEntry } from '../types';

export const IMP_589: ImprovementEntry = {
  id: 'IMP-589',
  claimToken: 'b41c7d92-5e08-4f36-9c2a-7d1f0b6a3e84',
  title: 'CSV Import Reads A Lone Dot Triplet As A Decimal And Refuses A Truncated Quote',
  category: 'diagnostics-sync',
  release: 'post-alpha.3',
  source: 'session',
  decidedOn: '2026-12-03',
  status: 'active',
  files: [
    'src/features/csv-importer/csvParser.ts',
    'src/engine/codecs/archiveAndCsvUtils.ts',
    'src/features/csv-importer/__tests__/csvNumericAndTruncation.test.ts',
    'src/domain/__tests__/resilienceAndUniversalImport.test.ts',
    'src/domain/importers/csvColumnMapper.ts',
    'src/domain/importers/importerTypes.ts',
    'src/domain/importers/universalPedigreeImporter.ts',
    'src/domain/models.ts',
    'src/domain/__tests__/csvSelfExportRoundTrip.test.ts',
    'src/domain/__tests__/postGitMergeHook.test.ts',
    'src/domain/improvements/claims/IMP-589.json',
    'src/domain/improvements/entries/imp-589.ts',
    'src/domain/improvements/prose/imp-589.ts',
    'IMPROVEMENTS.md',
    'EXTRACTION_INVENTORY.md',
  ],
  invariants: [
    {
      filePath: 'src/features/csv-importer/csvParser.ts',
      requiredSubstrings: [
        'if (/^[+-]?\\d{1,3}(\\.\\d{3})+,\\d+$/.test(s))',
        'ends inside a quoted field opened on row',
      ],
    },
    {
      filePath: 'src/engine/codecs/archiveAndCsvUtils.ts',
      requiredSubstrings: [
        'Spreadsheet table ends inside a quoted field opened on row',
        '-?\\d{1,3}(?:,\\d{3})+',
      ],
    },
    {
      filePath: 'src/domain/__tests__/resilienceAndUniversalImport.test.ts',
      requiredSubstrings: ['refuses a quote left open at EOF'],
    },
    {
      filePath: 'src/features/csv-importer/__tests__/csvNumericAndTruncation.test.ts',
      requiredSubstrings: [
        'reads 1.234 as one point two three four',
        'throws instead of importing a truncated field',
      ],
    },
    {
      filePath: 'src/domain/importers/csvColumnMapper.ts',
      requiredSubstrings: ["'registrationno'", "key: 'weightGrams'", "key: 'salePriceCents'"],
    },
    {
      filePath: 'src/domain/importers/universalPedigreeImporter.ts',
      requiredSubstrings: [
        "pickField(row, 'weightGrams')",
        "parseCurrencyToCents(pickField(row, 'salePriceCents'))",
        'if (!existing.salePriceCents && meta.salePriceCents)',
      ],
    },
    {
      filePath: 'src/engine/codecs/archiveAndCsvUtils.ts',
      requiredSubstrings: [
        'export function parseCurrencyToCents',
        'export function parseBooleanCell',
        'An exponent is not money',
      ],
    },
    {
      filePath: 'src/domain/models.ts',
      requiredSubstrings: ['if (!Number.isFinite(numeric) || numeric <= 0) return 0;'],
    },
    {
      filePath: 'src/domain/__tests__/csvSelfExportRoundTrip.test.ts',
      requiredSubstrings: [
        'keeps every recorded disposition field and the exact gram weight',
        'parseCurrencyToCents',
        'parseBooleanCell',
      ],
    },
    {
      filePath: 'src/domain/__tests__/postGitMergeHook.test.ts',
      requiredSubstrings: ['stubBins', "'KNOWLEDGE_BASE.md'"],
    },
  ],
};
