/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The browser file-system storage option, used where the browser supports it.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Hybrid Origin Private File System (OPFS) Browser Adapter (`src/storage/opfsStorage.ts`).
 *
 * Implements:
 * - Strict feature detection (`isOpfsSupported()`) & isolated `/tmp`, `/backups`, `/cold` namespaces
 * - Deterministic `.close()` in `try / finally` for every writable handle
 * - Automatic `QuotaExceededError` recovery by purging `/tmp` and retrying once
 * - Boot-time orphan `/tmp` sweep
 * - Unified OPFS Backup Vault (`/backups`) with retention caps (6 monthly, 3 pre-upgrade, recovery dumps)
 * - Cold-store Cohort Storage (`/cold`) with `.cold.zip` bundles & manifest index
 * - Prior-use eviction sentinel & wiped-storage detection
 * - Idle background Export Canary (`requestIdleCallback` caller, `visibilityState`-guarded)
 * - Raw IndexedDB / SQLite migration failure dump to OPFS `/backups/recovery-pre-reset-*.json`
 *
 * The `/backups` namespace core (lock, index, retention, save), the idle export canary, the
 * IndexedDB rescue dump and the namespace inspection live in `./opfsNamespaceAndCanary` and are
 * re-exported here unchanged, so this module stays the one public OPFS entry point.
 */

import { hasNonTestingWorkspaceData } from '../domain/backupStatus';
import { sanitizeColdKey } from '../domain/inputSanitization';
import type {
  ColdStoreIndexEntry,
  MigratedBackupResult,
  UnpackedColdStoreBundle,
  VaultBackupMetadata,
} from '../domain/backupVault';
import { TierStoragePolicy } from '../domain/deviceCapability';
import {
  WorkspaceSnapshot,
  WorkspaceSettings,
  buildEmptyFallbackSettings,
  collectSampleManagedAnimalIds,
  isSampleTestingId,
  nowIsoUtc,
} from '../domain/models';
import { logDiagnosticEvent } from './crashLogger';
import { pushBackupPayloadToSyncFolder } from './localSyncChannels';
import {
  getActiveOpfsHandleCount,
  getActiveTempFiles,
  getOpfsSubdir,
  isOpfsSupported,
  listDirEntries,
  markTempOpfsFileActive,
  OpfsCloseableHandle,
  OpfsDirectoryHandle,
  OpfsFileHandle,
  OpfsNamespace,
  OpfsSyncAccessHandle,
  OpfsWritableStream,
  probeOpfsRuntime,
  purgeOpfsTmp,
  readOpfsFileBytes,
  readOpfsFileText,
  readTempOpfsFileAsBlob,
  registerOpfsDiagnosticLogger,
  releaseActiveOpfsHandles,
  removeOpfsEntrySafe,
  removeTempOpfsFile,
  resetPedigreeOpfsProbesForTests,
  safeAwaitOpfsClose,
  safeAwaitOpfsFlush,
  safeAwaitOpfsGetSize,
  safeAwaitOpfsTruncate,
  setOpfsRootResolverForTest,
  StreamedOpfsTempFileResult,
  sweepOrphanedOpfsTmpOnBoot,
  unmarkTempOpfsFileActive,
  writeFileToOpfsDir,
  writeTempOpfsFile,
  writeTempOpfsFileStreamed,
} from './opfsTempStream';
import { getSafeLocalStorage } from './storageProbes';
import {
  clearStorageFullKnown,
  listRollingSnapshotBackups,
  loadRollingSnapshotBackup,
  type RollingBackupMeta,
} from './storageProtection';
import { scopeStorageKey } from './storageNamespace';

import {
  clearOpfsPruneSyncWarning,
  compareCreatedAtIsoDesc,
  enforceVaultRetention,
  isValidIsoDateString,
  readVaultIndex,
  reportLostOpfsRead,
  resolveEffectiveStoragePolicy,
  withOpfsNamespaceLock,
  writeVaultIndex,
} from './opfsNamespaceAndCanary';
export {
  CANARY_FAILURE_COOLDOWN_MS,
  EXPORT_CANARY_INTERVAL_MS,
  clearOpfsPruneSyncWarning,
  dumpIndexedDbDatabaseToOpfs,
  importOpfsVaultBackup,
  dumpRawRecordsToOpfsRecoveryBackup,
  inspectOpfsNamespaces,
  isVersionError,
  readOpfsPruneSyncWarning,
  runOpfsExportCanary,
  saveOpfsVaultBackup,
  shouldRunExportCanary,
  sweepOrphanedZeroByteVaultFilesOnBoot,
} from './opfsNamespaceAndCanary';
export type {
  OpfsNamespaceEntryInfo,
  OpfsNamespaceSummary,
  OpfsNamespacesInspectionReport,
  OpfsPruneSyncWarning,
  PrePruneOffloadHandler,
  RawStoreBatch,
} from './opfsNamespaceAndCanary';

