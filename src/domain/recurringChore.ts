/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The repeat rule for everyday barn chores: the next due date (pure UTC date
 * math), the duplicate guard, and the small device-local map that remembers which chore repeats.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * WO-83 recurring chore templates. Zero DOM/React imports. The repeat interval is never added to
 * the task row (that would be a schema change); it lives in a sidecar `localStorage` map keyed by
 * task id, accessed only through `try/catch` helpers so a blocked or full store never crashes.
 */

/** Sidecar map: task id -> repeat interval in days. Shared by the Tasks screen and its form. */
export const RECURRING_CHORE_STORAGE_KEY = 'pedigree.recurringChores.v1';

const YMD_DATE_PATTERN = /^(\d{4})-(\d{2})-(\d{2})$/;

/**
 * Adds a whole number of days to a `YYYY-MM-DD` date with pure UTC calendar math and returns the
 * next `YYYY-MM-DD`, or `null` when the date is not a real calendar day or the interval is not a
 * positive whole number of days.
 */
export function computeNextChoreDueIso(baseDateIso: string, intervalDays: number): string | null {
  if (!Number.isInteger(intervalDays) || intervalDays <= 0) return null;
  const match = YMD_DATE_PATTERN.exec(baseDateIso);
  if (!match) return null;
  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  if (year < 100 || month < 1 || month > 12 || day < 1 || day > 31) return null;
  // Reject dates that roll over on their own (2026-02-30, 2027-02-29), leap years included.
  const checked = new Date(Date.UTC(year, month - 1, day));
  if (
    checked.getUTCFullYear() !== year ||
    checked.getUTCMonth() !== month - 1 ||
    checked.getUTCDate() !== day
  ) {
    return null;
  }
  const next = new Date(Date.UTC(year, month - 1, day + intervalDays));
  return `${String(next.getUTCFullYear()).padStart(4, '0')}-${String(next.getUTCMonth() + 1).padStart(
    2,
    '0'
  )}-${String(next.getUTCDate()).padStart(2, '0')}`;
}

/** The task fields the duplicate guard reads. */
export interface RecurringChoreLike {
  title: string;
  dueDateIso?: string;
  completed?: boolean;
}

/**
 * True when the next occurrence should be queued: no existing incomplete task already carries the
 * same title (trimmed, case-insensitive) and due date. This keeps an uncheck/recheck from making a
 * second copy of the next chore.
 */
export function shouldQueueNextChore(
  task: RecurringChoreLike,
  existingTasks: readonly RecurringChoreLike[]
): boolean {
  const title = task.title.trim().toLowerCase();
  const dueDateIso = task.dueDateIso ?? '';
  if (!title || !dueDateIso) return false;
  return !existingTasks.some(
    (row) =>
      !row.completed &&
      (row.dueDateIso ?? '') === dueDateIso &&
      row.title.trim().toLowerCase() === title
  );
}

function recurrenceStorage(): Storage | null {
  try {
    return typeof localStorage === 'undefined' ? null : localStorage;
  } catch {
    // Blocked privacy mode: no storage is readable, so the repeat rule is not persisted.
    return null;
  }
}

/** Reads the sidecar map, keeping only positive whole-day entries; bad storage returns an empty map. */
export function readRecurringChoreDaysMap(): Record<string, number> {
  const storage = recurrenceStorage();
  if (!storage) return {};
  try {
    const raw = storage.getItem(RECURRING_CHORE_STORAGE_KEY);
    if (!raw) return {};
    const parsed: unknown = JSON.parse(raw);
    if (parsed === null || typeof parsed !== 'object' || Array.isArray(parsed)) return {};
    const map: Record<string, number> = {};
    for (const [taskId, value] of Object.entries(parsed as Record<string, unknown>)) {
      if (typeof value === 'number' && Number.isInteger(value) && value > 0) map[taskId] = value;
    }
    return map;
  } catch {
    // Corrupt or unreadable saved data falls back to the empty repeat map.
    return {};
  }
}

/** Saves or clears one task's repeat interval in the sidecar map. Never throws. */
export function setTaskRecurrenceDays(taskId: string, intervalDays: number | null): void {
  const storage = recurrenceStorage();
  if (!storage || !taskId) return;
  try {
    const map = readRecurringChoreDaysMap();
    if (intervalDays !== null && Number.isInteger(intervalDays) && intervalDays > 0) {
      map[taskId] = intervalDays;
    } else {
      delete map[taskId];
    }
    storage.setItem(RECURRING_CHORE_STORAGE_KEY, JSON.stringify(map));
  } catch {
    // Quota or blocked storage: the repeat rule is skipped and the chore still works.
    return;
  }
}
