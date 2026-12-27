/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Tests for the pedigree cell/line reader: labelled ancestor fields, show
 * lines, unknown cells and species-word detection.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Covers the uncovered branches of `src/domain/importers/pedigreeImportEngine.ts` beside
 * `pedigreeCellMeta.test.ts` and `pedigreeImportEngineRefusals.test.ts`. Pure functions only.
 */

import { describe, expect, it } from 'vitest';
import {
  buildPedigreeImportPreview,
  createPedigreeImportState,
  detectSpeciesFromText,
  normalizeSexLoose,
  parseAncestorTextLines,
  type ParsedCellMeta,
} from '../importers/pedigreeImportEngine';
import { makeEmptySnapshot } from './testFixtures';

function cellMeta(over: Partial<ParsedCellMeta> = {}): ParsedCellMeta {
  return {
    name: '',
    tattoo: '',
    variety: '',
    breed: '',
    weightGrams: 0,
    birthDateIso: '',
    registrationNumber: '',
    grandChampionNumber: '',
    legsCount: 0,
    genotypeRaw: '',
    sex: 'Unknown',
    notes: '',
    showName: '',
    showAward: '',
    isUnknown: false,
    ...over,
  };
}

describe('parseAncestorTextLines unknown cells and embedded tags', () => {
  it('returns an unknown placeholder for empty and unknown-only cells', () => {
    expect(parseAncestorTextLines([], 'Female')).toEqual({
      name: '',
      tattoo: '',
      variety: '',
      breed: '',
      weightGrams: 0,
      birthDateIso: '',
      registrationNumber: '',
      grandChampionNumber: '',
      legsCount: 0,
      genotypeRaw: '',
      sex: 'Female',
      notes: '',
      showName: '',
      showAward: '',
      isUnknown: true,
    });
    expect(parseAncestorTextLines(['unknown'], 'Unknown').isUnknown).toBe(true);
    expect(parseAncestorTextLines(['Buck - unknown'], 'Unknown').isUnknown).toBe(true);
    expect(parseAncestorTextLines(['—'], 'Unknown').isUnknown).toBe(true);
  });

  it('reads every labelled field, show line and unlabelled weight from the cell lines', () => {
    const meta = parseAncestorTextLines(
      [
        'Oak King',
        'Ear Tag: OK-1',
        'DOB: 2024-03-05',
        'Reg: REG-7',
        'GC: GC-2',
        'Legs: 3',
        'Wt: 4 lbs 2 oz',
        'Variety: Broken Red',
        'Show: MAC Convention 2024 — BOB',
        'Genotype: aa Bb',
        'Extra note token',
      ],
      'Unknown'
    );
    expect(meta).toMatchObject({
      name: 'Oak King',
      tattoo: 'OK-1',
      birthDateIso: '2024-03-05',
      registrationNumber: 'REG-7',
      grandChampionNumber: 'GC-2',
      legsCount: 3,
      variety: 'Broken Red',
      showName: 'MAC Convention 2024',
      showAward: 'BOB',
      genotypeRaw: 'aa Bb',
      isUnknown: false,
    });
    expect(meta.weightGrams).toBeGreaterThan(0);
    expect(meta.notes).toBe('');

    const unlabelledWeight = parseAncestorTextLines(['Oak King', '2.5 kg'], 'Unknown');
    expect(unlabelledWeight.weightGrams).toBeGreaterThan(0);

    const tattooEmbedded = parseAncestorTextLines(['Oakridge Bramble (OR-101)'], 'Unknown');
    expect(tattooEmbedded).toMatchObject({ name: 'Oakridge Bramble', tattoo: 'OR-101' });
  });

  it('accepts the alternate label spellings and combined Breed & Variety and Sex lines', () => {
    const meta = parseAncestorTextLines(
      [
        'Name: Copper',
        'Tattoo: CP-9',
        'Born: 03/05/2024',
        'Registration #: R-9',
        'Grand Champ #: GC-9',
        'Weight: 1500 g',
        'Color: Red',
        'Show Wins: County Fair, BOB',
        'Sex: Doe',
        'Geno: bb',
      ],
      'Unknown'
    );
    expect(meta).toMatchObject({
      name: 'Copper',
      tattoo: 'CP-9',
      registrationNumber: 'R-9',
      grandChampionNumber: 'GC-9',
      variety: 'Red',
      showName: 'County Fair',
      showAward: 'BOB',
      sex: 'Female',
      genotypeRaw: 'bb',
    });
    expect(meta.birthDateIso).not.toBe('');
    expect(meta.weightGrams).toBeGreaterThan(0);

    const breedLine = parseAncestorTextLines(
      ['Copper', 'Breed & Variety: New Zealand - Broken Red', 'Sex: Buck'],
      'Unknown'
    );
    expect(breedLine).toMatchObject({
      breed: 'New Zealand',
      variety: 'Broken Red',
      sex: 'Male',
    });

    const plainBreed = parseAncestorTextLines(['Copper', 'Breed: Mini Rex', 'Sex: unknown'], 'Female');
    expect(plainBreed.breed).toBe('Mini Rex');
    expect(plainBreed.sex).toBe('Female');
  });

  it('handles show-line rejections and award-less show names', () => {
    expect(parseAncestorTextLines(['Oak', 'Show: 3 legs'], 'Unknown').showName).toBe('');
    expect(parseAncestorTextLines(['Oak', 'Show: 4'], 'Unknown').showName).toBe('');
    expect(parseAncestorTextLines(['Oak', 'Show: 3 legs — BOB'], 'Unknown').showName).toBe('');
    expect(parseAncestorTextLines(['Oak', 'Show: MAC 2024'], 'Unknown')).toMatchObject({
      showName: 'MAC 2024',
      showAward: '',
    });
    expect(parseAncestorTextLines(['Oak', 'Show: MAC 2024, 3 legs'], 'Unknown')).toMatchObject({
      showName: 'MAC 2024',
      showAward: '',
    });
    expect(parseAncestorTextLines(['Oak', 'Show: MAC 2024, BOB'], 'Unknown')).toMatchObject({
      showName: 'MAC 2024',
      showAward: 'BOB',
    });
    expect(parseAncestorTextLines(['Oak', 'Show: MAC 2024 | BOB'], 'Unknown')).toMatchObject({
      showName: 'MAC 2024',
      showAward: '',
    });
  });
});

