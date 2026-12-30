/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The list of shows in the "Shows & Events" card — each show's legs and E-Leg
 * counts, its details, and the buttons that open its entry form, remark cards and editor.
 * PART 2 — FOR AI / DEVELOPERS: IMP-510. Moved verbatim out of `SpeciesDashboardScreen`; the shows
 * array and the two editor/document handlers stay in the screen and arrive as props.
 */

interface SpeciesShowsListProps {
  shows: ShowEvent[];
  onEditShow: (show: ShowEvent) => void;
  onOpenShowDocumentPreview: (show: ShowEvent, kind: 'entry_form' | 'remark_cards') => void;
  onDeleteShow: (showId: string) => void;
  herdById: Map<string, Animal>;
  careLogs?: CareLog[];
  onOpenELegLightbox: (lightbox: { imageUrl: string; title: string; subtitle?: string }) => void;
  onOpenAnimal: (animalId: string) => void;
}

import { useState } from 'react';
import { Edit3, FileText, Printer, Trash2 } from 'lucide-react';
import type { Animal, CareLog, ShowEvent } from '../../domain/models';
import { formatReadableDate } from '../../domain/models';
import { computeAnimalShowSummary, formatLegCount, mergeEnteredAnimalIdsWithResults } from '@askkim/pedigree-shows/showResults';

/** One plain sentence naming every typed record a show delete would lose, or null when it holds none. */
function showDeleteLossMessage(show: ShowEvent): string | null {
  const results = show.results ?? [];
  const placements = results.filter((r) => r.classPlacement.trim().length > 0).length;
  const awards = results.reduce((n, r) => n + r.awards.length, 0);
  const judges = results.filter((r) => (r.judgeName || '').trim().length > 0).length;
  const judgeNotes = results.filter((r) => r.judgeNotes.trim().length > 0).length;
  const legs = results.reduce((n, r) => n + Math.max(0, r.legsEarned || 0), 0);
  const certificateNumbers = results.filter(
    (r) => (r.legCertificateNumber || '').trim().length > 0
  ).length;
  const certificates = results.reduce((n, r) => n + (r.eLegAttachments?.length ?? 0), 0);
  const pointEntries = results.filter((r) => (r.pointsEarned ?? 0) > 0).length;
  const showNotes = (show.notes || '').trim().length > 0 ? 1 : 0;
  const parts: string[] = [];
  const pushCountPart = (count: number, singular: string, plural: string) => {
    if (count > 0) parts.push(`${count} ${count === 1 ? singular : plural}`);
  };
  pushCountPart(placements, 'placement', 'placements');
  pushCountPart(awards, 'award', 'awards');
  pushCountPart(judges, 'judge', 'judges');
  pushCountPart(judgeNotes, 'judge note', 'judge notes');
  pushCountPart(legs, 'leg', 'legs');
  pushCountPart(certificateNumbers, 'certificate number', 'certificate numbers');
  pushCountPart(certificates, 'certificate', 'certificates');
  pushCountPart(pointEntries, 'points entry', 'points entries');
  pushCountPart(showNotes, 'show note', 'show notes');
  if (parts.length === 0 && results.length > 0) {
    pushCountPart(results.length, 'show result', 'show results');
  }
  if (parts.length === 0) return null;
  const list =
    parts.length === 1 ? parts[0] : `${parts.slice(0, -1).join(', ')} and ${parts[parts.length - 1]}`;
  return `Deleting ${show.name} would lose ${list}; keep the show instead.`;
}