registerOpfsDiagnosticLogger((ev) => {
  logDiagnosticEvent(ev);
});

export {
  getActiveOpfsHandleCount,
  getActiveTempFiles,
  getOpfsSubdir,
  isOpfsSupported,
  markTempOpfsFileActive,
  probeOpfsRuntime,
  purgeOpfsTmp,
  readTempOpfsFileAsBlob,
  releaseActiveOpfsHandles,
  removeTempOpfsFile,
  resetPedigreeOpfsProbesForTests,
  safeAwaitOpfsClose,
  safeAwaitOpfsFlush,
  safeAwaitOpfsGetSize,
  safeAwaitOpfsTruncate,
  setOpfsRootResolverForTest,
  sweepOrphanedOpfsTmpOnBoot,
  unmarkTempOpfsFileActive,
  writeTempOpfsFile,
  writeTempOpfsFileStreamed,
};
export type {
  OpfsCloseableHandle,
  OpfsDirectoryHandle,
  OpfsFileHandle,
  OpfsNamespace,
  OpfsSyncAccessHandle,
  OpfsWritableStream,
  StreamedOpfsTempFileResult,
};

export interface PriorUseSentinel {
  workspaceName: string;
  animalCount: number;
  nonTestingCount: number;
  lastSeenIso: string;
}

export interface WipedStorageRecoveryContext {
  detected: boolean;
  reason:
    | 'sentinel'
    | 'opfs_backups'
    | 'opfs_cold_store'
    | 'rolling_backups'
    | 'corrupted_sqlite'
    | 'none';
  sentinel: PriorUseSentinel | null;
  latestOpfsBackup: VaultBackupMetadata | null;
  opfsBackupsCount: number;
  opfsColdCount: number;
  rollingBackupsCount?: number;
  corruptionError?: string | null;
}

export const MAX_MONTHLY_OPFS_BACKUPS = 6;
export const MAX_PRE_UPGRADE_OPFS_BACKUPS = 3;
export const MAX_PRE_RESET_OPFS_BACKUPS = 8;
export const MAX_MANUAL_OPFS_BACKUPS = 12;
export const MAX_RECOVERY_DUMP_OPFS_BACKUPS = 4;
export const MONTHLY_BACKUP_INTERVAL_MS = 30 * 24 * 60 * 60 * 1000;

const PRIOR_USE_SENTINEL_KEY = scopeStorageKey('pedigree.priorUseSentinel.v1');
const COLD_INDEX_FILE = 'cold-index.json';
// The two lost-read lines are each reported from a load path and its blob path; one copy each.
const VAULT_BACKUP_LOST_READ = 'Saved OPFS vault backup could not be read';
const COLD_BUNDLE_LOST_READ = 'Saved cold-store bundle could not be read';

// ---------------------------------------------------------------------------
// 2. OPFS Backup Vault (`/backups`): Sync Offload, Listing, Load & Delete
// ---------------------------------------------------------------------------

