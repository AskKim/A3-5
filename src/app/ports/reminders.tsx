/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The single place the UI asks for reminders, and the only place the two halves meet.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Reminders capability port (`src/app/ports/reminders.tsx`).
 *
 * The schedule rules live in `@features/reminders` and the browser delivery/persistence in
 * `src/storage/reminderScheduler.ts`; neither may import the other (`storage` may not import
 * `@features`). The app layer is the only place allowed to know both, so this port composes them:
 * it builds the schedule from the caller's calendar inputs, then hands the due entries to delivery.
 *
 * Like the other ports this is injectable: the browser implementation is active by default, and a
 * test or alternate shell can swap it with `setRemindersPort` / `resetRemindersPort`.
 */
import { createContext, useContext, type ReactNode } from 'react';
import {
  buildReminderSchedule,
  type ReminderMilestoneInput,
  type ReminderScheduleSettings,
  type ReminderSnooze,
  type ReminderTaskInput,
  type ScheduledReminder,
} from '@features/reminders';
import { formatReadableDate } from '../../domain/models';
import {
  deliverDueReminders,
  getReminderCategories,
  getReminderPermissionState,
  isReminderCategorySnoozed,
  loadReminderState,
  pauseAllReminders,
  requestReminderPermission,
  setReminderCategoryEnabled,
  setRemindersEnabled,
  snoozeReminderCategory,
  snoozeReminderEntry,
  type ReminderCategory,
  type ReminderCategorySettings,
  type ReminderDeliveryEntry,
  type ReminderDeliveryResult,
  type ReminderPermissionState,
  type ReminderPersistedState,
} from '../../storage/reminderScheduler';

export type {
  ReminderCategory,
  ReminderCategorySettings,
  ReminderDeliveryResult,
  ReminderPersistedState,
  ReminderPermissionState,
};

interface RunDueRemindersParams {
  nowIso: string;
  settings: ReminderScheduleSettings;
  tasks?: readonly ReminderTaskInput[];
  milestones?: readonly ReminderMilestoneInput[];
  snoozes?: readonly ReminderSnooze[];
}

interface ReminderRunResult extends ReminderDeliveryResult {
  /** The full schedule that was considered, due or not — useful for a diagnostics view. */
  scheduled: ScheduledReminder[];
}

/** One animal whose withdrawal hold nudge may be due. */
export interface WithdrawalHoldNudgeInput {
  animalId: string;
  animalName: string;
  /** `YYYY-MM-DD`; blank or unknown must never be described as safe. */
  clearDateIso?: string | null;
}

interface RunLocalNudgesParams {
  nowIso: string;
  /** When the last saved backup file was written (`YYYY-MM-DD` or ISO instant). */
  lastBackupAtIso?: string | null;
  withdrawals?: readonly WithdrawalHoldNudgeInput[];
}

/** Everything a reminder surface needs, with no storage or feature import on the component side. */
export interface RemindersPort {
  loadState(): ReminderPersistedState;
  getPermission(): ReminderPermissionState;
  requestPermission(): Promise<ReminderPermissionState>;
  setEnabled(enabled: boolean): ReminderPersistedState;
  snooze(key: string, untilIso: string): ReminderPersistedState;
  setCategoryEnabled(category: ReminderCategory, enabled: boolean): ReminderPersistedState;
  snoozeCategory(category: ReminderCategory, untilIso: string): ReminderPersistedState;
  pauseAll(): ReminderPersistedState;
  /** Composes the schedule and delivers everything already due. Never throws. */
  runDue(params: RunDueRemindersParams): Promise<ReminderRunResult>;
  /** Builds the two local nudge categories and delivers the due ones. Never throws. */
  runLocalNudges(params: RunLocalNudgesParams): Promise<ReminderDeliveryResult>;
}

export const BACKUP_CHECK_IN_TITLE = 'Backup check-in';
export const WITHDRAWAL_HOLD_TITLE = 'Withdrawal HOLD ending soon';
export const BACKUP_CHECK_IN_KEY_PREFIX = 'local-nudge:backup-checkin';
export const WITHDRAWAL_HOLD_KEY_PREFIX = 'local-nudge:withdrawal-hold';

const YMD_RE = /^\d{4}-\d{2}-\d{2}$/;
const DAY_MS = 86_400_000;

function normalizeYmd(value: string | null | undefined): string {
  const trimmed = typeof value === 'string' ? value.trim() : '';
  const ymd = trimmed.slice(0, 10);
  return YMD_RE.test(ymd) ? ymd : '';
}

function ymdUtcMs(ymd: string): number {
  const [year, month, day] = ymd.split('-').map(Number);
  return Date.UTC(year, month - 1, day);
}

function daysBetweenYmd(fromYmd: string, toYmd: string): number | null {
  if (!YMD_RE.test(fromYmd) || !YMD_RE.test(toYmd)) return null;
  return Math.round((ymdUtcMs(toYmd) - ymdUtcMs(fromYmd)) / DAY_MS);
}

/**
 * Shared withdrawal hold label (`first/T1-02a`). A missing or unknown clear date is always
 * described as missing, never as safe.
 */
