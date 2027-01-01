/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Keeps the repeat rule for everyday barn chores inside the workspace
 * settings, so a backup, a cleared browser or another device still knows which chores repeat.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * The repeat interval is deliberately kept off the task row (that would be a schema change), so
 * the Tasks screen keeps it in a device-local `localStorage` sidecar keyed by task id. That sidecar
 * is outside every backup. This module cleans the same map when it travels in
 * `settings.recurringChoreDays` and merges the two maps when a workspace loads.
 *
 * No schema bump is needed: settings already travel in the backup snapshot and in the
 * `workspace_settings.extra_settings_json` column. `snapshotChecksum` is left alone so hashes of
 * older backups stay valid.
 */

import { RECURRING_CHORE_STORAGE_KEY } from './recurringChore';

/** Task id -> repeat interval in whole days. Unknown or invalid entries are dropped. */
export type RecurringChoreDaysMap = Record<string, number>;

/** The longest repeat interval this map keeps: ten years of whole days. */
const MAX_INTERVAL_DAYS = 3650;

/** The longest task id kept as a key, so a crafted backup cannot bloat the settings row. */
const MAX_TASK_ID_LENGTH = 200;

/** The most repeat rules kept in one workspace. */
const MAX_ENTRIES = 5000;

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

/**
 * Keeps only real repeat rules from an unknown value: a plain object whose keys are task ids and
 * whose values are positive whole days. Anything else is dropped without an error.
 */
export function sanitizeRecurringChoreDays(raw: unknown): RecurringChoreDaysMap {
  if (raw === null || typeof raw !== 'object' || Array.isArray(raw)) return {};
  const map: RecurringChoreDaysMap = {};
  let kept = 0;
  for (const [taskId, value] of Object.entries(raw as Record<string, unknown>)) {
    if (kept >= MAX_ENTRIES) break;
    const id = typeof taskId === 'string' ? taskId.trim() : '';
    if (!id || id.length > MAX_TASK_ID_LENGTH) continue;
    if (typeof value !== 'number' || !Number.isInteger(value) || value <= 0) continue;
    if (value > MAX_INTERVAL_DAYS) continue;
    map[id] = value;
    kept += 1;
  }
  return map;
}

/**
 * The union of the saved rules and the rules this device holds. A task the device knows keeps its
 * own interval, because the device map is the one the keeper last changed.
 */
export function mergeRecurringChoreDaysMaps(
  savedMap: unknown,
  deviceMap: unknown
): RecurringChoreDaysMap {
  return {
    ...sanitizeRecurringChoreDays(savedMap),
    ...sanitizeRecurringChoreDays(deviceMap),
  };
}

/**
 * Puts the saved repeat rules back onto this device after a load or a backup restore, and returns
 * the merged map the screen should show. Never throws: blocked storage means the saved rules are
 * still returned, they just cannot be written back.
 */
export function hydrateRecurringChoreDaysFromSettings(raw: unknown): RecurringChoreDaysMap {
  const saved = sanitizeRecurringChoreDays(raw);
  const device = sanitizeRecurringChoreDays(readDeviceMap());
  const merged = { ...saved, ...device };
  if (Object.keys(merged).length === 0) return merged;
  const storage = recurrenceStorage();
  if (!storage) return merged;
  try {
    if (storage.getItem(RECURRING_CHORE_STORAGE_KEY) !== JSON.stringify(merged)) {
      storage.setItem(RECURRING_CHORE_STORAGE_KEY, JSON.stringify(merged));
    }
  } catch {
    // Quota or blocked storage: the map is still returned and the chore still works.
    return merged;
  }
  return merged;
}