export async function flushOpfsBackupsToSyncFolder(options?: {
  policyOverride?: Partial<TierStoragePolicy>;
}): Promise<{
  pushed: number;
  failed: number;
  skippedReason?: 'unsupported' | 'not_configured' | 'permission_required' | 'write_failed';
}> {
  return withOpfsNamespaceLock('backups', async () => {
    const backupsDir = await getOpfsSubdir('backups', false);
    if (!backupsDir) return { pushed: 0, failed: 0 };
    const items = await readVaultIndex(backupsDir);
    let pushed = 0;
    let failed = 0;
    let lastReason: 'unsupported' | 'not_configured' | 'permission_required' | 'write_failed' | undefined;
    const pushedKeys = new Set<string>();

    for (const item of items) {
      const bytes = await readOpfsFileBytes(backupsDir, item.fileName);
      if (!bytes) continue;
      const res = await pushBackupPayloadToSyncFolder(item.fileName, bytes);
      if (res.ok) {
        pushed++;
        pushedKeys.add(item.key);
      } else {
        failed++;
        lastReason = res.skippedReason;
        if (
          res.skippedReason === 'unsupported' ||
          res.skippedReason === 'not_configured' ||
          res.skippedReason === 'permission_required'
        ) {
          break;
        }
      }
    }
    if (pushed > 0 && failed === 0) {
      clearOpfsPruneSyncWarning();
      const policy = resolveEffectiveStoragePolicy(options?.policyOverride);
      const nextList = await enforceVaultRetention(
        backupsDir,
        items,
        policy,
        async (item) =>
          pushedKeys.has(item.key)
            ? { ok: true }
            : { ok: false, skippedReason: 'write_failed' }
      );
      if (nextList.length !== items.length) {
        await writeVaultIndex(backupsDir, nextList);
      }
    }
    return { pushed, failed, skippedReason: lastReason };
  });
}

async function listOpfsIndexNewestFirst<T extends { createdAtIso: string }>(
  subdir: 'backups' | 'cold',
  readIndex: (dir: OpfsDirectoryHandle) => Promise<T[]>,
  warningMessage: string
): Promise<T[]> {
  // Index reads can rebuild+write the index; that must not race a writer.
  return withOpfsNamespaceLock(subdir, async () => {
  const dir = await getOpfsSubdir(subdir, false);
  if (!dir) return [];
  try {
    const items = await readIndex(dir);
    return items.sort(compareCreatedAtIsoDesc);
  } catch (err) {
    logDiagnosticEvent({
      level: 'warn',
      category: 'storage',
      message: warningMessage,
      error: err,
    });
    return [];
  }
  });
}

export async function listOpfsVaultBackups(): Promise<VaultBackupMetadata[]> {
  return listOpfsIndexNewestFirst('backups', readVaultIndex, 'Could not list OPFS /backups vault entries safely');
}

export async function loadOpfsVaultBackup(
  key: string,
  fallbackSettings: WorkspaceSettings = buildEmptyFallbackSettings()
): Promise<{ meta: VaultBackupMetadata | null; migrated: MigratedBackupResult } | null> {
  return withOpfsNamespaceLock('backups', () => loadOpfsVaultBackupLocked(key, fallbackSettings));
}

async function loadOpfsVaultBackupLocked(
  key: string,
  fallbackSettings: WorkspaceSettings = buildEmptyFallbackSettings()
): Promise<{ meta: VaultBackupMetadata | null; migrated: MigratedBackupResult } | null> {
  const backupsDir = await getOpfsSubdir('backups', false);
  if (!backupsDir) return null;

  const items = await readVaultIndex(backupsDir);
  const meta = items.find((i) => i.key === key || i.fileName === key) || null;
  const targetFile = meta?.fileName || key;

  const bytes = await readOpfsFileBytes(
    backupsDir,
    targetFile,
    meta ? (error) => reportLostOpfsRead(VAULT_BACKUP_LOST_READ, error) : undefined
  );
  if (!bytes || bytes.byteLength === 0) return null;

  try {
    const { deserializeVaultBackupPayload } = await import('../domain/backupVault');
    const migrated = deserializeVaultBackupPayload(bytes, fallbackSettings, targetFile);
    return { meta, migrated };
  } catch (err) {
    logDiagnosticEvent({
      level: 'error',
      category: 'storage',
      message: `OPFS vault backup "${targetFile}" failed structural validation or migration`,
      error: err,
    });
    throw err;
  }
}

export async function readOpfsVaultBackupRawJson(key: string): Promise<string | null> {
  return withOpfsNamespaceLock('backups', () => readOpfsVaultBackupRawJsonLocked(key));
}

async function readOpfsVaultBackupRawJsonLocked(key: string): Promise<string | null> {
  const backupsDir = await getOpfsSubdir('backups', false);
  if (!backupsDir) return null;
  const items = await readVaultIndex(backupsDir);
  const meta = items.find((i) => i.key === key || i.fileName === key);
  const fileName = meta?.fileName || key;
  const bytes = await readOpfsFileBytes(
    backupsDir,
    fileName,
    meta ? (error) => reportLostOpfsRead(VAULT_BACKUP_LOST_READ, error) : undefined
  );
  if (!bytes || bytes.byteLength === 0) return null;
  const { extractVaultJsonTextFromPayload } = await import('../domain/backupVault');
  return extractVaultJsonTextFromPayload(bytes, fileName);
}

