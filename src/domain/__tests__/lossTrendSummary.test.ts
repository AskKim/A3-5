import { describe, expect, it } from 'vitest';
import {
  buildLossTrendSummary,
  lossTrendAgeGroupOf,
  lossTrendCageZoneOf,
  lossTrendDateOf,
  lossTrendSeasonOf,
  lossTrendTagOf,
  UNSPECIFIED_LOSS_TREND_LABEL,
} from '../lossTrendSummary';
import { makeAnimal, makeSpeciesProfile } from './testFixtures';

describe('lossTrendSummary helpers', () => {
  it('groups blank tags, zones and dates as Unspecified', () => {
    const animal = makeAnimal('a1', {
      status: 'Deceased',
      birthDateIso: '',
      deceasedDateIso: '',
      deathCause: '',
      cageLocation: '',
    });
    expect(lossTrendTagOf(animal)).toBe(UNSPECIFIED_LOSS_TREND_LABEL);
    expect(lossTrendCageZoneOf(animal)).toBe(UNSPECIFIED_LOSS_TREND_LABEL);
    expect(lossTrendDateOf(animal)).toBe('');
    expect(lossTrendSeasonOf('')).toBe(UNSPECIFIED_LOSS_TREND_LABEL);
    expect(lossTrendAgeGroupOf(animal)).toBe(UNSPECIFIED_LOSS_TREND_LABEL);
  });

  it('reads a tag from deathCause', () => {
    const animal = makeAnimal('a2', { deathCause: 'Illness', status: 'Deceased', deceasedDateIso: '2025-06-10' });
    expect(lossTrendTagOf(animal)).toBe('Illness');
  });

  it('resolves a meteorological season from a UTC date', () => {
    expect(lossTrendSeasonOf('2025-01-15')).toBe('Winter 2025');
    expect(lossTrendSeasonOf('2025-07-04')).toBe('Summer 2025');
    expect(lossTrendSeasonOf('not-a-date')).toBe(UNSPECIFIED_LOSS_TREND_LABEL);
  });
});

describe('buildLossTrendSummary', () => {
  const rabbit = makeSpeciesProfile('Rabbit');

  it('summarizes normal loss records by tag, season, age and zone', () => {
    const animals = [
      makeAnimal('k1', {
        status: 'Deceased',
        birthDateIso: '2025-09-01',
        deceasedDateIso: '2025-12-10',
        deathCause: 'Illness',
        cageLocation: 'Hutch R-01',
      }),
      makeAnimal('j1', {
        status: 'Junior',
        birthDateIso: '2025-01-01',
        deceasedDateIso: '2025-12-10',
        deathCause: 'Predator',
        cageLocation: 'Hutch R-02',
      }),
      makeAnimal('s1', {
        status: 'Active',
        birthDateIso: '2023-01-01',
        deceasedDateIso: '2025-12-10',
        deathCause: '',
        cageLocation: '',
      }),
    ];
    const summary = buildLossTrendSummary(animals, rabbit);
    expect(summary.totalCount).toBe(3);
    expect(summary.isEmpty).toBe(false);
    expect(summary.byTag.find((x) => x.label === 'Illness')?.count).toBe(1);
    expect(summary.byTag.find((x) => x.label === 'Predator')?.count).toBe(1);
    expect(summary.byTag.find((x) => x.label === UNSPECIFIED_LOSS_TREND_LABEL)?.count).toBe(1);
    expect(summary.byAgeGroup.find((x) => x.label === 'Kit')?.count).toBe(1);
    expect(summary.byAgeGroup.find((x) => x.label === 'Junior')?.count).toBe(1);
    expect(summary.byAgeGroup.find((x) => x.label === 'Senior')?.count).toBe(1);
    expect(summary.byCageZone.find((x) => x.label === UNSPECIFIED_LOSS_TREND_LABEL)?.count).toBe(1);
    expect(summary.buckets.length).toBe(3);
  });

  it('is empty-safe', () => {
    const summary = buildLossTrendSummary([]);
    expect(summary.totalCount).toBe(0);
    expect(summary.isEmpty).toBe(true);
    expect(summary.buckets).toEqual([]);
    expect(summary.byTag).toEqual([]);
  });

  it('handles sparse records with missing fields', () => {
    const summary = buildLossTrendSummary([null as unknown, 42 as unknown, { tag: '  ' } as unknown]);
    expect(summary.totalCount).toBe(1);
    expect(summary.byTag[0].label).toBe(UNSPECIFIED_LOSS_TREND_LABEL);
  });

  it('accepts an options object', () => {
    const animals = [makeAnimal('x', { status: 'Deceased', deceasedDateIso: '2025-03-01', deathCause: 'Illness' })];
    const summary = buildLossTrendSummary({ animals, speciesProfile: rabbit });
    expect(summary.totalCount).toBe(1);
  });

  it('does not guess an age when birth date is missing', () => {
    const animal = makeAnimal('noage', { status: 'Active', birthDateIso: '', deceasedDateIso: '2025-03-01', deathCause: 'Illness' });
    const summary = buildLossTrendSummary([animal], rabbit);
    expect(summary.byAgeGroup[0].label).toBe(UNSPECIFIED_LOSS_TREND_LABEL);
  });

  it('keeps invalid inputs out of counts', () => {
    const summary = buildLossTrendSummary(undefined as unknown);
    expect(summary.isEmpty).toBe(true);
    expect(summary.totalCount).toBe(0);
  });
});
