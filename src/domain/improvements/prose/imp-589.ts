/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The written explanation for IMP-589, kept out of the boot payload.
 * PART 2 — FOR AI / DEVELOPERS: Lazily resolved prose for one entry.
 */
import type { ImprovementProse } from '../types';

export const PROSE_IMP_589: ImprovementProse = {
  summary:
    "Two import paths, both measured on the tree before the fix. `parseCsvNumber` in `src/features/csv-importer/csvParser.ts` matched `^[+-]?\\d{1,3}(\\.\\d{3})+(,\\d+)?$` and treated a single dot triplet as a thousands group, so `parseCsvNumber('1.234')` answered 1234 and `('12.345')` answered 12345: a US-formatted 1.234 lb weight imported a thousand times too heavy with no row issue, while the comma triplet `1,234` was already read as 1234 under the function's documented US default. The dot branch now requires what makes grouping unambiguous — a decimal comma (`1.234,56`) or at least two groups (`1.234.567`) — so a lone `1.234` falls through to `Number()` and stays 1.234. Separately, both `parseCsvTable` and the engine's `parseDelimitedTable` tracked `inQuotes` to the end of the loop and never looked at it again, so a file whose last field opened a quote it never closed (`name,id\\n\"abc,1\\n`) imported as the plausible row `{name: 'abc,1', id: ''}` with the delimiter swallowed into the cell. Both parsers now throw `… ends inside a quoted field opened on row N: add the closing quote or remove it.` at end of input, which is the same channel the row and byte ceilings already use and which the archive importer's try/catch already turns into a per-file warning. While confirming reachability I found the engine weight parser stopping its number at the comma, so `parseFlexibleWeightToGrams('1,234', 'lbs')` returned 454 g for a 1,234 lb animal and `('12,5', 'kg')` returned 12000 for 12.5 kg; it now reads the same grouping rule the CSV number parser uses. Regression: `src/features/csv-importer/__tests__/csvNumericAndTruncation.test.ts` (12 tests; 6 failed before the fix, with `expected 1234 to be 1.234`, three `expected [Function] to throw an error`, `expected 454 to be 559733` and `expected 12000 to be 12500`), plus the updated `src/domain/__tests__/resilienceAndUniversalImport.test.ts` case that used to assert the truncated file parsed gracefully.",
  userIntent:
    'A thousand-fold weight error and a silently truncated row are both invisible in the imported table: the herd looks complete and the numbers look plausible, and only a person who already knows the animal notices.',
  restorePlaybook: [
    'Reproduce: `parseCsvNumber(\'1.234\')` answered 1234 before the change and 1.234 after it; `parseCsvTable(\'name,id\\n\"abc,1\\n\')` returned a row before and throws `/ends inside a quoted field opened on row 2/` after.',
    'Keep the grouping rule symmetric: a comma triplet means thousands only when it groups three digits (`1,234`), and a dot triplet means thousands only where it cannot mean anything else — a decimal comma follows, or a second group exists.',
    'The near-miss set is the guard against widening the failure: `1,234`, `1.234,56`, `1.234.567`, `\'\"Doe, \"\"Bunny\"\"\\nJr\",A1\'`, `\'name,id\\nDoe\'` (a file that ends mid-row with no open quote) and the compound `8 lbs 4 oz` all still import exactly as before.',
    'A European export writing `12.345` for 12345 now reads as 12.345, because the importer has no locale setting. That is the recorded owner decision, not an accident: choosing a locale-aware default needs an explicit product decision.',
  ],
};

// Folded in on 2026-12-03: the same spreadsheet path read in the other direction. The herd CSV the
// app writes is only half-readable by its own importer — `Registration_No` missed its alias by one letter,
// `Weight_Grams` was ignored for the rounded `Weight` text, and the sale/cull/death/ownership columns
// were written and then dropped — so the fold above now reads its own export, its money and yes/no cells
// go through two shared engine helpers, `parseWeightInputToGrams` refuses a non-finite weight, and
// `src/domain/__tests__/csvSelfExportRoundTrip.test.ts` asserts the round trip. The red
// `postGitMergeHook` fixture on main (a `node` render step and two staged paths arrived after it was
// written) is repaired in the same slice.
