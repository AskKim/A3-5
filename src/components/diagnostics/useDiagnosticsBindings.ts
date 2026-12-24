/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */

/**
 * PART 1 — FOR HUMANS: Every piece of state, every handler, every probe and every lock behind the
 * crash-log and support-bundle panel, in one place, so the panel and its cards only render.
 * PART 2 — FOR AI / DEVELOPERS: `useDiagnosticsBindings` holds the panel's original body (moved
 * verbatim) and returns one typed bag; each extracted card takes a `Pick<DiagnosticsBindings, …>`.
 */
import { useCallback, useEffect, useId, useMemo, useRef, useState } from 'react';
import {
  HealthReport,
} from '../../domain/dataHealthCheck';
import {
  formatByteSizePure,
} from '../../domain/imageOptimizationSpec';
import type { PhotoStorageFootprintReport } from '../../domain/photoMaintenance';

import {
  buildErrorLogsJson,
  buildSupportMailtoHref,
  formatSupportReportText,
} from '../../domain/supportBundleText';
import { formatTimestampedBackupSlug } from '../../domain/syncAndExports';
import {
  getDiagnosticsPort,
  type DiagnosticLogEntry,
  type DiagnosticSummary,
  type LogRetentionDays,
} from '../../app/ports/diagnostics';
import { getHeavyZipExportGate } from '../../domain/deviceCapability';
import {
  validateLogRetentionDaysOverride,
  validateSupportRecipientEmail,
} from '../../domain/developmentGuardrails';
import { usePlatformBridge } from '@app/PlatformBridgeContext';
import {
  checkStorageStatus,
  DiagnosticQuotaPreflightResult,
  isQuotaExceededError,
  MANUAL_OFFLINE_LINK_MESSAGE,
  StorageProtectionStatus,
  useConnectivityStatus,
  verifyStorageQuotaForDiagnosticAction,
} from '../../app/ports/storageProtection';
import { runningShellBuildInfo } from '@utils/staleShell';
import { COPY_CONFIRMATION_MS } from '@utils/timingConstants';
import { useAsyncSubmitLock } from '@utils/useAsyncSubmitLock';
import {
  copyTextWithFallback,
  downloadBinaryFile,
  downloadTextFile,
  shareBinaryFileOrDownload,
} from '@utils/webFileActions';

