import { describe, it, expect, beforeEach } from 'vitest';
import {
  sanitizeFavoriteTrip,
  normalizeFavoriteTrip,
  loadFavoriteTrips,
  saveFavoriteTrip,
  deleteFavoriteTrip,
  clearFavoriteTrips,
  safeFavoriteTrips,
  buildMileageDraftFromShow,
  favoriteTripToMileageDraft,
  addDaysYmd,
  diffDaysYmd,
  getFavoriteTripStorageKey,
  isYmdDate,
  isValidFavoriteTripDate,
  normalizeYmd,
  isValidYmd,
  MAX_FAVORITE_TRIPS,
} from '../favoriteTrips';
import type { ShowEvent } from '../models';

function makeStorage(): Storage {
  const store = new Map<string, string>();
  return {
    getItem: (k: string) => (store.has(k) ? store.get(k)! : null),
    setItem: (k: string, v: string) => {
      store.set(k, v);
    },
    removeItem: (k: string) => {
      store.delete(k);
    },
    clear: () => store.clear(),
    key: (i: number) => Array.from(store.keys())[i] ?? null,
    get length() {
      return store.size;
    },
  } as Storage;
}

function makeShow(over: Partial<ShowEvent> = {}): ShowEvent {
  return {
    id: 'show-1',
    species: 'Rabbit',
    name: 'Spring Show',
    location: 'Fairgrounds',
    sanctioningBody: 'ARBA',
    eventDateIso: '2025-06-15',
    entryDeadlineIso: '',
    enteredAnimalIds: [],
    notes: '',
    createdAt: '2024-01-01T00:00:00.000Z',
    updatedAt: '2024-01-01T00:00:00.000Z',
    ...over,
  } as ShowEvent;
}

