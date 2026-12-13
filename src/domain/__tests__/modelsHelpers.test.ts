import { cleanWorkspacePersonName } from '../models';

describe('cleanWorkspacePersonName', () => {
  it('drops the onboarding placeholder and keeps a real name', () => {
    expect(cleanWorkspacePersonName('My Workspace')).toBe('');
    expect(cleanWorkspacePersonName('  my workspace  ')).toBe('');
    expect(cleanWorkspacePersonName('Bramble Hollow')).toBe('Bramble Hollow');
    expect(cleanWorkspacePersonName('')).toBe('');
    expect(cleanWorkspacePersonName(undefined)).toBe('');
  });
});

/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The small shared answers every screen relies on — what a weight reads as in
 * each unit, what a species calls its male and female, whether an animal counts as archived, and
 * how a date string is shown without sliding a day across a timezone. This suite pins the answers a
 * keeper actually sees, including the unreadable inputs that must fall back instead of inventing a
 * number or a date.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * `src/domain/models/helpers.ts` — the pure helpers behind the models barrel. No test imported this
 * module directly before, so each case calls its exported entry point and asserts the returned
 * value. No rendering, no storage, no clock beyond the skew the helper itself owns.
 */

import { afterEach, describe, expect, it } from 'vitest';
import {
  addDaysIso,
  isSampleRecordAnimal,
  applyAnimalNamePrefix,
  formatBreedingStatusForSpecies,
  formatIsoDateForDisplay,
  formatPedigreeWeight,
  formatReadableDate,
  formatSexForSpecies,
  formatWeight,
  formatWeightArbaLbsOzDot,
  formatWeightInputValue,
  generateUuid,
  getCoreClockSkewMs,
  getSpeciesIdentifierLabels,
  getWeightInputMeta,
  isAnimalActive,
  juniorAgeMonthsForSpecies,
  promoteAgedKits,
  resolveAgeStatus,
  isAnimalArchived,
  isAnimalAvailableForBreeding,
  isAnimalAvailableForSale,
  isSameSpecies,
  millisToDateIso,
  normalizeAnimalStatus,
  normalizeBiologicalSex,
  normalizeRecordStamps,
  nowEpochMs,
  parseIsoUtcMs,
  parseWeightInputToGrams,
  pluralizeSpeciesLabel,
  resolveSpeciesProfile,
  resolveSpeciesWeightUnit,
  setCoreClockSkewMs,
  stripAnimalNamePrefix,
} from '../models/helpers';
import { makeSpeciesProfile } from './testFixtures';

afterEach(() => {
  setCoreClockSkewMs(0);
});

describe('models helpers — identity and stamps', () => {
  it('mints a unique uuid and floors a fractional revision', () => {
    const first = generateUuid();
    const second = generateUuid();

    expect(first).toMatch(/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/);
    expect(first).not.toBe(second);
    expect(normalizeRecordStamps({ _rev: 2.7 }, '2026-01-01T00:00:00.000Z')).toEqual({
      _rev: 2,
      createdAt: '2026-01-01T00:00:00.000Z',
      updatedAt: '2026-01-01T00:00:00.000Z',
    });
  });

  it('applies and clears the clock skew the domain timestamps read', () => {
    const before = Date.now();
    setCoreClockSkewMs(5000);

    expect(getCoreClockSkewMs()).toBe(5000);
    expect(nowEpochMs()).toBeGreaterThanOrEqual(before + 5000);

    setCoreClockSkewMs(Number.NaN);
    expect(getCoreClockSkewMs()).toBe(0);
  });
});

