/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Keeps every OPFS file the app saves in one guarded order — the backup vault's index and retention caps, the background export check, and the rescue copy written before a reset — so a save and a cleanup never fight over the same directory.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * OPFS `/backups` Namespace Core + Background Canary, Rescue Dump & Inspection
 * (`src/storage/opfsNamespaceAndCanary.ts`). Split unchanged out of `opfsStorage.ts`, which re-exports
 * every public symbol here.
 *
 * Lives below `opfsStorage.ts` in the module graph: it owns the serialized `/backups` namespace lock,
 * the vault index and its retention pruning, the idle export canary, the IndexedDB `VersionError`
 * rescue dump, and the read-only namespace inspection. Nothing here imports back into
 * `opfsStorage.ts`, so `verify:layers` sees one direction only. Directory names and
 * `IStorageAdapter` contracts are unchanged.
 */

import type { VaultBackupKind, VaultBackupMetadata } from '../domain/backupVault';
import { getTierStoragePolicy, TierStoragePolicy } from '../domain/deviceCapability';
import {
  APP_SCHEMA_BUILD_TAG,
  WorkspaceSnapshot,
  CURRENT_BACKUP_SCHEMA_VERSION,
  generateUuid,
  nowIsoUtc,
} from '../domain/models';
import { utf8StringToBytes } from '@engine/binaryEncoding';
import { createSha256Stream, sha256HexPure } from '@engine/primitives/crypto';
import { openOpfsFileChunkWriter } from '@engine/storage/opfsStream';
import { logDiagnosticEvent } from './crashLogger';
import { pushBackupPayloadToSyncFolder } from './localSyncChannels';
import { detectCurrentDeviceCapability } from './deviceCapabilityDetector';
import {
  getOpfsSubdir,
  isOpfsSupported,
  listDirEntries,
  markTempOpfsFileActive,
  OpfsDirectoryHandle,
  OpfsFileHandle,
  OpfsNamespace,
  readOpfsFileBytes,
  readOpfsFileText,
  removeOpfsEntrySafe,
  unmarkTempOpfsFileActive,
  writeChunksToOpfsDir,
  writeFileToOpfsDir,
} from './opfsTempStream';
import {
  getSafeIndexedDb,
  getSafeLocalStorage,
  registerIndexedDbOpfsDumper,
  trackActiveIdbConnection,
  trackActiveIdbTransaction,
} from './storageProbes';
import {
  clearStorageFullKnown,
  isQuotaExceededError,
  reportStorageWriteFailure,
} from './storageProtection';
import { scopeStorageKey } from './storageNamespace';

// ---------------------------------------------------------------------------
// 1. Constants & Namespace File Names
// ---------------------------------------------------------------------------

export const EXPORT_CANARY_INTERVAL_MS = 12 * 60 * 60 * 1000;
export const CANARY_FAILURE_COOLDOWN_MS = 60 * 60 * 1000;
const CANARY_LAST_RUN_KEY = scopeStorageKey('pedigree.opfsCanaryLastRunMs.v1');
const CANARY_LAST_FAIL_KEY = scopeStorageKey('pedigree.opfsCanaryLastFailMs.v1');
const OPFS_PRUNE_WARNING_KEY = scopeStorageKey('pedigree.opfsPruneWarning.v1');
const VAULT_INDEX_FILE = 'vault-index.json';
const CANARY_PROBE_FILE = 'canary-probe.json';

// ---------------------------------------------------------------------------
// 2. Backup-Sync Prune Warning
// ---------------------------------------------------------------------------

export interface OpfsPruneSyncWarning {
  count: number;
  lastFileName: string;
  kind: VaultBackupKind;
  reason: 'not_configured' | 'permission_required' | 'write_failed' | 'unsupported';
  retained?: boolean;
  timestampIso: string;
  message: string;
}

