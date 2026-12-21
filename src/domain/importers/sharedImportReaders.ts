/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: One small reader for weight and name values shared by the spreadsheet, own
 * herd CSV, JSON and HerdBoss import doors. A value that is not a plain weight becomes 0 and is
 * counted; a row with no name still uses the ear tag and is counted.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * M1 of `workorder-messy-import-1` (MESSY-IMPORT-2, 3, 4). The four import doors read the same
 * values and print the same plain warnings. Pure TypeScript, no DOM or Node dependencies.
 */
import { parseFlexibleWeightToGrams } from '@engine/codecs/archiveAndCsvUtils';

export interface ImportReadCounts {
  badWeights: number;
  namelessAnimals: number;
}

export function createImportReadCounts(): ImportReadCounts {
  return { badWeights: 0, namelessAnimals: 0 };
}

/** Date-shaped text (`2000-01-01`, `03/04/2023`) is never a weight. */
const DATE_SHAPED_WEIGHT = /^\d{1,4}\s*[-/.]\s*\d{1,2}\s*[-/.]\s*\d{1,4}(?:[T\s].*)?$/;

/** Letters and symbols a readable weight may contain, after the number is removed. */
const WEIGHT_UNIT_WORDS = /(?:kilograms?|kgs?|pounds?|lbs?|ounces?|oz|grammes?|grams?|gms?|g)/g;

function isReadableWeightText(text: string): boolean {
  if (!/\d/.test(text)) return false;
  if (DATE_SHAPED_WEIGHT.test(text)) return false;
  // A plain number or a number with a weight unit. Any other word makes the cell text, not a weight.
  const leftover = text
    .replace(/[0-9.,#\s]+/g, '')
    .replace(WEIGHT_UNIT_WORDS, '');
  return leftover.length === 0;
}

/**
 * Reads one weight cell. A blank cell is 0 and silent. A non-number cell is 0 and counted, so the
 * caller can print the shared warning once for the file.
 */
export function readImportWeight(
  rawValue: unknown,
  rawUnit: string | undefined,
  counts: ImportReadCounts
): number {
  const text = rawValue === undefined || rawValue === null ? '' : String(rawValue).trim();
  if (!text) return 0;
  if (!isReadableWeightText(text.toLowerCase())) {
    counts.badWeights += 1;
    return 0;
  }
  return parseFlexibleWeightToGrams(text, rawUnit);
}

/**
 * Keeps the ear tag as the animal name when the file had no name, and counts that fallback so the
 * preview can warn once. `countBlankName` is false when the table has no name column at all: the
 * existing no-name-column warning already covers every row in that table.
 */
export function readImportAnimalName(
  rawName: string,
  rawTag: string,
  counts: ImportReadCounts,
  countBlankName = true
): string {
  const name = rawName.trim();
  const tag = rawTag.trim();
  if (countBlankName && !name && tag) counts.namelessAnimals += 1;
  return name || tag;
}

export function importWeightWarning(count: number): string {
  return `${count} weight value(s) were not numbers and were set to 0.`;
}

export function importMissingNameWarning(count: number): string {
  return `The file had no name for ${count} animal(s), so the ear tag was used.`;
}

/** Adds the shared weight and name warnings once each when their counts are above zero. */
export function appendImportReadWarnings(warnings: string[], counts: ImportReadCounts): void {
  if (counts.badWeights > 0) warnings.push(importWeightWarning(counts.badWeights));
  if (counts.namelessAnimals > 0) warnings.push(importMissingNameWarning(counts.namelessAnimals));
}
