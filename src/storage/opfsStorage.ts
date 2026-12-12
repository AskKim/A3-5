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
 * - Strict feature detection (`isOpfsSupported()`) & isolated `/tmp`, `/backups`, `/archives` namespaces
 * - Deterministic `.close()` in `try / finally` for every writable handle
 * - Automatic `QuotaExceededError` recovery by purging `/tmp` and retrying once
 * - Boot-time orphan `/tmp` sweep
 * - Unified OPFS Backup Vault (`/backups`) with retention caps (6 monthly, 3 pre-upgrade, recovery dumps)
 * - Archived Herds Cohort Storage (`/archives`) with `.archive.zip` bundles & manifest index
 * - Prior-use eviction sentinel & wiped-storage detection
 * - Idle background Export Canary (`requestIdleCallback` caller, `visibilityState`-guarded)
 * - Raw IndexedDB / SQLite migration failure dump to OPFS `/backups/recovery-pre-reset-*.json`
 *
 * The `/backups` namespace core (lock, index, retention, save), the idle export canary, the
 * IndexedDB rescue dump and the namespace inspection live in `./opfsNamespaceAndCanary` and are
 * re-exported here unchanged, so this module stays the one public OPFS entry point.
 */

import { hasNonTestingWorkspaceData } from '../domain/backupStatus';
import type {
  ArchivedHerdIndexEntry,
  MigratedBackupResult,
  UnpackedArchivedHerdBundle,
  VaultBackupMetadata,
} from '../domain/backupVault';
import { TierStoragePolicy } from '../domain/deviceCapability';
import {
  WorkspaceSnapshot,
  WorkspaceSettings,
  buildEmptyFallbackSettings,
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
  resetOpfsProbesForTests,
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
  listRollingSnapshotBackups,
  loadRollingSnapshotBackup,
  type RollingBackupMeta,
} from './storageProtection';
import { scopeStorageKey } from './storageNamespace';

import {
  clearOpfsPruneSyncWarning,
  enforceVaultRetention,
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
  dumpRawRecordsToOpfsRecoveryBackup,
  inspectOpfsNamespaces,
  isVersionError,
  readOpfsPruneSyncWarning,
  runOpfsExportCanary,
  saveOpfsVaultBackup,
  shouldRunExportCanary,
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
  resetOpfsProbesForTests,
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
    | 'opfs_archives'
    | 'rolling_backups'
    | 'corrupted_sqlite'
    | 'none';
  sentinel: PriorUseSentinel | null;
  latestOpfsBackup: VaultBackupMetadata | null;
  opfsBackupsCount: number;
  opfsArchivesCount: number;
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
const ARCHIVES_INDEX_FILE = 'archives-index.json';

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

export async function listOpfsVaultBackups(): Promise<VaultBackupMetadata[]> {
  const backupsDir = await getOpfsSubdir('backups', false);
  if (!backupsDir) return [];
  try {
    const items = await readVaultIndex(backupsDir);
    return items.sort((a, b) => b.createdAtIso.localeCompare(a.createdAtIso));
  } catch (err) {
    logDiagnosticEvent({
      level: 'warn',
      category: 'storage',
      message: 'Could not list OPFS /backups vault entries safely',
      error: err,
    });
    return [];
  }
}

export async function loadOpfsVaultBackup(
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
    meta ? (error) => reportLostOpfsRead('Saved OPFS vault backup could not be read', error) : undefined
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
  const backupsDir = await getOpfsSubdir('backups', false);
  if (!backupsDir) return null;
  const items = await readVaultIndex(backupsDir);
  const meta = items.find((i) => i.key === key || i.fileName === key);
  const fileName = meta?.fileName || key;
  const bytes = await readOpfsFileBytes(
    backupsDir,
    fileName,
    meta ? (error) => reportLostOpfsRead('Saved OPFS vault backup could not be read', error) : undefined
  );
  if (!bytes || bytes.byteLength === 0) return null;
  const { extractVaultJsonTextFromPayload } = await import('../domain/backupVault');
  return extractVaultJsonTextFromPayload(bytes, fileName);
}

export async function readOpfsVaultBackupBlob(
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
    reportLostOpfsRead('Saved OPFS vault backup could not be read', error);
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
    const remaining = items.filter((i) => i.key !== key && i.fileName !== key);
    await writeVaultIndex(backupsDir, remaining);
    return removed;
  });
}

