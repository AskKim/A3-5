/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */

/**
 * PART 1 — FOR HUMANS: Expandable live diagnostic log viewer with its filters.
 * PART 2 — FOR AI / DEVELOPERS: `DiagnosticsLogViewer` moved verbatim out of `DiagnosticsAndSupportPanel`; it takes
 * a `Pick<DiagnosticsBindings, …>` slice of the panel's bindings and renders only.
 */
import {
  Activity,
  Archive,
  Bug,
  Check,
  ChevronDown,
  ChevronUp,
  Copy,
  Download,
  HardDrive,
  Image as ImageIcon,
  Mail,
  RefreshCw,
  RotateCcw,
  Share2,
  ShieldAlert,
  Trash2,
  Wrench,
} from 'lucide-react';
import { useCallback, useEffect, useId, useMemo, useRef, useState } from 'react';
import {
  HealthRepairResult,
  HealthReport,
} from '../../domain/dataHealthCheck';
import {
  formatByteSizePure,
  ImageOptimizationPresetId,
} from '../../domain/imageOptimizationSpec';
import type { PhotoStorageFootprintReport } from '../../domain/photoMaintenance';
import type {
  ImprovementCategory,
  ImprovementEntry,
  ImprovementProseMap,
  ImprovementRelease,
} from '../../domain/improvementRegistry';
import { WorkspaceSnapshot } from '../../domain/models';
import {
  buildErrorLogsJson,
  buildSupportMailtoHref,
  formatSupportReportText,
} from '../../domain/supportBundle';
import { formatTimestampedBackupSlug } from '../../domain/syncAndExports';
import {
  getDiagnosticsPort,
  type DiagnosticLogEntry,
  type DiagnosticSummary,
  type LogRetentionDays,
} from '../../app/ports/diagnostics';
import { getHeavyZipExportGate } from '../../domain/deviceCapability';
import {
  DESTRUCTIVE_CONFIRM_PHRASES,
  isDestructiveActionConfirmationValid,
  validateLogRetentionDaysOverride,
  validateSupportRecipientEmail,
} from '../../domain/developmentGuardrails';
import { usePlatformBridge } from '@app/PlatformBridgeContext';
import {
  checkStorageStatus,
  DiagnosticQuotaPreflightResult,
  isQuotaExceededError,
  StorageProtectionStatus,
  verifyStorageQuotaForDiagnosticAction,
} from '../../app/ports/storageProtection';
import { useAsyncSubmitLock } from '../../utils/useAsyncSubmitLock';
import {
  copyTextWithFallback,
  downloadBinaryFile,
  downloadTextFile,
  shareBinaryFileOrDownload,
} from '../../utils/webFileActions';
import type { DeviceCapabilityController } from '../../app/ports/deviceCapabilityDetector';

import type { DiagnosticsBindings } from './useDiagnosticsBindings';

export type DiagnosticsLogViewerProps = Pick<
  DiagnosticsBindings,
  | 'basePanelId'
  | 'confirmClearLogs'
  | 'entries'
  | 'errorEntriesCount'
  | 'expanded'
  | 'expandedLogId'
  | 'filteredEntries'
  | 'logFilter'
  | 'logViewerId'
  | 'memoryEntriesCount'
  | 'refreshDiagnostics'
  | 'setConfirmClearLogs'
  | 'setExpandedLogId'
  | 'setLogFilter'
  | 'setShowLogViewer'
  | 'showLogViewer'
  | 'snapshot'
>;