describe('detectSpeciesFromText and normalizeSexLoose', () => {
  it('detects each keyword family, ignores the filename and falls back', () => {
    expect(detectSpeciesFromText('holland lop herd', 'cat.csv', 'Goat')).toBe('Rabbit');
    expect(detectSpeciesFromText('adga registry', 'goat.csv', 'Rabbit')).toBe('Goat');
    expect(detectSpeciesFromText('lambing season', 'sheet.csv', 'Rabbit')).toBe('Sheep');
    expect(detectSpeciesFromText('calving notes', 'sheet.csv', 'Rabbit')).toBe('Cattle');
    expect(detectSpeciesFromText('farrowing barn', 'sheet.csv', 'Rabbit')).toBe('Swine / Pig');
    expect(detectSpeciesFromText('cavy club', 'sheet.csv', 'Rabbit')).toBe('Guinea Pig');
    expect(detectSpeciesFromText('plain notes', 'cat.csv', 'Goat')).toBe('Goat');
    expect(detectSpeciesFromText('plain notes', 'sheet.csv', '')).toBe('Rabbit');
  });

  it('normalises loose sex words to male, female or the fallback', () => {
    expect(normalizeSexLoose('Buck', 'Female')).toBe('Male');
    expect(normalizeSexLoose('a young doe', 'Male')).toBe('Female');
    expect(normalizeSexLoose('unknown word', 'Female')).toBe('Female');
    expect(normalizeSexLoose('', 'Unknown')).toBe('Unknown');
  });
});

describe('show hints become imported show events in the preview', () => {
  it('builds one show per animal with mapped award codes, award notes and duplicate hints ignored', () => {
    const state = createPedigreeImportState(makeEmptySnapshot(), { fallbackSpeciesName: 'Rabbit' });
    const bob = state.resolveOrInsertAnimal(
      'Rabbit',
      cellMeta({ name: 'Oak King', tattoo: 'OK-1', sex: 'Male' }),
      'show-bob'
    );
    const label = state.resolveOrInsertAnimal(
      'Rabbit',
      cellMeta({ name: 'Oak Lady', tattoo: 'OL-2', sex: 'Female' }),
      'show-label'
    );
    const plain = state.resolveOrInsertAnimal(
      'Rabbit',
      cellMeta({ name: 'Oak Pup', tattoo: 'OP-3', sex: 'Male' }),
      'show-plain'
    );

    state.markShowHint(cellMeta({ showName: 'MAC Convention 2024', showAward: 'BOB' }), bob.id);
    state.markShowHint(cellMeta({ showName: 'Ignored Second Show', showAward: 'BIS' }), bob.id);
    state.markShowHint(cellMeta({ showName: 'County Fair', showAward: 'Best of Breed (BOB)' }), label.id);
    state.markShowHint(cellMeta({ showName: 'Local Show', showAward: 'Best in Show' }), plain.id);

    const preview = buildPedigreeImportPreview(
      { id: 'universal-pedigree', name: 'Universal' },
      state,
      makeEmptySnapshot(),
      []
    );
    expect(preview.shows).toHaveLength(3);
    expect(preview.shows.every((show) => show.name !== 'Ignored Second Show')).toBe(true);
    const byName = new Map(preview.shows.map((show) => [show.name, show]));
    expect(byName.get('MAC Convention 2024')?.results?.[0]?.awards).toEqual(['BOB']);
    expect(byName.get('County Fair')?.results?.[0]?.awards).toEqual(['BOB']);
    expect(byName.get('Local Show')?.results?.[0]?.awards).toEqual([]);
    expect(byName.get('Local Show')?.results?.[0]?.awardNotes).toBe('Best in Show');
    expect(byName.get('MAC Convention 2024')?.enteredAnimalIds).toEqual([bob.id]);
  });
});
