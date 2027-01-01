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
import { INTERRUPTED_ACTION_NOTICES } from '../../domain/interruptedActionNotice';
import type { WorkspaceSnapshot } from '../../domain/models';
import {
  getSafeLocalStorage,
  getSafeSessionStorage,
  getSafeWebLocks,
} from '../../storage/storageProbes';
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
  action: 'save' | 'import' | 'restore' | 'wipe';
  startedAtIso: string;
  beforeFingerprint: string;
  tabId?: string;
  photoAnimalId?: string;
  expectedPhotos?: number;
};

type PendingBackupMark = {
  v: 1;
  action: 'backup';
  startedAtIso: string;
  beforeBackupSignature: string;
  tabId?: string;
};


/**
 * A fresh mark from another tab is that tab's in-flight action, not an interrupted one:
 * booting or finishing here must neither consume nor clear it. Only this tab's mark (or a
 * legacy mark with no tab, or one stale enough that its tab is surely gone) is read/cleared.
 * When Web Locks is available, a mark whose writer tab no longer holds its tab lock is treated
 * as interrupted at once, because a closed tab's locked session also lost its tab id.
 */
const STALE_OTHER_TAB_MARK_MS = 15 * 60_000;
const TAB_ID_STORAGE_KEY = scopeStorageKey('pedigree.pendingKeeperAction.tab.v1');
let cachedTabId: string | null = null;
let livenessClaimedTabId: string | null = null;

function tabAliveLockName(tabId: string): string {
  return scopeStorageKey(`pedigree.pendingKeeperAction.tabAlive.v1.${tabId}`);
}

/** Holds an exclusive lock for this tab's lifetime; the browser releases it when the tab closes. */
function claimTabLiveness(tabId: string): void {
  if (livenessClaimedTabId === tabId) return;
  livenessClaimedTabId = tabId;
  const locks = getSafeWebLocks();
  if (!locks) return;
  try {
    void locks
      .request(tabAliveLockName(tabId), { mode: 'exclusive' }, () => new Promise<void>(() => {}))
      .catch(() => {
        // Refused lock request: treat the claim as not made so a later mark can try again.
        if (livenessClaimedTabId === tabId) livenessClaimedTabId = null;
      });
  } catch {
    // Restricted Web Locks: liveness cannot be claimed, so allow a retry on the next mark.
    livenessClaimedTabId = null;
  }
}

/**
 * True when the mark's writer tab still holds its lock, false when the lock is free (the tab is
 * gone), and null when Web Locks is unavailable so the caller keeps the old fresh-tab rule.
 */
async function writerTabIsAlive(tabId: string): Promise<boolean | null> {
  const locks = getSafeWebLocks();
  if (!locks) return null;
  try {
    let free = false;
    await locks.request(
      tabAliveLockName(tabId),
      { mode: 'exclusive', ifAvailable: true },
      async (lock) => {
        free = Boolean(lock);
      }
    );
    return !free;
  } catch {
    // Restricted or refused lock probe: unknown liveness, so keep the old fresh-tab quiet rule.
    return null;
  }
}