export async function shouldCreateMonthlyOpfsBackup(nowMs: number = Date.now()): Promise<boolean> {
  if (!isOpfsSupported()) return false;
  const items = await listOpfsVaultBackups();
  const monthly = items.filter((i) => i.kind === 'monthly');
  if (monthly.length === 0) return true;
  monthly.sort((a, b) => b.createdAtIso.localeCompare(a.createdAtIso));
  const newestMs = Date.parse(monthly[0].createdAtIso);
  if (Number.isNaN(newestMs)) return true;
  return nowMs - newestMs >= MONTHLY_BACKUP_INTERVAL_MS;
}

// ---------------------------------------------------------------------------
// 3. OPFS Archived Herds (`/archives`)
// ---------------------------------------------------------------------------

async function readArchivesIndex(
  archivesDir: OpfsDirectoryHandle
): Promise<ArchivedHerdIndexEntry[]> {
  const text = await readOpfsFileText(archivesDir, ARCHIVES_INDEX_FILE);
  if (text) {
    try {
      const parsed = JSON.parse(text);
      if (Array.isArray(parsed)) {
        return parsed.filter(
          (item): item is ArchivedHerdIndexEntry =>
            Boolean(item && typeof item === 'object' && typeof item.archiveKey === 'string')
        );
      }
    } catch {
      // Corrupt archive index: treat it as absent and rebuild it from the archive directory below, never as an empty archive list
    }
  }

  const rebuilt: ArchivedHerdIndexEntry[] = [];
  const entries = await listDirEntries(archivesDir);
  const archiveEntries = entries.filter(
    (entry) =>
      entry.handle.kind !== 'directory' &&
      entry.name !== ARCHIVES_INDEX_FILE &&
      entry.name.endsWith('.archive.zip')
  );
  if (archiveEntries.length === 0) return [];
  const { extractArchiveIndexMetadataOnly } = await import('../domain/backupVault');
  for (const entry of archiveEntries) {
    try {
      const bytes = await readOpfsFileBytes(archivesDir, entry.name);
      if (!bytes) continue;
      const meta = extractArchiveIndexMetadataOnly(bytes, entry.name);
      rebuilt.push(meta);
    } catch {
      // Skip malformed entry safely
    }
  }
  rebuilt.sort((a, b) => b.createdAtIso.localeCompare(a.createdAtIso));
  if (rebuilt.length > 0) {
    try {
      await writeFileToOpfsDir(archivesDir, ARCHIVES_INDEX_FILE, JSON.stringify(rebuilt, null, 2));
    } catch {
      // Ignore index write failure
    }
  }
  return rebuilt;
}

async function writeArchivesIndex(
  archivesDir: OpfsDirectoryHandle,
  items: ArchivedHerdIndexEntry[]
): Promise<void> {
  const sorted = [...items].sort((a, b) => b.createdAtIso.localeCompare(a.createdAtIso));
  await writeFileToOpfsDir(archivesDir, ARCHIVES_INDEX_FILE, JSON.stringify(sorted, null, 2));
}

export async function saveOpfsHerdArchive(
  indexEntry: ArchivedHerdIndexEntry,
  zipBytes: Uint8Array
): Promise<ArchivedHerdIndexEntry | null> {
  return withOpfsNamespaceLock('archives', async () => {
    const archivesDir = await getOpfsSubdir('archives', true);
    if (!archivesDir) return null;

    await writeFileToOpfsDir(archivesDir, indexEntry.fileName, zipBytes);
    const existing = await readArchivesIndex(archivesDir);
    const next = [indexEntry, ...existing.filter((e) => e.archiveKey !== indexEntry.archiveKey)];
    await writeArchivesIndex(archivesDir, next);
    return indexEntry;
  });
}

export async function listOpfsHerdArchives(): Promise<ArchivedHerdIndexEntry[]> {
  const archivesDir = await getOpfsSubdir('archives', false);
  if (!archivesDir) return [];
  try {
    const items = await readArchivesIndex(archivesDir);
    return items.sort((a, b) => b.createdAtIso.localeCompare(a.createdAtIso));
  } catch (err) {
    logDiagnosticEvent({
      level: 'warn',
      category: 'storage',
      message: 'Could not list OPFS /archives entries safely',
      error: err,
    });
    return [];
  }
}

