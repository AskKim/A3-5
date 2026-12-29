/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Tests for the recurring chore date math, duplicate guard and sidecar map.
 * PART 2 — FOR AI / DEVELOPERS: WO-83 Slice A Vitest coverage for `src/domain/recurringChore.ts`.
 */
import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  RECURRING_CHORE_STORAGE_KEY,
  computeNextChoreDueIso,
  readRecurringChoreDaysMap,
  setTaskRecurrenceDays,
  shouldQueueNextChore,
} from '../recurringChore';

afterEach(() => {
  vi.unstubAllGlobals();
});

describe('computeNextChoreDueIso', () => {
  it('adds whole days inside one month', () => {
    expect(computeNextChoreDueIso('2026-12-01', 14)).toBe('2026-12-15');
    expect(computeNextChoreDueIso('2026-12-01', 7)).toBe('2026-12-08');
  });

  it('rolls across a short month and a 31-day month', () => {
    expect(computeNextChoreDueIso('2026-01-31', 30)).toBe('2026-03-02');
    expect(computeNextChoreDueIso('2026-04-20', 30)).toBe('2026-05-20');
  });

  it('rolls across a year boundary', () => {
    expect(computeNextChoreDueIso('2026-12-20', 30)).toBe('2027-01-19');
    expect(computeNextChoreDueIso('2026-12-31', 1)).toBe('2027-01-01');
  });

  it('is leap-year safe on 29 February', () => {
    expect(computeNextChoreDueIso('2028-02-28', 1)).toBe('2028-02-29');
    expect(computeNextChoreDueIso('2028-02-29', 1)).toBe('2028-03-01');
    expect(computeNextChoreDueIso('2028-02-29', 365)).toBe('2029-02-28');
    expect(computeNextChoreDueIso('2027-02-28', 1)).toBe('2027-03-01');
  });

  it('rejects invalid dates and invalid intervals', () => {
    expect(computeNextChoreDueIso('2027-02-29', 7)).toBeNull();
    expect(computeNextChoreDueIso('2026-02-30', 7)).toBeNull();
    expect(computeNextChoreDueIso('2026-13-01', 7)).toBeNull();
    expect(computeNextChoreDueIso('not-a-date', 7)).toBeNull();
    expect(computeNextChoreDueIso('', 7)).toBeNull();
    expect(computeNextChoreDueIso('2026-12-01', 0)).toBeNull();
    expect(computeNextChoreDueIso('2026-12-01', -14)).toBeNull();
    expect(computeNextChoreDueIso('2026-12-01', 7.5)).toBeNull();
    expect(computeNextChoreDueIso('2026-12-01', Number.NaN)).toBeNull();
  });
});

describe('shouldQueueNextChore', () => {
  const next = { title: 'Clean water bottles', dueDateIso: '2026-12-29', completed: false };

  it('queues when no matching chore exists', () => {
    expect(shouldQueueNextChore(next, [])).toBe(true);
    expect(
      shouldQueueNextChore(next, [
        { title: 'Clean water bottles', dueDateIso: '2026-12-15', completed: false },
        { title: 'Weigh the litter', dueDateIso: '2026-12-29', completed: false },
      ])
    ).toBe(true);
  });

  it('blocks a duplicate by title and due date while the existing one is incomplete', () => {
    expect(
      shouldQueueNextChore(next, [
        { title: '  clean WATER bottles ', dueDateIso: '2026-12-29', completed: false },
      ])
    ).toBe(false);
  });

  it('ignores a completed chore on the same due date and rejects a blank title', () => {
    expect(
      shouldQueueNextChore(next, [
        { title: 'Clean water bottles', dueDateIso: '2026-12-29', completed: true },
      ])
    ).toBe(true);
    expect(shouldQueueNextChore({ title: '   ', dueDateIso: '2026-12-29' }, [])).toBe(false);
  });
});

describe('recurring chore sidecar map', () => {
  function memoryStorage(): Storage {
    const data = new Map<string, string>();
    return {
      get length() {
        return data.size;
      },
      clear: () => data.clear(),
      getItem: (key) => data.get(key) ?? null,
      key: (index) => [...data.keys()][index] ?? null,
      removeItem: (key) => {
        data.delete(key);
      },
      setItem: (key, value) => {
        data.set(key, value);
      },
    };
  }

  it('saves, reads and clears one task interval', () => {
    vi.stubGlobal('localStorage', memoryStorage());
    setTaskRecurrenceDays('task-1', 14);
    setTaskRecurrenceDays('task-2', 30);
    expect(readRecurringChoreDaysMap()).toEqual({ 'task-1': 14, 'task-2': 30 });
    setTaskRecurrenceDays('task-1', null);
    expect(readRecurringChoreDaysMap()).toEqual({ 'task-2': 30 });
  });

  it('returns an empty map for corrupt storage and ignores a blocked store', () => {
    const storage = memoryStorage();
    storage.setItem(RECURRING_CHORE_STORAGE_KEY, '{not-json');
    vi.stubGlobal('localStorage', storage);
    expect(readRecurringChoreDaysMap()).toEqual({});
    vi.stubGlobal('localStorage', {
      getItem: () => {
        throw new Error('blocked');
      },
      setItem: () => {
        throw new Error('blocked');
      },
    });
    expect(readRecurringChoreDaysMap()).toEqual({});
    expect(() => setTaskRecurrenceDays('task-1', 14)).not.toThrow();
  });
});
