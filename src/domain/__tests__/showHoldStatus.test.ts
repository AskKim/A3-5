/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * Unit tests for `src/domain/showHoldStatus.ts` (WO-108).
 */
import { describe, expect, it } from 'vitest';
import {
  buildShowHold,
  formatShowHoldDate,
  getActiveShowHold,
  getActiveShowHolds,
  loadShowHolds,
  saveShowHold,
  saveShowHolds,
  SHOW_HOLD_STORAGE_KEY,
  type ShowHold,
} from '../showHoldStatus';

const hold: ShowHold = {
  animalId: 'a-1',
  showName: 'Spring Classic',
  showDateIso: '2026-04-12',
};

describe('buildShowHold', () => {
  it('builds a valid hold record', () => {
    expect(buildShowHold({ animalId: 'a-1', showName: 'Spring Classic', showDateIso: '2026-04-12' })).toEqual({
      ok: true,
      hold,
    });
  });

  it('rejects blank animal id, blank show name, blank date and a bad date', () => {
    expect(buildShowHold({ animalId: ' ', showName: 'Spring Classic', showDateIso: '2026-04-12' }).ok).toBe(false);
    expect(buildShowHold({ animalId: 'a-1', showName: '', showDateIso: '2026-04-12' }).ok).toBe(false);
    expect(buildShowHold({ animalId: 'a-1', showName: 'Spring Classic', showDateIso: '' }).ok).toBe(false);
    expect(buildShowHold({ animalId: 'a-1', showName: 'Spring Classic', showDateIso: '2026-13-40' }).ok).toBe(false);
  });
});

