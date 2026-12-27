/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Guards against running out of storage, keeps rolling local backups, and tracks the install state.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Browser Storage Protection, Quota Guardrails, Rolling Local Backups, & PWA Install State.
 */

import { useCallback, useEffect, useState } from 'react';
import { hasWorkspaceDataToProtect } from '../domain/backupStatus';
import { setFormDraftStorageFullHandler } from '../domain/models/helpers';
import { getTierStoragePolicy } from '../domain/deviceCapability';
import {
  WorkspaceSnapshot,
  getCoreClockSkewMs,
  nowEpochMs,
  nowIsoUtc,
  setCoreClockSkewMs,
} from '../domain/models';
import type {
  DiagnosticQuotaOperationKind,
  StorageQuotaEvaluationResult,
} from '../domain/developmentGuardrails';
import type { IPlatformBridge, PlatformContainerInfo } from '@engine/bridge/index';
import type { IStorageAdapter } from '@engine/storage/storageAdapter.interface';
import { isQuotaExceededError } from '@engine/storage/browserProbes';
import { runTrackedTx } from '@engine/storage/trackedTransaction';
import { logDiagnosticEvent } from './crashLogger';
import { detectCurrentDeviceCapability } from './deviceCapabilityDetector';
import { isOpfsSupported } from '@engine/storage/opfsStream';
import { stripPhotoDataUrlsFromSnapshot } from './photoHydration';
import {
  getSafeIndexedDb,
  getSafeLocalStorage,
  getSafeStorageManager,
  trackActiveIdbConnection,
  isVersionError,
  triggerIndexedDbOpfsDump,
} from './storageProbes';
import { scopeStorageKey } from './storageNamespace';
import { STORAGE_WRITE_MESSAGE } from '../domain/freshShellReloadKeys';

export { isQuotaExceededError };

/**
 * No safety Backup Copy landed before a destructive action, so the action must stop. The message
 * is keeper copy: what happened, that nothing changed, and the two ways out.
 */
export class SafetyBackupFailedError extends Error {
  constructor() {
    super(
      'No safety copy saved; nothing changed. Free space or download a backup.'
    );
  }
}

/** The banner sentence shown when the app has seen a storage refusal and no save has succeeded since. */
export const STORAGE_FULL_BANNER_MESSAGE =
  "This app's storage in this browser is full. Free some space, or export a backup first.";
/** Scoped marker that lets the known full state survive a reload without ever throwing. */
export const STORAGE_FULL_MARKER_KEY = scopeStorageKey('sf');
const STORAGE_FULL_DISMISSED_KEY = scopeStorageKey('sf-d');

type PersistenceFailureReporter = (
  actionLabel: string,
  err: unknown,
  options?: { partial?: boolean }
) => void;

let persistenceFailureReporter: PersistenceFailureReporter | null = null;
let storageFullClearedHandler: (() => void) | null = null;

/** Registers the one store path that shows failure sentences; low-level writes route through it. */
export function setPersistenceFailureReporter(reporter: PersistenceFailureReporter | null): void {
  persistenceFailureReporter = reporter;
}

/** Lets a successful low-level write clear the live full banner. */
export function setStorageFullClearedHandler(handler: (() => void) | null): void {
  storageFullClearedHandler = handler;
}

/** Sends a storage write failure through the existing `reportPersistenceFailure` path. */
export function reportStorageWriteFailure(actionLabel: string, err: unknown): void {
  if (persistenceFailureReporter) {
    persistenceFailureReporter(actionLabel, err);
    return;
  }
  if (isQuotaExceededError(err)) writeStorageFullKnown();
}

/** Reads the persisted full-storage marker; blocked storage reads false and never throws. */
export function readStorageFullKnown(): boolean {
  return readStored(STORAGE_FULL_MARKER_KEY) === '1';
}

/** True when the keeper dismissed this full-storage event; the marker stays written. */
export function isStorageFullBannerDismissed(): boolean {
  return readStorageFullKnown() && readStored(STORAGE_FULL_DISMISSED_KEY) === '1';
}

/** Hides the full banner for the current full-store event across reloads. */
export function dismissStorageFullBanner(): void {
  if (readStorageFullKnown()) writeStored(STORAGE_FULL_DISMISSED_KEY, '1');
}

