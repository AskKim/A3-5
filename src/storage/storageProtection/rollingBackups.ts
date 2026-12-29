/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Keeps up to three recent local backup copies inside the browser, lists them, loads one, and deletes one.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Rolling local backup snapshots in IndexedDB: size estimate, save with retention pruning, list,
 * load and delete. Split unchanged out of `storageProtection.ts`, which re-exports every public
 * symbol.
 */

import { hasWorkspaceDataToProtect } from '../../domain/backupStatus';
import { getTierStoragePolicy } from '../../domain/deviceCapability';
import { WorkspaceSnapshot } from '../../domain/models';
import { isQuotaExceededError } from '@engine/storage/browserProbes';
import { runTrackedTx } from '@engine/storage/trackedTransaction';
import { logDiagnosticEvent } from '../crashLogger';
import { detectCurrentDeviceCapability } from '../deviceCapabilityDetector';
import { stripPhotoDataUrlsFromSnapshot } from '../photoHydration';
import {
  getSafeIndexedDb,
  isVersionError,
  trackActiveIdbConnection,
  triggerIndexedDbOpfsDump,
} from '../storageProbes';
import { scopeStorageKey } from '../storageNamespace';
import { getAdjustedNowMs } from './connectivity';
import { reportStorageWriteFailure } from './fullState';

const ROLLING_IDB_NAME = scopeStorageKey('pedigree_rolling_backups');
const ROLLING_STORE_NAME = 'snapshots';
const MAX_ROLLING_BACKUPS = 3;
const ROLLING_IDB_TIMEOUT_MS = 7000;

function estimateSnapshotByteSize(snapshot: WorkspaceSnapshot): number {
  let bytes = 512;
  bytes += (snapshot.speciesProfiles?.length || 0) * 480;
  bytes += (snapshot.animals?.length || 0) * 650;
  bytes += (snapshot.cages?.length || 0) * 200;
  bytes += (snapshot.breedings?.length || 0) * 350;
  bytes += (snapshot.tasks?.length || 0) * 240;
  bytes += (snapshot.careLogs?.length || 0) * 300;
  bytes += (snapshot.shows?.length || 0) * 280;
  bytes += (snapshot.feedAllocations?.length || 0) * 220;
  for (const fb of snapshot.feedBatches ?? []) {
    bytes += 360 + (fb.tagPhotoDataUrl?.length || 0) + (fb.tagPhotoThumbnailDataUrl?.length || 0);
  }
  for (const le of snapshot.ledgerEntries ?? []) {
    bytes +=
      320 +
      (le.receiptPhotoDataUrl?.length || 0) +
      (le.receiptPhotoThumbnailDataUrl?.length || 0);
  }
  bytes += (snapshot.processingLogs?.length || 0) * 320;
  for (const yp of snapshot.youthProjectBooks ?? []) {
    bytes += 540 + (yp.feedLogs?.length || 0) * 140;
  }
  for (const photo of snapshot.animalPhotos ?? []) {
    const estimatedDataUrlBytes =
      photo.dataUrl?.length || (photo.storedBytes ? Math.ceil(photo.storedBytes * 1.37) : 0);
    bytes += 220 + estimatedDataUrlBytes + (photo.thumbnailDataUrl?.length || 0);
  }
  return bytes;
}

/** Metadata for one rolling IndexedDB snapshot. */
export interface RollingBackupMeta {
  key: string;
  savedAtIso: string;
  animalCount: number;
  photoCount: number;
  speciesCount: number;
  byteSize: number;
}

interface StoredRollingBackup extends RollingBackupMeta {
  snapshot: WorkspaceSnapshot;
}

function openRollingIdb(options?: { createIfMissing?: boolean }): Promise<IDBDatabase> {
  return openRollingIdbNamed(ROLLING_IDB_NAME, options);
}

