/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * Grouped date and age helpers: addDaysIso with a non-finite offset, models date parsing, local
 * calendar dates for callers, and species age bounds.
 */

import {
  afterAll,
  afterEach,
  beforeAll,
  describe,
  expect,
  it,
  vi,
} from 'vitest';
import { localDateIsoFromDate } from '@engine/primitives/index';
import { buildDatedCsvFilename } from '@features/csv-exporter';
import { addDaysIso, formatIsoDateForDisplay, parseIsoUtcMs } from '../models';
import { localDayIso, todayDateIso } from '../models/helpers';
import { PREDEFINED_SPECIES_PRESETS } from '../models/speciesPresets';
import {
  SPECIES_AGE_BOUNDS,
  speciesAgeWarning,
  speciesMaxAgeYears,
} from '../models/speciesAgeBounds';

describe('addDaysIso with a non-finite offset', () => {
  it('returns an empty string instead of NaN-NaN-NaN', () => {
    expect(addDaysIso('2026-01-15', Number.NaN)).toBe('');
  });

  it('returns an empty string for either infinity', () => {
    expect(addDaysIso('2026-01-15', Number.POSITIVE_INFINITY)).toBe('');
    expect(addDaysIso('2026-01-15', Number.NEGATIVE_INFINITY)).toBe('');
  });

  it('still rounds a finite fractional offset and crosses a month boundary', () => {
    expect(addDaysIso('2026-01-31', 1)).toBe('2026-02-01');
    expect(addDaysIso('2026-01-31', 1.4)).toBe('2026-02-01');
    expect(addDaysIso('2026-01-31', -1.6)).toBe('2026-01-29');
  });

  it('never hands a caller a string that is neither a real date nor empty', () => {
    const offsets = [Number.NaN, Number.POSITIVE_INFINITY, Number.NEGATIVE_INFINITY, 0, 1, -1, 366];
    for (const offset of offsets) {
      const result = addDaysIso('2024-02-29', offset);
      expect(
        result === '' || /^\d{4}-\d{2}-\d{2}$/.test(result),
        `offset ${String(offset)} produced "${result}"`
      ).toBe(true);
    }
  });
});

describe('parseIsoUtcMs — the one calendar-date parser behind growth, pedigree and report analytics', () => {
  it('parses a strict YYYY-MM-DD date as UTC midnight', () => {
    expect(parseIsoUtcMs('2026-02-03')).toBe(Date.UTC(2026, 1, 3));
    expect(parseIsoUtcMs('2024-02-29')).toBe(Date.UTC(2024, 1, 29));
    expect(parseIsoUtcMs('1970-01-01')).toBe(0);
  });

  it('ignores surrounding whitespace, so a padded date cannot mean two different things', () => {
    expect(parseIsoUtcMs(' 2026-02-03 ')).toBe(parseIsoUtcMs('2026-02-03'));
    expect(parseIsoUtcMs('\n2026-02-03\t')).toBe(Date.UTC(2026, 1, 3));
  });

  it('rejects anything that is not one exact calendar date', () => {
    expect(parseIsoUtcMs(undefined)).toBeNull();
    expect(parseIsoUtcMs('')).toBeNull();
    expect(parseIsoUtcMs('   ')).toBeNull();
    expect(parseIsoUtcMs('2026-2-3')).toBeNull();
    expect(parseIsoUtcMs('2026-02-03T00:00:00Z')).toBeNull();
    expect(parseIsoUtcMs('03/02/2026')).toBeNull();
    expect(parseIsoUtcMs('not-a-date')).toBeNull();
  });

  it('rejects impossible calendar dates instead of rolling them forward', () => {
    expect(parseIsoUtcMs('2026-02-30')).toBeNull();
    expect(parseIsoUtcMs('2025-02-29')).toBeNull();
    expect(parseIsoUtcMs('2026-13-01')).toBeNull();
    expect(parseIsoUtcMs('2026-00-10')).toBeNull();
    expect(parseIsoUtcMs('2026-04-31')).toBeNull();
  });
});

