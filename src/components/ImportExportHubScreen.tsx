/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: One place for backups, imports, device-to-device sync and exports.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Consolidated Import/Export Hub Screen (`ImportExportHubScreen`).
 *
 * Unifies backup, import, multi-worker local sync, and non-native export workflows
 * into three distinct, mobile-responsive workspaces:
 * 1. System Backup — redundant local OPFS/IDB vault snapshots, off-app sync folder,
 *    pre-upgrade verification, and downloadable full/records-only archives (.ZIP/.JSON/.SQLITE).
 * 2. Imports — Native system restore/merge and zero-cloud peer delta sync first,
 *    followed by external format importers (HerdBoss, CSV, JSON).
 * 3. Exporters — Extensible registry of non-native format exporters (.CSV, formal pedigree .HTM,
 *    Printable Binder .HTM, Normalized Report DTO .JSON, .ICS Calendar) ready
 *    for future external platform schemas.
 */

import { Suspense, useEffect, useId, useMemo, useRef, useState } from 'react';
import type { PreRestoreArchiveInspection } from '../domain/archiveInspector';
import type { ImportSummaryLine } from '../domain/importedAnimalCompleteness';
import {
  getHeavyZipExportGate,
  getTierStoragePolicy,
} from '../domain/deviceCapability';
import { BUILTIN_NON_NATIVE_EXPORTERS } from '../domain/exporters/registry';
import type { ConflictSelectionMap } from '../domain/importers/conflictResolver';
import type {
  PlatformImportApplySummary,
  PlatformImportPreview,
} from '../domain/importers/importerTypes';
import {
  AnimalPhoto,
  BreedingRecord,
  WorkspaceSnapshot,
  WorkspaceSettings,
} from '../domain/models';
import type { SyncOperation } from '../domain/syncOutbox';
import { getIncomingFilePort } from '../app/ports/incomingFile';
import {
  IncomingFileTriageDialog,
  type IncomingTriageKind,
} from './incoming/IncomingFileTriageDialog';

/** The three shapes a handed-off file falls into, from its name alone; the port has checked bytes. */
function incomingTriageKindForFile(name: string): IncomingTriageKind {
  const lower = name.toLowerCase();
  if (lower.endsWith('.sqlite') || lower.endsWith('.sqlite3') || lower.endsWith('.db')) {
    return 'sqlite';
  }
  if (lower.endsWith('.json') || lower.endsWith('.zip') || lower.endsWith('.pedigree')) {
    return 'backup';
  }
  return 'table';
}
import {
  detectCurrentBrowserCompatibility,
  DeviceCapabilityController,
} from '../app/ports/deviceCapabilityDetector';
// Development only: the panel reads `?devHarness=1`, so it stays in its own chunk and a normal
// Production visit never downloads it.
import { InlineChunkBoundary, retryableLazy } from '@utils/lazyRoute';
const SyncConflictHarnessPanel = retryableLazy<
  React.ComponentProps<typeof import('./SyncConflictHarnessPanel')['SyncConflictHarnessPanel']>
>(() =>
  import('./SyncConflictHarnessPanel').then((mod) => ({ default: mod.SyncConflictHarnessPanel }))
);
import { supportsDirectoryPicker } from '../app/ports/localSyncChannels';
import { usePlatformBridge } from '@app/PlatformBridgeContext';
import { supportsPassphraseCrypto } from '../app/ports/passphraseCrypto';
import { useAsyncKeyedLock, useAsyncSubmitLock } from '@utils/useAsyncSubmitLock';
import { ExportersSection } from './importExport/ExportersSection';
import { useImportExportHub } from './importExport/useImportExportHub';
import { isAppRouteEnabled } from '@app/ModuleHider';
import { HubHeader } from './hub/HubHeader';
import { HubSyncPanel } from './hub/HubSyncPanel';
import { HubBackupPanel } from './hub/HubBackupPanel';
import { HubImportsPanel } from './hub/HubImportsPanel';
import { RestoreResultCard } from './hub/RestoreResultCard';
import { ColdStoreModal } from './ColdStoreModal';
import { CalendarImportModal } from './CalendarImportModal';
import type { WorkspaceStore } from '../hooks/workspaceStore/storeFacades';
import { normalizeCalendarImportSettings } from '../domain/calendarImportSettings';
import { SampleDataNudges } from './SampleDataNudges';
import { AnimalSubsetExportPanel } from './AnimalSubsetExportPanel';
import {
  useImportExportHubScreenState,
  type ImportExportHubSection,
} from './importExport/useImportExportHubScreenState';