export async function readOpfsVaultBackupBlob(
  key: string
): Promise<{ fileName: string; blob: Blob } | null> {
  return withOpfsNamespaceLock('backups', () => readOpfsVaultBackupBlobLocked(key));
}

async function readOpfsVaultBackupBlobLocked(
  key: string
): Promise<{ fileName: string; blob: Blob } | null> {
  const backupsDir = await getOpfsSubdir('backups', false);
  if (!backupsDir) return null;
  const items = await readVaultIndex(backupsDir);
  const meta = items.find((i) => i.key === key || i.fileName === key);
  const fileName = meta?.fileName || key;
  try {
    const fh = await backupsDir.getFileHandle(fileName, { create: false });
    const file = await fh.getFile();
    return { fileName, blob: file };
  } catch (error) {
    reportLostOpfsRead(VAULT_BACKUP_LOST_READ, error);
    return null;
  }
}

export async function deleteOpfsVaultBackup(key: string): Promise<boolean> {
  return withOpfsNamespaceLock('backups', async () => {
    const backupsDir = await getOpfsSubdir('backups', false);
    if (!backupsDir) return false;
    const items = await readVaultIndex(backupsDir);
    const target = items.find((i) => i.key === key || i.fileName === key);
    const removed = await removeOpfsEntrySafe(backupsDir, target?.fileName || key);
    if (!removed) return false;
    const remaining = items.filter((i) => i.key !== key && i.fileName !== key);
    await writeVaultIndex(backupsDir, remaining);
    return true;
  });
}

export async function shouldCreateMonthlyOpfsBackup(nowMs: number = Date.now()): Promise<boolean> {
  if (!isOpfsSupported()) return false;
  const items = await listOpfsVaultBackups();
  const monthly = items.filter((i) => i.kind === 'monthly');
  if (monthly.length === 0) return true;
  monthly.sort(compareCreatedAtIsoDesc);
  const newestMs = Date.parse(monthly[0].createdAtIso);
  if (Number.isNaN(newestMs)) return true;
  return nowMs - newestMs >= MONTHLY_BACKUP_INTERVAL_MS;
}

// ---------------------------------------------------------------------------
// 3. OPFS Cold Store (`/cold`)
// ---------------------------------------------------------------------------

function isUsableColdIndexRow(item: unknown): item is ColdStoreIndexEntry {
  if (!item || typeof item !== 'object' || Array.isArray(item)) return false;
  const row = item as Record<string, unknown>;
  if (typeof row.coldKey !== 'string' || !row.coldKey.trim()) return false;
  if (typeof row.fileName !== 'string' || !row.fileName.trim()) return false;
  return isValidIsoDateString(row.createdAtIso);
}

async function readColdIndex(
  coldDir: OpfsDirectoryHandle
): Promise<ColdStoreIndexEntry[]> {
  const text = await readOpfsFileText(coldDir, COLD_INDEX_FILE);
  if (text) {
    try {
      const parsed = JSON.parse(text);
      if (Array.isArray(parsed)) {
        return parsed.filter(isUsableColdIndexRow).sort(compareCreatedAtIsoDesc);
      }
    } catch {
      // Corrupt cold-store index: treat it as absent and rebuild it from the cold-store directory below, never as an empty bundle list
    }
  }

  const rebuilt: ColdStoreIndexEntry[] = [];
  const entries = await listDirEntries(coldDir);
  const archiveEntries = entries.filter(
    (entry) =>
      entry.handle.kind !== 'directory' &&
      entry.name !== COLD_INDEX_FILE &&
      entry.name.endsWith('.cold.zip')
  );
  if (archiveEntries.length === 0) return [];
  const { extractColdIndexMetadataOnly } = await import('../domain/backupVault');
  for (const entry of archiveEntries) {
    try {
      const bytes = await readOpfsFileBytes(coldDir, entry.name);
      if (!bytes) continue;
      const meta = extractColdIndexMetadataOnly(bytes, entry.name);
      rebuilt.push(meta);
    } catch {
      // Skip malformed entry safely
    }
  }
  rebuilt.sort(compareCreatedAtIsoDesc);
  if (rebuilt.length > 0) {
    try {
      await writeFileToOpfsDir(coldDir, COLD_INDEX_FILE, JSON.stringify(rebuilt, null, 2));
    } catch {
      // Ignore index write failure
    }
  }
  return rebuilt;
}

