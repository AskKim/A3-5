/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */
import { describe, expect, it } from 'vitest';
import {
  DEFAULT_QUARANTINE_DAYS,
  biosecurityWarning,
  computeQuarantine,
  defaultQuarantineDaysForSpecies,
  evaluateQuarantine,
  getQuarantineStatus,
  getQuarantineTimer,
  isInQuarantine,
  isQuarantined,
  normalizeIsolationDays,
  normalizeQuarantineDays,
  penBadgeLabel,
  quarantineAlertText,
  quarantineBadge,
  quarantineBadgeLabel,
  quarantineDaysElapsed,
  quarantineDaysLeft,
  quarantineDaysRemaining,
  quarantineEndDateIso,
  quarantineLabel,
  quarantinePenBadge,
  quarantineStatus,
  quarantineTimer,
  quarantineWarning,
  quarantineWarningMessage,
  resolveQuarantineDays,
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

  it('flags a valid start date with zero days as invalid instead of released', () => {
    const r = evaluateQuarantine('2026-01-01', 0, '2026-01-02');
    expect(r).toMatchObject({
      status: 'invalid',
      startDateIso: '2026-01-01',
      durationDays: 0,
      endDateIso: '',
      isActive: false,
      penBadge: '',
      badge: 'Quarantine dates need review',
      warning: null,
      alertText: null,
    });
  });

  it('reports elapsed days clamped to the duration and singular day badges', () => {
    const oneDay = evaluateQuarantine('2026-01-01', 1, '2026-01-01');
    expect(oneDay.badge).toBe('In Quarantine — 1 day left (until 2026-01-02)');
    expect(oneDay.penBadge).toBe('In Quarantine');
    expect(oneDay.penBadgeLabel).toBe('In Quarantine');
    expect(oneDay.daysElapsed).toBe(0);
    expect(oneDay.elapsedDays).toBe(0);
    expect(quarantineDaysElapsed('2026-01-01', 1, '2026-01-10')).toBe(1);
    expect(quarantineDaysElapsed('2026-01-05', 14, '2026-01-06')).toBe(1);

    const released = evaluateQuarantine('2026-01-01', 1, '2026-01-03');
    expect(released.badge).toBe('Quarantine complete (2026-01-02)');
    expect(released.penBadge).toBe('');
    expect(released.penBadgeLabel).toBe('');
    expect(released.daysElapsed).toBe(1);
  });

  it('accepts object aliases for start, duration and today', () => {
    const r = quarantineTimer({
      startIso: '2026-02-01',
      isolationDays: '10',
      referenceIso: '2026-02-05',
    });
    expect(r).toMatchObject({
      startDateIso: '2026-02-01',
      durationDays: 10,
      endDateIso: '2026-02-11',
      daysRemaining: 6,
      status: 'active',
    });
  });

  it('answers every alias with the same timer result', () => {
    const r = computeQuarantine('2026-01-01', 14, '2026-01-05');
    expect(getQuarantineTimer('2026-01-01', 14, '2026-01-05')).toEqual(r);
    expect(quarantineEndDateIso(r)).toBe('2026-01-15');
    expect(quarantineDaysLeft('2026-01-01', 14, '2026-01-05')).toBe(10);
    expect(quarantineDaysRemaining('2026-01-01', 14, '2026-01-05')).toBe(10);
    expect(isQuarantined('2026-01-01', 14, '2026-01-05')).toBe(true);
    expect(getQuarantineStatus('2026-01-01', 14, '2026-01-05')).toBe('active');
    expect(quarantineBadgeLabel('2026-01-01', 14, '2026-01-05')).toContain('In Quarantine');
    expect(quarantinePenBadge('2026-01-01', 14, '2026-01-05')).toBe('In Quarantine');
    expect(penBadgeLabel('2026-01-01', 14, '2026-01-05')).toBe('In Quarantine');
    expect(quarantineLabel('2026-01-01', 14, '2026-01-05')).toContain('In Quarantine');
    expect(quarantineWarningMessage('2026-01-01', 14, '2026-01-05')).toBe(r.warning);
    expect(biosecurityWarning('2026-01-01', 14, '2026-01-05')).toBe(r.warning);
    expect(quarantineAlertText('2026-01-01', 14, '2026-01-05')).toBe(r.warning);
    expect(quarantinePenBadge('2026-01-01', 14, '2026-01-20')).toBe('');
  });

  it('resolves days from an explicit value or species default', () => {
    expect(normalizeIsolationDays('21')).toBe(21);
    expect(normalizeIsolationDays(99999)).toBe(3650);
    expect(resolveQuarantineDays(0, 'Goat')).toBe(30);
    expect(resolveQuarantineDays('7', 'Goat')).toBe(7);
    expect(defaultQuarantineDaysForSpecies('Cavy')).toBe(21);
    expect(defaultQuarantineDaysForSpecies('Dairy Cattle')).toBe(30);
    expect(defaultQuarantineDaysForSpecies('Pig')).toBe(30);
    expect(defaultQuarantineDaysForSpecies('Sheep')).toBe(30);
    expect(defaultQuarantineDaysForSpecies('Unicorn')).toBe(DEFAULT_QUARANTINE_DAYS);
    expect(defaultQuarantineDaysForSpecies('   ')).toBe(DEFAULT_QUARANTINE_DAYS);
    expect(defaultQuarantineDaysForSpecies()).toBe(DEFAULT_QUARANTINE_DAYS);
  });
});