export function formatWithdrawalHoldLabel(
  clearDateIso?: string | null,
  formatDate: (iso: string) => string = formatReadableDate
): string {
  const ymd = normalizeYmd(clearDateIso);
  if (!ymd) return 'Missing clear date — HOLD';
  return `Hold until ${formatDate(ymd)}`;
}

/** Exact backup check-in message. */
export function buildBackupCheckInMessage(days: number): string {
  const wholeDays = Math.max(0, Math.floor(days));
  return `It's been ${wholeDays} ${wholeDays === 1 ? 'day' : 'days'} since your last saved backup file.`;
}

/**
 * Exact withdrawal HOLD nudge message. Returns `null` when the hold is not clearing tomorrow.
 * A missing or unknown clear date gets the shared HOLD label, never the word "safe".
 */
export function buildWithdrawalHoldNudgeMessage(
  animalName: string,
  clearDateIso: string | null | undefined,
  nowIso: string
): string | null {
  const name = animalName.trim() || 'This animal';
  const clearYmd = normalizeYmd(clearDateIso);
  if (!clearYmd) {
    return `${name}: ${formatWithdrawalHoldLabel(clearDateIso)}. Tap to double-check.`;
  }
  const todayYmd = normalizeYmd(nowIso);
  const daysLeft = todayYmd ? daysBetweenYmd(todayYmd, clearYmd) : null;
  if (daysLeft !== 1) return null;
  return `${name}'s withdrawal period clears tomorrow — tap to double-check.`;
}

function buildLocalNudgeEntries(
  state: ReminderPersistedState,
  params: RunLocalNudgesParams
): ReminderDeliveryEntry[] {
  const nowIso = params.nowIso;
  const nowMs = Date.parse(nowIso);
  if (!Number.isFinite(nowMs)) return [];
  const todayYmd = normalizeYmd(nowIso);
  if (!todayYmd) return [];
  const categories = getReminderCategories(state);
  const entries: ReminderDeliveryEntry[] = [];

  if (
    categories.backupCheckIn &&
    !isReminderCategorySnoozed(state, 'backupCheckIn', nowIso)
  ) {
    const lastYmd = normalizeYmd(params.lastBackupAtIso);
    const days = lastYmd ? daysBetweenYmd(lastYmd, todayYmd) : null;
    if (days !== null && days >= 0) {
      entries.push({
        key: `${BACKUP_CHECK_IN_KEY_PREFIX}@${todayYmd}`,
        title: BACKUP_CHECK_IN_TITLE,
        detail: buildBackupCheckInMessage(days),
        fireAtIso: nowIso,
      });
    }
  }

  if (
    categories.withdrawalHold &&
    !isReminderCategorySnoozed(state, 'withdrawalHold', nowIso)
  ) {
    for (const item of params.withdrawals || []) {
      const detail = buildWithdrawalHoldNudgeMessage(item.animalName, item.clearDateIso, nowIso);
      if (!detail) continue;
      entries.push({
        key: `${WITHDRAWAL_HOLD_KEY_PREFIX}:${item.animalId}@${todayYmd}`,
        title: WITHDRAWAL_HOLD_TITLE,
        detail,
        fireAtIso: nowIso,
      });
    }
  }

  return entries;
}

/** The browser implementation: feature schedule + storage delivery. */
export const browserRemindersPort: RemindersPort = {
  loadState: loadReminderState,
  getPermission: getReminderPermissionState,
  requestPermission: requestReminderPermission,
  setEnabled: setRemindersEnabled,
  snooze: snoozeReminderEntry,
  setCategoryEnabled: setReminderCategoryEnabled,
  snoozeCategory: snoozeReminderCategory,
  pauseAll: pauseAllReminders,
  async runDue(params) {
    const state = loadReminderState();
    // Pass the full schedule (delivered keys included) so delivery can prune old delivered keys
    // against the current due list before deciding what still needs to be shown.
    const scheduled = buildReminderSchedule({
      nowIso: params.nowIso,
      settings: params.settings,
      tasks: params.tasks,
      milestones: params.milestones,
      snoozes: params.snoozes || state.snoozes,
    });
    const result = await deliverDueReminders(scheduled, params.nowIso);
    return { ...result, scheduled };
  },
  async runLocalNudges(params) {
    const state = loadReminderState();
    return deliverDueReminders(buildLocalNudgeEntries(state, params), params.nowIso);
  },
};

let activePort: RemindersPort = browserRemindersPort;

function getRemindersPort(): RemindersPort {
  return activePort;
}

/** Swaps the port (tests, alternate shells). Returns the previous port for easy restoration. */
function setRemindersPort(next: RemindersPort): RemindersPort {
  const previous = activePort;
  activePort = next;
  return previous;
}

export function resetRemindersPort(): void {
  activePort = browserRemindersPort;
}

const RemindersPortContext = createContext<RemindersPort | null>(null);

/** Reads the port: an injected provider wins, otherwise the browser implementation is used. */
export function useRemindersPort(): RemindersPort {
  const injected = useContext(RemindersPortContext);
  return injected ?? getRemindersPort();
}

/** Injects a different reminders capability (tests, alternate host shells). */
function RemindersPortProvider({
  value,
  children,
}: {
  value: RemindersPort;
  children: ReactNode;
}) {
  return <RemindersPortContext.Provider value={value}>{children}</RemindersPortContext.Provider>;
}
