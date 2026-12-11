/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */

/**
 * PART 1 — FOR HUMANS: Photo storage footprint and orphan-attachment pruner.
 * PART 2 — FOR AI / DEVELOPERS: `DiagnosticsPhotoPrunerCard` moved verbatim out of `DiagnosticsAndSupportPanel`; it takes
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

export type DiagnosticsPhotoPrunerCardProps = Pick<
  DiagnosticsBindings,
  | 'actionLock'
  | 'busyAction'
  | 'confirmPruneFullRes'
  | 'onAnalyzePhotoFootprint'
  | 'onPruneFullResPhotoPayloads'
  | 'onPruneOrphanPhotos'
  | 'onRefreshStorageStatus'
  | 'onReoptimizeOversizedPhotos'
  | 'photoFootprint'
  | 'photoMaintenanceFeedback'
  | 'setConfirmPruneFullRes'
  | 'setPhotoFootprint'
  | 'setPhotoMaintenanceFeedback'
  | 'snapshot'
>;

export function DiagnosticsPhotoPrunerCard(props: DiagnosticsPhotoPrunerCardProps) {
  const {
    actionLock,
    busyAction,
    confirmPruneFullRes,
    onAnalyzePhotoFootprint,
    onPruneFullResPhotoPayloads,
    onPruneOrphanPhotos,
    onRefreshStorageStatus,
    onReoptimizeOversizedPhotos,
    photoFootprint,
    photoMaintenanceFeedback,
    setConfirmPruneFullRes,
    setPhotoFootprint,
    setPhotoMaintenanceFeedback,
    snapshot,
  } = props;

  return (
    <>
          {/* Photo Storage & Orphan Attachment Pruner (IMP-023) */}
          {onAnalyzePhotoFootprint && (
        <div className="p-4 rounded-xl bg-[var(--workspace-canvas)] border border-[var(--workspace-border)] space-y-3">
          <div className="flex flex-wrap items-start justify-between gap-2">
            <div>
              <div className="text-xs font-semibold text-[var(--workspace-ink)] flex items-center gap-1.5">
                <HardDrive className="w-3.5 h-3.5 text-[var(--workspace-sage)]" aria-hidden="true" />
                <span>Photo Storage &amp; Orphan Attachment Pruner</span>
              </div>
              <p className="text-[11px] text-[var(--workspace-muted)] mt-0.5">
                Audits per-species photo byte usage, cleans orphan images left by deleted animals,
                re-compresses oversized photos under your active preset, or compacts full-res
                copies down to crisp thumbnails.
              </p>
            </div>
            <button
              type="button"
              disabled={busyAction}
              onClick={() =>
                void actionLock.runLocked(async () => {
                  setPhotoMaintenanceFeedback(null);
                  setConfirmPruneFullRes(false);
                  const rep = await onAnalyzePhotoFootprint();
                  setPhotoFootprint(rep);
                  if (rep) {
                    setPhotoMaintenanceFeedback(
                      `Scanned ${rep.totalPhotoCount} photo(s) (${formatByteSizePure(rep.totalStoredBytes)}): ${rep.orphanPhotoIds.length} orphan(s), ${rep.oversizedPhotoIds.length} oversized, ${rep.fullResPrunableIds.length} compactable.`
                    );
                  }
                })
              }
              className="min-h-[36px] max-w-full px-3 py-1.5 rounded-xl border border-[var(--workspace-border)] bg-[var(--workspace-surface)] text-xs font-semibold hover:bg-[var(--workspace-subtle)] inline-flex items-center gap-1.5 disabled:opacity-55"
            >
              <ImageIcon className="w-3.5 h-3.5 text-[var(--workspace-sage)] shrink-0" aria-hidden="true" />
              <span>Analyze Photo Storage</span>
            </button>
          </div>

          {photoFootprint && (
            <div className="space-y-3">
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 text-[11px]">
                <div className="p-2.5 rounded-lg bg-[var(--workspace-surface)] border border-[var(--workspace-border)]">
                  <div className="text-[var(--workspace-muted)]">Total Stored</div>
                  <div className="font-mono font-semibold text-[var(--workspace-ink)] mt-0.5">
                    {photoFootprint.totalPhotoCount} photo
                    {photoFootprint.totalPhotoCount === 1 ? '' : 's'} ·{' '}
                    {formatByteSizePure(photoFootprint.totalStoredBytes)}
                  </div>
                </div>
                <div className="p-2.5 rounded-lg bg-[var(--workspace-surface)] border border-[var(--workspace-border)]">
                  <div className="text-[var(--workspace-muted)]">Orphan Attachments</div>
                  <div className="font-mono font-semibold text-[var(--workspace-ink)] mt-0.5">
                    {photoFootprint.orphanPhotoIds.length} ·{' '}
                    {formatByteSizePure(photoFootprint.orphanBytes)}
                  </div>
                </div>
                <div className="p-2.5 rounded-lg bg-[var(--workspace-surface)] border border-[var(--workspace-border)]">
                  <div className="text-[var(--workspace-muted)]">
                    Oversized (&gt;{photoFootprint.activePresetMaxDimension}px)
                  </div>
                  <div className="font-mono font-semibold text-[var(--workspace-ink)] mt-0.5">
                    {photoFootprint.oversizedPhotoIds.length} ·{' '}
                    {formatByteSizePure(photoFootprint.oversizedBytes)}
                  </div>
                </div>
              </div>

              {photoFootprint.speciesBreakdown.length > 0 && (
                <div className="rounded-lg bg-[var(--workspace-surface)] border border-[var(--workspace-border)] overflow-hidden">
                  <div className="px-3 py-1.5 border-b border-[var(--workspace-border)] text-[11px] font-semibold text-[var(--workspace-muted)]">
                    Per-Species Photo Breakdown
                  </div>
                  <div
                    role="region"
                    tabIndex={0}
                    aria-label="Per-species photo breakdown"
                    className="divide-y divide-[var(--workspace-border)] max-h-40 overflow-y-auto text-[11px] scrollbar-themed"
                  >
                    {photoFootprint.speciesBreakdown.map((sp) => (
                      <div
                        key={sp.species}
                        className="px-3 py-1.5 flex flex-wrap items-center justify-between gap-2"
                      >
                        <span className="font-medium text-[var(--workspace-ink)]">{sp.species}</span>
                        <span className="font-mono text-[var(--workspace-muted)] tabular-nums">
                          {sp.photoCount} photo{sp.photoCount === 1 ? '' : 's'} ·{' '}
                          {formatByteSizePure(sp.storedBytes)}
                          {sp.orphanCount > 0 ? ` · ${sp.orphanCount} orphan` : ''}
                          {sp.oversizedCount > 0 ? ` · ${sp.oversizedCount} oversized` : ''}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              <div className="flex flex-wrap items-center gap-2">
                {onPruneOrphanPhotos && (
                  <button
                    type="button"
                    disabled={busyAction || photoFootprint.orphanPhotoIds.length === 0}
                    onClick={() =>
                      void actionLock.runLocked(async () => {
                        const res = await onPruneOrphanPhotos();
                        const refreshed = await onAnalyzePhotoFootprint();
                        if (refreshed) setPhotoFootprint(refreshed);
                        if (onRefreshStorageStatus) void onRefreshStorageStatus();
                        setPhotoMaintenanceFeedback(
                          res.removedCount > 0
                            ? `Removed ${res.removedCount} orphan photo(s), reclaiming ${formatByteSizePure(res.reclaimedBytes)}.`
                            : 'No orphan photo attachments needed removal.'
                        );
                      })
                    }
                    className="min-h-[36px] px-3 py-1.5 rounded-lg border border-[var(--workspace-border)] bg-[var(--workspace-surface)] text-[11px] font-semibold hover:bg-[var(--workspace-subtle)] inline-flex items-center gap-1.5 disabled:opacity-50"
                  >
                    <Trash2 className="w-3.5 h-3.5 text-[var(--workspace-terracotta)]" aria-hidden="true" />
                    Remove Orphan Photos ({photoFootprint.orphanPhotoIds.length})
                  </button>
                )}

                {onReoptimizeOversizedPhotos && (
                  <button
                    type="button"
                    disabled={busyAction || photoFootprint.oversizedPhotoIds.length === 0}
                    onClick={() =>
                      void actionLock.runLocked(async () => {
                        const preflight = await verifyStorageQuotaForDiagnosticAction({
                          operation: 'photo_reoptimize',
                          operationLabel: 'Photo Re-Optimization',
                          estimatedRequiredBytes: Math.min(
                            photoFootprint.oversizedBytes,
                            5 * 1024 * 1024
                          ),
                        });
                        if (!preflight.allowed) {
                          setPhotoMaintenanceFeedback(`${preflight.headline} — ${preflight.detail}`);
                          return;
                        }
                        const res = await onReoptimizeOversizedPhotos();
                        const refreshed = await onAnalyzePhotoFootprint();
                        if (refreshed) setPhotoFootprint(refreshed);
                        if (onRefreshStorageStatus) void onRefreshStorageStatus();
                        setPhotoMaintenanceFeedback(
                          res.updatedCount > 0
                            ? `Re-optimized ${res.updatedCount} of ${res.oversizedFound} oversized photo(s), reclaiming ${formatByteSizePure(res.reclaimedBytes)}.`
                            : `Checked ${res.oversizedFound} oversized photo(s) — existing files were already as compact as possible.`
                        );
                      })
                    }
                    className="min-h-[36px] px-3 py-1.5 rounded-lg bg-[var(--workspace-sage)] text-[var(--workspace-on-sage)] text-[11px] font-semibold inline-flex items-center gap-1.5 disabled:opacity-50"
                  >
                    <RefreshCw className="w-3.5 h-3.5" aria-hidden="true" />
                    Re-Optimize Oversized ({photoFootprint.oversizedPhotoIds.length})
                  </button>
                )}

                {onPruneFullResPhotoPayloads && !confirmPruneFullRes && (
                  <button
                    type="button"
                    disabled={busyAction || photoFootprint.fullResPrunableIds.length === 0}
                    onClick={() => setConfirmPruneFullRes(true)}
                    className="min-h-[36px] px-3 py-1.5 rounded-lg border border-[var(--workspace-border)] bg-[var(--workspace-surface)] text-[11px] font-semibold text-[var(--workspace-terracotta)] hover:bg-[var(--workspace-subtle)] disabled:opacity-50"
                  >
                    Compact Full-Res to Thumbnails ({photoFootprint.fullResPrunableIds.length} · ~
                    {formatByteSizePure(photoFootprint.estimatedReclaimableFullResBytes)})
                  </button>
                )}
              </div>

              {confirmPruneFullRes && onPruneFullResPhotoPayloads && (
                <div
                  role="alert"
                  className="p-3 rounded-lg bg-[var(--workspace-terracotta-tint)] border border-[var(--workspace-terracotta)] space-y-2 text-[11px]"
                >
                  <p className="font-medium text-[var(--workspace-ink)]">
                    A safety snapshot will be saved automatically first. Full-resolution image
                    payloads will be replaced with their crisp thumbnails while keeping every animal
                    photo entry and caption intact (~
                    {formatByteSizePure(photoFootprint.estimatedReclaimableFullResBytes)}{' '}
                    reclaimable).
                  </p>
                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      disabled={busyAction}
                      onClick={() =>
                        void actionLock.runLocked(async () => {
                          const res = await onPruneFullResPhotoPayloads();
                          setConfirmPruneFullRes(false);
                          const refreshed = await onAnalyzePhotoFootprint();
                          if (refreshed) setPhotoFootprint(refreshed);
                          setPhotoMaintenanceFeedback(
                            res.prunedCount > 0
                              ? `Compacted ${res.prunedCount} full-res photo(s) to thumbnails, reclaiming ${formatByteSizePure(res.reclaimedBytes)}.`
                              : 'No full-resolution photo payloads needed compacting.'
                          );
                        })
                      }
                      className="min-h-[34px] px-3 py-1 rounded-lg bg-[var(--workspace-terracotta)] text-white font-semibold disabled:opacity-60"
                    >
                      Confirm Compact to Thumbnails
                    </button>
                    <button
                      type="button"
                      onClick={() => setConfirmPruneFullRes(false)}
                      className="min-h-[34px] px-3 py-1 rounded-lg border border-[var(--workspace-border)] bg-[var(--workspace-surface)]"
                    >
                      Cancel
                    </button>
                  </div>
                </div>
              )}
            </div>
          )}

          {photoMaintenanceFeedback && (
            <div
              role="status"
              aria-live="polite"
              className="p-2.5 rounded-lg bg-[var(--workspace-sage-tint)] border border-[var(--workspace-sage)] text-[11px]"
            >
              {photoMaintenanceFeedback}
            </div>
          )}
        </div>
      )}
    </>
  );
}