async function writeColdIndex(
  coldDir: OpfsDirectoryHandle,
  items: ColdStoreIndexEntry[]
): Promise<void> {
  const sorted = [...items].sort(compareCreatedAtIsoDesc);
  await writeFileToOpfsDir(coldDir, COLD_INDEX_FILE, JSON.stringify(sorted, null, 2));
}

export async function saveOpfsColdBundle(
  indexEntry: ColdStoreIndexEntry,
  zipBytes: Uint8Array
): Promise<ColdStoreIndexEntry | null> {
  return withOpfsNamespaceLock('cold', async () => {
    const coldDir = await getOpfsSubdir('cold', true);
    if (!coldDir) return null;
    // The key becomes a file name: never let a crafted key escape /cold.
    const coldKey = sanitizeColdKey(indexEntry.coldKey);
    if (!coldKey) return null;
    const entry: ColdStoreIndexEntry = { ...indexEntry, coldKey, fileName: `${coldKey}.cold.zip` };
    const existing = await readColdIndex(coldDir);
    const prior = existing.find((e) => e.coldKey === coldKey);
    const preserved: ColdStoreIndexEntry[] = [];
    if (prior && prior.checksumSha256 !== entry.checksumSha256) {
      // Overwriting a different bundle under the same key (restore rebuild)
      // must not destroy the only copy of the old one before any safety step.
      const priorBytes = await readOpfsFileBytes(coldDir, prior.fileName);
      if (priorBytes && priorBytes.byteLength > 0) {
        const stamp = nowIsoUtc().replace(/[-:T.Z]/g, '').slice(0, 14);
        const keptKey = sanitizeColdKey(`${coldKey}-pre-restore-${stamp}`);
        await writeFileToOpfsDir(coldDir, `${keptKey}.cold.zip`, priorBytes);
        preserved.push({ ...prior, coldKey: keptKey, fileName: `${keptKey}.cold.zip` });
      }
    }
    await writeFileToOpfsDir(coldDir, entry.fileName, zipBytes);
    const next = [entry, ...preserved, ...existing.filter((e) => e.coldKey !== coldKey)];
    await writeColdIndex(coldDir, next);
    clearStorageFullKnown();
    return entry;
  });
}

export async function listOpfsColdBundles(): Promise<ColdStoreIndexEntry[]> {
  return listOpfsIndexNewestFirst('cold', readColdIndex, 'Could not list cold-store entries safely');
}

export async function loadOpfsColdBundle(
  coldKey: string,
  fallbackSettings: WorkspaceSettings = buildEmptyFallbackSettings()
): Promise<{
  indexEntry: ColdStoreIndexEntry | null;
  unpacked: UnpackedColdStoreBundle;
  zipBytes: Uint8Array;
} | null> {
  return withOpfsNamespaceLock('cold', () => loadOpfsColdBundleLocked(coldKey, fallbackSettings));
}

async function loadOpfsColdBundleLocked(
  coldKey: string,
  fallbackSettings: WorkspaceSettings = buildEmptyFallbackSettings()
): Promise<{
  indexEntry: ColdStoreIndexEntry | null;
  unpacked: UnpackedColdStoreBundle;
  zipBytes: Uint8Array;
} | null> {
  const coldDir = await getOpfsSubdir('cold', false);
  if (!coldDir) return null;

  const items = await readColdIndex(coldDir);
  const entry = items.find((i) => i.coldKey === coldKey || i.fileName === coldKey) || null;
  const targetFile = entry?.fileName && !/[/\\]/.test(entry.fileName) ? entry.fileName : `${sanitizeColdKey(coldKey)}.cold.zip`;

  const bytes = await readOpfsFileBytes(
    coldDir,
    targetFile,
    entry ? (error) => reportLostOpfsRead(COLD_BUNDLE_LOST_READ, error) : undefined
  );
  if (!bytes) return null;

  const { unpackColdStoreBundle } = await import('../domain/backupVault');
  const unpacked = unpackColdStoreBundle(bytes, fallbackSettings);
  return { indexEntry: entry, unpacked, zipBytes: bytes };
}

