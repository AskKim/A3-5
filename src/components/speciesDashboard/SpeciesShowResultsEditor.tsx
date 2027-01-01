/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The per-animal results rows inside the show editor — placement, awards,
 * judge notes, legs and points, and the E-Leg certificate vault with its uploads and previews.
 * PART 2 — FOR AI / DEVELOPERS: IMP-513, carved from the show editor panel body. Moved verbatim;
 * the results state, herd lookup and every update/upload handler stay in the screen and arrive as
 * props, so a results edit or an E-Leg upload writes exactly where it wrote before.
 */

import { useRef } from 'react';
import { Camera, Loader2, X } from 'lucide-react';
import { formatLegCount, MAX_SHOW_ELEG_ATTACHMENTS_PER_RESULT } from '@askkim/pedigree-shows/showResults';
import { SHOW_RESULTS_EDITOR_COPY } from './speciesShowResultsEditorCopy';
import type { AnimalWithdrawalEvaluation } from '../../domain/alerts';
import type { Animal, ShowAnimalResult, ShowAwardCode } from '../../domain/models';
import { SHOW_AWARD_OPTIONS } from '../../domain/models';
import { useAsyncKeyedLock } from '@utils/useAsyncSubmitLock';

interface SpeciesShowResultsEditorProps {
  baseId: string;
  showName: string;
  showPhotoBusyAnimalId: string | null;
  setShowAnimalIds: (updater: (prev: string[]) => string[]) => void;
  showAnimalIds: string[];
  legCountByAnimalId?: ReadonlyMap<string, number>;
  showResultsByAnimalId: Record<string, ShowAnimalResult>;
  herdById: Map<string, Animal>;
  showDateWithdrawalByAnimalId: Map<string, AnimalWithdrawalEvaluation>;
  updateAnimalShowResult: (
    animalId: string,
    updater: (prev: ShowAnimalResult) => ShowAnimalResult
  ) => void;
  toggleAnimalShowAward: (animalId: string, award: ShowAwardCode) => void;
  handleUploadELegFiles: (animalId: string, files: FileList | null) => Promise<void>;
  onOpenELegLightbox: (lightbox: { imageUrl: string; title: string; subtitle?: string }) => void;
}