describe('showHoldStatus (WO-108)', () => {
  it('returns the active hold with a plain warning sentence for a normal hold', () => {
    const active = getActiveShowHold([hold], 'a-1', '2026-04-01');
    expect(active?.showName).toBe('Spring Classic');
    expect(active?.showDateIso).toBe('2026-04-12');
    expect(active?.message).toBe('Entered in Spring Classic on 04/12 — avoid breeding until after');
  });

  it('treats a hold in the past as not active', () => {
    expect(getActiveShowHold([hold], 'a-1', '2026-04-13')).toBeNull();
  });

  it('keeps a hold today active', () => {
    const active = getActiveShowHold([hold], 'a-1', '2026-04-12');
    expect(active?.animalId).toBe('a-1');
    expect(active?.displayDate).toBe('04/12');
  });

  it('returns no hold for an empty list', () => {
    expect(getActiveShowHold([], 'a-1', '2026-04-01')).toBeNull();
    expect(getActiveShowHolds([], ['a-1'], '2026-04-01')).toEqual([]);
  });

  it('returns no hold for a record with a missing date', () => {
    const broken = [{ animalId: 'a-1', showName: 'Spring Classic' }] as unknown as ShowHold[];
    expect(getActiveShowHold(broken, 'a-1', '2026-04-01')).toBeNull();
  });

  it('returns no hold for a record with a bad date string', () => {
    const broken: ShowHold[] = [{ animalId: 'a-1', showName: 'Spring Classic', showDateIso: '2026-13-40' }];
    expect(getActiveShowHold(broken, 'a-1', '2026-04-01')).toBeNull();
  });

  it('returns no hold for an unknown animal id', () => {
    expect(getActiveShowHold([hold], 'a-999', '2026-04-01')).toBeNull();
  });

  it('returns active holds for a list of animal ids, skipping inactive ones', () => {
    const holds: ShowHold[] = [
      hold,
      { animalId: 'a-2', showName: 'Fall Fair', showDateIso: '2026-03-01' },
      { animalId: 'a-3', showName: 'Summer Show', showDateIso: '2026-05-02' },
    ];
    const active = getActiveShowHolds(holds, ['a-1', 'a-2', 'a-3', 'a-1'], '2026-04-01');
    expect(active.map((h) => h.animalId)).toEqual(['a-1', 'a-3']);
    expect(active[1]?.message).toBe('Entered in Summer Show on 05/02 — avoid breeding until after');
  });

  it('picks the earliest upcoming hold when one animal has several', () => {
    const holds: ShowHold[] = [
      { animalId: 'a-1', showName: 'Later Show', showDateIso: '2026-05-01' },
      { animalId: 'a-1', showName: 'Sooner Show', showDateIso: '2026-04-20' },
      { animalId: 'a-2', showName: 'Other Animal', showDateIso: '2026-04-01' },
    ];
    const active = getActiveShowHold(holds, 'a-1', '2026-04-01');
    expect(active?.showName).toBe('Sooner Show');
    expect(getActiveShowHold(null, 'a-1', '2026-04-01')).toBeNull();
    expect(getActiveShowHold(holds, '', '2026-04-01')).toBeNull();
    expect(getActiveShowHold(holds, 'a-1', 'bad-date')).toBeNull();
    expect(getActiveShowHolds(null, ['a-1'], '2026-04-01')).toEqual([]);
    expect(getActiveShowHolds(holds, null, '2026-04-01')).toEqual([]);
  });

  it('formats a real show date and returns an empty string for a bad date', () => {
    expect(formatShowHoldDate(' 2026-04-12 ')).toBe('04/12');
    expect(formatShowHoldDate('2026-13-40')).toBe('');
    expect(formatShowHoldDate('')).toBe('');
    expect(formatShowHoldDate(20260412)).toBe('');
  });

  it('loads and saves holds through an injected storage and rejects blocked storage', () => {
    const data = new Map<string, string>();
    const storage = {
      getItem: (key: string) => data.get(key) ?? null,
      setItem: (key: string, value: string) => {
        data.set(key, value);
      },
    };
    expect(loadShowHolds(storage)).toEqual([]);
    expect(
      saveShowHolds(
        [hold, { animalId: ' ', showName: 'Bad', showDateIso: '2026-04-12' }, null as never],
        storage
      )
    ).toBe(true);
    expect(JSON.parse(data.get(SHOW_HOLD_STORAGE_KEY) || '[]')).toEqual([hold]);
    expect(loadShowHolds(storage)).toEqual([hold]);

    data.set(SHOW_HOLD_STORAGE_KEY, '{bad');
    expect(loadShowHolds(storage)).toEqual([]);
    data.set(SHOW_HOLD_STORAGE_KEY, JSON.stringify({ not: 'array' }));
    expect(loadShowHolds(storage)).toEqual([]);
    data.set(SHOW_HOLD_STORAGE_KEY, '   ');
    expect(loadShowHolds(storage)).toEqual([]);

    expect(loadShowHolds(null)).toEqual([]);
    expect(saveShowHolds([hold], null)).toBe(false);
    const throwing = {
      getItem: () => {
        throw new Error('blocked');
      },
      setItem: () => {
        throw new Error('full');
      },
    };
    expect(loadShowHolds(throwing)).toEqual([]);
    expect(saveShowHolds([hold], throwing)).toBe(false);
  });

  it('saves one hold per animal and reports validation and save failures', () => {
    const data = new Map<string, string>();
    const storage = {
      getItem: (key: string) => data.get(key) ?? null,
      setItem: (key: string, value: string) => {
        data.set(key, value);
      },
    };
    expect(saveShowHold({ animalId: 'a-1', showName: 'Spring', showDateIso: '2026-04-01' }, storage)).toEqual({
      ok: true,
      hold: { animalId: 'a-1', showName: 'Spring', showDateIso: '2026-04-01' },
    });
    expect(saveShowHold({ animalId: 'a-1', showName: 'Summer', showDateIso: '2026-05-01' }, storage).ok).toBe(true);
    expect(saveShowHold({ animalId: 'a-2', showName: 'Fall', showDateIso: '2026-09-01' }, storage).ok).toBe(true);
    const saved = loadShowHolds(storage);
    expect(saved.map((h) => h.showName).sort()).toEqual(['Fall', 'Summer']);
    expect(saveShowHold({ animalId: '', showName: 'X', showDateIso: '2026-01-01' }, storage)).toEqual({
      ok: false,
      reason: 'blank-animal-id',
    });
    expect(saveShowHold({ animalId: 'a-1', showName: 'X', showDateIso: '2026-01-01' }, null)).toEqual({
      ok: false,
      reason: 'show-hold-save-failed',
    });
  });
});
