/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Keeps the list of saved local backups in the browser's backup folder, saves and restores them, rolls old ones off by device limits and cleans up empty leftover files.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * OPFS vault index and lifecycle: `readVaultIndex`/`writeVaultIndex`, `enforceVaultRetention` with an optional pre-prune offload handler, `sweepOrphanedZeroByteVaultFilesOnBoot`, `saveOpfsVaultBackup` and `importOpfsVaultBackup`, all under the `backups` namespace lock.
 */

import type { VaultBackupKind, VaultBackupMetadata } from '../../domain/backupVault';
import { getTierStoragePolicy, TierStoragePolicy } from '../../domain/deviceCapability';
import {
  APP_SCHEMA_BUILD_TAG,
  WorkspaceSnapshot,
  CURRENT_BACKUP_SCHEMA_VERSION,
  generateUuid,
  nowIsoUtc,
} from '../../domain/models';
import { utf8StringToBytes } from '@engine/binaryEncoding';
import { createSha256Stream, sha256HexPure } from '@engine/primitives/crypto';
import { openOpfsFileChunkWriter } from '@engine/storage/opfsStream';
import { logDiagnosticEvent } from '../crashLogger';
import { pushBackupPayloadToSyncFolder } from '../localSyncChannels';
import { detectCurrentDeviceCapability } from '../deviceCapabilityDetector';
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
} from '../opfsTempStream';
import {
  getSafeIndexedDb,
  getSafeLocalStorage,
  registerIndexedDbOpfsDumper,
  trackActiveIdbConnection,
  trackActiveIdbTransaction,
} from '../storageProbes';
import {
  clearStorageFullKnown,
  isQuotaExceededError,
  reportStorageWriteFailure,
} from '../storageProtection';
import { scopeStorageKey } from '../storageNamespace';


import { compactStamp, isValidIsoDateString, compareCreatedAtIsoDesc } from './shared';
import { reportLostOpfsRead, resolveEffectiveStoragePolicy, withOpfsNamespaceLock } from './namespaceLock';
import { OpfsPruneSyncWarning, recordOpfsPruneSyncWarning } from './pruneWarning';
const VAULT_INDEX_FILE = 'vault-index.json';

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
  const { extractVaultJsonTextFromPayload, isZipMagicBytes } = await import('../../domain/backupVault');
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

    const backupVault = await import('../../domain/backupVault');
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

