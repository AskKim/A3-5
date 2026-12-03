/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */

/**
 * PART 1 — FOR HUMANS: Self-service database health check and auto-repair.
 * PART 2 — FOR AI / DEVELOPERS: `DiagnosticsDatabaseHealthCard` moved verbatim out of `DiagnosticsAndSupportPanel`; it takes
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

export type DiagnosticsDatabaseHealthCardProps = Pick<
  DiagnosticsBindings,
  | 'actionLock'
  | 'busyAction'
  | 'healthRepairsList'
  | 'healthReport'
  | 'onLocateConflicts'
  | 'onRepairDatabaseHealth'
  | 'onScanDatabaseHealth'
  | 'setHealthRepairsList'
  | 'setHealthReport'
  | 'snapshot'
>;

export function DiagnosticsDatabaseHealthCard(props: DiagnosticsDatabaseHealthCardProps) {
  const {
    actionLock,
    busyAction,
    healthRepairsList,
    healthReport,
    onLocateConflicts,
    onRepairDatabaseHealth,
    onScanDatabaseHealth,
    setHealthRepairsList,
    setHealthReport,
    snapshot,
  } = props;

  return (
    <>
      {/* Self-Service Database Health Check & Non-Destructive Auto-Repair */}
      <div className="p-4 rounded-xl bg-[var(--workspace-canvas)] border border-[var(--workspace-border)] space-y-3">
        <div className="flex flex-wrap items-start justify-between gap-2">
          <div>
            <div className="text-xs font-semibold text-[var(--workspace-ink)]">
              Self-Service Database Health Check &amp; Auto-Repair
            </div>
            <p className="text-[11px] text-[var(--workspace-muted)] mt-0.5">
              Scans for hidden species records, broken/circular parent links, or missing cover
              photos and fixes them safely without deleting any records.
            </p>
          </div>
          <button
            type="button"
            disabled={busyAction}
            onClick={() => {
              setHealthRepairsList(null);
              const report = onScanDatabaseHealth();
              setHealthReport(report);
            }}
            className="min-h-[36px] max-w-full px-3 py-1.5 rounded-xl border border-[var(--workspace-border)] bg-[var(--workspace-surface)] text-xs font-semibold hover:bg-[var(--workspace-subtle)] inline-flex items-center gap-1.5"
          >
            <Wrench className="w-3.5 h-3.5 text-[var(--workspace-sage)] shrink-0" aria-hidden="true" />
            <span>Scan Herd &amp; DB Health</span>
          </button>
        </div>

        {healthReport && (
          <div
            className={`p-3 rounded-xl border text-xs space-y-2 ${
              healthReport.healthy
                ? 'bg-[var(--workspace-sage-tint)] border-[var(--workspace-sage)]'
                : 'bg-[var(--workspace-terracotta-tint)] border-[var(--workspace-terracotta)]'
            }`}
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="font-semibold flex items-center gap-1.5">
                {healthReport.healthy ? (
                  <>
                    <Check className="w-4 h-4 text-[var(--workspace-sage)] shrink-0" aria-hidden="true" />
                    All Clear — {snapshot.animals.length} animals,{' '}
                    {(snapshot.animalPhotos ?? []).length} photos, and{' '}
                    {snapshot.speciesProfiles.length} species hubs passed all integrity checks.
                  </>
                ) : (
                  <>
                    <ShieldAlert
                      className="w-4 h-4 text-[var(--workspace-terracotta)] shrink-0"
                      aria-hidden="true"
                    />
                    Found {healthReport.totalIssueCount} structural issue(s) across{' '}
                    {healthReport.issues.length} check(s)
                  </>
                )}
              </div>

              {healthReport.autoRepairableCount > 0 && (
                <button
                  type="button"
                  disabled={busyAction}
                  onClick={() =>
                    void actionLock.runLocked(async () => {
                      const res = await onRepairDatabaseHealth();
                      if (res) {
                        setHealthReport(res.reportAfter);
                        setHealthRepairsList(res.repairsApplied);
                      }
                    })
                  }
                  className="min-h-[34px] px-3 py-1 rounded-lg bg-[var(--workspace-sage)] text-[var(--workspace-on-sage)] text-[11px] font-semibold whitespace-nowrap disabled:opacity-60"
                >
                  Save Snapshot &amp; Auto-Repair (Zero Data Loss)
                </button>
              )}
            </div>

            {!healthReport.healthy && (
              <ul className="space-y-1.5 text-[11px]">
                {healthReport.issues.map((issue) => (
                  <li
                    key={issue.code}
                    className="p-2 rounded-lg bg-[var(--workspace-surface)] border border-[var(--workspace-border)] flex flex-wrap items-start justify-between gap-2"
                  >
                    <div className="min-w-0 flex-1">
                      <div className="font-semibold text-[var(--workspace-ink)]">{issue.title}</div>
                      <div className="text-[var(--workspace-muted)]">{issue.detail}</div>
                    </div>
                    {onLocateConflicts &&
                      (issue.code === 'DUPLICATE_SPECIES_TATTOO' ||
                        issue.code === 'PARENT_SEX_MISMATCH') && (
                        <button
                          type="button"
                          onClick={onLocateConflicts}
                          className="min-h-[30px] max-w-full px-2.5 py-1 rounded-lg bg-[var(--workspace-sage)] text-[var(--workspace-on-sage)] text-[11px] font-semibold"
                        >
                          Locate Conflicts in Herd
                        </button>
                      )}
                  </li>
                ))}
              </ul>
            )}
          </div>
        )}

        {healthRepairsList && healthRepairsList.length > 0 && (
          <div className="p-3 rounded-xl bg-[var(--workspace-sage-tint)] border border-[var(--workspace-sage)] text-xs space-y-1">
            <div className="font-semibold">
              Applied {healthRepairsList.length} safe repair(s) (safety snapshot saved first):
            </div>
            <ul className="list-disc pl-4 text-[11px] space-y-0.5">
              {healthRepairsList.slice(0, 10).map((item, idx) => (
                <li key={idx}>{item}</li>
              ))}
            </ul>
          </div>
        )}
      </div>
    </>
  );
}
