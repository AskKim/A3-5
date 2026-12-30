import { describe, it, expect } from 'vitest';
import {
  summarizeGcLegProgress,
  computeGcLegProgress,
  groupAnimalsByLegs,
  getAnimalGcLegProgress,
  countShowsBySanctionYtd,
  isSeniorEligible,
  hasWeightEligible,
  isValidYmd,
  normalizeYmd,
  addDaysYmd,
  diffDaysYmd,
  GC_LEG_TARGET,
} from '../gcLegProgress';
import type { Animal, CareLog, ShowEvent } from '../models';

function makeAnimal(over: Partial<Animal> = {}): Animal {
  return {
    id: 'a1',
    tattoo: 'T1',
    name: 'Doe',
    species: 'Rabbit',
    breed: 'Rex',
    variety: 'Black',
    sex: 'Doe',
    status: 'Active',
    birthDateIso: '2024-01-01',
    weightGrams: 1000,
    genotype: [],
    genotypeRaw: '',
    registrationNumber: '',
    grandChampionNumber: '',
    legsCount: 0,
    cageLocation: '',
    breederName: '',
    ownerName: '',
    ...over,
  } as Animal;
}

function makeShow(over: Partial<ShowEvent> = {}): ShowEvent {
  return {
    id: 's1',
    species: 'Rabbit',
    name: 'Spring Show',
    location: 'Fairgrounds',
    sanctioningBody: 'ARBA',
    eventDateIso: '2026-06-15',
    entryDeadlineIso: '',
    enteredAnimalIds: [],
    notes: '',
    createdAt: '2024-01-01T00:00:00.000Z',
    updatedAt: '2024-01-01T00:00:00.000Z',
    ...over,
  } as ShowEvent;
}

function makeCareLog(over: Partial<CareLog> = {}): CareLog {
  return {
    id: 'c1',
    species: 'Rabbit',
    animalId: 'a1',
    dateIso: '2026-06-15',
    type: 'Show / Leg',
    title: 'Show leg',
    weightGrams: 0,
    showLegEarned: true,
    notes: '',
    createdAt: '2024-01-01T00:00:00.000Z',
    updatedAt: '2024-01-01T00:00:00.000Z',
    ...over,
  } as CareLog;
}

describe('gcLegProgress', () => {
  it('normal flow groups animals by legs', () => {
    const a0 = makeAnimal({ id: 'a0', legsCount: 0, grandChampionNumber: '' });
    const a1 = makeAnimal({ id: 'a1', legsCount: 1 });
    const a2 = makeAnimal({ id: 'a2', legsCount: 2 });
    const a3 = makeAnimal({ id: 'a3', legsCount: 3, grandChampionNumber: 'GC-1' });
    const summary = summarizeGcLegProgress([a0, a1, a2, a3], [], [], '2026-06-20');
    expect(summary.totalAnimals).toBe(4);
    expect(summary.none).toBe(1);
    expect(summary.oneThird).toBe(1);
    expect(summary.twoThirds).toBe(1);
    expect(summary.threeThirds).toBe(1);
    expect(summary.at1).toBe(1);
    expect(summary.at2).toBe(1);
    expect(summary.at3).toBe(1);
    expect(summary.gcCount).toBe(1);
  });

  it('empty records safe', () => {
    const summary = summarizeGcLegProgress([], [], [], '2026-06-20');
    expect(summary.totalAnimals).toBe(0);
    expect(summary.none).toBe(0);
    expect(summary.oneThird).toBe(0);
    expect(summary.twoThirds).toBe(0);
    expect(summary.threeThirds).toBe(0);
    expect(summary.ytdShowCount).toBe(0);
    expect(summary.ytdClubs).toEqual([]);
  });

  it('sparse records safe', () => {
    const summary = summarizeGcLegProgress([null, { id: 'x' }, 42] as any, null, undefined, 'bad-date');
    expect(summary.totalAnimals).toBe(1);
  });

  it('invalid inputs do not throw', () => {
    expect(() => summarizeGcLegProgress('nope' as any)).not.toThrow();
    expect(() => summarizeGcLegProgress({ animals: 'bad' } as any)).not.toThrow();
  });

  it('boundary: legsCount 3 counts as 3/3', () => {
    const a = makeAnimal({ legsCount: 3 });
    const summary = summarizeGcLegProgress([a], [], [], '2026-06-20');
    expect(summary.threeThirds).toBe(1);
    expect(summary.atThreeThirds).toBe(1);
  });

  it('YTD club/sanction counts', () => {
    const shows = [
      makeShow({ id: 's1', sanctioningBody: 'ARBA', eventDateIso: '2026-03-01' }),
      makeShow({ id: 's2', sanctioningBody: 'ARBA', eventDateIso: '2026-05-01' }),
      makeShow({ id: 's3', sanctioningBody: 'Specialty Club', eventDateIso: '2025-05-01' }),
    ];
    const summary = summarizeGcLegProgress([], shows, [], '2026-06-20');
    expect(summary.ytdShowCount).toBe(2);
    expect(summary.ytdSanctionCounts['ARBA']).toBe(2);
    expect(summary.ytdClubCounts['ARBA']).toBe(2);
    const counts = countShowsBySanctionYtd(shows, 2026, '2026-06-20');
    expect(counts['ARBA']).toBe(2);
  });

  it('care log leg counts', () => {
    const a = makeAnimal({ id: 'a1', legsCount: 0 });
    const log = makeCareLog({ animalId: 'a1', showLegEarned: true });
    const summary = summarizeGcLegProgress([a], [], [log], '2026-06-20');
    // effectiveLegs at least 1 from care log
    expect(summary.animals[0].effectiveLegs).toBeGreaterThanOrEqual(1);
  });

  it('groupAnimalsByLegs works', () => {
    const a1 = makeAnimal({ id: 'a1', legsCount: 1 });
    const groups = groupAnimalsByLegs([a1], [], [], '2026-06-20');
    expect(groups['1/3'].length).toBe(1);
  });

  it('getAnimalGcLegProgress works', () => {
    const a = makeAnimal({ id: 'a1', legsCount: 2 });
    const r = getAnimalGcLegProgress(a, [], [], '2026-06-20');
    expect(r).not.toBeNull();
    expect(r!.effectiveLegs).toBe(2);
  });

  it('senior/weight eligibility flags', () => {
    const seniorAnimal = makeAnimal({ birthDateIso: '2020-01-01', weightGrams: 500 });
    expect(isSeniorEligible(seniorAnimal, '2026-06-20')).toBe(true);
    expect(hasWeightEligible(seniorAnimal, [], '2026-06-20')).toBe(true);
  });

  it('date helpers', () => {
    expect(isValidYmd('2025-01-01')).toBe(true);
    expect(isValidYmd('bad')).toBe(false);
    expect(normalizeYmd(' 2025-01-01 ')).toBe('2025-01-01');
    expect(addDaysYmd('2025-01-01', 5)).toBe('2025-01-06');
    expect(diffDaysYmd('2025-01-01', '2025-01-06')).toBe(5);
    expect(addDaysYmd('bad', 1)).toBeNull();
  });

  it('object input form', () => {
    const a = makeAnimal({ id: 'a1', legsCount: 1 });
    const summary = summarizeGcLegProgress({ animals: [a], today: '2026-06-20' });
    expect(summary.totalAnimals).toBe(1);
    expect(summary.oneThird).toBe(1);
  });

  it('alias computeGcLegProgress', () => {
    expect(computeGcLegProgress).toBe(summarizeGcLegProgress);
  });
});
