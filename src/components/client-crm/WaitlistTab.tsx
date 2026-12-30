/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: the ranked buyer waitlist, with one-click stock matching and promote-to-hold.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Buyer waitlist tab: ranked inquiries with the stock-match panel and promote-to-hold.
 *
 * Split out of `src/components/ClientCrmScreen.tsx`; the screen keeps every hook, handler,
 * lock and dialog ref and passes a `Pick<CrmBindings, …>` slice in. Move markup between the
 * panels and the screen freely, but keep the pick list honest — it is the module's inputs.
 */

import type { CrmBindings } from './crmTypes';
import { SampleDataModuleNote } from '../SampleDataModuleNote';
import { findWaitlistMatches } from '@askkim/pedigree-crm/clientCrm';
import { formatCurrencyCents, formatReadableDate } from '../../domain/models';
import { Edit3, Plus, Sparkles, Trash2 } from 'lucide-react';

export function WaitlistTab({ bindings }: { bindings: Pick<
    CrmBindings,
    | 'activeTab'
    | 'animalReservations'
    | 'animals'
    | 'breedings'
    | 'clientById'
    | 'currencyCode'
    | 'expandedMatchWaitlistId'
    | 'filteredWaitlist'
    | 'waitlistFilterActive'
    | 'handleDeleteWithConfirm'
    | 'onDeleteWaitlistEntry'
    | 'openEditWaitlistModal'
    | 'openNewReservationModal'
    | 'openNewWaitlistModal'
    | 'pendingDeleteKey'
    | 'setExpandedMatchWaitlistId'
  > }) {
  const { activeTab, animalReservations, animals, breedings, clientById, currencyCode, expandedMatchWaitlistId, filteredWaitlist, waitlistFilterActive, handleDeleteWithConfirm, onDeleteWaitlistEntry, openEditWaitlistModal, openNewReservationModal, openNewWaitlistModal, pendingDeleteKey, setExpandedMatchWaitlistId } = bindings;
  return (
    <>
          {activeTab === 'waitlist' && (
            <div className="space-y-3">
              {filteredWaitlist.length === 0 ? (
                <div className="rounded-xl border border-dashed border-[var(--workspace-border)] p-8 text-center space-y-2">
                  <p className="text-sm font-medium">
                    {waitlistFilterActive
                      ? 'No waitlist inquiries match the current filter.'
                      : 'No waitlist inquiries yet.'}
                  </p>
                  <p className="text-xs text-[var(--workspace-muted)]">
                    Track ranked buyer requests by breed, variety, sex, and target pairing — then match available stock in one click.
                  </p>
                  <SampleDataModuleNote />
                  <button
                    type="button"
                    onClick={() => openNewWaitlistModal()}
                    className="min-h-[44px] px-4 py-2 rounded-xl bg-[var(--workspace-sage)] text-[var(--workspace-on-sage)] text-xs font-semibold inline-flex items-center gap-1.5"
                  >
                    <Plus className="w-4 h-4" aria-hidden="true" />
                    Add First Waitlist Inquiry
                  </button>
                </div>
              ) : (
                filteredWaitlist.map((entry) => {
                  const client = clientById.get(entry.clientId);
                  const deleteKey = `wait-${entry.id}`;
                  const isMatchExpanded = expandedMatchWaitlistId === entry.id;
                  const matches = isMatchExpanded
                    ? findWaitlistMatches(entry, animals, breedings, animalReservations)
                    : [];

                  return (
                    <article
                      key={entry.id}
                      className="rounded-xl border border-[var(--workspace-border)] bg-[var(--workspace-canvas)] p-4 space-y-3"
                    >
                      <div className="flex flex-wrap items-start justify-between gap-3">
                        <div className="space-y-1 min-w-0">
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="px-2 py-0.5 rounded-md bg-[var(--workspace-sage-tint)] border border-[var(--workspace-sage)]/40 font-mono text-[11px] font-bold text-[var(--workspace-sage)]">
                              Queue #{entry.priorityRank}
                            </span>
                            <span className="px-2 py-0.5 rounded-md bg-[var(--workspace-surface)] border border-[var(--workspace-border)] text-[11px] font-semibold">
                              {entry.status}
                            </span>
                            <span className="px-2 py-0.5 rounded-md bg-[var(--workspace-surface)] border border-[var(--workspace-border)] text-[11px] text-[var(--workspace-muted)]">
                              {entry.intent}
                            </span>
                            <h3 className="privacy-sensitive text-sm font-semibold text-[var(--workspace-ink)]">
                              {client?.fullName || entry.clientName}
                            </h3>
                          </div>

                          <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-[var(--workspace-muted)]">
                            <span>
                              Seeking:{' '}
                              <strong className="text-[var(--workspace-ink)]">
                                {[
                                  entry.desiredBreed || 'Any breed',
                                  entry.desiredVariety,
                                  entry.preferredSex !== 'Any' ? entry.preferredSex : '',
                                ]
                                  .filter(Boolean)
                                  .join(' · ')}
                              </strong>
                            </span>
                            <span>Inquired {formatReadableDate(entry.inquiryDateIso)}</span>
                            {entry.followUpDateIso && (
                              <span>Follow-up: {formatReadableDate(entry.followUpDateIso)}</span>
                            )}
                            {entry.maxBudgetCents && entry.maxBudgetCents > 0 && (
                              <span className="privacy-sensitive">
                                Budget: {formatCurrencyCents(entry.maxBudgetCents, currencyCode)}
                              </span>
                            )}
                          </div>
                        </div>

                        <div className="flex flex-wrap items-center gap-2">
                          <button
                            type="button"
                            onClick={() =>
                              setExpandedMatchWaitlistId(isMatchExpanded ? null : entry.id)
                            }
                            className="min-h-[44px] px-3 py-1 rounded-xl bg-[var(--workspace-sage-tint)] border border-[var(--workspace-sage)]/50 hover:brightness-105 text-xs font-semibold text-[var(--workspace-ink)] inline-flex items-center gap-1.5"
                          >
                            <Sparkles className="w-3.5 h-3.5 text-[var(--workspace-sage)]" aria-hidden="true" />
                            {isMatchExpanded ? 'Hide Matches' : 'Match Stock'}
                          </button>
                          <button
                            type="button"
                            onClick={() => openNewReservationModal({ client, waitlistEntry: entry })}
                            className="min-h-[44px] px-3 py-1 rounded-xl bg-[var(--workspace-sage)] text-[var(--workspace-on-sage)] text-xs font-semibold inline-flex items-center gap-1"
                          >
                            Reserve
                          </button>
                          <button
                            type="button"
                            onClick={() => openEditWaitlistModal(entry)}
                            className="min-h-[44px] px-2.5 py-1 rounded-xl border border-[var(--workspace-border)] bg-[var(--workspace-surface)] hover:bg-[var(--workspace-subtle)] text-xs font-medium inline-flex items-center gap-1"
                          >
                            <Edit3 className="w-3.5 h-3.5" aria-hidden="true" />
                            Edit
                          </button>
                          <button
                            type="button"
                            onClick={() =>
                              handleDeleteWithConfirm(deleteKey, () => onDeleteWaitlistEntry(entry.id))
                            }
                            className={`min-h-[44px] px-2.5 py-1 rounded-xl border text-xs font-medium inline-flex items-center gap-1 ${
                              pendingDeleteKey === deleteKey
                                ? 'border-[var(--workspace-terracotta)] bg-[var(--workspace-terracotta-tint)] text-[var(--workspace-terracotta)] font-semibold'
                                : 'border-[var(--workspace-border)] bg-[var(--workspace-surface)] hover:bg-[var(--workspace-subtle)] text-[var(--workspace-muted)]'
                            }`}
                          >
                            <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                            {pendingDeleteKey === deleteKey ? 'Confirm Delete' : 'Delete'}
                          </button>
                        </div>
                      </div>

                      {entry.notes && (
                        <p className="text-xs text-[var(--workspace-muted)] bg-[var(--workspace-surface)] rounded-lg px-3 py-2 border border-[var(--workspace-border)]/70">
                          {entry.notes}
                        </p>
                      )}

                      {isMatchExpanded && (
                        <div className="bg-[var(--workspace-surface)] border border-[var(--workspace-border)] rounded-xl p-3 space-y-2">
                          <div className="text-xs font-semibold">
                            Unreserved Herd &amp; Pairing Matches ({matches.length})
                          </div>
                          {matches.length === 0 ? (
                            <p className="text-xs text-[var(--workspace-muted)]">
                              No unreserved animals or active breedings matched these criteria yet.
                            </p>
                          ) : (
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
                              {matches.map((m) => (
                                <div
                                  key={`${m.kind}-${m.id}`}
                                  className="rounded-lg border border-[var(--workspace-border)] bg-[var(--workspace-canvas)] p-2.5 flex items-center justify-between gap-2"
                                >
                                  <div className="min-w-0">
                                    <div className="text-xs font-semibold truncate">
                                      {m.kind === 'animal' ? 'Animal: ' : 'Litter: '}
                                      {m.label}
                                    </div>
                                    <div className="text-[11px] text-[var(--workspace-muted)] truncate">
                                      {m.sublabel} · {m.reasons.join(' · ')}
                                    </div>
                                  </div>
                                  <button
                                    type="button"
                                    onClick={() =>
                                      openNewReservationModal({
                                        client,
                                        waitlistEntry: entry,
                                        matchCandidate: m,
                                      })
                                    }
                                    className="min-h-[44px] px-2.5 py-1 rounded-lg bg-[var(--workspace-sage)] text-[var(--workspace-on-sage)] text-[11px] font-semibold shrink-0"
                                  >
                                    Promote to Hold
                                  </button>
                                </div>
                              ))}
                            </div>
                          )}
                        </div>
                      )}
                    </article>
                  );
                })
              )}
            </div>
          )}
    </>
  );
}
