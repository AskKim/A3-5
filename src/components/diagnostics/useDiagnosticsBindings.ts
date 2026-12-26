/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */

/**
 * PART 1 — FOR HUMANS: Every piece of state, every handler, every probe and every lock behind the
 * crash-log and support-bundle panel, in one place, so the panel and its cards only render.
 * PART 2 — FOR AI / DEVELOPERS: `useDiagnosticsBindings` holds the panel's original body (moved
 * verbatim) and returns one typed bag; each extracted card takes a `Pick<DiagnosticsBindings, …>`.
 *
 * The support-log actions and the support-bundle builder live in `useDiagnosticsSupportLogActions.ts`
 * and `useDiagnosticsSupportBundle.ts` beside this file. The returned key set is unchanged.
 */
import { useCallback, useEffect, useId, useMemo, useRef, useState } from 'react';
import {
  HealthReport,
} from '../../domain/dataHealthCheck';
import type { PhotoStorageFootprintReport } from '../../domain/photoMaintenance';
import {
  getDiagnosticsPort,
  type DiagnosticLogEntry,
  type DiagnosticSummary,
} from '../../app/ports/diagnostics';
import { usePlatformBridge } from '@app/PlatformBridgeContext';
import {
  checkStorageStatus,
  MANUAL_OFFLINE_LINK_MESSAGE,
  StorageProtectionStatus,
  useConnectivityStatus,
} from '../../app/ports/storageProtection';

import type { DiagnosticsAndSupportPanelProps } from './diagnosticsTypes';
import type { LogFilterTab } from './diagnosticsTypes';
import { useDiagnosticsSupportLogActions } from './useDiagnosticsSupportLogActions';
import { useDiagnosticsSupportBundle } from './useDiagnosticsSupportBundle';

export type DiagnosticsBindings = ReturnType<typeof useDiagnosticsBindings>;