export type { ImportExportHubSection };

/** Shared lock key for the bulk conflict-resolve buttons (never a real conflict id). */
const BULK_RESOLVE_LOCK_KEY = '__bulk_conflict_resolve__';

/**
 * The module that owns each external exporter. One module per logical format family, so hiding a
 * half-finished format drops only its card instead of the whole document group.
 */
const EXPORTER_MODULE_IDS: Readonly<Record<string, string>> = Object.freeze({
  'clean-csv': 'csv-exporter',
  'registry-worksheet-csv': 'csv-exporter',
  'kindling-records-csv': 'csv-exporter',
  'tasks-csv': 'csv-exporter',
  'handover-pack': 'csv-exporter',
  'single-animal-transfer-file': 'csv-exporter',
  'herdboss-transfer-bundle': 'herdboss',
  'evans-xml': 'evans',
  'formal-pedigree-htm': 'pedigree-print',
  'shareable-pedigree-card': 'pedigree-cards',
  'breeder-showcase-html': 'pedigree-cards',
  'binder-htm': 'binder',
  'pdf-report-dto-json': 'reports',
  'calendar-ics': 'ics-calendar',
});

/**
 * Registered external importers, in the order the panel offers them. HerdBoss imports and exports
 * the same transfer tables, so both directions sit behind its one module; the spreadsheet/JSON
 * importer ships separately so it can be hidden on its own. The Evans XML export sits behind its
 * own hidden module (`evans`): the picker offers it only while that module is on, so the keeper
 * build shows the entry to nobody until a real Evans XML export proves the import.
 */
const IMPORTER_MODULE_FLAGS: ReadonlyArray<{ importerId: string; moduleId: string }> = Object.freeze([
  { importerId: 'herdboss', moduleId: 'herdboss' },
  { importerId: 'universal-pedigree', moduleId: 'csv-importer' },
  { importerId: 'evans-xml', moduleId: 'evans' },
]);

interface ImportExportHubScreenProps {
  snapshot: WorkspaceSnapshot;
  engineName: string;
  activeSpeciesName: string;
  deviceId: string;
  initialSection?: ImportExportHubSection;
  onConsumedInitialSection?: () => void;
  onOpenSettings: () => void;
  onOpenReports?: () => void;
  onOpen?: (animalId: string) => void;
  recordBackupExport: (
    format: 'zip' | 'sqlite' | 'json',
    fileName?: string
  ) => Promise<void> | void;
  onUpdateSettings: (patch: Partial<WorkspaceSettings>, options?: { silent?: boolean }) => void;
  onApplyPlatformImport: (
    preview: PlatformImportPreview,
    optimizedPhotos?: AnimalPhoto[],
    conflictSelections?: ConflictSelectionMap
  ) => Promise<PlatformImportApplySummary | void>;
  onRollbackImportBatch?: (batchId: string) => Promise<{
    ok: boolean;
    removedCount: number;
    keptBecauseReferenced: Array<{ id: string; name: string; reason: string }>;
    alreadyUndone?: boolean;
    error?: string;
  }>;
  /** Resolves with the import summary lines, when the import produced them. */
  onImportJson: (jsonText: string, mode: 'merge' | 'replace') => Promise<ImportSummaryLine[] | undefined>;
  onImportBackupArchive: (
    bytes: Uint8Array,
    fileName: string,
    mode: 'merge' | 'replace'
  ) => Promise<ImportSummaryLine[] | undefined>;
  onImportDeltaOperations: (ops: SyncOperation[]) => Promise<void>;
  onBuildLocalDeltaJson: () => { filename: string; content: string; markExported?: () => void };
  onExportSqliteBytes: () => Promise<Uint8Array | null>;
  onInspectSqliteRestoreBytes?: (
    bytes: Uint8Array,
    fileName?: string
  ) => Promise<PreRestoreArchiveInspection>;
  onImportSqliteBytes: (bytes: Uint8Array) => Promise<void>;
  deviceCapability?: DeviceCapabilityController;
  onHydrateSnapshotForExport?: (
    targetSnapshot?: WorkspaceSnapshot,
    filterSpecies?: string
  ) => Promise<WorkspaceSnapshot>;
  onDownloadOpfsVaultBackup?: (key: string) => Promise<void>;
  onDeleteRollingBackup?: (key: string) => Promise<void>;
  onRestoreColdStoreBundle?: (
    coldKey: string,
    options?: { restoreToActiveStatus?: boolean; deleteColdBundleAfterRestore?: boolean }
  ) => Promise<void>;
  onDownloadColdStoreBundle?: (coldKey: string) => Promise<void>;
  onDeleteColdStoreBundle?: (coldKey: string) => Promise<void>;
  /** Removes every sample animal; offered by the pre-export nudge, never required to export. */
  onRemoveAllSampleData?: (() => void | Promise<void>) | undefined;
  /**
   * Saves an animal the calendar title names. With `writeCalendarBreeding` below, the hub's calendar
   * review writes what the keeper confirmed; without either, that review stays read-only.
   */
  saveCalendarAnimal?: WorkspaceStore['saveAnimal'] | undefined;
  /** The store's breeding cascade, so a confirmed row lands as a breeding record. */
  writeCalendarBreeding?: WorkspaceStore['logBreedingWithCascade'] | undefined;
  /** The store's task delete, for the review's Clear outdated tasks button. */
  deleteCalendarTask?: WorkspaceStore['deleteTask'] | undefined;
  /** The store's batch task delete, so a long clear runs in one write. */
  deleteCalendarTasks?: WorkspaceStore['deleteTasks'] | undefined;
  /** The store's task save, for the Tidy step's four-month reminder chore. */
  saveTask?: WorkspaceStore['saveTask'] | undefined;
  /** The store's batch task delete, for the Tidy step's old finished chores. */
  deleteTasks?: WorkspaceStore['deleteTasks'] | undefined;
  /** Saves imported breeding/litter rows from the Litter Records CSV card. */
  onSaveImportedBreedings?: ((records: BreedingRecord[]) => Promise<void>) | undefined;
}

