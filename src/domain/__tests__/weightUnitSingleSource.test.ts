/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Proves that a 10 lb animal is the same weight on every screen, in the CSV file
 * and in the printed PDF, and that no module has started carrying its own pound-to-gram number again.
 *
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Behaviour of `src/engine/primitives/weightUnits.ts` and of every surface that converts a weight:
 * `parseWeightInputToGrams` (`src/domain/models/helpers.ts`), `formatWeight`, `formatPedigreeWeight`,
 * the CSV reader (`parseFlexibleWeightToGrams`, `src/engine/codecs/archiveAndCsvUtils.ts`), the
 * growth axis helpers (`src/domain/growthAnalytics.ts`) and the report rate formatter
 * (`src/domain/reportGenerators/reportHelpers.ts`). Then a source scan: `453.59237` and
 * `28.3495231` may appear only in the owner module.
 *
 * The rule under test: a stored weight is whole grams (`Math.round`), every pound figure is computed
 * from those grams, and pounds display to one decimal place.
 */

import { readFileSync, readdirSync } from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import {
  GRAMS_PER_OUNCE,
  GRAMS_PER_POUND,
  gramsFromOunces,
  gramsFromPounds,
  gramsFromPoundsOunces,
  poundsFromGrams,
} from '../../engine/primitives/weightUnits';
import { formatPedigreeWeight, formatWeight } from '../models';
import { parseWeightInputToGrams } from '../models/weightInput';
import { formatCompactWeightAxisTick, gramsToAxisNumeric } from '../growthAnalytics';
import { formatWeightRatePerDay } from '../reportGenerators/reportHelpers';
import { parseFlexibleWeightToGrams } from '../../engine/codecs/archiveAndCsvUtils';

describe('one pound, one rounding rule', () => {
  it('stores whole grams from a pound figure', () => {
    expect(GRAMS_PER_POUND).toBe(453.59237);
    expect(GRAMS_PER_OUNCE).toBe(28.349523125);
    expect(gramsFromPounds(10)).toBe(4536);
    expect(gramsFromPoundsOunces(10, 4)).toBe(4649);
    expect(gramsFromOunces(16)).toBe(454);
    expect(poundsFromGrams(4536)).toBeCloseTo(10.0, 3);
  });

  it('reads 10 lb typed into the weight field as 4,536 g', () => {
    expect(parseWeightInputToGrams('10', 'lbs')).toBe(4536);
    expect(parseWeightInputToGrams('10#0', 'lbs_oz')).toBe(4536);
    expect(parseWeightInputToGrams('10.00', 'kg')).toBe(10000);
  });

  it('reads 10 lb out of a CSV cell as 4,536 g', () => {
    expect(parseFlexibleWeightToGrams('10 lbs')).toBe(4536);
    expect(parseFlexibleWeightToGrams('10 lb 4 oz')).toBe(4649);
    expect(parseFlexibleWeightToGrams('16 oz')).toBe(454);
  });

  it('prints 10 lb the same on the herd row, the pedigree and the PDF weight line', () => {
    expect(formatWeight(4536, 'lbs')).toBe('10.0 lbs');
    expect(formatWeight(4536, 'lbs_oz')).toBe('10 lb 0 oz');
    expect(formatWeight(4536, 'lbs_oz_hash')).toBe('10#0');
    expect(formatPedigreeWeight(4536, 'lbs')).toBe('10.0 lbs');
    expect(formatPedigreeWeight(4536, 'lbs', true)).toBe('10.00');
    expect(formatCompactWeightAxisTick(4536, 'lbs')).toBe('10.0lb');
    expect(gramsToAxisNumeric(4536, 'lbs')).toBe(10);
  });

  it('keeps a pound-per-day rate at three decimals, on the shared constant', () => {
    expect(formatWeightRatePerDay(453.59237, 'lbs')).toBe('1.000 lb/day (453.6 g/day)');
  });
});

/** Walk `src/` and return every file outside the owner that still carries a conversion constant. */
const strayConstants = (): string[] => {
  const root = path.join(process.cwd(), 'src');
  const owner = 'src/engine/primitives/weightUnits.ts';
  const offenders: string[] = [];
  for (const entry of readdirSync(root, { recursive: true, withFileTypes: true })) {
    if (!entry.isFile() || !/\.tsx?$/.test(entry.name)) continue;
    const full = path.join(entry.parentPath, entry.name);
    const relative = path.relative(process.cwd(), full).split(path.sep).join('/');
    if (relative.includes('/__tests__/') || relative === owner) continue;
    if (/453\.59237|28\.3495231/.test(readFileSync(full, 'utf8'))) offenders.push(relative);
  }
  return offenders;
};

describe('one constant, not six', () => {
  it('keeps the pound and ounce constants in the engine module only', () => {
    expect(strayConstants()).toEqual([]);
  });
});