function openRollingIdbNamed(
  dbName: string,
  options: { createIfMissing?: boolean } = {}
): Promise<IDBDatabase> {
  const createIfMissing = options.createIfMissing !== false;
  return new Promise((resolve, reject) => {
    const idb = getSafeIndexedDb();
    if (!idb) {
      reject(new Error('Rolling backup IndexedDB is unavailable in this browser context.'));
      return;
    }
    let settled = false;
    const timer = setTimeout(() => {
      if (settled) return;
      settled = true;
      logDiagnosticEvent({
        level: 'warn',
        category: 'storage',
        message: `Rolling backup open timed out (${ROLLING_IDB_TIMEOUT_MS}ms)`,
      });
      reject(new Error('Rolling backup open timeout'));
    }, ROLLING_IDB_TIMEOUT_MS);

    const rejectRollingBackupDb = (err: unknown) => {
      if (settled) return;
      settled = true;
      clearTimeout(timer);
      reject(err instanceof Error ? err : new Error(String(err ?? 'Rolling IndexedDB error')));
    };

    try {
      const req = idb.open(dbName, 1);
      req.onupgradeneeded = () => {
        if (!createIfMissing) {
          // Read-only callers never create the rolling store just to find it empty.
          try {
            req.transaction?.abort();
          } catch {
            // The rejection below is the answer; a failed abort changes nothing.
          }
          rejectRollingBackupDb(new Error('Rolling backup store is absent.'));
          return;
        }
        try {
          const db = req.result;
          if (!db.objectStoreNames.contains(ROLLING_STORE_NAME)) {
            db.createObjectStore(ROLLING_STORE_NAME, { keyPath: 'key' });
          }
        } catch (upgradeErr) {
          // Recorded via triggerIndexedDbOpfsDump and finishReject.
          triggerIndexedDbOpfsDump(
            dbName,
            'Rolling backup schema upgrade failed'
          );
          rejectRollingBackupDb(upgradeErr);
        }
      };
      req.onblocked = () => {
        logDiagnosticEvent({
          level: 'warn',
          category: 'storage',
          message: 'Rolling backup upgrade blocked by another tab',
        });
      };
      req.onsuccess = () => {
        if (settled) {
          try {
            req.result.close();
          } catch {
            // Ignore close failure
          }
          return;
        }
        settled = true;
        clearTimeout(timer);
        resolve(req.result);
      };
      req.onerror = () => {
        const err = req.error;
        if (isVersionError(err)) {
          triggerIndexedDbOpfsDump(
            ROLLING_IDB_NAME,
            'Rolling backup IndexedDB VersionError'
          );
        }
        rejectRollingBackupDb(err);
      };
    } catch (err) {
      // Propagates IDB open failure via finishReject.
      rejectRollingBackupDb(err);
    }
  });
}

/**
 * Writes a rolling backup, optionally dehydrating photos, and prunes old ones. Resolves `true`
 * only when the copy actually landed; `false` when there was nothing to protect, no IndexedDB,
 * or the write failed (logged, never thrown — the primary save must survive a backup failure,
 * but a caller gating a destructive action on this copy must read the answer).
 */
export async function saveRollingSnapshotBackup(
  snapshot: WorkspaceSnapshot,
  options?: {
    maxRollingBackups?: number;
    dehydratePhotos?: boolean;
    allowEmpty?: boolean;
  }
): Promise<boolean> {
  if (!getSafeIndexedDb()) return false;
  if (!hasWorkspaceDataToProtect(snapshot) && !options?.allowEmpty) {
    return false;
  }
  try {
    const policy = getTierStoragePolicy(detectCurrentDeviceCapability().tier);
    const maxRollingCap = Math.max(
      1,
      options?.maxRollingBackups ?? policy.rollingIdbCap ?? MAX_ROLLING_BACKUPS
    );
    const shouldDehydrate = options?.dehydratePhotos ?? policy.dehydrateMirrorPhotos;
    const targetSnapshot = shouldDehydrate
      ? stripPhotoDataUrlsFromSnapshot(snapshot, policy.snapshotThumbnailBudgetChars)
      : snapshot;

    if (!hasWorkspaceDataToProtect(targetSnapshot) && !options?.allowEmpty) {
      return false;
    }

    const recent = await listRollingSnapshotBackups();
    const lastSavedMs = Date.parse(recent[0]?.savedAtIso ?? '');
    const nowMs = Math.max(getAdjustedNowMs(), lastSavedMs + 1 || 0);
    const entry: StoredRollingBackup = {
      key: `rolling-${nowMs}`,
      savedAtIso: new Date(nowMs).toISOString(),
      animalCount: targetSnapshot.animals.length,
      photoCount: (targetSnapshot.animalPhotos ?? []).length,
      speciesCount: targetSnapshot.speciesProfiles.length,
      byteSize: estimateSnapshotByteSize(targetSnapshot),
      snapshot: targetSnapshot,
    };
    const db = await openRollingIdb();
    const untrackDb = trackActiveIdbConnection(db);
    const closeDb = () => {
      untrackDb();
      try {
        db.close();
      } catch {
        // Ignore close failure
      }
    };
    try {
      await runTrackedTx<void>(
        db,
        ROLLING_STORE_NAME,
        'readwrite',
        (tx) => {
          const store = tx.objectStore(ROLLING_STORE_NAME);
          store.put(entry);

          const metas: Array<{ key: string; savedAtIso: string }> = [];
          const cursorReq = store.openCursor();
          cursorReq.onsuccess = () => {
            const cursor = cursorReq.result;
            if (cursor) {
              const val = cursor.value as Partial<StoredRollingBackup> | undefined;
              if (val?.key) {
                metas.push({
                  key: val.key,
                  savedAtIso: typeof val.savedAtIso === 'string' ? val.savedAtIso : '',
                });
              }
              cursor.continue();
            } else {
              metas.sort((a, b) => b.savedAtIso.localeCompare(a.savedAtIso));
              for (let i = maxRollingCap; i < metas.length; i++) {
                store.delete(metas[i].key);
              }
            }
          };
        },
        'Rolling backup write aborted'
      );
    } finally {
      closeDb();
    }
    return true;
  } catch (err) {
    if (isQuotaExceededError(err)) reportStorageWriteFailure('save backup', err);
    logDiagnosticEvent({
      level: 'warn',
      category: isQuotaExceededError(err) ? 'memory' : 'storage',
      message: 'Skipped rolling snapshot backup write',
      error: err,
    });
    return false;
  }
}

