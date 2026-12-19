/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * SPECIES-AGE-BOUNDS-1: one generous per-species maximum plausible age table and its warning.
 */

import { describe, expect, it } from 'vitest';
import { PREDEFINED_SPECIES_PRESETS } from '../models/speciesPresets';
import {
  SPECIES_AGE_BOUNDS,
  speciesAgeWarning,
  speciesMaxAgeYears,
} from '../models/speciesAgeBounds';

const TODAY = '2026-12-19';

describe('SPECIES-AGE-BOUNDS-1 species age table', () => {
  it('has a bound for every built-in species preset and common non-mammal species', () => {
    for (const preset of PREDEFINED_SPECIES_PRESETS) {
      expect(speciesMaxAgeYears(preset.name)).toBeGreaterThan(0);
    }
    expect(speciesMaxAgeYears('Horse')).toBeGreaterThan(0);
    expect(speciesMaxAgeYears('Chicken')).toBeGreaterThan(0);
    expect(speciesMaxAgeYears('Duck')).toBeGreaterThan(0);
    expect(Object.keys(SPECIES_AGE_BOUNDS).length).toBeGreaterThan(10);
  });

  it('warns for a rabbit born in 2001', () => {
    expect(speciesAgeWarning('2001-01-01', 'Rabbit', 'Active', TODAY)).toContain(
      'older than the species maximum age'
    );
  });

  it('lets a 31-year-old pony pass without a warning', () => {
    expect(speciesAgeWarning('1995-01-01', 'Pony', 'Active', TODAY)).toBeNull();
    expect(speciesAgeWarning('1995-01-01', 'Horse', 'Active', TODAY)).toBeNull();
  });

  it('lets an old rabbit at 10 to 12 pass without a warning', () => {
    expect(speciesAgeWarning('2014-12-19', 'Rabbit', 'Active', TODAY)).toBeNull();
    expect(speciesAgeWarning('2016-12-19', 'Rabbit', 'Active', TODAY)).toBeNull();
  });

  it('warns just above the species bound and passes at the bound', () => {
    const max = speciesMaxAgeYears('Rabbit')!;
    expect(max).toBe(19);
    expect(speciesAgeWarning('2007-12-19', 'Rabbit', 'Active', TODAY)).toBeNull();
    expect(speciesAgeWarning('2007-12-18', 'Rabbit', 'Active', TODAY)).toContain(
      'older than the species maximum age'
    );
  });

  it('warns for a future birth date that implies a negative age', () => {
    expect(speciesAgeWarning('2027-01-01', 'Rabbit', 'Active', TODAY)).toContain(
      'negative age'
    );
  });

  it('clears the warning when the birth date is fixed', () => {
    expect(speciesAgeWarning('2001-01-01', 'Rabbit', 'Active', TODAY)).not.toBeNull();
    expect(speciesAgeWarning('2025-01-01', 'Rabbit', 'Active', TODAY)).toBeNull();
  });

  it('mentions active status only for an active animal and names what to check', () => {
    const active = speciesAgeWarning('2001-01-01', 'Rabbit', 'Active', TODAY)!;
    expect(active).toContain('It is marked Active.');
    expect(active).toContain('Check the birth date or the species.');
    const archived = speciesAgeWarning('2001-01-01', 'Rabbit', 'Archived', TODAY)!;
    expect(archived).not.toContain('marked Active');
  });

  it('does not warn for an unknown species age because no bound is known', () => {
    expect(speciesMaxAgeYears('Unlisted Exotic')).toBeNull();
    expect(speciesAgeWarning('2020-01-01', 'Unlisted Exotic', 'Active', TODAY)).toBeNull();
  });
});
