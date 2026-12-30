import { describe, it, expect } from 'vitest';
import {
  buildShowPackingList,
  buildPackingList,
  buildShowPackingChecklist,
  getShowPackingList,
  createShowPackingList,
} from '../showPackingList';
import type { Animal, CareLog, ShowEvent } from '../models';

function makeAnimal(over: Partial<Animal> = {}): Animal {
  return {
    id: 'a1',
    tattoo: 'T1',
    name: 'Bun',
    species: 'Rabbit',
    breed: 'Rex',
    variety: 'Castor',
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
    sireId: '',
    damId: '',
    notes: '',
    createdAt: '2024-01-01T00:00:00.000Z',
    updatedAt: '2024-01-01T00:00:00.000Z',
    ...over,
  } as Animal;
}

function makeShow(over: Partial<ShowEvent> = {}): ShowEvent {
  return {
    id: 's1',
    species: 'Rabbit',
    name: 'Spring Show',
    location: 'Barn',
    sanctioningBody: 'ARBA',
    eventDateIso: '2025-06-01',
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
    dateIso: '2025-05-01',
    type: 'Health / Vet',
    title: 'Med',
    weightGrams: 0,
    showLegEarned: false,
    medicationName: 'MedX',
    withdrawalDays: 10,
    notes: '',
    createdAt: '2024-01-01T00:00:00.000Z',
    updatedAt: '2024-01-01T00:00:00.000Z',
    ...over,
  } as CareLog;
}

describe('showPackingList', () => {
  it('returns empty list for null/undefined show', () => {
    const r = buildShowPackingList(null as unknown as ShowEvent, [], []);
    expect(r.items).toEqual([]);
    expect(r.enteredCount).toBe(0);
    expect(r.hasActiveWithdrawal).toBe(false);
  });

  it('returns empty list for invalid inputs (non-array animals/logs)', () => {
    const r = buildShowPackingList(makeShow(), null as unknown as Animal[], null as unknown as CareLog[]);
    expect(r.items.length).toBeGreaterThanOrEqual(4);
    expect(r.enteredCount).toBe(0);
  });

  it('normal flow: seeds carriers and tattoo checks per entered animal plus base items', () => {
    const a = makeAnimal({ id: 'a1', tattoo: 'E1' });
    const show = makeShow({ enteredAnimalIds: ['a1'] });
    const r = buildShowPackingList(show, [a], []);
    expect(r.showId).toBe('s1');
    expect(r.showName).toBe('Spring Show');
    expect(r.enteredCount).toBe(1);
    expect(r.items.some((i) => i.id === 'carrier-a1')).toBe(true);
    expect(r.items.some((i) => i.id === 'tattoo-a1')).toBe(true);
    expect(r.items.some((i) => i.category === 'entry')).toBe(true);
    expect(r.items.some((i) => i.category === 'remark_cards')).toBe(true);
    expect(r.items.some((i) => i.category === 'feed_water')).toBe(true);
    expect(r.items.some((i) => i.category === 'grooming')).toBe(true);
  });

  it('sparse: unknown entered ids are skipped', () => {
    const show = makeShow({ enteredAnimalIds: ['ghost'] });
    const r = buildShowPackingList(show, [], []);
    expect(r.enteredCount).toBe(0);
    expect(r.items.find((i) => i.id.startsWith('carrier-'))).toBeUndefined();
  });

  it('empty entered list still has base items', () => {
    const r = buildShowPackingList(makeShow({ enteredAnimalIds: [] }), [], []);
    expect(r.enteredCount).toBe(0);
    expect(r.items.length).toBe(4);
  });

  it('active withdrawal is preserved as a withdrawal item', () => {
    const a = makeAnimal({ id: 'a1' });
    const log = makeCareLog({ animalId: 'a1', dateIso: '2025-05-20', withdrawalDays: 30 });
    const show = makeShow({ enteredAnimalIds: ['a1'], eventDateIso: '2025-05-25' });
    const r = buildShowPackingList(show, [a], [log]);
    expect(r.hasActiveWithdrawal).toBe(true);
    expect(r.items.some((i) => i.category === 'withdrawal' && i.animalId === 'a1')).toBe(true);
  });

  it('no active withdrawal when cleared before show date', () => {
    const a = makeAnimal({ id: 'a1' });
    const log = makeCareLog({ animalId: 'a1', dateIso: '2025-05-01', withdrawalDays: 5 });
    const show = makeShow({ enteredAnimalIds: ['a1'], eventDateIso: '2025-06-01' });
    const r = buildShowPackingList(show, [a], [log]);
    expect(r.hasActiveWithdrawal).toBe(false);
    expect(r.items.some((i) => i.category === 'withdrawal')).toBe(false);
  });

  it('boundary: invalid show date yields empty showDateIso', () => {
    const r = buildShowPackingList(makeShow({ eventDateIso: 'not-a-date' }), [], []);
    expect(r.showDateIso).toBe('');
  });

  it('boundary: todayIso option used for withdrawal reference', () => {
    const a = makeAnimal({ id: 'a1' });
    const log = makeCareLog({ animalId: 'a1', dateIso: '2025-05-20', withdrawalDays: 30 });
    const show = makeShow({ enteredAnimalIds: ['a1'], eventDateIso: '2025-06-01' });
    const r = buildShowPackingList(show, [a], [log], { todayIso: '2025-05-22' });
    expect(r.hasActiveWithdrawal).toBe(true);
  });

  it('aliases export the same function', () => {
    const show = makeShow({ enteredAnimalIds: [] });
    const a = buildShowPackingList(show, [], []);
    expect(buildPackingList(show, [], [])).toEqual(a);
    expect(buildShowPackingChecklist(show, [], [])).toEqual(a);
    expect(getShowPackingList(show, [], [])).toEqual(a);
    expect(createShowPackingList(show, [], [])).toEqual(a);
  });
});
