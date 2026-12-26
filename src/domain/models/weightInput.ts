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
 * - `10#8` is 10 lb 8 oz in any pound unit; the hashtag is the only pounds-and-ounces shorthand.
 * - Compound `4 lb 8 oz` (and `4 lbs 8 oz`, `4 pounds 8 ounces`) is 4 lb 8 oz in any unit.
 * - A dot is always a decimal point: `9.5` is 9.5 lb in every pound unit and 9.5 kg in kg.
 * - A bare number is read in the active unit (grams, kg, or decimal pounds).
 * - Ounces 16 or more, unreadable input and zero all become unweighed (0), never NaN or Infinity.
 */

import {
  gramsFromKilograms,
  gramsFromOunces,
  gramsFromPounds,
  gramsFromPoundsOunces,
  poundsFromGrams,
} from '@engine/primitives/weightUnits';
import type { WeightUnit } from './primitives';
import { formatWeight } from './helpers';

const num = Number;
const finite = num.isFinite;
const round = Math.round;
const POUNDS_OUNCES = 'pounds and ounces';
const LB_OZ_META: [string, string, string] = [POUNDS_OUNCES, POUNDS_OUNCES, 'e.g. 10#5 or 10.5 lb'];
const META: Record<WeightUnit, [string, string, string]> = {
  grams: ['grams', 'g', 'e.g. 450 or 450 g'],
  kg: ['kg', 'kg', 'e.g. 1.2 or 1.2 kg'],
  lbs_oz_hash: LB_OZ_META,
  lbs_oz: LB_OZ_META,
  lbs: ['decimal pounds', 'pounds', 'e.g. 10.5 or 7#6'],
};

/** Formats integer grams for numeric text input in the active weight unit. */
export function formatWeightInputValue(weightGrams: number, unit: WeightUnit): string {
  if (!weightGrams || !finite(weightGrams) || weightGrams <= 0) return '';
  const targetGrams = round(weightGrams);
  // Kilogram and decimal-pound boxes keep two decimals when that reads back as the same grams;
  // otherwise one more decimal keeps a unit switch from moving the stored weight.
  if (unit === 'kg') {
    const twoDecimals = (weightGrams / 1000).toFixed(2);
    return gramsFromKilograms(Number(twoDecimals)) === targetGrams
      ? twoDecimals
      : (weightGrams / 1000).toFixed(3);
  }
  if (unit === 'lbs') {
    const twoDecimals = poundsFromGrams(weightGrams).toFixed(2);
    return gramsFromPounds(Number(twoDecimals)) === targetGrams
      ? twoDecimals
      : poundsFromGrams(weightGrams).toFixed(3);
  }
  // Pound-ounce units show the same words as the rest of the app.
  return unit === 'grams' ? String(round(weightGrams)) : formatWeight(weightGrams, unit);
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
  const grams = fromUnit === toUnit ? 0 : parseWeightInputToGrams(input, fromUnit);
  return grams > 0 ? formatWeightInputValue(grams, toUnit) : input;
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

/** Returns the plain inline message for ounces 16 or more, or `null` when readable. The unit no longer matters: a dot is decimal in every unit, so only `#` and compound ounces can overflow. */
export function getWeightInputError(input: string, unit: WeightUnit): string | null {
  const clean = input.trim();
  if (!clean) return null;
  const match =
    /^(\d+(?:\.\d+)?)\s*(#|(?:lbs?|pounds?)\b)\s*(\d+(?:\.\d+)?)\s*(?:oz|ounces?)?$/i.exec(
      input.trim()
    );
  if (!match || num(match[3]) < 16) {
    // Typed text that reads as no weight at all is named, never saved as "unweighed".
    return parseWeightInputToGrams(clean, unit) > 0
      ? null
      : 'That weight could not be read. Type it like 9.5, 9#5, or 9 lb 5 oz — or clear the box for no weight.';
  }
  const totalOunces = num(match[1]) * 16 + num(match[3]);
  if (!finite(totalOunces)) return null;
  const lbs = Math.floor(totalOunces / 16);
  const oz = Math.round((totalOunces - lbs * 16) * 100) / 100;
  return `Ounces must be 15 or less. Use ${match[2] === '#' ? `${lbs}#${oz}` : `${lbs} lb ${oz} oz`}.`;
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
    const word = unitMatch[2][0].toLowerCase();
    return word === 'k'
      ? gramsFromKilograms(amount)
      : word === 'g'
        ? round(amount)
        : word === 'o'
          ? gramsFromOunces(amount)
          : gramsFromPounds(amount);
  }

  // Rabbitry shorthand: "7#6" -> 7 lb 6 oz, "10#15" -> 10 lb 15 oz.
  const lbOzMatch = /^(\d+)\s*#\s*(\d+)$/.exec(clean);
  if (lbOzMatch) {
    const lbs = num(lbOzMatch[1]);
    const oz = num(lbOzMatch[2]);
    return finite(lbs) && oz < 16 && (lbs > 0 || oz > 0) ? gramsFromPoundsOunces(lbs, oz) : 0;
  }

  const numeric = num(clean);
  if (!finite(numeric) || numeric <= 0) return 0;
  return unit === 'grams'
    ? round(numeric)
    : unit === 'kg'
      ? gramsFromKilograms(numeric)
      : gramsFromPounds(numeric);
}
