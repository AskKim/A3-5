/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Weight entry helpers: what a weight box shows, what it accepts, and the
 * plain message when ounces are 16 or more.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Pure weight input helpers kept out of the boot-loaded `helpers.ts` chunk: only screens that show
 * a weight input import this module. Parsing rules (WEIGHT-UNITS-ENTRY-1):
 * - A named unit is read as written and always wins: `450 g`, `1.2 kg`, `7 oz`, `7 lb`, `7 lbs`.
 * - `10#8` is 10 lb 8 oz in any pound unit.
 * - Compound `4 lb 8 oz` (and `4 lbs 8 oz`, `4 pounds 8 ounces`) is 4 lb 8 oz in any unit.
 * - In `lbs_oz` and `lbs_oz_hash`, a dot is pounds.ounces (`10.5` is 10 lb 5 oz).
 * - In `lbs`, a dot stays decimal pounds.
 * - A bare number is read in the active unit (grams, kg, or decimal pounds).
 * - Ounces 16 or more, unreadable input and zero all become unweighed (0), never NaN or Infinity.
 */

import {
  gramsFromKilograms,
  gramsFromOunces,
  gramsFromPounds,
  gramsFromPoundsOunces,
  poundsFromGrams,
} from '../../engine/primitives/weightUnits';
import type { WeightUnit } from './primitives';
import { formatWeightArbaLbsOzDot } from './helpers';

const num = Number;
const finite = num.isFinite;
const round = Math.round;
const POUNDS_OUNCES = 'pounds and ounces';
const META: Record<WeightUnit, [string, string, string]> = {
  grams: ['grams', 'g', 'e.g. 450 or 450 g'],
  kg: ['kg', 'kg', 'e.g. 1.2 or 1.2 kg'],
  lbs_oz_hash: [POUNDS_OUNCES, POUNDS_OUNCES, 'e.g. 10#5 or 10.5 (10 lb 5 oz)'],
  lbs_oz: [POUNDS_OUNCES, POUNDS_OUNCES, 'e.g. 10.5 or 10#5 (10 lb 5 oz)'],
  lbs: ['decimal pounds', 'pounds', 'e.g. 10.5 or 7#6'],
};

/** Formats integer grams for numeric text input in the active weight unit. */
export function formatWeightInputValue(weightGrams: number, unit: WeightUnit): string {
  if (!weightGrams || weightGrams <= 0) return '';
  if (unit === 'grams') return String(round(weightGrams));
  if (unit === 'kg') return (weightGrams / 1000).toFixed(2);
  if (unit === 'lbs_oz' || unit === 'lbs_oz_hash') {
    const dot = formatWeightArbaLbsOzDot(weightGrams);
    return unit === 'lbs_oz' ? dot : dot.replace(/\.0?(\d+)$/, '#$1');
  }
  return poundsFromGrams(weightGrams).toFixed(2);
}

/**
 * Converts a typed weight from one unit to another for display, keeping the stored grams the same.
 * Empty or unreadable text is returned as typed so the keeper never loses what they entered.
 */
export function convertWeightInputUnit(
  input: string,
  fromUnit: WeightUnit,
  toUnit: WeightUnit
): string {
  if (fromUnit === toUnit) return input;
  const grams = parseWeightInputToGrams(input, fromUnit);
  if (!grams || grams <= 0) return input;
  return formatWeightInputValue(grams, toUnit);
}

/** Returns input labels and example placeholders for a given weight unit. */
export function getWeightInputMeta(unit: WeightUnit): {
  unitLabel: string;
  shortUnit: string;
  placeholder: string;
} {
  const [unitLabel, shortUnit, placeholder] = META[unit];
  return { unitLabel, shortUnit, placeholder };
}

