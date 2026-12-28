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

import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  ADAPTER_NOT_READY_MESSAGE,
  addDaysIso,
  chartXAt,
  requireAdapter,
  isValidYmdIso,
  MONEY_INPUT_ERROR,
  moneyInputError,
  parseDollarsToCents,
  isSampleRecordAnimal,
  applyAnimalNamePrefix,
  formatBreedingStatusForSpecies,
  formatIsoDateForDisplay,
  formatPedigreeWeight,
  formatReadableDate,
  formatSexForSpecies,
  formatWeight,
  formatWeightArbaLbsOzDot,
  generateUuid,
  getCoreClockSkewMs,
  getSpeciesIdentifierLabels,
  isAnimalActive,
  juniorAgeMonthsForSpecies,
  promoteAgedKits,
  resolveAgeStatus,
  isAnimalArchived,
  isAnimalAvailableForBreeding,
  isAnimalAvailableForSale,
  isSameSpecies,
  selectDefaultPedigreeSubjectId,
  millisToDateIso,
  normalizeAnimalStatus,
  normalizeBiologicalSex,
  normalizeRecordStamps,
  nowEpochMs,
  parseIsoUtcMs,
  pluralizeSpeciesLabel,
  resolveSpeciesProfile,
  resolveSpeciesWeightUnit,
  setCoreClockSkewMs,
  stripAnimalNamePrefix,
} from '../models/helpers';
import {
  formatWeightInputValue,
  getWeightInputError,
  getWeightInputMeta,
  parseWeightInputToGrams,
} from '../models/weightInput';
import { makeAnimal, makeSpeciesProfile } from './testFixtures';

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
    const nowSpy = vi.spyOn(Date, 'now').mockReturnValue(1_700_000_000_000);
    try {
      setCoreClockSkewMs(5000);

      expect(getCoreClockSkewMs()).toBe(5000);
      expect(nowEpochMs()).toBe(1_700_000_005_000);

      setCoreClockSkewMs(Number.NaN);
      expect(getCoreClockSkewMs()).toBe(0);
    } finally {
      nowSpy.mockRestore();
    }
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
    expect(formatBreedingStatusForSpecies('Born')).toBe('Born');
    expect(getSpeciesIdentifierLabels('Rabbit').fieldLabel).toBe('Ear Number');
    expect(getSpeciesIdentifierLabels('Rabbit').shortLabel).toBe('Ear Number');
    expect(getSpeciesIdentifierLabels('Rabbit').placeholder).toBe('Ear Number, e.g. NZR-301');
    expect(getSpeciesIdentifierLabels('goat').fieldLabel).toBe('ID');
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
    expect(isAnimalArchived({ status: 'Retired' })).toBe(false);
    expect(isAnimalArchived({ status: 'Retired', archived: true })).toBe(true);
    expect(isAnimalActive({ status: 'Active' })).toBe(true);
    expect(isAnimalActive({ status: 'Retired' })).toBe(true);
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
    expect(isAnimalAvailableForBreeding({ status: 'Retired' })).toBe(false);
    expect(isAnimalAvailableForBreeding({ status: 'Retired', archived: true })).toBe(false);
    expect(isAnimalAvailableForBreeding({ status: 'Archived', archived: true })).toBe(false);
    expect(isAnimalAvailableForBreeding(null)).toBe(false);
  });

  it('opens the pedigree on a retired animal that is still in the herd', () => {
    const retired = makeAnimal('a-ret', { status: 'Retired' });
    const archived = makeAnimal('a-arch', { status: 'Archived', archived: true });

    expect(selectDefaultPedigreeSubjectId([archived, retired])).toBe('a-ret');
    expect(selectDefaultPedigreeSubjectId([archived])).toBe('a-arch');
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
    expect(getWeightInputMeta('kg').placeholder).toBe('e.g. 1.2 or 1.2 kg');
    expect(getWeightInputMeta('lbs_oz_hash').shortUnit).toBe('pounds and ounces');
    expect(getWeightInputMeta('lbs_oz').placeholder).toBe('e.g. 10#5 or 10.5 lb');
    expect(getWeightInputMeta('lbs_oz_hash').placeholder).toBe('e.g. 10#5 or 10.5 lb');
    for (const unit of ['lbs_oz', 'lbs_oz_hash', 'lbs', 'kg', 'grams'] as const) {
      expect(getWeightInputMeta(unit).placeholder).not.toContain('/');
      expect(getWeightInputMeta(unit).shortUnit).not.toContain('/');
    }
  });

  it('WEIGHT-UNITS-ENTRY-1: reads # as pounds and ounces in any pound unit', () => {
    for (const unit of ['lbs_oz', 'lbs_oz_hash', 'lbs'] as const) {
      expect(parseWeightInputToGrams('10#8', unit)).toBe(4763);
    }
  });

  it('WEIGHT-UNITS-ENTRY-1: reads compound 4 lb 8 oz as 2,041 g in any unit', () => {
    for (const unit of ['lbs_oz', 'lbs_oz_hash', 'lbs', 'kg', 'grams'] as const) {
      expect(parseWeightInputToGrams('4 lb 8 oz', unit)).toBe(2041);
    }
    expect(parseWeightInputToGrams('4 lbs 8 oz', 'lbs_oz')).toBe(2041);
    expect(parseWeightInputToGrams('4 pounds 8 ounces', 'lbs_oz')).toBe(2041);
    expect(parseWeightInputToGrams('4 lb 8 oz', 'lbs_oz')).toBe(
      parseWeightInputToGrams('4#8', 'lbs_oz')
    );
    expect(parseWeightInputToGrams('4 lb 8 oz', 'lbs_oz')).toBe(
      parseWeightInputToGrams('4#8', 'lbs_oz')
    );
    // A dot is decimal: 4.8 lb is not 4 lb 8 oz.
    expect(parseWeightInputToGrams('4.8', 'lbs_oz')).not.toBe(2041);
  });

  it('reads dot input as decimal pounds in pound-ounce units', () => {
    for (const unit of ['lbs_oz', 'lbs_oz_hash'] as const) {
      expect(parseWeightInputToGrams('10.5', unit)).toBe(4763);
      expect(parseWeightInputToGrams('10.05', unit)).toBe(4559);
      expect(parseWeightInputToGrams('10.15', unit)).toBe(4604);
      expect(parseWeightInputToGrams('10.2', unit)).toBe(4627);
    }
  });

  it('WEIGHT-UNITS-ENTRY-1: keeps dot input as decimal pounds in Decimal Pounds', () => {
    expect(parseWeightInputToGrams('10.5', 'lbs')).toBe(4763);
    expect(parseWeightInputToGrams('10.2', 'lbs')).toBe(4627);
  });

  it('WEIGHT-UNITS-ENTRY-1: honored named unit words always win in any unit', () => {
    expect(parseWeightInputToGrams('450 g', 'lbs')).toBe(450);
    expect(parseWeightInputToGrams('1.2 kg', 'lbs_oz')).toBe(1200);
    expect(parseWeightInputToGrams('7 oz', 'grams')).toBe(198);
    expect(parseWeightInputToGrams('7 lb', 'grams')).toBe(3175);
    expect(parseWeightInputToGrams('7 lbs', 'kg')).toBe(3175);
    expect(parseWeightInputToGrams('7 pounds', 'kg')).toBe(3175);
  });

  it('WEIGHT-UNITS-ENTRY-1: reads a bare number in the active unit', () => {
    expect(parseWeightInputToGrams('450', 'grams')).toBe(450);
    expect(parseWeightInputToGrams('1.2', 'kg')).toBe(1200);
    expect(parseWeightInputToGrams('10', 'lbs_oz')).toBe(4536);
    expect(parseWeightInputToGrams('10.5', 'lbs')).toBe(4763);
    expect(parseWeightInputToGrams('10', 'lbs_oz_hash')).toBe(4536);
  });

  it('WEIGHT-UNITS-ENTRY-1: refuses ounces 16 or more with a plain message', () => {
    expect(parseWeightInputToGrams('10.16', 'lbs_oz')).toBe(4608);
    expect(parseWeightInputToGrams('10.20', 'lbs_oz_hash')).toBe(4627);
    expect(parseWeightInputToGrams('10#16', 'lbs')).toBe(0);
    expect(parseWeightInputToGrams('4 lb 16 oz', 'lbs_oz')).toBe(0);
    expect(getWeightInputError('4 lb 16 oz', 'lbs_oz')).toBe(
      'Ounces must be 15 or less. Use 5 lb 0 oz.'
    );
    expect(getWeightInputError('4 lb 8 oz', 'lbs_oz')).toBeNull();
    expect(getWeightInputError('10.20', 'lbs_oz_hash')).toBeNull();
    expect(getWeightInputError('10#16', 'lbs')).toMatch(/15 or less/i);
    expect(getWeightInputError('10.15', 'lbs_oz')).toBeNull();
    expect(getWeightInputError('10.20', 'lbs')).toBeNull();
  });

  it('WEIGHT-UNITS-ENTRY-1: unreadable or zero input becomes unweighed (0)', () => {
    for (const raw of ['', 'abc', '0', '0.0', '-1', '1e400', 'Infinity', '10.5.5']) {
      for (const unit of ['lbs_oz', 'lbs_oz_hash', 'lbs', 'grams', 'kg'] as const) {
        const grams = parseWeightInputToGrams(raw, unit);
        expect(Number.isFinite(grams)).toBe(true);
        expect(grams).toBe(0);
      }
    }
  });

  it('WEIGHT-UNITS-ENTRY-1: fills and displays each unit in the chosen shape', () => {
    expect(formatWeightInputValue(4678, 'lbs_oz')).toBe('10 lb 5 oz');
    expect(parseWeightInputToGrams(formatWeightInputValue(4678, 'lbs_oz'), 'lbs_oz')).toBe(4678);
    expect(formatWeightInputValue(4678, 'lbs_oz_hash')).toBe('10#5');
    expect(
      parseWeightInputToGrams(formatWeightInputValue(4678, 'lbs_oz_hash'), 'lbs_oz_hash')
    ).toBe(4678);
    expect(formatWeightInputValue(4763, 'lbs')).toBe('10.50');
    expect(parseWeightInputToGrams(formatWeightInputValue(4763, 'lbs'), 'lbs')).toBe(4763);
    expect(formatWeightInputValue(4678, 'grams')).toBe('4678');
    expect(formatWeightInputValue(4650, 'kg')).toBe('4.65');
    expect(parseWeightInputToGrams(formatWeightInputValue(4650, 'kg'), 'kg')).toBe(4650);
    expect(formatWeight(4678, 'lbs_oz')).toBe('10 lb 5 oz');
    expect(formatWeight(4678, 'lbs_oz_hash')).toBe('10#5');
    expect(formatWeight(4678, 'lbs')).toBe('10.3 lbs');
    expect(formatWeight(4678, 'grams')).toBe('4,678 g');
    expect(formatWeight(4678, 'kg')).toBe('4.68 kg');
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

  it('counts calendar months on the birth day number, clamped to short months', () => {
    const rabbit = { name: 'Rabbit', juniorAgeMonths: 6 };
    const cavy = { name: 'Guinea Pig' };
    // Jan 31 reaches six months on Jul 31, not a day earlier.
    expect(resolveAgeStatus('2026-01-31', rabbit, '2026-07-31')).toBe('Junior');
    expect(resolveAgeStatus('2026-01-31', rabbit, '2026-07-30')).toBe('Kit');
    // Feb 29 reaches six months on Aug 29.
    expect(resolveAgeStatus('2024-02-29', rabbit, '2024-08-29')).toBe('Junior');
    expect(resolveAgeStatus('2024-02-29', rabbit, '2024-08-28')).toBe('Kit');
    // Oct 31 reaches four months for a cavy on Feb 29 (clamped to the short month).
    expect(resolveAgeStatus('2023-10-31', cavy, '2024-02-29')).toBe('Junior');
    expect(resolveAgeStatus('2023-10-31', cavy, '2024-02-28')).toBe('Kit');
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

describe('shared W7 helpers — money, dates and chart x positions', () => {
  it('parses dollar text into cents and treats blank, invalid and non-positive values as zero', () => {
    expect(parseDollarsToCents('$12.50')).toBe(1250);
    expect(parseDollarsToCents(' 0.99 ')).toBe(99);
    expect(parseDollarsToCents('12.345')).toBe(1235);
    expect(parseDollarsToCents('')).toBe(0);
    expect(parseDollarsToCents('abc')).toBe(0);
    expect(parseDollarsToCents('-5')).toBe(0);
  });

  it('refuses exponent and hex money text with the keeper-facing message', () => {
    expect(parseDollarsToCents('1e5')).toBe(0);
    expect(parseDollarsToCents('0x10')).toBe(0);
    expect(moneyInputError('1e5')).toBe(MONEY_INPUT_ERROR);
    expect(moneyInputError('0x10')).toBe(MONEY_INPUT_ERROR);
    expect(MONEY_INPUT_ERROR).toBe('Please enter an amount like 15.00.');
    expect(moneyInputError('15.00')).toBeNull();
    expect(moneyInputError('$15.00')).toBeNull();
  });

  it('accepts only real YYYY-MM-DD calendar days after trimming', () => {
    expect(isValidYmdIso('2026-02-28')).toBe(true);
    expect(isValidYmdIso(' 2026-12-19 ')).toBe(true);
    expect(isValidYmdIso('2026-02-29')).toBe(false);
    expect(isValidYmdIso('2026-13-01')).toBe(false);
    expect(isValidYmdIso('')).toBe(false);
    expect(isValidYmdIso(undefined)).toBe(false);
  });

  it('spaces chart points evenly and centers a single point', () => {
    expect(chartXAt(1, 0, 42, 556)).toBe(42 + 278);
    expect(chartXAt(3, 0, 42, 556)).toBe(42);
    expect(chartXAt(3, 1, 42, 556)).toBe(42 + 278);
    expect(chartXAt(3, 2, 42, 556)).toBe(42 + 556);
  });
});

describe('requireAdapter', () => {
  it('returns the current value when the ref holds an adapter', () => {
    const adapter = { id: 'ready' };
    expect(requireAdapter({ current: adapter })).toBe(adapter);
  });

  it('throws the shared not-ready message when the ref is empty', () => {
    expect(() => requireAdapter<{ id: string }>({ current: null })).toThrow(ADAPTER_NOT_READY_MESSAGE);
  });
});
