/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Picks, saves, loads and checks the remembered local sync folder handle.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Folder-handle pick/persist/read functions moved verbatim out of
 * `src/storage/localSyncFolderHandles.ts` (R10(a)); the barrel re-exports them at the same path.
 */

import { getSafeIndexedDb, getSafeLocalStorage } from '../storageProbes';
import { getAdjustedNowIsoUtc } from '../storageProtection';
import { runTrackedTx } from '@engine/storage/trackedTransaction';
import {
  BACKUP_SYNC_HANDLE_KEY,
  BACKUP_SYNC_META_LS_KEY,
  BACKUP_SYNC_FOLDER_NAME,
  STORE_HANDLES,
  SYNC_TX_ABORTED,
  reportSyncWriteFailure,
  createReadFailureReporter,
} from './shared';
import {
  BackupSyncStatus,
  StoredHandleRecord,
  StoredSyncMeta,
  SyncDirectoryHandleLike,
  testSyncHandleOverride,
} from './types';
import { withSyncIdb } from './indexedDb';

export function supportsDirectoryPicker(): boolean {
  return (
    typeof window !== 'undefined' &&
    'showDirectoryPicker' in window &&
    typeof (window as unknown as { showDirectoryPicker?: unknown }).showDirectoryPicker ===
      'function'
  );
}