/** Lists rolling backups, newest first. */
export async function listRollingSnapshotBackups(
  options: { createIfMissing?: boolean } = {}
): Promise<RollingBackupMeta[]> {
  if (!getSafeIndexedDb()) return [];
  try {
    const db = await openRollingIdb(options);
    const untrackDb = trackActiveIdbConnection(db);
    try {
      return await runTrackedTx<RollingBackupMeta[]>(
        db,
        ROLLING_STORE_NAME,
        'readonly',
        (tx, resolve, reject) => {
        const store = tx.objectStore(ROLLING_STORE_NAME);
        const items: RollingBackupMeta[] = [];
        const req = store.openCursor();
        req.onsuccess = () => {
          const cursor = req.result;
          if (cursor) {
            const rec = cursor.value as Partial<StoredRollingBackup> | undefined;
            if (rec && typeof rec.key === 'string') {
              items.push({
                key: rec.key,
                savedAtIso: typeof rec.savedAtIso === 'string' ? rec.savedAtIso : '',
                animalCount: Number(rec.animalCount) || 0,
                photoCount:
                  typeof rec.photoCount === 'number'
                    ? rec.photoCount
                    : Array.isArray(rec.snapshot?.animalPhotos)
                    ? rec.snapshot.animalPhotos.length
                    : 0,
                speciesCount: Number(rec.speciesCount) || 0,
                byteSize: Number(rec.byteSize) || 0,
              });
            }
            cursor.continue();
          } else {
            items.sort((a, b) => b.savedAtIso.localeCompare(a.savedAtIso));
            resolve(items);
          }
        };
        req.onerror = () => {
          reject(req.error);
        };
        },
        'Rolling backup list aborted'
      );
    } finally {
      untrackDb();
      try {
        db.close();
      } catch {
        // Ignore close failure
      }
    }
  } catch {
    // Absence is the answer: unreadable backup history returns empty list.
    return [];
  }
}

/** Loads one rolling backup by key, or `null` when it is gone. */
export async function loadRollingSnapshotBackup(
  key: string,
  options: { createIfMissing?: boolean } = {}
): Promise<WorkspaceSnapshot | null> {
  if (!getSafeIndexedDb()) return null;
  try {
    const db = await openRollingIdb(options);
    const untrackDb = trackActiveIdbConnection(db);
    try {
      return await runTrackedTx<WorkspaceSnapshot | null>(
        db,
        ROLLING_STORE_NAME,
        'readonly',
        (tx, resolve, reject) => {
        const req = tx.objectStore(ROLLING_STORE_NAME).get(key);
        req.onsuccess = () => {
          const rec = req.result as StoredRollingBackup | undefined;
          const snap = rec?.snapshot;
          if (
            !snap ||
            typeof snap !== 'object' ||
            !snap.settings ||
            !Array.isArray(snap.animals) ||
            !Array.isArray(snap.speciesProfiles)
          ) {
            resolve(null);
            return;
          }
          resolve(snap);
        };
        req.onerror = () => {
          reject(req.error);
        };
        },
        'Rolling backup load aborted'
      );
    } finally {
      untrackDb();
      try {
        db.close();
      } catch {
        // Ignore close failure
      }
    }
  } catch (err) {
    // A failed read is not an absent backup: say so, so the caller can tell the two apart.
    logDiagnosticEvent({
      level: 'error',
      category: 'storage',
      message: 'Rolling snapshot backup could not be read',
      error: err,
    });
    return null;
  }
}

/** Deletes one rolling backup; resolves false when absent. */
export async function deleteRollingSnapshotBackup(key: string): Promise<boolean> {
  if (!getSafeIndexedDb()) return false;
  try {
    const db = await openRollingIdb();
    const untrackDb = trackActiveIdbConnection(db);
    try {
      return await runTrackedTx<boolean>(
        db,
        ROLLING_STORE_NAME,
        'readwrite',
        (tx) => {
          tx.objectStore(ROLLING_STORE_NAME).delete(key);
        },
        'Rolling backup delete aborted',
        { valueAtComplete: () => true }
      );
    } finally {
      untrackDb();
      try {
        db.close();
      } catch {
        // Ignore close failure
      }
    }
  } catch (err) {
    // Not data loss (the backup still exists), but the retention pass silently kept a file it meant
    // to drop — one line here is what lets a support bundle explain a full device.
    logDiagnosticEvent({
      level: 'warn',
      category: 'storage',
      message: 'Rolling snapshot backup could not be deleted',
      error: err,
    });
    return false;
  }
}
