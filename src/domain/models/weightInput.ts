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
  ouncesFromGrams,
  poundsFromGrams,
} from '../../engine/primitives/weightUnits';
import type { WeightUnit } from './primitives';
import { formatWeightArbaLbsOzDot } from './helpers';

/**
 * Formats integer grams for numeric text input in the active weight unit.
 */
export function formatWeightInputValue(weightGrams: number, unit: WeightUnit): string {
  if (!weightGrams || weightGrams <= 0) return '';
  if (unit === 'grams') return String(Math.round(weightGrams));
  if (unit === 'kg') return (weightGrams / 1000).toFixed(2);
  if (unit === 'lbs_oz') return formatWeightArbaLbsOzDot(weightGrams);
  if (unit === 'lbs_oz_hash') {
    const totalOunces = ouncesFromGrams(weightGrams);
    const rawLbs = Math.floor(totalOunces / 16);
    const rawOz = Math.round(totalOunces - rawLbs * 16);
    const lbs = rawOz === 16 ? rawLbs + 1 : rawLbs;
    const oz = rawOz === 16 ? 0 : rawOz;
    return `${lbs}#${oz}`;
  }
  return poundsFromGrams(weightGrams).toFixed(2);
}

/**
 * Returns input labels and example placeholders for a given weight unit.
 */
export function getWeightInputMeta(unit: WeightUnit): {
  unitLabel: string;
  shortUnit: string;
  placeholder: string;
} {
  switch (unit) {
    case 'grams':
      return { unitLabel: 'grams', shortUnit: 'g', placeholder: 'e.g. 450 or 450 g' };
    case 'kg':
      return { unitLabel: 'kg', shortUnit: 'kg', placeholder: 'e.g. 1.2 or 1.2 kg' };
    case 'lbs_oz_hash':
      return {
        unitLabel: 'pounds and ounces',
        shortUnit: 'pounds and ounces',
        placeholder: 'e.g. 10#5 or 10.5 (10 lb 5 oz)',
      };
    case 'lbs_oz':
      return {
        unitLabel: 'pounds and ounces',
        shortUnit: 'pounds and ounces',
        placeholder: 'e.g. 10.5 or 10#5 (10 lb 5 oz)',
      };
    default:
      return { unitLabel: 'decimal pounds', shortUnit: 'pounds', placeholder: 'e.g. 10.5 or 7#6' };
  }
}

/**
 * Returns the plain inline message for a weight the keeper cannot mean, or `null` when the input
 * is readable. Ounces 16 or more is never silently rewritten into the next pound: the keeper is
 * told what to type instead.
 */
export function getWeightInputError(input: string, unit: WeightUnit): string | null {
  const clean = input.trim();
  if (!clean) return null;

  // "10#16" or "10#20": pounds#ounces shorthand with more than 15 ounces.
  const hashMatch = /^(\d+)\s*#\s*(\d+(?:\.\d+)?)$/.exec(clean);
  if (hashMatch) {
    const lbs = Number(hashMatch[1]);
    const oz = Number(hashMatch[2]);
    if (Number.isFinite(lbs) && Number.isFinite(oz) && oz >= 16) {
      return `Ounces must be 15 or less. Use ${lbs + 1}#0 for ${lbs + 1} lb.`;
    }
    return null;
  }

  // In the two pound-ounce units the dot is pounds.ounces (ARBA): "10.20" means 20 ounces.
  if (unit === 'lbs_oz' || unit === 'lbs_oz_hash') {
    const dotMatch = /^(\d+)\.(\d{1,2})$/.exec(clean);
    if (dotMatch) {
      const lbs = Number(dotMatch[1]);
      const oz = Number(dotMatch[2]);
      if (Number.isFinite(lbs) && Number.isFinite(oz) && oz >= 16) {
        return `Ounces must be 15 or less. Use ${lbs + 1}.0 for ${lbs + 1} lb.`;
      }
    }
  }
  return null;
}

/**
 * Parses a weight input string in the user's preferred unit back into integer grams.
 */
export function parseWeightInputToGrams(input: string, unit: WeightUnit): number {
  const clean = input.trim();
  if (!clean) return 0;

  // A named unit is read as written and never guessed: "7 oz", "7lb", "7 lbs", "450 g", "1.2 kg".
  // A kit is weighed in ounces, and typing 7 into a pounds box would otherwise record 7 lb,
  // sixteen times its weight.
  const unitMatch =
    /^(\d+(?:\.\d+)?)\s*(kg|kgs|kilogram|kilograms|g|gm|gms|gram|grams|lb|lbs|pound|pounds|oz|ounce|ounces)$/i.exec(
      clean
    );
  if (unitMatch) {
    const amount = Number(unitMatch[1]);
    if (!Number.isFinite(amount) || amount <= 0) return 0;
    const word = unitMatch[2].toLowerCase();
    if (word === 'g' || word === 'gm' || word === 'gms' || word === 'gram' || word === 'grams') {
      return Math.round(amount);
    }
    if (word === 'kg' || word === 'kgs' || word === 'kilogram' || word === 'kilograms') {
      return gramsFromKilograms(amount);
    }
    return /^o/.test(word) ? gramsFromOunces(amount) : gramsFromPounds(amount);
  }

  // Rabbitry shorthand: "7#6" -> 7 lb 6 oz, "10#15" -> 10 lb 15 oz.
  const lbOzMatch = /^(\d+(?:\.\d+)?)\s*#\s*(\d+(?:\.\d+)?)$/.exec(clean);
  if (lbOzMatch) {
    const lbs = Number(lbOzMatch[1]);
    const oz = Number(lbOzMatch[2]);
    if (Number.isFinite(lbs) && Number.isFinite(oz) && oz < 16 && (lbs > 0 || oz > 0)) {
      return gramsFromPoundsOunces(lbs, oz);
    }
    return 0;
  }

  // In the pound-ounce units the ARBA dot is pounds.ounces: "10.5" and "10.05" are 10 lb 5 oz.
  if (unit === 'lbs_oz' || unit === 'lbs_oz_hash') {
    const dotMatch = /^(\d+)(?:\.(\d+))?$/.exec(clean);
    if (dotMatch) {
      const lbs = Number(dotMatch[1]);
      const frac = dotMatch[2] ?? '';
      const oz = frac === '' ? 0 : frac.length <= 2 ? Number(frac) : Number.NaN;
      if (!Number.isFinite(lbs) || !Number.isFinite(oz) || oz >= 16) return 0;
      if (lbs === 0 && oz === 0) return 0;
      return gramsFromPoundsOunces(lbs, oz);
    }
  }

  const numeric = Number(clean);
  // `Number('1e400')` and `Number('Infinity')` pass an `isNaN` check but answer Infinity, and a
  // gram count has no honest infinite value: it must fall back to "unweighed" like every other
  // unreadable input, not reach the CSV/JSON writers as `Infinity`.
  if (!Number.isFinite(numeric) || numeric <= 0) return 0;
  if (unit === 'grams') return Math.round(numeric);
  if (unit === 'kg') return gramsFromKilograms(numeric);
  return gramsFromPounds(numeric);
}
