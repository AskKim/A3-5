/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * Unit tests for `src/domain/showHoldStatus.ts` (WO-108).
 */
import { describe, expect, it } from 'vitest';
import {
  buildShowHold,
  getActiveShowHold,
  getActiveShowHolds,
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
});