export function useDiagnosticsBindings(props: DiagnosticsAndSupportPanelProps) {
  const {
    snapshot,
    deviceCapability,
    storageStatus: storageStatusProp,
    onRefreshStorageStatus,
    onScanDatabaseHealth,
    onRepairDatabaseHealth,
    onResetDatabaseConnection,
    onPurgeCorruptedCaches,
    onLocateConflicts,
    onHydrateSnapshotForExport,
    onAnalyzePhotoFootprint,
    onPruneOrphanPhotos,
    onReoptimizeOversizedPhotos,
    onPruneFullResPhotoPayloads,
    visibleSections = 'all',
    collapsible = false,
    expanded = true,
    onToggleExpanded,
  } = props;

  const showLogsSections = visibleSections === 'all' || visibleSections === 'logs-and-support';
  const showMaintenanceSections = visibleSections === 'all' || visibleSections === 'maintenance';
  const isSectionExpanded = !collapsible || expanded;
  const [config, setConfig] = useState(() => getDiagnosticsPort().getDiagnosticConfig());
  const [entries, setEntries] = useState<DiagnosticLogEntry[]>([]);
  const [summary, setSummary] = useState<DiagnosticSummary | null>(null);
  const [showLogViewer, setShowLogViewer] = useState(false);
  const [logFilter, setLogFilter] = useState<LogFilterTab>('all');
  const [expandedLogId, setExpandedLogId] = useState<string | null>(null);
  const basePanelId = useId();
  const logViewerId = `${basePanelId}-log-viewer`;
  const nativeDiagDescId = `${basePanelId}-native-wrapper-diagnostics-desc`;

  const [feedback, setFeedback] = useState<string | null>(null);
  const [emergencyTraceCount, setEmergencyTraceCount] = useState(0);
  const isMountedRef = useRef(true);

  useEffect(() => {
    isMountedRef.current = true;
    return () => {
      isMountedRef.current = false;
    };
  }, []);

  const [confirmRebuildDb, setConfirmRebuildDb] = useState(false);
  const [rebuildConfirmPhrase, setRebuildConfirmPhrase] = useState('');
  const [confirmClearLogs, setConfirmClearLogs] = useState(false);
  const [recoveryFeedback, setRecoveryFeedback] = useState<string | null>(null);
  const [healthReport, setHealthReport] = useState<HealthReport | null>(null);
  const [healthRepairsList, setHealthRepairsList] = useState<string[] | null>(null);
  const [photoFootprint, setPhotoFootprint] = useState<PhotoStorageFootprintReport | null>(null);
  const platformBridge = usePlatformBridge();
  const connectivity = useConnectivityStatus();
  const [confirmPruneFullRes, setConfirmPruneFullRes] = useState(false);
  const [photoMaintenanceFeedback, setPhotoMaintenanceFeedback] = useState<string | null>(null);
  const [localStorageStatus, setLocalStorageStatus] = useState<StorageProtectionStatus | null>(null);
  const resolvedStorageStatus = storageStatusProp ?? localStorageStatus;

  const refreshDiagnostics = useCallback(async () => {
    const list = await getDiagnosticsPort().listDiagnosticLogs();
    const sum = await getDiagnosticsPort().getDiagnosticSummary(list);
    // The mount refresh, the log subscription and the 15s interval all land here. If the panel is
    // unmounted while those reads are in flight, setting state afterwards makes React schedule an
    // update against a torn-down document (`window is not defined` in jsdom). Drop the result
    // instead of rendering it into a component that no longer exists.
    if (!isMountedRef.current) return;
    setEntries(list);
    setEmergencyTraceCount(getDiagnosticsPort().readEmergencySessionTrace().length);
    setSummary(sum);
    setConfig(sum.config);
  }, []);

  useEffect(() => {
    if (storageStatusProp !== undefined && storageStatusProp !== null) {
      return;
    }
    let cancelled = false;
    void checkStorageStatus()
      .then((status) => {
        if (!cancelled) {
          setLocalStorageStatus(status);
        }
      })
      .catch(() => { /* Storage status probe failed: keep the previous status. */ });
    return () => {
      cancelled = true;
    };
  }, [storageStatusProp]);

  useEffect(() => {
    void refreshDiagnostics();
    const unsub = getDiagnosticsPort().subscribeDiagnosticLogs(() => {
      void refreshDiagnostics();
    });
    const timer = setInterval(() => {
      if (typeof document === 'undefined' || document.visibilityState !== 'hidden') {
        void refreshDiagnostics();
      }
    }, 15_000);
    return () => {
      unsub();
      clearInterval(timer);
    };
  }, [refreshDiagnostics]);

  const errorEntriesCount = useMemo(
    () =>
      entries.filter(
        (e) => e.level === 'error' || e.level === 'fatal' || e.category === 'react'
      ).length,
    [entries]
  );

  const memoryEntriesCount = useMemo(
    () => entries.filter((e) => e.category === 'memory').length,
    [entries]
  );

  const filteredEntries = useMemo(() => {
    if (logFilter === 'errors') {
      return entries.filter(
        (e) => e.level === 'error' || e.level === 'fatal' || e.category === 'react'
      );
    }
    if (logFilter === 'memory') {
      return entries.filter((e) => e.category === 'memory');
    }
    return entries;
  }, [entries, logFilter]);

  const supportLog = useDiagnosticsSupportLogActions(
    snapshot,
    setConfig,
    setFeedback,
    refreshDiagnostics,
    () => setLastBuiltMailMeta(null)
  );
  const { actionLock, keeperAction, recipientEmail, setRecipientEmailError } = supportLog;

  const supportBundle = useDiagnosticsSupportBundle(
    snapshot,
    deviceCapability,
    onHydrateSnapshotForExport,
    recipientEmail,
    keeperAction,
    actionLock,
    setRecipientEmailError,
    setFeedback
  );
  const { setLastBuiltMailMeta } = supportBundle;

  const handleOpenSupportEmail = (href: string) => {
    if (!connectivity.navigatorOnline) {
      setFeedback(MANUAL_OFFLINE_LINK_MESSAGE);
      return;
    }
    platformBridge.openExternalUrl?.(href, 'support_email');
  };

  const currentHeapPct = summary?.currentMemory.heapPercent;
  const currentHeapUsed = summary?.currentMemory.usedHeapBytes;
  const currentHeapLimit = summary?.currentMemory.heapLimitBytes;

  const errorEntriesCountForHeader = entries.filter(
    (entry) => entry.level === 'error' || entry.level === 'fatal'
  ).length;

  return {
    ...supportLog,
    ...supportBundle,
    refreshDiagnostics,
    basePanelId,
    collapsible,
    config,
    confirmClearLogs,
    confirmPruneFullRes,
    confirmRebuildDb,
    currentHeapLimit,
    currentHeapPct,
    currentHeapUsed,
    deviceCapability,
    emergencyTraceCount,
    entries,
    errorEntriesCount,
    errorEntriesCountForHeader,
    expanded,
    expandedLogId,
    feedback,
    filteredEntries,
    handleOpenSupportEmail,
    healthRepairsList,
    healthReport,
    isOnline: connectivity.isEffectivelyOnline,
    isMountedRef,
    isSectionExpanded,
    localStorageStatus,
    logFilter,
    logViewerId,
    memoryEntriesCount,
    nativeDiagDescId,
    onAnalyzePhotoFootprint,
    onHydrateSnapshotForExport,
    onLocateConflicts,
    onPruneFullResPhotoPayloads,
    onPruneOrphanPhotos,
    onPurgeCorruptedCaches,
    onRefreshStorageStatus,
    onReoptimizeOversizedPhotos,
    onRepairDatabaseHealth,
    onResetDatabaseConnection,
    onScanDatabaseHealth,
    onToggleExpanded,
    photoFootprint,
    photoMaintenanceFeedback,
    platformBridge,
    rebuildConfirmPhrase,
    recoveryFeedback,
    resolvedStorageStatus,
    setConfig,
    setConfirmClearLogs,
    setConfirmPruneFullRes,
    setConfirmRebuildDb,
    setEmergencyTraceCount,
    setEntries,
    setExpandedLogId,
    setFeedback,
    setHealthRepairsList,
    setHealthReport,
    setLastBuiltMailMeta,
    setLocalStorageStatus,
    setLogFilter,
    setPhotoFootprint,
    setPhotoMaintenanceFeedback,
    setRebuildConfirmPhrase,
    setRecoveryFeedback,
    setShowLogViewer,
    setSummary,
    showLogViewer,
    showLogsSections,
    showMaintenanceSections,
    snapshot,
    storageStatusProp,
    summary,
    visibleSections,
  };
}
