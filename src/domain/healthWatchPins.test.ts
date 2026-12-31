/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */
import { describe, expect, it } from 'vitest';
import {
  addUtcDaysIso,
  extendHealthWatchPin,
  getHealthWatchStorageKey,
  HEALTH_WATCH_MAX_ACTIVE_PINS,
  isWatchCheckInDue,
  loadHealthWatchPins,
  removeHealthWatchPin,
  saveHealthWatchPins,
  upsertHealthWatchPin,
  type HealthWatchPin,
} from './healthWatchPins';

function memoryStorage() {
  const map = new Map<string, string>();
  return {
    map,
    getItem: (key: string) => map.get(key) ?? null,
    setItem: (key: string, value: string) => {
      map.set(key, value);
    },
  };
}

describe('healthWatchPins (WO-86)', () => {
  it('uses pure UTC date math for check-in due and month/year rollover', () => {
    expect(addUtcDaysIso('2026-12-29', 3)).toBe('2027-01-01');
    expect(addUtcDaysIso('2026-12-29T23:30:00.000Z', 7)).toBe('2027-01-05');
    expect(addUtcDaysIso('2026-02-28', 1)).toBe('2026-03-01');
    expect(addUtcDaysIso('not-a-date', 3)).toBe('');

    const pin: HealthWatchPin = {
      animalId: 'a1',
      species: 'Rabbit',
      reason: 'Soft stool',
      startedIso: '2026-12-29T23:30:00.000Z',
      checkInIso: '2027-01-01',
      durationDays: 3,
    };
    expect(isWatchCheckInDue(pin, '2026-12-31')).toBe(false);
    expect(isWatchCheckInDue(pin, '2027-01-01')).toBe(true);
    expect(isWatchCheckInDue(pin, '2027-01-02')).toBe(true);
    expect(isWatchCheckInDue(pin, 'bad-date')).toBe(false);
  });

  it('files a late-evening Central check-in under the keeper local day', () => {
    const originalTz = process.env.TZ;
    process.env.TZ = 'America/Chicago';
    try {
      const lateEveningIso = new Date('2026-12-31T23:30:00-06:00').toISOString();
      expect(lateEveningIso).toBe('2027-01-01T05:30:00.000Z');
      const storage = memoryStorage();
      const created = upsertHealthWatchPin(
        'Rabbit',
        { animalId: 'a1', reason: 'Soft stool', durationDays: 7 },
        storage,
        lateEveningIso
      );
      expect(created.saved).toBe(true);
      expect(created.pins[0].checkInIso).toBe('2027-01-07');

      storage.map.set(
        getHealthWatchStorageKey('Rabbit'),
        JSON.stringify([
          { animalId: 'a2', reason: 'Watch', durationDays: 7, startedIso: lateEveningIso },
        ])
      );
      expect(loadHealthWatchPins('Rabbit', storage)[0].checkInIso).toBe('2027-01-07');
    } finally {
      if (originalTz === undefined) delete process.env.TZ;
      else process.env.TZ = originalTz;
    }
  });

  it('creates a 3 or 7 day pin and scopes pins by species', () => {
    const storage = memoryStorage();
    const rabbit = upsertHealthWatchPin(
      'Rabbit',
      { animalId: 'a1', reason: 'Low appetite', durationDays: 7 },
      storage,
      '2026-12-29T12:00:00.000Z'
    );
    expect(rabbit.saved).toBe(true);
    expect(rabbit.pins[0]).toMatchObject({
      animalId: 'a1',
      species: 'Rabbit',
      reason: 'Low appetite',
      durationDays: 7,
      checkInIso: '2027-01-05',
    });

    upsertHealthWatchPin(
      'Guinea Pig',
      { animalId: 'g1', reason: 'Slight sneeze', durationDays: 3 },
      storage,
      '2026-12-29T12:00:00.000Z'
    );

    expect(loadHealthWatchPins('Rabbit', storage).map((pin) => pin.animalId)).toEqual(['a1']);
    expect(loadHealthWatchPins('Guinea Pig', storage).map((pin) => pin.animalId)).toEqual(['g1']);
    expect(getHealthWatchStorageKey('Guinea Pig')).toBe(
      'pedigree.healthWatchPins.v1.guinea_pig'
    );

    const updated = upsertHealthWatchPin(
      'Rabbit',
      { animalId: 'a1', reason: 'Eating well', durationDays: 3 },
      storage,
      '2026-12-30T12:00:00.000Z'
    );
    expect(updated.pins).toHaveLength(1);
    expect(updated.pins[0].reason).toBe('Eating well');
    expect(updated.pins[0].checkInIso).toBe('2027-01-02');
  });

  it('keeps overdue pins (never auto-deletes) and extends by 3 days', () => {
    const storage = memoryStorage();
    upsertHealthWatchPin(
      'Rabbit',
      { animalId: 'a1', reason: 'Soft stool', durationDays: 3 },
      storage,
      '2026-12-20T12:00:00.000Z'
    );
    const loaded = loadHealthWatchPins('Rabbit', storage);
    expect(loaded).toHaveLength(1);
    expect(isWatchCheckInDue(loaded[0], '2026-12-29')).toBe(true);

    const extended = extendHealthWatchPin('Rabbit', 'a1', storage);
    expect(extended.saved).toBe(true);
    expect(extended.pins[0].checkInIso).toBe('2026-12-26');
    expect(loadHealthWatchPins('Rabbit', storage)[0].checkInIso).toBe('2026-12-26');

    const removed = removeHealthWatchPin('Rabbit', 'a1', storage);
    expect(removed.saved).toBe(true);
    expect(removed.pins).toEqual([]);
    expect(loadHealthWatchPins('Rabbit', storage)).toEqual([]);
  });

  it('caps active pins at 50 and rejects the 51st animal', () => {
    const storage = memoryStorage();
    for (let i = 0; i < HEALTH_WATCH_MAX_ACTIVE_PINS; i += 1) {
      const result = upsertHealthWatchPin(
        'Rabbit',
        { animalId: `a${i}`, reason: 'Watch', durationDays: 3 },
        storage,
        '2026-12-29T12:00:00.000Z'
      );
      expect(result.saved).toBe(true);
    }
    const overflow = upsertHealthWatchPin(
      'Rabbit',
      { animalId: 'overflow', reason: 'Watch', durationDays: 3 },
      storage,
      '2026-12-29T12:00:00.000Z'
    );
    expect(overflow.saved).toBe(false);
    expect(loadHealthWatchPins('Rabbit', storage)).toHaveLength(50);
    expect(loadHealthWatchPins('Rabbit', storage).some((pin) => pin.animalId === 'overflow')).toBe(false);
  });

  it('falls back safely when localStorage is blocked, full, missing or corrupt', () => {
    const throwing = {
      getItem: () => {
        throw new Error('blocked');
      },
      setItem: () => {
        throw new Error('quota');
      },
    };
    expect(loadHealthWatchPins('Rabbit', throwing)).toEqual([]);
    expect(saveHealthWatchPins('Rabbit', [], throwing)).toBe(false);
    expect(
      upsertHealthWatchPin(
        'Rabbit',
        { animalId: 'a1', reason: 'Watch', durationDays: 3 },
        throwing,
        '2026-12-29T12:00:00.000Z'
      )
    ).toEqual({ pins: [], saved: false });

    expect(
      upsertHealthWatchPin(
        'Rabbit',
        { animalId: 'a1', reason: 'Watch', durationDays: 3 },
        null,
        '2026-12-29T12:00:00.000Z'
      ).saved
    ).toBe(false);

    const corrupt = memoryStorage();
    corrupt.map.set(getHealthWatchStorageKey('Rabbit'), '{not-json');
    expect(loadHealthWatchPins('Rabbit', corrupt)).toEqual([]);

    corrupt.map.set(
      getHealthWatchStorageKey('Rabbit'),
      JSON.stringify([
        null,
        { animalId: '' },
        { animalId: 'bad', durationDays: 5, startedIso: '2026-12-29T00:00:00.000Z' },
        { animalId: 'ok', reason: 'Fine', durationDays: 7, startedIso: '2026-12-29T00:00:00.000Z' },
        { animalId: 'ok', reason: 'Duplicate', durationDays: 3, startedIso: '2026-12-29T00:00:00.000Z' },
      ])
    );
    const clean = loadHealthWatchPins('Rabbit', corrupt);
    expect(clean).toHaveLength(1);
    expect(clean[0]).toMatchObject({ animalId: 'ok', checkInIso: '2027-01-05' });
  });
});
