/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: State and actions for the Local Backups panel.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Moved verbatim out of `UnifiedBackupVaultPanel`; keeps the state cluster, draft/file open,
 * restore, delete, compare and latest-backup test handlers and returns the panel model.
 */
import { useEffect, useMemo, useRef, useState } from 'react';
import { VAULT_KIND_LABELS, verifyDownloadedVaultBackupZip, type VaultBackupMetadata } from '../../domain/backupVault';
import { MAX_ZIP_ARCHIVE_BYTES, hasZipMagic, sanitizeFileName, validateUploadFileSize } from '../../domain/inputSanitization';
import { readBlobAsArrayBuffer } from '@utils/es2018Shims';
import { getTierStoragePolicy } from '../../domain/deviceCapability';
import { parseIsoUtcMs, readDeclaredSchemaVersion } from '../../domain/models';
import { formatLocalDateTime } from '../../domain/localeFormatter';
import { loadBackupDrillStamps, saveBackupDrillStamp } from '../../domain/backupDrillStamps';
import type { StoredBackupDrillStamp } from '../../domain/snapshotCompare';
import { inspectSnapshotBeforeRestorePure } from '../../domain/archiveInspector';
import { loadOpfsVaultBackup } from '../../app/ports/opfsStorage';
import { loadRollingSnapshotBackup, type RollingBackupMeta } from '../../app/ports/storageProtection';
import { importDownloadedOpfsVaultBackupAction } from '../../hooks/workspaceStore/importDownloadedBackupCopy';
import {
  ROLLING_BACKUP_KIND_LABEL, type BackupCompareState, type OpenedBackup, type UnifiedBackupVaultPanelProps,
} from './shared';
export function useUnifiedBackupVaultController({
  opfsSupported, opfsBackups, rollingBackups, coldBundlesCount, archivedAnimalsCount,
  deviceTier = 5, backupSyncStatus = null, pruneSyncWarning = null, onSaveManualVaultBackup,
  onRestoreOpfsBackup, onDownloadOpfsBackup, onDeleteOpfsBackup, onRestoreRollingBackup,
  onDeleteRollingBackup, onOpenColdStoreModal, onConnectBackupSync, onReauthorizeBackupSync,
  onDisconnectBackupSync, onSyncVaultToSyncNow, onDismissPruneWarning, snapshot, liveSnapshot,
}: UnifiedBackupVaultPanelProps) {
  const currentSnapshot = liveSnapshot ?? snapshot;
  const [noteInput, setNoteInput] = useState(''); const [savingVault, setSavingVault] = useState(false);
  const [syncBusy, setSyncBusy] = useState(false); const [busyKey, setBusyKey] = useState<string | null>(null);
  const [confirmRestoreKey, setConfirmRestoreKey] = useState<string | null>(null);
  const [confirmDeleteKey, setConfirmDeleteKey] = useState<string | null>(null); const [vaultError, setVaultError] = useState<string | null>(null);
  const [openedBackup, setOpenedBackup] = useState<OpenedBackup | null>(null);
  const [openingBackupFile, setOpeningBackupFile] = useState(false); const [comparingKey, setComparingKey] = useState<string | null>(null);
  const [compareState, setCompareState] = useState<BackupCompareState | null>(null); const [drillRunning, setDrillRunning] = useState(false);
  const [drillStatusNotice, setDrillStatusNotice] = useState<string | null>(null);
  const [drillStamps, setDrillStamps] = useState<Record<string, StoredBackupDrillStamp>>(() => loadBackupDrillStamps());
  const latestVaultVerifiedIso = useMemo(() => {
    let best: string | null = null;
    for (const stamp of Object.values(drillStamps)) {
      const raw = typeof stamp?.verifiedOnIso === 'string' ? stamp.verifiedOnIso.trim() : '';
      const match = /^(\d{4}-\d{2}-\d{2})/.exec(raw);
      if (!match || parseIsoUtcMs(match[1]) === null) continue;
      const ymd = match[1];
      if (!best || ymd > best) best = ymd;
    }
    return best;
  }, [drillStamps]);
  const lastPreviewTriggerRef = useRef<HTMLButtonElement | null>(null);
  const isMountedRef = useRef(true);
  useEffect(() => {
    isMountedRef.current = true;
    return () => { isMountedRef.current = false; };
  }, []);
  const openBackupFileRef = useRef<HTMLInputElement | null>(null);
  const tierPolicy = getTierStoragePolicy(deviceTier);
  const handleSaveSnapshot = async () => {
    setVaultError(null);
    setSavingVault(true);
    try {
      await onSaveManualVaultBackup(noteInput.trim() || undefined);
      setNoteInput('');
    } catch (err: unknown) {
      // Surfaced to user via setVaultError.
      setVaultError('Could not save this Backup Copy. Try again.');
    } finally {
      setSavingVault(false);
    }
  };
  const handleOpenBackupCopyFile = async (file: File | undefined) => {
    if (!file) return;
    setVaultError(null);
    const safeName = sanitizeFileName(file.name);
    const sizeCheck = validateUploadFileSize(safeName, file.size, MAX_ZIP_ARCHIVE_BYTES, 'a backup');
    if (!sizeCheck.ok) {
      setVaultError(`${sizeCheck.error} Nothing in your records was changed.`);
      return;
    }
    setOpeningBackupFile(true);
    try {
      const head = new Uint8Array(await readBlobAsArrayBuffer(file.slice(0, 64)));
      if (!safeName.toLowerCase().endsWith('.zip') || !hasZipMagic(head)) {
        setVaultError(
          `File "${safeName}" is not a valid Backup Copy .ZIP file. Pick another Backup Copy .ZIP file with Open Backup Copy from Device. Nothing in your records were changed.`
        );
        return;
      }
      const bytes = new Uint8Array(await readBlobAsArrayBuffer(file));
      if (!opfsSupported) {
        if (!currentSnapshot) throw Error();
        const inspection = inspectSnapshotBeforeRestorePure(
          verifyDownloadedVaultBackupZip(bytes, safeName, currentSnapshot.settings).migrated.snapshot,
          currentSnapshot
        );
        setDrillStatusNotice(`Backup Copy preview: ${inspection.workspaceName} · ${inspection.animalCount} animals. Nothing saved.`);
        return;
      }
      const imported = await importDownloadedOpfsVaultBackupAction(bytes, safeName);
      try {
        if (!currentSnapshot) throw Error();
        const loaded = await loadOpfsVaultBackup(imported.key, currentSnapshot.settings);
        if (!loaded) throw Error();
        const inspection = inspectSnapshotBeforeRestorePure(
          loaded.migrated.snapshot,
          currentSnapshot,
          { fileName: loaded.meta?.fileName ?? safeName }
        );
        setOpenedBackup({ ...imported, inspection });
        setConfirmDeleteKey(null);
        setConfirmRestoreKey(`opfs:${imported.key}`);
      } catch {
        // The outer catch gives the plain open-failure sentence; raw read details stay hidden.
        throw new Error();
      }
    } catch (err: unknown) {
      // Surfaced to user via setVaultError.
      const rawDetail =
        err instanceof Error && err.message
          ? err.message
          : 'Could not open this Backup Copy from this device. Nothing in your records were changed.';
      const detail = safeName === file.name ? rawDetail : rawDetail.split(file.name).join(safeName);
      setVaultError(`${detail} Pick another Backup Copy, or try that file again.`);
    } finally {
      setOpeningBackupFile(false);
    }
  };
  const runVaultAction = async (
    key: string, run: (key: string) => Promise<void>,
    error: string | ((err: unknown) => string), done?: () => void
  ) => {
    if (busyKey) return;
    setVaultError(null);
    setBusyKey(key);
    try {
      await run(key);
      done?.();
    } catch (err: unknown) {
      // Surfaced to user via setVaultError; the panel and any delete prompt stay open.
      setVaultError(typeof error === 'string' ? error : error(err));
    } finally {
      setBusyKey(null);
    }
  };
  const restoreVaultOpfs = (key: string) =>
    runVaultAction(key, onRestoreOpfsBackup, (err) => {
      const rawErr = String(err);
      const v = /older version.*?v(\d+)/.exec(rawErr);
      const newer = /newer version/i.test(rawErr);
      const damaged = /could not open zip archive|vault-backup\.json|checksum|sha-256|truncat|corrupt|damaged|malformed|json|notreadable|invalid state|could not be read|unable to read|read error/i.test(rawErr);
      return v
        ? `Could not restore this Backup Copy: it was written by an older version (schema v${v[1]}). If it holds an animal list, Import from a file in 2B can read it. Nothing was saved.`
        : newer
        ? 'Could not restore this Backup Copy: it was made by a newer version of the app. Update the app first. Nothing was saved.'
        : damaged
        ? 'Could not restore this Backup Copy: the file is damaged and cannot be read. Nothing was saved. If you have another Backup Copy, pick that one.'
        : 'Could not restore this Backup Copy. Try again, or pick another backup.';
    }, () => setConfirmRestoreKey(null));
  const restoreVaultRolling = (key: string) =>
    runVaultAction(key, onRestoreRollingBackup, 'Could not restore this local backup. Try again, or pick another backup.', () => setConfirmRestoreKey(null));
  const shownOpfsBackups =
    openedBackup && !opfsBackups.some((backup) => backup.key === openedBackup.key) ? [openedBackup, ...opfsBackups] : opfsBackups;
  const totalEntries = shownOpfsBackups.length + rollingBackups.length;
  const closeCompareModal = () => {
    setCompareState(null);
    const trigger = lastPreviewTriggerRef.current;
    if (trigger) queueMicrotask(() => trigger.focus());
  };
  const inspectBackupReadOnly = async (
    target:
      | { source: 'opfs'; item: VaultBackupMetadata }
      | { source: 'idb'; item: RollingBackupMeta },
    options: { isSandbox?: boolean; recordStamp?: boolean; triggerEl?: HTMLButtonElement | null } = {}
  ) => {
    if (!currentSnapshot) {
      setVaultError('Live workspace records are still loading. Wait a moment and try Compare again.');
      return;
    }
    const rowKey = `${target.source}:${target.item.key}`;
    lastPreviewTriggerRef.current = options.triggerEl ?? null;
    setVaultError(null);
    setComparingKey(rowKey);
    try {
      const { buildBackupHealthDrillSummary, compareWorkspaceSnapshots, formatShortDrillDate } =
        await import('../../domain/snapshotCompare');
      const checkedAtIso = new Date().toISOString();
      if (target.source === 'opfs') {
        const loaded = await loadOpfsVaultBackup(target.item.key, currentSnapshot.settings);
        if (!isMountedRef.current) return;
        if (!loaded) {
          setVaultError('Could not read that Backup Copy from local storage. Nothing was changed.');
          return;
        }
        const sealState =
          loaded.migrated.checksumValid === true
            ? 'sealed'
            : loaded.migrated.checksumValid === false
              ? 'mismatch'
              : 'unsealed';
        const diff = compareWorkspaceSnapshots(currentSnapshot, loaded.migrated.snapshot);
        const drillSummary = buildBackupHealthDrillSummary({
          backupKey: rowKey, fileName: target.item.fileName, snapshot: loaded.migrated.snapshot,
          schemaVersion: loaded.migrated.schemaVersion, migratedFromVersion: loaded.migrated.migratedFromVersion,
          checksumValid: loaded.migrated.checksumValid, sealState, checkedAtIso,
        });
        if (options.recordStamp) {
          const stamp: StoredBackupDrillStamp = {
            backupKey: rowKey, status: drillSummary.status, checkedAtIso,
            verifiedOnIso: drillSummary.verifiedOnIso,
            label:
              drillSummary.status === 'verified'
                ? `Verified OK on ${formatShortDrillDate(checkedAtIso)}`
                : drillSummary.status === 'mismatch'
                  ? 'Check failed — damaged backup'
                  : 'Legacy / unsealed (not verified)',
          };
          saveBackupDrillStamp(stamp);
          setDrillStamps((prev) => ({ ...prev, [rowKey]: stamp }));
          setDrillStatusNotice(drillSummary.headline);
        }
        setCompareState({
          title: options.isSandbox ? 'Backup Sandbox Preview' : 'Compare Backup With Current Herd',
          subtitle: `${VAULT_KIND_LABELS[target.item.kind]} · ${formatLocalDateTime(target.item.createdAtIso)}`,
          restoreTargetKey: options.isSandbox ? null : rowKey, diff, drillSummary,
          isSandbox: Boolean(options.isSandbox),
        });
      } else {
        const snap = await loadRollingSnapshotBackup(target.item.key);
        if (!isMountedRef.current) return;
        if (!snap) {
          setVaultError('Could not read that Backup Copy. Nothing was changed.');
          return;
        }
        const diff = compareWorkspaceSnapshots(currentSnapshot, snap);
        const rollingVersion = readDeclaredSchemaVersion(snap, { legacyVersionField: true }) ?? 1;
        const drillSummary = buildBackupHealthDrillSummary({
          backupKey: rowKey, fileName: `rolling-${target.item.savedAtIso}`, snapshot: snap,
          schemaVersion: rollingVersion, migratedFromVersion: rollingVersion, checksumValid: null,
          sealState: 'unsealed', checkedAtIso,
        });
        if (options.recordStamp) {
          const stamp: StoredBackupDrillStamp = {
            backupKey: rowKey, status: drillSummary.status, checkedAtIso, verifiedOnIso: null,
            label: 'Legacy / unsealed (not verified)',
          };
          saveBackupDrillStamp(stamp);
          setDrillStamps((prev) => ({ ...prev, [rowKey]: stamp }));
          setDrillStatusNotice(drillSummary.headline);
        }
        setCompareState({
          title: options.isSandbox ? 'Backup Sandbox Preview' : 'Compare Backup With Current Herd',
          subtitle: `${ROLLING_BACKUP_KIND_LABEL} · ${formatLocalDateTime(target.item.savedAtIso)}`,
          restoreTargetKey: options.isSandbox ? null : rowKey, diff, drillSummary,
          isSandbox: Boolean(options.isSandbox),
        });
      }
    } catch (err: unknown) {
      // The failure is shown to the user in this panel's error message.
      if (!isMountedRef.current) return;
      setVaultError(
        err instanceof Error && err.message
          ? `Could not compare this backup: ${err.message} Nothing in your records was changed.`
          : 'Could not read that backup for comparison. It may be damaged or written by a newer version. Nothing in your records was changed.'
      );
    } finally {
      if (isMountedRef.current) setComparingKey(null);
    }
  };
  const handleTestLatestBackup = async (triggerEl: HTMLButtonElement | null) => {
    const latestOpfs = shownOpfsBackups[0];
    const latestRolling = rollingBackups[0];
    if (!latestOpfs && !latestRolling) {
      setVaultError('No saved backups yet to test. Save a local backup first.');
      return;
    }
    setDrillRunning(true);
    setDrillStatusNotice(null);
    try {
      if (latestOpfs) await inspectBackupReadOnly({ source: 'opfs', item: latestOpfs }, { isSandbox: true, recordStamp: true, triggerEl });
      else if (latestRolling) await inspectBackupReadOnly({ source: 'idb', item: latestRolling }, { isSandbox: true, recordStamp: true, triggerEl });
    } finally {
      if (isMountedRef.current) setDrillRunning(false);
    }
  };
  return [
    opfsSupported, opfsBackups, rollingBackups, coldBundlesCount, archivedAnimalsCount,
    backupSyncStatus, pruneSyncWarning, onOpenColdStoreModal, onDismissPruneWarning,
    onConnectBackupSync, onReauthorizeBackupSync, onDisconnectBackupSync, onSyncVaultToSyncNow,
    onDeleteOpfsBackup, onDeleteRollingBackup, onDownloadOpfsBackup, currentSnapshot,
    noteInput, setNoteInput, savingVault, syncBusy, setSyncBusy, busyKey,
    confirmRestoreKey, setConfirmRestoreKey, confirmDeleteKey, setConfirmDeleteKey,
    vaultError, openedBackup, setOpenedBackup, openingBackupFile, comparingKey,
    compareState, setCompareState, drillRunning, drillStatusNotice, drillStamps, setDrillStamps,
    latestVaultVerifiedIso, openBackupFileRef, tierPolicy, shownOpfsBackups, totalEntries,
    handleSaveSnapshot, handleOpenBackupCopyFile, runVaultAction, restoreVaultOpfs,
    restoreVaultRolling, closeCompareModal, inspectBackupReadOnly, handleTestLatestBackup,
  ] as const;
}
export type UnifiedBackupVaultModel = ReturnType<typeof useUnifiedBackupVaultController>;
