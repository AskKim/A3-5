/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Remembers the last successful export and any snooze, so the reminder does not nag.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Backup-reminder persistence policy, split out of `useWorkspaceStore`.
 *
 * Two pieces of state survive a reload: the last successful export and the "snoozed until"
 * deadline. The hook used to inline that storage handling in four places; it now lives here so the
 * behaviour can be tested without a React renderer. Every helper degrades to a no-op rather than
 * throwing — private browsing and sandboxed iframes reject `localStorage` at runtime.
 */
import type { LastBackupMeta } from '../../domain/backupStatus';
import { computeBackupContentFingerprint } from '../../domain/backupStatus';
import type { WorkspaceSnapshot } from '../../domain/models';
import { scopeStorageKey } from '../../storage/storageNamespace';

export const LAST_BACKUP_META_STORAGE_KEY = scopeStorageKey('pedigree.lastBackupMeta.v1');
export const BACKUP_REMINDER_SNOOZE_STORAGE_KEY = scopeStorageKey('pedigree.backupReminderSnoozedUntil.v1');
export const PENDING_KEEPER_ACTION_STORAGE_KEY = scopeStorageKey('pedigree.pendingKeeperAction.v1');

const PENDING_NOTICE_TAIL = ' did not finish. Nothing changed.';

type PendingAction = 'save' | 'import' | 'backup' | 'clear' | 'read';

function backupIdentity(storage: ReminderStorage): string {
  const meta = readStoredLastBackupMeta(storage);
  return `${meta?.exportedAtIso ?? ''}|${meta?.fileName ?? ''}`;
}

export function pendingKeeperAction(
  action: PendingAction,
  snapshot?: WorkspaceSnapshot | null
): string | null {
  const storage = defaultStorage();
  if (!storage) return null;
  try {
    if (action === 'clear') {
      storage.removeItem(PENDING_KEEPER_ACTION_STORAGE_KEY);
      return null;
    }
    if (action === 'read') {
      const mark = storage.getItem(PENDING_KEEPER_ACTION_STORAGE_KEY);
      if (!mark) return null;
      storage.removeItem(PENDING_KEEPER_ACTION_STORAGE_KEY);
      const kind = mark[0];
      const before =
        kind === 'b'
          ? backupIdentity(storage)
          : computeBackupContentFingerprint(snapshot!);
      if (before !== mark.slice(1)) return null;
      return kind === 's' || kind === 'i' || kind === 'b'
        ? `${kind === 's' ? 'Save' : kind === 'i' ? 'Import' : 'Backup'}${PENDING_NOTICE_TAIL}`
        : null;
    }
    const before =
      action === 'backup'
        ? backupIdentity(storage)
        : snapshot
          ? computeBackupContentFingerprint(snapshot)
          : null;
    if (before !== null) {
      storage.setItem(PENDING_KEEPER_ACTION_STORAGE_KEY, action[0] + before);
    }
  } catch {
    // Blocked or quota-full storage: the action still runs without a future notice.
  }
  return null;
}

/** The subset of `Storage` this policy needs, so tests can pass a fake without a DOM. */
export type ReminderStorage = Pick<Storage, 'getItem' | 'setItem' | 'removeItem'>;

function defaultStorage(): ReminderStorage | null {
  try {
    return typeof localStorage === 'undefined' ? null : localStorage;
  } catch {
    // Capability probe: restricted storage returns null.
    return null;
  }
}

/** Reads the snooze deadline; anything unparsable (or unavailable storage) counts as "not snoozed". */
export function readStoredSnoozedUntilMs(storage: ReminderStorage | null = defaultStorage()): number {
  try {
    const raw = storage?.getItem(BACKUP_REMINDER_SNOOZE_STORAGE_KEY);
    return raw ? Number(raw) || 0 : 0;
  } catch {
    // Absence is the answer: unreadable timestamp defaults to 0.
    return 0;
  }
}

export function writeStoredSnoozedUntilMs(
  untilMs: number,
  storage: ReminderStorage | null = defaultStorage()
): void {
  try {
    storage?.setItem(BACKUP_REMINDER_SNOOZE_STORAGE_KEY, String(untilMs));
  } catch {
    // Ignore private browsing / restricted iframe storage errors
  }
}

export function clearStoredSnoozedUntilMs(storage: ReminderStorage | null = defaultStorage()): void {
  try {
    storage?.removeItem(BACKUP_REMINDER_SNOOZE_STORAGE_KEY);
  } catch {
    // Ignore storage errors
  }
}

export function readStoredLastBackupMeta(
  storage: ReminderStorage | null = defaultStorage()
): LastBackupMeta | null {
  try {
    const raw = storage?.getItem(LAST_BACKUP_META_STORAGE_KEY);
    return raw ? (JSON.parse(raw) as LastBackupMeta) : null;
  } catch {
    // Absence is the answer: unreadable or corrupt backup meta returns null.
    return null;
  }
}

export function writeStoredLastBackupMeta(
  meta: LastBackupMeta,
  storage: ReminderStorage | null = defaultStorage()
): void {
  try {
    storage?.setItem(LAST_BACKUP_META_STORAGE_KEY, JSON.stringify(meta));
  } catch {
    // Ignore private browsing storage quota warnings
  }
}

/** Clears both keys at once, as the reset path expects. */
export function clearStoredBackupReminderState(
  storage: ReminderStorage | null = defaultStorage()
): void {
  try {
    storage?.removeItem(LAST_BACKUP_META_STORAGE_KEY);
    storage?.removeItem(BACKUP_REMINDER_SNOOZE_STORAGE_KEY);
  } catch {
    // Ignore private browsing or restricted iframe storage errors
  }
}

/**
 * Snapshot settings win over the local mirror, including a stored `0` (an explicit "not snoozed"),
 * which is why this uses `??` and not a truthiness check.
 */
export function resolveEffectiveSnoozedUntilMs(
  snapshotSnoozedUntilMs: number | null | undefined,
  localSnoozedUntilMs: number | null | undefined
): number {
  return snapshotSnoozedUntilMs ?? localSnoozedUntilMs ?? 0;
}

/** Snooze deadlines are computed from the skew-adjusted clock the rest of the store uses. */
export function computeSnoozedUntilMs(nowMs: number, hours: number): number {
  return nowMs + hours * 60 * 60 * 1000;
}