export function SpeciesShowResultsEditor({
  baseId,
  showName,
  showPhotoBusyAnimalId,
  showAnimalIds,
  legCountByAnimalId,
  setShowAnimalIds,
  showResultsByAnimalId,
  herdById,
  showDateWithdrawalByAnimalId,
  updateAnimalShowResult,
  toggleAnimalShowAward,
  handleUploadELegFiles,
  onOpenELegLightbox,
}: SpeciesShowResultsEditorProps) {
  const removeAttachmentLock = useAsyncKeyedLock();
  const eLegInputRefs = useRef<Record<string, HTMLInputElement | null>>({});
  return (
    <>
              {showAnimalIds.length > 0 && (
                <div className="space-y-3 pt-1">
                  <div className="font-semibold text-[var(--workspace-ink)]">
                    {SHOW_RESULTS_EDITOR_COPY.enteredPlacementsHeading}
                  </div>
                  {showAnimalIds.map((animalId) => {
                    const animal = herdById.get(animalId);
                    const res: ShowAnimalResult = showResultsByAnimalId[animalId] ?? {
                      animalId,
                      classPlacement: '',
                      awards: [],
                      judgeName: '',
                      judgeNotes: '',
                      legsEarned: 0,
                      pointsEarned: undefined,
                      legCertificateNumber: '',
                      eLegAttachments: [],
                    };
                    const isUploading = showPhotoBusyAnimalId === animalId;
                    const wEval = showDateWithdrawalByAnimalId.get(animalId);

                    return (
                      <div
                        key={animalId}
                        className="shw-rc p-3.5 rounded-xl bg-[var(--workspace-canvas)] border border-[var(--workspace-border)] space-y-2.5"
                      >
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <div className="min-w-0">
                            <span className="font-semibold text-base text-[var(--workspace-ink)]">
                              {animal ? `${animal.name} (${animal.tattoo || 'No ID'})` : animalId}
                            </span>
                            {animal && (
                              <span className="text-base text-[var(--workspace-muted)] ml-2">
                                {animal.variety || animal.breed} · Current legs: {formatLegCount(legCountByAnimalId?.get(animal.id) ?? animal.legsCount)}
                              </span>
                            )}
                            {wEval?.isActive && (
                              <span className="text-base font-semibold text-[var(--workspace-terracotta)] ml-2">
                                Withdrawal Hold ({wEval.medicationSummary})
                              </span>
                            )}
                          </div>
                          <button
                            type="button"
                            onClick={() =>
                              setShowAnimalIds((prev) => prev.filter((id) => id !== animalId))
                            }
                            className="inline-flex items-center min-h-[44px] min-w-[44px] text-base text-[var(--workspace-muted)] hover:text-[var(--workspace-danger)] underline"
                          >
                            {SHOW_RESULTS_EDITOR_COPY.removeFromShowLabel}
                          </button>
                        </div>

                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                          <input
                            type="text"
                            aria-label={`Class placement for ${animal?.name || animalId}`}
                            placeholder={SHOW_RESULTS_EDITOR_COPY.classPlacementPlaceholder}
                            value={res.classPlacement}
                            onChange={(e) =>
                              updateAnimalShowResult(animalId, (p) => ({
                                ...p,
                                classPlacement: e.target.value,
                              }))
                            }
                            className="min-h-[44px] px-2.5 py-1 rounded-lg bg-[var(--workspace-surface)] border border-[var(--workspace-border)]"
                          />
                          <input
                            type="text"
                            aria-label={`Judge name for ${animal?.name || animalId}`}
                            placeholder={SHOW_RESULTS_EDITOR_COPY.judgeNamePlaceholder}
                            value={res.judgeName || ''}
                            onChange={(e) =>
                              updateAnimalShowResult(animalId, (p) => ({
                                ...p,
                                judgeName: e.target.value,
                              }))
                            }
                            className="min-h-[44px] px-2.5 py-1 rounded-lg bg-[var(--workspace-surface)] border border-[var(--workspace-border)]"
                          />
                        </div>

                        <div className="flex flex-wrap items-center gap-1.5">
                          <span className="text-base text-[var(--workspace-muted)] mr-1">{SHOW_RESULTS_EDITOR_COPY.awardsLabel}</span>
                          {SHOW_AWARD_OPTIONS.map((opt) => {
                            const selected = res.awards.includes(opt.code);
                            return (
                              <button
                                key={opt.code}
                                type="button"
                                aria-pressed={selected}
                                title={opt.label}
                                onClick={() => toggleAnimalShowAward(animalId, opt.code)}
                                className={`min-h-[44px] min-w-[44px] px-2 py-0.5 rounded-lg border font-mono text-base font-semibold transition-colors ${
                                  selected
                                    ? 'bg-[var(--workspace-sage)] text-[var(--workspace-on-sage)] border-transparent'
                                    : 'bg-[var(--workspace-surface)] border-[var(--workspace-border)] text-[var(--workspace-muted)] hover:text-[var(--workspace-ink)]'
                                }`}
                              >
                                {opt.code}
                              </button>
                            );
                          })}
                        </div>

                        <div className="shw-r3 grid grid-cols-3 gap-2">
                          <div>
                            <label
                              htmlFor={`${baseId}-legs-${animalId}`}
                              className="block text-base text-[var(--workspace-muted)] mb-0.5"
                            >
                              {SHOW_RESULTS_EDITOR_COPY.legsEarnedLabel}
                            </label>
                            <input
                              id={`${baseId}-legs-${animalId}`}
                              type="number"
                              min={0}
                              max={20}
                              value={res.legsEarned}
                              onChange={(e) =>
                                updateAnimalShowResult(animalId, (p) => ({
                                  ...p,
                                  legsEarned: Math.max(
                                    0,
                                    Math.min(20, Math.round(Number(e.target.value) || 0))
                                  ),
                                }))
                              }
                              className="w-full min-h-[44px] px-2.5 py-1 rounded-lg bg-[var(--workspace-surface)] border border-[var(--workspace-border)] font-mono tabular-nums"
                            />
                          </div>
                          <div>
                            <label
                              htmlFor={`${baseId}-pts-${animalId}`}
                              className="block text-base text-[var(--workspace-muted)] mb-0.5"
                            >
                              {SHOW_RESULTS_EDITOR_COPY.showPointsLabel}
                            </label>
                            <input
                              id={`${baseId}-pts-${animalId}`}
                              type="number"
                              min={0}
                              step="0.5"
                              placeholder="0"
                              value={res.pointsEarned ?? ''}
                              onChange={(e) => {
                                const v = Number(e.target.value);
                                updateAnimalShowResult(animalId, (p) => ({
                                  ...p,
                                  pointsEarned:
                                    e.target.value && Number.isFinite(v) && v > 0
                                      ? Math.round(v * 100) / 100
                                      : undefined,
                                }));
                              }}
                              className="w-full min-h-[44px] px-2.5 py-1 rounded-lg bg-[var(--workspace-surface)] border border-[var(--workspace-border)] font-mono tabular-nums"
                            />
                          </div>
                          <div>
                            <label
                              htmlFor={`${baseId}-cert-${animalId}`}
                              className="block text-base text-[var(--workspace-muted)] mb-0.5"
                            >
                              {SHOW_RESULTS_EDITOR_COPY.eLegCertLabel}
                            </label>
                            <input
                              id={`${baseId}-cert-${animalId}`}
                              type="text"
                              placeholder={SHOW_RESULTS_EDITOR_COPY.eLegCertPlaceholder}
                              value={res.legCertificateNumber || ''}
                              onChange={(e) =>
                                updateAnimalShowResult(animalId, (p) => ({
                                  ...p,
                                  legCertificateNumber: e.target.value,
                                }))
                              }
                              className="w-full min-h-[44px] px-2.5 py-1 rounded-lg bg-[var(--workspace-surface)] border border-[var(--workspace-border)] font-mono"
                            />
                          </div>
                        </div>

                        <textarea
                          rows={2}
                          aria-label={`Judge remarks for ${animal?.name || animalId}`}
                          placeholder={SHOW_RESULTS_EDITOR_COPY.judgeRemarksPlaceholder}
                          value={res.judgeNotes}
                          onChange={(e) =>
                            updateAnimalShowResult(animalId, (p) => ({
                              ...p,
                              judgeNotes: e.target.value,
                            }))
                          }
                          className="w-full px-2.5 py-1.5 rounded-lg bg-[var(--workspace-surface)] border border-[var(--workspace-border)]"
                        />

                        {/* E-Leg Certificate Photo Vault */}
                        <div className="pt-1 space-y-2">
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <span className="text-base font-medium text-[var(--workspace-muted)]">
                              {SHOW_RESULTS_EDITOR_COPY.eLegVaultLabel} ({res.eLegAttachments.length}/
                              {MAX_SHOW_ELEG_ATTACHMENTS_PER_RESULT})
                            </span>
                            <button
                              type="button"
                              disabled={
                                isUploading ||
                                res.eLegAttachments.length >= MAX_SHOW_ELEG_ATTACHMENTS_PER_RESULT
                              }
                              onClick={() => eLegInputRefs.current[animalId]?.click()}
                              className="min-h-[44px] px-2.5 py-1 rounded-lg border border-[var(--workspace-border)] bg-[var(--workspace-surface)] hover:bg-[var(--workspace-subtle)] text-base font-semibold inline-flex items-center gap-1.5 cursor-pointer"
                            >
                              {isUploading ? (
                                <Loader2 className="w-3.5 h-3.5 animate-spin" aria-hidden="true" />
                              ) : (
                                <Camera className="w-3.5 h-3.5 text-[var(--workspace-sage)]" aria-hidden="true" />
                              )}
                              <span>
                                {isUploading ? SHOW_RESULTS_EDITOR_COPY.compressingLabel : SHOW_RESULTS_EDITOR_COPY.attachELegPhotoLabel}
                              </span>
                            </button>
                            <input
                              ref={(node) => {
                                eLegInputRefs.current[animalId] = node;
                              }}
                              type="file"
                              accept="image/*"
                              multiple
                              tabIndex={-1}
                              aria-label={isUploading ? SHOW_RESULTS_EDITOR_COPY.compressingLabel : SHOW_RESULTS_EDITOR_COPY.attachELegPhotoLabel}
                              disabled={
                                isUploading ||
                                res.eLegAttachments.length >= MAX_SHOW_ELEG_ATTACHMENTS_PER_RESULT
                              }
                              onChange={(e) => {
                                const files = e.target.files;
                                void handleUploadELegFiles(animalId, files);
                                e.target.value = '';
                              }}
                              className="sr-only"
                            />
                          </div>

                          {res.eLegAttachments.length > 0 && (
                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                              {res.eLegAttachments.map((att) => (
                                <div
                                  key={att.id}
                                  className="p-2 rounded-lg bg-[var(--workspace-surface)] border border-[var(--workspace-border)] flex items-center gap-2"
                                >
                                  <button
                                    type="button"
                                    onClick={() =>
                                      onOpenELegLightbox({
                                        imageUrl: att.dataUrl || att.thumbnailDataUrl,
                                        title: `${animal?.name || 'Animal'} — ${showName || 'Show E-Leg'}`,
                                        subtitle: att.caption || att.fileName,
                                      })
                                    }
                                    className="w-12 h-12 rounded-md overflow-hidden border border-[var(--workspace-border)] shrink-0"
                                    title={SHOW_RESULTS_EDITOR_COPY.viewFullCertificateTitle}
                                  >
                                    <img
                                      src={att.thumbnailDataUrl || att.dataUrl}
                                      alt={att.caption || att.fileName}
                                      className="w-full h-full object-cover"
                                    />
                                  </button>
                                  <div className="min-w-0 flex-1 space-y-1">
                                    <input
                                      type="text"
                                      aria-label={`Caption for ${att.fileName}`}
                                      placeholder={SHOW_RESULTS_EDITOR_COPY.captionPlaceholder}
                                      value={att.caption || ''}
                                      onChange={(e) =>
                                        updateAnimalShowResult(animalId, (p) => ({
                                          ...p,
                                          eLegAttachments: p.eLegAttachments.map((item) =>
                                            item.id === att.id
                                              ? { ...item, caption: e.target.value }
                                              : item
                                          ),
                                        }))
                                      }
                                      className="w-full min-h-[44px] px-2 py-0.5 rounded bg-[var(--workspace-canvas)] border border-[var(--workspace-border)] text-base"
                                    />
                                    <div className="text-base text-[var(--workspace-muted)] font-mono truncate">
                                      {att.width}×{att.height} ·{' '}
                                      {Math.max(1, Math.round(att.storedBytes / 1024))} KB
                                    </div>
                                  </div>
                                  <button
                                    type="button"
                                    aria-label={`Remove ${att.fileName}`}
                                    disabled={removeAttachmentLock.isKeyLocked(att.id)}
                                    aria-busy={removeAttachmentLock.isKeyLocked(att.id)}
                                    onClick={() =>
                                      void removeAttachmentLock.runKeyLocked(att.id, () =>
                                        updateAnimalShowResult(animalId, (p) => ({
                                          ...p,
                                          eLegAttachments: p.eLegAttachments.filter(
                                            (item) => item.id !== att.id
                                          ),
                                        }))
                                      )
                                    }
                                    className="min-h-[44px] min-w-[44px] rounded-md text-[var(--workspace-muted)] hover:text-[var(--workspace-danger)] hover:bg-[var(--workspace-subtle)] flex items-center justify-center shrink-0 disabled:opacity-55"
                                  >
                                    <X className="w-3.5 h-3.5" />
                                  </button>
                                </div>
                              ))}
                            </div>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
    </>
  );
}
