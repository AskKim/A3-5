/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Remembers, in one small localStorage mark, that a save, import or ZIP backup
 * started. If the tab closes before it finishes, the next app open reads the mark, compares the
 * workspace with the state before the action, and shows one plain line when the old state is back.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Pending keeper action mark for HALF-WRITE-NOTICE-1 (shape 30 actions only: animal save, platform
 * import review/merge, Complete Backup (.ZIP)). Every storage access is wrapped so blocked or
 * quota-full storage can never break a save, import, backup or boot.
 */
import type { LastBackupMeta } from '../../domain/backupStatus';
import {
  INTERRUPTED_ACTION_NOTICES,
  type InterruptedActionKind,
} from '../../domain/interruptedActionNotice';
import type { WorkspaceSnapshot } from '../../domain/models';
import { getSafeLocalStorage } from '../../storage/storageProbes';
import { scopeStorageKey } from '../../storage/storageNamespace';
import {
  backupContentFingerprint,
  readStoredLastBackupMeta,
} from './backupReminder';

export const PENDING_KEEPER_ACTION_STORAGE_KEY = scopeStorageKey(
  'pedigree.pendingKeeperAction.v1'
);

type PendingSaveImportMark = {
  v: 1;
  action: 'save' | 'import';
  startedAtIso: string;
  beforeFingerprint: string;
};

type PendingBackupMark = {
  v: 1;
  action: 'backup';
  startedAtIso: string;
  beforeBackupSignature: string;
};

type PendingKeeperActionMark = PendingSaveImportMark | PendingBackupMark;

function safeStorage(): Storage | null {
  try {
    return getSafeLocalStorage();
  } catch {
    // Blocked storage: the mark is a no-op.
    return null;
  }
}

/** The stored last-backup signature: exported instant plus file name. */
export function backupSignature(meta: LastBackupMeta | null): string {
  return `${meta?.exportedAtIso ?? ''}|${meta?.fileName ?? ''}`;
}

/** Writes the mark for the action that is about to start. Synchronous and safe when storage fails. */
export function beginPendingKeeperAction(
  action: InterruptedActionKind,
  snapshot: WorkspaceSnapshot | null
): void {
  const storage = safeStorage();
  if (!storage) return;
  try {
    const startedAtIso = new Date().toISOString();
    if (action === 'backup') {
      const mark: PendingBackupMark = {
        v: 1,
        action,
        startedAtIso,
        beforeBackupSignature: backupSignature(readStoredLastBackupMeta()),
      };
      storage.setItem(PENDING_KEEPER_ACTION_STORAGE_KEY, JSON.stringify(mark));
      return;
    }
    if (!snapshot) return;
    const mark: PendingSaveImportMark = {
      v: 1,
      action,
      startedAtIso,
      beforeFingerprint: backupContentFingerprint(snapshot),
    };
    storage.setItem(PENDING_KEEPER_ACTION_STORAGE_KEY, JSON.stringify(mark));
  } catch {
    // Blocked or quota-full storage: the action must still run.
  }
}

/** Removes the mark. Safe when storage is unavailable. */
export function clearPendingKeeperAction(): void {
  const storage = safeStorage();
  if (!storage) return;
  try {
    storage.removeItem(PENDING_KEEPER_ACTION_STORAGE_KEY);
  } catch {
    // Blocked storage: nothing to clear.
  }
}

function parseMark(raw: string): PendingKeeperActionMark | null {
  let parsed: unknown;
  try {
    parsed = JSON.parse(raw);
  } catch {
    // Malformed JSON: the mark is unreadable, so it is removed and shows nothing.
    return null;
  }
  if (!parsed || typeof parsed !== 'object') return null;
  const record = parsed as Record<string, unknown>;
  if (record.v !== 1) return null;
  if (typeof record.startedAtIso !== 'string') return null;
  if (record.action === 'save' || record.action === 'import') {
    if (typeof record.beforeFingerprint !== 'string') return null;
    return {
      v: 1,
      action: record.action,
      startedAtIso: record.startedAtIso,
      beforeFingerprint: record.beforeFingerprint,
    };
  }
  if (record.action === 'backup') {
    if (typeof record.beforeBackupSignature !== 'string') return null;
    return {
      v: 1,
      action: 'backup',
      startedAtIso: record.startedAtIso,
      beforeBackupSignature: record.beforeBackupSignature,
    };
  }
  return null;
}

/**
 * Reads the mark once. Returns the notice when the old state is still present; returns null when the
 * new state landed or the mark is unreadable. A readable mark is always removed before returning.
 */
export function readInterruptedActionNotice(snapshot: WorkspaceSnapshot): string | null {
  const storage = safeStorage();
  if (!storage) return null;
  let raw: string | null = null;
  try {
    raw = storage.getItem(PENDING_KEEPER_ACTION_STORAGE_KEY);
  } catch {
    // Blocked storage: no mark can be read, so boot stays quiet.
    return null;
  }
  if (!raw) return null;
  let notice: string | null = null;
  try {
    const mark = parseMark(raw);
    if (mark) {
      if (mark.action === 'backup') {
        const current = backupSignature(readStoredLastBackupMeta());
        if (current === mark.beforeBackupSignature) {
          notice = INTERRUPTED_ACTION_NOTICES.backup;
        }
      } else if (backupContentFingerprint(snapshot) === mark.beforeFingerprint) {
        notice = INTERRUPTED_ACTION_NOTICES[mark.action];
      }
    }
  } catch {
    // Unreadable mark or fingerprint failure: show nothing rather than a wrong line.
    notice = null;
  } finally {
    try {
      storage.removeItem(PENDING_KEEPER_ACTION_STORAGE_KEY);
    } catch {
      // Blocked storage: nothing to remove.
    }
  }
  return notice;
}

/** Short aliases for the boot-side dynamic-import facade; one lazy chunk carries the names. */
export const b = beginPendingKeeperAction;
export const c = clearPendingKeeperAction;
export const r = readInterruptedActionNotice;
