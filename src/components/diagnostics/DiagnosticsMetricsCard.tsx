/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */

/**
 * PART 1 — FOR HUMANS: Live metrics grid: stored logs, errors/crashes, memory warnings and live heap.
 * PART 2 — FOR AI / DEVELOPERS: `DiagnosticsMetricsCard` moved verbatim out of `DiagnosticsAndSupportPanel`; it takes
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

export type DiagnosticsMetricsCardProps = Pick<
  DiagnosticsBindings,
  | 'config'
  | 'currentHeapLimit'
  | 'currentHeapPct'
  | 'currentHeapUsed'
  | 'entries'
  | 'errorEntriesCount'
  | 'summary'
>;

export function DiagnosticsMetricsCard(props: DiagnosticsMetricsCardProps) {
  const {
    config,
    currentHeapLimit,
    currentHeapPct,
    currentHeapUsed,
    entries,
    errorEntriesCount,
    summary,
  } = props;

  return (
    <>
          {/* Live Metrics & Retention Controls */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-xs">
        <div className="p-2.5 rounded-xl bg-[var(--workspace-canvas)] border border-[var(--workspace-border)]">
          <div className="text-[11px] text-[var(--workspace-muted)]">Stored Logs</div>
          <div className="font-mono font-semibold tabular-nums mt-0.5">{entries.length}</div>
          <div className="text-[10px] text-[var(--workspace-muted)] mt-0.5">
            of 500 cap · {config.retentionDays}-day window
          </div>
        </div>
        <div className="p-2.5 rounded-xl bg-[var(--workspace-canvas)] border border-[var(--workspace-border)]">
          <div className="text-[11px] text-[var(--workspace-muted)]">Errors / Crashes</div>
          <div
            className={`font-mono font-semibold tabular-nums mt-0.5 ${
              errorEntriesCount > 0 ? 'text-[var(--workspace-danger)]' : ''
            }`}
          >
            {errorEntriesCount}
          </div>
        </div>
        <div className="p-2.5 rounded-xl bg-[var(--workspace-canvas)] border border-[var(--workspace-border)]">
          <div className="text-[11px] text-[var(--workspace-muted)]">Memory Alerts</div>
          <div
            className={`font-mono font-semibold tabular-nums mt-0.5 ${
              (summary?.memoryWarningCount || 0) > 0 ? 'text-[var(--workspace-terracotta)]' : ''
            }`}
          >
            {summary?.memoryWarningCount ?? 0}
          </div>
        </div>
        <div className="p-2.5 rounded-xl bg-[var(--workspace-canvas)] border border-[var(--workspace-border)]">
          <div className="text-[11px] text-[var(--workspace-muted)]">JS Heap RAM</div>
          <div className="font-mono font-semibold tabular-nums mt-0.5 truncate">
            {currentHeapUsed !== null && currentHeapUsed !== undefined
              ? `${formatByteSizePure(currentHeapUsed)}${
                  currentHeapPct !== null && currentHeapPct !== undefined
                    ? ` (${currentHeapPct}%)`
                    : ''
                }`
              : 'OS Managed'}
          </div>
          {currentHeapLimit !== null && currentHeapLimit !== undefined && (
            <div className="text-[10px] font-mono text-[var(--workspace-muted)] truncate">
              Limit: {formatByteSizePure(currentHeapLimit)}
            </div>
          )}
        </div>
      </div>

    </>
  );
}
