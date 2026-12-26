/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: A CSV file name and the app's "today" carry the keeper's own calendar day.
 * These tests freeze the clock in Central time and pin both callers, including a UTC day that is
 * already tomorrow and months and days that need leading zeros.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * The shared engine formatter is `localDateIsoFromDate(dt)` in
 * `src/engine/primitives/localDate.ts`. The feature CSV default and `todayDateIso()` keep their own
 * clocks (`new Date()` and `new Date(nowEpochMs())`) and only share the local-getter formatting.
 */
import { afterAll, afterEach, beforeAll, describe, expect, it, vi } from 'vitest';
import { localDateIsoFromDate } from '@engine/primitives/index';
import { buildDatedCsvFilename } from '@features/csv-exporter';
import { localDayIso, todayDateIso } from '../models/helpers';

const ORIGINAL_TZ = process.env.TZ;

const CASES = [
  {
    name: 'fixed local date',
    instant: '2026-07-04T17:00:00Z',
    local: '2026-07-04',
    utc: '2026-07-04',
  },
  {
    name: 'UTC and local differ',
    instant: '2026-12-15T02:00:00Z',
    local: '2026-12-14',
    utc: '2026-12-15',
  },
  {
    name: 'month and day under 10',
    instant: '2026-03-04T18:00:00Z',
    local: '2026-03-04',
    utc: '2026-03-04',
  },
] as const;

beforeAll(() => {
  process.env.TZ = 'America/Chicago';
});

afterEach(() => {
  vi.useRealTimers();
});

afterAll(() => {
  if (ORIGINAL_TZ === undefined) delete process.env.TZ;
  else process.env.TZ = ORIGINAL_TZ;
});

describe('local calendar date callers', () => {
  it('formats one Date with the local getters in the shared engine helper', () => {
    for (const entry of CASES) {
      vi.useFakeTimers();
      vi.setSystemTime(new Date(entry.instant));
      const date = new Date(entry.instant);
      expect(date.toISOString().slice(0, 10), `${entry.name} UTC day`).toBe(entry.utc);
      expect(localDateIsoFromDate(date), entry.name).toBe(entry.local);
    }
  });

  it('returns the local day of an ISO instant through localDayIso', () => {
    for (const entry of CASES) {
      expect(localDayIso(entry.instant), entry.name).toBe(entry.local);
    }
  });

  it('pins todayDateIso and the CSV filename default to the same local day', () => {
    for (const entry of CASES) {
      vi.useFakeTimers();
      vi.setSystemTime(new Date(entry.instant));
      expect(todayDateIso(), `${entry.name} todayDateIso`).toBe(entry.local);
      expect(buildDatedCsvFilename('records'), `${entry.name} buildDatedCsvFilename`).toBe(
        `records-export-${entry.local}.csv`
      );
    }
  });
});