/** Persists the full-storage marker for a new full-store event; blocked writes are swallowed. */
export function writeStorageFullKnown(): void {
  writeStored(STORAGE_FULL_MARKER_KEY, '1');
  writeStored(STORAGE_FULL_DISMISSED_KEY);
}

// Form drafts live in the domain layer; register their quota and success bridges when storage loads.
setFormDraftStorageFullHandler((err) =>
  err === null ? clearStorageFullKnown() : reportStorageWriteFailure('save draft', err)
);

/** Clears the persisted full-storage marker after any successful write or commit. */
export function clearStorageFullKnown(): void {
  writeStored(STORAGE_FULL_MARKER_KEY);
  writeStored(STORAGE_FULL_DISMISSED_KEY);
  storageFullClearedHandler?.();
}

// Worker cache-write notices use the same store path on the page.
const sw = globalThis.navigator?.serviceWorker;
sw?.addEventListener?.('message', (event) => {
  const data = event.data as { type?: string; ok?: boolean; actionLabel?: string; message?: string } | null;
  if (!data || data.type !== STORAGE_WRITE_MESSAGE) return;
  if (data.ok) {
    clearStorageFullKnown();
    return;
  }
  const err = new Error(data.message);
  err.name = 'QuotaExceededError';
  reportStorageWriteFailure(data.actionLabel || '', err);
});

/** Native container metadata re-exported for callers of this module. */
export type NativeContainerInfo = PlatformContainerInfo;

let activeStorageProtectionBridge: IPlatformBridge | null = null;

/** Supplies the platform bridge used for persistent-storage and quota calls. */
export function configureStorageProtectionBridge(bridge: IPlatformBridge | null): void {
  activeStorageProtectionBridge = bridge;
}

/**
 * The adapter the captured-ideas store writes through on an Apple `WKWebView`, or `null`.
 *
 * The slot lives here, not in `capturedIdeasStore`, because the composition root is what knows the
 * platform bridge and the store is a lazy module: boot fills the slot at start-up and the store reads
 * it when the Suggestions Backlog opens, so boot no longer imports the store or its parser. This
 * module is already in the boot closure and the store already imports it, so the seam adds no chunk
 * and no second copy.
 */
let activeCapturedIdeasBackingStore: IStorageAdapter | null = null;

/**
 * Installs the optional content-agnostic backing store (such as `NativeBridgeStorageAdapter` on iOS
 * `WKWebView`) so user-authored captured ideas survive 7-day WebKit ITP eviction.
 */
export function configureCapturedIdeasBackingStore(adapter: IStorageAdapter | null): void {
  activeCapturedIdeasBackingStore = adapter;
}

/** The backing store installed for captured ideas, or `null` when the browser chain is enough. */
export function capturedIdeasBackingStore(): IStorageAdapter | null {
  return activeCapturedIdeasBackingStore;
}

function isWrappedNativeContainer(): boolean {
  return Boolean(activeStorageProtectionBridge?.getCapabilities().hasNativeBridge);
}

function queryNativeContainerInfo(timeoutMs = 400): Promise<PlatformContainerInfo | null> {
  if (!isWrappedNativeContainer() || !activeStorageProtectionBridge?.getContainerInfo) {
    return Promise.resolve(null);
  }
  return activeStorageProtectionBridge.getContainerInfo(timeoutMs);
}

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

