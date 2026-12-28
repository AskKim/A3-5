/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The developer and troubleshooting console, split into a few focused workspaces.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * "Development" Developer & Troubleshooting Console (`src/components/DevelopmentScreen.tsx`).
 *
 * Organized into four focused operational workspaces (plus an "All Panels" view)
 * beneath a compact host telemetry bar and the permanent 5-Tier Capability Reference:
 * - Storage & OPFS: Quota pre-flight, Persistent lock, OPFS /tmp /backups /cold inspector,
 *   idle export canary probe, Prior-Use Sentinel, & Snapshot Collection Footprint breakdown.
 * - Runtime & Sync: Connectivity governor, Clock skew causality inspector, App Update Policy &
 *   Release Gate manifest diff, 14-signal Browser Feature Matrix, idle Worker heap reclaim,
 *   live IDB/BroadcastChannel/OPFS handles, Freeze Queue, Sync Outbox & Native Bridge events.
 * - Logs & Support: Crash/memory telemetry, live log viewer, ZIP/TXT/JSON support bundles,
 *   improvements manifest, and strictly validated manual diagnostic triggers.
 * - Maintenance & Resets: Photo footprint & orphan pruner, DB health scan/repair, cache recovery,
 *   and armed multi-step phrase-gated destructive operations (`destructiveArmed`).
 */

import { CLASSES } from './development/developmentClasses';
import { useCallback, useEffect, useId, useMemo, useRef, useState } from 'react';
import { afterPaint } from '@utils/browserUiHelpers';
import { evaluateWorkloadForTier, getTierStoragePolicy } from '../domain/deviceCapability';
import { formatByteSizePure } from '../domain/imageOptimizationSpec';
import { formatTimestampedBackupSlug, generateWorkspaceBackupJsonChunks } from '../domain/syncAndExports';
import type { SyncConflictEntry, SyncOperation } from '../domain/syncOutbox';
import { computeSnapshotCollectionFootprint, createDefaultSubunitOpenMap, DEVELOPER_CONSOLE_SUBUNIT_IDS, DeveloperConsoleSubunitId, DeveloperConsoleTabId, DiagnosticEventCategoryOverride, DiagnosticEventLevelOverride, isDestructiveActionConfirmationValid, validateDiagnosticTriggerInput, validatePwaUpdatePolicyOverride } from '../domain/developmentGuardrails';
import { CapabilityMatrix } from './development/CapabilityMatrix';
import { ConsoleWorkspaceTabs } from './development/ConsoleWorkspaceTabs';
import { DevelopmentHeader } from './development/DevelopmentHeader';
import { ReadOnlySafeModePanel } from './development/ReadOnlySafeModePanel';
import { HostTelemetryStrip } from './development/HostTelemetryStrip';
import { LogsSupportWorkspace } from './development/LogsSupportWorkspace';
import { MaintenanceWorkspace } from './development/MaintenanceWorkspace';
import { RescueBundlePanel } from './development/RescueBundlePanel';
import { RuntimeSyncWorkspace } from './development/RuntimeSyncWorkspace';
import { buildBrowserMatrixEntries } from './development/runtimeBrowserMatrix';
import { StorageWorkspace } from './development/StorageWorkspace';
import type { DevelopmentScreenProps } from './development/developmentTypes';
import { usePlatformBridge } from '@app/PlatformBridgeContext';
import type { PlatformDiagnosticEvent } from '@engine/bridge/index';
import { getPausedBackgroundJobs, PausedBackgroundJob, subscribePausedBackgroundJobs } from '../app/ports/backgroundFreezeCoordinator';
import { getDiagnosticsPort } from '../app/ports/diagnostics';
import { isModulePanelOn } from '../app/moduleHiderIds';
import { detectCurrentBrowserCompatibility } from '../app/ports/deviceCapabilityDetector';
import { getCurrentTabId, loadAllSyncConflictsFromIdb, loadAllSyncOperationsFromIdb, subscribeCrossTabDbCommits } from '../app/ports/localSyncChannels';
import { terminateIdleArchiveWorker } from '../app/ports/offThreadWorkerClient';
import type {
  OpfsNamespacesInspectionReport,
  OpfsPruneSyncWarning,
  PriorUseSentinel,
} from '../app/ports/opfsStorage';
import { flushOpfsBackupsToSyncFolder, getActiveOpfsHandleCount, getActiveTempFiles, inspectOpfsNamespaces, readOpfsPruneSyncWarning, readPriorUseSentinel, runOpfsExportCanary, sweepOrphanedOpfsTmpOnBoot } from '../app/ports/opfsStorage';
import { usePwaUpdateStatus } from '../app/ports/pwaUpdateManager';
import { getTrackedActiveResourceCounts, probeBroadcastChannelSupport, probeLocalStorageSupport, getSafeSessionStorage, getSafeWebLocks } from '../app/ports/storageProbes';
import { DiagnosticQuotaPreflightResult, isStandalonePwa, useConnectivityStatus, verifyStorageQuotaForDiagnosticAction } from '../app/ports/storageProtection';
import { useAsyncSubmitLock } from '@utils/useAsyncSubmitLock';
import { downloadTextChunks } from '@utils/webFileActions';
import { staticFileHrefFor } from '@domain/routePaths';


