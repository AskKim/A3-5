/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: One summary of every backup the app holds - automatic monthly ones, pre-upgrade ones, cold store - with restore and export.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Unified Backup Vault & Cold store Summary Panel (`UnifiedBackupVaultPanel`).
 *
 * Consolidates OPFS `/backups` snapshots (monthly auto, pre-upgrade, pre-reset,
 * manual vault saves, and migration recovery dumps) alongside local IndexedDB
 * rolling snapshots as an automatic fallback tier. Zero pill badges.
 */

import {
  AlertTriangle,
  Archive,
  Download,
  FolderSync,
  HardDrive,
  Plus,
  RefreshCw,
  RotateCcw,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import { useRef, useState } from 'react';
import { VAULT_KIND_LABELS, VaultBackupMetadata } from '../domain/backupVault';
import { MAX_ZIP_ARCHIVE_BYTES, validateUploadFileSize } from '../domain/inputSanitization';
import {
  DeviceCapabilityTierNumber,
  getTierStoragePolicy,
} from '../domain/deviceCapability';
import { formatByteSizePure } from '../domain/imageOptimizationSpec';
import { BackupSyncStatus } from '../app/ports/localSyncChannels';
import type { OpfsPruneSyncWarning } from '../app/ports/opfsStorage';
import type { RollingBackupMeta } from '../app/ports/storageProtection';
import { ConfirmDeletePrompt } from './ConfirmDeletePrompt';
import { ModuleBadge } from './ModuleBadgeInspector';
import { importDownloadedOpfsVaultBackupAction } from '../hooks/workspaceStore/importDownloadedBackupCopy';

const ROLLING_BACKUP_KIND_LABEL = 'Backup Copy (Fallback)';
const RESTORE_REPLACES_NOTICE =
  'Restoring replaces all records on this device with the backup. It does not merge. A Backup Copy of your current workspace is saved first in Local Backups when there are records to save.';

function restoreBackupButtonName(kindLabel: string, timestampIso: string, byteSize: number): string {
  return `Restore ${kindLabel} from ${new Date(timestampIso).toLocaleString('en-US')}, ${formatByteSizePure(byteSize)}`;
}

interface UnifiedBackupVaultPanelProps {
  opfsSupported: boolean;
  opfsBackups: VaultBackupMetadata[];
  rollingBackups: RollingBackupMeta[];
  coldBundlesCount: number;
  archivedAnimalsCount: number;
  deviceTier?: DeviceCapabilityTierNumber;
  backupSyncStatus?: BackupSyncStatus | null;
  pruneSyncWarning?: OpfsPruneSyncWarning | null;
  onSaveManualVaultBackup: (note?: string) => Promise<unknown> | void;
  onRestoreOpfsBackup: (key: string) => Promise<void>;
  onDownloadOpfsBackup: (key: string) => Promise<void>;
  onDeleteOpfsBackup: (key: string) => Promise<void>;
  onRestoreRollingBackup: (key: string) => Promise<void>;
  onDeleteRollingBackup: (key: string) => Promise<void>;
  onOpenColdStoreModal: () => void;
  onConnectBackupSync?: () => Promise<unknown>;
  onReauthorizeBackupSync?: () => Promise<unknown>;
  onDisconnectBackupSync?: () => Promise<unknown>;
  onSyncVaultToSyncNow?: () => Promise<unknown>;
  onDismissPruneWarning?: () => void;
}

export function UnifiedBackupVaultPanel({
  opfsSupported,
  opfsBackups,
  rollingBackups,
  coldBundlesCount,
  archivedAnimalsCount,
  deviceTier = 5,
  backupSyncStatus = null,
  pruneSyncWarning = null,
  onSaveManualVaultBackup,
  onRestoreOpfsBackup,
  onDownloadOpfsBackup,
  onDeleteOpfsBackup,
  onRestoreRollingBackup,
  onDeleteRollingBackup,
  onOpenColdStoreModal,
  onConnectBackupSync,
  onReauthorizeBackupSync,
  onDisconnectBackupSync,
  onSyncVaultToSyncNow,
  onDismissPruneWarning,
}: UnifiedBackupVaultPanelProps) {
  const [noteInput, setNoteInput] = useState('');
  const [savingVault, setSavingVault] = useState(false);
  const [syncBusy, setSyncBusy] = useState(false);
  const [busyKey, setBusyKey] = useState<string | null>(null);
  const [confirmRestoreKey, setConfirmRestoreKey] = useState<string | null>(null);
  const [confirmDeleteKey, setConfirmDeleteKey] = useState<string | null>(null);
  const [vaultError, setVaultError] = useState<string | null>(null);
  const [openedBackup, setOpenedBackup] = useState<VaultBackupMetadata | null>(null);
  const [openingBackupFile, setOpeningBackupFile] = useState(false);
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

  const handleRestoreOpfs = async (key: string) => {
    setVaultError(null);
    setBusyKey(key);
    try {
      await onRestoreOpfsBackup(key);
      setConfirmRestoreKey(null);
    } catch (err: unknown) {
      // Surfaced to user via setVaultError.
      const rawErr = String(err);
      const v = /older version.*?v(\d+)/.exec(rawErr);
      const damaged = /could not open zip archive|vault-backup\.json|checksum|sha-256|truncat|corrupt|damaged|malformed|json|notreadable|invalid state|could not be read|unable to read|read error/i.test(rawErr);
      setVaultError(
        v
          ? `Could not restore this Backup Copy: it was written by an older version (schema v${v[1]}). If it holds an animal list, Import from a file in 2B can read it. Nothing was saved.`
          : damaged
          ? 'Could not restore this Backup Copy: the file is damaged and cannot be read. Nothing was saved. If you have another Backup Copy, pick that one.'
          : 'Could not restore this Backup Copy. Try again, or pick another backup.'
      );
    } finally {
      setBusyKey(null);
    }
  };

  const handleOpenBackupCopyFile = async (file: File | undefined) => {
    if (!file) return;
    setVaultError(null);
    const sizeCheck = validateUploadFileSize(
      file.name,
      file.size,
      MAX_ZIP_ARCHIVE_BYTES,
      'a Backup Copy'
    );
    if (!sizeCheck.ok) {
      setVaultError(`${sizeCheck.error} Nothing in your records was changed.`);
      return;
    }
    setOpeningBackupFile(true);
    try {
      const bytes = new Uint8Array(await file.arrayBuffer());
      const imported = await importDownloadedOpfsVaultBackupAction(bytes, file.name);
      setOpenedBackup(imported);
      setConfirmDeleteKey(null);
      setConfirmRestoreKey(`opfs:${imported.key}`);
    } catch (err: unknown) {
      // Surfaced to user via setVaultError.
      setVaultError(
        err instanceof Error && err.message
          ? err.message
          : 'Could not open this Backup Copy from this device. Nothing in your records were changed.'
      );
    } finally {
      setOpeningBackupFile(false);
    }
  };

  const handleRestoreRolling = async (key: string) => {
    setVaultError(null);
    setBusyKey(key);
    try {
      await onRestoreRollingBackup(key);
      setConfirmRestoreKey(null);
    } catch (err: unknown) {
      // Surfaced to user via setVaultError.
      setVaultError('Could not restore this local backup. Try again, or pick another backup.');
    } finally {
      setBusyKey(null);
    }
  };

  const shownOpfsBackups =
    openedBackup && !opfsBackups.some((backup) => backup.key === openedBackup.key)
      ? [openedBackup, ...opfsBackups]
      : opfsBackups;
  const totalEntries = shownOpfsBackups.length + rollingBackups.length;

  return (
    <div className="bvx space-y-4 border-t border-[var(--workspace-border)] pt-4">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div>
          <h3 className="text-base font-semibold text-[var(--workspace-ink)] flex items-center gap-2">
            <HardDrive className="w-4 h-4 text-[var(--workspace-sage)] shrink-0" aria-hidden="true" />
            <span>Local Backups ({totalEntries})</span>
          </h3>
          <p className="text-base text-[var(--workspace-muted)] mt-0.5">
            {opfsSupported
              ? `Kept in this browser: up to ${tierPolicy.monthlyCap} monthly, ${tierPolicy.preUpgradeCap} before an upgrade and ${tierPolicy.manualCap} manual Backup Copies, plus ${tierPolicy.rollingIdbCap} rolling Backup Copies${tierPolicy.dehydrateMirrorPhotos ? ' without full photos' : ''}.`
              : `This browser has no local file storage; up to ${tierPolicy.rollingIdbCap} IndexedDB fallback Backup Copies are kept. Download a full backup export to keep a copy off this device.`}{' '}
            Backup Copies are real backups. Keep a full backup export too.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <ModuleBadge moduleId="backup-vault" placement="inline" />
          <button
            type="button"
            onClick={onOpenColdStoreModal}
            className="min-h-[44px] px-3 py-1.5 rounded-xl border border-[var(--workspace-border)] bg-[var(--workspace-canvas)] text-base font-medium hover:bg-[var(--workspace-subtle)] inline-flex items-center gap-1.5 whitespace-nowrap"
          >
            <Archive className="w-3.5 h-3.5 text-[var(--workspace-sage)]" aria-hidden="true" />
            <span>
              Offloaded animals ({coldBundlesCount}

              {archivedAnimalsCount > 0
                ? ` · ${archivedAnimalsCount} animal${archivedAnimalsCount === 1 ? '' : 's'}`
                : ''})
            </span>
          </button>
        </div>
      </div>

      {/* Unbacked Prune / Sync-Retained Warning Alert */}
      {pruneSyncWarning && (
        <div
          role="alert"
          className="p-3 rounded-xl bg-[var(--workspace-terracotta-tint)] border border-[var(--workspace-terracotta)] text-base flex items-start justify-between gap-2.5"
        >
          <div className="flex items-start gap-2 min-w-0">
            <AlertTriangle
              className="w-4 h-4 text-[var(--workspace-terracotta)] shrink-0 mt-0.5"
              aria-hidden="true"
            />
            <div className="space-y-1">
              <div className="font-semibold text-[var(--workspace-ink)]">
                {pruneSyncWarning.retained
                  ? 'Expiring Local Backups Retained Pending Sync'
                  : 'Aging Local Backups Pruned Without Sync Copy'}
              </div>
              <p className="text-base text-[var(--workspace-muted)]">{pruneSyncWarning.message}</p>
            </div>
          </div>
          {onDismissPruneWarning && (
            <button
              type="button"
              onClick={onDismissPruneWarning}
              aria-label="Dismiss prune warning"
              className="min-h-[44px] min-w-[44px] rounded-lg hover:bg-[var(--workspace-surface)]/70 flex items-center justify-center shrink-0"
            >
              <X className="w-3.5 h-3.5" aria-hidden="true" />
            </button>
          )}
        </div>
      )}

      {/* Pre-Prune External Backup Sync Folder */}
      <div className="p-3.5 rounded-xl bg-[var(--workspace-canvas)] border border-[var(--workspace-border)] space-y-2 text-base">
        <div className="flex flex-wrap items-start justify-between gap-2">
          <div className="space-y-0.5 min-w-0 flex-1">
            <div className="font-semibold text-[var(--workspace-ink)] flex items-center gap-1.5">
              <FolderSync className="w-3.5 h-3.5 text-[var(--workspace-sage)] shrink-0" aria-hidden="true" />
              <span>Sync folder for extra backups</span>
            </div>
            <p id="vault-sync-availability-reason" className="text-base text-[var(--workspace-muted)]">
              {!opfsSupported
                ? 'Disabled: local file storage is unavailable in this browser version. Rolling backups remain saved in this browser; download Timestamped Backup (.JSON) copies manually.'
                : backupSyncStatus?.supported
                  ? backupSyncStatus.configured
                    ? `Connected: "${backupSyncStatus.folderName}" · Expiring backups copy here automatically before local cleanup.`
                    : 'Choose a folder on this device or in cloud storage. Old backups copy there before they are removed.'
                  : 'Disabled: Persistent folder access (showDirectoryPicker) is unsupported in this browser (e.g., iOS Safari or older Firefox). Export manual .JSON backups off-device regularly.'}
            </p>
            {opfsSupported && backupSyncStatus?.configured && (
              <div
                aria-live="polite"
                className="text-base font-mono text-[var(--workspace-muted)] pt-0.5"
              >
                Permission:{' '}
                <span className="text-[var(--workspace-ink)] font-semibold">
                  {backupSyncStatus.permissionState === 'granted'
                    ? 'Ready (auto-offload active)'
                    : backupSyncStatus.permissionState === 'prompt'
                      ? 'Needs re-authorization'
                      : backupSyncStatus.permissionState}
                </span>
                {backupSyncStatus.lastPushFileName && backupSyncStatus.lastPushAtIso
                  ? ` · Last synced ${backupSyncStatus.lastPushFileName} (${new Date(backupSyncStatus.lastPushAtIso).toLocaleDateString('en-US')})`
                  : ''}
                {backupSyncStatus.lastPushError ? ` · ${backupSyncStatus.lastPushError}` : ''}
              </div>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-1.5 max-w-full">
            {opfsSupported && backupSyncStatus?.supported ? (
              backupSyncStatus.configured ? (
                <>
                  {backupSyncStatus.permissionState !== 'granted' && onReauthorizeBackupSync && (
                    <button
                      type="button"
                      disabled={syncBusy}
                      onClick={async () => {
                        setSyncBusy(true);
                        try {
                          await onReauthorizeBackupSync();
                        } finally {
                          setSyncBusy(false);
                        }
                      }}
                      className="min-h-[44px] px-3 py-1 rounded-lg bg-[var(--workspace-sage)] text-[var(--workspace-on-sage)] text-base font-semibold whitespace-nowrap disabled:opacity-50"
                    >
                      Re-authorize Folder
                    </button>
                  )}
                  {onSyncVaultToSyncNow && (
                    <button
                      type="button"
                      disabled={syncBusy || opfsBackups.length === 0}
                      onClick={async () => {
                        setSyncBusy(true);
                        try {
                          await onSyncVaultToSyncNow();
                        } finally {
                          setSyncBusy(false);
                        }
                      }}
                      className="min-h-[44px] px-2.5 py-1 rounded-lg border border-[var(--workspace-border)] bg-[var(--workspace-surface)] text-base font-medium hover:bg-[var(--workspace-subtle)] inline-flex items-center gap-1 whitespace-nowrap disabled:opacity-50"
                    >
                      <RefreshCw className="w-3 h-3" aria-hidden="true" />
                      Sync Backups Now
                    </button>
                  )}
                  {onDisconnectBackupSync && (
                    <button
                      type="button"
                      disabled={syncBusy}
                      onClick={async () => {
                        setSyncBusy(true);
                        try {
                          await onDisconnectBackupSync();
                        } finally {
                          setSyncBusy(false);
                        }
                      }}
                      className="min-h-[44px] px-2.5 py-1 rounded-lg border border-[var(--workspace-border)] bg-[var(--workspace-surface)] text-base text-[var(--workspace-muted)] hover:text-[var(--workspace-ink)] whitespace-nowrap disabled:opacity-50"
                    >
                      Disconnect
                    </button>
                  )}
                </>
              ) : (
                onConnectBackupSync && (
                  <button
                    type="button"
                    disabled={syncBusy}
                    onClick={async () => {
                      setSyncBusy(true);
                      try {
                        await onConnectBackupSync();
                      } finally {
                        setSyncBusy(false);
                      }
                    }}
                    className="min-h-[44px] px-3 py-1.5 rounded-lg bg-[var(--workspace-sage)] text-[var(--workspace-on-sage)] text-base font-semibold inline-flex items-center gap-1.5 whitespace-nowrap disabled:opacity-50"
                  >
                    <FolderSync className="w-3.5 h-3.5" aria-hidden="true" />
                    Connect Backup Folder
                  </button>
                )
              )
            ) : (
              <button
                type="button"
                disabled
                aria-describedby="vault-sync-availability-reason"
                className="min-h-[44px] px-3 py-1.5 rounded-lg border border-[var(--workspace-border)] bg-[var(--workspace-surface)] text-[var(--workspace-muted)] text-base font-semibold inline-flex items-center gap-1.5 whitespace-nowrap opacity-55 cursor-not-allowed"
              >
                <FolderSync className="w-3.5 h-3.5" aria-hidden="true" />
                Connect Backup Folder
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Manual Snapshot Creation Row */}
      <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2">
        <input
          type="text"
          aria-label="Optional Backup Copy note"
          placeholder="Backup Copy label (optional)"
          value={noteInput}
          maxLength={120}
          onChange={(e) => setNoteInput(e.target.value)}
          className="flex-1 min-w-0 min-h-[44px] px-3 py-2 rounded-xl bg-[var(--workspace-canvas)] border border-[var(--workspace-border)] text-base"
        />
        <button
          type="button"
          disabled={savingVault}
          onClick={() => void handleSaveSnapshot()}
          className="min-h-[44px] max-w-full px-4 py-2 rounded-xl bg-[var(--workspace-sage)] text-[var(--workspace-on-sage)] text-base font-semibold hover:opacity-95 disabled:opacity-50 inline-flex items-center justify-center gap-1.5 sm:shrink-0"
        >
          <Plus className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
          <span>{savingVault ? 'Saving Local Backup...' : 'Save Local Backup Now'}</span>
        </button>
      </div>

      <div className="flex flex-col sm:flex-row sm:items-center gap-2">
        <input
          ref={openBackupFileRef}
          type="file"
          aria-label="Downloaded Backup Copy file"
          accept=".zip,application/zip"
          className="hidden"
          onChange={(e) => {
            const file = e.target.files?.[0];
            e.target.value = '';
            void handleOpenBackupCopyFile(file);
          }}
        />
        <button
          type="button"
          disabled={!opfsSupported || openingBackupFile}
          aria-describedby="open-backup-copy-hint"
          onClick={() => openBackupFileRef.current?.click()}
          className="min-h-[44px] max-w-full px-4 py-2 rounded-xl border border-[var(--workspace-border)] bg-[var(--workspace-surface)] text-base font-semibold hover:bg-[var(--workspace-subtle)] disabled:opacity-50 inline-flex items-center justify-center gap-1.5 whitespace-nowrap sm:shrink-0"
        >
          <Upload className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
          <span>{openingBackupFile ? 'Checking Backup Copy...' : 'Open Backup Copy from Device'}</span>
        </button>
        <p id="open-backup-copy-hint" className="text-base text-[var(--workspace-muted)]">
          Opens a downloaded Backup Copy (.zip) from this device. It checks the whole file before anything is saved.
        </p>
      </div>

      {vaultError && (
        <div
          role="alert"
          aria-live="polite"
          className="p-3 rounded-xl bg-[var(--workspace-terracotta-tint)] border border-[var(--workspace-terracotta)] text-base text-[var(--workspace-ink)]"
        >
          {vaultError}
        </div>
      )}

      {totalEntries === 0 ? (
        <div className="p-4 rounded-xl bg-[var(--workspace-canvas)] border border-[var(--workspace-border)] text-base text-[var(--workspace-muted)]">
          No local backups saved yet. Save a manual Backup Copy anytime or edit records to trigger
          automatic rolling &amp; monthly Backup Copies.
        </div>
      ) : (
        <div className="divide-y divide-[var(--workspace-border)] border border-[var(--workspace-border)] rounded-xl bg-[var(--workspace-canvas)] overflow-hidden">
          {shownOpfsBackups.map((item) => {
            const isConfirmRestore = confirmRestoreKey === `opfs:${item.key}`;
            const isConfirmDelete = confirmDeleteKey === `opfs:${item.key}`;
            const isBusy = busyKey === item.key;

            return (
              <div
                key={`opfs:${item.key}`}
                className="px-3.5 py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 text-base"
              >
                <div className="min-w-0 space-y-0.5">
                  <div className="font-medium text-[var(--workspace-ink)] flex flex-wrap items-center gap-x-1.5">
                    <span>{VAULT_KIND_LABELS[item.kind]}</span>
                    <span className="text-[var(--workspace-muted)]">·</span>
                    <span className="text-base text-[var(--workspace-muted)] tabular-nums shrink-0 sm:font-mono">
                      {new Date(item.createdAtIso).toLocaleString('en-US')}
                    </span>
                  </div>
                  <div className="text-base font-mono tabular-nums text-[var(--workspace-muted)]">
                    Local backup · v{item.schemaVersion} · {item.animalCount} animal
                    {item.animalCount === 1 ? '' : 's'} ·{' '}
                    {item.photoCount} photo{item.photoCount === 1 ? '' : 's'} ·{' '}
                    {formatByteSizePure(item.byteSize)}
                    {item.note ? ` · ${item.note}` : ''}
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-1.5 max-w-full">
                  {isConfirmRestore ? (
                    <>
                      <p className="basis-full min-w-0 max-w-full break-words text-base text-[var(--workspace-ink)]">
                        {RESTORE_REPLACES_NOTICE}
                      </p>
                      <button
                        type="button"
                        disabled={isBusy}
                        onClick={() => void handleRestoreOpfs(item.key)}
                        className="min-h-[44px] px-3 py-1.5 rounded-lg bg-[var(--workspace-terracotta-button)] text-white text-base font-semibold whitespace-nowrap disabled:opacity-50"
                      >
                        {isBusy ? 'Restoring...' : 'Confirm Restore'}
                      </button>
                      <button
                        type="button"
                        onClick={() => setConfirmRestoreKey(null)}
                        className="min-h-[44px] px-2.5 py-1.5 rounded-lg border border-[var(--workspace-border)] bg-[var(--workspace-surface)] text-base"
                      >
                        Cancel
                      </button>
                    </>
                  ) : isConfirmDelete ? (
                    <ConfirmDeletePrompt
                      message={`Delete the Backup Copy “${item.fileName}”? Your live workspace stays. This cannot be undone.`}
                      busy={isBusy}
                      onConfirm={() => {
                        setConfirmDeleteKey(null);
                        if (openedBackup?.key === item.key) setOpenedBackup(null);
                        void onDeleteOpfsBackup(item.key);
                      }}
                      onCancel={() => setConfirmDeleteKey(null)}
                    />
                  ) : (
                    <>
                      <button
                        type="button"
                        onClick={() => void onDownloadOpfsBackup(item.key)}
                        aria-label={`Download ${item.fileName}`}
                        className="min-h-[44px] px-3 py-1.5 rounded-lg border border-[var(--workspace-border)] bg-[var(--workspace-surface)] text-base font-medium hover:bg-[var(--workspace-subtle)] inline-flex items-center gap-1 whitespace-nowrap"
                      >
                        <Download className="w-3.5 h-3.5" aria-hidden="true" />
                        Download
                      </button>
                      <button
                        type="button"
                        aria-label={restoreBackupButtonName(
                          VAULT_KIND_LABELS[item.kind],
                          item.createdAtIso,
                          item.byteSize
                        )}
                        onClick={() => {
                          setConfirmDeleteKey(null);
                          setConfirmRestoreKey(`opfs:${item.key}`);
                        }}
                        className="min-h-[44px] px-3 py-1.5 rounded-lg border border-[var(--workspace-border)] bg-[var(--workspace-surface)] text-base font-medium hover:bg-[var(--workspace-subtle)] inline-flex items-center gap-1 whitespace-nowrap"
                      >
                        <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
                        Restore
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setConfirmRestoreKey(null);
                          setConfirmDeleteKey(`opfs:${item.key}`);
                        }}
                        aria-label={`Delete backup ${item.fileName}`}
                        className="min-h-[44px] min-w-[44px] px-2.5 py-1.5 rounded-lg border border-[var(--workspace-border)] bg-[var(--workspace-surface)] text-[var(--workspace-muted)] hover:text-[var(--workspace-danger)] hover:bg-[var(--workspace-subtle)] inline-flex items-center justify-center"
                      >
                        <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                      </button>
                    </>
                  )}
                </div>
              </div>
            );
          })}

          {rollingBackups.map((rb) => {
            const isConfirmRestore = confirmRestoreKey === `idb:${rb.key}`;
            const isConfirmDelete = confirmDeleteKey === `idb:${rb.key}`;
            const isBusy = busyKey === rb.key;

            return (
              <div
                key={`idb:${rb.key}`}
                className="px-3.5 py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 text-base"
              >
                <div className="min-w-0 space-y-0.5">
                  <div className="font-medium text-[var(--workspace-ink)] flex flex-wrap items-center gap-x-1.5">
                    <span>{ROLLING_BACKUP_KIND_LABEL}</span>
                    <span className="text-[var(--workspace-muted)]">·</span>
                    <span className="text-base text-[var(--workspace-muted)] tabular-nums shrink-0 sm:font-mono">
                      {new Date(rb.savedAtIso).toLocaleString('en-US')}
                    </span>
                  </div>
                  <div className="text-base font-mono tabular-nums text-[var(--workspace-muted)]">
                    IndexedDB Fallback · {rb.animalCount} animal
                    {rb.animalCount === 1 ? '' : 's'} · {rb.photoCount ?? 0} photo
                    {(rb.photoCount ?? 0) === 1 ? '' : 's'} ·{' '}
                    {rb.speciesCount} species · {formatByteSizePure(rb.byteSize)}
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-1.5 max-w-full">
                  {isConfirmRestore ? (
                    <>
                      <p className="basis-full min-w-0 max-w-full break-words text-base text-[var(--workspace-ink)]">
                        {RESTORE_REPLACES_NOTICE}
                      </p>
                      <button
                        type="button"
                        disabled={isBusy}
                        onClick={() => void handleRestoreRolling(rb.key)}
                        className="min-h-[44px] px-3 py-1.5 rounded-lg bg-[var(--workspace-terracotta-button)] text-white text-base font-semibold whitespace-nowrap disabled:opacity-50"
                      >
                        {isBusy ? 'Restoring...' : 'Confirm Restore'}
                      </button>
                      <button
                        type="button"
                        onClick={() => setConfirmRestoreKey(null)}
                        className="min-h-[44px] px-2.5 py-1.5 rounded-lg border border-[var(--workspace-border)] bg-[var(--workspace-surface)] text-base"
                      >
                        Cancel
                      </button>
                    </>
                  ) : isConfirmDelete ? (
                    <ConfirmDeletePrompt
                      message={`Delete the Backup Copy from ${new Date(rb.savedAtIso).toLocaleString('en-US')}? Your live workspace stays. This cannot be undone.`}
                      busy={isBusy}
                      onConfirm={() => {
                        setConfirmDeleteKey(null);
                        void onDeleteRollingBackup(rb.key);
                      }}
                      onCancel={() => setConfirmDeleteKey(null)}
                    />
                  ) : (
                    <>
                      <button
                        type="button"
                        aria-label={restoreBackupButtonName(
                          ROLLING_BACKUP_KIND_LABEL,
                          rb.savedAtIso,
                          rb.byteSize
                        )}
                        disabled={isBusy}
                        onClick={() => {
                          setConfirmDeleteKey(null);
                          setConfirmRestoreKey(`idb:${rb.key}`);
                        }}
                        className="min-h-[44px] px-3 py-1.5 rounded-lg border border-[var(--workspace-border)] bg-[var(--workspace-surface)] text-base font-medium hover:bg-[var(--workspace-subtle)] inline-flex items-center gap-1 whitespace-nowrap"
                      >
                        <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
                        Restore
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setConfirmRestoreKey(null);
                          setConfirmDeleteKey(`idb:${rb.key}`);
                        }}
                        aria-label={`Delete IndexedDB Backup Copy ${rb.savedAtIso}`}
                        className="min-h-[44px] min-w-[44px] px-2.5 py-1.5 rounded-lg border border-[var(--workspace-border)] bg-[var(--workspace-surface)] text-[var(--workspace-muted)] hover:text-[var(--workspace-danger)] hover:bg-[var(--workspace-subtle)] inline-flex items-center justify-center"
                      >
                        <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                      </button>
                    </>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
