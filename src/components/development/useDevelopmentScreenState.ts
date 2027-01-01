/**
 * PART 1 — FOR HUMANS: State for the developer console.
 * PART 2 — FOR AI / DEVELOPERS: State for the developer console.
 */
/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */
import { useCallback, useEffect, useId, useMemo, useRef, useState } from 'react';
import { useAsyncSubmitLock } from '@utils/useAsyncSubmitLock';
import { usePlatformBridge } from '@app/PlatformBridgeContext';
import type { PlatformDiagnosticEvent } from '@engine/bridge/index';
import { evaluateWorkloadForTier, getTierStoragePolicy } from '../../domain/deviceCapability';
import { computeSnapshotCollectionFootprint, createDefaultSubunitOpenMap, DEVELOPER_CONSOLE_SUBUNIT_IDS, DeveloperConsoleSubunitId, DeveloperConsoleTabId, DiagnosticEventCategoryOverride } from '../../domain/developmentGuardrails';
import type { SyncConflictEntry, SyncOperation } from '../../domain/syncOutbox';
import type { DevelopmentScreenProps } from './developmentTypes';
import { detectCurrentBrowserCompatibility, getActiveOpfsHandleCount, getActiveTempFiles, getCurrentTabId, getPausedBackgroundJobs, getSafeSessionStorage, getSafeWebLocks, getTrackedActiveResourceCounts, inspectOpfsNamespaces, isStandalonePwa, loadAllSyncConflictsFromIdb, loadAllSyncOperationsFromIdb, probeBroadcastChannelSupport, probeLocalStorageSupport, readOpfsPruneSyncWarning, readPriorUseSentinel, subscribeCrossTabDbCommits, subscribePausedBackgroundJobs, useConnectivityStatus, usePwaUpdateStatus } from '../developmentScreenPorts';
import type { DiagnosticQuotaPreflightResult, OpfsNamespacesInspectionReport, OpfsPruneSyncWarning, PausedBackgroundJob, PriorUseSentinel } from '../developmentScreenPorts';

export function useDevelopmentScreenState(props: DevelopmentScreenProps) {
  const {
    snapshot, opfsVaultBackups = [], deviceCapability,
    syncOperations: syncOperationsProp, syncConflicts: syncConflictsProp,
  } = props;

  const baseId = useId();
  const connectivity = useConnectivityStatus();
  const pwaUpdate = usePwaUpdateStatus();

  const [activeTab, setActiveTab] = useState<DeveloperConsoleTabId>('storage');
  const [lastSingleTab, setLastSingleTab] = useState<Exclude<DeveloperConsoleTabId, 'all'>>('storage');
  const [subunitOpen, setSubunitOpen] = useState<Record<DeveloperConsoleSubunitId, boolean>>(() => createDefaultSubunitOpenMap(false));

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
  const [quotaProbeReport, setQuotaProbeReport] = useState<DiagnosticQuotaPreflightResult | null>(null);

  // OPFS Inspector, Prior-Use Sentinel & Prune Sync Warning
  const [opfsReport, setOpfsReport] = useState<OpfsNamespacesInspectionReport | null>(null);
  const [expandedOpfsNs, setExpandedOpfsNs] = useState<string | null>('backups');
  const [priorSentinel, setPriorSentinel] = useState<PriorUseSentinel | null>(() => readPriorUseSentinel());
  const [pruneWarning, setPruneWarning] = useState<OpfsPruneSyncWarning | null>(() => readOpfsPruneSyncWarning());
  const [opfsToolFeedback, setOpfsToolFeedback] = useState<string | null>(null);

  // Live runtime handles, freeze queue, sync telemetry & native events
  const [pausedJobs, setPausedJobs] = useState<PausedBackgroundJob[]>(() => getPausedBackgroundJobs());
  const [resourceTick, setResourceTick] = useState(0);
  const [workerActionFeedback, setWorkerActionFeedback] = useState<string | null>(null);
  const platformBridge = usePlatformBridge();
  const [liveSyncOps, setLiveSyncOps] = useState<SyncOperation[] | null>(syncOperationsProp ?? null);
  const [liveSyncConflicts, setLiveSyncConflicts] = useState<SyncConflictEntry[] | null>(syncConflictsProp ?? null);
  const [nativeEvents, setNativeEvents] = useState<PlatformDiagnosticEvent[]>(() => platformBridge.getDiagnosticEvents?.() ?? []);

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
  const [triggerCategory, setTriggerCategory] = useState<DiagnosticEventCategoryOverride>('lifecycle');
  const [triggerError, setTriggerError] = useState<string | null>(null);
  const [triggerFeedback, setTriggerFeedback] = useState<string | null>(null);

  const { assessment, browserCompatibility } = deviceCapability;
  const activeBrowserCompat =
    browserCompatibility ?? detectCurrentBrowserCompatibility(assessment);
  const persistStorageSupported = activeBrowserCompat.signals.persistStorageSupported;

  const workload = evaluateWorkloadForTier(snapshot.animals.length + (snapshot.animalPhotos ?? []).length + snapshot.breedings.length + snapshot.cages.length + snapshot.tasks.length + snapshot.careLogs.length + snapshot.shows.length, assessment);
  const activeTierPolicy = getTierStoragePolicy(assessment.tier);
  const collectionFootprint = useMemo(() => computeSnapshotCollectionFootprint(snapshot), [snapshot]);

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

  const liveResourceSnapshot = useMemo(() => ({ counts: getTrackedActiveResourceCounts(), activeOpfsHandles: getActiveOpfsHandleCount(), activeTmpFiles: getActiveTempFiles(), tabId: getCurrentTabId(), lsProbe: probeLocalStorageSupport(), hasSessionStorage: getSafeSessionStorage() !== null, hasBroadcastChannel: probeBroadcastChannelSupport(), hasWebLocks: getSafeWebLocks() !== null, isStandalone: isStandalonePwa() }), [resourceTick]);

  const state = {
    baseId, connectivity, pwaUpdate,
    activeTab, setActiveTab, setLastSingleTab, subunitOpen,
    toggleSubunit, isEverythingOpen, handleToggleAllPanels,
    updateCheckLock, preUpgradeBackupLock, archiveExportLock, destructiveLabLock, opfsActionLock,
    updateCheckFeedback, setUpdateCheckFeedback,
    preUpgradeFeedback, setPreUpgradeFeedback,
    quotaProbeReport, setQuotaProbeReport,
    opfsReport, priorSentinel, expandedOpfsNs, setExpandedOpfsNs,
    pruneWarning, setPruneWarning,
    opfsToolFeedback, setOpfsToolFeedback,
    pausedJobs,
    setResourceTick,
    workerActionFeedback, setWorkerActionFeedback,
    platformBridge,
    liveSyncOps, liveSyncConflicts, nativeEvents,
    destructiveArmed, setDestructiveArmed,
    tmpPurgePhrase, setTmpPurgePhrase,
    syncResetPhrase, setSyncResetPhrase,
    wipePhrase, setWipePhrase,
    factoryResetPhrase, setFactoryResetPhrase,
    labFeedback, setLabFeedback,
    labError, setLabError,
    triggerCategory, setTriggerCategory,
    triggerError, setTriggerError,
    triggerFeedback, setTriggerFeedback,
    assessment, activeBrowserCompat, persistStorageSupported,
    workload, activeTierPolicy, collectionFootprint,
    refreshOpfsInspector, refreshSyncCounters,
    liveResourceSnapshot,
  };

  return state;
}

export type DevelopmentScreenState = ReturnType<typeof useDevelopmentScreenState>;