/** Returns the plain inline message for ounces 16 or more, or `null` when readable. */
export function getWeightInputError(input: string, unit: WeightUnit): string | null {
  const compound = /^(\d+)\s*(?:lbs?|pounds?)\s*(\d+)\s*(?:oz|ounces?)$/i.exec(input.trim());
  if (compound) {
    const lbs = num(compound[1]);
    const oz = num(compound[2]);
    if (oz < 16) return null;
    const totalOunces = lbs * 16 + oz;
    return `Ounces must be 15 or less. Use ${Math.floor(totalOunces / 16)} lb ${totalOunces % 16} oz.`;
  }
  const match = /^(\d+)(?:#(\d+)|\.(\d{1,2}))$/.exec(input.trim());
  if (!match || (match[3] && !/lbs_oz/.test(unit))) return null;
  const lbs = num(match[1]);
  const oz = num(match[2] ?? match[3]);
  return oz >= 16 ? `Ounces must be 15 or less. Use ${lbs + 1}${match[2] ? '#' : '.'}0.` : null;
}

/** Parses a weight input string in the user's preferred unit back into integer grams. */
export function parseWeightInputToGrams(input: string, unit: WeightUnit): number {
  const clean = input.trim();
  if (!clean) return 0;

  // Compound pounds and ounces: "4 lb 8 oz", "4 lbs 8 oz", "4 pounds 8 ounces".
  const compoundMatch =
    /^(\d+(?:\.\d+)?)\s*(?:lbs?|pounds?)\s*(\d+(?:\.\d+)?)\s*(?:oz|ounces?)$/i.exec(clean);
  if (compoundMatch) {
    const lbs = num(compoundMatch[1]);
    const oz = num(compoundMatch[2]);
    return finite(lbs) && finite(oz) && oz < 16 ? gramsFromPoundsOunces(lbs, oz) : 0;
  }

  // A named unit is read as written and never guessed: "7 oz", "7lb", "7 lbs", "450 g", "1.2 kg".
  const unitMatch =
    /^(\d+(?:\.\d+)?)\s*(kgs?|kilograms?|g(?:ms?|rams?)?|lbs?|pounds?|oz|ounces?)$/i.exec(clean);
  if (unitMatch) {
    const amount = num(unitMatch[1]);
    if (!finite(amount) || amount <= 0) return 0;
    const word = unitMatch[2].toLowerCase();
    return /^k/.test(word)
      ? gramsFromKilograms(amount)
      : /^g/.test(word)
        ? round(amount)
        : /^o/.test(word)
          ? gramsFromOunces(amount)
          : gramsFromPounds(amount);
  }

  // Rabbitry shorthand: "7#6" -> 7 lb 6 oz, "10#15" -> 10 lb 15 oz.
  const lbOzMatch = /^(\d+(?:\.\d+)?)\s*#\s*(\d+)$/.exec(clean);
  if (lbOzMatch) {
    const lbs = num(lbOzMatch[1]);
    const oz = num(lbOzMatch[2]);
    return finite(lbs) && oz < 16 && (lbs > 0 || oz > 0) ? gramsFromPoundsOunces(lbs, oz) : 0;
  }

  // In the pound-ounce units the ARBA dot is pounds.ounces: "10.5" and "10.05" are 10 lb 5 oz.
  if (unit === 'lbs_oz' || unit === 'lbs_oz_hash') {
    const dotMatch = /^(\d+)(?:\.(\d+))?$/.exec(clean);
    if (dotMatch) {
      const lbs = num(dotMatch[1]);
      const frac = dotMatch[2] ?? '';
      const oz = frac === '' ? 0 : frac.length <= 2 ? num(frac) : num.NaN;
      return finite(lbs) && oz < 16 && (lbs > 0 || oz > 0)
        ? gramsFromPoundsOunces(lbs, oz)
        : 0;
    }
  }

  const numeric = num(clean);
  if (!finite(numeric) || numeric <= 0) return 0;
  return unit === 'grams'
    ? round(numeric)
    : unit === 'kg'
      ? gramsFromKilograms(numeric)
      : gramsFromPounds(numeric);
}
