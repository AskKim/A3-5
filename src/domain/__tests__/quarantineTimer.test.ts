/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */
import { describe, expect, it } from 'vitest';
import {
  DEFAULT_QUARANTINE_DAYS,
  evaluateQuarantine,
  isInQuarantine,
  normalizeQuarantineDays,
  quarantineBadge,
  quarantineDaysRemaining,
  quarantineEndDateIso,
  quarantineStatus,
  quarantineWarning,
  speciesDefaultQuarantineDays,
} from '../quarantineTimer';

describe('quarantineTimer', () => {
  it('computes the end date and days remaining for a normal quarantine', () => {
    expect(quarantineEndDateIso('2026-01-01', 14)).toBe('2026-01-15');
    expect(quarantineDaysRemaining('2026-01-01', 14, '2026-01-05')).toBe(10);
    expect(quarantineStatus('2026-01-01', 14, '2026-01-05')).toBe('active');
    expect(isInQuarantine('2026-01-01', 14, '2026-01-05')).toBe(true);
    expect(quarantineBadge('2026-01-01', 14, '2026-01-05')).toContain('In Quarantine');
    expect(quarantineWarning('2026-01-01', 14, '2026-01-05')).toContain('isolation');
  });

  it('marks quarantine released after the end date', () => {
    expect(quarantineStatus('2026-01-01', 14, '2026-01-20')).toBe('released');
    expect(quarantineDaysRemaining('2026-01-01', 14, '2026-01-20')).toBe(0);
    expect(isInQuarantine('2026-01-01', 14, '2026-01-20')).toBe(false);
    expect(quarantineWarning('2026-01-01', 14, '2026-01-20')).toBeNull();
  });

  it('is empty-state safe', () => {
    const r = evaluateQuarantine('', 0);
    expect(r.status).toBe('none');
    expect(r.endDateIso).toBe('');
    expect(r.daysRemaining).toBe(0);
    expect(r.warning).toBeNull();
    expect(r.badge).toBe('');
  });

  it('handles sparse/invalid inputs', () => {
    expect(quarantineEndDateIso('not-a-date', 14)).toBe('');
    expect(quarantineEndDateIso('2026-01-01', 0)).toBe('');
    expect(quarantineEndDateIso('2026-01-01', Number.NaN)).toBe('');
    expect(normalizeQuarantineDays('abc')).toBe(0);
    expect(normalizeQuarantineDays(-3)).toBe(0);
    expect(normalizeQuarantineDays(14.6)).toBe(15);
  });

  it('handles boundary values', () => {
    // one day
    expect(quarantineEndDateIso('2026-01-01', 1)).toBe('2026-01-02');
    expect(quarantineDaysRemaining('2026-01-01', 1, '2026-01-01')).toBe(1);
    // end date itself is released boundary
    expect(quarantineStatus('2026-01-01', 1, '2026-01-02')).toBe('released');
    // month/year rollover via UTC
    expect(quarantineEndDateIso('2026-12-25', 10)).toBe('2027-01-04');
  });

  it('accepts an input object', () => {
    const r = evaluateQuarantine({
      startDateIso: '2026-02-01',
      durationDays: 21,
      todayIso: '2026-02-10',
    });
    expect(r.endDateIso).toBe('2026-02-22');
    expect(r.daysRemaining).toBe(12);
    expect(r.status).toBe('active');
  });

  it('provides species defaults', () => {
    expect(speciesDefaultQuarantineDays('Rabbit')).toBe(14);
    expect(speciesDefaultQuarantineDays('Guinea Pig')).toBe(21);
    expect(speciesDefaultQuarantineDays('Goat')).toBe(30);
    expect(speciesDefaultQuarantineDays('')).toBe(DEFAULT_QUARANTINE_DAYS);
  });

  it('uses UTC date math (no DST drift) for leap days', () => {
    expect(quarantineEndDateIso('2024-02-28', 2)).toBe('2024-03-01');
  });
});
