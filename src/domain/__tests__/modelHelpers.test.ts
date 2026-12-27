/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * Grouped model helpers: createEmptyAnimal defaults, record stamp normalization, BCP 47 language
 * tag normalization and weight input unit conversion.
 */

import { describe, expect, it } from 'vitest';
import { createEmptyAnimal, normalizeRecordStamps } from '../models';
import { normalizeBcp47LanguageTag } from '../models/primitives';
import { convertWeightInputUnit, parseWeightInputToGrams } from '../models/weightInput';

describe('createEmptyAnimal', () => {
  it('fills every defaulted animal field', () => {
    const animal = createEmptyAnimal({
      id: 'a1',
      name: 'Biscuit',
      species: 'Rabbit',
      sex: 'Female',
    });

    expect(animal).toMatchObject({
      id: 'a1',
      name: 'Biscuit',
      species: 'Rabbit',
      sex: 'Female',
      tattoo: '',
      breed: '',
      variety: '',
      status: 'Active',
      birthDateIso: '',
      weightGrams: 0,
      genotype: [],
      genotypeRaw: '',
      registrationNumber: '',
      grandChampionNumber: '',
      legsCount: 0,
      cageLocation: '',
      breederName: '',
      ownerName: '',
      sireId: '',
      damId: '',
      notes: '',
      createdAt: '',
      updatedAt: '',
    });
    expect(animal.archived).toBeUndefined();
    expect(animal.needsAttention).toBeUndefined();
  });

  it('lets a caller override status, flags, notes and timestamps', () => {
    const animal = createEmptyAnimal({
      id: 'anc-1',
      name: 'Reference Doe',
      species: 'Rabbit',
      sex: 'Male',
      status: 'Retired',
      archived: true,
      needsAttention: true,
      breed: 'Rex',
      notes: 'Reference ancestor synthesized from HerdBoss pedigree link.',
      createdAt: '2026-01-01T00:00:00.000Z',
      updatedAt: '2026-01-01T00:00:00.000Z',
    });

    expect(animal.status).toBe('Retired');
    expect(animal.archived).toBe(true);
    expect(animal.needsAttention).toBe(true);
    expect(animal.breed).toBe('Rex');
    expect(animal.notes).toBe('Reference ancestor synthesized from HerdBoss pedigree link.');
    expect(animal.createdAt).toBe('2026-01-01T00:00:00.000Z');
    expect(animal.weightGrams).toBe(0);
  });

  it('gives each call its own genotype array', () => {
    const first = createEmptyAnimal({ id: 'a', name: 'A', species: 'Rabbit', sex: 'Female' });
    const second = createEmptyAnimal({ id: 'b', name: 'B', species: 'Rabbit', sex: 'Female' });

    first.genotype.push({ locus: 'A', alleles: ['A', 'a'] } as never);

    expect(first.genotype).toHaveLength(1);
    expect(second.genotype).toHaveLength(0);
  });
});

describe('normalizeRecordStamps', () => {
  const FALLBACK = '2026-11-30T12:00:00.000Z';

  it('keeps a finite non-negative revision and floors it', () => {
    expect(normalizeRecordStamps({ _rev: 4.8 }, FALLBACK)).toEqual({
      _rev: 4,
      createdAt: FALLBACK,
      updatedAt: FALLBACK,
    });
    expect(normalizeRecordStamps({ _rev: 0 }, FALLBACK)._rev).toBe(0);
  });

  it('drops a revision that is missing, negative, non-finite or not a number', () => {
    for (const rev of [undefined, -1, Number.NaN, Number.POSITIVE_INFINITY, '3', null]) {
      expect(normalizeRecordStamps({ _rev: rev }, FALLBACK)).not.toHaveProperty('_rev');
    }
  });

  it('keeps real timestamps and falls back only for missing or empty ones', () => {
    const stamps = normalizeRecordStamps(
      { createdAt: '2026-01-02T03:04:05.000Z', updatedAt: '2026-02-03T04:05:06.000Z' },
      FALLBACK
    );
    expect(stamps).toEqual({
      createdAt: '2026-01-02T03:04:05.000Z',
      updatedAt: '2026-02-03T04:05:06.000Z',
    });

    const fallbackStamps = normalizeRecordStamps({ createdAt: '', updatedAt: 42 }, FALLBACK);
    expect(fallbackStamps.createdAt).toBe(FALLBACK);
    expect(fallbackStamps.updatedAt).toBe(FALLBACK);
  });
});

describe('normalizeBcp47LanguageTag', () => {
  it('lowercases the language subtag and uppercases a two-letter region', () => {
    expect(normalizeBcp47LanguageTag('en_us')).toBe('en-US');
    expect(normalizeBcp47LanguageTag('EN')).toBe('en');
    expect(normalizeBcp47LanguageTag('  fr_CA  ')).toBe('fr-CA');
  });

  it('title-cases a four-letter script subtag', () => {
    expect(normalizeBcp47LanguageTag('zh_hans_cn')).toBe('zh-Hans-CN');
  });

  it('keeps a three-digit region subtag lowercase', () => {
    expect(normalizeBcp47LanguageTag('en-419')).toBe('en-419');
  });

  it('returns an empty string for blank or non-string input', () => {
    expect(normalizeBcp47LanguageTag('')).toBe('');
    expect(normalizeBcp47LanguageTag('   ')).toBe('');
    expect(normalizeBcp47LanguageTag(undefined)).toBe('');
    expect(normalizeBcp47LanguageTag(null)).toBe('');
    expect(normalizeBcp47LanguageTag(42)).toBe('');
  });

  it('rejects a malformed language or subtag', () => {
    expect(normalizeBcp47LanguageTag('e')).toBe('');
    expect(normalizeBcp47LanguageTag('en-toolongsubtag')).toBe('');
    expect(normalizeBcp47LanguageTag('en-a-b-c-d')).toBe('');
  });
});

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

  it('keeps whole grams through kg and decimal-pound unit changes', () => {
    for (const unit of ['kg', 'lbs'] as const) {
      for (const grams of [1, 560, 4678, 4763, 18500]) {
        const shown = convertWeightInputUnit(String(grams), 'grams', unit);
        expect(parseWeightInputToGrams(shown, unit)).toBe(grams);
        expect(convertWeightInputUnit(shown, unit, 'grams')).toBe(String(grams));
      }
    }
  });

  it('re-displays a pound-ounce value in decimal pounds and back in words', () => {
    const original = '10#5';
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