export function readOpfsPruneSyncWarning(): OpfsPruneSyncWarning | null {
  const ls = getSafeLocalStorage();
  if (!ls) return null;
  try {
    const raw = ls.getItem(OPFS_PRUNE_WARNING_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<OpfsPruneSyncWarning>;
    if (!parsed || typeof parsed !== 'object' || typeof parsed.lastFileName !== 'string') {
      return null;
    }
    const reason =
      parsed.reason === 'permission_required' ||
      parsed.reason === 'write_failed' ||
      parsed.reason === 'unsupported'
        ? parsed.reason
        : 'not_configured';
    return {
      count: Number(parsed.count) || 1,
      lastFileName: parsed.lastFileName,
      kind: (parsed.kind as VaultBackupKind) || 'manual',
      reason,
      retained:
        typeof parsed.retained === 'boolean'
          ? parsed.retained
          : reason === 'permission_required' || reason === 'write_failed',
      timestampIso: String(parsed.timestampIso || ''),
      message: String(parsed.message || ''),
    };
  } catch {
    // Absence is the answer: unreadable OPFS prune warning returns null.
    return null;
  }
}

export function clearOpfsPruneSyncWarning(): void {
  const ls = getSafeLocalStorage();
  if (!ls) return;
  try {
    ls.removeItem(OPFS_PRUNE_WARNING_KEY);
  } catch {
    // Ignore
  }
}

function recordOpfsPruneSyncWarning(
  newCount: number,
  lastItem: VaultBackupMetadata,
  reason: OpfsPruneSyncWarning['reason'],
  options?: { retained?: boolean }
): void {
  if (newCount <= 0) return;
  const retained =
    options?.retained ?? (reason === 'permission_required' || reason === 'write_failed');
  const existing = readOpfsPruneSyncWarning();
  const totalCount =
    existing && existing.reason === reason ? (existing.count || 0) + newCount : newCount;
  const reasonNote =
    reason === 'permission_required'
      ? 'Connected Backup Sync folder needs re-authorization'
      : reason === 'write_failed'
      ? 'Backup Sync folder write failed'
      : reason === 'unsupported'
      ? 'This browser cannot persist folder sync handles automatically'
      : 'No Backup Sync folder is connected';
  const next: OpfsPruneSyncWarning = {
    count: totalCount,
    lastFileName: lastItem.fileName,
    kind: lastItem.kind,
    reason,
    retained,
    timestampIso: nowIsoUtc(),
    message: retained
      ? `${totalCount} expiring local backup(s) could not offload (${reasonNote}) and were retained locally until sync succeeds. Re-authorize your Backup Sync folder or export a manual backup.`
      : `${totalCount} aging local backup(s) rolled off storage without an off-device sync copy (${reasonNote}). Connect a sync folder or download a manual backup.`,
  };
  const ls = getSafeLocalStorage();
  if (ls) {
    try {
      ls.setItem(OPFS_PRUNE_WARNING_KEY, JSON.stringify(next));
      clearStorageFullKnown();
    } catch (err) {
      if (isQuotaExceededError(err)) reportStorageWriteFailure('save sync warning', err);
    }
  }
  logDiagnosticEvent({
    level: 'warn',
    category: 'storage',
    message: retained
      ? `Retained ${newCount} expiring OPFS backup(s) locally after Backup Sync offload failed (${reason}): ${lastItem.fileName}`
      : `Pruned ${newCount} expiring OPFS backup(s) without sync offload (${reason}): ${lastItem.fileName}`,
  });
}

// ---------------------------------------------------------------------------
// 3. `/backups` Namespace Lock, Index, Retention & Save
// ---------------------------------------------------------------------------

const opfsNamespaceQueues = new Map<OpfsNamespace, Promise<void>>();

export function withOpfsNamespaceLock<T>(
  namespace: OpfsNamespace,
  task: () => Promise<T>
): Promise<T> {
  const prev = opfsNamespaceQueues.get(namespace) ?? Promise.resolve();
  const run = prev.catch(() => undefined).then(task);
  const settled = run.then(
    () => undefined,
    () => undefined
  );
  opfsNamespaceQueues.set(namespace, settled);
  return run.finally(() => {
    if (opfsNamespaceQueues.get(namespace) === settled) {
      opfsNamespaceQueues.delete(namespace);
    }
  });
}

function measureUtf8ByteLength(text: string): number {
  if (typeof Blob !== 'undefined') {
    return new Blob([text]).size;
  }
  if (typeof TextEncoder !== 'undefined') {
    return new TextEncoder().encode(text).byteLength;
  }
  return text.length;
}

function compactStamp(iso: string): string {
  return iso.replace(/[-:T.Z]/g, '').slice(0, 15);
}
function buildVaultFileName(
  kind: VaultBackupKind,
  createdAtIso: string,
  compressed = false
): string {
  const stamp = compactStamp(createdAtIso);
  const shortId = generateUuid().slice(0, 6);
  const ext = compressed ? '.vault.zip' : '.json';
  if (kind === 'monthly') {
    const ym = createdAtIso.slice(0, 7);
    return `monthly-${ym}-${stamp}-${shortId}${ext}`;
  }
  if (kind === 'pre_upgrade') {
    return `pre-upgrade-${stamp}-${shortId}${ext}`;
  }
  if (kind === 'pre_reset') {
    return `pre-reset-${stamp}-${shortId}${ext}`;
  }
  if (kind === 'recovery_dump') {
    return `recovery-pre-reset-${stamp}-${shortId}${ext}`;
  }
  return `manual-vault-${stamp}-${shortId}${ext}`;
}

export function resolveEffectiveStoragePolicy(
  override?: Partial<TierStoragePolicy>
): TierStoragePolicy {
  const base = getTierStoragePolicy(detectCurrentDeviceCapability().tier);
  return override ? { ...base, ...override } : base;
}

/**
 * A file the index names but OPFS cannot hand back is unreadable, not absent. The caller still gets
 * its null so nothing throws, but the diagnostics log can tell the two apart afterwards.
 */
export function reportLostOpfsRead(message: string, error: unknown): void {
  logDiagnosticEvent({ level: 'error', category: 'storage', message, error });
}

export function isValidIsoDateString(value: unknown): value is string {
  return (
    typeof value === 'string' && value.trim().length > 0 && !Number.isNaN(Date.parse(value))
  );
}

export function compareCreatedAtIsoDesc(
  a: { createdAtIso?: unknown },
  b: { createdAtIso?: unknown }
): number {
  const aMs = typeof a.createdAtIso === 'string' ? Date.parse(a.createdAtIso) : NaN;
  const bMs = typeof b.createdAtIso === 'string' ? Date.parse(b.createdAtIso) : NaN;
  const aValid = Number.isFinite(aMs);
  const bValid = Number.isFinite(bMs);
  if (aValid && bValid) return bMs - aMs;
  if (aValid) return -1;
  if (bValid) return 1;
  return 0;
}

function isUsableVaultIndexRow(item: unknown): item is VaultBackupMetadata {
  if (!item || typeof item !== 'object' || Array.isArray(item)) return false;
  const row = item as Record<string, unknown>;
  if (typeof row.key !== 'string' || !row.key.trim()) return false;
  if (typeof row.fileName !== 'string' || !row.fileName.trim()) return false;
  if (typeof row.kind !== 'string' || !row.kind.trim()) return false;
  if (!isValidIsoDateString(row.createdAtIso)) return false;
  const isFiniteNumber = (value: unknown): value is number =>
    typeof value === 'number' && Number.isFinite(value);
  return (
    isFiniteNumber(row.schemaVersion) &&
    isFiniteNumber(row.animalCount) &&
    isFiniteNumber(row.photoCount) &&
    isFiniteNumber(row.byteSize)
  );
}

export async function readVaultIndex(backupsDir: OpfsDirectoryHandle): Promise<VaultBackupMetadata[]> {
  const indexText = await readOpfsFileText(backupsDir, VAULT_INDEX_FILE);
  if (indexText) {
    try {
      const parsed = JSON.parse(indexText);
      if (Array.isArray(parsed)) {
        return parsed
          .filter(isUsableVaultIndexRow)
          .sort(compareCreatedAtIsoDesc);
      }
    } catch (error) {
      // Unreadable vault index: treat it as absent and self-heal from the backups directory below, never as an empty backup list
      reportLostOpfsRead(
        'Vault index could not be parsed; rebuilding it from the backups directory',
        error
      );
    }
  }

  // Self-heal vault index by scanning `/backups/*.json` and `/backups/*.vault.zip` files safely
  const rebuilt: VaultBackupMetadata[] = [];
  const entries = await listDirEntries(backupsDir);
  const candidateEntries = entries.filter(
    (entry) =>
      entry.handle.kind !== 'directory' &&
      entry.name !== VAULT_INDEX_FILE &&
      (entry.name.endsWith('.json') || entry.name.endsWith('.zip'))
  );
  if (candidateEntries.length === 0) return [];
  const { extractVaultJsonTextFromPayload, isZipMagicBytes } = await import('../domain/backupVault');
  for (const entry of candidateEntries) {
    try {
      const bytes = await readOpfsFileBytes(backupsDir, entry.name);
      if (!bytes || bytes.byteLength === 0) continue;
      const isCompressed = entry.name.endsWith('.zip') || isZipMagicBytes(bytes);
      const text = extractVaultJsonTextFromPayload(bytes, entry.name);
      const parsed = JSON.parse(text) as Record<string, unknown>;
      if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) continue;
      const snap: Record<string, unknown> =
        parsed.snapshot && typeof parsed.snapshot === 'object' && !Array.isArray(parsed.snapshot)
          ? (parsed.snapshot as Record<string, unknown>)
          : parsed;
      const snapSettings =
        snap.settings && typeof snap.settings === 'object' && !Array.isArray(snap.settings)
          ? (snap.settings as Record<string, unknown>)
          : null;
      const animalCount = Array.isArray(snap.animals) ? snap.animals.length : 0;
      const photoCount = Array.isArray(snap.animalPhotos) ? snap.animalPhotos.length : 0;
      const speciesCount = Array.isArray(snap.speciesProfiles) ? snap.speciesProfiles.length : 0;
      const kind: VaultBackupKind =
        parsed.vaultKind === 'monthly' ||
        parsed.vaultKind === 'pre_upgrade' ||
        parsed.vaultKind === 'manual' ||
        parsed.vaultKind === 'pre_reset' ||
        parsed.vaultKind === 'recovery_dump'
          ? parsed.vaultKind
          : entry.name.startsWith('recovery-')
          ? 'recovery_dump'
          : entry.name.startsWith('monthly-')
          ? 'monthly'
          : entry.name.startsWith('pre-upgrade-')
          ? 'pre_upgrade'
          : entry.name.startsWith('pre-reset-')
          ? 'pre_reset'
          : 'manual';

      rebuilt.push({
        key: entry.name,
        fileName: entry.name,
        kind,
        schemaVersion: Number(parsed._schemaVersion) || CURRENT_BACKUP_SCHEMA_VERSION,
        createdAtIso: String(parsed.createdAtIso || parsed.exportedAtIsoUtc || nowIsoUtc()),
        createdByAppVersion: String(parsed.createdByAppVersion || APP_SCHEMA_BUILD_TAG),
        workspaceName: String(snapSettings?.workspaceName || 'My Workspace'),
        animalCount,
        photoCount,
        speciesCount,
        byteSize: bytes.byteLength,
        checksumSha256: String(parsed.checksumSha256 || sha256HexPure(text)),
        source: 'opfs',
        note: typeof parsed.note === 'string' ? parsed.note : undefined,
        compressed: isCompressed,
      });
    } catch {
      // Skip malformed entry safely
    }
  }
  rebuilt.sort(compareCreatedAtIsoDesc);
  if (rebuilt.length > 0) {
    try {
      await writeFileToOpfsDir(backupsDir, VAULT_INDEX_FILE, JSON.stringify(rebuilt, null, 2));
    } catch {
      // Non-fatal
    }
  }
  return rebuilt;
}