describe('favoriteTrips', () => {
  it('normalizes a full record', () => {
    const t = sanitizeFavoriteTrip(
      {
        id: 't1',
        label: 'Feed mill',
        origin: 'Home',
        destination: 'Feed Mill',
        miles: 24.5,
        vehicleLabel: 'Truck',
        purpose: 'Feed & Supply Run',
      },
      false
    );
    expect(t).not.toBeNull();
    expect(t!.id).toBe('t1');
    expect(t!.label).toBe('Feed mill');
    expect(t!.miles).toBe(24.5);
    expect(t!.roundTripMiles).toBe(24.5);
    expect(t!.vehicle).toBe('Truck');
  });

  it('empty/sparse record yields safe defaults', () => {
    const t = sanitizeFavoriteTrip({}, true);
    expect(t).not.toBeNull();
    expect(t!.miles).toBe(0);
    expect(t!.origin).toBe('');
    expect(t!.destination).toBe('');
    expect(t!.label).toBe('Favorite Trip');
  });

  it('invalid miles returns null', () => {
    const t = sanitizeFavoriteTrip({ miles: 'abc' }, true);
    expect(t).toBeNull();
  });

  it('empty miles defaults to 0', () => {
    const t = sanitizeFavoriteTrip({ miles: '' }, true);
    expect(t).not.toBeNull();
    expect(t!.miles).toBe(0);
  });

  it('storage round trip', () => {
    const st = makeStorage();
    const ok = saveFavoriteTrip('Rabbit', { label: 'Vet', origin: 'Home', destination: 'Vet', miles: 12 }, st);
    expect(ok).toBe(true);
    const loaded = loadFavoriteTrips('Rabbit', st);
    expect(loaded.length).toBe(1);
    expect(loaded[0].destination).toBe('Vet');
  });

  it('storage empty state', () => {
    const st = makeStorage();
    expect(loadFavoriteTrips('Rabbit', st)).toEqual([]);
  });

  it('sparse records filtered on load', () => {
    const st = makeStorage();
    st.setItem('pedigree.favoriteTrip.v1.rabbit', JSON.stringify([{ foo: 'bar', miles: 5 }, null, 42]));
    const loaded = loadFavoriteTrips('Rabbit', st);
    expect(loaded.length).toBe(1);
    expect(loaded[0].miles).toBe(5);
  });

  it('delete removes entry', () => {
    const st = makeStorage();
    saveFavoriteTrip('Rabbit', { id: 'a', label: 'A', origin: '', destination: 'D', miles: 1 }, st);
    const ok = deleteFavoriteTrip('Rabbit', 'a', st);
    expect(ok).toBe(true);
    expect(loadFavoriteTrips('Rabbit', st)).toEqual([]);
  });

  it('clear empties', () => {
    const st = makeStorage();
    saveFavoriteTrip('Rabbit', { label: 'A', origin: '', destination: 'D', miles: 1 }, st);
    clearFavoriteTrips('Rabbit', st);
    expect(loadFavoriteTrips('Rabbit', st)).toEqual([]);
  });

  it('cap boundary: does not exceed max', () => {
    const st = makeStorage();
    for (let i = 0; i < MAX_FAVORITE_TRIPS + 5; i++) {
      saveFavoriteTrip('Rabbit', { label: `T${i}`, origin: '', destination: `D${i}`, miles: 1 }, st);
    }
    expect(loadFavoriteTrips('Rabbit', st).length).toBeLessThanOrEqual(MAX_FAVORITE_TRIPS);
  });

  it('build mileage draft from show', () => {
    const d = buildMileageDraftFromShow(makeShow(), { origin: 'Home' }) as any;
    expect(d.linkedShowId).toBe('show-1');
    expect(d.destination).toBe('Fairgrounds');
    expect(d.purpose).toBe('Show Travel');
    expect(d.dateIso).toBe('2025-06-15');
    expect(d.origin).toBe('Home');
  });

  it('build mileage draft from show invalid date falls back to today', () => {
    const d = buildMileageDraftFromShow(makeShow({ eventDateIso: 'bad' })) as any;
    expect(typeof d.dateIso).toBe('string');
    expect(d.dateIso.length).toBe(10);
  });

  it('favorite trip to mileage draft', () => {
    const d = favoriteTripToMileageDraft({ label: 'Vet', origin: 'Home', destination: 'Vet', miles: 10, vehicleLabel: 'Car' }) as any;
    expect(d.destination).toBe('Vet');
    expect(d.miles).toBe(10);
    expect(d.vehicleLabel).toBe('Car');
  });

  it('invalid favorite trip to mileage draft still returns base', () => {
    const d = favoriteTripToMileageDraft(null) as any;
    expect(d.miles).toBe(0);
    expect(d.destination).toBe('');
  });

  it('date helpers', () => {
    expect(isValidYmd('2025-01-01')).toBe(true);
    expect(isValidYmd('bad')).toBe(false);
    expect(normalizeYmd(' 2025-01-01 ')).toBe('2025-01-01');
    expect(addDaysYmd('2025-01-01', 5)).toBe('2025-01-06');
    expect(diffDaysYmd('2025-01-01', '2025-01-06')).toBe(5);
    expect(addDaysYmd('bad', 1)).toBeNull();
  });

  it('safeFavoriteTrips filters invalid', () => {
    const out = safeFavoriteTrips([{ miles: 1 }, null, 5, { destination: 'D', miles: 2 }]);
    expect(out.length).toBe(2);
  });

  it('normalizeFavoriteTrip alias works', () => {
    expect(normalizeFavoriteTrip({ destination: 'X', miles: 3 })).not.toBeNull();
  });

  it('does not overwrite logged entries conceptually (presets only)', () => {
    // Saving a preset never touches mileage logs; helper has no mileage write.
    const st = makeStorage();
    saveFavoriteTrip('Rabbit', { label: 'X', origin: '', destination: 'D', miles: 1 }, st);
    // No mileage key written
    expect(st.getItem('pedigree.mileage')).toBeNull();
  });

  it('normalizes species keys and fills label, rate and flag defaults', () => {
    expect(getFavoriteTripStorageKey('Guinea Pig')).toBe('pedigree.favoriteTrip.v1.guinea_pig');
    expect(getFavoriteTripStorageKey('   ')).toBe('pedigree.favoriteTrip.v1.default');
    expect(getFavoriteTripStorageKey(7)).toBe('pedigree.favoriteTrip.v1.default');

    const t = sanitizeFavoriteTrip(
      {
        id: 't-new',
        origin: 'Home',
        destination: 'Vet',
        roundTripMiles: '12.34',
        vehicleName: 'Truck',
        purpose: 'Vet Visit',
        rate: '67.5',
        taxDeductible: false,
        notes: 42,
        linkedShow: 'show-9',
        roundTrip: false,
        _rev: 3,
        createdAt: '2026-01-01T00:00:00.000Z',
      },
      false
    );
    expect(t).not.toBeNull();
    expect(t).toMatchObject({
      label: 'Home → Vet',
      miles: 12.3,
      roundTripMiles: 12.3,
      roundTrip: false,
      vehicleLabel: 'Truck',
      purpose: 'Veterinary',
      rateCentsPerMile: 68,
      taxDeductible: false,
      notes: '42',
      linkedShowId: 'show-9',
      _rev: 3,
    });
    expect(t!.id).toBe('t-new');
    expect(sanitizeFavoriteTrip({ destination: 'D', miles: 1 }, false)).toBeNull();
    expect(sanitizeFavoriteTrip({ name: 'Named', miles: -1 }, true)).toBeNull();
    expect(sanitizeFavoriteTrip({ title: 'Titled', miles: 0.04, rate: -5 }, true)).toMatchObject({
      label: 'Titled',
      miles: 0,
      rateCentsPerMile: undefined,
    });
  });

  it('supports storage and trip overloads, upserts by id, and rejects full lists', () => {
    const st = makeStorage();
    expect(saveFavoriteTrip('Rabbit', st)).toBe(false);
    expect(saveFavoriteTrip('Rabbit', { destination: 'X', miles: 2 }, st)).toBe(true);
    expect(saveFavoriteTrip(st, { id: 'id-1', destination: 'Y', miles: 3 })).toBe(true);
    expect(saveFavoriteTrip(st, { destination: 'no id field', miles: 4 })).toBe(true);
    expect(saveFavoriteTrip(st, 'bad')).toBe(false);
    expect(saveFavoriteTrip('not-an-object', st)).toBe(false);
    expect(loadFavoriteTrips(st)).toHaveLength(2);
    expect(loadFavoriteTrips('Rabbit', st)).toHaveLength(1);

    const saved = loadFavoriteTrips('default', st);
    const firstId = saved[0].id;
    expect(saveFavoriteTrip('default', { id: firstId, label: 'Updated', destination: 'Z', miles: 9 }, st)
    ).toBe(true);
    const afterUpdate = loadFavoriteTrips('default', st);
    expect(afterUpdate).toHaveLength(2);
    expect(afterUpdate.find((trip) => trip.id === firstId)?.miles).toBe(9);

    const full = makeStorage();
    for (let i = 0; i < MAX_FAVORITE_TRIPS; i++) {
      expect(saveFavoriteTrip('Rabbit', { id: `id-${i}`, destination: `D${i}`, miles: 1 }, full)).toBe(true);
    }
    expect(saveFavoriteTrip('Rabbit', { id: 'overflow', destination: 'D', miles: 1 }, full)).toBe(false);
  });

  it('handles corrupt, non-array and blocked storage safely', () => {
    const corrupt = makeStorage();
    corrupt.setItem('pedigree.favoriteTrip.v1.rabbit', '{bad');
    expect(loadFavoriteTrips('Rabbit', corrupt)).toEqual([]);
    const nonArray = makeStorage();
    nonArray.setItem('pedigree.favoriteTrip.v1.rabbit', JSON.stringify({ x: 1 }));
    expect(loadFavoriteTrips('Rabbit', nonArray)).toEqual([]);
    const blank = makeStorage();
    blank.setItem('pedigree.favoriteTrip.v1.rabbit', '  ');
    expect(loadFavoriteTrips('Rabbit', blank)).toEqual([]);
    const throwing = {
      getItem: () => {
        throw new Error('blocked');
      },
      setItem: () => {
        throw new Error('full');
      },
    };
    expect(loadFavoriteTrips('Rabbit', throwing)).toEqual([]);
    expect(saveFavoriteTrip('Rabbit', { destination: 'D', miles: 1 }, throwing)).toBe(false);
    expect(loadFavoriteTrips('Rabbit', null)).toEqual([]);
    expect(saveFavoriteTrip('Rabbit', { destination: 'D', miles: 1 }, null)).toBe(false);
  });

  it('handles delete and clear overloads and birthday-style date edges', () => {
    const st = makeStorage();
    saveFavoriteTrip('Rabbit', { id: 'a', destination: 'D', miles: 1 }, st);
    expect(deleteFavoriteTrip('a', st)).toBe(true);
    expect(deleteFavoriteTrip('Rabbit', st)).toBe(true);
    expect(deleteFavoriteTrip('Rabbit', '')).toBe(false);
    expect(deleteFavoriteTrip(42, 'a')).toBe(false);
    expect(deleteFavoriteTrip('Rabbit', 'missing', st)).toBe(true);
    expect(clearFavoriteTrips(st)).toBe(true);
    expect(clearFavoriteTrips('Rabbit', null)).toBe(false);

    expect(isValidFavoriteTripDate('2026-01-01')).toBe(true);
    expect(isYmdDate('bad')).toBe(false);
    expect(isValidFavoriteTripDate(null)).toBe(false);
    expect(normalizeYmd('bad')).toBe('');
    expect(normalizeYmd(20260101)).toBe('');
    expect(addDaysYmd('2026-01-01', 'nope')).toBeNull();
    expect(addDaysYmd('2026-01-31', 1)).toBe('2026-02-01');
    expect(diffDaysYmd('bad', '2026-01-06')).toBeNull();
    expect(diffDaysYmd('2026-01-01', null)).toBeNull();
  });

  it('builds show and trip mileage drafts with options and fallbacks', () => {
    const fromShow = buildMileageDraftFromShow(null, {
      species: 'Goat',
      origin: 'Barn',
      vehicleLabel: 'Van',
      rateCentsPerMile: 70,
      todayIso: '2026-12-27',
    }) as any;
    expect(fromShow).toMatchObject({
      species: 'Goat',
      origin: 'Barn',
      destination: 'Show',
      dateIso: '2026-12-27',
      vehicleLabel: 'Van',
      rateCentsPerMile: 70,
      notes: '',
    });

    const namedShow = buildMileageDraftFromShow(
      makeShow({ location: '', name: 'County Fair', eventDateIso: '2026-06-01' }),
      { todayIso: '2026-12-27' }
    ) as any;
    expect(namedShow.destination).toBe('County Fair');
    expect(namedShow.notes).toBe('Show: County Fair');
    expect(namedShow.dateIso).toBe('2026-06-01');

    const fromTrip = favoriteTripToMileageDraft(
      { id: 't1', destination: 'Mill', miles: 5, linkedShowId: 'show-1', rateCentsPerMile: 60 },
      { species: 'Goat', dateIso: '2026-12-27', linkedShowId: 'show-2' }
    ) as any;
    expect(fromTrip).toMatchObject({
      species: 'Goat',
      dateIso: '2026-12-27',
      linkedShowId: 'show-2',
      rateCentsPerMile: 60,
    });
    const badOptionDate = favoriteTripToMileageDraft({ destination: 'Mill', miles: 5 }, {
      dateIso: 'bad',
    }) as any;
    expect(badOptionDate.dateIso).toMatch(/^\d{4}-\d{2}-\d{2}$/);
  });
});
