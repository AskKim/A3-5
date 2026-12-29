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
  ArrowLeftRight,
  Download,
  FolderSync,
  HardDrive,
  Plus,
  RefreshCw,
  RotateCcw,
  ShieldCheck,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import { Suspense, useEffect, useMemo, useRef, useState, type ComponentProps } from 'react';
import { InlineChunkBoundary, retryableLazyNamedRoute } from '@utils/lazyRoute';
import { VAULT_KIND_LABELS, VaultBackupMetadata } from '../domain/backupVault';
import { RescueBundleLink } from './development/RescueBundlePanel';
import { MAX_ZIP_ARCHIVE_BYTES, hasZipMagic, sanitizeFileName, validateUploadFileSize } from '../domain/inputSanitization';
import { readBlobAsArrayBuffer } from '@utils/es2018Shims';
import {
  DeviceCapabilityTierNumber,
  getTierStoragePolicy,
} from '../domain/deviceCapability';
import { formatByteSizePure } from '../domain/imageOptimizationSpec';
import {
  parseIsoUtcMs,
  readDeclaredSchemaVersion,
  type WorkspaceSnapshot,
} from '../domain/models';
import { loadBackupDrillStamps, removeBackupDrillStamp, saveBackupDrillStamp } from '../domain/backupDrillStamps';
import type {
  BackupDrillSummary,
  SnapshotDiffSummary,
  StoredBackupDrillStamp,
} from '../domain/snapshotCompare';
import type { PreRestoreArchiveInspection } from '../domain/archiveInspector';
import { BackupSyncStatus } from '../app/ports/localSyncChannels';
import {
  loadOpfsVaultBackup,
  type OpfsPruneSyncWarning,
} from '../app/ports/opfsStorage';
import {
  loadRollingSnapshotBackup,
  type RollingBackupMeta,
} from '../app/ports/storageProtection';
import { ConfirmDeletePrompt } from './ConfirmDeletePrompt';
import { ModuleBadge } from './ModuleBadgeInspectorHost';
import { BackupSafetyCheckCard } from './backup/BackupSafetyCheckCard';
import { importDownloadedOpfsVaultBackupAction } from '../hooks/workspaceStore/importDownloadedBackupCopy';

// The compare dialog and the snapshot diff code it renders load only when a keeper compares or
// tests a backup copy, so they stay on that later load instead of the hub's first paint.
const BackupCompareModal = retryableLazyNamedRoute<
  ComponentProps<typeof import('./backup/BackupCompareModal')['BackupCompareModal']>
>(() => import('./backup/BackupCompareModal'), 'BackupCompareModal', 'backup compare');

const MUTED = 'text-[var(--workspace-muted)]';
const INK = 'text-[var(--workspace-ink)]';
const B = 'border-[var(--workspace-border)]';
const S = 'bg-[var(--workspace-surface)]';
const C = 'bg-[var(--workspace-canvas)]';
const H = 'hover:bg-[var(--workspace-subtle)]';
const D = 'disabled:opacity-50';
const SHARED_CLASS_1 = `min-h-[44px] px-3 py-1.5 rounded-lg border ${B} ${S} text-base font-medium ${H} inline-flex items-center gap-1 whitespace-nowrap`;
const SHARED_CLASS_2 = `min-h-[44px] min-w-[44px] px-2.5 py-1.5 rounded-lg border ${B} ${S} ${MUTED} hover:text-[var(--workspace-danger)] ${H} inline-flex items-center justify-center`;
const SHARED_CLASS_3 = `min-h-[44px] px-3 py-1.5 rounded-lg bg-[var(--workspace-terracotta-button)] text-white text-base font-semibold whitespace-nowrap ${D}`;
const SHARED_CLASS_4 = `min-h-[44px] px-2.5 py-1.5 rounded-lg border ${B} ${S} text-base`;
const SHARED_CLASS_5 = 'px-3.5 py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 text-base';
const SHARED_CLASS_6 = `basis-full min-w-0 max-w-full break-words text-base ${INK}`;
const SHARED_CLASS_7 = `font-medium ${INK} flex flex-wrap items-center gap-x-1.5`;
const SHARED_CLASS_8 = `text-base ${MUTED} tabular-nums shrink-0 sm:font-mono`;
const SHARED_CLASS_9 = 'flex flex-wrap items-center gap-1.5 max-w-full';
const SHARED_CLASS_10 = `text-base font-mono tabular-nums ${MUTED}`;
const SHARED_CLASS_11 = `text-base ${MUTED}`;
const SHARED_CLASS_12 = 'flex flex-wrap items-start justify-between gap-2';
const SHARED_TEXT_1 = 'vault-sync-availability-reason';

