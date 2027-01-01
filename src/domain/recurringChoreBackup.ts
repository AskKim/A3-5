/**
 * Repeat rules for chores, kept beside the task list and in every backup.
 *
 * PART 1 — FOR HUMANS: A chore can repeat every N days. Those repeat rules live in the saved
 * settings too, so they come back on a new phone or after a restore. This file keeps them clean.
 * PART 2 — FOR AI / DEVELOPERS: sanitize/merge/hydrate helpers for `settings.recurringChoreDays`
 * (task id -> whole days). Pure TypeScript, no DOM except the optional localStorage read.
 */

import type { WorkspaceTask } from './models';

/** Task id -> repeat every this many days. */
export type RecurringChoreDaysMap = Record<string, number>;

const RECURRING_CHORE_STORAGE_KEY = 'pedigree.recurringChoreDays.v1';

function recurrenceStorage(): Storage | null {
  try {
    return typeof localStorage === 'undefined' ? null : localStorage;
  } catch {
    // Blocked privacy mode: the rules still work, they just stay on the saved settings alone.
    return null;
  }
}

function readDeviceMap(): unknown {
  const storage = recurrenceStorage();
  if (!storage) return {};
  try {
    const raw = storage.getItem(RECURRING_CHORE_STORAGE_KEY);
    return raw ? (JSON.parse(raw) as unknown) : {};
  } catch {
    // Unreadable saved rules: the settings copy still carries them, so this copy is just skipped.
    return {};
  }
}