export function readLocalSyncMeta(): StoredSyncMeta | null {
  try {
    const ls = getSafeLocalStorage();
    if (!ls) return null;
    const raw = ls.getItem(BACKUP_SYNC_META_LS_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<StoredSyncMeta>;
    if (!parsed || typeof parsed.folderName !== 'string') return null;
    return {
      folderName: parsed.folderName,
      configuredAtIso: String(parsed.configuredAtIso || getAdjustedNowIsoUtc()),
      lastPushAtIso: typeof parsed.lastPushAtIso === 'string' ? parsed.lastPushAtIso : null,
      lastPushFileName: typeof parsed.lastPushFileName === 'string' ? parsed.lastPushFileName : null,
      lastPushError: typeof parsed.lastPushError === 'string' ? parsed.lastPushError : null,
    };
  } catch {
    // Absence is the answer: missing or unreadable sync meta returns null.
    return null;
  }
}

export function writeLocalSyncMeta(meta: StoredSyncMeta | null): void {
  try {
    const ls = getSafeLocalStorage();
    if (!ls) return;
    if (!meta) {
      ls.removeItem(BACKUP_SYNC_META_LS_KEY);
    } else {
      ls.setItem(BACKUP_SYNC_META_LS_KEY, JSON.stringify(meta));
    }
  } catch (err) {
    reportSyncWriteFailure(err);
    // Non-fatal
  }
}

export async function saveBackupSyncHandleToIdb(
  handle: SyncDirectoryHandleLike,
  folderName: string
): Promise<void> {
  const configuredAtIso = getAdjustedNowIsoUtc();
  writeLocalSyncMeta({
    ...(readLocalSyncMeta() || {}),
    folderName,
    configuredAtIso,
    lastPushError: null,
  });
  if (!getSafeIndexedDb()) return;
  try {
    await withSyncIdb(
      (db) =>
        runTrackedTx<void>(db, STORE_HANDLES, 'readwrite', (tx) => {
            const store = tx.objectStore(STORE_HANDLES);
            const rec: StoredHandleRecord = {
              key: BACKUP_SYNC_HANDLE_KEY,
              handle,
              folderName,
              configuredAtIso,
            };
            store.put(rec);
        }, 'Sync handle write aborted')
    );
  } catch (err) {
    reportSyncWriteFailure(err);
    // Non-fatal
  }
}

export async function loadBackupSyncHandleRecord(): Promise<StoredHandleRecord | null> {
  if (testSyncHandleOverride) {
    return {
      key: BACKUP_SYNC_HANDLE_KEY,
      handle: testSyncHandleOverride,
      folderName: String(testSyncHandleOverride.name || 'Test Sync Folder'),
      configuredAtIso: getAdjustedNowIsoUtc(),
    };
  }
  if (!getSafeIndexedDb()) return null;
  try {
    return await withSyncIdb(
      (db) =>
        runTrackedTx<StoredHandleRecord | null>(db, STORE_HANDLES, 'readonly', (tx, resolve) => {
            const store = tx.objectStore(STORE_HANDLES);
            const req = store.get(BACKUP_SYNC_HANDLE_KEY);
            req.onsuccess = () => {
              const res = req.result as StoredHandleRecord | undefined;
              resolve(res?.handle ? res : null);
            };
            req.onerror = () => {
              resolve(null);
            };
        }, SYNC_TX_ABORTED, { settleOnFailure: () => null })
    );
  } catch {
    // Absence is the answer: missing sync folder handle returns null.
    return null;
  }
}

async function queryHandlePermission(
  handle: SyncDirectoryHandleLike | null | undefined,
  mode: 'read' | 'readwrite'
): Promise<'granted' | 'prompt' | 'denied'> {
  if (!handle) return 'denied';
  if (typeof handle.queryPermission === 'function') {
    try {
      const res = await handle.queryPermission({ mode });
      if (res === 'granted' || res === 'prompt' || res === 'denied') return res;
    } catch {
      // Capability probe: queryPermission failure defaults to 'prompt'.
      return 'prompt';
    }
  }
  return 'granted';
}

export async function queryHandleReadWritePermission(
  handle: SyncDirectoryHandleLike | null | undefined
): Promise<'granted' | 'prompt' | 'denied'> {
  return queryHandlePermission(handle, 'readwrite');
}

export async function queryDirectoryHandleReadPermission(
  handle: SyncDirectoryHandleLike | null | undefined
): Promise<'granted' | 'prompt' | 'denied'> {
  return queryHandlePermission(handle, 'read');
}

export async function saveNamedDirectoryHandleToIdb(
  key: string,
  handle: SyncDirectoryHandleLike,
  folderName: string
): Promise<void> {
  if (!getSafeIndexedDb()) return;
  const configuredAtIso = getAdjustedNowIsoUtc();
  await withSyncIdb(
    (db) =>
      runTrackedTx<void>(db, STORE_HANDLES, 'readwrite', (tx) => {
          const rec: StoredHandleRecord = {
            key,
            handle,
            folderName,
            configuredAtIso,
          };
          tx.objectStore(STORE_HANDLES).put(rec);
      }, 'Directory handle write aborted')
  );
}

export async function loadNamedDirectoryHandleFromIdb(
  key: string
): Promise<StoredHandleRecord | null> {
  if (!getSafeIndexedDb()) return null;
  // A stored handle that cannot be read is not the same as one that was never saved: the user must
  // reconnect the sync folder, and this line is the only record that it happened.
  const reportReadFailure = createReadFailureReporter();
  try {
    return await withSyncIdb(
      (db) =>
        runTrackedTx<StoredHandleRecord | null>(db, STORE_HANDLES, 'readonly', (tx, resolve) => {
          const req = tx.objectStore(STORE_HANDLES).get(key);
          req.onsuccess = () => {
            const res = req.result as StoredHandleRecord | undefined;
            resolve(res?.handle ? res : null);
          };
          req.onerror = () => {
            reportReadFailure('Saved sync folder handle could not be read; reconnect the folder to resume automatic sync', req.error);
            resolve(null);
          };
        }, SYNC_TX_ABORTED, {
          settleOnFailure: (error, phase) => {
            reportReadFailure(
              phase === 'abort'
                ? 'Saved sync folder handle read aborted; reconnect the folder to resume automatic sync'
                : 'Saved sync folder handle could not be read; reconnect the folder to resume automatic sync',
              error
            );
            return null;
          },
        })
    );
  } catch (error) {
    reportReadFailure('Saved sync folder handle store could not be opened', error);
    return null;
  }
}

export async function deleteNamedDirectoryHandleFromIdb(key: string): Promise<void> {
  if (!getSafeIndexedDb()) return;
  try {
    await withSyncIdb(
      (db) =>
        runTrackedTx<void>(db, STORE_HANDLES, 'readwrite', (tx) => {
            tx.objectStore(STORE_HANDLES).delete(key);
        }, SYNC_TX_ABORTED, { settleOnFailure: () => undefined })
    );
  } catch {
    // Ignore
  }
}

export async function getPersistedBackupSyncStatus(): Promise<BackupSyncStatus> {
  const meta = readLocalSyncMeta();
  const supported = supportsDirectoryPicker() || Boolean(testSyncHandleOverride);
  if (!supported) {
    return {
      supported: false,
      configured: Boolean(meta),
      folderName: meta?.folderName ?? null,
      configuredAtIso: meta?.configuredAtIso ?? null,
      permissionState: 'unsupported',
      lastPushAtIso: meta?.lastPushAtIso ?? null,
      lastPushFileName: meta?.lastPushFileName ?? null,
      lastPushError: meta?.lastPushError ?? null,
    };
  }

  const record = await loadBackupSyncHandleRecord();
  if (!record?.handle) {
    return {
      supported: true,
      configured: false,
      folderName: null,
      configuredAtIso: null,
      permissionState: 'prompt',
      lastPushAtIso: meta?.lastPushAtIso ?? null,
      lastPushFileName: meta?.lastPushFileName ?? null,
      lastPushError: meta?.lastPushError ?? null,
    };
  }

  const permissionState = await queryHandleReadWritePermission(record.handle);
  return {
    supported: true,
    configured: true,
    folderName: meta?.folderName || record.folderName || String(record.handle.name || 'Sync Folder'),
    configuredAtIso: meta?.configuredAtIso || record.configuredAtIso,
    permissionState,
    lastPushAtIso: meta?.lastPushAtIso ?? null,
    lastPushFileName: meta?.lastPushFileName ?? null,
    lastPushError: meta?.lastPushError ?? null,
  };
}

export async function configureBackupSyncFolder(): Promise<BackupSyncStatus> {
  const picker = (
    window as unknown as {
      showDirectoryPicker?: (opts?: {
        id?: string;
        mode?: 'read' | 'readwrite';
      }) => Promise<SyncDirectoryHandleLike>;
    }
  ).showDirectoryPicker;
  if (!picker) {
    throw new Error(
      'Persisted folder sync is not supported in this browser. Use Chrome/Edge/Android Chromium or export manual backups regularly.'
    );
  }
  const handle = await picker({ id: 'pedigree-backup-sync', mode: 'readwrite' });
  if (typeof handle.requestPermission === 'function') {
    const state = await handle.requestPermission({ mode: 'readwrite' });
    if (state !== 'granted') {
      throw new Error('Read/write folder permission was not granted.');
    }
  }
  await saveBackupSyncHandleToIdb(handle, String(handle.name || BACKUP_SYNC_FOLDER_NAME));
  return getPersistedBackupSyncStatus();
}

export async function reauthorizeBackupSyncFolder(): Promise<BackupSyncStatus> {
  const record = await loadBackupSyncHandleRecord();
  if (!record?.handle) {
    return configureBackupSyncFolder();
  }
  if (typeof record.handle.requestPermission === 'function') {
    await record.handle.requestPermission({ mode: 'readwrite' });
  }
  return getPersistedBackupSyncStatus();
}

export async function disconnectBackupSyncFolder(): Promise<BackupSyncStatus> {
  writeLocalSyncMeta(null);
  if (getSafeIndexedDb()) {
    try {
      await withSyncIdb(
        (db) =>
          runTrackedTx<void>(db, STORE_HANDLES, 'readwrite', (tx) => {
              const store = tx.objectStore(STORE_HANDLES);
              store.delete(BACKUP_SYNC_HANDLE_KEY);
          }, SYNC_TX_ABORTED, { settleOnFailure: () => undefined })
      );
    } catch {
      // Ignore
    }
  }
  return getPersistedBackupSyncStatus();
}
