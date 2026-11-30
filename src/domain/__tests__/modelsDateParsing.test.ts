import { describe, expect, it } from 'vitest';
import { formatIsoDateForDisplay, parseIsoUtcMs } from '../models';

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
    const originalTz = process.env.TZ;
    process.env.TZ = 'America/Los_Angeles';
    try {
      // A plain `new Date('2026-02-03')` is UTC midnight, which reads as Feb 2 here.
      expect(new Date('2026-02-03').toLocaleDateString('en-US')).toBe('2/2/2026');
      expect(formatIsoDateForDisplay('2026-02-03')).toBe('2/3/2026');
    } finally {
      if (originalTz === undefined) delete process.env.TZ;
      else process.env.TZ = originalTz;
    }
  });

  it('ignores surrounding whitespace on a date-only value', () => {
    expect(formatIsoDateForDisplay(' 2024-02-29 ')).toBe(
      new Date(Date.UTC(2024, 1, 29)).toLocaleDateString('en-US', { timeZone: 'UTC' })
    );
  });

  it('still treats a full ISO timestamp as an instant in the device zone', () => {
    const iso = '2026-02-03T23:30:00.000Z';
    expect(formatIsoDateForDisplay(iso)).toBe(new Date(iso).toLocaleDateString('en-US'));
  });

  it('renders empty and unparseable values as empty text', () => {
    expect(formatIsoDateForDisplay(undefined)).toBe('');
    expect(formatIsoDateForDisplay(null)).toBe('');
    expect(formatIsoDateForDisplay('   ')).toBe('');
    expect(formatIsoDateForDisplay('2026-02-30')).toBe('');
    expect(formatIsoDateForDisplay('not-a-date')).toBe('');
  });
});
