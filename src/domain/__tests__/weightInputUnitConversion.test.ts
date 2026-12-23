/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * Weight unit conversion for entry boxes: a unit change re-displays the typed weight in the new
 * unit without moving the stored grams, and a round trip returns the original number.
 */
import { describe, expect, it } from 'vitest';
import {
  convertWeightInputUnit,
  parseWeightInputToGrams,
} from '../models/weightInput';

describe('convertWeightInputUnit', () => {
  it('keeps the stored value while changing the number on screen', () => {
    const before = '2.04';
    const beforeGrams = parseWeightInputToGrams(before, 'kg');
    const shown = convertWeightInputUnit(before, 'kg', 'grams');

    expect(shown).not.toBe(before);
    expect(shown).toBe('2040');
    expect(parseWeightInputToGrams(shown, 'grams')).toBe(beforeGrams);
  });

  it('returns the original number after a round trip', () => {
    const original = '2.04';
    const inGrams = convertWeightInputUnit(original, 'kg', 'grams');
    const back = convertWeightInputUnit(inGrams, 'grams', 'kg');

    expect(back).toBe(original);
    expect(parseWeightInputToGrams(back, 'kg')).toBe(
      parseWeightInputToGrams(original, 'kg')
    );
  });

  it('re-displays a pound-ounce value in decimal pounds and back in words', () => {
    const original = '10.05';
    const grams = parseWeightInputToGrams(original, 'lbs_oz');
    const inPounds = convertWeightInputUnit(original, 'lbs_oz', 'lbs');
    expect(inPounds).not.toBe(original);
    expect(parseWeightInputToGrams(inPounds, 'lbs')).toBeGreaterThan(4600);

    const back = convertWeightInputUnit(inPounds, 'lbs', 'lbs_oz');
    expect(back).toBe('10 lb 5 oz');
    expect(parseWeightInputToGrams(back, 'lbs_oz')).toBe(grams);
  });

  it('keeps the text as typed when the box is empty or unreadable', () => {
    expect(convertWeightInputUnit('', 'kg', 'grams')).toBe('');
    expect(convertWeightInputUnit('abc', 'kg', 'grams')).toBe('abc');
    expect(convertWeightInputUnit('2.04', 'kg', 'kg')).toBe('2.04');
  });
});
