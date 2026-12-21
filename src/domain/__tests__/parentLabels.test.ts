/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * The exact parent label every built-in species prints, so a stray or missing species
 * parenthetical fails this suite.
 */

import { describe, expect, it } from 'vitest';
import {
  getSpeciesParentLabels,
  PREDEFINED_SPECIES_PRESETS,
  type SpeciesProfile,
} from '../models';
import { makeSpeciesProfile } from './testFixtures';

const EXPECTED_LABELS: Record<
  string,
  { sire: string; dam: string; father: string; mother: string }
> = {
  Rabbit: {
    sire: 'Sire (Buck)',
    dam: 'Dam (Doe)',
    father: 'Father (Buck)',
    mother: 'Mother (Doe)',
  },
  Goat: {
    sire: 'Sire (Buck)',
    dam: 'Dam (Doe)',
    father: 'Father (Buck)',
    mother: 'Mother (Doe)',
  },
  Sheep: {
    sire: 'Sire (Ram)',
    dam: 'Dam (Ewe)',
    father: 'Father (Ram)',
    mother: 'Mother (Ewe)',
  },
  'Swine / Pig': {
    sire: 'Sire (Boar)',
    dam: 'Dam (Sow)',
    father: 'Father (Boar)',
    mother: 'Mother (Sow)',
  },
  Cattle: {
    sire: 'Sire (Bull)',
    dam: 'Dam (Cow)',
    father: 'Father (Bull)',
    mother: 'Mother (Cow)',
  },
  'Guinea Pig': {
    sire: 'Sire (Boar)',
    dam: 'Dam (Sow)',
    father: 'Father (Boar)',
    mother: 'Mother (Sow)',
  },
  Chinchilla: {
    sire: 'Sire (Buck)',
    dam: 'Dam (Doe)',
    father: 'Father (Buck)',
    mother: 'Mother (Doe)',
  },
  Ferret: {
    sire: 'Sire (Hob)',
    dam: 'Dam (Jill)',
    father: 'Father (Hob)',
    mother: 'Mother (Jill)',
  },
  Alpaca: {
    sire: 'Sire (Macho)',
    dam: 'Dam (Hembra)',
    father: 'Father (Macho)',
    mother: 'Mother (Hembra)',
  },
  Dog: {
    sire: 'Sire',
    dam: 'Dam',
    father: 'Father',
    mother: 'Mother',
  },
  Cat: {
    sire: 'Sire (Tom)',
    dam: 'Dam (Queen)',
    father: 'Father (Tom)',
    mother: 'Mother (Queen)',
  },
};

describe('getSpeciesParentLabels', () => {
  it('covers every built-in species', () => {
    const builtInNames = PREDEFINED_SPECIES_PRESETS.map((preset) => preset.name).sort();
    expect(Object.keys(EXPECTED_LABELS).sort()).toEqual(builtInNames);
  });

  for (const preset of PREDEFINED_SPECIES_PRESETS) {
    it(`prints the exact labels for ${preset.name}`, () => {
      const expected = EXPECTED_LABELS[preset.name];
      expect(expected).toBeDefined();
      expect(getSpeciesParentLabels(preset.name)).toEqual(expected);
      expect(getSpeciesParentLabels(makeSpeciesProfile(preset.name))).toEqual(expected);
    });
  }

  it('keeps cavy keeper words through the common aliases', () => {
    const expected = {
      sire: 'Sire (Boar)',
      dam: 'Dam (Sow)',
      father: 'Father (Boar)',
      mother: 'Mother (Sow)',
    };
    expect(getSpeciesParentLabels('Cavy')).toEqual(expected);
    expect(getSpeciesParentLabels('Cavies')).toEqual(expected);
    expect(getSpeciesParentLabels('guinea pigs')).toEqual(expected);
    expect(getSpeciesParentLabels(makeSpeciesProfile('Cavy'))).toEqual(expected);
  });

  it('uses the plain label for custom or unknown species, even when the profile has words', () => {
    const plain = { sire: 'Sire', dam: 'Dam', father: 'Father', mother: 'Mother' };
    expect(getSpeciesParentLabels('Hedgehog')).toEqual(plain);
    expect(getSpeciesParentLabels(makeSpeciesProfile('Hedgehog'))).toEqual(plain);
    const customProfile: SpeciesProfile = {
      ...makeSpeciesProfile('Hedgehog'),
      maleLabel: 'Hog',
      femaleLabel: 'Sow',
    };
    expect(getSpeciesParentLabels(customProfile)).toEqual(plain);
    expect(getSpeciesParentLabels(undefined)).toEqual(plain);
    expect(getSpeciesParentLabels('')).toEqual(plain);
  });

  it('drops a parenthetical that repeats the plain label or uses generic Male/Female', () => {
    const plain = { sire: 'Sire', dam: 'Dam', father: 'Father', mother: 'Mother' };
    expect(
      getSpeciesParentLabels({ name: 'Rabbit', maleLabel: 'Sire', femaleLabel: 'Dam' })
    ).toEqual(plain);
    expect(
      getSpeciesParentLabels({ name: 'Rabbit', maleLabel: 'Male', femaleLabel: 'Female' })
    ).toEqual(plain);
  });

  it('keeps Dog plain even when a stored profile carries older words', () => {
    expect(
      getSpeciesParentLabels({ name: 'Dog', maleLabel: 'Buck', femaleLabel: 'Doe' })
    ).toEqual({ sire: 'Sire', dam: 'Dam', father: 'Father', mother: 'Mother' });
  });
});