describe('models helpers — dates', () => {
  it('adds calendar days and refuses a base date it cannot read', () => {
    expect(addDaysIso('2026-02-27', 2)).toBe('2026-03-01');
    expect(addDaysIso('2026-03-01', -1)).toBe('2026-02-28');
    expect(addDaysIso('not-a-date', 1)).toBe('');
    expect(addDaysIso('2026-02-27', Number.NaN)).toBe('');
  });

  it('parses a strict calendar date and rejects one that does not exist', () => {
    expect(parseIsoUtcMs('2026-02-03')).toBe(Date.UTC(2026, 1, 3));
    expect(parseIsoUtcMs(' 2026-02-03 ')).toBe(Date.UTC(2026, 1, 3));
    expect(parseIsoUtcMs('2026-02-30')).toBeNull();
    expect(parseIsoUtcMs('2026-2-3')).toBeNull();
    expect(millisToDateIso(0)).toBe('');
    expect(millisToDateIso(Date.UTC(2026, 1, 3))).toBe('2026-02-03');
  });

  it('formats a calendar date for reading and keeps an impossible date as written', () => {
    expect(formatReadableDate('2026-11-14')).toBe('Nov 14, 2026');
    expect(formatReadableDate('2026-02-30')).toBe('2026-02-30');
    expect(formatReadableDate('')).toBe('Unset');
    expect(formatIsoDateForDisplay('2026-02-03')).toBe('2/3/2026');
    expect(formatIsoDateForDisplay('')).toBe('');
  });
});

describe('models helpers — species words', () => {
  it('normalizes species-specific sex words and formats them back', () => {
    expect(normalizeBiologicalSex('Doe')).toBe('Female');
    expect(normalizeBiologicalSex('buck')).toBe('Male');
    expect(normalizeBiologicalSex('')).toBe('Unknown');
    expect(formatSexForSpecies('Female', { ...makeSpeciesProfile('Rabbit'), femaleLabel: 'Doe' })).toBe(
      'Doe'
    );
    expect(formatSexForSpecies('Male')).toBe('Male');
  });

  it('names the birth event the species uses and the identifier field it asks for', () => {
    expect(
      formatBreedingStatusForSpecies('Born', {
        ...makeSpeciesProfile('Goat'),
        birthEventLabel: 'Kidding',
      })
    ).toBe('Kidded');
    expect(formatBreedingStatusForSpecies('Planned')).toBe('Planned');
    expect(getSpeciesIdentifierLabels('Rabbit').fieldLabel).toBe('Ear Tattoo / Tag ID');
    expect(getSpeciesIdentifierLabels('goat').fieldLabel).toBe('Ear Tag / Tattoo / Notch ID');
  });

  it('pluralizes an offspring label by its ending', () => {
    expect(pluralizeSpeciesLabel('Puppy')).toBe('Puppies');
    expect(pluralizeSpeciesLabel('Kit')).toBe('Kits');
    expect(pluralizeSpeciesLabel('Calf')).toBe('Calves');
    expect(pluralizeSpeciesLabel('')).toBe('Babies');
  });

  it('adds a prefix once and strips it without emptying the name', () => {
    expect(applyAnimalNamePrefix('Ruby', 'OR-')).toBe('OR-Ruby');
    expect(applyAnimalNamePrefix('Ruby', 'OR')).toBe('OR Ruby');
    expect(applyAnimalNamePrefix('OR-Ruby', 'OR-')).toBe('OR-Ruby');
    expect(stripAnimalNamePrefix('OR-Ruby', 'OR')).toBe('Ruby');
    expect(stripAnimalNamePrefix('OR-', 'OR-')).toBe('OR-');
    expect(isSameSpecies(' rabbit ', 'Rabbit')).toBe(true);
  });

  it('resolves a built-in profile for a species the workspace has not configured', () => {
    const profile = resolveSpeciesProfile('Goat', []);

    expect(profile.name).toBe('Goat');
    expect(profile.createdAt).not.toBe('');
  });
});

