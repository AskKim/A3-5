/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */
import { describe, expect, it } from 'vitest';
import type { Animal, BreedingRecord } from '../models';
import {
  applyFosterPairToNotes,
  findEligibleFosterDams,
  formatFosterSummary,
  parseFosterPairNote,
  stripFosterPairNote,
  utcDayDistance,
} from '../fosterPairing';

function makeAnimal(
  overrides: Partial<Animal> & { id: string; name: string; sex: 'Male' | 'Female' }
): Animal {
  return {
    tattoo: overrides.id.toUpperCase(),
    species: 'Rabbit',
    breed: 'Rex',
    variety: 'Black',
    status: 'Active',
    birthDateIso: '2025-01-01',
    weightGrams: 3500,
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
    createdAt: '2025-01-01T00:00:00.000Z',
    updatedAt: '2025-01-01T00:00:00.000Z',
    ...overrides,
  };
}

function makeBreeding(overrides: Partial<BreedingRecord> & { id: string }): BreedingRecord {
  return {
    species: 'Rabbit',
    sireId: 's1',
    sireName: 'Thumper',
    damId: 'd1',
    damName: 'Bramble',
    bredDateIso: '2026-04-01',
    expectedDueDateIso: '2026-05-02',
    actualBirthDateIso: '2026-05-03',
    status: 'Born',
    projectedCoiPercent: 0,
    liveCount: 6,
    stillbornCount: 0,
    fosteredCount: 0,
    weanedCount: 0,
    offspringCreated: false,
    notes: '',
    createdAt: '2026-04-01T00:00:00.000Z',
    updatedAt: '2026-05-03T00:00:00.000Z',
    ...overrides,
  };
}

const currentDam = makeAnimal({ id: 'd1', name: 'Bramble', sex: 'Female' });
const current = makeBreeding({ id: 'b-current', damId: 'd1', damName: 'Bramble', actualBirthDateIso: '2026-05-03' });