export function SpeciesShowsList({
  shows,
  onEditShow,
  onOpenShowDocumentPreview,
  onDeleteShow,
  herdById,
  careLogs = [],
  onOpenAnimal,
  onOpenELegLightbox,
}: SpeciesShowsListProps) {
  const [deleteBlocked, setDeleteBlocked] = useState<{
    showId: string;
    message: string;
  } | null>(null);
  return (
    <>
                {shows.length === 0 ? (
                  <p className="text-base text-[var(--workspace-muted)]">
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
                          <div className="flex items-start justify-between gap-2 shw-r">
                            <div className="min-w-0">
                              <div className="flex flex-wrap items-center gap-1.5">
                                <span className="text-base font-semibold">{s.name}</span>
                                {totalLegsInShow > 0 && (
                                  <span className="px-1.5 py-0.5 rounded-md bg-[var(--workspace-sage-tint)] text-[var(--workspace-sage)] font-mono text-base font-semibold">
                                    Show total: {formatLegCount(totalLegsInShow)}
                                  </span>
                                )}
                                {totalELegsInShow > 0 && (
                                  <span className="px-1.5 py-0.5 rounded-md border border-[var(--workspace-border)] bg-[var(--workspace-canvas)] text-[var(--workspace-ink)] font-mono text-base">
                                    {totalELegsInShow} E-Leg Vault
                                  </span>
                                )}
                              </div>
                              <div className="text-base text-[var(--workspace-muted)]">
                                {s.sanctioningBody} · {formatReadableDate(s.eventDateIso)}
                                {s.location ? ` · ${s.location}` : ''}
                                {s.entryDeadlineIso
                                  ? ` · Deadline ${formatReadableDate(s.entryDeadlineIso)}`
                                  : ''}
                              </div>
                              {s.notes && (
                                <p className="text-base text-[var(--workspace-muted)] mt-0.5">
                                  {s.notes}
                                </p>
                              )}
                            </div>
                            <div className="flex flex-wrap items-center justify-end gap-1 shrink-0 shw-a">
                              <button
                                type="button"
                                onClick={() => onOpenShowDocumentPreview(s, 'entry_form')}
                                title="Preview, print, or email ARBA Show Entry Form"
                                className="min-h-[44px] px-1 py-1 rounded-lg border border-[var(--workspace-border)] bg-[var(--workspace-canvas)] hover:bg-[var(--workspace-subtle)] text-base font-medium inline-flex flex-wrap items-center gap-1"
                              >
                                <FileText className="w-3.5 h-3.5 text-[var(--workspace-sage)]" aria-hidden="true" />
                                <span>Entry Form</span>
                              </button>
                              <button
                                type="button"
                                onClick={() => onOpenShowDocumentPreview(s, 'remark_cards')}
                                title="Print 4-up or 1-up Show Remark Cards"
                                className="min-h-[44px] px-1 py-1 rounded-lg border border-[var(--workspace-border)] bg-[var(--workspace-canvas)] hover:bg-[var(--workspace-subtle)] text-base font-medium inline-flex flex-wrap items-center gap-1"
                              >
                                <Printer className="w-3.5 h-3.5 text-[var(--workspace-sage)]" aria-hidden="true" />
                                <span>Remark Cards</span>
                              </button>
                              <button
                                type="button"
                                onClick={() => onEditShow(s)}
                                className="min-h-[44px] px-1 py-1 rounded-lg border border-[var(--workspace-border)] bg-[var(--workspace-canvas)] hover:bg-[var(--workspace-subtle)] text-base font-medium inline-flex flex-wrap items-center gap-1"
                              >
                                <Edit3 className="w-3.5 h-3.5" aria-hidden="true" />
                                <span>Results</span>
                              </button>
                              <button
                                type="button"
                                onClick={() => {
                                  const loss = showDeleteLossMessage(s);
                                  if (loss) {
                                    setDeleteBlocked({ showId: s.id, message: loss });
                                    return;
                                  }
                                  setDeleteBlocked(null);
                                  onDeleteShow(s.id);
                                }}
                                aria-label={`Remove ${s.name}`}
                                className="min-h-[44px] px-1 py-1 rounded-lg border border-[var(--workspace-border)] bg-[var(--workspace-canvas)] hover:bg-[var(--workspace-subtle)] text-base font-medium inline-flex flex-wrap items-center gap-1 text-[var(--workspace-muted)] hover:text-[var(--workspace-danger)]"
                              >
                                <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                                <span>Remove</span>
                              </button>
                            </div>
                          </div>

                          {deleteBlocked?.showId === s.id && (
                            <p
                              role="alert"
                              className="text-base font-medium text-[var(--workspace-danger)]"
                            >
                              {deleteBlocked.message}
                            </p>
                          )}

                          {mergedIds.length === 0 && (
                            <p className="text-base text-[var(--workspace-muted)]">
                              No animals are entered in this show yet. Press Results to add them.
                            </p>
                          )}

                          {mergedIds.length > 0 && (
                            <div className="space-y-1.5 pt-0.5">
                              {mergedIds.map((animalId) => {
                                const animal = herdById.get(animalId);
                                const res = resultsByAnimal.get(animalId);
                                if (!animal && !res) return null;
                                const currentLegs = animal
                                  ? computeAnimalShowSummary(animal, shows, careLogs).effectiveLegs
                                  : null;
                                return (
                                  <div
                                    key={animalId}
                                    className="px-2.5 py-2 rounded-xl bg-[var(--workspace-canvas)] border border-[var(--workspace-border)] text-base space-y-1"
                                  >
                                    <div className="flex flex-wrap items-center justify-between gap-2">
                                      <button
                                        type="button"
                                        onClick={() => onOpenAnimal(animalId)}
                                        className="font-semibold text-[var(--workspace-ink)] hover:text-[var(--workspace-sage)] underline text-left inline-flex items-center min-h-[44px] min-w-[44px] py-0.5 -my-0.5 shw-e"
                                      >
                                        {animal
                                          ? `${animal.name}${animal.tattoo ? ` (${animal.tattoo})` : ''}`
                                          : 'Unknown Animal'}
                                      </button>
                                      <div className="flex flex-wrap items-center gap-1.5">
                                        {currentLegs !== null && (
                                          <span className="px-1.5 py-0.5 rounded bg-[var(--workspace-sage-tint)] text-[var(--workspace-sage)] font-mono font-semibold text-base">
                                            {formatLegCount(currentLegs)}
                                          </span>
                                        )}
                                        {res?.classPlacement && (
                                          <span className="px-1.5 py-0.5 rounded bg-[var(--workspace-surface)] border border-[var(--workspace-border)] font-medium text-base">
                                            {res.classPlacement}
                                          </span>
                                        )}
                                        {res?.awards.map((code) => (
                                          <span
                                            key={code}
                                            className="px-1.5 py-0.5 rounded bg-[var(--workspace-sage-tint)] text-[var(--workspace-sage)] font-mono font-semibold text-base"
                                          >
                                            {code}
                                          </span>
                                        ))}
                                        {(res?.legsEarned ?? 0) > 0 && (
                                          <span className="px-1.5 py-0.5 rounded bg-[var(--workspace-terracotta-tint)] text-[var(--workspace-terracotta)] font-mono font-semibold text-base">
                                            +{formatLegCount(res?.legsEarned ?? 0)}
                                          </span>
                                        )}
                                        {(res?.pointsEarned ?? 0) > 0 && (
                                          <span className="font-mono text-base text-[var(--workspace-muted)]">
                                            {res?.pointsEarned ?? 0} pts
                                          </span>
                                        )}
                                      </div>
                                    </div>
                                    {(res?.judgeName || res?.judgeNotes || res?.legCertificateNumber) && (
                                      <div className="text-base text-[var(--workspace-muted)]">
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
                                        {res?.eLegAttachments?.map((att) => (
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