export async function writeVaultIndex(
  backupsDir: OpfsDirectoryHandle,
  items: VaultBackupMetadata[]
): Promise<void> {
  const sorted = [...items].sort(compareCreatedAtIsoDesc);
  await writeFileToOpfsDir(backupsDir, VAULT_INDEX_FILE, JSON.stringify(sorted, null, 2));
}

export type PrePruneOffloadHandler = (
  item: VaultBackupMetadata,
  bytes: Uint8Array | null
) => Promise<{
  ok: boolean;
  skippedReason?: 'unsupported' | 'not_configured' | 'permission_required' | 'write_failed';
}>;

export async function enforceVaultRetention(
  backupsDir: OpfsDirectoryHandle,
  items: VaultBackupMetadata[],
  policy: TierStoragePolicy = resolveEffectiveStoragePolicy(),
  beforePrune?: PrePruneOffloadHandler
): Promise<VaultBackupMetadata[]> {
  const byKindCap: Record<VaultBackupKind, number> = {
    monthly: policy.monthlyCap,
    pre_upgrade: policy.preUpgradeCap,
    pre_reset: policy.preResetCap,
    manual: policy.manualCap,
    recovery_dump: policy.recoveryDumpCap,
  };

  const keepSet = new Set<string>();
  const deleteItems: VaultBackupMetadata[] = [];

  const grouped = new Map<VaultBackupKind, VaultBackupMetadata[]>();
  for (const item of items) {
    const arr = grouped.get(item.kind) || [];
    arr.push(item);
    grouped.set(item.kind, arr);
  }

  for (const [kind, list] of grouped.entries()) {
    list.sort(compareCreatedAtIsoDesc);
    const cap = byKindCap[kind];
    list.forEach((item, idx) => {
      if (idx < cap) {
        keepSet.add(item.key);
      } else {
        deleteItems.push(item);
      }
    });
  }

  if (deleteItems.length > 0) {
    let prunedUnbackedCount = 0;
    let lastPrunedItem: VaultBackupMetadata | null = null;
    let lastPrunedReason: OpfsPruneSyncWarning['reason'] = 'not_configured';

    let retainedCount = 0;
    let lastRetainedItem: VaultBackupMetadata | null = null;
    let lastRetainedReason: OpfsPruneSyncWarning['reason'] = 'permission_required';

    for (const item of deleteItems) {
      const payloadBytes = await readOpfsFileBytes(backupsDir, item.fileName);
      const offloadResult = beforePrune
        ? await beforePrune(item, payloadBytes)
        : payloadBytes
        ? await pushBackupPayloadToSyncFolder(item.fileName, payloadBytes)
        : { ok: false, skippedReason: 'write_failed' as const };

      if (!offloadResult.ok) {
        const reason = offloadResult.skippedReason || 'not_configured';
        if (
          payloadBytes &&
          (reason === 'permission_required' || reason === 'write_failed')
        ) {
          // Retain expiring local OPFS backup when a configured sync folder fails temporarily
          keepSet.add(item.key);
          retainedCount++;
          lastRetainedItem = item;
          lastRetainedReason = reason;
          continue;
        }
        prunedUnbackedCount++;
        lastPrunedItem = item;
        lastPrunedReason = reason;
      } else {
        logDiagnosticEvent({
          level: 'info',
          category: 'storage',
          message: `Synced expiring OPFS backup "${item.fileName}" to Backup Sync Folder before local prune`,
        });
      }

      await removeOpfsEntrySafe(backupsDir, item.fileName);
    }

    if (retainedCount > 0 && lastRetainedItem) {
      recordOpfsPruneSyncWarning(retainedCount, lastRetainedItem, lastRetainedReason, {
        retained: true,
      });
    } else if (prunedUnbackedCount > 0 && lastPrunedItem) {
      recordOpfsPruneSyncWarning(prunedUnbackedCount, lastPrunedItem, lastPrunedReason, {
        retained: false,
      });
    }
  }

  return items
    .filter((i) => keepSet.has(i.key))
    .sort(compareCreatedAtIsoDesc);
}
const ORPHANED_ZERO_BYTE_VAULT_FILE = /^(manual-vault|pre-upgrade)-.*\.vault\.zip$/;

