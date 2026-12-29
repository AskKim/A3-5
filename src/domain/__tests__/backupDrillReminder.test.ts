// @vitest-environment jsdom
/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Proves the monthly Backup Drill reminder appears only after 30 UTC days,
 * goes quiet for a 7-day snooze, and never calls an unsealed backup verified.
 * PART 2 — FOR AI / DEVELOPERS: Vitest coverage for `src/domain/backupDrillReminder.ts` (WO-55).
 */
import { beforeEach, describe, expect, it } from 'vitest';
import {
  addUtcCalendarDays,
  BACKUP_DRILL_REMINDER_STORAGE_KEY,
  computeBackupDrillSnoozeUntilIso,
  latestVerifiedDrillIso,
  readBackupDrillSnoozedUntilIso,
  shouldShowMonthlyDrillReminder,
  writeBackupDrillSnoozedUntilIso,
} from '../backupDrillReminder';
import { saveBackupDrillStamp } from '../backupDrillStamps';

describe('backupDrillReminder (WO-55)', () => {
  beforeEach(() => {
    localStorage.clear();
  });

  it('shows only when backups exist', () => {
    expect(
      shouldShowMonthlyDrillReminder({
        lastVerifiedIso: null,
        snoozedUntilIso: null,
        todayIso: '2026-12-29',
        hasBackups: false,
      })
    ).toBe(false);
    expect(
      shouldShowMonthlyDrillReminder({
        lastVerifiedIso: null,
        snoozedUntilIso: null,
        todayIso: '2026-12-29',
        hasBackups: true,
      })
    ).toBe(true);
  });

  it('uses a 30-day UTC threshold, including month boundaries', () => {
    expect(
      shouldShowMonthlyDrillReminder({
        lastVerifiedIso: '2026-01-31T23:59:00.000Z',
        snoozedUntilIso: null,
        todayIso: '2026-03-02',
        hasBackups: true,
      })
    ).toBe(false);
    expect(
      shouldShowMonthlyDrillReminder({
        lastVerifiedIso: '2026-01-31T00:00:00.000Z',
        snoozedUntilIso: null,
        todayIso: '2026-03-03',
        hasBackups: true,
      })
    ).toBe(true);
  });

  it('stays hidden until the 7-day snooze date is reached', () => {
    const snoozedUntilIso = computeBackupDrillSnoozeUntilIso('2026-12-29');
    expect(snoozedUntilIso).toBe('2027-01-05');
    expect(
      shouldShowMonthlyDrillReminder({
        lastVerifiedIso: '2026-01-01',
        snoozedUntilIso,
        todayIso: '2027-01-04',
        hasBackups: true,
      })
    ).toBe(false);
    expect(
      shouldShowMonthlyDrillReminder({
        lastVerifiedIso: '2026-01-01',
        snoozedUntilIso,
        todayIso: '2027-01-05',
        hasBackups: true,
      })
    ).toBe(true);
  });

  it('adds days with UTC calendar math across year end', () => {
    expect(addUtcCalendarDays('2026-12-29', 7)).toBe('2027-01-05');
    expect(addUtcCalendarDays('2026-02-28', 2)).toBe('2026-03-02');
    expect(addUtcCalendarDays('not-a-date', 7)).toBeNull();
  });

  it('reads only verified stamps as the last verified drill', () => {
    const stamps = {
      'opfs:a': {
        backupKey: 'opfs:a',
        status: 'legacy_unsealed' as const,
        checkedAtIso: '2026-12-28T10:00:00.000Z',
        verifiedOnIso: null,
        label: 'Legacy / unsealed (not verified)',
      },
      'opfs:b': {
        backupKey: 'opfs:b',
        status: 'verified' as const,
        checkedAtIso: '2026-11-20T10:00:00.000Z',
        verifiedOnIso: '2026-11-20T10:00:00.000Z',
        label: 'Verified OK on Nov 20, 2026',
      },
      'opfs:c': {
        backupKey: 'opfs:c',
        status: 'verified' as const,
        checkedAtIso: '2026-12-01T10:00:00.000Z',
        verifiedOnIso: '2026-12-01T10:00:00.000Z',
        label: 'Verified OK on Dec 1, 2026',
      },
    };
    expect(latestVerifiedDrillIso(stamps)).toBe('2026-12-01T10:00:00.000Z');
    expect(
      latestVerifiedDrillIso({
        'opfs:a': stamps['opfs:a'],
      })
    ).toBeNull();
  });

  it('persists and reads the snooze date without throwing', () => {
    expect(readBackupDrillSnoozedUntilIso()).toBeNull();
    writeBackupDrillSnoozedUntilIso('2027-01-05');
    expect(readBackupDrillSnoozedUntilIso()).toBe('2027-01-05');
    localStorage.setItem(BACKUP_DRILL_REMINDER_STORAGE_KEY, '{bad json');
    expect(readBackupDrillSnoozedUntilIso()).toBeNull();
  });

  it('keeps a verified drill stamp visible to the reminder reader', () => {
    saveBackupDrillStamp({
      backupKey: 'opfs:latest',
      status: 'verified',
      checkedAtIso: '2026-12-20T09:00:00.000Z',
      verifiedOnIso: '2026-12-20T09:00:00.000Z',
      label: 'Verified OK on Dec 20, 2026',
    });
    expect(latestVerifiedDrillIso(
      JSON.parse(localStorage.getItem('pedigree.backupHealthDrill.v1') ?? '{}')
    )).toBe('2026-12-20T09:00:00.000Z');
  });
});
