/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * The Lost & Found list and its date rules: one entry per id, the newer log wins, the window counts
 * the way the page says it does, and a hand-edited log file cannot break the page.
 */

import { describe, expect, it, vi } from 'vitest';
import {
  LOST_AND_FOUND_ITEM_IDS,
  LOST_AND_FOUND_ITEMS,
  countSeenWithinDays,
  exportSeenLog,
  mergeLatestEntries,
  parseSeenLog,
  todayIso,
  type LostAndFoundSeenEntry,
} from '../lostAndFound';
import { setCoreClockSkewMs } from '../models/helpers';

const entry = (id: string, seenOn: string, by = 'owner'): LostAndFoundSeenEntry => ({ id, seenOn, by });

describe('the list', () => {
  it('has one row per id, and every row describes itself', () => {
    expect(new Set(LOST_AND_FOUND_ITEM_IDS).size).toBe(LOST_AND_FOUND_ITEMS.length);
    for (const item of LOST_AND_FOUND_ITEMS) {
      expect(item.title.length).toBeGreaterThan(3);
      expect(item.summary.length).toBeGreaterThan(20);
      expect(item.when.length).toBeGreaterThan(10);
    }
  });

  it('holds the items the owner named', () => {
    for (const id of [
      'structured-data',
      'first-run',
      'crash-app',
      'crash-route',
      'import-refusals',
      'wiped-storage',
      'restore-failure',
      'offline',
      'not-found',
    ]) {
      expect(LOST_AND_FOUND_ITEM_IDS).toContain(id);
    }
  });
});

describe('mergeLatestEntries', () => {
  it('keeps the newer date per item', () => {
    const merged = mergeLatestEntries([entry('offline', '2026-11-01', 'agent-a')], [entry('offline', '2026-12-05')]);
    expect(merged).toEqual([entry('offline', '2026-12-05')]);
  });

  it('lets a later argument win a tie, so this device is not overwritten by the same day', () => {
    const merged = mergeLatestEntries([entry('offline', '2026-12-05', 'agent-a')], [entry('offline', '2026-12-05')]);
    expect(merged[0].by).toBe('owner');
  });

  it('drops an id the list no longer carries', () => {
    expect(mergeLatestEntries([entry('a-screen-we-deleted', '2026-12-05')])).toEqual([]);
  });

  it('returns one entry per item, in list order', () => {
    const merged = mergeLatestEntries([
      entry('prompts', '2026-12-01'),
      entry('structured-data', '2026-12-02'),
    ]);
    expect(merged.map((item) => item.id)).toEqual(['structured-data', 'prompts']);
  });
});

describe('countSeenWithinDays', () => {
  it('counts the first and last day of the window', () => {
    expect(
      countSeenWithinDays(
        [entry('offline', '2026-12-11'), entry('prompts', '2026-11-11')],
        '2026-12-11',
        30
      )
    ).toBe(2);
  });

  it('leaves out the day before the window', () => {
    expect(countSeenWithinDays([entry('offline', '2026-11-10')], '2026-12-11', 30)).toBe(0);
  });

  it('counts a future date, which is certainly not stale', () => {
    expect(countSeenWithinDays([entry('offline', '2027-01-02')], '2026-12-11', 30)).toBe(1);
  });

  it('ignores an unreadable day and an unreadable today', () => {
    expect(countSeenWithinDays([entry('offline', '2026-02-30')], '2026-12-11', 30)).toBe(0);
    expect(countSeenWithinDays([entry('offline', '2026-12-01')], 'not-a-day', 30)).toBe(0);
  });
});

describe('parseSeenLog', () => {
  it('reads the wrapped shape the export writes', () => {
    const block = exportSeenLog([entry('offline', '2026-12-05')], '2026-12-06');
    expect(parseSeenLog(block)).toEqual([entry('offline', '2026-12-05')]);
  });

  it('reads a bare array, which is what a person may paste', () => {
    expect(parseSeenLog('[{"id":"offline","seenOn":"2026-12-05","by":"agent-a"}]')).toEqual([
      entry('offline', '2026-12-05', 'agent-a'),
    ]);
  });

  it('keeps a verdict when one is present', () => {
    expect(
      parseSeenLog(JSON.stringify({ entries: [{ id: 'offline', seenOn: '2026-12-05', by: 'agent-a', verdict: 'stale' }] }))
    ).toEqual([{ id: 'offline', seenOn: '2026-12-05', by: 'agent-a', verdict: 'stale' }]);
  });

  it('skips a bad entry instead of failing the file', () => {
    expect(
      parseSeenLog(
        JSON.stringify({
          entries: [
            { id: 'offline', seenOn: '2026-12-05', by: 'agent-a', verdict: 'shrug' },
            { id: 42, seenOn: '2026-12-05' },
            { id: 'prompts', seenOn: 'yesterday' },
            { id: 'first-run', seenOn: '2026-12-01' },
          ],
        })
      )
    ).toEqual([entry('offline', '2026-12-05', 'agent-a'), entry('first-run', '2026-12-01', 'unknown')]);
  });

  it('returns nothing for text that is not a log', () => {
    expect(parseSeenLog('{')).toEqual([]);
    expect(parseSeenLog('null')).toEqual([]);
  });
});

describe('exportSeenLog', () => {
  it('writes the committed shape, sorted by day then id', () => {
    const block = exportSeenLog(
      [entry('prompts', '2026-12-05'), entry('offline', '2026-12-05'), entry('first-run', '2026-12-01')],
      '2026-12-06'
    );
    const parsed = JSON.parse(block) as { schema: number; updatedOn: string; entries: { id: string }[] };
    expect(parsed.schema).toBe(1);
    expect(parsed.updatedOn).toBe('2026-12-06');
    expect(parsed.entries.map((item) => item.id)).toEqual(['first-run', 'offline', 'prompts']);
  });

  it('stamps today when no day is given', () => {
    const parsed = JSON.parse(exportSeenLog([])) as { updatedOn: string };
    expect(parsed.updatedOn).toBe(todayIso());
  });

  it('uses the clock-skew-adjusted local day, not the raw device day', () => {
    const originalTz = process.env.TZ;
    process.env.TZ = 'America/Chicago';
    vi.useFakeTimers();
    try {
      vi.setSystemTime(new Date('2026-12-15T02:00:00Z')); // Dec 14, 20:00 CST on the raw clock
      setCoreClockSkewMs(24 * 60 * 60 * 1000); // the app's adjusted local day is Dec 15
      expect(todayIso()).toBe('2026-12-15');
      const parsed = JSON.parse(exportSeenLog([])) as { updatedOn: string };
      expect(parsed.updatedOn).toBe('2026-12-15');
    } finally {
      vi.useRealTimers();
      setCoreClockSkewMs(0);
      if (originalTz === undefined) delete process.env.TZ;
      else process.env.TZ = originalTz;
    }
  });
});