export function DevelopmentScreen({
  snapshot,
  engineName,
  storageStatus,
  opfsSupported,
  opfsVaultBackups,
  deviceCapability,
  deviceId,
  rollingBackups = [],
  syncOperations: syncOperationsProp,
  syncConflicts: syncConflictsProp,
  backupSyncStatus,
  cloudSyncState,
  onSyncVaultToSyncFolderNow,
  onBackToSettings,
  onOpenImportExportHub,
  onOpenPromptsDirectory,
  onOpenSuggestionsBacklog,
  onRefreshStorageStatus,
  onRequestPersistentStorage,
  onPurgeOpfsTmp,
  onClearLocalSyncAndReminderState,
  recordBackupExport,
  onAnalyzePhotoFootprint,
  onPruneOrphanPhotos,
  onReoptimizeOversizedPhotos,
  onPruneFullResPhotoPayloads,
  onScanDatabaseHealth,
  onRepairDatabaseHealth,
  onResetDatabaseConnection,
  onPurgeCorruptedCaches,
  onLocateConflicts,
  onHydrateSnapshotForExport,
  onSaveManualOpfsVaultBackup,
  onCreateVerifiedPreUpgradeBackup,
  onSeedAllSpecies,
  onClearAllRecords,
  onRestoreFactoryDefaults,
}: DevelopmentScreenProps) {
  const baseId = useId();
  const connectivity = useConnectivityStatus();
  const pwaUpdate = usePwaUpdateStatus();

  const [activeTab, setActiveTab] = useState<DeveloperConsoleTabId>('storage');
  const [lastSingleTab, setLastSingleTab] =
    useState<Exclude<DeveloperConsoleTabId, 'all'>>('storage');
  const [subunitOpen, setSubunitOpen] = useState<Record<DeveloperConsoleSubunitId, boolean>>(() =>
    createDefaultSubunitOpenMap(false)
  );

  const toggleSubunit = useCallback((id: DeveloperConsoleSubunitId) => {
    setSubunitOpen((prev) => ({ ...prev, [id]: !prev[id] }));
  }, []);

  const allSubunitsOpen = DEVELOPER_CONSOLE_SUBUNIT_IDS.every((id) => subunitOpen[id]);
  const isEverythingOpen = activeTab === 'all' && allSubunitsOpen;

  const handleToggleAllPanels = useCallback(() => {
    if (isEverythingOpen) {
      setSubunitOpen(createDefaultSubunitOpenMap(false));
      setActiveTab(lastSingleTab);
    } else {
      setSubunitOpen(createDefaultSubunitOpenMap(true));
      setActiveTab('all');
    }
  }, [isEverythingOpen, lastSingleTab]);

  const updateCheckLock = useAsyncSubmitLock();
  const preUpgradeBackupLock = useAsyncSubmitLock();
  const archiveExportLock = useAsyncSubmitLock();
  const destructiveLabLock = useAsyncSubmitLock();
  const opfsActionLock = useAsyncSubmitLock();

  const [updateCheckFeedback, setUpdateCheckFeedback] = useState<string | null>(null);
  const [preUpgradeFeedback, setPreUpgradeFeedback] = useState<string | null>(null);
  const [quotaProbeReport, setQuotaProbeReport] = useState<DiagnosticQuotaPreflightResult | null>(
    null
  );

  // OPFS Inspector, Prior-Use Sentinel & Prune Sync Warning
  const [opfsReport, setOpfsReport] = useState<OpfsNamespacesInspectionReport | null>(null);
  const [expandedOpfsNs, setExpandedOpfsNs] = useState<string | null>('backups');
  const [priorSentinel, setPriorSentinel] = useState<PriorUseSentinel | null>(() =>
    readPriorUseSentinel()
  );
  const [pruneWarning, setPruneWarning] = useState<OpfsPruneSyncWarning | null>(() =>
    readOpfsPruneSyncWarning()
  );
  const [opfsToolFeedback, setOpfsToolFeedback] = useState<string | null>(null);

  // Live runtime handles, freeze queue, sync telemetry & native events
  const [pausedJobs, setPausedJobs] = useState<PausedBackgroundJob[]>(() =>
    getPausedBackgroundJobs()
  );
  const [resourceTick, setResourceTick] = useState(0);
  const [workerActionFeedback, setWorkerActionFeedback] = useState<string | null>(null);
  const platformBridge = usePlatformBridge();
  const [liveSyncOps, setLiveSyncOps] = useState<SyncOperation[] | null>(
    syncOperationsProp ?? null
  );
  const [liveSyncConflicts, setLiveSyncConflicts] = useState<SyncConflictEntry[] | null>(
    syncConflictsProp ?? null
  );
  const [nativeEvents, setNativeEvents] = useState<PlatformDiagnosticEvent[]>(() =>
    platformBridge.getDiagnosticEvents?.() ?? []
  );

  // Safeguard toggle & multi-step phrase states for destructive developer actions
  const [destructiveArmed, setDestructiveArmed] = useState(false);
  const [tmpPurgePhrase, setTmpPurgePhrase] = useState('');
  const [syncResetPhrase, setSyncResetPhrase] = useState('');
  const [wipePhrase, setWipePhrase] = useState('');
  const [factoryResetPhrase, setFactoryResetPhrase] = useState('');
  const [labFeedback, setLabFeedback] = useState<string | null>(null);
  const [labError, setLabError] = useState<string | null>(null);

  // Validated diagnostic event trigger form state. The level, message and note are owned by
  // `LogsSupportWorkspace` so a keystroke in the trigger form re-renders that panel only;
  // the category, error and feedback stay here because this screen reads them on submit.
  const [triggerCategory, setTriggerCategory] =
    useState<DiagnosticEventCategoryOverride>('lifecycle');
  const [triggerError, setTriggerError] = useState<string | null>(null);
  const [triggerFeedback, setTriggerFeedback] = useState<string | null>(null);

  const { assessment, browserCompatibility } = deviceCapability;
  const activeBrowserCompat =
    browserCompatibility ?? detectCurrentBrowserCompatibility(assessment);
  const persistStorageSupported = activeBrowserCompat.signals.persistStorageSupported;

  const allPhotos = snapshot.animalPhotos ?? [];
  const totalWorkspaceRecords =
    snapshot.animals.length +
    allPhotos.length +
    snapshot.breedings.length +
    snapshot.cages.length +
    snapshot.tasks.length +
    snapshot.careLogs.length +
    snapshot.shows.length;

  const workload = evaluateWorkloadForTier(totalWorkspaceRecords, assessment);
  const activeTierPolicy = getTierStoragePolicy(assessment.tier);
  const collectionFootprint = useMemo(
    () => computeSnapshotCollectionFootprint(snapshot),
    [snapshot]
  );

  const mountedRef = useRef(true);
  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
    };
  }, []);

  const refreshOpfsInspector = useCallback(async () => {
    const report = await inspectOpfsNamespaces();
    if (!mountedRef.current) return;
    setOpfsReport(report);
    setPriorSentinel(readPriorUseSentinel());
    setPruneWarning(readOpfsPruneSyncWarning());
    setResourceTick((n) => n + 1);
  }, []);

  const refreshSyncCounters = useCallback(async () => {
    const [ops, conflicts] = await Promise.all([
      loadAllSyncOperationsFromIdb(),
      loadAllSyncConflictsFromIdb(),
    ]);
    if (!mountedRef.current) return;
    setLiveSyncOps(ops);
    setLiveSyncConflicts(conflicts);
    setNativeEvents(platformBridge.getDiagnosticEvents?.() ?? []);
    setResourceTick((n) => n + 1);
  }, [platformBridge]);

  useEffect(() => {
    void refreshOpfsInspector();
  }, [refreshOpfsInspector, opfsVaultBackups.length]);

  useEffect(() => {
    if (syncOperationsProp && syncOperationsProp.length > 0) {
      setLiveSyncOps(syncOperationsProp);
    }
    if (syncConflictsProp && syncConflictsProp.length > 0) {
      setLiveSyncConflicts(syncConflictsProp);
    }
  }, [syncOperationsProp, syncConflictsProp]);

  useEffect(() => {
    void refreshSyncCounters();
    const timers: number[] = [];
    const refresh = () => {
      void refreshSyncCounters();
    };
    const refreshAfterCommit = () => {
      refresh();
      // The outbox append trails the database commit event; read again after it settles.
      timers.push(window.setTimeout(refresh, 400));
    };
    const unsubscribe = subscribeCrossTabDbCommits(refreshAfterCommit);
    window.addEventListener('focus', refresh);
    return () => {
      unsubscribe();
      window.removeEventListener('focus', refresh);
      timers.forEach((timer) => window.clearTimeout(timer));
    };
  }, [refreshSyncCounters]);

  useEffect(() => {
    if (activeTab === 'runtime' || activeTab === 'all' || subunitOpen.sync_outbox) {
      void refreshSyncCounters();
    }
  }, [activeTab, subunitOpen.sync_outbox, refreshSyncCounters]);

  useEffect(() => {
    const unsubJobs = subscribePausedBackgroundJobs((jobs) => setPausedJobs(jobs));
    const unsubNative = platformBridge.onDiagnostic?.(() => {
      setNativeEvents(platformBridge.getDiagnosticEvents?.() ?? []);
    });
    return () => {
      unsubJobs();
      unsubNative?.();
    };
  }, [platformBridge]);

  // Re-read live probe counters cleanly whenever resourceTick increments
  const liveResourceSnapshot = useMemo(() => {
    void resourceTick;
    return {
      counts: getTrackedActiveResourceCounts(),
      activeOpfsHandles: getActiveOpfsHandleCount(),
      activeTmpFiles: getActiveTempFiles(),
      tabId: getCurrentTabId(),
      lsProbe: probeLocalStorageSupport(),
      hasSessionStorage: getSafeSessionStorage() !== null,
      hasBroadcastChannel: probeBroadcastChannelSupport(),
      hasWebLocks: getSafeWebLocks() !== null,
      isStandalone: isStandalonePwa(),
    };
  }, [resourceTick]);

  const handleRunQuotaProbe = async () => {
    const photoBytes = allPhotos.reduce((acc, p) => acc + (p.storedBytes || 0), 0);
    const estRequired = Math.max(512 * 1024, photoBytes + snapshot.animals.length * 1024);
    const res = await verifyStorageQuotaForDiagnosticAction({
      operation: 'support_bundle_zip',
      operationLabel: 'Full Diagnostic + Data Archive Probe',
      estimatedRequiredBytes: estRequired,
      requiresOpfsPreferred: true,
    });
    setQuotaProbeReport(res);
    await onRefreshStorageStatus();
    await refreshOpfsInspector();
  };

  const handleRunExportCanary = async () => {
    await opfsActionLock.runLocked(async () => {
      setOpfsToolFeedback(null);
      const res = await runOpfsExportCanary(snapshot);
      await refreshOpfsInspector();
      if (res.skipped) {
        setOpfsToolFeedback(
          'Export canary skipped (OPFS unavailable or browser tab hidden).'
        );
      } else if (res.ok) {
        setOpfsToolFeedback(
          `OPFS /tmp round-trip canary passed cleanly${
            res.skippedHeavyZip ? ' (Tier 1 lightweight metadata mode)' : ''
          }.`
        );
      } else {
        setOpfsToolFeedback(`OPFS canary failed: ${res.reason || 'unknown verification mismatch'}.`);
      }
    });
  };

  const handleSweepOrphanTmp = async () => {
    await opfsActionLock.runLocked(async () => {
      setOpfsToolFeedback(null);
      const res = await sweepOrphanedOpfsTmpOnBoot();
      await onRefreshStorageStatus();
      await refreshOpfsInspector();
      setOpfsToolFeedback(
        res.filesRemoved > 0
          ? `Swept ${res.filesRemoved} stale /tmp file(s), reclaiming ${formatByteSizePure(res.bytesFreed)}.`
          : 'Zero stale orphan files found in OPFS /tmp.'
      );
    });
  };

  const handleFlushVaultToSyncFolder = async () => {
    await opfsActionLock.runLocked(async () => {
      setOpfsToolFeedback(null);
      if (onSyncVaultToSyncFolderNow) {
        await onSyncVaultToSyncFolderNow();
      } else {
        const res = await flushOpfsBackupsToSyncFolder();
        setOpfsToolFeedback(
          res.pushed > 0
            ? `Pushed ${res.pushed} OPFS vault snapshot(s) to connected sync folder.`
            : `No snapshots flushed (${res.skippedReason || 'check sync folder connection'}).`
        );
      }
      await refreshOpfsInspector();
    });
  };

  const handleTerminateIdleWorker = () => {
    const terminated = terminateIdleArchiveWorker();
    deviceCapability.refreshDetection();
    setResourceTick((n) => n + 1);
    setWorkerActionFeedback(
      terminated
        ? 'Terminated idle Archive/Import Web Worker — released ~15–30 MB worker heap.'
        : 'No idle Archive Web Worker was active (or an export/import job is currently running).'
    );
  };

  const handleUpdatePolicySelect = (rawPolicy: string) => {
    const check = validatePwaUpdatePolicyOverride(rawPolicy);
    if (!check.ok) {
      setUpdateCheckFeedback(check.error);
      return;
    }
    pwaUpdate.setPolicy(check.policy);
    getDiagnosticsPort().logDiagnosticEvent({
      level: 'info',
      category: 'lifecycle',
      message: `PWA update policy changed to "${check.policy}" via Development`,
    });
    setUpdateCheckFeedback(`Update policy set to "${check.policy}".`);
  };

  const injectDevDiagnosticTrigger = (values: {
    level: DiagnosticEventLevelOverride;
    message: string;
    note: string;
  }): boolean => {
    setTriggerError(null);
    setTriggerFeedback(null);
    const result = validateDiagnosticTriggerInput({
      level: values.level,
      category: triggerCategory,
      message: values.message,
      note: values.note,
    });
    if (!result.ok) {
      setTriggerError(result.error);
      return false;
    }

    getDiagnosticsPort().logDiagnosticEvent({
      level: result.value.level,
      category: result.value.category,
      message: result.value.message,
      details: {
        source: 'development_manual_trigger',
        tier: assessment.tier,
        opfsSupported,
        ...(result.value.note ? { note: result.value.note } : {}),
      },
    });
    setTriggerFeedback(
      `Recorded validated [${result.value.level}/${result.value.category}] event into diagnostic log.`
    );
    return true;
  };

  const handleDownloadPreResetJson = async () => {
    await archiveExportLock.runLocked(async () => {
      setLabError(null);
      setLabFeedback(null);
      try {
        const exportSnapshot = onHydrateSnapshotForExport
          ? await onHydrateSnapshotForExport(snapshot)
          : snapshot;
        const filename = `pedigree-full-backup-${formatTimestampedBackupSlug()}.json`;
        await downloadTextChunks(
          filename,
          generateWorkspaceBackupJsonChunks(exportSnapshot),
          'application/json'
        );
        void recordBackupExport('json', filename);
        setLabFeedback(
          `Saved pre-reset JSON backup ${filename} (${exportSnapshot.animals.length} animals).`
        );
      } catch (err) {
        // Surfaced to user via setLabError.
        setLabError(
          err instanceof Error ? err.message : 'Could not prepare pre-reset JSON backup.'
        );
      }
    });
  };

  const handlePurgeTmpAction = async () => {
    if (!destructiveArmed || !isDestructiveActionConfirmationValid('purge_opfs_tmp', tmpPurgePhrase)) {
      return;
    }
    await destructiveLabLock.runLocked(async () => {
      setLabError(null);
      setLabFeedback(null);
      try {
        const quota = await verifyStorageQuotaForDiagnosticAction({
          operation: 'opfs_tmp_purge',
          operationLabel: 'Purge OPFS /tmp Scratchpad',
          estimatedRequiredBytes: 0,
        });
        const { filesRemoved, bytesFreed } = await onPurgeOpfsTmp();
        setTmpPurgePhrase('');
        await onRefreshStorageStatus();
        await refreshOpfsInspector();
        setLabFeedback(
          `Purged ${filesRemoved} stale file(s) (${formatByteSizePure(bytesFreed)}) from OPFS /tmp (${quota.opfsSupported ? 'OPFS active' : 'OPFS unavailable'}).`
        );
      } catch (err) {
        // Surfaced to user via setLabError.
        setLabError(err instanceof Error ? err.message : 'Failed to purge OPFS /tmp scratchpad.');
      }
    });
  };

  const handleClearSyncOutboxAction = async () => {
    if (
      !destructiveArmed ||
      !isDestructiveActionConfirmationValid('clear_sync_outbox', syncResetPhrase)
    ) {
      return;
    }
    await destructiveLabLock.runLocked(async () => {
      setLabError(null);
      setLabFeedback(null);
      try {
        await onClearLocalSyncAndReminderState();
        setSyncResetPhrase('');
        await refreshSyncCounters();
        getDiagnosticsPort().logDiagnosticEvent({
          level: 'warn',
          category: 'storage',
          message: 'Developer manually cleared local sync outbox & backup reminder metadata',
        });
        setLabFeedback(
          'Cleared local delta sync outbox queue, conflict log, and reminder snooze metadata (herd records intact).'
        );
      } catch (err) {
        // Surfaced to user via setLabError.
        setLabError(err instanceof Error ? err.message : 'Failed to clear sync outbox state.');
      }
    });
  };

  const handleWipeAllRecordsAction = async () => {
    if (
      !destructiveArmed ||
      !isDestructiveActionConfirmationValid('wipe_all_animals', wipePhrase)
    ) {
      return;
    }
    await destructiveLabLock.runLocked(async () => {
      setLabError(null);
      setLabFeedback(
        `Clearing ${totalWorkspaceRecords.toLocaleString()} records. This can take a few seconds on a phone — keep this screen open.`
      );
      // One paint before the wipe: it is a heavy write, and a phone must see this note first.
      await afterPaint();
      try {
        if ((await onClearAllRecords()) === false) throw 0;
        setWipePhrase('');
        await onRefreshStorageStatus();
        setLabFeedback('All animal, breeding, cage, task, care log, and show records cleared.');
      } catch (err) {
        // Surfaced to user via setLabError.
        setLabFeedback(null);
        setLabError(err instanceof Error ? err.message : 'Failed to clear workspace records.');
      }
    });
  };

  const handleFactoryRestoreAction = async () => {
    if (
      !destructiveArmed ||
      !isDestructiveActionConfirmationValid('factory_restore', factoryResetPhrase)
    ) {
      return;
    }
    await destructiveLabLock.runLocked(async () => {
      setLabError(null);
      setLabFeedback(
        'Resetting the workspace and loading the sample herds. This can take a few seconds on a phone — keep this screen open.'
      );
      // One paint before the rebuild: it is one long write, and a phone must see this note first.
      await afterPaint();
      try {
        if ((await onRestoreFactoryDefaults()) === false) throw 0;
        setFactoryResetPhrase('');
        await onRefreshStorageStatus();
        setLabFeedback('App restored to factory defaults and sample herds reloaded.');
      } catch (err) {
        // Surfaced to user via setLabError.
        setLabFeedback(null);
        setLabError(err instanceof Error ? err.message : 'Failed to restore factory defaults.');
      }
    });
  };

  const showStorageTab = activeTab === 'storage' || activeTab === 'all';
  const showRuntimeTab = activeTab === 'runtime' || activeTab === 'all';
  const showLogsTab = activeTab === 'logs' || activeTab === 'all';
  const showMaintenanceTab = activeTab === 'maintenance' || activeTab === 'all';

  const pendingOutboxCount = liveSyncOps?.length ?? null;
  const unresolvedConflictCount = liveSyncConflicts?.length ?? null;
  const rollingTotalBytes = rollingBackups.reduce((acc, r) => acc + (r.byteSize || 0), 0);

  const browserMatrixEntries = buildBrowserMatrixEntries({
    activeBrowserCompat,
    persistStorageSupported,
    storageStatus,
    liveResourceSnapshot,
    platformBridge,
  });

  // Both workspaces below take the same fourteen storage and health props; one object keeps the two
  // lists in step instead of holding two copies of the same fourteen lines.
  const sharedStorageWorkspaceProps = {
    snapshot,
    storageStatus,
    deviceCapability,
    onRefreshStorageStatus,
    onAnalyzePhotoFootprint,
    onPruneOrphanPhotos,
    onReoptimizeOversizedPhotos,
    onPruneFullResPhotoPayloads,
    onScanDatabaseHealth,
    onRepairDatabaseHealth,
    onResetDatabaseConnection,
    onPurgeCorruptedCaches,
    onLocateConflicts,
    onHydrateSnapshotForExport,
  };

  return (
    <div className="t space-y-5 min-w-0 max-w-full">
      {/* Top Console Header (no redundant link cards duplicated below) */}
      <DevelopmentHeader
        engineName={engineName}
        onBackToSettings={onBackToSettings}
        onOpenImportExportHub={onOpenImportExportHub}
        onOpenPromptsDirectory={onOpenPromptsDirectory}
        onOpenSuggestionsBacklog={onOpenSuggestionsBacklog}
        connectivity={connectivity}
        isEverythingOpen={isEverythingOpen}
        handleToggleAllPanels={handleToggleAllPanels}
        liveResourceSnapshot={liveResourceSnapshot}
      />

      <ReadOnlySafeModePanel />

      {/* 4-Column Host Telemetry Strip (Collapsible) */}
      <HostTelemetryStrip
        assessment={assessment}
        snapshot={snapshot}
        storageStatus={storageStatus}
        opfsSupported={opfsSupported}
        baseId={baseId}
        connectivity={connectivity}
        pwaUpdate={pwaUpdate}
        subunitOpen={subunitOpen}
        toggleSubunit={toggleSubunit}
        collectionFootprint={collectionFootprint}
        workload={workload}
        pendingOutboxCount={pendingOutboxCount}
        unresolvedConflictCount={unresolvedConflictCount}
      />

      {/* Permanent, Non-Closeable (Collapsible) 5-Tier Capability & Memory Hierarchy Reference Matrix (IMP-033) */}
      <CapabilityMatrix
        assessment={assessment}
        snapshot={snapshot}
        deviceCapability={deviceCapability}
        baseId={baseId}
        subunitOpen={subunitOpen}
        toggleSubunit={toggleSubunit}
        activeTierPolicy={activeTierPolicy}
      />

      {/* Segmented Developer Workspace Switcher (4 Domain Tabs; Open All moved into Header) */}
      <ConsoleWorkspaceTabs
        baseId={baseId}
        activeTab={activeTab}
        setActiveTab={setActiveTab}
        setLastSingleTab={setLastSingleTab}
        unresolvedConflictCount={unresolvedConflictCount}
      />

      {/* One-tap Rescue Bundle, owned by the hidden `rescue-bundle` module. */}
      {isModulePanelOn('rescue-bundle') && (
        <RescueBundlePanel
          snapshot={snapshot}
          storageStatus={storageStatus}
          engineName={engineName}
        />
      )}

      {/* WORKSPACE 1: STORAGE & OPFS */}
      {showStorageTab && (
        <StorageWorkspace
          snapshot={snapshot}
          storageStatus={storageStatus}
          opfsSupported={opfsSupported}
          opfsVaultBackups={opfsVaultBackups}
          rollingBackups={rollingBackups}
          onRefreshStorageStatus={onRefreshStorageStatus}
          onRequestPersistentStorage={onRequestPersistentStorage}
          onSaveManualOpfsVaultBackup={onSaveManualOpfsVaultBackup}
          onCreateVerifiedPreUpgradeBackup={onCreateVerifiedPreUpgradeBackup}
          baseId={baseId}
          pwaUpdate={pwaUpdate}
          subunitOpen={subunitOpen}
          toggleSubunit={toggleSubunit}
          collectionFootprint={collectionFootprint}
          persistStorageSupported={persistStorageSupported}
          handleRunQuotaProbe={handleRunQuotaProbe}
          quotaProbeReport={quotaProbeReport}
          preUpgradeBackupLock={preUpgradeBackupLock}
          opfsActionLock={opfsActionLock}
          setPreUpgradeFeedback={setPreUpgradeFeedback}
          preUpgradeFeedback={preUpgradeFeedback}
          refreshOpfsInspector={refreshOpfsInspector}
          opfsReport={opfsReport}
          expandedOpfsNs={expandedOpfsNs}
          setExpandedOpfsNs={setExpandedOpfsNs}
          priorSentinel={priorSentinel}
          pruneWarning={pruneWarning}
          setPruneWarning={setPruneWarning}
          handleRunExportCanary={handleRunExportCanary}
          handleSweepOrphanTmp={handleSweepOrphanTmp}
          handleFlushVaultToSyncFolder={handleFlushVaultToSyncFolder}
          opfsToolFeedback={opfsToolFeedback}
          rollingTotalBytes={rollingTotalBytes}
        />
      )}

      {/* WORKSPACE 2: RUNTIME & SYNC */}
      {showRuntimeTab && (
        <RuntimeSyncWorkspace
          deviceId={deviceId}
          backupSyncStatus={backupSyncStatus}
          cloudSyncState={cloudSyncState}
          onOpenImportExportHub={onOpenImportExportHub}
          baseId={baseId}
          connectivity={connectivity}
          pwaUpdate={pwaUpdate}
          platformBridge={platformBridge}
          subunitOpen={subunitOpen}
          toggleSubunit={toggleSubunit}
          liveResourceSnapshot={liveResourceSnapshot}
          pendingOutboxCount={pendingOutboxCount}
          unresolvedConflictCount={unresolvedConflictCount}
          updateCheckLock={updateCheckLock}
          handleUpdatePolicySelect={handleUpdatePolicySelect}
          updateCheckFeedback={updateCheckFeedback}
          setUpdateCheckFeedback={setUpdateCheckFeedback}
          browserMatrixEntries={browserMatrixEntries}
          handleTerminateIdleWorker={handleTerminateIdleWorker}
          activeBrowserCompat={activeBrowserCompat}
          workerActionFeedback={workerActionFeedback}
          pausedJobs={pausedJobs}
          setResourceTick={setResourceTick}
          nativeEvents={nativeEvents}
          refreshSyncCounters={refreshSyncCounters}
        />
      )}

      {/* WORKSPACE 3: LOGS & SUPPORT */}
      {showLogsTab && (
        <LogsSupportWorkspace
          {...sharedStorageWorkspaceProps}
          onSeedAllSpecies={onSeedAllSpecies}
          baseId={baseId}
          subunitOpen={subunitOpen}
          toggleSubunit={toggleSubunit}
          destructiveLabLock={destructiveLabLock}
          onInjectDiagnosticTrigger={injectDevDiagnosticTrigger}
          triggerCategory={triggerCategory}
          setTriggerCategory={setTriggerCategory}
          triggerError={triggerError}
          triggerFeedback={triggerFeedback}
          setTriggerFeedback={setTriggerFeedback}
        />
      )}

      {/* WORKSPACE 4: MAINTENANCE & RESETS */}
      {showMaintenanceTab && (
        <MaintenanceWorkspace
          {...sharedStorageWorkspaceProps}
          baseId={baseId}
          subunitOpen={subunitOpen}
          toggleSubunit={toggleSubunit}
          archiveExportLock={archiveExportLock}
          destructiveLabLock={destructiveLabLock}
          destructiveArmed={destructiveArmed}
          setDestructiveArmed={setDestructiveArmed}
          tmpPurgePhrase={tmpPurgePhrase}
          setTmpPurgePhrase={setTmpPurgePhrase}
          syncResetPhrase={syncResetPhrase}
          setSyncResetPhrase={setSyncResetPhrase}
          wipePhrase={wipePhrase}
          setWipePhrase={setWipePhrase}
          factoryResetPhrase={factoryResetPhrase}
          setFactoryResetPhrase={setFactoryResetPhrase}
          labError={labError}
          setLabError={setLabError}
          labFeedback={labFeedback}
          handleDownloadPreResetJson={handleDownloadPreResetJson}
          handlePurgeTmpAction={handlePurgeTmpAction}
          handleClearSyncOutboxAction={handleClearSyncOutboxAction}
          handleWipeAllRecordsAction={handleWipeAllRecordsAction}
          handleFactoryRestoreAction={handleFactoryRestoreAction}
        />
      )}

      {/* Extensible External Schema Registry */}
      <div className={`${CLASSES.p} pt-4 space-y-3`}>
        <div className={`flex flex-wrap ${CLASSES.r} gap-2`}>
          <div>
            <h3 className={`text-xs ${CLASSES.e}`}>
              Extensible External Schema Registry
            </h3>
            <p className={CLASSES.c}>
              Pure TypeScript descriptors in{' '}
              <code className="font-mono">src/domain/exporters/registry.ts</code> allow future
              external platform templates to drop in with zero UI rewrites.
            </p>
          </div>
          <span className={`font-mono ${CLASSES.c}`}>
            All built-in schemas ready
          </span>
        </div>
      </div>

      {/* Privacy Policy box — footer-like, at page bottom; tidy into Developer cleanup later. */}
      <div className="rounded-2xl border border-[var(--workspace-border)] bg-[var(--workspace-surface)] p-4">
        <h3 className="text-sm font-bold text-[var(--workspace-ink)]">Privacy Policy</h3>
        <p className="mt-1 text-xs text-[var(--workspace-muted)]">
          Your records stay on your device. What we do with data, in plain language.
        </p>
        <a
          href={staticFileHrefFor('privacy.html', import.meta.env.BASE_URL || '/')}
          className="mt-2 inline-flex items-center min-h-[44px] text-sm font-semibold text-[var(--workspace-ink)] underline underline-offset-2"
        >
          Read the Privacy Policy
        </a>
      </div>
    </div>
  );
}
