/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The feed batch modal tag-photo capture box, OCR progress bar, candidate lot chips, stored photo preview and raw OCR text.
 * PART 2 — FOR AI / DEVELOPERS: Pure move from `FeedLedgerBatchModal.tsx`; same markup, handlers and wording, no state of its own.
 */

import { formatByteSizePure } from '../../domain/imageOptimizationSpec';
import { formatReadableDate, todayDateIso } from '../../domain/models';
import { Camera, Image as ImageIcon, Sparkles } from 'lucide-react';

import type { FeedLedgerBindings } from './useFeedLedgerBindings';

export function FeedLedgerBatchModalOcrCapture({
  batchDraft,
  fileInputRef,
  handleTagPhotoSelected,
  ocrProgress,
  ocrResult,
  setBatchDraft,
  setShowRawOcrText,
  showRawOcrText,
}: Pick<
  FeedLedgerBindings,
  | 'batchDraft'
  | 'fileInputRef'
  | 'handleTagPhotoSelected'
  | 'ocrProgress'
  | 'ocrResult'
  | 'setBatchDraft'
  | 'setShowRawOcrText'
  | 'showRawOcrText'
>) {
  return (
    <>
              {/* Pre-Compression OCR Capture Box */}
              <div className="rounded-2xl border border-[var(--workspace-border)] bg-[var(--workspace-canvas)] p-4 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <div className="text-xs font-semibold text-[var(--workspace-ink)] flex items-center gap-1.5">
                      <Sparkles className="w-4 h-4 text-[var(--workspace-sage)]" aria-hidden="true" />
                      Feed Bag Tag / Receipt Scanner (Pre-Compression OCR)
                    </div>
                    <div className="text-[11px] text-[var(--workspace-muted)]">
                      Snap the sewn paper feed tag or receipt; detected lot codes appear as
                      one-tap pills below.
                    </div>
                  </div>
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept="image/*"
                    capture="environment"
                    tabIndex={-1}
                    onChange={(e) => void handleTagPhotoSelected(e)}
                    className="sr-only"
                  />
                  <button
                    type="button"
                    disabled={ocrProgress.busy}
                    onClick={() => fileInputRef.current?.click()}
                    className="min-h-[40px] px-3.5 py-2 rounded-xl bg-[var(--workspace-sage)] text-[var(--workspace-on-sage)] text-xs font-semibold inline-flex items-center gap-1.5 disabled:opacity-55"
                  >
                    <Camera className="w-4 h-4" aria-hidden="true" />
                    {batchDraft.tagPhotoDataUrl || batchDraft.tagPhotoThumbnailDataUrl
                      ? 'Rescan Tag Photo'
                      : 'Scan / Upload Tag'}
                  </button>
                </div>

                {ocrProgress.busy && (
                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between text-[11px] text-[var(--workspace-muted)]">
                      <span>{ocrProgress.stage}</span>
                      <span className="font-mono tabular-nums">{ocrProgress.pct}%</span>
                    </div>
                    <div className="h-2 w-full rounded-full bg-[var(--workspace-surface)] border border-[var(--workspace-border)] overflow-hidden">
                      <div
                        className="h-full bg-[var(--workspace-sage)] transition-all"
                        style={{ width: `${ocrProgress.pct}%` }}
                      />
                    </div>
                  </div>
                )}

                {ocrResult?.warningMessage && (
                  <div className="rounded-xl bg-[var(--workspace-terracotta-tint)] border border-[var(--workspace-terracotta)]/50 px-3 py-2 text-xs text-[var(--workspace-ink)]">
                    {ocrResult.warningMessage}
                  </div>
                )}

                {ocrResult &&
                  ocrResult.parsed.lotCandidates.length === 0 &&
                  !ocrResult.warningMessage && (
                    <p className="text-[11px] text-[var(--workspace-muted)]">
                      No lot number was detected on that photo. Type the lot number above.
                    </p>
                  )}

                {ocrResult && ocrResult.parsed.lotCandidates.length > 0 && (
                  <div className="space-y-1.5">
                    <div className="text-[11px] font-medium text-[var(--workspace-muted)]">
                      Detected Lot Candidates ({ocrResult.engine} · {ocrResult.confidence}% conf.):
                    </div>
                    <div className="flex flex-wrap gap-1.5">
                      {ocrResult.parsed.lotCandidates.map((cand) => {
                        const active = batchDraft.lotNumber.trim().toUpperCase() === cand;
                        return (
                          <button
                            key={cand}
                            type="button"
                            onClick={() =>
                              setBatchDraft((prev) => ({
                                ...prev,
                                lotNumber: cand,
                              }))
                            }
                            className={`min-h-[32px] px-2.5 py-1 rounded-lg border font-mono text-xs font-semibold ${
                              active
                                ? 'bg-[var(--workspace-sage)] border-[var(--workspace-sage)] text-[var(--workspace-on-sage)]'
                                : 'bg-[var(--workspace-surface)] border-[var(--workspace-border)] text-[var(--workspace-ink)]'
                            }`}
                          >
                            {cand}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                )}

                {(batchDraft.tagPhotoDataUrl || batchDraft.tagPhotoThumbnailDataUrl) && (
                  <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
                    <div className="flex items-center gap-3">
                      <img
                        src={batchDraft.tagPhotoThumbnailDataUrl || batchDraft.tagPhotoDataUrl}
                        alt="Captured feed tag preview"
                        className="w-16 h-16 rounded-xl object-cover border border-[var(--workspace-border)]"
                      />
                      <div className="text-[11px] text-[var(--workspace-muted)] space-y-0.5">
                        <div className="font-semibold text-[var(--workspace-ink)] inline-flex items-center gap-1">
                          <ImageIcon className="w-3.5 h-3.5 text-[var(--workspace-sage)]" aria-hidden="true" />
                          Tag photo stored compactly
                        </div>
                        <div className="font-mono tabular-nums">
                          {formatByteSizePure(batchDraft.tagPhotoBytes || 0)} · Captured{' '}
                          {formatReadableDate(batchDraft.tagPhotoCapturedDateIso || todayDateIso())}
                        </div>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() =>
                        setBatchDraft((prev) => ({
                          ...prev,
                          tagPhotoDataUrl: undefined,
                          tagPhotoThumbnailDataUrl: undefined,
                          tagPhotoBytes: undefined,
                        }))
                      }
                      className="min-h-[34px] px-2.5 py-1 rounded-lg border border-[var(--workspace-border)] text-xs text-[var(--workspace-muted)] hover:text-[var(--workspace-danger)]"
                    >
                      Remove Photo
                    </button>
                  </div>
                )}

                {batchDraft.ocrRawText && (
                  <div>
                    <button
                      type="button"
                      onClick={() => setShowRawOcrText((v) => !v)}
                      className="text-[11px] font-medium text-[var(--workspace-sage)] underline"
                    >
                      {showRawOcrText ? 'Hide Raw OCR Text' : 'Inspect Raw OCR Text'}
                    </button>
                    {showRawOcrText && (
                      <pre
                        role="region"
                        tabIndex={0}
                        aria-label="Raw OCR text for this batch"
                        className="mt-1.5 max-h-28 overflow-y-auto rounded-lg bg-[var(--workspace-surface)] border border-[var(--workspace-border)] p-2 text-[10.5px] font-mono whitespace-pre-wrap text-[var(--workspace-muted)] scrollbar-themed"
                      >
                        {batchDraft.ocrRawText}
                      </pre>
                    )}
                  </div>
                )}
              </div>
    </>
  );
}