async function clearOrphanedZeroByteVaultFiles(
  backupsDir: OpfsDirectoryHandle,
  existing: readonly VaultBackupMetadata[]
): Promise<number> {
  let removed = 0;
  for (const entry of await listDirEntries(backupsDir)) {
    if (
      'getFile' in entry.handle &&
      ORPHANED_ZERO_BYTE_VAULT_FILE.test(entry.name) &&
      !existing.some((item) => item.key === entry.name) &&
      (await entry.handle.getFile()).size === 0
    ) {
      if (await removeOpfsEntrySafe(backupsDir, entry.name)) removed += 1;
    }
  }
  return removed;
}

/**
 * Boot sweep for a tab cut mid-backup: removes stray 0-byte manual-vault/pre-upgrade files that are
 * not in the vault index. A file with bytes is never removed. Runs on the next app open alongside
 * the `/tmp` orphan sweep.
 */
export async function sweepOrphanedZeroByteVaultFilesOnBoot(): Promise<number> {
  if (!isOpfsSupported()) return 0;
  try {
    return await withOpfsNamespaceLock('backups', async () => {
      const backupsDir = await getOpfsSubdir('backups', false);
      if (!backupsDir) return 0;
      const existing = await readVaultIndex(backupsDir);
      return clearOrphanedZeroByteVaultFiles(backupsDir, existing);
    });
  } catch (err) {
    logDiagnosticEvent({
      level: 'warn',
      category: 'storage',
      message: 'Boot sweep of orphaned 0-byte backup files failed',
      error: err,
    });
    return 0;
  }
}

export async function saveOpfsVaultBackup(
  snapshot: WorkspaceSnapshot,
  options: {
    kind: VaultBackupKind;
    note?: string;
    appVersion?: string;
    policyOverride?: Partial<TierStoragePolicy>;
    beforePrune?: PrePruneOffloadHandler;
    from?: number;
    img?: Uint8Array;
  }
): Promise<VaultBackupMetadata | null> {
  return withOpfsNamespaceLock('backups', async () => {
    const backupsDir = await getOpfsSubdir('backups', true);
    if (!backupsDir) return null;

    let markerFile = '';
    let preUpgradeMarker: string | undefined;
    if (options.img) {
      markerFile = `p${options.from}`;
      preUpgradeMarker = sha256HexPure(options.img);
      if ((await readOpfsFileText(backupsDir, markerFile)) === preUpgradeMarker) {
        return null;
      }
    }

    const policy = resolveEffectiveStoragePolicy(options.policyOverride);
    const createdAtIso = nowIsoUtc();
    const compressed = policy.compressVaultBackups;
    const fileName = buildVaultFileName(options.kind, createdAtIso, compressed);
    const existing = await readVaultIndex(backupsDir);
    await clearOrphanedZeroByteVaultFiles(backupsDir, existing);

    const backupVault = await import('../domain/backupVault');
    const envelopeInput = {
      kind: options.kind,
      createdAtIso,
      createdByAppVersion: options.appVersion || APP_SCHEMA_BUILD_TAG,
      note: options.note,
    };
    let builtResult: {
      envelope: ReturnType<typeof backupVault.serializeCompressedVaultBackupZip>['envelope'];
      byteSize: number;
    } | null = null;
    try {
      if (compressed) {
        const built = backupVault.serializeCompressedVaultBackupZip(snapshot, envelopeInput);
        await writeFileToOpfsDir(backupsDir, fileName, built.zipBytes);
        builtResult = { envelope: built.envelope, byteSize: built.zipBytes.byteLength };
      } else {
        // Stream the envelope straight to disk: the snapshot is hashed and written chunk by
        // chunk, so no full serialized copy of a photo-bearing workspace is held in memory.
        const stream = backupVault.createVaultBackupJsonStream(snapshot, envelopeInput);
        await writeChunksToOpfsDir(backupsDir, fileName, stream.chunks);
        builtResult = { envelope: stream.envelope, byteSize: stream.byteSize };
      }
    } catch (error) {
      await removeOpfsEntrySafe(backupsDir, fileName);
      throw error;
    }
    if (!builtResult) {
      throw new Error('Vault backup was not written.');
    }
    // Read back before retention prunes anything: a torn new copy must not
    // be the reason older copies are deleted.
    const readBack = await readOpfsFileBytes(backupsDir, fileName);
    if (!readBack || readBack.byteLength !== builtResult.byteSize) {
      await removeOpfsEntrySafe(backupsDir, fileName);
      throw new Error('Vault backup could not be read back whole, so older copies were kept.');
    }
    const { envelope, byteSize } = builtResult;

    const meta: VaultBackupMetadata = {
      key: fileName,
      fileName,
      kind: options.kind,
      schemaVersion: envelope._schemaVersion,
      createdAtIso,
      createdByAppVersion: envelope.createdByAppVersion,
      workspaceName: snapshot.settings.workspaceName || 'My Workspace',
      animalCount: snapshot.animals.length,
      photoCount: (snapshot.animalPhotos || []).length,
      speciesCount: snapshot.speciesProfiles.length,
      byteSize,
      checksumSha256: envelope.checksumSha256,
      source: 'opfs',
      note: envelope.note,
      compressed,
    };

    const nextList = await enforceVaultRetention(
      backupsDir,
      [meta, ...existing.filter((i) => i.key != meta.key)],
      policy,
      options.beforePrune
    );
    await writeVaultIndex(backupsDir, nextList);
    if (preUpgradeMarker) {
      await writeFileToOpfsDir(backupsDir, markerFile, preUpgradeMarker).catch(() => { /* Best-effort pre-upgrade marker write: the backup itself is saved. */ });
    }
    clearStorageFullKnown();
    return meta;
  });
}
/**
 * Writes already-verified downloaded Backup Copy bytes under their own file name into OPFS
 * `/backups` and records the matching index row. The caller verifies the envelope before this
 * function runs, so a refused file never reaches the directory.
 */