/** Current persistence, quota and backup state for diagnostics. */
export interface StorageProtectionStatus {
  supported: boolean;
  persisted: boolean;
  usageBytes: number;
  quotaBytes: number;
  percentUsed: number;
  checkedAtIso: string;
  isNativeWrapper: boolean;
  nativeContainerInfo: NativeContainerInfo | null;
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

async function readStorageStatus(requestPersistence: boolean): Promise<StorageProtectionStatus> {
  const checkedAtIso = getAdjustedNowIsoUtc();
  const isNativeWrapper = isWrappedNativeContainer();
  const nativeInfoPromise = isNativeWrapper
    ? queryNativeContainerInfo(400)
    : Promise.resolve(null);
  const storage = getSafeStorageManager();
  // Never spoof navigator.storage.persisted() — Android WebView returns false honestly.
  let persisted = false;
  let usageBytes = 0;
  let quotaBytes = 0;
  if (storage) {
    try {
      if (typeof storage.persisted === 'function') {
        persisted = await storage.persisted();
      }
      if (requestPersistence && !persisted && typeof storage.persist === 'function') {
        persisted = await storage.persist();
      }
    } catch {
      // Capability probe: navigator.storage.persist() unavailable or rejected.
      persisted = false;
    }
    try {
      if (typeof storage.estimate === 'function') {
        const est = await storage.estimate();
        usageBytes = Number(est.usage) || 0;
        quotaBytes = Number(est.quota) || 0;
      }
    } catch {
      // Ignore estimate failure
    }
  }
  const nativeContainerInfo = await nativeInfoPromise;
  const percentUsed =
    quotaBytes > 0 ? Math.min(100, Math.round((usageBytes / quotaBytes) * 1000) / 10) : 0;
  return {
    supported: Boolean(storage),
    persisted,
    usageBytes,
    quotaBytes,
    percentUsed,
    checkedAtIso,
    isNativeWrapper,
    nativeContainerInfo,
  };
}

/** Asks the browser for persistent storage, then reports the result. */
export function requestPersistentStorage(): Promise<StorageProtectionStatus> {
  return readStorageStatus(true);
}

/** Reads current persistence, usage, quota and rolling-backup state. */
export function checkStorageStatus(): Promise<StorageProtectionStatus> {
  return readStorageStatus(false);
}


function openRollingIdb(): Promise<IDBDatabase> {
  return openRollingIdbNamed(ROLLING_IDB_NAME);
}

function openRollingIdbNamed(dbName: string): Promise<IDBDatabase> {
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
    clearStorageFullKnown();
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
export async function listRollingSnapshotBackups(): Promise<RollingBackupMeta[]> {
  if (!getSafeIndexedDb()) return [];
  try {
    const db = await openRollingIdb();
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
  key: string
): Promise<WorkspaceSnapshot | null> {
  if (!getSafeIndexedDb()) return null;
  try {
    const db = await openRollingIdb();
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

// Manual Offline Mode Toggle & Timed Connectivity Probe
const MANUAL_OFFLINE_STORAGE_KEY = scopeStorageKey('pedigree_manual_offline_v1');
/** Skew above this is surfaced to the user as a clock warning. */
export const CLOCK_DRIFT_WARNING_THRESHOLD_MS = 5 * 60_000; // 5 minutes
/** Device clocks off by more than this get the keeper clock-wrong warning on the first screen. */
export const CLOCK_WRONG_WARNING_THRESHOLD_MS = 60 * 60_000; // 1 hour

/** Why the app considers itself online or offline. */
type ConnectivityReason =
  | 'online'
  | 'manual_offline'
  | 'navigator_offline'
  | 'captive_or_unreachable';

/** Effective connectivity plus the reason and any probe detail. */
export interface ConnectivityStatusSnapshot {
  navigatorOnline: boolean;
  manualOffline: boolean;
  probeStatus: 'idle' | 'probing' | 'reachable' | 'unreachable';
  probeDetail: string;
  lastProbeAtIso: string | null;
  clockSkewMs: number | null;
  clockDriftWarning: boolean;
  isEffectivelyOnline: boolean;
  reason: ConnectivityReason;
}

function readStored(key: string): string | null {
  try {
    const ls = getSafeLocalStorage();
    return ls ? ls.getItem(key) : null;
  } catch {
    // Blocked storage reads mean no stored value; callers fall back to their default.
    return null;
  }
}

function writeStored(key: string, value?: string): void {
  try {
    const ls = getSafeLocalStorage();
    if (ls) {
      if (value === undefined) ls.removeItem(key);
      else ls.setItem(key, value);
    }
  } catch {
    // Blocked storage keeps the change in memory for this load only.
  }
}

let manualOfflineControllerHookAttached = false;
let manualOfflineState: boolean = readStored(MANUAL_OFFLINE_STORAGE_KEY) === 'true';
notifyServiceWorkerManualOffline(manualOfflineState);
let probeStatusState: ConnectivityStatusSnapshot['probeStatus'] = 'idle';
let probeDetailState = '';
let lastProbeAtIsoState: string | null = null;
// A reload starts with no trusted skew: the old persisted reading could be stale after a clock
// change or a long sleep. The next server Date header measures it fresh.
let clockSkewMsState: number | null = null;
setCoreClockSkewMs(clockSkewMsState);

const connectivityListeners = new Set<() => void>();
let browserConnectivityHooksAttached = false;

function computeConnectivityReason(
  navigatorOnline: boolean,
  manualOffline: boolean,
  probeStatus: ConnectivityStatusSnapshot['probeStatus']
): ConnectivityReason {
  if (manualOffline) return 'manual_offline';
  if (!navigatorOnline) return 'navigator_offline';
  if (probeStatus === 'unreachable') return 'captive_or_unreachable';
  return 'online';
}

/** Returns the recorded skew, or null when no server date has been seen. */
export function getRecordedClockSkewMs(): number | null {
  return clockSkewMsState;
}

/** Current epoch ms adjusted for the recorded clock skew. */
export function getAdjustedNowMs(): number {
  const skew = clockSkewMsState;
  if (skew === null || !Number.isFinite(skew)) return Date.now();
  return nowEpochMs();
}

/** Current time as ISO-8601 UTC, adjusted for clock skew. */
export function getAdjustedNowIsoUtc(): string {
  if (clockSkewMsState !== getCoreClockSkewMs()) {
    setCoreClockSkewMs(clockSkewMsState);
  }
  return nowIsoUtc();
}

/** Human-readable skew such as `26 minutes off` or `5 minutes ahead`. */
export function formatClockSkewHuman(skewMs: number | null | undefined): string {
  if (skewMs === null || skewMs === undefined || !Number.isFinite(skewMs)) {
    return '0 minutes';
  }
  const absMins = Math.round(Math.abs(skewMs) / 60_000);
  const direction = skewMs > 0 ? 'off' : 'ahead';
  if (absMins >= 120) {
    const hours = (absMins / 60).toFixed(1).replace(/\.0$/, '');
    return `${hours} hours ${direction}`;
  }
  const mins = Math.max(1, absMins);
  return `${mins} ${mins === 1 ? 'minute' : 'minutes'} ${direction}`;
}

/** Records skew from an HTTP Date header and forwards it to the domain clock. */
export function recordServerDateHeaderSkew(
  dateHeader: string | null | undefined,
  localNowMs: number = Date.now()
): number | null {
  if (!dateHeader || typeof dateHeader !== 'string') return null;
  const parsedServerMs = Date.parse(dateHeader);
  if (!Number.isFinite(parsedServerMs) || parsedServerMs <= 0) return null;
  const skewMs = parsedServerMs - localNowMs;
  clockSkewMsState = skewMs;
  setCoreClockSkewMs(skewMs);
  notifyConnectivityListeners();
  return skewMs;
}

/**
 * Records clock skew from an accepted HTTP response's `Date` header.
 *
 * One rule for every caller (NETWORK-GAIN-LOSS-1-N, NETWORK-GAIN-LOSS-1-X): call it only after
 * the status and payload are accepted. A non-OK response never sets the clock skew.
 */
export function recordAcceptedResponseDateSkew(
  response: Pick<Response, 'ok' | 'headers'> | null | undefined
): number | null {
  if (!response?.ok) return null;
  if (probeStatusState === 'unreachable') {
    probeStatusState = 'idle';
    probeDetailState = '';
    notifyConnectivityListeners();
  }
  return recordServerDateHeaderSkew(response.headers?.get?.('date'));
}

/** Snapshot of effective connectivity, manual offline mode and probe state. */
export function getConnectivitySnapshot(): ConnectivityStatusSnapshot {
  let simulatedOffline = false;
  // Admin simulation only. Vite folds this block out of a keeper build.
  if (
    (typeof __PEDIGREE_ADMIN_STATUS__ === 'string' && __PEDIGREE_ADMIN_STATUS__ === 'active') ||
    import.meta.env.MODE === 'test'
  ) {
    const bridge = (
      globalThis as {
        __PEDIGREE_SIMULATED_FAULTS__?: { isActive?: (id: string) => boolean };
      }
    ).__PEDIGREE_SIMULATED_FAULTS__;
    simulatedOffline = bridge?.isActive?.('offline') === true;
  }
  const navigatorOnline = simulatedOffline
    ? false
    : typeof navigator !== 'undefined'
      ? navigator.onLine !== false
      : true;
  const reason = computeConnectivityReason(navigatorOnline, manualOfflineState, probeStatusState);
  const clockDriftWarning =
    clockSkewMsState !== null &&
    Number.isFinite(clockSkewMsState) &&
    Math.abs(clockSkewMsState) >= CLOCK_DRIFT_WARNING_THRESHOLD_MS;
  return {
    navigatorOnline,
    manualOffline: manualOfflineState,
    probeStatus: probeStatusState,
    probeDetail: probeDetailState,
    lastProbeAtIso: lastProbeAtIsoState,
    clockSkewMs: clockSkewMsState,
    clockDriftWarning,
    isEffectivelyOnline: reason === 'online',
    reason,
  };
}

function notifyConnectivityListeners(): void {
  for (const listener of connectivityListeners) {
    listener();
  }
}

/** True when the user forced offline mode. */
/** Online only when the browser is online and manual offline mode is off. */
/** One shared keeper sentence for every refused outside link while offline. */
export const MANUAL_OFFLINE_LINK_MESSAGE = 'Turn off Manual Offline Mode to open links.';
export const GOOGLE_CALENDAR_OFFLINE_MESSAGE = 'Turn off Manual Offline Mode to sync Calendar.';
export const MANUAL_OFFLINE_OCR_MESSAGE = 'Turn off Manual Offline Mode to download the scan engine.';

export function getEffectiveOnlineStatus(): boolean {
  return getConnectivitySnapshot().isEffectivelyOnline;
}

/** NETWORK-GAIN-LOSS-1-T: honour effective connectivity, including Manual Offline Mode. */
export function isOfflineNow(): boolean {
  return !getEffectiveOnlineStatus();
}

/** True while the browser has a connection, even with Manual Offline Mode on (keeper click paths). */
export function getBrowserOnlineStatus(): boolean {
  return getConnectivitySnapshot().navigatorOnline;
}

/** Marks the network unreachable after a request failed while the browser still says online. */
export function markNetworkUnreachable(): void {
  if (manualOfflineState || probeStatusState === 'unreachable') return;
  probeStatusState = 'unreachable';
  probeDetailState = 'Request failed — local.';
  notifyConnectivityListeners();
}

/** Tells the controlling service worker whether Manual Offline Mode is on (OFFLINE-NET-1). */
function notifyServiceWorkerManualOffline(enabled: boolean): void {
  const sw = typeof navigator !== 'undefined' ? navigator.serviceWorker : undefined;
  if (!sw) return;
  // A toggle with no controller yet must not be dropped: re-send once the worker claims
  // the page (Helium 7-7).
  if (!manualOfflineControllerHookAttached && typeof sw.addEventListener === 'function') {
    manualOfflineControllerHookAttached = true;
    sw.addEventListener('controllerchange', () => {
      notifyServiceWorkerManualOffline(manualOfflineState);
    });
  }
  if (sw.controller) sw.controller.postMessage({ type: 'OFFLINE', on: enabled });
}

/** Toggles manual offline mode for the session and notifies subscribers. */
export function setManualOfflineMode(enabled: boolean): void {
  manualOfflineState = Boolean(enabled);
  writeStored(MANUAL_OFFLINE_STORAGE_KEY, manualOfflineState ? 'true' : 'false');
  if (manualOfflineState) {
    probeDetailState = 'Manual App Offline Mode active.';
  } else {
    if (probeStatusState === 'unreachable') {
      probeStatusState = 'idle';
    }
    // NETWORK-GAIN-LOSS-1: turning the switch off clears the active-mode notice even when no
    // probe ran in between, so the screen never keeps saying manual offline is still active.
    probeDetailState = '';
  }
  notifyServiceWorkerManualOffline(manualOfflineState);
  notifyConnectivityListeners();
}

/** Resets manual offline and probe state between tests. */
export function resetConnectivityStateForTests(): void {
  manualOfflineState = false;
  probeStatusState = 'idle';
  probeDetailState = '';
  lastProbeAtIsoState = null;
  clockSkewMsState = null;
  setCoreClockSkewMs(0);
  connectivityListeners.clear();
  writeStored(MANUAL_OFFLINE_STORAGE_KEY);
}

/** Actively probes connectivity with a bounded request, honouring manual offline. */
export async function probeNetworkConnectivity(options?: {
  timeoutMs?: number;
  probeUrl?: string;
  fetchImpl?: typeof fetch;
}): Promise<ConnectivityStatusSnapshot> {
  const snapBefore = getConnectivitySnapshot();
  if (snapBefore.manualOffline) {
    probeStatusState = 'idle';
    probeDetailState = 'Skipped probe.';
    notifyConnectivityListeners();
    return getConnectivitySnapshot();
  }
  if (!snapBefore.navigatorOnline) {
    probeStatusState = 'unreachable';
    probeDetailState = 'No connection.';
    lastProbeAtIsoState = getAdjustedNowIsoUtc();
    notifyConnectivityListeners();
    return getConnectivitySnapshot();
  }

  const fetchFn = options?.fetchImpl ?? (typeof fetch === 'function' ? fetch.bind(globalThis) : null);
  if (!fetchFn) {
    probeStatusState = 'unreachable';
    probeDetailState = 'Fetch API unavailable.';
    notifyConnectivityListeners();
    return getConnectivitySnapshot();
  }

  probeStatusState = 'probing';
  probeDetailState = 'Checking...';
  notifyConnectivityListeners();

  const timeoutMs = Math.max(500, options?.timeoutMs ?? 3500);
  const controller = typeof AbortController !== 'undefined' ? new AbortController() : null;
  const timer = controller ? setTimeout(() => controller.abort(), timeoutMs) : null;

  try {
    // Resolve the manifest from the app base, never beside the current page: `./version.json`
    // on `/herd/` asks for `/herd/version.json` and a 404 reads as a captive portal.
    const appBase = import.meta.env?.BASE_URL || '/';
    const defaultProbeUrl = `${appBase.endsWith('/') ? appBase : `${appBase}/`}version.json`;
    const baseProbeUrl = options?.probeUrl || defaultProbeUrl;
    const sep = baseProbeUrl.includes('?') ? '&' : '?';
    const res = await fetchFn(`${baseProbeUrl}${sep}_probe=${nowEpochMs()}`, {
      method: 'GET',
      cache: 'no-store',
      signal: controller?.signal,
    });

    if (!res.ok) {
      probeStatusState = 'unreachable';
      probeDetailState = `HTTP ${res.status} — offline or captive portal.`;
    } else {
      const contentType = res.headers?.get?.('content-type') || '';
      if (contentType && !/json|text\/plain/i.test(contentType)) {
        probeStatusState = 'unreachable';
        probeDetailState = 'Unexpected captive portal.';
      } else {
        await res.json();
        recordAcceptedResponseDateSkew(res);
        probeStatusState = 'reachable';
        probeDetailState = 'Live app manifest reachable.';
      }
    }
  } catch (err) {
    // Recorded via probeStatusState='unreachable' returned to caller.
    probeStatusState = 'unreachable';
    const isAbort = err instanceof Error && err.name === 'AbortError';
    probeDetailState = isAbort
      ? `Probe timed out after ${timeoutMs}ms.`
      : 'Unreachable — holding edits locally.';
  } finally {
    if (timer !== null) {
      clearTimeout(timer);
    }
    lastProbeAtIsoState = getAdjustedNowIsoUtc();
    notifyConnectivityListeners();
  }

  return getConnectivitySnapshot();
}

/** React hook over the connectivity snapshot. */
export function useConnectivityStatus(): ConnectivityStatusSnapshot & {
  setManualOffline: (enabled: boolean) => void;
  probeNow: (options?: { timeoutMs?: number }) => Promise<ConnectivityStatusSnapshot>;
} {
  const [snap, setSnap] = useState<ConnectivityStatusSnapshot>(getConnectivitySnapshot);

  useEffect(() => {
    const syncConnectivitySnapshot = () => setSnap(getConnectivitySnapshot());
    connectivityListeners.add(syncConnectivitySnapshot);

    if (!browserConnectivityHooksAttached && typeof window !== 'undefined') {
      browserConnectivityHooksAttached = true;
      const handleBrowserOnline = () => {
        if (probeStatusState === 'unreachable') {
          probeStatusState = 'idle';
          probeDetailState = '';
        }
        notifyConnectivityListeners();
      };
      const handleBrowserOffline = () => {
        notifyConnectivityListeners();
      };
      window.addEventListener('online', handleBrowserOnline);
      window.addEventListener('offline', handleBrowserOffline);
      // NETWORK-GAIN-LOSS-1-V: another tab toggled Manual Offline Mode. The `storage` event is
      // the only notice this tab gets, so follow it, tell the worker and wake the subscribers.
      window.onstorage = (event) => {
        if (event.key === MANUAL_OFFLINE_STORAGE_KEY) {
          setManualOfflineMode(event.newValue === 'true');
        }
      };
    }

    window.addEventListener('online', syncConnectivitySnapshot);
    window.addEventListener('offline', syncConnectivitySnapshot);
    syncConnectivitySnapshot();

    return () => {
      connectivityListeners.delete(syncConnectivitySnapshot);
      window.removeEventListener('online', syncConnectivitySnapshot);
      window.removeEventListener('offline', syncConnectivitySnapshot);
    };
  }, []);

  const probeNow = useCallback(
    (opts?: { timeoutMs?: number }) => probeNetworkConnectivity(opts),
    []
  );

  return {
    ...snap,
    setManualOffline: setManualOfflineMode,
    probeNow,
  };
}

/** React hook returning effective online status. */
export function useOnlineStatus(): boolean {
  return useConnectivityStatus().isEffectivelyOnline;
}

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed'; platform: string }>;
}

/** True for iOS/iPadOS browsers, including iPadOS masquerading as macOS. */
export function isIosBrowser(): boolean {
  if (typeof navigator === 'undefined') return false;
  const hasMsStream =
    typeof window !== 'undefined' &&
    Boolean((window as unknown as { MSStream?: unknown }).MSStream);
  const ua = navigator.userAgent || '';
  const isTraditionalIos = /iPad|iPhone|iPod/.test(ua) && !hasMsStream;
  const uaDataPlatform =
    (navigator as unknown as { userAgentData?: { platform?: string } }).userAgentData?.platform ?? '';
  const isMacPlatform = uaDataPlatform === 'macOS' || /Macintosh/i.test(ua);
  const isIpadOsDesktopUa =
    isMacPlatform && typeof navigator.maxTouchPoints === 'number' && navigator.maxTouchPoints > 1;
  return isTraditionalIos || isIpadOsDesktopUa;
}

/** True for an Android browser with a menu install path, excluding WebViews and in-app browsers. */
export function isAndroidBrowser(): boolean {
  if (typeof navigator === 'undefined') return false;
  const ua = navigator.userAgent || '';
  if (!/android/i.test(ua)) return false;
  if (/;\s*wv\)/i.test(ua)) return false;
  return !/\b(FBAN|FBAV|FB_IAB|Instagram|Line|MicroMessenger|Twitter|Snapchat|TikTok|BytedanceWebview|Pinterest)\b/i.test(
    ua
  );
}

/** True when the shell should show the install reminder; Android with no prompt still gets the menu route. */
export function shouldShowInstallReminder(
  hasNativeBridge: boolean,
  isInstalled: boolean,
  canPromptInstall: boolean,
  isIos: boolean,
  isAndroid = isAndroidBrowser()
): boolean {
  return !hasNativeBridge && !isInstalled && (canPromptInstall || isIos || isAndroid);
}

/** True when running as an installed standalone PWA. */
export function isStandalonePwa(): boolean {
  if (typeof window === 'undefined') return false;
  const legacyStandalone =
    (window.navigator as unknown as { standalone?: boolean }).standalone === true;
  if (legacyStandalone) return true;
  try {
    if (typeof window.matchMedia === 'function') {
      return window.matchMedia('(display-mode: standalone)').matches;
    }
  } catch {
    // Ignore unsupported matchMedia in legacy WebViews
  }
  return false;
}

/** Install prompt lifecycle for the PWA install button. */
export function usePWAInstall() {
  const [deferredPrompt, setDeferredPrompt] = useState<BeforeInstallPromptEvent | null>(null);
  const [isInstalled, setIsInstalled] = useState<boolean>(isStandalonePwa);
  const [isIos] = useState<boolean>(isIosBrowser);

  useEffect(() => {
    let mq: MediaQueryList | null = null;
    const onMqChange = (e: MediaQueryListEvent) => setIsInstalled(e.matches);
    let usingLegacyListener = false;

    try {
      if (typeof window.matchMedia === 'function') {
        mq = window.matchMedia('(display-mode: standalone)');
        if (typeof mq.addEventListener === 'function') {
          mq.addEventListener('change', onMqChange);
        } else if (typeof mq.addListener === 'function') {
          mq.addListener(onMqChange);
          usingLegacyListener = true;
          logDiagnosticEvent({
            level: 'info',
            category: 'runtime',
            message: 'Used legacy MediaQueryList.addListener fallback',
          });
        }
      }
    } catch (err) {
      logDiagnosticEvent({
        level: 'warn',
        category: 'runtime',
        message: 'matchMedia listener unavailable',
        error: err,
      });
      mq = null;
    }

    const onBeforeInstall = (e: Event) => {
      e.preventDefault();
      setDeferredPrompt(e as BeforeInstallPromptEvent);
    };
    const onInstalled = () => {
      setDeferredPrompt(null);
      setIsInstalled(true);
    };

    window.addEventListener('beforeinstallprompt', onBeforeInstall);
    window.addEventListener('appinstalled', onInstalled);
    return () => {
      try {
        if (mq) {
          if (!usingLegacyListener && typeof mq.removeEventListener === 'function') {
            mq.removeEventListener('change', onMqChange);
          } else if (typeof mq.removeListener === 'function') {
            mq.removeListener(onMqChange);
          }
        }
      } catch {
        // Ignore cleanup failure
      }
      window.removeEventListener('beforeinstallprompt', onBeforeInstall);
      window.removeEventListener('appinstalled', onInstalled);
    };
  }, []);

  const promptInstall = useCallback(async (): Promise<'accepted' | 'dismissed' | 'unavailable'> => {
    if (!deferredPrompt) return 'unavailable';
    try {
      await deferredPrompt.prompt();
      const { outcome } = await deferredPrompt.userChoice;
      if (outcome === 'accepted') {
        setDeferredPrompt(null);
        setIsInstalled(true);
      }
      return outcome;
    } catch {
      // The browser can refuse or withdraw the prompt; callers must get a value, not a stray rejection.
      return 'unavailable';
    }
  }, [deferredPrompt]);

  return {
    canPromptInstall: !isWrappedNativeContainer() && Boolean(deferredPrompt) && !isInstalled,
    isInstalled,
    isIos,
    promptInstall,
  };
}

/** Quota preflight result with the operation label and verdict. */
export interface DiagnosticQuotaPreflightResult extends StorageQuotaEvaluationResult {
  statusSnapshot: StorageProtectionStatus;
}

/**
 * Checks OPFS availability and IndexedDB/StorageManager quota headroom before running
 * heavy diagnostic ZIP dumps, photo re-optimization, or cache clearing / DB rebuilds.
 */
export async function verifyStorageQuotaForDiagnosticAction(options: {
  operation: DiagnosticQuotaOperationKind;
  operationLabel: string;
  estimatedRequiredBytes: number;
  requiresOpfsPreferred?: boolean;
}): Promise<DiagnosticQuotaPreflightResult> {
  const [{ evaluateStorageQuotaForOperation }, statusSnapshot] = await Promise.all([
    import('../domain/developmentGuardrails'),
    checkStorageStatus(),
  ]);
  const opfsSupported = isOpfsSupported();
  const evalResult = evaluateStorageQuotaForOperation({
    operation: options.operation,
    operationLabel: options.operationLabel,
    estimatedRequiredBytes: options.estimatedRequiredBytes,
    storageStatus: statusSnapshot,
    opfsSupported,
    requiresOpfsPreferred: options.requiresOpfsPreferred,
  });

  if (evalResult.level !== 'ok') {
    logDiagnosticEvent({
      level: evalResult.level === 'blocked' ? 'error' : 'warn',
      category: 'storage',
      message: `${evalResult.headline}: ${evalResult.detail}`,
    });
  }

  return {
    ...evalResult,
    statusSnapshot,
  };
}

