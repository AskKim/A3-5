/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Decides when the monthly Backup Drill reminder strip should appear, and
 * remembers a one-week snooze so the reminder stays quiet.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Pure helpers for the WO-55 monthly Backup Drill reminder (`src/domain/backupDrillReminder.ts`).
 * Zero DOM/React imports. All calendar math uses `Date.UTC(y, m - 1, d + offset)` so a 30-day
 * threshold and a 7-day snooze never drift across daylight-saving changes or month ends.
 */

import { loadBackupDrillStamps } from './backupDrillStamps';
import type { StoredBackupDrillStamp } from './snapshotCompare';

/** Global (species-independent) storage key for the drill reminder snooze date. */
export const BACKUP_DRILL_REMINDER_STORAGE_KEY = 'pedigree.backupDrillReminder.v1';

/** The reminder appears once the last verified drill is older than 30 days. */
export const BACKUP_DRILL_REMINDER_DAYS = 30;

/** "Remind me next week" hides the strip for 7 days. */
export const BACKUP_DRILL_SNOOZE_DAYS = 7;

const DAY_MS = 24 * 60 * 60 * 1000;

interface CalendarDate {
  year: number;
  month: number;
  day: number;
}

function parseCalendarDate(iso: string | null | undefined): CalendarDate | null {
  if (typeof iso !== 'string') return null;
  const match = /^(\d{4})-(\d{2})-(\d{2})/.exec(iso.trim());
  if (!match) return null;
  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  if (month < 1 || month > 12 || day < 1 || day > 31) return null;
  const utc = new Date(Date.UTC(year, month - 1, day));
  if (
    utc.getUTCFullYear() !== year ||
    utc.getUTCMonth() !== month - 1 ||
    utc.getUTCDate() !== day
  ) {
    return null;
  }
  return { year, month, day };
}

function utcDayMs(iso: string | null | undefined): number | null {
  const parts = parseCalendarDate(iso);
  if (!parts) return null;
  return Date.UTC(parts.year, parts.month - 1, parts.day);
}

/**
 * Adds whole days to a calendar date with UTC math and returns `YYYY-MM-DD`, or null on bad input.
 */
export function addUtcCalendarDays(iso: string | null | undefined, offsetDays: number): string | null {
  const parts = parseCalendarDate(iso);
  if (!parts || !Number.isFinite(offsetDays)) return null;
  const ms = Date.UTC(parts.year, parts.month - 1, parts.day + offsetDays);
  return new Date(ms).toISOString().slice(0, 10);
}

/**
 * The snooze deadline for "Remind me next week" (today + 7 days, UTC calendar math).
 */
export function computeBackupDrillSnoozeUntilIso(todayIso: string): string | null {
  return addUtcCalendarDays(todayIso, BACKUP_DRILL_SNOOZE_DAYS);
}

/**
 * Quiet monthly reminder rule:
 * - no backups at all → no reminder;
 * - snoozed and today is before the snooze date → no reminder;
 * - never verified (or unreadable timestamp) → reminder;
 * - last verified more than 30 UTC calendar days ago → reminder.
 */
export function shouldShowMonthlyDrillReminder(input: {
  lastVerifiedIso: string | null | undefined;
  snoozedUntilIso: string | null | undefined;
  todayIso: string;
  hasBackups: boolean;
}): boolean {
  const { lastVerifiedIso, snoozedUntilIso, todayIso, hasBackups } = input;
  if (!hasBackups) return false;
  const todayMs = utcDayMs(todayIso);
  if (todayMs === null) return false;
  const snoozeMs = utcDayMs(snoozedUntilIso);
  if (snoozeMs !== null && todayMs < snoozeMs) return false;
  const lastMs = utcDayMs(lastVerifiedIso);
  if (lastMs === null) return true;
  const daysSince = Math.round((todayMs - lastMs) / DAY_MS);
  return daysSince > BACKUP_DRILL_REMINDER_DAYS;
}

/**
 * Latest verified drill date from the saved WO-06 stamps. Only `verified` stamps with a real
 * `verifiedOnIso` count; legacy/unsealed/mismatch stamps are never treated as verified.
 */
export function latestVerifiedDrillIso(
  stamps: Record<string, StoredBackupDrillStamp>
): string | null {
  let bestIso: string | null = null;
  let bestMs = -Infinity;
  for (const stamp of Object.values(stamps)) {
    if (!stamp || stamp.status !== 'verified') continue;
    const ms = utcDayMs(stamp.verifiedOnIso);
    if (ms === null || ms <= bestMs) continue;
    bestMs = ms;
    bestIso = stamp.verifiedOnIso;
  }
  return bestIso;
}

/**
 * Reads the snooze date from localStorage safely (blocked storage or corrupt data means "not snoozed").
 */
export function readBackupDrillSnoozedUntilIso(): string | null {
  try {
    const g = globalThis as unknown as { localStorage?: Storage };
    const storage = g.localStorage;
    if (!storage) return null;
    const raw = storage.getItem(BACKUP_DRILL_REMINDER_STORAGE_KEY);
    if (!raw) return null;
    const parsed: unknown = JSON.parse(raw);
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) return null;
    const value = (parsed as { snoozedUntilIso?: unknown }).snoozedUntilIso;
    if (typeof value !== 'string') return null;
    return parseCalendarDate(value) ? value : null;
  } catch {
    // Blocked storage or corrupt JSON: the reminder is simply not snoozed.
    return null;
  }
}

/**
 * Saves the snooze date in localStorage safely (private mode or quota errors never throw).
 */
export function writeBackupDrillSnoozedUntilIso(iso: string): void {
  try {
    const g = globalThis as unknown as { localStorage?: Storage };
    const storage = g.localStorage;
    if (!storage) return;
    if (!parseCalendarDate(iso)) return;
    storage.setItem(BACKUP_DRILL_REMINDER_STORAGE_KEY, JSON.stringify({ snoozedUntilIso: iso }));
  } catch {
    // Private browsing or quota full: keep the snooze in memory only.
  }
}

/** Safe read of the saved drill stamps: last verified date and whether any backup stamp exists. */
export function readDrillReminderState(): {
  lastVerifiedIso: string | null;
  hasBackupStamps: boolean;
} {
  const stamps = loadBackupDrillStamps();
  return {
    lastVerifiedIso: latestVerifiedDrillIso(stamps),
    hasBackupStamps: Object.keys(stamps).length > 0,
  };
}