export async function importOpfsVaultBackup(
  bytes: Uint8Array,
  meta: VaultBackupMetadata
): Promise<VaultBackupMetadata | null> {
  return withOpfsNamespaceLock('backups', async () => {
    const backupsDir = await getOpfsSubdir('backups', true);
    if (!backupsDir) return null;
    const existing = await readVaultIndex(backupsDir);
    await writeFileToOpfsDir(backupsDir, meta.fileName, bytes);
    const next = [
      meta,
      ...existing.filter((item) => item.key !== meta.key && item.fileName !== meta.fileName),
    ];
    await writeVaultIndex(backupsDir, next);
    clearStorageFullKnown();
    return meta;
  });
}

// ---------------------------------------------------------------------------
// 4. Idle Background Export Canary (`/tmp/canary-probe.json`)
// ---------------------------------------------------------------------------

export function shouldRunExportCanary(nowMs: number = Date.now()): boolean {
  if (!isOpfsSupported()) return false;
  if (typeof document !== 'undefined' && document.visibilityState === 'hidden') return false;
  const ls = getSafeLocalStorage();
  if (!ls) return true;
  try {
    const failRaw = ls.getItem(CANARY_LAST_FAIL_KEY);
    if (failRaw) {
      const failMs = Number(failRaw);
      if (Number.isFinite(failMs) && failMs > 0 && nowMs - failMs < CANARY_FAILURE_COOLDOWN_MS) {
        return false;
      }
    }
    const raw = ls.getItem(CANARY_LAST_RUN_KEY);
    if (!raw) return true;
    const prevMs = Number(raw);
    if (!Number.isFinite(prevMs) || prevMs <= 0) return true;
    return nowMs - prevMs >= EXPORT_CANARY_INTERVAL_MS;
  } catch {
    // Capability probe: blocked localStorage allows canary export check.
    return true;
  }
}

function recordCanaryFailureTimestamp(): void {
  const ls = getSafeLocalStorage();
  if (!ls) return;
  try {
    ls.setItem(CANARY_LAST_FAIL_KEY, String(Date.now()));
  } catch {
    // Non-fatal
  }
}

export async function runOpfsExportCanary(
  snapshot: WorkspaceSnapshot
): Promise<{ ok: boolean; skipped?: boolean; skippedHeavyZip?: boolean; reason?: string }> {
  if (!isOpfsSupported()) {
    return { ok: true, skipped: true };
  }
  if (typeof document !== 'undefined' && document.visibilityState === 'hidden') {
    return { ok: true, skipped: true };
  }

  const policy = resolveEffectiveStoragePolicy();
  const tmpDir = await getOpfsSubdir('tmp', true);
  if (!tmpDir) {
    return { ok: true, skipped: true };
  }

  // Keep canary strictly to a lightweight metadata JSON probe (never compress heavy ZIP payloads
  // during background canary checks when policy.skipHeavyCanaryZip is active on Tier 1).
  const { buildExportCanaryProbe, verifyExportCanaryRoundTrip } = await import(
    '../domain/backupVault'
  );
  const probe = buildExportCanaryProbe(snapshot);
  const serialized = JSON.stringify(probe);
  markTempOpfsFileActive(CANARY_PROBE_FILE);
  try {
    await writeFileToOpfsDir(tmpDir, CANARY_PROBE_FILE, serialized);
    const readBack = await readOpfsFileText(tmpDir, CANARY_PROBE_FILE);
    if (!readBack) {
      recordCanaryFailureTimestamp();
      return {
        ok: false,
        skippedHeavyZip: policy.skipHeavyCanaryZip,
        reason: 'OPFS canary probe could not be read back after writing.',
      };
    }
    const verified = verifyExportCanaryRoundTrip(probe, readBack);
    if (!verified.ok) {
      recordCanaryFailureTimestamp();
      logDiagnosticEvent({
        level: 'warn',
        category: 'storage',
        message: `Export canary verification failed: ${verified.reason || 'unknown mismatch'}`,
      });
      return { ok: false, skippedHeavyZip: policy.skipHeavyCanaryZip, reason: verified.reason };
    }

    clearStorageFullKnown();
    const ls = getSafeLocalStorage();
    if (ls) {
      try {
        ls.setItem(CANARY_LAST_RUN_KEY, String(Date.now()));
        ls.removeItem(CANARY_LAST_FAIL_KEY);
      } catch (err) {
        if (isQuotaExceededError(err)) reportStorageWriteFailure('save canary', err);
      }
    }
    return { ok: true, skippedHeavyZip: policy.skipHeavyCanaryZip };
  } catch (err) {
    recordCanaryFailureTimestamp();
    if (isQuotaExceededError(err)) reportStorageWriteFailure('run canary', err);
    const reason = err instanceof Error ? err.message : 'OPFS canary probe write error';
    logDiagnosticEvent({
      level: 'warn',
      category: isQuotaExceededError(err) ? 'memory' : 'storage',
      message: `Export canary failed: ${reason}`,
      error: err,
    });
    return { ok: false, reason };
  } finally {
    unmarkTempOpfsFileActive(CANARY_PROBE_FILE);
    await removeOpfsEntrySafe(tmpDir, CANARY_PROBE_FILE);
  }
}
// ---------------------------------------------------------------------------
// 5. IndexedDB `VersionError` / Migration Failure Rescue Dump
// ---------------------------------------------------------------------------