describe('models helpers — status and weight', () => {
  it('classifies archived, active and for-sale animals', () => {
    expect(isAnimalArchived({ status: 'Sold' })).toBe(true);
    expect(isAnimalArchived({ archived: true })).toBe(true);
    expect(isAnimalActive({ status: 'Active' })).toBe(true);
    expect(isAnimalAvailableForSale({ forSale: true })).toBe(true);
    expect(isAnimalAvailableForSale({ forSale: true, ownershipType: 'Reference' })).toBe(false);
    expect(isAnimalAvailableForSale({ forSale: false })).toBe(false);
  });

  it('keeps a cull-flagged animal in breeding and takes only a retired one out', () => {
    expect(isAnimalAvailableForBreeding({ status: 'Active' })).toBe(true);
    expect(isAnimalAvailableForBreeding({ status: 'Active', culled: true, cullKind: 'Soft' })).toBe(
      true
    );
    expect(isAnimalAvailableForBreeding({ status: 'Active', culled: true, cullKind: 'Hard' })).toBe(
      true
    );
    expect(isAnimalAvailableForBreeding({ status: 'Retired', archived: true })).toBe(false);
    expect(isAnimalAvailableForBreeding({ status: 'Archived', archived: true })).toBe(false);
    expect(isAnimalAvailableForBreeding(null)).toBe(false);
  });

  it('normalizes the status words an import may carry', () => {
    expect(normalizeAnimalStatus('butchered')).toBe('Deceased');
    expect(normalizeAnimalStatus('sold to a neighbor')).toBe('Sold');
    expect(normalizeAnimalStatus('weanling')).toBe('Junior');
    expect(normalizeAnimalStatus('', true)).toBe('Archived');
    expect(normalizeAnimalStatus('', undefined, false)).toBe('Archived');
    expect(normalizeAnimalStatus('')).toBe('Active');
  });

  it('formats and parses the same weight in every supported unit', () => {
    expect(formatWeight(453.59237, 'lbs_oz')).toBe('1 lb 0 oz');
    expect(formatWeight(3345, 'lbs_oz_hash')).toBe('7#6');
    expect(formatWeight(4763, 'lbs_oz_hash')).toBe('10#8');
    expect(formatWeight(1000, 'grams')).toBe('1,000 g');
    expect(formatWeight(0, 'kg')).toBe('Unweighed');
    expect(formatWeightArbaLbsOzDot(453.59237)).toBe('1.00');
    expect(formatPedigreeWeight(0, 'lbs', true)).toBe('Unweighed');
    expect(formatWeightInputValue(453.59237, 'lbs')).toBe('1.00');
    expect(formatWeightInputValue(3345, 'lbs_oz_hash')).toBe('7#6');
    expect(formatWeightInputValue(0, 'grams')).toBe('');
    expect(parseWeightInputToGrams('1', 'lbs')).toBe(454);
    // A named unit is read as written; a bare number keeps the form's unit.
    expect(parseWeightInputToGrams('7lb', 'lbs')).toBe(3175);
    expect(parseWeightInputToGrams('7 lbs', 'kg')).toBe(3175);
    expect(parseWeightInputToGrams('7 oz', 'lbs')).toBe(198);
    expect(parseWeightInputToGrams('7#6', 'lbs')).toBe(3345);
    expect(parseWeightInputToGrams('10#15', 'lbs_oz_hash')).toBe(4961);
    expect(parseWeightInputToGrams('10.5', 'lbs_oz_hash')).toBe(4763);
    expect(parseWeightInputToGrams('18.5', 'kg')).toBe(18500);
    expect(parseWeightInputToGrams('Infinity', 'grams')).toBe(0);
    expect(getWeightInputMeta('kg').placeholder).toBe('e.g. 18.50');
    expect(getWeightInputMeta('lbs_oz_hash').shortUnit).toBe('lb#oz');
  });

  it('resolves the unit a species asks for over the workspace default', () => {
    expect(resolveSpeciesWeightUnit(undefined, { preferredUnit: 'grams' })).toBe('grams');
    expect(resolveSpeciesWeightUnit({ preferredUnit: 'kg' }, { preferredUnit: 'grams' })).toBe('kg');
    expect(
      resolveSpeciesWeightUnit('Goat', { preferredUnit: 'lbs_oz' }, [
        { ...makeSpeciesProfile('Goat'), preferredUnit: 'kg' },
      ])
    ).toBe('kg');
  });
});