/**
 * Reads every cold-store bundle so an export can carry the offloaded animals, photos and care
 * logs instead of leaving them behind. A bundle that cannot be read is counted, not hidden.
 */
export async function loadOpfsColdBundlesForExport(
  fallbackSettings: WorkspaceSettings = buildEmptyFallbackSettings()
): Promise<{ bundles: UnpackedColdStoreBundle[]; unreadableCount: number }> {
  const entries = await listOpfsColdBundles();
  const bundles: UnpackedColdStoreBundle[] = [];
  let unreadableCount = 0;
  for (const entry of entries) {
    try {
      const loaded = await loadOpfsColdBundle(entry.coldKey, fallbackSettings);
      if (loaded) {
        bundles.push(loaded.unpacked);
      } else {
        unreadableCount += 1;
      }
    } catch (err) {
      unreadableCount += 1;
      logDiagnosticEvent({
        level: 'warn',
        category: 'storage',
        message: `Could not read cold-store bundle ${entry.coldKey} for export`,
        error: err,
      });
    }
  }
  return { bundles, unreadableCount };
}

export async function readOpfsColdBundleBlob(coldKey: string): Promise<{
  fileName: string;
  blob: Blob;
} | null> {
  return withOpfsNamespaceLock('cold', () => readOpfsColdBundleBlobLocked(coldKey));
}

async function readOpfsColdBundleBlobLocked(coldKey: string): Promise<{
  fileName: string;
  blob: Blob;
} | null> {
  const coldDir = await getOpfsSubdir('cold', false);
  if (!coldDir) return null;
  const items = await readColdIndex(coldDir);
  const entry = items.find((i) => i.coldKey === coldKey || i.fileName === coldKey);
  const fileName = entry?.fileName && !/[/\\]/.test(entry.fileName) ? entry.fileName : `${sanitizeColdKey(coldKey)}.cold.zip`;
  try {
    const fh = await coldDir.getFileHandle(fileName, { create: false });
    const file = await fh.getFile();
    return { fileName, blob: file };
  } catch (error) {
    reportLostOpfsRead(COLD_BUNDLE_LOST_READ, error);
    return null;
  }
}

export async function deleteOpfsColdBundle(coldKey: string): Promise<boolean> {
  return withOpfsNamespaceLock('cold', async () => {
    const coldDir = await getOpfsSubdir('cold', false);
    if (!coldDir) return false;
    const items = await readColdIndex(coldDir);
    const target = items.find((i) => i.coldKey === coldKey || i.fileName === coldKey);
    const removed = await removeOpfsEntrySafe(
      coldDir,
      target?.fileName && !/[/\\]/.test(target.fileName) ? target.fileName : `${sanitizeColdKey(coldKey)}.cold.zip`
    );
    const next = items.filter((i) => i.coldKey !== coldKey && i.fileName !== coldKey);
    await writeColdIndex(coldDir, next);
    return removed;
  });
}

// ---------------------------------------------------------------------------
// 4. Prior-Use Eviction Sentinel & Wiped Browser Storage Detection
// ---------------------------------------------------------------------------

