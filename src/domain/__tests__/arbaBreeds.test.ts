/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * Tests for the ARBA breed/variety seed data and its suggestion helpers.
 */

import { describe, expect, it } from 'vitest';
import {
  ARBA_RABBIT_BREEDS,
  MUTT_BREED_SUGGESTIONS,
  breedSuggestionsForSpecies,
  isBrokenVariety,
  shouldWarnBrokenFromSolidParents,
  showClassCountForBreed,
  suggestVarietiesForBreed,
} from '../arbaBreeds';

describe('ARBA breed tables', () => {
  it('expands the guide shorthand for the Angoras and the Lops', () => {
    expect(suggestVarietiesForBreed('Rabbits', 'French Angora')).toEqual(
      expect.arrayContaining(suggestVarietiesForBreed('Rabbits', 'English Angora').slice(0, 5))
    );
    expect(ARBA_RABBIT_BREEDS['French Lop']).toEqual(ARBA_RABBIT_BREEDS['Mini Lop']);
  });

  it('offers Standard as the only named variety where ARBA lists one', () => {
    expect(ARBA_RABBIT_BREEDS['American Sable']).toEqual(['Standard']);
    expect(suggestVarietiesForBreed('Rabbits', 'Californian')).toEqual(['Standard']);
  });
});

describe('showClassCountForBreed', () => {
  it('marks the 19 listed rabbit breeds as six-class and the rest as four-class', () => {
    for (const breed of [
      'American',
      'American Chinchilla',
      'Argente Brun',
      'Beveren',
      'Blanc de Hotot',
      'Californian',
      "Champagne d'Argent",
      'Checkered Giant',
      'Cinnamon',
      "Creme d'Argent",
      'English Lop',
      'Flemish Giant',
      'French Lop',
      'Giant Angora',
      'Giant Chinchilla',
      'New Zealand',
      'Palomino',
      'Satin',
      'Silver Fox',
    ]) {
      expect(showClassCountForBreed(breed), breed).toBe(6);
    }
    expect(showClassCountForBreed('Holland Lop')).toBe(4);
    expect(showClassCountForBreed('Abyssinian')).toBe(4);
    expect(showClassCountForBreed('Some Unlisted Breed')).toBe(4);
  });

  it('applies Kim\'s Mutt exceptions and falls back to six-class for a missing breed', () => {
    expect(showClassCountForBreed('Mutt - Meat Type')).toBe(6);
    expect(showClassCountForBreed('Mutt - Giant Type')).toBe(6);
    expect(showClassCountForBreed('Mutt - Pet Type')).toBe(4);
    expect(showClassCountForBreed('Mutt - Wool Type')).toBe(4);
    expect(showClassCountForBreed('')).toBe(6);
    expect(showClassCountForBreed(undefined)).toBe(6);
  });
});

describe('suggestVarietiesForBreed', () => {
  it('derives Broken <base> for a broken-capable breed', () => {
    const suggestions = suggestVarietiesForBreed('Rabbits', 'American');
    expect(suggestions).toContain('Broken Blue');
    expect(suggestions).toContain('Broken White');
  });

  it('never derives a broken tri-colour', () => {
    const suggestions = suggestVarietiesForBreed('Rabbits', 'Holland Lop');
    expect(suggestions.some((v) => /^Broken .*Tri-color$/i.test(v))).toBe(false);
    expect(suggestions).toContain('Broken Black');
  });

  it('does not double-prefix a breed that lists its brokens', () => {
    const suggestions = suggestVarietiesForBreed('Rabbits', 'Havana');
    expect(suggestions).toContain('Broken Black');
    expect(suggestions).not.toContain('Broken Broken Black');
  });

  it('keeps a breed without a broken marker unprefixed', () => {
    const suggestions = suggestVarietiesForBreed('Rabbits', 'English Angora');
    expect(suggestions.some((v) => v.startsWith('Broken '))).toBe(false);
  });

  it('returns nothing for a breed the guide does not list', () => {
    expect(suggestVarietiesForBreed('Rabbits', 'Unlisted Breed')).toEqual([]);
    expect(suggestVarietiesForBreed('Rabbits', 'Abyssinian')).toEqual([]);
  });
});