function fieldLengthHint(value: string, max: number): string {
  const remaining = Math.max(0, max - value.length);
  const maxLabel = max.toLocaleString('en-US');
  return remaining === 0
    ? `Field is full (${maxLabel} characters max). Extra text is not added.`
    : `${remaining.toLocaleString('en-US')} character${remaining === 1 ? '' : 's'} left (${maxLabel} max).`;
}

const ROLLING_BACKUP_KIND_LABEL = 'Backup Copy (Fallback)';
const RESTORE_REPLACES_NOTICE =
  'Restoring replaces all records on this device with the backup. It does not merge. A Backup Copy of your current workspace is saved first in Local Backups when there are records to save.';
const BACKUP_COPY_CHECK_UNREADABLE =
  'Could not read this Backup Copy. Its contents cannot be checked, so Confirm Restore is not available. Nothing in your records was changed. Pick another Backup Copy.';
const BACKUP_COPY_CHECK_WORKSPACE_LOADING =
  'Live workspace records are still loading. Wait a moment, then try again.';

interface BackupCopyRestoreCheckState {
  status: 'loading' | 'ready' | 'error';
  inspection?: PreRestoreArchiveInspection;
  message?: string;
}

function copyCountLabel(count: number, singular: string): string {
  return `${count} ${count === 1 ? singular : `${singular}s`}`;
}

function backupDeltaLabel(delta: number): string {
  if (delta === 0) return 'same number of animals';
  return delta > 0
    ? copyCountLabel(delta, 'more animal')
    : copyCountLabel(-delta, 'fewer animal');
}