export async function loadOpfsHerdArchive(
  archiveKey: string,
  fallbackSettings: WorkspaceSettings = buildEmptyFallbackSettings()
): Promise<{
  indexEntry: ArchivedHerdIndexEntry | null;
  unpacked: UnpackedArchivedHerdBundle;
  zipBytes: Uint8Array;
} | null> {
  const archivesDir = await getOpfsSubdir('archives', false);
  if (!archivesDir) return null;

  const items = await readArchivesIndex(archivesDir);
  const entry = items.find((i) => i.archiveKey === archiveKey || i.fileName === archiveKey) || null;
  const targetFile = entry?.fileName || `${archiveKey}.archive.zip`;

  const bytes = await readOpfsFileBytes(
    archivesDir,
    targetFile,
    entry ? (error) => reportLostOpfsRead('Saved OPFS herd archive could not be read', error) : undefined
  );
  if (!bytes) return null;

  const { unpackArchivedAnimalBundle } = await import('../domain/backupVault');
  const unpacked = unpackArchivedAnimalBundle(bytes, fallbackSettings);
  return { indexEntry: entry, unpacked, zipBytes: bytes };
}

export async function readOpfsHerdArchiveRawBytes(archiveKey: string): Promise<{
  fileName: string;
  bytes: Uint8Array;
} | null> {
  const archivesDir = await getOpfsSubdir('archives', false);
  if (!archivesDir) return null;
  const items = await readArchivesIndex(archivesDir);
  const entry = items.find((i) => i.archiveKey === archiveKey || i.fileName === archiveKey);
  const fileName = entry?.fileName || `${archiveKey}.archive.zip`;
  const bytes = await readOpfsFileBytes(
    archivesDir,
    fileName,
    entry ? (error) => reportLostOpfsRead('Saved OPFS herd archive could not be read', error) : undefined
  );
  if (!bytes) return null;
  return { fileName, bytes };
}

export async function readOpfsHerdArchiveBlob(archiveKey: string): Promise<{
  fileName: string;
  blob: Blob;
} | null> {
  const archivesDir = await getOpfsSubdir('archives', false);
  if (!archivesDir) return null;
  const items = await readArchivesIndex(archivesDir);
  const entry = items.find((i) => i.archiveKey === archiveKey || i.fileName === archiveKey);
  const fileName = entry?.fileName || `${archiveKey}.archive.zip`;
  try {
    const fh = await archivesDir.getFileHandle(fileName, { create: false });
    const file = await fh.getFile();
    return { fileName, blob: file };
  } catch (error) {
    reportLostOpfsRead('Saved OPFS herd archive could not be read', error);
    return null;
  }
}

export async function deleteOpfsHerdArchive(archiveKey: string): Promise<boolean> {
  return withOpfsNamespaceLock('archives', async () => {
    const archivesDir = await getOpfsSubdir('archives', false);
    if (!archivesDir) return false;
    const items = await readArchivesIndex(archivesDir);
    const target = items.find((i) => i.archiveKey === archiveKey || i.fileName === archiveKey);
    const removed = await removeOpfsEntrySafe(
      archivesDir,
      target?.fileName || `${archiveKey}.archive.zip`
    );
    const next = items.filter((i) => i.archiveKey !== archiveKey && i.fileName !== archiveKey);
    await writeArchivesIndex(archivesDir, next);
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
  const nonTestingCount = snapshot.animals.filter((a) => !isSampleTestingId(a.id)).length;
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
  const [backups, archives, rollingBackups] = await Promise.all([
    listOpfsVaultBackups().catch(() => [] as VaultBackupMetadata[]),
    listOpfsHerdArchives().catch(() => [] as ArchivedHerdIndexEntry[]),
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
      opfsArchivesCount: archives.length,
      rollingBackupsCount: nonEmptyRolling.length,
    };
  }
  if (archives.length > 0) {
    return {
      detected: true,
      reason: 'opfs_archives',
      sentinel,
      latestOpfsBackup: null,
      opfsBackupsCount: 0,
      opfsArchivesCount: archives.length,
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
      opfsArchivesCount: 0,
      rollingBackupsCount: nonEmptyRolling.length,
    };
  }
  // Only a sentinel that recorded a real (non-`seed-`) animal proves lost keeper data. An onboarded
  // keeper who chose the sample herd writes a sentinel too, and must not raise a recovery prompt.
  if (sentinel && sentinel.nonTestingCount > 0) {
    return {
      detected: true,
      reason: 'sentinel',
      sentinel,
      latestOpfsBackup: null,
      opfsBackupsCount: 0,
      opfsArchivesCount: 0,
      rollingBackupsCount: 0,
    };
  }
  return {
    detected: false,
    reason: 'none',
    sentinel: null,
    latestOpfsBackup: null,
    opfsBackupsCount: 0,
    opfsArchivesCount: 0,
    rollingBackupsCount: 0,
  };
}

