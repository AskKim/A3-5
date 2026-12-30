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
});
