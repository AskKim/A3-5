/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */

/**
 * PART 1 — FOR HUMANS: The honest storage-persistence and native-container truth card.
 * PART 2 — FOR AI / DEVELOPERS: `DiagnosticsStorageCard` moved verbatim out of `DiagnosticsAndSupportPanel`; it takes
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

export type DiagnosticsStorageCardProps = Pick<
  DiagnosticsBindings,
  | 'emergencyTraceCount'
  | 'entries'
  | 'nativeDiagDescId'
  | 'platformBridge'
  | 'resolvedStorageStatus'
  | 'snapshot'
>;

export function DiagnosticsStorageCard(props: DiagnosticsStorageCardProps) {
  const {
    emergencyTraceCount,
    entries,
    nativeDiagDescId,
    platformBridge,
    resolvedStorageStatus,
    snapshot,
  } = props;

  return (
    <>
      {/* Honest Storage Persistence & Native Container Isolation Truth Card */}
      {resolvedStorageStatus && (
        <div className="p-3.5 rounded-xl bg-[var(--workspace-canvas)] border border-[var(--workspace-border)] text-xs space-y-1.5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="font-semibold text-[var(--workspace-ink)]">
              Storage Persistence &amp; Container Status
            </span>
            <span className="font-mono text-[11px] text-[var(--workspace-muted)]">
              navigator.storage.persisted() = {String(resolvedStorageStatus.persisted)}
            </span>
          </div>

          {resolvedStorageStatus.isNativeWrapper ? (
            <div className="space-y-1 text-[11px] text-[var(--workspace-muted)]">
              <p>
                Running inside native wrapper container ({platformBridge.shellType}). Browser{' '}
                <span className="font-mono">navigator.storage.persisted()</span> honestly reports{' '}
                <span className="font-mono">{String(resolvedStorageStatus.persisted)}</span> in WebView;
                data stays isolated inside the app&apos;s private sandbox.
              </p>
              {resolvedStorageStatus.nativeContainerInfo ? (
                <div className="space-y-0.5 font-mono text-[11px] text-[var(--workspace-ink)]">
                  <div>
                    WebView:{' '}
                    {resolvedStorageStatus.nativeContainerInfo.webViewPackage || 'System WebView'}{' '}
                    {resolvedStorageStatus.nativeContainerInfo.webViewVersion || 'unknown'}
                  </div>
                  {(resolvedStorageStatus.nativeContainerInfo.opfsSupportedInWebView === false ||
                    (typeof resolvedStorageStatus.nativeContainerInfo.webViewMajorVersion ===
                      'number' &&
                      resolvedStorageStatus.nativeContainerInfo.webViewMajorVersion < 109)) && (
                    <div className="font-sans text-[11px] text-[var(--workspace-terracotta)] font-medium">
                      WebView &lt;109 detected: OPFS is unavailable in this WebView; using
                      IndexedDB/SQLite fallback safely.
                    </div>
                  )}
                  {typeof resolvedStorageStatus.nativeContainerInfo.vaultSnapshotCount ===
                    'number' && (
                    <div>
                      Native Backup Vault:{' '}
                      {resolvedStorageStatus.nativeContainerInfo.vaultSnapshotCount} snapshot(s)
                      {typeof resolvedStorageStatus.nativeContainerInfo.vaultTotalBytes ===
                      'number'
                        ? ` (${formatByteSizePure(
                            resolvedStorageStatus.nativeContainerInfo.vaultTotalBytes
                          )})`
                        : ''}
                      {resolvedStorageStatus.nativeContainerInfo.lastVaultBackupAt
                        ? ` · last ${resolvedStorageStatus.nativeContainerInfo.lastVaultBackupAt}`
                        : ''}
                    </div>
                  )}
                </div>
              ) : (
                <div>Native container metadata unavailable or timed out (400ms).</div>
              )}
            </div>
          ) : (
            <p className="text-[11px] text-[var(--workspace-muted)]">
              Standard browser session · persistent lock:{' '}
              {resolvedStorageStatus.persisted ? 'granted' : 'best-effort'}.
            </p>
          )}
        </div>
      )}

      {platformBridge.getCapabilities().hasNativeBridge && (
        <div className="p-3.5 rounded-xl bg-[var(--workspace-canvas)] border border-[var(--workspace-border)] flex flex-wrap items-center justify-between gap-3 text-xs">
          <div className="space-y-0.5 min-w-0 flex-1">
            <div className="font-semibold text-[var(--workspace-ink)]">
              Native Wrapper Diagnostics &amp; Vault Inspector
            </div>
            <p id={nativeDiagDescId} className="text-[11px] text-[var(--workspace-muted)]">
              Open the native Android wrapper diagnostics dialog to inspect WebView runtime info,
              storage truth metrics, native backup vault snapshots, and ring-buffer events.
            </p>
          </div>
          <button
            type="button"
            aria-describedby={nativeDiagDescId}
            onClick={() => {
              platformBridge.openDevPanel?.();
            }}
            className="min-h-[44px] sm:min-h-[38px] px-3.5 py-2 rounded-xl bg-[var(--workspace-sage)] text-[var(--workspace-on-sage)] text-xs font-semibold inline-flex items-center justify-center gap-1.5 shrink-0"
          >
            <Wrench className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span>Android Wrapper Diagnostics</span>
          </button>
        </div>
      )}

      {emergencyTraceCount > 0 && (
        <div
          role="status"
          className="p-3 rounded-xl bg-[var(--workspace-terracotta-tint)] border border-[var(--workspace-terracotta)] text-xs text-[var(--workspace-ink)]"
        >
          <strong>Emergency Session Trace Active ({emergencyTraceCount}):</strong> Primary browser storage
          could not accept one or more crash entries, so compact traces were preserved in{' '}
          <span className="font-mono">sessionStorage</span> and merged into the log viewer below.
        </div>
      )}

    </>
  );
}