describe('formatIsoDateForDisplay — a stored calendar date never slides a day', () => {
  it('renders a date-only value as the same day even west of UTC', () => {
    // A plain `new Date('2026-02-03')` is UTC midnight, which reads as Feb 2 west of UTC.
    expect(
      new Date('2026-02-03').toLocaleDateString('en-US', { timeZone: 'America/Los_Angeles' })
    ).toBe('2/2/2026');
    expect(formatIsoDateForDisplay('2026-02-03', 'America/Los_Angeles')).toBe('2/3/2026');
  });

  it('ignores surrounding whitespace on a date-only value', () => {
    expect(formatIsoDateForDisplay(' 2024-02-29 ')).toBe(
      new Date(Date.UTC(2024, 1, 29)).toLocaleDateString('en-US', { timeZone: 'UTC' })
    );
  });

  it('still treats a full ISO timestamp as an instant in the supplied zone', () => {
    const iso = '2026-02-03T23:30:00.000Z';
    expect(formatIsoDateForDisplay(iso, 'America/Los_Angeles')).toBe('2/3/2026');
    expect(formatIsoDateForDisplay(iso, 'Asia/Tokyo')).toBe('2/4/2026');
  });

  it('renders empty and unparseable values as empty text', () => {
    expect(formatIsoDateForDisplay(undefined)).toBe('');
    expect(formatIsoDateForDisplay(null)).toBe('');
    expect(formatIsoDateForDisplay('   ')).toBe('');
    expect(formatIsoDateForDisplay('2026-02-30')).toBe('');
    expect(formatIsoDateForDisplay('not-a-date')).toBe('');
  });
});

describe('local calendar date callers', () => {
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

describe('SPECIES-AGE-BOUNDS-1 species age table', () => {
  const TODAY = '2026-12-19';

  it('has a bound for every built-in species preset and common non-mammal species', () => {
    for (const preset of PREDEFINED_SPECIES_PRESETS) {
      expect(speciesMaxAgeYears(preset.name)).toBeGreaterThan(0);
    }
    expect(speciesMaxAgeYears('Horse')).toBeGreaterThan(0);
    expect(speciesMaxAgeYears('Chicken')).toBeGreaterThan(0);
    expect(speciesMaxAgeYears('Duck')).toBeGreaterThan(0);
    expect(Object.keys(SPECIES_AGE_BOUNDS).length).toBeGreaterThan(10);
  });

  it('warns for a rabbit born in 2001', () => {
    expect(speciesAgeWarning('2001-01-01', 'Rabbit', 'Active', TODAY)).toContain(
      'older than the species maximum age'
    );
  });

  it('lets a 31-year-old pony pass without a warning', () => {
    expect(speciesAgeWarning('1995-01-01', 'Pony', 'Active', TODAY)).toBeNull();
    expect(speciesAgeWarning('1995-01-01', 'Horse', 'Active', TODAY)).toBeNull();
  });

  it('lets an old rabbit at 10 to 12 pass without a warning', () => {
    expect(speciesAgeWarning('2014-12-19', 'Rabbit', 'Active', TODAY)).toBeNull();
    expect(speciesAgeWarning('2016-12-19', 'Rabbit', 'Active', TODAY)).toBeNull();
  });

  it('warns just above the species bound and passes at the bound', () => {
    const max = speciesMaxAgeYears('Rabbit')!;
    expect(max).toBe(19);
    expect(speciesAgeWarning('2007-12-19', 'Rabbit', 'Active', TODAY)).toBeNull();
    expect(speciesAgeWarning('2007-12-18', 'Rabbit', 'Active', TODAY)).toContain(
      'older than the species maximum age'
    );
  });

  it('warns for a future birth date that implies a negative age', () => {
    expect(speciesAgeWarning('2027-01-01', 'Rabbit', 'Active', TODAY)).toContain(
      'negative age'
    );
  });

  it('clears the warning when the birth date is fixed', () => {
    expect(speciesAgeWarning('2001-01-01', 'Rabbit', 'Active', TODAY)).not.toBeNull();
    expect(speciesAgeWarning('2025-01-01', 'Rabbit', 'Active', TODAY)).toBeNull();
  });

  it('mentions active status only for an active animal and names what to check', () => {
    const active = speciesAgeWarning('2001-01-01', 'Rabbit', 'Active', TODAY)!;
    expect(active).toContain('It is Active.');
    expect(active).toContain('Check the birth date or the species.');
    const archived = speciesAgeWarning('2001-01-01', 'Rabbit', 'Archived', TODAY)!;
    expect(archived).not.toContain('It is Active');
  });

  it('does not warn for an unknown species age because no bound is known', () => {
    expect(speciesMaxAgeYears('Unlisted Exotic')).toBeNull();
    expect(speciesAgeWarning('2020-01-01', 'Unlisted Exotic', 'Active', TODAY)).toBeNull();
  });
});
