/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Stores the Backup Health Drill "Verified OK" stamps on this device, so a
 * verified backup keeps its stamp after a reload.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Moved out of `snapshotCompare.ts` (2026-12-29) so the backup vault panel can read and clear
 * stamps at render time without pulling the snapshot diff and drill-summary code into the
 * Import/Export hub chunk. Storage access is guarded: blocked storage or quota errors never throw.
 */

import type { BackupDrillStatus, StoredBackupDrillStamp } from './snapshotCompare';

const BACKUP_HEALTH_DRILL_STORAGE_KEY = 'pedigree.backupHealthDrill.v1';

function getDrillStorage(): Storage | null {
  try {
    const g = globalThis as unknown as { localStorage?: Storage };
    return g.localStorage ?? null;
  } catch {
    // Blocked storage access means the drill stamps cannot be read or written here.
    return null;
  }
}

/**
 * Safely reads saved Health Drill verification stamps from localStorage (fallback to empty map).
 */
export function loadBackupDrillStamps(): Record<string, StoredBackupDrillStamp> {
  try {
    const storage = getDrillStorage();
    if (!storage) return {};
    const raw = storage.getItem(BACKUP_HEALTH_DRILL_STORAGE_KEY);
    if (!raw) return {};
    const parsed: unknown = JSON.parse(raw);
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) return {};
    const result: Record<string, StoredBackupDrillStamp> = {};
    for (const [k, v] of Object.entries(parsed as Record<string, unknown>)) {
      if (!v || typeof v !== 'object' || Array.isArray(v)) continue;
      const entry = v as Record<string, unknown>;
      if (
        typeof entry.backupKey === 'string' &&
        typeof entry.status === 'string' &&
        typeof entry.checkedAtIso === 'string' &&
        typeof entry.label === 'string'
      ) {
        result[k] = {
          backupKey: entry.backupKey,
          status: entry.status as BackupDrillStatus,
          checkedAtIso: entry.checkedAtIso,
          verifiedOnIso: typeof entry.verifiedOnIso === 'string' ? entry.verifiedOnIso : null,
          label: entry.label,
        };
      }
    }
    return result;
  } catch {
    // The failure is shown to the user in this panel's error message.
    return {};
  }
}

/**
 * Safely saves Health Drill verification stamps to localStorage (quota/private mode never crashes).
 */
export function saveBackupDrillStamp(stamp: StoredBackupDrillStamp): void {
  try {
    const storage = getDrillStorage();
    if (!storage) return;
    const current = loadBackupDrillStamps();
    current[stamp.backupKey] = stamp;
    storage.setItem(BACKUP_HEALTH_DRILL_STORAGE_KEY, JSON.stringify(current));
  } catch {
    // Private browsing or quota full: keep in-memory result without crashing.
  }
}

/**
 * Removes a saved Health Drill stamp when its backup is deleted so storage stays tidy.
 */
export function removeBackupDrillStamp(backupKey: string): void {
  try {
    const storage = getDrillStorage();
    if (!storage) return;
    const current = loadBackupDrillStamps();
    if (!(backupKey in current)) return;
    delete current[backupKey];
    storage.setItem(BACKUP_HEALTH_DRILL_STORAGE_KEY, JSON.stringify(current));
  } catch {
    // Ignore storage errors safely.
  }
}