function currentTabId(): string {
  try {
    const session = getSafeSessionStorage();
    if (session) {
      const existing = session.getItem(TAB_ID_STORAGE_KEY);
      if (existing) {
        cachedTabId = existing;
        claimTabLiveness(existing);
        return existing;
      }
      const fresh =
        typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
          ? crypto.randomUUID()
          : `tab-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;
      session.setItem(TAB_ID_STORAGE_KEY, fresh);
      cachedTabId = fresh;
      claimTabLiveness(fresh);
      return fresh;
    }
  } catch {
    // Blocked session storage: a per-load tab id still scopes this tab's mark.
  }
  if (cachedTabId) {
    claimTabLiveness(cachedTabId);
    return cachedTabId;
  }
  cachedTabId = `tab-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;
  claimTabLiveness(cachedTabId);
  return cachedTabId;
}

function isOwnOrStaleMark(mark: PendingKeeperActionMark | null): boolean {
  if (!mark || !mark.tabId) return true;
  if (mark.tabId === currentTabId()) return true;
  const startedMs = Date.parse(mark.startedAtIso);
  return !Number.isFinite(startedMs) || Date.now() - startedMs > STALE_OTHER_TAB_MARK_MS;
}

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
function pendingKeyForWrite(storage: Storage): string {
  try {
    const existingRaw = storage.getItem(PENDING_KEEPER_ACTION_STORAGE_KEY);
    if (existingRaw && !isOwnOrStaleMark(parseMark(existingRaw))) {
      return `${PENDING_KEEPER_ACTION_STORAGE_KEY}.${currentTabId()}`;
    }
  } catch {
    // Unreadable slot: fall through to the shared key.
  }
  return PENDING_KEEPER_ACTION_STORAGE_KEY;
}

export function beginPendingKeeperAction(
  action: 'save' | 'import' | 'backup' | 'restore',
  snapshot: WorkspaceSnapshot | null,
  pendingPhotoSave?: { animalId: string; count: number }
): void {
  const storage = safeStorage();
  if (!storage) return;
  try {
    const startedAtIso = new Date().toISOString();
    const key = pendingKeyForWrite(storage);
    if (action === 'backup') {
      const mark: PendingBackupMark = {
        v: 1,
        action,
        startedAtIso,
        beforeBackupSignature: backupSignature(readStoredLastBackupMeta()),
        tabId: currentTabId(),
      };
      storage.setItem(key, JSON.stringify(mark));
      return;
    }
    if (!snapshot) return;
    const photoFields =
      action === 'save' && pendingPhotoSave && pendingPhotoSave.count > 0
        ? {
            photoAnimalId: pendingPhotoSave.animalId,
            expectedPhotos:
              (snapshot.animalPhotos ?? []).filter(
                (photo) => photo.animalId === pendingPhotoSave.animalId
              ).length + pendingPhotoSave.count,
          }
        : {};
    const mark: PendingSaveImportMark = {
      v: 1,
      action,
      startedAtIso,
      beforeFingerprint: backupContentFingerprint(snapshot),
      tabId: currentTabId(),
      ...photoFields,
    };
    storage.setItem(key, JSON.stringify(mark));
  } catch {
    // Blocked or quota-full storage: the action must still run.
  }
}

/**
 * Removes the mark. Safe when storage is unavailable.
 *
 * A shared mark from a fresh other tab is kept only while that tab still holds its liveness
 * lock. The boot read treats a free lock as an interrupted action and shows its notice, so
 * dismissing that notice (or finishing a retry after it) must remove the same mark.
 */
export async function clearPendingKeeperAction(): Promise<void> {
  const storage = safeStorage();
  if (!storage) return;
  try {
    storage.removeItem(`${PENDING_KEEPER_ACTION_STORAGE_KEY}.${currentTabId()}`);
    const raw = storage.getItem(PENDING_KEEPER_ACTION_STORAGE_KEY);
    if (!raw) return;
    const mark = parseMark(raw);
    if (isOwnOrStaleMark(mark)) {
      storage.removeItem(PENDING_KEEPER_ACTION_STORAGE_KEY);
      return;
    }
    if (mark && mark.tabId && (await writerTabIsAlive(mark.tabId)) === false) {
      // Compare before removing: another tab may have replaced the mark while the lock probe ran.
      if (storage.getItem(PENDING_KEEPER_ACTION_STORAGE_KEY) === raw) {
        storage.removeItem(PENDING_KEEPER_ACTION_STORAGE_KEY);
      }
    }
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
  if (['save', 'import', 'restore', 'wipe'].includes(record.action as string)) {
    if (typeof record.beforeFingerprint !== 'string') return null;
    const action = record.action as 'save' | 'import' | 'restore' | 'wipe';
    return {
      v: 1,
      action,
      startedAtIso: record.startedAtIso,
      beforeFingerprint: record.beforeFingerprint,
      ...(typeof record.tabId === 'string' ? { tabId: record.tabId } : {}),
      ...(typeof record.photoAnimalId === 'string' && typeof record.expectedPhotos === 'number'
        ? { photoAnimalId: record.photoAnimalId, expectedPhotos: record.expectedPhotos }
        : {}),
    };
  }
  if (record.action === 'backup') {
    if (typeof record.beforeBackupSignature !== 'string') return null;
    return {
      v: 1,
      action: 'backup',
      startedAtIso: record.startedAtIso,
      beforeBackupSignature: record.beforeBackupSignature,
      ...(typeof record.tabId === 'string' ? { tabId: record.tabId } : {}),
    };
  }
  return null;
}

/**
 * Reads the mark against the current state. Returns the notice while the old state is still present
 * and keeps the mark until the user dismisses it. Returns null and removes the mark once the new
 * state landed, the mark is unreadable, or a non-wipe mark is left on a wiped-storage boot.
 */
export async function readInterruptedActionNotice(
  snapshot: WorkspaceSnapshot,
  wiped = false
): Promise<string | null> {
  const storage = safeStorage();
  if (!storage) return null;
  let raw: string | null = null;
  let rawKey = PENDING_KEEPER_ACTION_STORAGE_KEY;
  try {
    const ownKey = `${PENDING_KEEPER_ACTION_STORAGE_KEY}.${currentTabId()}`;
    raw = storage.getItem(ownKey);
    if (raw) {
      rawKey = ownKey;
    } else {
      raw = storage.getItem(PENDING_KEEPER_ACTION_STORAGE_KEY);
      const mark = parseMark(raw ?? '');
      if (mark?.tabId) {
        const alive = await writerTabIsAlive(mark.tabId);
        // A mark whose writer tab is still alive is an in-flight save, not an interrupted one:
        // nothing needs saving yet, so keep the notice hidden.
        if (alive === true) return null;
        if (!isOwnOrStaleMark(mark) && alive !== false) return null;
      }
    }
  } catch {
    // Blocked storage: no mark can be read, so boot stays quiet.
    return null;
  }
  if (!raw) return null;
  let notice: string | null = null;
  try {
    const mark = parseMark(raw);
    if (mark) {
      if (mark.action === 'wipe') {
        notice = INTERRUPTED_ACTION_NOTICES.wipe;
      } else if (!wiped) {
        if (mark.action === 'backup') {
          if (backupSignature(readStoredLastBackupMeta()) === mark.beforeBackupSignature) {
            notice = INTERRUPTED_ACTION_NOTICES.backup;
          }
        } else if (backupContentFingerprint(snapshot) === mark.beforeFingerprint) {
          notice = INTERRUPTED_ACTION_NOTICES[mark.action];
        } else if (
          mark.action === 'save' &&
          mark.photoAnimalId &&
          mark.expectedPhotos !== undefined &&
          (snapshot.animalPhotos ?? []).filter((photo) => photo.animalId === mark.photoAnimalId)
            .length < mark.expectedPhotos
        ) {
          notice = INTERRUPTED_ACTION_NOTICES.savePhotos;
        }
      }
    }
  } catch {
    // Unreadable mark or fingerprint failure: show nothing rather than a wrong line.
    notice = null;
  }
  if (notice === null) {
    try {
      storage.removeItem(rawKey);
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
