/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: One small reader for weight, name and birth-date values shared by the
 * spreadsheet, own herd CSV, JSON and HerdBoss import doors, with the plain sentences every door
 * prints. A value that is not a plain weight becomes 0 and is counted; a row with no name still
 * uses the ear tag and is counted; blank and month-first dates are counted the same way; a dropped
 * duplicate row is named once.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * M1, M2 and M3 of `workorder-messy-import-1` (MESSY-IMPORT-1, 2, 3, 4, 5, 6). The four import
 * doors read the same values and print the same plain warnings. Pure TypeScript, no DOM or Node
 * dependencies.
 */
import {
  isAmbiguousDayMonthDate,
  normalizeFlexibleDateIso,
  parseFlexibleWeightToGrams,
} from '@engine/codecs/archiveAndCsvUtils';

export interface ImportReadCounts {
  badWeights: number;
  namelessAnimals: number;
  blankedDates: number;
  guessedDates: number;
}

export function createImportReadCounts(): ImportReadCounts {
  return { badWeights: 0, namelessAnimals: 0, blankedDates: 0, guessedDates: 0 };
}

/** Date-shaped text (`2000-01-01`, `03/04/2023`) is never a weight. */
const DATE_SHAPED_WEIGHT = /^\d{1,4}\s*[-/.]\s*\d{1,2}\s*[-/.]\s*\d{1,4}(?:[T\s].*)?$/;

/** Letters and symbols a readable weight may contain, after the number is removed. */
const WEIGHT_UNIT_WORDS = /(?:kilograms?|kgs?|pounds?|lbs?|ounces?|oz|grammes?|grams?|gms?|g)/g;

const isReadableWeightText = (text: string): boolean =>
  /\d/.test(text) &&
  !DATE_SHAPED_WEIGHT.test(text) &&
  // A plain number or a number with a weight unit. Any other word makes the cell text, not a weight.
  !text.replace(/[0-9.,#\s]+/g, '').replace(WEIGHT_UNIT_WORDS, '');

/**
 * Reads one weight cell. A blank cell is 0 and silent. A non-number cell is 0 and counted, so the
 * caller can print the shared warning once for the file.
 */
export function readImportWeight(
  rawValue: unknown,
  rawUnit: string | undefined,
  counts: ImportReadCounts
): number {
  const text = rawValue == null ? '' : String(rawValue).trim();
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

/** Counts a non-empty birth date that is blank or month-first and returns the normal date. */
export function readImportBirthDate(
  raw: string | undefined,
  counts: ImportReadCounts
): string {
  const text = (raw || '').trim();
  const iso = normalizeFlexibleDateIso(text);
  if (text && !iso) counts.blankedDates += 1;
  else if (isAmbiguousDayMonthDate(text)) counts.guessedDates += 1;
  return iso;
}

export function importDateWarning(file: string, blanked: number, guessed: number): string {
  const w = (n: number) => (n === 1 ? 'was' : 'were');
  const d = (n: number) => `${n} birth date${n === 1 ? '' : 's'}`;
  const blank = `${d(blanked)} could not be read and ${w(blanked)} left blank`;
  const order = `${blanked > 0 ? `${guessed} more` : d(guessed)} could be day or month first and ${w(guessed)} read month first`;
  return `In "${file}", ${blanked > 0 && guessed > 0 ? `${blank}, and ${order}` : blanked > 0 ? blank : order}. Check the birth dates in Edit.`;
}

export function importDuplicateRowWarning(tag: string): string {
  return `1 duplicate row was dropped for ear tag ${tag}.`;
}

/** Adds the shared weight and name warnings once each when their counts are above zero. */
export function appendImportReadWarnings(warnings: string[], counts: ImportReadCounts): void {
  if (counts.badWeights > 0) {
    warnings.push(`${counts.badWeights} weight value(s) were not numbers and were set to 0.`);
  }
  if (counts.namelessAnimals > 0) {
    warnings.push(
      `The file had no name for ${counts.namelessAnimals} animal(s), so the ear tag was used.`
    );
  }
}