export function ImportExportHubScreen({
  snapshot,
  engineName,
  activeSpeciesName,
  deviceId,
  initialSection = 'all',
  onConsumedInitialSection,
  onOpenSettings,
  onOpenReports,
  onOpen,
  recordBackupExport,
  onUpdateSettings,
  onApplyPlatformImport,
  onRollbackImportBatch,
  onImportJson,
  onImportBackupArchive,
  onImportDeltaOperations,
  onBuildLocalDeltaJson,
  onExportSqliteBytes,
  onInspectSqliteRestoreBytes,
  onImportSqliteBytes,
  deviceCapability,
  onHydrateSnapshotForExport,
  onDownloadOpfsVaultBackup,
  onDeleteRollingBackup,
  onRestoreColdStoreBundle,
  onDownloadColdStoreBundle,
  onDeleteColdStoreBundle,
  onRemoveAllSampleData,
  saveCalendarAnimal,
  writeCalendarBreeding,
  deleteCalendarTask,
  deleteCalendarTasks,
  saveTask,
  deleteTasks,
  onSaveImportedBreedings,
}: ImportExportHubScreenProps) {
  const platformBridge = usePlatformBridge();
  const baseId = useId();
  // Flat tuple from the state hook: the values this file itself renders, then the partial prop
  // bundles for the hub panels, modals and the hub data hook.
  const [
    sectionView,
    setSectionView,
    sectionPanelRef,
    excludeSampleDataFromBackups,
    restoreResultLines,
    restoreResultRef,
    stateProps,
  ] = useImportExportHubScreenState(
    snapshot,
    activeSpeciesName,
    initialSection,
    onConsumedInitialSection,
    saveCalendarAnimal,
    writeCalendarBreeding
  );

  // Async submit locks
  const archiveExportLock = useAsyncSubmitLock({ postSettleCooldownMs: 300 });
  const sqliteExportLock = useAsyncSubmitLock({ postSettleCooldownMs: 300 });
  const preUpgradeBackupLock = useAsyncSubmitLock({ postSettleCooldownMs: 300 });
  const restoreCommitLock = useAsyncSubmitLock({ postSettleCooldownMs: 300 });
  const deltaShareLock = useAsyncSubmitLock({ postSettleCooldownMs: 300 });
  const deltaUploadLock = useAsyncSubmitLock({ postSettleCooldownMs: 300 });
  const folderSyncLock = useAsyncSubmitLock({ postSettleCooldownMs: 300 });
  const conflictRowLock = useAsyncKeyedLock();
  const exporterActionLock = useAsyncKeyedLock();

  const mergeFileRef = useRef<HTMLInputElement | null>(null);
  const replaceFileRef = useRef<HTMLInputElement | null>(null);
  const sqliteFileRef = useRef<HTMLInputElement | null>(null);
  const deltaImportRef = useRef<HTMLInputElement | null>(null);

  const settings = snapshot.settings;
  // The dev-preview download note belongs to the admin toolkit: turning admin off turns it off.
  const showDevPreviewDownloadNote = import.meta.env.DEV && isAppRouteEnabled('admin');
  const allPhotos = snapshot.animalPhotos ?? [];
  const totalStoredPhotoBytes = useMemo(
    () => allPhotos.reduce((acc, p) => acc + p.storedBytes, 0),
    [allPhotos]
  );

  const activeDeviceTier = deviceCapability?.assessment.tier ?? 5;
  const activeTierPolicy = getTierStoragePolicy(activeDeviceTier);
  const activeBrowserCompat =
    deviceCapability?.browserCompatibility ??
    detectCurrentBrowserCompatibility(deviceCapability?.assessment);
  const heavyZipGate = getHeavyZipExportGate(
    deviceCapability?.assessment ?? { tier: activeDeviceTier },
    activeBrowserCompat
  );

  const cryptoSupported = supportsPassphraseCrypto();
  const isSqliteUnavailable =
    !activeBrowserCompat.signals.wasmSupported || /json fallback/i.test(engineName);
  const dirPickerSupported = supportsDirectoryPicker();
  const webShareSupported = activeBrowserCompat.signals.webShareFilesSupported;
  // Inside the Android/iOS wrapper the delta export shares through the native bridge rather than
  // `navigator.share`, so the shell's own share capability has to count here too.
  const nativeShareSupported = platformBridge.getCapabilities().canShareBinary;

  // Shared prop sources: values that go into two hub children or both hub data arguments keep
  // one emitted property key and are spread where they go.
  const panelShare = { snapshot, activeDeviceTier };
  const hubArgsShare = { ...panelShare, onHydrateSnapshotForExport };

  // =========================================================================
  // Section 1: System Backup Handlers
  // =========================================================================

  const {
    syncConflict: { syncConflicts: syncConflictsProp, resolveSyncConflict, dismissSyncConflict },
    vault: {
      opfsSupported,
      opfsVaultBackups,
      rollingBackups,
      coldStoreBundles,
      onSaveManualOpfsVaultBackup,
      onCreateVerifiedPreUpgradeBackup,
      onRestoreOpfsVaultBackup,
      onDeleteOpfsVaultBackup,
      onRestoreRollingBackup,
    },
    syncState: {
      backupStatus,
      syncOperations,
      backupSyncStatus,
      pruneSyncWarning,
      storageStatus,
      cloudSyncState,
      cloudSyncBusy,
      onConnectBackupSync,
      onReauthorizeBackupSync,
      onDisconnectBackupSync,
      onSyncVaultToSyncNow,
      onDismissPruneWarning,
      onUpdateCloudSyncSettings,
      onConnectCloudSyncToken,
      onDisconnectCloudSync,
      onStartCloudSyncPkce,
      onRunManualCloudSyncNow,
      onResetAndRetryCloudSync,
      onDismissCloudCircuitBreakerWarning,
    },
    backup: {
      handleDownloadRecordsCsv,
      handleDownloadTimestampedFullBackup,
      handleDownloadDatabaseOnlyBackup,
      handleDownloadCompleteZip,
      handleDownloadPhotosOnlyZip,
      handleDownloadSqlite,
      handleBackupArchiveUpload,
      handleDecryptAndInspectBackup,
      handleConfirmPendingRestore,
      handleSqliteUpload,
    },
    imports: {
      handleDeltaFilesUpload,
      syncContextRef,
      executeResumeDirectorySync,
      handleDirectorySync,
      handleRunExporter,
    },
  } = useImportExportHub({
    backup: {
      ...hubArgsShare,
      ...stateProps.ba,
      activeTierPolicy,
      allPhotos,
      archiveExportLock,
      heavyZipGate,
      restoreCommitLock,
      sqliteExportLock,
      onInspectSqliteRestoreBytes,
      onImportBackupArchive,
      onImportSqliteBytes,
      onImportJson,
      onExportSqliteBytes,
      recordBackupExport,
    },
    imports: {
      ...hubArgsShare,
      ...stateProps.ia,
      deltaUploadLock,
      exporterActionLock,
      folderSyncLock,
      settings,
      onImportDeltaOperations,
      deviceId,
    },
  });
  const unresolvedConflicts = syncConflictsProp.filter((c) => !c.resolved);
  const totalVaultEntries = opfsVaultBackups.length + rollingBackups.length;
  const incomingUploadRef = useRef({
    archive: handleBackupArchiveUpload,
    sqlite: handleSqliteUpload,
  });
  incomingUploadRef.current = { archive: handleBackupArchiveUpload, sqlite: handleSqliteUpload };
  const setImportError = stateProps.ba.setImportError;
  // A file another app handed over waits here: the drawer asks what to do with it, and nothing is
  // read into the herd until the keeper picks one of its choices.
  const [incomingTriage, setIncomingTriage] = useState<{
    file: File;
    kind: IncomingTriageKind;
  } | null>(null);
  useEffect(() => {
    const port = getIncomingFilePort();
    if (!port.isSupported()) return;
    return port.subscribe((handoff) => {
      void (async () => {
        const file = await port.toFile(handoff);
        if (!file) return;
        setIncomingTriage({ file, kind: incomingTriageKindForFile(file.name) });
      })().catch(() => {
        setImportError('Could not open the handed-off file. Try again.');
      });
    });
  }, [setImportError]);

  const csvImportEnabled = isAppRouteEnabled('csv-importer');
  const platformImporterIds = IMPORTER_MODULE_FLAGS.filter((entry) =>
    isAppRouteEnabled(entry.moduleId)
  ).map((entry) => entry.importerId);
  const importerPanelEnabled = platformImporterIds.length > 0;
  // The scanner stages paper pedigrees into the external importer's review queue, so it needs the
  // queue it feeds as well as its own module.
  const ocrScannerEnabled = isAppRouteEnabled('ocr-parser') && importerPanelEnabled;
  const backupVaultEnabled = isAppRouteEnabled('backup-vault');
  const peerSyncEnabled = isAppRouteEnabled('p2p-sync');
  const cloudSyncEnabled = isAppRouteEnabled('cloud-sync');
  const syncEnabled = peerSyncEnabled || cloudSyncEnabled;
  const exporters = BUILTIN_NON_NATIVE_EXPORTERS.filter((exporter) =>
    isAppRouteEnabled(EXPORTER_MODULE_IDS[exporter.id] ?? 'importExport')
  );
  const exportersEnabled = exporters.length > 0;
  const hubSections = [
    { id: 'all', label: 'All Sections', hint: 'Full unified view' },
    ...(syncEnabled
      ? [{ id: 'sync', label: 'Sync / Multi-Device', hint: 'Workers & family' }]
      : []),
    { id: 'backup', label: '01 · System Backup', hint: 'Files & local backups' },
    { id: 'imports', label: '02 · Imports', hint: 'Native first' },
    ...(exportersEnabled
      ? [{ id: 'exporters', label: '03 · Exporters', hint: 'Open formats' }]
      : []),
  ] as Array<{ id: ImportExportHubSection; label: string; hint: string }>;
  // A deep link or Settings jump can name a section whose module is now hidden: fall back to the
  // unified view rather than rendering an empty workspace.
  const activeSection: ImportExportHubSection = hubSections.some((tab) => tab.id === sectionView)
    ? sectionView
    : 'all';

  const showSyncSection = syncEnabled && (activeSection === 'all' || activeSection === 'sync');
  const showBackupSection = activeSection === 'all' || activeSection === 'backup';
  const showImportsSection = activeSection === 'all' || activeSection === 'imports';
  const showExportersSection =
    exportersEnabled && (activeSection === 'all' || activeSection === 'exporters');

  return (
    <div className="import-export-screen space-y-6">
      <HubHeader
        {...{
          allPhotos,
          backupStatus,
          backupVaultEnabled,
          cloudSyncEnabled,
          hubSections,
          opfsSupported,
          opfsVaultBackups,
          rollingBackups,
          sectionView,
          setSectionView,
          totalStoredPhotoBytes,
          totalVaultEntries,
          coldStoreAnimalCount: coldStoreBundles.reduce((acc, b) => acc + b.animalCount, 0),
          coldStorePhotoCount: coldStoreBundles.reduce((acc, b) => acc + b.photoCount, 0),
          engineName,
          onOpenReports,
          onOpenSettings,
          snapshot,
        }}
      />
      <div ref={restoreResultRef}>
        <RestoreResultCard lines={restoreResultLines} onOpen={onOpen} />
      </div>
      {!excludeSampleDataFromBackups && (
        <SampleDataNudges
          snapshot={snapshot}
          variant="export"
          onRemoveSampleAnimals={onRemoveAllSampleData}
        />
      )}
      {new URLSearchParams(window.location.search).get('devHarness') === '1' && (
        <InlineChunkBoundary label="the sync conflict test panel">
          <Suspense fallback={null}>
            <SyncConflictHarnessPanel snapshot={snapshot} />
          </Suspense>
        </InlineChunkBoundary>
      )}
      {/* One panel region: the section tabs above control it, whichever section (or all of them)
          it holds, and it is named by the tab that is selected. */}
      <div
        ref={sectionPanelRef}
        id="hub-sections-panel"
        role="tabpanel"
        aria-labelledby={`hub-tab-${activeSection}`}
        tabIndex={-1}
        className="space-y-6 scroll-mt-4"
      >
      {/* =================================================================== */}
      <HubSyncPanel
        {...{
          ...stateProps.s,
          BULK_RESOLVE_LOCK_KEY,
          baseId,
          cloudSyncBusy,
          cloudSyncEnabled,
          cloudSyncState,
          conflictRowLock,
          cryptoSupported,
          deltaImportRef,
          deltaShareLock,
          deltaUploadLock,
          dirPickerSupported,
          dismissSyncConflict,
          folderSyncLock,
          handleDeltaFilesUpload,
          handleDirectorySync,
          nativeShareSupported,
          onConnectCloudSyncToken,
          onDisconnectCloudSync,
          onDismissCloudCircuitBreakerWarning,
          onResetAndRetryCloudSync,
          onRunManualCloudSyncNow,
          onStartCloudSyncPkce,
          onUpdateCloudSyncSettings,
          peerSyncEnabled,
          resolveSyncConflict,
          showSyncSection,
          storageStatus,
          syncConflictsProp,
          syncOperations,
          unresolvedConflicts,
          webShareSupported,
          deviceCapability,
          deviceId,
          onBuildLocalDeltaJson,
        }}
      />
      {/* =================================================================== */}
      <HubBackupPanel
        {...{
          ...panelShare,
          ...stateProps.b,
          allPhotos,
          archiveExportLock,
          coldStoreBundles,
          backupStatus,
          backupSyncStatus,
          backupVaultEnabled,
          baseId,
          cryptoSupported,
          handleDownloadRecordsCsv,
          handleDownloadCompleteZip,
          handleDownloadDatabaseOnlyBackup,
          handleDownloadPhotosOnlyZip,
          handleDownloadSqlite,
          handleDownloadTimestampedFullBackup,
          heavyZipGate,
          isSqliteUnavailable,
          onConnectBackupSync,
          onCreateVerifiedPreUpgradeBackup,
          onDeleteOpfsVaultBackup,
          onDisconnectBackupSync,
          onDismissPruneWarning,
          onReauthorizeBackupSync,
          onRestoreOpfsVaultBackup,
          onRestoreRollingBackup,
          onSaveManualOpfsVaultBackup,
          onSyncVaultToSyncNow,
          opfsSupported,
          opfsVaultBackups,
          preUpgradeBackupLock,
          pruneSyncWarning,
          rollingBackups,
          showBackupSection,
          showDevPreviewDownloadNote,
          sqliteExportLock,
          onDeleteRollingBackup,
          onDownloadOpfsVaultBackup,
          activeSpeciesName,
          onDeleteTidyTasks: deleteTasks ?? deleteCalendarTasks,
          onSaveTidyTask: saveTask,
          onUpdateTidySettings: onUpdateSettings,
        }}
      />
      {/* =================================================================== */}
      {showBackupSection && (
        <AnimalSubsetExportPanel
          animals={snapshot.animals}
          photos={snapshot.animalPhotos ?? []}
          workspaceName={snapshot.settings.workspaceName}
          heading="Export Subset (Breed / Selection)"
        />
      )}
      {/* =================================================================== */}
      <HubImportsPanel
        {...{
          ...panelShare,
          ...stateProps.i,
          activeTierPolicy,
          baseId,
          csvImportEnabled,
          handleBackupArchiveUpload,
          handleConfirmPendingRestore,
          handleDecryptAndInspectBackup,
          handleSqliteUpload,
          importerPanelEnabled,
          isSqliteUnavailable,
          mergeFileRef,
          ocrScannerEnabled,
          platformImporterIds,
          replaceFileRef,
          restoreCommitLock,
          showImportsSection,
          sqliteFileRef,
          activeSpeciesName,
          deviceCapability,
          onApplyPlatformImport,
          onRollbackImportBatch,
          onSaveImportedBreedings,
          snapshot,
        }}
      />
      {/* =================================================================== */}
      {/* SECTION 03 — EXPORTERS (EXTENSIBLE NON-NATIVE FORMATS)             */}
      {/* =================================================================== */}
      {showExportersSection && (
        <ExportersSection
          {...stateProps.e}
          baseId={baseId}
          snapshot={snapshot}
          exporters={exporters}
          exporterActionLock={exporterActionLock}
          handleRunExporter={handleRunExporter}
        />
      )}
      </div>

      {/* Cold store Management Modal */}
      <ColdStoreModal
        {...stateProps.k}
        opfsSupported={opfsSupported}
        coldBundles={coldStoreBundles}
        autoOffloadEnabled={Boolean(settings.autoOffloadRetiredToOpfs)}
        onToggleAutoOffload={(enabled) =>
          onUpdateSettings({ autoOffloadRetiredToOpfs: enabled }, { silent: true })
        }
        onRestoreArchive={async (coldKey, opts) => {
          if (onRestoreColdStoreBundle) {
            await onRestoreColdStoreBundle(coldKey, opts);
          }
        }}
        onDownloadArchive={async (coldKey) => {
          if (onDownloadColdStoreBundle) {
            await onDownloadColdStoreBundle(coldKey);
          }
        }}
        onDeleteArchive={async (coldKey) => {
          if (onDeleteColdStoreBundle) {
            await onDeleteColdStoreBundle(coldKey);
          }
        }}
        onPeekArchive={async (coldKey) => {
          const { loadOpfsColdBundle } = await import('../app/ports/opfsStorage');
          const loaded = await loadOpfsColdBundle(coldKey, settings);
          return loaded?.unpacked ?? null;
        }}
      />

      {/* A handed-off file asks first: preview, convert, or use the app's own restore or import. */}
      <IncomingFileTriageDialog
        open={incomingTriage !== null}
        fileName={incomingTriage?.file.name ?? ''}
        kind={incomingTriage?.kind ?? 'table'}
        sizeBytes={incomingTriage?.file.size ?? 0}
        onPreviewOnly={() => {
          const pending = incomingTriage;
          setIncomingTriage(null);
          if (!pending) return;
          void (pending.kind === 'sqlite'
            ? incomingUploadRef.current.sqlite(pending.file)
            : incomingUploadRef.current.archive(pending.file, 'merge')
          ).catch(() => setImportError('Could not open the handed-off file. Try again.'));
        }}
        onConvert={() => {
          setIncomingTriage(null);
          setSectionView('imports');
        }}
        onRestoreOrImport={() => {
          const pending = incomingTriage;
          setIncomingTriage(null);
          if (!pending) return;
          void (pending.kind === 'sqlite'
            ? incomingUploadRef.current.sqlite(pending.file)
            : incomingUploadRef.current.archive(pending.file, 'replace')
          ).catch(() => setImportError('Could not open the handed-off file. Try again.'));
        }}
        onClose={() => setIncomingTriage(null)}
      />

      {/* Calendar review: it writes only the rows the keeper confirmed, through the store's cascade. */}
      <CalendarImportModal
        {...stateProps.c}
        speciesProfiles={snapshot.speciesProfiles}
        animals={snapshot.animals}
        settings={normalizeCalendarImportSettings(snapshot.settings.calendarImport)}
        tasks={snapshot.tasks}
        breedings={snapshot.breedings}
        onDeleteTask={deleteCalendarTask}
        onDeleteTasks={deleteCalendarTasks}
      />
    </div>
  );
}
