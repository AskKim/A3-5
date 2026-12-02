/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The list of shows in the "Shows & Events" card — each show's legs and E-Leg
 * counts, its details, and the buttons that open its entry form, remark cards and editor.
 * PART 2 — FOR AI / DEVELOPERS: IMP-510. Moved verbatim out of `SpeciesDashboardScreen`; the shows
 * array and the two editor/document handlers stay in the screen and arrive as props.
 */

export interface SpeciesShowsListProps {
  shows: ShowEvent[];
  onEditShow: (show: ShowEvent) => void;
  onOpenShowDocumentPreview: (show: ShowEvent, kind: 'entry_form' | 'remark_cards') => void;
  onDeleteShow: (showId: string) => void;
  herdById: Map<string, Animal>;
  onOpenELegLightbox: (lightbox: { imageUrl: string; title: string; subtitle?: string }) => void;
  onOpenAnimal: (animalId: string) => void;
}

import { Edit3, FileText, Printer, Trash2 } from 'lucide-react';
import type { Animal, ShowEvent } from '../../domain/models';
import { formatReadableDate } from '../../domain/models';
import { mergeEnteredAnimalIdsWithResults } from '../../domain/showResults';

export function SpeciesShowsList({
  shows,
  onEditShow,
  onOpenShowDocumentPreview,
  onDeleteShow,
  herdById,
  onOpenAnimal,
  onOpenELegLightbox,
}: SpeciesShowsListProps) {
  return (
    <>
                {shows.length === 0 ? (
                  <p className="text-sm text-[var(--workspace-muted)]">
                    No shows scheduled. Click &ldquo;Add Show&rdquo; to track entries, placements,
                    awards, judge notes, and E-Leg certificates.
                  </p>
                ) : (
                  <div className="divide-y divide-[var(--workspace-border)]">
                    {shows.map((s) => {
                      const mergedIds = mergeEnteredAnimalIdsWithResults(
                        s.enteredAnimalIds ?? [],
                        s.results
                      );
                      const resultsByAnimal = new Map(
                        (s.results ?? []).map((r) => [r.animalId, r])
                      );
                      const totalLegsInShow = (s.results ?? []).reduce(
                        (acc, r) => acc + (r.legsEarned || 0),
                        0
                      );
                      const totalELegsInShow = (s.results ?? []).reduce(
                        (acc, r) => acc + (r.eLegAttachments?.length || 0),
                        0
                      );

                      return (
                        <div key={s.id} className="py-3.5 first:pt-1 last:pb-1 space-y-2">
                          <div className="flex items-start justify-between gap-2">
                            <div className="min-w-0">
                              <div className="flex flex-wrap items-center gap-1.5">
                                <span className="text-sm font-semibold">{s.name}</span>
                                {totalLegsInShow > 0 && (
                                  <span className="px-1.5 py-0.5 rounded-md bg-[var(--workspace-sage-tint)] text-[var(--workspace-sage)] font-mono text-[10px] font-semibold">
                                    {totalLegsInShow} Leg{totalLegsInShow === 1 ? '' : 's'}
                                  </span>
                                )}
                                {totalELegsInShow > 0 && (
                                  <span className="px-1.5 py-0.5 rounded-md border border-[var(--workspace-border)] bg-[var(--workspace-canvas)] text-[var(--workspace-ink)] font-mono text-[10px]">
                                    {totalELegsInShow} E-Leg Vault
                                  </span>
                                )}
                              </div>
                              <div className="text-xs text-[var(--workspace-muted)]">
                                {s.sanctioningBody} · {formatReadableDate(s.eventDateIso)}
                                {s.location ? ` · ${s.location}` : ''}
                                {s.entryDeadlineIso
                                  ? ` · Deadline ${formatReadableDate(s.entryDeadlineIso)}`
                                  : ''}
                              </div>
                              {s.notes && (
                                <p className="text-[11px] text-[var(--workspace-muted)] mt-0.5">
                                  {s.notes}
                                </p>
                              )}
                            </div>
                            <div className="flex flex-wrap items-center justify-end gap-1 shrink-0">
                              <button
                                type="button"
                                onClick={() => onOpenShowDocumentPreview(s, 'entry_form')}
                                title="Preview, print, or email ARBA Show Entry Form"
                                className="min-h-[34px] px-2.5 py-1 rounded-lg border border-[var(--workspace-border)] bg-[var(--workspace-canvas)] hover:bg-[var(--workspace-subtle)] text-xs font-medium inline-flex items-center gap-1 whitespace-nowrap"
                              >
                                <FileText className="w-3.5 h-3.5 text-[var(--workspace-sage)]" aria-hidden="true" />
                                <span>Entry Form</span>
                              </button>
                              <button
                                type="button"
                                onClick={() => onOpenShowDocumentPreview(s, 'remark_cards')}
                                title="Print 4-up or 1-up Show Remark Cards"
                                className="min-h-[34px] px-2.5 py-1 rounded-lg border border-[var(--workspace-border)] bg-[var(--workspace-canvas)] hover:bg-[var(--workspace-subtle)] text-xs font-medium inline-flex items-center gap-1 whitespace-nowrap"
                              >
                                <Printer className="w-3.5 h-3.5 text-[var(--workspace-sage)]" aria-hidden="true" />
                                <span>Remark Cards</span>
                              </button>
                              <button
                                type="button"
                                onClick={() => onEditShow(s)}
                                className="min-h-[34px] px-2.5 py-1 rounded-lg border border-[var(--workspace-border)] bg-[var(--workspace-canvas)] hover:bg-[var(--workspace-subtle)] text-xs font-medium inline-flex items-center gap-1 whitespace-nowrap"
                              >
                                <Edit3 className="w-3.5 h-3.5" aria-hidden="true" />
                                <span>Results</span>
                              </button>
                              <button
                                type="button"
                                onClick={() => onDeleteShow(s.id)}
                                aria-label={`Remove ${s.name}`}
                                className="h-[34px] w-[34px] min-h-[24px] min-w-[24px] shrink-0 rounded-lg text-[var(--workspace-muted)] hover:text-[var(--workspace-danger)] hover:bg-[var(--workspace-subtle)] flex items-center justify-center"
                              >
                                <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                              </button>
                            </div>
                          </div>

                          {mergedIds.length > 0 && (
                            <div className="space-y-1.5 pt-0.5">
                              {mergedIds.map((animalId) => {
                                const animal = herdById.get(animalId);
                                const res = resultsByAnimal.get(animalId);
                                if (!animal && !res) return null;
                                return (
                                  <div
                                    key={animalId}
                                    className="px-2.5 py-2 rounded-xl bg-[var(--workspace-canvas)] border border-[var(--workspace-border)] text-xs space-y-1"
                                  >
                                    <div className="flex flex-wrap items-center justify-between gap-2">
                                      <button
                                        type="button"
                                        onClick={() => onOpenAnimal(animalId)}
                                        className="font-semibold text-[var(--workspace-ink)] hover:text-[var(--workspace-sage)] underline text-left inline-flex items-center min-h-[24px] py-0.5 -my-0.5"
                                      >
                                        {animal
                                          ? `${animal.name}${animal.tattoo ? ` (${animal.tattoo})` : ''}`
                                          : 'Unknown Animal'}
                                      </button>
                                      <div className="flex flex-wrap items-center gap-1.5">
                                        {res?.classPlacement && (
                                          <span className="px-1.5 py-0.5 rounded bg-[var(--workspace-surface)] border border-[var(--workspace-border)] font-medium text-[10.5px]">
                                            {res.classPlacement}
                                          </span>
                                        )}
                                        {res?.awards.map((code) => (
                                          <span
                                            key={code}
                                            className="px-1.5 py-0.5 rounded bg-[var(--workspace-sage-tint)] text-[var(--workspace-sage)] font-mono font-semibold text-[10px]"
                                          >
                                            {code}
                                          </span>
                                        ))}
                                        {(res?.legsEarned ?? 0) > 0 && (
                                          <span className="px-1.5 py-0.5 rounded bg-[var(--workspace-terracotta-tint)] text-[var(--workspace-terracotta)] font-mono font-semibold text-[10px]">
                                            +{res!.legsEarned} Leg{res!.legsEarned === 1 ? '' : 's'}
                                          </span>
                                        )}
                                        {(res?.pointsEarned ?? 0) > 0 && (
                                          <span className="font-mono text-[10.5px] text-[var(--workspace-muted)]">
                                            {res!.pointsEarned} pts
                                          </span>
                                        )}
                                      </div>
                                    </div>
                                    {(res?.judgeName || res?.judgeNotes || res?.legCertificateNumber) && (
                                      <div className="text-[11px] text-[var(--workspace-muted)]">
                                        {res.judgeName ? `Judge: ${res.judgeName}` : ''}
                                        {res.judgeName && res.legCertificateNumber ? ' · ' : ''}
                                        {res.legCertificateNumber
                                          ? `Cert #${res.legCertificateNumber}`
                                          : ''}
                                        {(res.judgeName || res.legCertificateNumber) && res.judgeNotes
                                          ? ' — '
                                          : ''}
                                        {res.judgeNotes}
                                      </div>
                                    )}
                                    {(res?.eLegAttachments?.length ?? 0) > 0 && (
                                      <div className="flex flex-wrap items-center gap-1.5 pt-1">
                                        {res!.eLegAttachments.map((att) => (
                                          <button
                                            key={att.id}
                                            type="button"
                                            onClick={() =>
                                              onOpenELegLightbox({
                                                imageUrl: att.dataUrl || att.thumbnailDataUrl,
                                                title: `${animal?.name || 'Animal'} — ${s.name}`,
                                                subtitle: [
                                                  att.caption || att.fileName,
                                                  res?.legCertificateNumber
                                                    ? `Cert #${res.legCertificateNumber}`
                                                    : '',
                                                  formatReadableDate(s.eventDateIso),
                                                ]
                                                  .filter(Boolean)
                                                  .join(' · '),
                                              })
                                            }
                                            className="group relative w-11 h-11 rounded-lg overflow-hidden border border-[var(--workspace-border)] bg-[var(--workspace-surface)] hover:border-[var(--workspace-sage)]"
                                            title={att.caption || att.fileName}
                                          >
                                            <img
                                              src={att.thumbnailDataUrl || att.dataUrl}
                                              alt={att.caption || att.fileName}
                                              loading="lazy"
                                              decoding="async"
                                              className="w-full h-full object-cover"
                                            />
                                          </button>
                                        ))}
                                      </div>
                                    )}
                                  </div>
                                );
                              })}
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>
                )}
    </>
  );
}