const MAX_RAW_DUMP_BINARY_BYTES = 16 * 1024 * 1024;

function uint8ToBase64Compact(bytes: Uint8Array): string {
  if (typeof Buffer !== 'undefined') {
    return Buffer.from(bytes.buffer, bytes.byteOffset, bytes.byteLength).toString('base64');
  }
  const CHUNK = 0x8000;
  let binary = '';
  for (let i = 0; i < bytes.length; i += CHUNK) {
    const slice = bytes.subarray(i, i + CHUNK);
    binary += String.fromCharCode(...slice);
  }
  return typeof btoa === 'function' ? btoa(binary) : '';
}

function sanitizeDumpBinaryField(val: unknown): unknown {
  if (val instanceof ArrayBuffer) {
    const view = new Uint8Array(val);
    return view.byteLength > MAX_RAW_DUMP_BINARY_BYTES
      ? { __binaryType: 'ArrayBuffer', byteLength: view.byteLength, omitted: true }
      : { __binaryType: 'ArrayBuffer', byteLength: view.byteLength, base64: uint8ToBase64Compact(view) };
  }
  if (ArrayBuffer.isView(val)) {
    const view = new Uint8Array(val.buffer, val.byteOffset, val.byteLength);
    const ctorName = val.constructor?.name || 'TypedArray';
    return view.byteLength > MAX_RAW_DUMP_BINARY_BYTES
      ? { __binaryType: ctorName, byteLength: view.byteLength, omitted: true }
      : { __binaryType: ctorName, byteLength: view.byteLength, base64: uint8ToBase64Compact(view) };
  }
  return val;
}

function sanitizeDumpRow(row: unknown): unknown {
  if (row instanceof ArrayBuffer || ArrayBuffer.isView(row)) {
    return sanitizeDumpBinaryField(row);
  }
  if (row && typeof row === 'object' && !Array.isArray(row)) {
    const nextRow: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(row as Record<string, unknown>)) {
      nextRow[k] = sanitizeDumpBinaryField(v);
    }
    return nextRow;
  }
  return row;
}

function sanitizeRawStoresForDump(
  stores: Record<string, unknown[]> | undefined
): Record<string, unknown[]> {
  if (!stores) return {};
  const cleaned: Record<string, unknown[]> = {};
  for (const [storeName, rows] of Object.entries(stores)) {
    if (!Array.isArray(rows)) continue;
    cleaned[storeName] = rows.map((row) => sanitizeDumpRow(row));
  }
  return cleaned;
}

export interface RawStoreBatch {
  storeName: string;
  rows: unknown[];
}

const RAW_DUMP_CURSOR_BATCH = 200;

function captureSalvagedSnapshotRow(
  row: unknown,
  captured: { snapshot: WorkspaceSnapshot | null }
): void {
  if (captured.snapshot || !row || typeof row !== 'object') return;
  if (
    Array.isArray((row as WorkspaceSnapshot).animals) &&
    Array.isArray((row as WorkspaceSnapshot).speciesProfiles)
  ) {
    captured.snapshot = row as WorkspaceSnapshot;
    return;
  }
  const nested = (row as { snapshot?: WorkspaceSnapshot }).snapshot;
  if (nested && Array.isArray(nested.animals)) {
    captured.snapshot = nested;
  }
}

function readWholeStore(store: IDBObjectStore): Promise<unknown[]> {
  return new Promise((resolve) => {
    try {
      const request = store.getAll();
      request.onsuccess = () =>
        resolve(Array.isArray(request.result) ? request.result : []);
      request.onerror = () => resolve([]);
    } catch {
      // Absence is the answer: unreadable IDB object store returns empty.
      resolve([]);
    }
  });
}

/**
 * Streams one object store at a time in `RAW_DUMP_CURSOR_BATCH`-row batches, so the largest
 * allocation is one batch rather than every row of every store at once.
 */
async function* readObjectStoreInBatches(
  db: IDBDatabase,
  storeName: string
): AsyncGenerator<unknown[], void, void> {
  let tx: IDBTransaction;
  try {
    tx = db.transaction([storeName], 'readonly');
  } catch {
    // Best-effort cleanup: missing store skips OPFS dump.
    return;
  }
  const untrackTx = trackActiveIdbTransaction(tx);
  try {
    const store = tx.objectStore(storeName);
    if (typeof store.openCursor !== 'function') {
      // Exotic/partial IndexedDB shims: fall back to the one-shot read rather than losing the rescue.
      const rows = await readWholeStore(store);
      if (rows.length > 0) yield rows;
      return;
    }
    const request = store.openCursor();
    let deliver: ((cursor: IDBCursorWithValue | null) => void) | null = null;
    request.onsuccess = () => {
      const cursor = request.result ?? null;
      const resolve = deliver;
      deliver = null;
      resolve?.(cursor);
    };
    request.onerror = () => {
      const resolve = deliver;
      deliver = null;
      resolve?.(null);
    };
    const nextCursor = () =>
      new Promise<IDBCursorWithValue | null>((resolve) => {
        deliver = resolve;
      });

    let cursor = await nextCursor();
    while (cursor) {
      const rows: unknown[] = [];
      while (cursor && rows.length < RAW_DUMP_CURSOR_BATCH) {
        rows.push(cursor.value);
        cursor.advance(1);
        cursor = await nextCursor();
      }
      if (rows.length > 0) yield rows;
    }
  } finally {
    untrackTx();
  }
}