describe('fosterPairing (WO-80)', () => {
  it('measures whole UTC days across month and year edges', () => {
    expect(utcDayDistance('2026-05-03', '2026-05-13')).toBe(10);
    expect(utcDayDistance('2026-12-28', '2027-01-07')).toBe(10);
    expect(utcDayDistance('2026-05-13', '2026-05-03')).toBe(10);
    expect(utcDayDistance('2026-02-30', '2026-03-01')).toBeNull();
  });

  it('lists a same-species active mother inside the ±10 day UTC window and skips 11 days', () => {
    const animals = [
      currentDam,
      makeAnimal({ id: 'd2', name: 'Clover', sex: 'Female' }),
      makeAnimal({ id: 'd3', name: 'Sorrel', sex: 'Female' }),
    ];
    const records = [
      current,
      makeBreeding({ id: 'b-2', damId: 'd2', damName: 'Clover', actualBirthDateIso: '2026-05-13' }),
      makeBreeding({ id: 'b-3', damId: 'd3', damName: 'Sorrel', actualBirthDateIso: '2026-05-14' }),
    ];
    expect(findEligibleFosterDams(records, animals, current).map((a) => a.id)).toEqual(['d2']);
    expect(
      findEligibleFosterDams(
        [current, makeBreeding({ id: 'b-3', damId: 'd3', damName: 'Sorrel', actualBirthDateIso: '2026-04-23' })],
        animals,
        current
      ).map((a) => a.id)
    ).toEqual(['d3']);
  });

  it('never lists the current dam or the current record', () => {
    const animals = [currentDam, makeAnimal({ id: 'd2', name: 'Clover', sex: 'Female' })];
    const records = [
      current,
      makeBreeding({ id: 'b-self', damId: 'd1', damName: 'Bramble', actualBirthDateIso: '2026-05-04' }),
      makeBreeding({ id: 'b-2', damId: 'd2', damName: 'Clover', actualBirthDateIso: '2026-05-04' }),
    ];
    expect(findEligibleFosterDams(records, animals, current).map((a) => a.id)).toEqual(['d2']);
  });

  it('keeps other species, males and inactive or missing females out', () => {
    const animals = [
      currentDam,
      makeAnimal({ id: 'goat', name: 'Nanny', sex: 'Female', species: 'Goat' }),
      makeAnimal({ id: 'buck', name: 'Buck', sex: 'Male' }),
      makeAnimal({ id: 'retired', name: 'Hazel', sex: 'Female', status: 'Retired' }),
    ];
    const records = [
      current,
      makeBreeding({ id: 'b-goat', species: 'Goat', damId: 'goat', damName: 'Nanny', actualBirthDateIso: '2026-05-03' }),
      makeBreeding({ id: 'b-buck', damId: 'buck', damName: 'Buck', actualBirthDateIso: '2026-05-03' }),
      makeBreeding({ id: 'b-retired', damId: 'retired', damName: 'Hazel', actualBirthDateIso: '2026-05-03' }),
      makeBreeding({ id: 'b-missing', damId: 'ghost', damName: 'Ghost', actualBirthDateIso: '2026-05-03' }),
    ];
    expect(findEligibleFosterDams(records, animals, current)).toEqual([]);
  });

  it('returns no candidates when the current litter has no birth date yet', () => {
    const animals = [currentDam, makeAnimal({ id: 'd2', name: 'Clover', sex: 'Female' })];
    const records = [
      makeBreeding({ id: 'b-current', damId: 'd1', actualBirthDateIso: '' }),
      makeBreeding({ id: 'b-2', damId: 'd2', actualBirthDateIso: '2026-05-03' }),
    ];
    expect(findEligibleFosterDams(records, animals, records[0])).toEqual([]);
  });

  it('formats plain-English summaries for in, out, single and no foster counts', () => {
    expect(
      formatFosterSummary({ fosteredCount: 2, nurseDamName: 'Clover', geneticDamName: 'Bramble' })
    ).toBe(
      '2 kits fostered in: nurse dam Clover nurses them. Genetic parents stay unchanged on pedigrees (genetic dam: Bramble).'
    );
    expect(
      formatFosterSummary({ fosteredCount: -1, nurseDamName: 'Clover', geneticDamName: 'Bramble' })
    ).toBe(
      '1 kit fostered out: nurse dam Clover nurses them. Genetic parents stay unchanged on pedigrees (genetic dam: Bramble).'
    );
    expect(
      formatFosterSummary({ fosteredCount: 2, nurseDamName: '', geneticDamName: 'Bramble' })
    ).toBe(
      '2 kits fostered in. Pick a nurse dam to link. Genetic parents stay unchanged on pedigrees (genetic dam: Bramble).'
    );
    expect(
      formatFosterSummary({ fosteredCount: 0, nurseDamName: 'Clover', geneticDamName: 'Bramble' })
    ).toBe('No fostered kits. Genetic parents stay unchanged on pedigrees (genetic dam: Bramble).');
  });

  it('stores the linked pair in a note line and reads it back without touching other notes', () => {
    const saved = applyFosterPairToNotes('Healthy litter\nWatch the smallest kit.', {
      nurseDamId: 'd2',
      nurseDamName: 'Clover',
      geneticDamName: 'Bramble',
    });
    expect(saved.split('\n')).toEqual([
      'Healthy litter',
      'Watch the smallest kit.',
      'Foster pair: nurse dam Clover (genetic dam: Bramble) [nurse-id:d2]',
    ]);
    expect(parseFosterPairNote(saved)).toEqual({
      nurseDamId: 'd2',
      nurseDamName: 'Clover',
      geneticDamName: 'Bramble',
    });
    expect(stripFosterPairNote(saved)).toBe('Healthy litter\nWatch the smallest kit.');
    expect(parseFosterPairNote('Healthy litter')).toBeNull();
    expect(applyFosterPairToNotes(saved, { nurseDamId: 'd4', nurseDamName: 'Sorrel' }).split('\n')).toEqual([
      'Healthy litter',
      'Watch the smallest kit.',
      'Foster pair: nurse dam Sorrel [nurse-id:d4]',
    ]);
    expect(applyFosterPairToNotes(saved, null)).toBe('Healthy litter\nWatch the smallest kit.');
  });
});