export function readPriorUseSentinel(): PriorUseSentinel | null {
  const ls = getSafeLocalStorage();
  if (!ls) return null;
  try {
    const raw = ls.getItem(PRIOR_USE_SENTINEL_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<PriorUseSentinel> & { workspaceName?: unknown };
    if (!parsed || typeof parsed !== 'object') return null;
    return {
      workspaceName: String(parsed.workspaceName || 'My Workspace'),
      animalCount: Number(parsed.animalCount) || 0,
      nonTestingCount: Number(parsed.nonTestingCount) || 0,
      lastSeenIso: String(parsed.lastSeenIso || ''),
    };
  } catch {
    // Absence is the answer: unreadable prior-use sentinel returns null.
    return null;
  }
}

export function markPriorUseSentinelFromSnapshot(snapshot: WorkspaceSnapshot): void {
  const ls = getSafeLocalStorage();
  if (!ls) return;
  const sampleManagedIds = collectSampleManagedAnimalIds(snapshot.animals);
  const nonTestingCount = snapshot.animals.filter(
    (a) => !isSampleTestingId(a.id) && !sampleManagedIds.has(a.id)
  ).length;
  const hasReal = hasNonTestingWorkspaceData(snapshot) || Boolean(snapshot.settings.workspaceNameOnboarded);
  if (!hasReal && !readPriorUseSentinel()) {
    return;
  }
  try {
    const next: PriorUseSentinel = {
      workspaceName: snapshot.settings.workspaceName || 'My Workspace',
      animalCount: snapshot.animals.length,
      nonTestingCount,
      lastSeenIso: nowIsoUtc(),
    };
    ls.setItem(PRIOR_USE_SENTINEL_KEY, JSON.stringify(next));
  } catch {
    // Ignore localStorage quota failures
  }
}

export function clearPriorUseSentinel(): void {
  const ls = getSafeLocalStorage();
  if (!ls) return;
  try {
    ls.removeItem(PRIOR_USE_SENTINEL_KEY);
  } catch {
    // Ignore
  }
}

export async function detectReturningUserWipedStorage(): Promise<WipedStorageRecoveryContext> {
  const sentinel = readPriorUseSentinel();
  // Rule 5 — the absence of data is not damage. The prior-use marker is the only thing this app
  // writes when a keeper's own workspace exists on this origin; backups, cold bundles and rolling
  // snapshots are written by the app itself and are gone with the origin a keeper cleared. So no
  // marker means a fresh install: no prompt, no "evidence of prior use", nothing to repair. A marker
  // that recorded only sample rows does not count either — that keeper chose the sample herd.
  if (!sentinel || sentinel.nonTestingCount <= 0) {
    return {
      detected: false,
      reason: 'none',
      sentinel: null,
      latestOpfsBackup: null,
      opfsBackupsCount: 0,
      opfsColdCount: 0,
      rollingBackupsCount: 0,
    };
  }
  const [backups, archives, rollingBackups] = await Promise.all([
    listOpfsVaultBackups().catch(() => [] as VaultBackupMetadata[]),
    listOpfsColdBundles().catch(() => [] as ColdStoreIndexEntry[]),
    listRollingSnapshotBackups().catch(() => []),
  ]);
  // A rolling backup that holds only sample rows is not evidence that the keeper lost data, so the
  // `seed-` marker decides. The candidates are loaded only when the cheaper sources found nothing,
  // so the common boot path pays nothing for this check.
  const nonEmptyRolling: RollingBackupMeta[] = [];
  if (backups.length === 0 && archives.length === 0) {
    for (const item of rollingBackups) {
      if (item.animalCount === 0 && item.speciesCount === 0) continue;
      const snapshot = await loadRollingSnapshotBackup(item.key).catch(() => null);
      if (snapshot && hasNonTestingWorkspaceData(snapshot)) nonEmptyRolling.push(item);
    }
  }

  const latestOpfsBackup = backups.length > 0 ? backups[0] : null;
  if (backups.length > 0) {
    return {
      detected: true,
      reason: 'opfs_backups',
      sentinel,
      latestOpfsBackup,
      opfsBackupsCount: backups.length,
      opfsColdCount: archives.length,
      rollingBackupsCount: nonEmptyRolling.length,
    };
  }
  if (archives.length > 0) {
    return {
      detected: true,
      reason: 'opfs_cold_store',
      sentinel,
      latestOpfsBackup: null,
      opfsBackupsCount: 0,
      opfsColdCount: archives.length,
      rollingBackupsCount: nonEmptyRolling.length,
    };
  }
  if (nonEmptyRolling.length > 0) {
    return {
      detected: true,
      reason: 'rolling_backups',
      sentinel,
      latestOpfsBackup: null,
      opfsBackupsCount: 0,
      opfsColdCount: 0,
      rollingBackupsCount: nonEmptyRolling.length,
    };
  }
  // Reached only with a real marker: the keeper's data is gone from the store but the marker survived,
  // which is the one shape that is genuinely lost data. An onboarded keeper who chose the sample herd
  // writes a sentinel too and was returned above, so it never raises a recovery prompt.
  if (sentinel.nonTestingCount > 0) {
    return {
      detected: true,
      reason: 'sentinel',
      sentinel,
      latestOpfsBackup: null,
      opfsBackupsCount: 0,
      opfsColdCount: 0,
      rollingBackupsCount: 0,
    };
  }
  return {
    detected: false,
    reason: 'none',
    sentinel: null,
    latestOpfsBackup: null,
    opfsBackupsCount: 0,
    opfsColdCount: 0,
    rollingBackupsCount: 0,
  };
}