import type { DiagnosticsAndSupportPanelProps } from './diagnosticsTypes';
import type { LogFilterTab } from './diagnosticsTypes';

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

  const [includeDataInBundle, setIncludeDataInBundle] = useState(false);
  const [includePhotosInBundle, setIncludePhotosInBundle] = useState(false);
  const [keeperAction, setKeeperAction] = useState('');
  const [recipientEmail, setRecipientEmail] = useState(() => config.supportEmail);
  const [recipientEmailError, setRecipientEmailError] = useState<string | null>(null);
  const actionLock = useAsyncSubmitLock();
  const busyAction = actionLock.isSubmitting;
  const isMountedRef = useRef(true);

  useEffect(() => {
    isMountedRef.current = true;
    return () => {
      isMountedRef.current = false;
    };
  }, []);
  const [emergencyTraceCount, setEmergencyTraceCount] = useState(0);
  const [feedback, setFeedback] = useState<string | null>(null);
  const [quotaWarningGate, setQuotaWarningGate] = useState<{
    preflight: DiagnosticQuotaPreflightResult;
    attemptShare: boolean;
  } | null>(null);
  const [lastBuiltMailMeta, setLastBuiltMailMeta] = useState<{
    filename: string;
    summary: DiagnosticSummary;
    includedData: boolean;
    includedPhotos: boolean;
  } | null>(null);
  const [copiedSummary, setCopiedSummary] = useState(false);
  const [manualCopyBox, setManualCopyBox] = useState<{
    target: 'support';
    label: string;
    text: string;
  } | null>(null);
  const [confirmRebuildDb, setConfirmRebuildDb] = useState(false);
  const [rebuildConfirmPhrase, setRebuildConfirmPhrase] = useState('');
  const [confirmClearLogs, setConfirmClearLogs] = useState(false);
  const [pendingHeavyBundleAttemptShare, setPendingHeavyBundleAttemptShare] = useState<
    boolean | null
  >(null);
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

  const heavyBundleGate = deviceCapability
    ? getHeavyZipExportGate(deviceCapability.assessment, deviceCapability.browserCompatibility)
    : { requiresConfirmation: false, title: '', body: '', advice: '' };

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

  const totalPhotoBytes = useMemo(
    () => (snapshot.animalPhotos ?? []).reduce((sum, p) => sum + (p.storedBytes || 0), 0),
    [snapshot.animalPhotos]
  );

  const handleToggleVerbose = (enabled: boolean) => {
    const next = getDiagnosticsPort().updateDiagnosticConfig({ verboseEnabled: enabled });
    setConfig(next);
    getDiagnosticsPort().logDiagnosticEvent({
      level: 'info',
      category: 'lifecycle',
      message: `Verbose diagnostic logging ${enabled ? 'enabled' : 'paused (errors/crashes still recorded)'}`,
    });
  };

  const handleRetentionChange = (days: LogRetentionDays) => {
    const validated = validateLogRetentionDaysOverride(days);
    if (!validated.ok) return;
    const next = getDiagnosticsPort().updateDiagnosticConfig({ retentionDays: validated.days });
    setConfig(next);
    void refreshDiagnostics();
  };

  const handleSupportEmailChange = (email: string) => {
    setRecipientEmail(email);
    const check = validateSupportRecipientEmail(email);
    setRecipientEmailError(check.ok ? null : check.error);
    // Persist the address the user was given, so the draft is addressed next time too. An empty
    // field is a valid state and keeps the draft unaddressed.
    if (check.ok) {
      setConfig(getDiagnosticsPort().updateDiagnosticConfig({ supportEmail: email }));
    }
  };

  const copiedTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    return () => {
      if (copiedTimerRef.current !== null) {
        clearTimeout(copiedTimerRef.current);
      }
    };
  }, []);

  const handleDownloadLogsTxt = async () => {
    await actionLock.runLocked(async () => {
      const list = await getDiagnosticsPort().listDiagnosticLogs();
      const sum = await getDiagnosticsPort().getDiagnosticSummary(list);
      const filename = `pedigree-error-logs-${formatTimestampedBackupSlug()}.txt`;
      await downloadTextFile(
        filename,
        formatSupportReportText(
          list,
          sum,
          snapshot,
          undefined,
          runningShellBuildInfo(),
          keeperAction
        ),
        'text/plain'
      );
      setLastBuiltMailMeta(null);
      setFeedback(`Downloaded ${filename} (${list.length} log entries and app details).`);
    });
  };

  const handleDownloadLogsJson = async () => {
    await actionLock.runLocked(async () => {
      const list = await getDiagnosticsPort().listDiagnosticLogs();
      const sum = await getDiagnosticsPort().getDiagnosticSummary(list);
      const filename = `pedigree-error-logs-${formatTimestampedBackupSlug()}.json`;
      await downloadTextFile(
        filename,
        buildErrorLogsJson(list, sum, snapshot, runningShellBuildInfo(), keeperAction),
        'application/json'
      );
      setLastBuiltMailMeta(null);
      setFeedback(`Downloaded ${filename} (${list.length} log entries and app details).`);
    });
  };

  const handleBuildBundle = async (
    attemptShare: boolean,
    skipCaution = false,
    skipQuotaWarning = false
  ) => {
    const emailValidation = validateSupportRecipientEmail(recipientEmail);
    if (!emailValidation.ok) {
      setRecipientEmailError(emailValidation.error);
      setFeedback(emailValidation.error);
      return;
    }
    setRecipientEmailError(null);
    const hasEmbeddedPhotos =
      includeDataInBundle && includePhotosInBundle && (snapshot.animalPhotos ?? []).length > 0;
    if (!skipCaution && hasEmbeddedPhotos && heavyBundleGate.requiresConfirmation) {
      setPendingHeavyBundleAttemptShare(attemptShare);
      return;
    }
    setPendingHeavyBundleAttemptShare(null);
    await actionLock.runLocked(async () => {
      setFeedback(null);
      setLastBuiltMailMeta(null);
      setQuotaWarningGate(null);
      try {
        const estimatedBundleBytes =
          256 * 1024 +
          (includeDataInBundle ? snapshot.animals.length * 1024 : 0) +
          (hasEmbeddedPhotos ? totalPhotoBytes : 0);

        const quotaPreflight = await verifyStorageQuotaForDiagnosticAction({
          operation: 'support_bundle_zip',
          operationLabel: hasEmbeddedPhotos
            ? 'Support Bundle + Photos (.ZIP)'
            : includeDataInBundle
              ? 'Support Bundle + Workspace Data (.ZIP)'
              : 'Support Bundle Logs (.ZIP)',
          estimatedRequiredBytes: estimatedBundleBytes,
          requiresOpfsPreferred: true,
        });

        if (!quotaPreflight.allowed) {
          setFeedback(`${quotaPreflight.headline} — ${quotaPreflight.detail}`);
          return;
        }
        if (quotaPreflight.requiresConfirmation && !skipQuotaWarning) {
          setQuotaWarningGate({ preflight: quotaPreflight, attemptShare });
          return;
        }

        const list = await getDiagnosticsPort().listDiagnosticLogs();
        const sum = await getDiagnosticsPort().getDiagnosticSummary(list);
        const bundleSnapshot =
          includeDataInBundle && includePhotosInBundle && onHydrateSnapshotForExport
            ? await onHydrateSnapshotForExport(snapshot)
            : snapshot;
        const built = await getDiagnosticsPort().buildSupportBundleZipOffThread({
          entries: list,
          summary: sum,
          snapshot: bundleSnapshot,
          keeperAction,
          includeData: includeDataInBundle,
          includePhotos: includePhotosInBundle,
          buildInfo: runningShellBuildInfo(),
        });

        const recipient = emailValidation.email;
        setLastBuiltMailMeta({
        filename: built.filename,
        summary: sum,
        includedData: built.includedData,
        includedPhotos: built.includedPhotos,
      });

      if (attemptShare) {
        const mode = await shareBinaryFileOrDownload({
          filename: built.filename,
          bytes: built.bytes,
          mimeType: 'application/zip',
          title: 'Pedigree Bug Report Bundle',
          text: `${
            recipient ? `Bug report for ${recipient}. ` : ''
          }Includes ${built.logCount} diagnostic logs${
            built.includedData
              ? ` and ${built.animalCount} animal records${
                  built.includedPhotos ? ` (${built.photoCount} photos)` : ' (photos omitted)'
                }`
              : ''
          }.`,
        });

        setFeedback(
          mode === 'cancelled'
            ? 'Share sheet canceled — no file was saved.'
            : mode === 'shared'
              ? `Opened Share Sheet with ${built.filename} (${formatByteSizePure(
                  built.bytes.byteLength
                )}). Choose your email app to send${recipient ? ` to ${recipient}` : ''}.`
              : `Downloaded ${built.filename} (${formatByteSizePure(
                  built.bytes.byteLength
                )}).${
                  recipient
                    ? ` Tap "Open Email Draft" below and attach the downloaded .ZIP to email ${recipient}.`
                    : ' Type a recipient email above or tap "Open Email Draft" below and attach the downloaded .ZIP.'
                }`
        );
      } else {
        await downloadBinaryFile(built.filename, built.bytes, 'application/zip');
        setFeedback(
          `Downloaded ${built.filename} (${formatByteSizePure(built.bytes.byteLength)} — ${
            built.logCount
          } logs${built.includedData ? `, ${built.animalCount} animals` : ''}).`
        );
      }
    } catch (err) {
      getDiagnosticsPort().logDiagnosticEvent({
        level: 'error',
        category: isQuotaExceededError(err) ? 'storage' : 'storage',
        message: isQuotaExceededError(err)
          ? 'Browser storage quota exceeded while building bug report archive'
          : 'Failed to create bug report bundle archive',
        error: err,
      });
      setFeedback(
        isQuotaExceededError(err)
          ? 'Browser storage quota exceeded while staging .ZIP bundle. Uncheck photos or use lightweight .TXT / .JSON exports.'
          : err instanceof Error
            ? err.message
            : 'Could not build bug report bundle. Try unchecking photos if memory is low.'
      );
    }
    });
  };

  const handleCopySupportText = async () => {
    const list = await getDiagnosticsPort().listDiagnosticLogs();
    const sum = await getDiagnosticsPort().getDiagnosticSummary(list);
    const report = formatSupportReportText(
      list.slice(0, 60),
      sum,
      undefined,
      undefined,
      runningShellBuildInfo(),
      keeperAction
    );
    const copyMode = await copyTextWithFallback(report);
    if (copyMode !== 'unsupported') {
      setManualCopyBox(null);
      setCopiedSummary(true);
      if (copiedTimerRef.current !== null) {
        clearTimeout(copiedTimerRef.current);
      }
      copiedTimerRef.current = setTimeout(() => {
        copiedTimerRef.current = null;
        setCopiedSummary(false);
      }, COPY_CONFIRMATION_MS);
    } else {
      setManualCopyBox({
        target: 'support',
        label: 'Selectable Support Text Report',
        text: report,
      });
      setFeedback(
        'Clipboard access is blocked here — copy from the text box below or use Download Error Logs (.TXT).'
      );
    }
  };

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
  const mailtoHref = lastBuiltMailMeta
    ? buildSupportMailtoHref({
        recipientEmail,
        ...lastBuiltMailMeta,
      })
    : null;

  const errorEntriesCountForHeader = entries.filter(
    (entry) => entry.level === 'error' || entry.level === 'fatal'
  ).length;

  return {
    actionLock,
    basePanelId,
    busyAction,
    collapsible,
    config,
    confirmClearLogs,
    confirmPruneFullRes,
    confirmRebuildDb,
    copiedSummary,
    copiedTimerRef,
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
    handleBuildBundle,
    handleCopySupportText,
    handleOpenSupportEmail,
    handleDownloadLogsJson,
    handleDownloadLogsTxt,
    handleRetentionChange,
    handleSupportEmailChange,
    handleToggleVerbose,
    healthRepairsList,
    healthReport,
    heavyBundleGate,
    includeDataInBundle,
    includePhotosInBundle,
    isOnline: connectivity.isEffectivelyOnline,
    isMountedRef,
    isSectionExpanded,
    keeperAction,
    lastBuiltMailMeta,
    localStorageStatus,
    logFilter,
    logViewerId,
    mailtoHref,
    manualCopyBox,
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
    pendingHeavyBundleAttemptShare,
    photoFootprint,
    photoMaintenanceFeedback,
    platformBridge,
    quotaWarningGate,
    rebuildConfirmPhrase,
    recipientEmail,
    recipientEmailError,
    recoveryFeedback,
    refreshDiagnostics,
    resolvedStorageStatus,
    setConfig,
    setConfirmClearLogs,
    setConfirmPruneFullRes,
    setConfirmRebuildDb,
    setCopiedSummary,
    setEmergencyTraceCount,
    setEntries,
    setExpandedLogId,
    setFeedback,
    setHealthRepairsList,
    setHealthReport,
    setIncludeDataInBundle,
    setIncludePhotosInBundle,
    setKeeperAction,
    setLastBuiltMailMeta,
    setLocalStorageStatus,
    setLogFilter,
    setManualCopyBox,
    setPendingHeavyBundleAttemptShare,
    setPhotoFootprint,
    setPhotoMaintenanceFeedback,
    setQuotaWarningGate,
    setRebuildConfirmPhrase,
    setRecipientEmail,
    setRecipientEmailError,
    setRecoveryFeedback,
    setShowLogViewer,
    setSummary,
    showLogViewer,
    showLogsSections,
    showMaintenanceSections,
    snapshot,
    storageStatusProp,
    summary,
    totalPhotoBytes,
    visibleSections,
  };
}
