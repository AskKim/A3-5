/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Formats growth rates and weight axis ticks for charts.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Rate-of-gain text and compact axis-tick number formatting.
 */

import {
  formatWeight,
  WeightUnit,
  ouncesFromGrams,
  poundsFromGrams,
} from './shared';

/**
 * Formats Rate of Gain (`grams/day`) cleanly in the active `WeightUnit`.
 */
export function formatRateOfGain(
  gramsPerDay: number | null | undefined,
  unit: WeightUnit
): string {
  if (gramsPerDay === null || gramsPerDay === undefined || !Number.isFinite(gramsPerDay)) {
    return '—';
  }
  const sign = gramsPerDay < 0 ? '-' : gramsPerDay > 0 ? '+' : '';
  const abs = Math.abs(gramsPerDay);
  if (unit === 'grams') return `${sign}${abs.toFixed(1)} g/d`;
  if (unit === 'kg') return `${sign}${(abs / 1000).toFixed(3)} kg/d`;
  if (unit === 'lbs') return `${sign}${(poundsFromGrams(abs)).toFixed(3)} lb/d`;
  const ozPerDay = ouncesFromGrams(abs);
  return `${sign}${ozPerDay.toFixed(2)} oz/d (${sign}${abs.toFixed(1)} g/d)`;
}

/**
 * Converts integer grams to a clean numeric axis value in the active `WeightUnit`.
 */
export function gramsToAxisNumeric(grams: number, unit: WeightUnit): number {
  if (unit === 'grams') return Math.round(grams);
  if (unit === 'kg') return Math.round((grams / 1000) * 100) / 100;
  return Math.round(poundsFromGrams(grams) * 100) / 100;
}

/**
 * Formats a chart axis weight tick compactly in the active `WeightUnit`.
 */
export function formatCompactWeightAxisTick(grams: number, unit: WeightUnit): string {
  if (grams <= 0) return '0';
  return unit === 'grams'
    ? `${Math.round(grams)}g`
    : unit === 'kg'
      ? `${(grams / 1000).toFixed(1)}kg`
      : unit === 'lbs'
        ? `${poundsFromGrams(grams).toFixed(1)}lb`
        : formatWeight(grams, 'lbs_oz_hash');
}