describe('breedSuggestionsForSpecies', () => {
  it('MUTT-BREEDS-TOP-1 pins the four Mutt breed suggestions to the top of every species list', () => {
    const expectedTop = [
      'Mutt - Meat Type',
      'Mutt - Pet Type',
      'Mutt - Giant Type',
      'Mutt - Wool Type',
    ];
    expect(MUTT_BREED_SUGGESTIONS).toEqual(expectedTop);
    expect(breedSuggestionsForSpecies('Rabbits').slice(0, expectedTop.length)).toEqual(expectedTop);
    expect(breedSuggestionsForSpecies('Rabbits')[expectedTop.length]).toBe('American');
    expect(breedSuggestionsForSpecies('Guinea Pigs').slice(0, expectedTop.length)).toEqual(expectedTop);
    expect(breedSuggestionsForSpecies('Guinea Pigs')[expectedTop.length]).toBe('Abyssinian');
    expect(breedSuggestionsForSpecies('Sheep', ['Suffolk', 'Katahdin']).slice(0, expectedTop.length)).toEqual(expectedTop);
    expect(breedSuggestionsForSpecies('Sheep', ['Suffolk', 'Katahdin'])[expectedTop.length]).toBe('Suffolk');
  });

  it('lists rabbit breeds plus the mutt types', () => {
    const breeds = breedSuggestionsForSpecies('Rabbits');
    expect(breeds).toHaveLength(53 + MUTT_BREED_SUGGESTIONS.length);
    for (const mutt of MUTT_BREED_SUGGESTIONS) expect(breeds).toContain(mutt);
  });

  it('lists cavy breeds plus the mutt types', () => {
    const breeds = breedSuggestionsForSpecies('Guinea Pigs');
    expect(breeds).toHaveLength(13 + MUTT_BREED_SUGGESTIONS.length);
    expect(breeds).toContain('Abyssinian');
    expect(breeds).toContain('Teddy');
    for (const mutt of MUTT_BREED_SUGGESTIONS) expect(breeds).toContain(mutt);
  });

  it('falls back to the species example breeds for a species with no ARBA list', () => {
    const breeds = breedSuggestionsForSpecies('Sheep', ['Suffolk', 'Katahdin']);
    expect(breeds).toEqual([...MUTT_BREED_SUGGESTIONS, 'Suffolk', 'Katahdin']);
  });

  it('does not duplicate a mutt type the fallback already has', () => {
    const breeds = breedSuggestionsForSpecies('Sheep', ['Mutt - Pet Type']);
    expect(breeds.filter((b) => b === 'Mutt - Pet Type')).toHaveLength(1);
  });
});

describe('isBrokenVariety', () => {
  it('recognises the prefix case-insensitively', () => {
    expect(isBrokenVariety('Broken Black')).toBe(true);
    expect(isBrokenVariety('  broken black ')).toBe(true);
    expect(isBrokenVariety('Broken')).toBe(true);
    expect(isBrokenVariety('Black')).toBe(false);
    expect(isBrokenVariety('Brokenhearted')).toBe(false);
  });
});

describe('shouldWarnBrokenFromSolidParents', () => {
  it('warns only for a broken animal with two known solid parents', () => {
    expect(shouldWarnBrokenFromSolidParents('Broken Black', 'Black', 'Blue')).toBe(true);
    expect(shouldWarnBrokenFromSolidParents('Broken Black', 'Broken Blue', 'Black')).toBe(false);
    expect(shouldWarnBrokenFromSolidParents('Broken Black', 'Black', undefined)).toBe(false);
    expect(shouldWarnBrokenFromSolidParents('Black', 'Black', 'Blue')).toBe(false);
  });
});
