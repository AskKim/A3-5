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
  HardDrive,
  Image as ImageIcon,
  RefreshCw,
  Trash2,
} from 'lucide-react';

import {
  formatByteSizePure,
} from '../../domain/imageOptimizationSpec';

import {
  verifyStorageQuotaForDiagnosticAction,
} from '../../app/ports/storageProtection';

import type { DiagnosticsBindings } from './useDiagnosticsBindings';

const CARD = 'p-2.5 rounded-lg bg-[var(--workspace-surface)] border border-[var(--workspace-border)]';
const MUTED = 'text-[var(--workspace-muted)]';
const MONO = 'font-mono font-semibold text-[var(--workspace-ink)] mt-0.5';
const INK_MED = 'font-medium text-[var(--workspace-ink)]';
const ROW = 'flex flex-wrap items-center gap-2';

type DiagnosticsPhotoPrunerCardProps = Pick<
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
                Shows how much space photos use and what they belong to. Removes images left behind
                by deleted animals, shrinks oversized photos to your saved size setting, or replaces
                full-size copies with small thumbnails.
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
              className="min-h-[44px] max-w-full px-3 py-1.5 rounded-xl border border-[var(--workspace-border)] bg-[var(--workspace-surface)] text-xs font-semibold hover:bg-[var(--workspace-subtle)] inline-flex items-center gap-1.5 disabled:opacity-55"
            >
              <ImageIcon className="w-3.5 h-3.5 text-[var(--workspace-sage)] shrink-0" aria-hidden="true" />
              <span>Analyze Photo Storage</span>
            </button>
          </div>

          {photoFootprint && (
            <div className="space-y-3">
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 text-[11px]">
                <div className={CARD}>
                  <div className={MUTED}>Total Stored</div>
                  <div className={MONO}>
                    {photoFootprint.totalPhotoCount} photo
                    {photoFootprint.totalPhotoCount === 1 ? '' : 's'} ·{' '}
                    {formatByteSizePure(photoFootprint.totalStoredBytes)}
                  </div>
                </div>
                <div className={CARD}>
                  <div className={MUTED}>Orphan Attachments</div>
                  <div className={MONO}>
                    {photoFootprint.orphanPhotoIds.length} ·{' '}
                    {formatByteSizePure(photoFootprint.orphanBytes)}
                  </div>
                </div>
                <div className={CARD}>
                  <div className={MUTED}>
                    Oversized (&gt;{photoFootprint.activePresetMaxDimension}px)
                  </div>
                  <div className={MONO}>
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
                        <span className={INK_MED}>{sp.species}</span>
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

              <div className={ROW}>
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
                    className="min-h-[44px] px-3 py-1.5 rounded-lg border border-[var(--workspace-border)] bg-[var(--workspace-surface)] text-[11px] font-semibold hover:bg-[var(--workspace-subtle)] inline-flex items-center gap-1.5 disabled:opacity-50"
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
                    className="min-h-[44px] px-3 py-1.5 rounded-lg bg-[var(--workspace-sage)] text-[var(--workspace-on-sage)] text-[11px] font-semibold inline-flex items-center gap-1.5 disabled:opacity-50"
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
                    className="min-h-[44px] px-3 py-1.5 rounded-lg border border-[var(--workspace-border)] bg-[var(--workspace-surface)] text-[11px] font-semibold text-[var(--workspace-terracotta)] hover:bg-[var(--workspace-subtle)] disabled:opacity-50"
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
                  <p className={INK_MED}>
                    The app saves a backup copy first. Then it replaces each full-size photo with
                    its thumbnail. Every photo entry and caption stays as it is (~
                    {formatByteSizePure(photoFootprint.estimatedReclaimableFullResBytes)}{' '}
                    can be freed).
                  </p>
                  <div className={ROW}>
                    <button
                      type="button"
                      disabled={busyAction}
                      onClick={() =>
                        void actionLock.runLocked(async () => {
                          const preflight = await verifyStorageQuotaForDiagnosticAction({
                            operation: 'photo_reoptimize',
                            operationLabel: 'Full-Size Photo Compaction',
                            estimatedRequiredBytes: Math.min(
                              Math.max(
                                photoFootprint.estimatedReclaimableFullResBytes,
                                1024 * 1024
                              ),
                              5 * 1024 * 1024
                            ),
                          });
                          if (!preflight.allowed) {
                            setPhotoMaintenanceFeedback(`${preflight.headline} — ${preflight.detail}`);
                            return;
                          }
                          try {
                            const res = await onPruneFullResPhotoPayloads();
                            setConfirmPruneFullRes(false);
                            const refreshed = await onAnalyzePhotoFootprint();
                            if (refreshed) setPhotoFootprint(refreshed);
                            if (onRefreshStorageStatus) void onRefreshStorageStatus();
                            setPhotoMaintenanceFeedback(
                              res.prunedCount > 0
                                ? `Compacted ${res.prunedCount} full-size photo(s) to thumbnails, freeing ${formatByteSizePure(res.reclaimedBytes)}.`
                                : 'No full-size photos needed compacting.'
                            );
                          } catch {
                            // Best-effort UI arm: the stop message below tells the person what to check, so nothing is logged twice.
                            setConfirmPruneFullRes(false);
                            setPhotoMaintenanceFeedback(
                              'Compaction stopped before it finished. The backup copy or the save did not go through. Run Analyze Photo Storage to see what is left.'
                            );
                          }
                        })
                      }
                      className="min-h-[44px] px-3 py-1 rounded-lg bg-[var(--workspace-terracotta-button)] text-[var(--workspace-accent-on-fill)] font-semibold disabled:opacity-60"
                    >
                      Confirm Compact to Thumbnails
                    </button>
                    <button
                      type="button"
                      onClick={() => setConfirmPruneFullRes(false)}
                      className="min-h-[44px] px-3 py-1 rounded-lg border border-[var(--workspace-border)] bg-[var(--workspace-surface)]"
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