function BackupCopyRestoreCheckView({
  state,
  fallbackFileName,
}: {
  state: BackupCopyRestoreCheckState;
  fallbackFileName: string;
}) {
  if (state.status === 'loading') {
    return (
      <div
        role="status"
        className={`basis-full min-w-0 p-3 rounded-xl ${C} border ${B} text-base ${MUTED}`}
      >
        Reading this Backup Copy to check what is inside...
      </div>
    );
  }
  if (state.status === 'error' || !state.inspection) {
    return (
      <div
        role="alert"
        className={`basis-full min-w-0 p-3 rounded-xl bg-[var(--workspace-terracotta-tint)] border border-[var(--workspace-terracotta)] text-base ${INK}`}
      >
        {state.message ?? BACKUP_COPY_CHECK_UNREADABLE}
      </div>
    );
  }
  const inspection = state.inspection;
  const replaceImpact = inspection.replaceImpact;
  const fileName = sanitizeFileName(inspection.fileName || fallbackFileName);
  const statCard = `p-2.5 rounded-lg ${S} border ${B} min-w-0`;

  return (
    <div
      role="region"
      aria-label="Backup Copy check"
      className={`basis-full min-w-0 p-3 rounded-xl ${C} border-2 border-[var(--workspace-sage)] text-base space-y-2.5`}
    >
      <div>
        <div className={`font-semibold ${INK} flex flex-wrap items-center gap-1.5`}>
          <ShieldCheck
            className="w-4 h-4 text-[var(--workspace-sage)] shrink-0"
            aria-hidden="true"
          />
          <span>Backup Copy check: {fileName}</span>
          <span
            className={`px-1.5 py-0.5 rounded ${S} ${MUTED} font-mono text-[10px] uppercase`}
          >
            {inspection.sourceFormat}
          </span>
        </div>
        <p className={`${SHARED_CLASS_11} mt-0.5`}>
          {inspection.workspaceName} ·{' '}
          <strong className={INK}>Replace all data on this device</strong>
        </p>
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-base">
        <div className={statCard}>
          <div className={SHARED_CLASS_11}>Animals</div>
          <div className={`font-semibold ${INK} tabular-nums break-words`}>
            {inspection.animalCount} ({inspection.activeAnimalCount} active /{' '}
            {inspection.archivedAnimalCount} archived)
          </div>
        </div>
        <div className={statCard}>
          <div className={SHARED_CLASS_11}>Photos</div>
          <div className={`font-semibold ${INK} tabular-nums break-words`}>
            {inspection.photoCount} · {formatByteSizePure(inspection.photoBytes)}
          </div>
        </div>
        <div className={statCard}>
          <div className={SHARED_CLASS_11}>Breedings / Tasks</div>
          <div className={`font-semibold ${INK} tabular-nums break-words`}>
            {inspection.breedingCount} / {inspection.taskCount}
          </div>
        </div>
        <div className={statCard}>
          <div className={SHARED_CLASS_11}>Shows</div>
          <div className={`font-semibold ${INK} tabular-nums break-words`}>
            {inspection.showCount > 0 ? inspection.showCount : 'No shows'}
          </div>
        </div>
        <div className={statCard}>
          <div className={SHARED_CLASS_11}>Record checks</div>
          <div className={`${INK} tabular-nums break-words`}>
            <div>{`Duplicate tattoos: ${inspection.duplicateTattooCount}`}</div>
            <div>{`Parent sex mismatch: ${inspection.parentSexMismatchCount}`}</div>
            <div>{`Health issues: ${inspection.healthIssueCount}`}</div>
            {inspection.healthIssueCount > 0 &&
              (inspection.healthIssueLines ?? []).length > 0 && (
                <div className={`space-y-0.5 ${SHARED_CLASS_11}`}>
                  {(inspection.healthIssueLines ?? []).slice(0, 2).map((line, idx) => (
                    <div key={`${idx}-${line}`}>· {line}</div>
                  ))}
                  {(inspection.healthIssueLines ?? []).length > 2 && (
                    <div>
                      · and {(inspection.healthIssueLines ?? []).length - 2} more
                    </div>
                  )}
                </div>
              )}
          </div>
        </div>
      </div>

      {replaceImpact && (
        <div className={`p-2.5 rounded-lg ${S} border ${B} text-base space-y-0.5`}>
          <div className={`font-semibold ${INK}`}>What replacing will change</div>
          <p className={SHARED_CLASS_6}>
            Current workspace ({copyCountLabel(replaceImpact.currentAnimalCount, 'animal')}:{' '}
            {replaceImpact.currentActiveAnimalCount} active,{' '}
            {replaceImpact.currentArchivedAnimalCount} archived) → Incoming (
            {copyCountLabel(inspection.animalCount, 'animal')}:{' '}
            {inspection.activeAnimalCount} active, {inspection.archivedAnimalCount} archived,{' '}
            {backupDeltaLabel(replaceImpact.netAnimalDelta)}).{' '}
            {replaceImpact.currentAnimalsNotInIncoming > 0 && (
              <>
                {copyCountLabel(
                  replaceImpact.currentAnimalsNotInIncoming,
                  'existing local animal'
                )}{' '}
                {replaceImpact.currentAnimalsNotInIncoming === 1 ? 'is' : 'are'} not in this
                Backup Copy.
              </>
            )}
          </p>
        </div>
      )}
    </div>
  );
}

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
  /** Current workspace snapshot, for the quiet Rescue Bundle link owned by `rescue-bundle`. */
  snapshot?: WorkspaceSnapshot;
  /** Current workspace snapshot used by the backup compare and safety check. */
  liveSnapshot?: WorkspaceSnapshot;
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
  snapshot,
  liveSnapshot,
}: UnifiedBackupVaultPanelProps) {
  const currentSnapshot = liveSnapshot ?? snapshot;
  const [noteInput, setNoteInput] = useState('');
  const [savingVault, setSavingVault] = useState(false);
  const [syncBusy, setSyncBusy] = useState(false);
  const [busyKey, setBusyKey] = useState<string | null>(null);
  const [confirmRestoreKey, setConfirmRestoreKey] = useState<string | null>(null);
  const [confirmDeleteKey, setConfirmDeleteKey] = useState<string | null>(null);
  const [vaultError, setVaultError] = useState<string | null>(null);
  const [openedBackup, setOpenedBackup] = useState<VaultBackupMetadata | null>(null);
  const [opfsRestoreChecks, setOpfsRestoreChecks] = useState<Record<string, BackupCopyRestoreCheckState>>({});
  const [openingBackupFile, setOpeningBackupFile] = useState(false);
  const [comparingKey, setComparingKey] = useState<string | null>(null);
  const [compareState, setCompareState] = useState<{
    title: string;
    subtitle: string;
    restoreTargetKey: string | null;
    diff: SnapshotDiffSummary;
    drillSummary: BackupDrillSummary | null;
    isSandbox: boolean;
  } | null>(null);
  const [drillRunning, setDrillRunning] = useState(false);
  const [drillStatusNotice, setDrillStatusNotice] = useState<string | null>(null);
  const [drillStamps, setDrillStamps] = useState<Record<string, StoredBackupDrillStamp>>(() =>
    loadBackupDrillStamps()
  );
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
    return () => {
      isMountedRef.current = false;
    };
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


  const loadOpfsRestoreCheck = async (
    key: string,
    fileName: string,
    fallbackSchemaVersion: number
  ) => {
    const rowKey = `opfs:${key}`;
    const snapshotForCheck = currentSnapshot;
    setOpfsRestoreChecks((prev) => ({ ...prev, [rowKey]: { status: 'loading' } }));
    if (!snapshotForCheck) {
      setOpfsRestoreChecks((prev) => ({
        ...prev,
        [rowKey]: { status: 'error', message: BACKUP_COPY_CHECK_WORKSPACE_LOADING },
      }));
      return;
    }
    try {
      const loaded = await loadOpfsVaultBackup(key, snapshotForCheck.settings);
      if (!isMountedRef.current) return;
      if (!loaded) {
        setOpfsRestoreChecks((prev) => ({
          ...prev,
          [rowKey]: { status: 'error', message: BACKUP_COPY_CHECK_UNREADABLE },
        }));
        return;
      }
      const { inspectSnapshotBeforeRestorePure } = await import('../domain/archiveInspector');
      if (!isMountedRef.current) return;
      const inspection = inspectSnapshotBeforeRestorePure(
        loaded.migrated.snapshot,
        snapshotForCheck,
        {
          fileName: loaded.meta?.fileName ?? fileName,
          sourceFormat: 'zip',
          schemaVersion: loaded.meta?.schemaVersion ?? fallbackSchemaVersion,
          encrypted: false,
        }
      );
      setOpfsRestoreChecks((prev) => ({
        ...prev,
        [rowKey]: { status: 'ready', inspection },
      }));
    } catch {
      // The plain unreadable-check message is the only outcome the keeper needs; raw error stays hidden.
      if (!isMountedRef.current) return;
      setOpfsRestoreChecks((prev) => ({
        ...prev,
        [rowKey]: { status: 'error', message: BACKUP_COPY_CHECK_UNREADABLE },
      }));
    }
  };

  const handleOpenBackupCopyFile = async (file: File | undefined) => {
    if (!file) return;
    setVaultError(null);
    const safeName = sanitizeFileName(file.name);
    const sizeCheck = validateUploadFileSize(
      safeName,
      file.size,
      MAX_ZIP_ARCHIVE_BYTES,
      'a backup'
    );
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
      const imported = await importDownloadedOpfsVaultBackupAction(bytes, safeName);
      setOpenedBackup(imported);
      setConfirmDeleteKey(null);
      setConfirmRestoreKey(`opfs:${imported.key}`);
      void loadOpfsRestoreCheck(imported.key, safeName, imported.schemaVersion);
    } catch (err: unknown) {
      // Surfaced to user via setVaultError.
      const rawDetail =
        err instanceof Error && err.message
          ? err.message
          : 'Could not open this Backup Copy from this device. Nothing in your records were changed.';
      const detail =
        safeName === file.name ? rawDetail : rawDetail.split(file.name).join(safeName);
      setVaultError(`${detail} Pick another Backup Copy, or try that file again.`);
    } finally {
      setOpeningBackupFile(false);
    }
  };

  const runVaultAction = async (
    key: string,
    run: (key: string) => Promise<void>,
    error: string | ((err: unknown) => string),
    done?: () => void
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
    runVaultAction(
      key,
      onRestoreOpfsBackup,
      (err) => {
        const rawErr = String(err);
        const v = /older version.*?v(\d+)/.exec(rawErr);
        const damaged = /could not open zip archive|vault-backup\.json|checksum|sha-256|truncat|corrupt|damaged|malformed|json|notreadable|invalid state|could not be read|unable to read|read error/i.test(rawErr);
        return v
          ? `Could not restore this Backup Copy: it was written by an older version (schema v${v[1]}). If it holds an animal list, Import from a file in 2B can read it. Nothing was saved.`
          : damaged
          ? 'Could not restore this Backup Copy: the file is damaged and cannot be read. Nothing was saved. If you have another Backup Copy, pick that one.'
          : 'Could not restore this Backup Copy. Try again, or pick another backup.';
      },
      () => setConfirmRestoreKey(null)
    );

  const restoreVaultRolling = (key: string) =>
    runVaultAction(
      key,
      onRestoreRollingBackup,
      'Could not restore this local backup. Try again, or pick another backup.',
      () => setConfirmRestoreKey(null)
    );

  const DELETE_VAULT_ERROR = 'Could not delete this Backup Copy. Try again.';

  const shownOpfsBackups =
    openedBackup && !opfsBackups.some((backup) => backup.key === openedBackup.key)
      ? [openedBackup, ...opfsBackups]
      : opfsBackups;
  const totalEntries = shownOpfsBackups.length + rollingBackups.length;

  const closeCompareModal = () => {
    setCompareState(null);
    const trigger = lastPreviewTriggerRef.current;
    if (trigger) {
      queueMicrotask(() => trigger.focus());
    }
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
        await import('../domain/snapshotCompare');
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
          backupKey: rowKey,
          fileName: target.item.fileName,
          snapshot: loaded.migrated.snapshot,
          schemaVersion: loaded.migrated.schemaVersion,
          migratedFromVersion: loaded.migrated.migratedFromVersion,
          checksumValid: loaded.migrated.checksumValid,
          sealState,
          checkedAtIso,
        });
        if (options.recordStamp) {
          const stamp: StoredBackupDrillStamp = {
            backupKey: rowKey,
            status: drillSummary.status,
            checkedAtIso,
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
          subtitle: `${VAULT_KIND_LABELS[target.item.kind]} · ${new Date(target.item.createdAtIso).toLocaleString('en-US')}`,
          restoreTargetKey: options.isSandbox ? null : rowKey,
          diff,
          drillSummary,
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
          backupKey: rowKey,
          fileName: `rolling-${target.item.savedAtIso}`,
          snapshot: snap,
          schemaVersion: rollingVersion,
          migratedFromVersion: rollingVersion,
          checksumValid: null,
          sealState: 'unsealed',
          checkedAtIso,
        });
        if (options.recordStamp) {
          const stamp: StoredBackupDrillStamp = {
            backupKey: rowKey,
            status: drillSummary.status,
            checkedAtIso,
            verifiedOnIso: null,
            label: 'Legacy / unsealed (not verified)',
          };
          saveBackupDrillStamp(stamp);
          setDrillStamps((prev) => ({ ...prev, [rowKey]: stamp }));
          setDrillStatusNotice(drillSummary.headline);
        }
        setCompareState({
          title: options.isSandbox ? 'Backup Sandbox Preview' : 'Compare Backup With Current Herd',
          subtitle: `${ROLLING_BACKUP_KIND_LABEL} · ${new Date(target.item.savedAtIso).toLocaleString('en-US')}`,
          restoreTargetKey: options.isSandbox ? null : rowKey,
          diff,
          drillSummary,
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
      if (isMountedRef.current) {
        setComparingKey(null);
      }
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
      if (latestOpfs) {
        await inspectBackupReadOnly(
          { source: 'opfs', item: latestOpfs },
          { isSandbox: true, recordStamp: true, triggerEl }
        );
      } else if (latestRolling) {
        await inspectBackupReadOnly(
          { source: 'idb', item: latestRolling },
          { isSandbox: true, recordStamp: true, triggerEl }
        );
      }
    } finally {
      if (isMountedRef.current) {
        setDrillRunning(false);
      }
    }
  };

  return (
    <div className={`bvx space-y-4 border-t ${B} pt-4`}>
      <div className={SHARED_CLASS_12}>
        <div>
          <h3 className={`text-base font-semibold ${INK} flex items-center gap-2`}>
            <HardDrive className="w-4 h-4 text-[var(--workspace-sage)] shrink-0" aria-hidden="true" />
            <span>Local Backups ({totalEntries})</span>
          </h3>
          <p className={`text-base ${MUTED} mt-0.5`}>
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
            className={`min-h-[44px] px-3 py-1.5 rounded-xl border ${B} ${C} text-base font-medium ${H} inline-flex items-center gap-1.5 whitespace-nowrap`}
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

      {/* Quiet Rescue Bundle link, owned by the hidden `rescue-bundle` module. */}
      {currentSnapshot && <RescueBundleLink snapshot={currentSnapshot} />}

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
              <div className={`font-semibold ${INK}`}>
                {pruneSyncWarning.retained
                  ? 'Expiring Local Backups Retained Pending Sync'
                  : 'Aging Local Backups Pruned Without Sync Copy'}
              </div>
              <p className={SHARED_CLASS_11}>{pruneSyncWarning.message}</p>
            </div>
          </div>
          {onDismissPruneWarning && (
            <button
              type="button"
              onClick={onDismissPruneWarning}
              aria-label="Dismiss prune warning"
              className={`min-h-[44px] min-w-[44px] rounded-lg hover:bg-[var(--workspace-surface)]/70 flex items-center justify-center shrink-0`}
            >
              <X className="w-3.5 h-3.5" aria-hidden="true" />
            </button>
          )}
        </div>
      )}

      {/* Pre-Prune External Backup Sync Folder */}
      <div className={`p-3.5 rounded-xl ${C} border ${B} space-y-2 text-base`}>
        <div className={SHARED_CLASS_12}>
          <div className="space-y-0.5 min-w-0 flex-1">
            <div className={`font-semibold ${INK} flex items-center gap-1.5`}>
              <FolderSync className="w-3.5 h-3.5 text-[var(--workspace-sage)] shrink-0" aria-hidden="true" />
              <span>Sync folder for extra backups</span>
            </div>
            <p id={SHARED_TEXT_1} className={SHARED_CLASS_11}>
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
                className={`text-base font-mono ${MUTED} pt-0.5`}
              >
                Permission:{' '}
                <span className={`${INK} font-semibold`}>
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

          <div className={SHARED_CLASS_9}>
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
                      className={`min-h-[44px] px-3 py-1 rounded-lg bg-[var(--workspace-sage)] text-[var(--workspace-on-sage)] text-base font-semibold whitespace-nowrap ${D}`}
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
                      className={`min-h-[44px] px-2.5 py-1 rounded-lg border ${B} ${S} text-base font-medium ${H} inline-flex items-center gap-1 whitespace-nowrap ${D}`}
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
                      className={`min-h-[44px] px-2.5 py-1 rounded-lg border ${B} ${S} text-base ${MUTED} hover:text-[var(--workspace-ink)] whitespace-nowrap ${D}`}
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
                    className={`min-h-[44px] px-3 py-1.5 rounded-lg bg-[var(--workspace-sage)] text-[var(--workspace-on-sage)] text-base font-semibold inline-flex items-center gap-1.5 whitespace-nowrap ${D}`}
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
                aria-describedby={SHARED_TEXT_1}
                className={`min-h-[44px] px-3 py-1.5 rounded-lg border ${B} ${S} ${MUTED} text-base font-semibold inline-flex items-center gap-1.5 whitespace-nowrap opacity-55 cursor-not-allowed`}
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
        <div className="flex-1 min-w-0 space-y-1">
          <input
            type="text"
            aria-label="Optional Backup Copy note"
            placeholder="Backup Copy label (optional)"
            value={noteInput}
            maxLength={120}
            onChange={(e) => setNoteInput(e.target.value)}
            className={`w-full min-h-[44px] px-3 py-2 rounded-xl ${C} border ${B} text-base`}
          />
          <p className={`text-[11px] ${MUTED} tabular-nums`}>
            {fieldLengthHint(noteInput, 120)}
          </p>
        </div>
        <button
          type="button"
          disabled={savingVault}
          onClick={() => void handleSaveSnapshot()}
          className={`min-h-[44px] max-w-full px-4 py-2 rounded-xl bg-[var(--workspace-sage)] text-[var(--workspace-on-sage)] text-base font-semibold hover:opacity-95 ${D} inline-flex items-center justify-center gap-1.5 sm:shrink-0`}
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
          className={`min-h-[44px] max-w-full px-4 py-2 rounded-xl border ${B} ${S} text-base font-semibold ${H} ${D} inline-flex items-center justify-center gap-1.5 whitespace-nowrap sm:shrink-0`}
        >
          <Upload className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
          <span>{openingBackupFile ? 'Checking Backup Copy...' : 'Open Backup Copy from Device'}</span>
        </button>
        <p id="open-backup-copy-hint" className={SHARED_CLASS_11}>
          Opens a downloaded Backup Copy (.zip) from this device. It checks the whole file before anything is saved.
        </p>
      </div>

      {totalEntries > 0 && currentSnapshot && (
        <div className="flex flex-col sm:flex-row sm:items-center gap-2">
          <button
            type="button"
            disabled={drillRunning || comparingKey !== null}
            onClick={(e) => void handleTestLatestBackup(e.currentTarget)}
            className="min-h-11 min-w-11 max-w-full px-4 py-2 rounded-xl border border-[var(--workspace-sage)] bg-[var(--workspace-sage-tint)] text-[var(--workspace-ink)] text-base font-semibold hover:opacity-95 disabled:opacity-50 inline-flex items-center justify-center gap-1.5 whitespace-nowrap sm:shrink-0"
          >
            <ShieldCheck className="w-4 h-4 text-[var(--workspace-sage)] shrink-0" aria-hidden="true" />
            <span>{drillRunning ? 'Reading backup…' : 'Test My Latest Backup'}</span>
          </button>
          <p className={SHARED_CLASS_11}>
            Runs a read-only check in memory and opens a throwaway sandbox preview. Your live herd is never changed.
          </p>
        </div>
      )}

      <BackupSafetyCheckCard vaultLastIso={latestVaultVerifiedIso} />

      {drillStatusNotice && (
        <div
          role="status"
          aria-live="polite"
          className="p-3 rounded-xl bg-[var(--workspace-canvas)] border border-[var(--workspace-border)] text-sm text-[var(--workspace-ink)]"
        >
          {drillStatusNotice}
        </div>
      )}

      {vaultError && (
        <div
          role="alert"
          className={`p-3 rounded-xl bg-[var(--workspace-terracotta-tint)] border border-[var(--workspace-terracotta)] text-base ${INK}`}
        >
          {vaultError}
        </div>
      )}

      {totalEntries === 0 ? (
        <div className={`p-4 rounded-xl ${C} border ${B} text-base ${MUTED}`}>
          No local backups saved yet. Save a manual Backup Copy anytime or edit records to trigger
          automatic rolling &amp; monthly Backup Copies.
        </div>
      ) : (
        <div className={`divide-y divide-[var(--workspace-border)] border ${B} rounded-xl ${C} overflow-hidden`}>
          {shownOpfsBackups.map((item) => {
            const rowKey = `opfs:${item.key}`;
            const isConfirmRestore = confirmRestoreKey === rowKey;
            const isConfirmDelete = confirmDeleteKey === rowKey;
            const isBusy = busyKey === item.key;
            const restoreCheck = isConfirmRestore ? opfsRestoreChecks[rowKey] : undefined;
            const hasRestoreCheck = Boolean(restoreCheck);
            const canShowConfirmRestore = !restoreCheck || restoreCheck.status === 'ready';

            return (
              <div
                key={rowKey}
                className={`${SHARED_CLASS_5}${hasRestoreCheck ? ' flex-wrap' : ''}`}
              >
                <div className="min-w-0 space-y-0.5">
                  <div className={SHARED_CLASS_7}>
                    <span>{VAULT_KIND_LABELS[item.kind]}</span>
                    <span className={`${MUTED}`}>·</span>
                    <span className={SHARED_CLASS_8}>
                      {new Date(item.createdAtIso).toLocaleString('en-US')}
                    </span>
                  </div>
                  <div className={SHARED_CLASS_10}>
                    Local backup · v{item.schemaVersion} · {item.animalCount} animal
                    {item.animalCount === 1 ? '' : 's'} ·{' '}
                    {item.photoCount} photo{item.photoCount === 1 ? '' : 's'} ·{' '}
                    {formatByteSizePure(item.byteSize)}
                    {item.note ? ` · ${item.note}` : ''}
                    {drillStamps[`opfs:${item.key}`] ? ` · ${drillStamps[`opfs:${item.key}`].label}` : ''}
                  </div>
                </div>

                <div
                  className={
                    hasRestoreCheck
                      ? 'basis-full min-w-0 flex flex-wrap items-center gap-1.5'
                      : SHARED_CLASS_9
                  }
                >
                  {isConfirmRestore ? (
                    <>
                      {restoreCheck && (
                        <BackupCopyRestoreCheckView
                          state={restoreCheck}
                          fallbackFileName={item.fileName}
                        />
                      )}
                      <p className={SHARED_CLASS_6}>
                        {RESTORE_REPLACES_NOTICE}
                      </p>
                      {canShowConfirmRestore && (
                        <button
                          type="button"
                          disabled={isBusy}
                          onClick={() => void restoreVaultOpfs(item.key)}
                          className={SHARED_CLASS_3}
                        >
                          {isBusy ? 'Restoring...' : 'Confirm Restore'}
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => setConfirmRestoreKey(null)}
                        className={SHARED_CLASS_4}
                      >
                        Cancel
                      </button>
                    </>
                  ) : isConfirmDelete ? (
                    <ConfirmDeletePrompt
                      message={`Delete the Backup Copy “${item.fileName}”? Your live workspace stays. This cannot be undone.`}
                      busy={isBusy}
                      onConfirm={() =>
                        void runVaultAction(item.key, onDeleteOpfsBackup, DELETE_VAULT_ERROR, () => {
                          setConfirmDeleteKey(null);
                          if (openedBackup?.key === item.key) setOpenedBackup(null);
                          const stampKey = `opfs:${item.key}`;
                          setOpfsRestoreChecks((prev) => {
                            if (!(stampKey in prev)) return prev;
                            const next = { ...prev };
                            delete next[stampKey];
                            return next;
                          });
                          removeBackupDrillStamp(stampKey);
                          setDrillStamps((prev) => {
                            if (!(stampKey in prev)) return prev;
                            const next = { ...prev };
                            delete next[stampKey];
                            return next;
                          });
                        })
                      }
                      onCancel={() => setConfirmDeleteKey(null)}
                    />
                  ) : (
                    <>
                      <button
                        type="button"
                        disabled={isBusy}
                        aria-busy={isBusy}
                        onClick={() => void runVaultAction(item.key, onDownloadOpfsBackup, 'Could not download this Backup Copy. Try again.')}
                        aria-label={`Download ${item.fileName}`}
                        className={SHARED_CLASS_1}
                      >
                        <Download className="w-3.5 h-3.5" aria-hidden="true" />
                        Download
                      </button>
                      <button
                        type="button"
                        disabled={comparingKey !== null}
                        onClick={(e) =>
                          void inspectBackupReadOnly(
                            { source: 'opfs', item },
                            { triggerEl: e.currentTarget }
                          )
                        }
                        aria-label={`Compare ${VAULT_KIND_LABELS[item.kind]} from ${new Date(item.createdAtIso).toLocaleString('en-US')} with current herd`}
                        className={SHARED_CLASS_1}
                      >
                        <ArrowLeftRight className="w-3.5 h-3.5" aria-hidden="true" />
                        {comparingKey === `opfs:${item.key}` ? 'Reading backup…' : 'Compare'}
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
                        className={SHARED_CLASS_1}
                      >
                        <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
                        Restore
                      </button>
                      <button
                        type="button"
                        disabled={isBusy}
                        onClick={() => {
                          setConfirmRestoreKey(null);
                          setConfirmDeleteKey(`opfs:${item.key}`);
                        }}
                        aria-label={`Delete backup ${item.fileName}`}
                        className={SHARED_CLASS_2}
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
                className={SHARED_CLASS_5}
              >
                <div className="min-w-0 space-y-0.5">
                  <div className={SHARED_CLASS_7}>
                    <span>{ROLLING_BACKUP_KIND_LABEL}</span>
                    <span className={`${MUTED}`}>·</span>
                    <span className={SHARED_CLASS_8}>
                      {new Date(rb.savedAtIso).toLocaleString('en-US')}
                    </span>
                  </div>
                  <div className={SHARED_CLASS_10}>
                    {rb.animalCount} animal
                    {rb.animalCount === 1 ? '' : 's'} · {rb.photoCount ?? 0} photo
                    {(rb.photoCount ?? 0) === 1 ? '' : 's'} ·{' '}
                    {rb.speciesCount} species · {formatByteSizePure(rb.byteSize)}
                    {drillStamps[`idb:${rb.key}`] ? ` · ${drillStamps[`idb:${rb.key}`].label}` : ''}
                  </div>
                  <p className={SHARED_CLASS_11}>
                    A Backup Copy the app keeps in this browser. You can restore it.
                  </p>
                </div>

                <div className={SHARED_CLASS_9}>
                  {isConfirmRestore ? (
                    <>
                      <p className={SHARED_CLASS_6}>
                        {RESTORE_REPLACES_NOTICE}
                      </p>
                      <button
                        type="button"
                        disabled={isBusy}
                        onClick={() => void restoreVaultRolling(rb.key)}
                        className={SHARED_CLASS_3}
                      >
                        {isBusy ? 'Restoring...' : 'Confirm Restore'}
                      </button>
                      <button
                        type="button"
                        onClick={() => setConfirmRestoreKey(null)}
                        className={SHARED_CLASS_4}
                      >
                        Cancel
                      </button>
                    </>
                  ) : isConfirmDelete ? (
                    <ConfirmDeletePrompt
                      message={`Delete the Backup Copy from ${new Date(rb.savedAtIso).toLocaleString('en-US')}? Your live workspace stays. This cannot be undone.`}
                      busy={isBusy}
                      onConfirm={() =>
                        void runVaultAction(rb.key, onDeleteRollingBackup, DELETE_VAULT_ERROR, () => {
                          setConfirmDeleteKey(null);
                          const stampKey = `idb:${rb.key}`;
                          removeBackupDrillStamp(stampKey);
                          setDrillStamps((prev) => {
                            if (!(stampKey in prev)) return prev;
                            const next = { ...prev };
                            delete next[stampKey];
                            return next;
                          });
                        })
                      }
                      onCancel={() => setConfirmDeleteKey(null)}
                    />
                  ) : (
                    <>
                      <button
                        type="button"
                        disabled={isBusy || comparingKey !== null}
                        onClick={(e) =>
                          void inspectBackupReadOnly(
                            { source: 'idb', item: rb },
                            { triggerEl: e.currentTarget }
                          )
                        }
                        aria-label={`Compare ${ROLLING_BACKUP_KIND_LABEL} from ${new Date(rb.savedAtIso).toLocaleString('en-US')} with current herd`}
                        className={SHARED_CLASS_1}
                      >
                        <ArrowLeftRight className="w-3.5 h-3.5" aria-hidden="true" />
                        {comparingKey === `idb:${rb.key}` ? 'Reading backup…' : 'Compare'}
                      </button>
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
                        className={SHARED_CLASS_1}
                      >
                        <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
                        Restore
                      </button>
                      <button
                        type="button"
                        disabled={isBusy}
                        onClick={() => {
                          setConfirmRestoreKey(null);
                          setConfirmDeleteKey(`idb:${rb.key}`);
                        }}
                        aria-label={`Delete Backup Copy ${rb.savedAtIso}`}
                        className={SHARED_CLASS_2}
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

      {compareState && (
        <InlineChunkBoundary label="the backup compare dialog">
          <Suspense fallback={null}>
            <BackupCompareModal
              title={compareState.title}
              subtitle={compareState.subtitle}
              diff={compareState.diff}
              drillSummary={compareState.drillSummary}
              isSandbox={compareState.isSandbox}
              onClose={closeCompareModal}
              onProceedToRestore={
                compareState.restoreTargetKey
                  ? () => {
                      const key = compareState.restoreTargetKey;
                      setCompareState(null);
                      if (key) {
                        setConfirmDeleteKey(null);
                        setConfirmRestoreKey(key);
                      }
                    }
                  : undefined
              }
            />
          </Suspense>
        </InlineChunkBoundary>
      )}
    </div>
  );
}