export function DiagnosticsLogViewer(props: DiagnosticsLogViewerProps) {
  const {
    basePanelId,
    confirmClearLogs,
    entries,
    errorEntriesCount,
    expanded,
    expandedLogId,
    filteredEntries,
    logFilter,
    logViewerId,
    memoryEntriesCount,
    refreshDiagnostics,
    setConfirmClearLogs,
    setExpandedLogId,
    setLogFilter,
    setShowLogViewer,
    showLogViewer,
    snapshot,
  } = props;

  return (
    <>
      {/* Expandable Live Diagnostic Log Viewer */}
      <div className="space-y-2.5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <button
            type="button"
            aria-expanded={showLogViewer}
            aria-controls={logViewerId}
            onClick={() => setShowLogViewer((v) => !v)}
            className="min-h-[44px] sm:min-h-[36px] px-3 py-1.5 rounded-xl border border-[var(--workspace-border)] text-xs font-semibold hover:bg-[var(--workspace-subtle)] inline-flex items-center gap-1.5"
          >
            <Activity className="w-3.5 h-3.5 text-[var(--workspace-sage)]" aria-hidden="true" />
            {showLogViewer ? 'Hide Live Diagnostic Logs' : `Inspect Captured Logs (${entries.length})`}
            {showLogViewer ? (
              <ChevronUp className="w-3.5 h-3.5" aria-hidden="true" />
            ) : (
              <ChevronDown className="w-3.5 h-3.5" aria-hidden="true" />
            )}
          </button>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => {
                getDiagnosticsPort().logDiagnosticEvent({
                  level: 'info',
                  category: 'lifecycle',
                  message: 'Manual diagnostic test log recorded from Development',
                  details: { route: 'development', animalCount: snapshot.animals.length },
                });
                void refreshDiagnostics();
              }}
              className="min-h-[44px] sm:min-h-[34px] px-2.5 py-1 rounded-lg border border-[var(--workspace-border)] text-[11px] font-medium hover:bg-[var(--workspace-subtle)]"
            >
              Test Log
            </button>
            {!confirmClearLogs ? (
              <button
                type="button"
                disabled={entries.length === 0}
                onClick={() => setConfirmClearLogs(true)}
                className="min-h-[44px] sm:min-h-[34px] px-2.5 py-1 rounded-lg border border-[var(--workspace-border)] text-[11px] text-[var(--workspace-danger)] hover:bg-[var(--workspace-subtle)] disabled:opacity-40 inline-flex items-center gap-1"
              >
                <Trash2 className="w-3 h-3" aria-hidden="true" />
                Clear Logs
              </button>
            ) : (
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() =>
                    void getDiagnosticsPort().clearAllDiagnosticLogs().then(() => {
                      setConfirmClearLogs(false);
                      return refreshDiagnostics();
                    })
                  }
                  className="min-h-[34px] px-2.5 py-1 rounded-lg bg-[var(--workspace-danger)] text-[var(--workspace-on-danger)] text-[11px] font-semibold"
                >
                  Confirm Clear ({entries.length})
                </button>
                <button
                  type="button"
                  onClick={() => setConfirmClearLogs(false)}
                  className="min-h-[34px] px-2 py-1 rounded-lg border border-[var(--workspace-border)] text-[11px]"
                >
                  Cancel
                </button>
              </div>
            )}
          </div>
        </div>

        {showLogViewer && (
          <div
            id={logViewerId}
            className="space-y-2.5 border border-[var(--workspace-border)] rounded-xl p-3 bg-[var(--workspace-canvas)]"
          >
            <div className="flex flex-wrap items-center gap-1.5 text-xs">
              {(
                [
                  ['all', `All (${entries.length})`],
                  ['errors', `Errors & Crashes (${errorEntriesCount})`],
                  ['memory', `Memory (${memoryEntriesCount})`],
                ] as const
              ).map(([key, label]) => (
                <button
                  key={key}
                  type="button"
                  aria-pressed={logFilter === key}
                  onClick={() => setLogFilter(key)}
                  className={`min-h-[30px] px-2.5 py-1 rounded-lg text-[11px] font-semibold ${
                    logFilter === key
                      ? 'bg-[var(--workspace-accent-fill)] text-[var(--workspace-accent-on-fill)]'
                      : 'bg-[var(--workspace-surface)] text-[var(--workspace-muted)] border border-[var(--workspace-border)]'
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>

            {filteredEntries.length === 0 ? (
              <p className="text-xs text-[var(--workspace-muted)] py-3 text-center">
                No diagnostic entries match this filter yet.
              </p>
            ) : (
              <div className="divide-y divide-[var(--workspace-border)] max-h-72 overflow-y-auto bg-[var(--workspace-surface)] rounded-lg border border-[var(--workspace-border)]">
                {filteredEntries.slice(0, 80).map((entry) => {
                  const isExpanded = expandedLogId === entry.id;
                  const levelColor =
                    entry.level === 'fatal' || entry.level === 'error'
                      ? 'text-[var(--workspace-danger)]'
                      : entry.level === 'warn'
                      ? 'text-[var(--workspace-terracotta)]'
                      : 'text-[var(--workspace-sage)]';

                  return (
                    <div key={entry.id} className="p-2.5 text-[11px] space-y-1">
                      <button
                        type="button"
                        aria-expanded={isExpanded}
                        aria-controls={`${basePanelId}-log-${entry.id}`}
                        onClick={() => setExpandedLogId(isExpanded ? null : entry.id)}
                        className="w-full min-h-[44px] sm:min-h-0 py-1 text-left flex items-start justify-between gap-2"
                      >
                        <div className="min-w-0 space-y-0.5">
                          <div className="font-mono flex flex-wrap items-center gap-1.5">
                            <span className={`font-bold uppercase ${levelColor}`}>
                              {entry.level}
                            </span>
                            <span className="text-[var(--workspace-muted)]">
                              [{entry.category}] · {entry.route}
                            </span>
                            {entry.memory?.heapPercent !== null &&
                              entry.memory?.heapPercent !== undefined && (
                                <span className="text-[var(--workspace-muted)]">
                                  · heap {entry.memory.heapPercent}%
                                </span>
                              )}
                          </div>
                          <div className="font-medium text-[var(--workspace-ink)] break-words">
                            {entry.message}
                          </div>
                        </div>
                        <span className="font-mono text-[10px] text-[var(--workspace-muted)] shrink-0">
                          {new Date(entry.timestampMs).toLocaleTimeString('en-US')}
                        </span>
                      </button>

                      {isExpanded && (
                        <div
                          id={`${basePanelId}-log-${entry.id}`}
                          className="pt-1.5 border-t border-[var(--workspace-border)]/60 space-y-1 font-mono text-[10px] text-[var(--workspace-muted)]"
                        >
                          <div>UTC: {entry.timestampIso}</div>
                          {entry.details && (
                            <pre className="whitespace-pre-wrap break-words bg-[var(--workspace-canvas)] p-2 rounded">
                              {entry.details}
                            </pre>
                          )}
                          {entry.stack && (
                            <pre className="whitespace-pre-wrap break-words bg-[var(--workspace-canvas)] p-2 rounded text-[var(--workspace-danger)]">
                              {entry.stack}
                            </pre>
                          )}
                          {entry.componentStack && (
                            <pre className="whitespace-pre-wrap break-words bg-[var(--workspace-canvas)] p-2 rounded">
                              {entry.componentStack}
                            </pre>
                          )}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}
      </div>
    </>
  );
}