function readObjectStoresInBatches(
  db: IDBDatabase,
  storeNames: string[],
  captured: { snapshot: WorkspaceSnapshot | null }
): AsyncIterable<RawStoreBatch> {
  return (async function* () {
    for (const storeName of storeNames) {
      for await (const rows of readObjectStoreInBatches(db, storeName)) {
        for (const row of rows) captureSalvagedSnapshotRow(row, captured);
        yield { storeName, rows };
      }
    }
  })();
}

/**
 * Writes the recovery dump as a single JSON document without ever materialising it: the header
 * goes out first, then each store's rows batch by batch, and the SHA-256/byte size are computed
 * from the same chunks as they stream to disk.
 */
async function streamRawStoresDumpToOpfs(
  backupsDir: OpfsDirectoryHandle,
  fileName: string,
  header: Record<string, unknown>,
  storeBatches: AsyncIterable<RawStoreBatch>
): Promise<{ byteSize: number; checksumSha256: string }> {
  const writer = await openOpfsFileChunkWriter(backupsDir, fileName);
  const hash = createSha256Stream();
  let byteSize = 0;
  let wroteStore = false;
  let wroteRowInStore = false;
  let openStore: string | null = null;

  const writeChunk = async (text: string) => {
    if (text.length === 0) return;
    await writer.write(text);
    byteSize += measureUtf8ByteLength(text);
    hash.update(utf8StringToBytes(text));
  };

  try {
    await writeChunk(`${JSON.stringify(header).slice(0, -1)},"stores":{`);
    for await (const batch of storeBatches) {
      if (batch.storeName !== openStore) {
        if (openStore !== null) await writeChunk(']');
        if (wroteStore) await writeChunk(',');
        await writeChunk(`${JSON.stringify(batch.storeName)}:[`);
        openStore = batch.storeName;
        wroteStore = true;
        wroteRowInStore = false;
      }
      if (batch.rows.length > 0) {
        const rowsText = batch.rows
          .map((row) => JSON.stringify(sanitizeDumpRow(row)) ?? 'null')
          .join(',');
        await writeChunk(`${wroteRowInStore ? ',' : ''}${rowsText}`);
        wroteRowInStore = true;
      }
    }
    if (openStore !== null) await writeChunk(']');
    await writeChunk('}}');
    await writer.close();
    return { byteSize, checksumSha256: hash.digestHex() };
  } catch (err) {
    await writer.abort();
    await removeOpfsEntrySafe(backupsDir, fileName);
    throw err;
  }
}

/**
 * Dumps salvaged snapshot or raw IndexedDB object stores to OPFS `/backups/recovery-pre-reset-*.json`
 * when a schema migration or IndexedDB `VersionError` aborts before attempting any reset.
 */
export async function dumpRawRecordsToOpfsRecoveryBackup(params: {
  sourceDbName: string;
  reason: string;
  stores?: Record<string, unknown[]>;
  salvagedSnapshot?: WorkspaceSnapshot | null;
  storeBatches?: AsyncIterable<RawStoreBatch>;
}): Promise<VaultBackupMetadata | null> {
  if (params.salvagedSnapshot) {
    try {
      return await saveOpfsVaultBackup(params.salvagedSnapshot, {
        kind: 'recovery_dump',
        note: `Auto-dumped before reset (${params.sourceDbName}): ${params.reason}`,
      });
    } catch {
      // Dedicated backup write failed: the raw dump below is the recovery path, so the reset is still protected
    }
  }

  return withOpfsNamespaceLock('backups', async () => {
    const backupsDir = await getOpfsSubdir('backups', true);
    if (!backupsDir) return null;

    const createdAtIso = nowIsoUtc();
    const stamp = compactStamp(createdAtIso);
    const fileName = `recovery-pre-reset-${stamp}-${generateUuid().slice(0, 6)}.json`;
    const header = {
      format: 'pedigree-raw-recovery-dump',
      _schemaVersion: CURRENT_BACKUP_SCHEMA_VERSION,
      vaultKind: 'recovery_dump' as VaultBackupKind,
      sourceDbName: params.sourceDbName,
      reason: params.reason,
      createdAtIso,
      createdByAppVersion: APP_SCHEMA_BUILD_TAG,
    };
    let byteSize = 0;
    let checksumSha256 = '';

    try {
      if (params.storeBatches) {
        const streamed = await streamRawStoresDumpToOpfs(
          backupsDir,
          fileName,
          header,
          params.storeBatches
        );
        byteSize = streamed.byteSize;
        checksumSha256 = streamed.checksumSha256;
      } else {
        const jsonText = JSON.stringify({
          ...header,
          stores: sanitizeRawStoresForDump(params.stores),
        });
        await writeFileToOpfsDir(backupsDir, fileName, jsonText);
        byteSize = measureUtf8ByteLength(jsonText);
        checksumSha256 = sha256HexPure(jsonText);
      }
      const meta: VaultBackupMetadata = {
        key: fileName,
        fileName,
        kind: 'recovery_dump',
        schemaVersion: CURRENT_BACKUP_SCHEMA_VERSION,
        createdAtIso,
        createdByAppVersion: APP_SCHEMA_BUILD_TAG,
        workspaceName: 'Raw Store Dump',
        animalCount: 0,
        photoCount: 0,
        speciesCount: 0,
        byteSize,
        checksumSha256,
        source: 'opfs',
        note: `Raw IndexedDB dump (${params.sourceDbName}): ${params.reason}`,
        compressed: false,
      };
      const existing = await readVaultIndex(backupsDir);
      const nextList = await enforceVaultRetention(backupsDir, [
        meta,
        ...existing.filter((i) => i.key !== meta.key),
      ]);
      await writeVaultIndex(backupsDir, nextList);
      logDiagnosticEvent({
        level: 'warn',
        category: 'storage',
        message: `Corrective action: Saved raw IndexedDB recovery dump "${fileName}" to OPFS /backups before reset (${params.reason})`,
      });
      return meta;
    } catch (err) {
      logDiagnosticEvent({
        level: 'error',
        category: 'storage',
        message: `Failed writing OPFS recovery dump for "${params.sourceDbName}"`,
        error: err,
      });
      return null;
    }
  });
}

