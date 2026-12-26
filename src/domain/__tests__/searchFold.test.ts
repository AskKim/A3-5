/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * Audit 245: one search fold shared by every search box, so the same record is found when the
 * keeper types a different case, an unaccented letter, a hyphen or extra spaces.
 */

import { describe, expect, it } from 'vitest';
import { foldSearchText } from '../inputSanitization';

describe('foldSearchText', () => {
  it('lowercases and strips accent marks', () => {
    expect(foldSearchText('Élodie')).toBe('elodie');
    expect(foldSearchText('Bunny ÉLODIE')).toBe('bunny elodie');
  });

  it('turns a hyphen or underscore into a space and collapses space runs', () => {
    expect(foldSearchText('Bunny-Doe')).toBe('bunny doe');
    expect(foldSearchText('Bunny_Doe')).toBe('bunny doe');
    expect(foldSearchText('  Bunny   -__  Doe  ')).toBe('bunny doe');
  });

  it('finds the same name from either side of the fold', () => {
    const name = foldSearchText('Élodie Bunny-Doe');
    expect(name.includes(foldSearchText('elodie'))).toBe(true);
    expect(name.includes(foldSearchText('BUNNY DOE'))).toBe(true);
    expect(name.includes(foldSearchText('elodie  bunny_doe'))).toBe(true);
  });

  it('folds empty and missing text to an empty string', () => {
    expect(foldSearchText('')).toBe('');
    expect(foldSearchText(null)).toBe('');
    expect(foldSearchText(undefined)).toBe('');
  });
});