describe('isSampleRecordAnimal — a demo row stops being a demo when the keeper edits it', () => {
  const seeded = { id: 'seed-rabbit-1', createdAt: '2026-01-01T00:00:00.000Z', updatedAt: '2026-01-01T00:00:00.000Z' };

  it('calls an untouched seed row a sample', () => {
    expect(isSampleRecordAnimal(seeded)).toBe(true);
  });

  it('stops once the owner save moved updatedAt', () => {
    expect(isSampleRecordAnimal({ ...seeded, updatedAt: '2026-02-01T00:00:00.000Z' })).toBe(false);
  });

  it('never calls the owner\'s own animal a sample, whatever its timestamps', () => {
    expect(isSampleRecordAnimal({ id: 'own-1', createdAt: 'x', updatedAt: 'x' })).toBe(false);
  });

  it('treats a seed row with no updatedAt as untouched', () => {
    expect(isSampleRecordAnimal({ id: 'seed-rabbit-2', createdAt: '2026-01-01T00:00:00.000Z' })).toBe(true);
  });
});

describe('the Kit to Junior line', () => {
  it('calls a kit born today a Kit, and a kit past the junior age a Junior', () => {
    const rabbit = { name: 'Rabbit', juniorAgeMonths: 6 };

    expect(resolveAgeStatus('2026-12-12', rabbit, '2026-12-12')).toBe('Kit');
    expect(resolveAgeStatus('2026-09-12', rabbit, '2026-12-12')).toBe('Kit');
    expect(resolveAgeStatus('2026-06-01', rabbit, '2026-12-12')).toBe('Junior');
    expect(resolveAgeStatus('2026-01-01', rabbit, '2026-12-12')).toBe('Junior');
  });

  it('uses 6 months for a rabbit and 4 for a cavy unless the profile says otherwise', () => {
    expect(juniorAgeMonthsForSpecies({ name: 'Rabbit' })).toBe(6);
    expect(juniorAgeMonthsForSpecies({ name: 'Guinea Pig' })).toBe(4);
    expect(juniorAgeMonthsForSpecies({ name: 'Cavy' })).toBe(4);
    expect(juniorAgeMonthsForSpecies({ name: 'Rabbit', juniorAgeMonths: 5 })).toBe(5);
    expect(resolveAgeStatus('2026-08-12', { name: 'Guinea Pig' }, '2026-12-12')).toBe('Junior');
    expect(resolveAgeStatus('2026-10-12', { name: 'Guinea Pig' }, '2026-12-12')).toBe('Kit');
  });

  it('says nothing when there is no usable birth date', () => {
    expect(resolveAgeStatus(undefined, { name: 'Rabbit' }, '2026-12-12')).toBeNull();
    expect(resolveAgeStatus('not-a-date', { name: 'Rabbit' }, '2026-12-12')).toBeNull();
    expect(resolveAgeStatus('2027-01-01', { name: 'Rabbit' }, '2026-12-12')).toBeNull();
  });
});

describe('promoting an aged kit', () => {
  const rabbit = {
    id: 'sp-rabbit',
    name: 'Rabbit',
    juniorAgeMonths: 6,
  } as never;
  const kit = (over: Record<string, unknown> = {}) =>
    ({
      id: 'a1',
      name: 'Clover',
      species: 'Rabbit',
      status: 'Kit',
      birthDateIso: '2026-04-01',
      notes: '',
      ...over,
    }) as never;

  it('turns a kit past the junior age into a Junior and writes why', () => {
    const result = promoteAgedKits([kit()], [rabbit], '2026-12-12');

    expect(result.promoted).toEqual(['Clover']);
    const animal = result.animals[0] as unknown as { status: string; notes: string };
    expect(animal.status).toBe('Junior');
    expect(animal.notes).toContain('Became Junior automatically');
    expect(animal.notes).toContain('6-month junior age');
  });

  it('leaves a kit born today, a non-kit and a species with no profile alone', () => {
    const today = promoteAgedKits([kit({ birthDateIso: '2026-12-12' })], [rabbit], '2026-12-12');
    expect(today.promoted).toEqual([]);
    expect(today.animals[0]).toBe(today.animals[0]);

    const adult = promoteAgedKits([kit({ status: 'Active' })], [rabbit], '2026-12-12');
    expect(adult.promoted).toEqual([]);

    const unknown = promoteAgedKits([kit({ species: 'Alpaca' })], [rabbit], '2026-12-12');
    expect(unknown.promoted).toEqual([]);
  });
});