/**
 * Attempts a version-less `indexedDB.open(dbName)` (opening at whatever disk version exists)
 * to extract surviving object store contents into OPFS `/backups/recovery-pre-reset-*.json`
 * when a `VersionError` or `onupgradeneeded` failure happens.
 */
export async function dumpIndexedDbDatabaseToOpfs(
  dbName: string,
  reason: string
): Promise<VaultBackupMetadata | null> {
  const idb = getSafeIndexedDb();
  if (!idb) return null;

  let rescuedDb: IDBDatabase | null = null;
  let untrackDb: (() => void) | null = null;
  try {
    rescuedDb = await new Promise<IDBDatabase>((resolve, reject) => {
      let settled = false;
      const timer = setTimeout(() => {
        if (settled) return;
        settled = true;
        reject(new Error('Rescue IndexedDB open timed out'));
      }, 4000);
      try {
        const req = idb.open(dbName);
        req.onsuccess = () => {
          if (settled) {
            try {
              req.result.close();
            } catch {
              // Ignore
            }
            return;
          }
          settled = true;
          clearTimeout(timer);
          resolve(req.result);
        };
        req.onerror = () => {
          if (settled) return;
          settled = true;
          clearTimeout(timer);
          reject(req.error || new Error('Rescue IndexedDB open failed'));
        };
      } catch (openErr) {
        // Propagates IDB open error via reject when not already settled.
        if (!settled) {
          settled = true;
          clearTimeout(timer);
          reject(openErr);
        }
      }
    });

    untrackDb = trackActiveIdbConnection(rescuedDb);
    const storeNames = Array.from(rescuedDb.objectStoreNames);
    const captured: { snapshot: WorkspaceSnapshot | null } = { snapshot: null };

    const rawDumpMeta = await dumpRawRecordsToOpfsRecoveryBackup({
      sourceDbName: dbName,
      reason,
      storeBatches: readObjectStoresInBatches(rescuedDb, storeNames, captured),
    });

    if (captured.snapshot) {
      try {
        return await saveOpfsVaultBackup(captured.snapshot, {
          kind: 'recovery_dump',
          note: `Auto-dumped before reset (${dbName}): ${reason}`,
        });
      } catch {
        // The streamed raw-store dump above still protects the reset
      }
    }
    return rawDumpMeta;
  } catch (err) {
    logDiagnosticEvent({
      level: 'warn',
      category: 'storage',
      message: `Could not salvage object stores from "${dbName}" before reset`,
      error: err,
    });
    return null;
  } finally {
    untrackDb?.();
    if (rescuedDb) {
      try {
        rescuedDb.close();
      } catch {
        // Ignore
      }
    }
  }
}

export { isVersionError } from './storageProbes';

// ---------------------------------------------------------------------------
// 6. Read-Only Namespace Inspection (`/tmp`, `/backups`, `/cold`)
// ---------------------------------------------------------------------------

export interface OpfsNamespaceEntryInfo {
  name: string;
  kind: 'file' | 'directory';
  byteSize: number;
}

export interface OpfsNamespaceSummary {
  namespace: OpfsNamespace;
  exists: boolean;
  fileCount: number;
  totalBytes: number;
  entries: OpfsNamespaceEntryInfo[];
}

export interface OpfsNamespacesInspectionReport {
  supported: boolean;
  inspectedAtIso: string;
  totalFiles: number;
  totalBytes: number;
  namespaces: OpfsNamespaceSummary[];
}

/**
 * Inspects `/tmp`, `/backups`, and `/cold` OPFS namespaces read-only, reporting per-file
 * byte footprints without modifying handles or locks.
 */
export async function inspectOpfsNamespaces(): Promise<OpfsNamespacesInspectionReport> {
  const inspectedAtIso = nowIsoUtc();
  if (!isOpfsSupported()) {
    return {
      supported: false,
      inspectedAtIso,
      totalFiles: 0,
      totalBytes: 0,
      namespaces: (['tmp', 'backups', 'cold'] as OpfsNamespace[]).map((ns) => ({
        namespace: ns,
        exists: false,
        fileCount: 0,
        totalBytes: 0,
        entries: [],
      })),
    };
  }

  const targetNamespaces: OpfsNamespace[] = ['tmp', 'backups', 'cold'];
  const namespaces: OpfsNamespaceSummary[] = [];
  let totalFiles = 0;
  let totalBytes = 0;

  for (const ns of targetNamespaces) {
    const dir = await getOpfsSubdir(ns, false);
    if (!dir) {
      namespaces.push({
        namespace: ns,
        exists: false,
        fileCount: 0,
        totalBytes: 0,
        entries: [],
      });
      continue;
    }

    const rawEntries = await listDirEntries(dir).catch(() => []);
    const entries: OpfsNamespaceEntryInfo[] = [];
    let nsBytes = 0;
    let nsFileCount = 0;

    for (const item of rawEntries) {
      const kind = item.handle.kind === 'directory' ? 'directory' : 'file';
      let byteSize = 0;
      if (kind === 'file') {
        nsFileCount += 1;
        try {
          const file = await (item.handle as OpfsFileHandle).getFile();
          byteSize = Number(file.size) || 0;
        } catch {
          // Absence is the answer: unreadable file size defaults to 0.
          byteSize = 0;
        }
      }
      nsBytes += byteSize;
      entries.push({
        name: item.name,
        kind,
        byteSize,
      });
    }

    entries.sort((a, b) => b.byteSize - a.byteSize || a.name.localeCompare(b.name));
    totalFiles += nsFileCount;
    totalBytes += nsBytes;
    namespaces.push({
      namespace: ns,
      exists: true,
      fileCount: nsFileCount,
      totalBytes: nsBytes,
      entries,
    });
  }

  return {
    supported: true,
    inspectedAtIso,
    totalFiles,
    totalBytes,
    namespaces,
  };
}

registerIndexedDbOpfsDumper((dbName, reason) => dumpIndexedDbDatabaseToOpfs(dbName, reason));
