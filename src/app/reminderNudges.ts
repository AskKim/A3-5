/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Calm, off-by-default local nudge helpers. Two categories only: a backup
 * check-in and a withdrawal HOLD ending soon. No server, no cloud, no veterinary advice.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Pure helpers for the T4-00d nudges. They hold no state and touch no storage; the reminder
 * port and scheduler own delivery. Text builders here keep the safety rule in one place:
 * a missing or unknown clear date never produces the word "safe".
 */

import { formatWithdrawalHoldLabel, MISSING_CLEAR_DATE_HOLD } from '@domain/models';

export const BACKUP_CHECK_IN_CATEGORY = 'backup-check-in';
export const WITHDRAWAL_HOLD_CATEGORY = 'withdrawal-hold';

export const DEVICE_RELIABILITY_LINE =
  'Notifications are best-effort: this browser or OS may not wake the app when it is closed or battery-restricted.';

export function daysSinceIso(iso: string | null | undefined, nowIso: string): number | null {
  if (!iso) return null;
  const then = Date.parse(iso);
  const now = Date.parse(nowIso);
  if (!Number.isFinite(then) || !Number.isFinite(now)) return null;
  return Math.max(0, Math.floor((now - then) / (24 * 60 * 60 * 1000)));
}

export function buildBackupCheckInMessage(days: number | null): string {
  const count = days === null ? 0 : Math.max(0, Math.floor(days));
  return `It's been ${count} days since your last saved backup file.`;
}

export function buildWithdrawalHoldMessage(name: string, clearDateIso?: string | null): string {
  const label = formatWithdrawalHoldLabel(clearDateIso);
  if (label === MISSING_CLEAR_DATE_HOLD) {
    return `${name}'s withdrawal period has no clear date — ${MISSING_CLEAR_DATE_HOLD}. Tap to double-check.`;
  }
  return `${name}'s withdrawal period clears tomorrow — tap to double-check. (${label})`;
}

export function isSafeToSayClear(clearDateIso?: string | null): boolean {
  return Boolean(clearDateIso?.trim()) && formatWithdrawalHoldLabel(clearDateIso) !== MISSING_CLEAR_DATE_HOLD;
}