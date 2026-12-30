/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: the reservation cards: deposit progress, balances, pickup dates and the row actions.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Reservations & deposits tab: one article per reservation with its deposit progress bar.
 *
 * Split out of `src/components/ClientCrmScreen.tsx`; the screen keeps every hook, handler,
 * lock and dialog ref and passes a `Pick<CrmBindings, …>` slice in. Move markup between the
 * panels and the screen freely, but keep the pick list honest — it is the module's inputs.
 */

import type { CrmBindings } from './crmTypes';
import { SampleDataModuleNote } from '../SampleDataModuleNote';
import { evaluateReservationFinancials } from '@askkim/pedigree-crm/clientCrm';
import { formatCurrencyCents, formatReadableDate } from '../../domain/models';
import { CheckCircle2, DollarSign, Edit3, ExternalLink, Plus, Printer, Trash2 } from 'lucide-react';

export function ReservationsTab({ bindings }: { bindings: Pick<
    CrmBindings,
    | 'activeTab'
    | 'clientById'
    | 'currencyCode'
    | 'filteredReservations'
    | 'reservationFilterActive'
    | 'handleDeleteWithConfirm'
    | 'herdById'
    | 'onDeleteReservation'
    | 'onOpenAnimal'
    | 'openCompleteSaleModal'
    | 'openEditReservationModal'
    | 'openNewReservationModal'
    | 'openRecordPaymentModal'
    | 'pendingDeleteKey'
    | 'setPrintAgreementRes'
  > }) {
  const { activeTab, clientById, currencyCode, filteredReservations, reservationFilterActive, handleDeleteWithConfirm, herdById, onDeleteReservation, onOpenAnimal, openCompleteSaleModal, openEditReservationModal, openNewReservationModal, openRecordPaymentModal, pendingDeleteKey, setPrintAgreementRes } = bindings;
  return (
    <>
          {activeTab === 'reservations' && (
            <div className="space-y-3">
              {filteredReservations.length === 0 ? (
                <div className="rounded-xl border border-dashed border-[var(--workspace-border)] p-8 text-center space-y-2">
                  <p className="text-sm font-medium">
                    {reservationFilterActive
                      ? 'No reservations match the current filter.'
                      : 'No reservations yet.'}
                  </p>
                  <p className="text-xs text-[var(--workspace-muted)]">
                    Create a reservation for an animal or upcoming litter pick to track deposits, pickup dates, and printable sales agreements.
                  </p>
                  <SampleDataModuleNote />
                  <button
                    type="button"
                    onClick={() => openNewReservationModal()}
                    className="min-h-[44px] px-4 py-2 rounded-xl bg-[var(--workspace-sage)] text-[var(--workspace-on-sage)] text-xs font-semibold inline-flex items-center gap-1.5"
                  >
                    <Plus className="w-4 h-4" aria-hidden="true" />
                    Create First Reservation
                  </button>
                </div>
              ) : (
                filteredReservations.map((res) => {
                  const fin = evaluateReservationFinancials(res);
                  const client = clientById.get(res.clientId);
                  const linkedAnimal = res.animalId ? herdById.get(res.animalId) : undefined;
                  const deleteKey = `res-${res.id}`;
                  const isTerminal =
                    res.status === 'Picked Up / Completed' || res.status === 'Cancelled';

                  return (
                    <article
                      key={res.id}
                      className="rounded-xl border border-[var(--workspace-border)] bg-[var(--workspace-canvas)] p-4 space-y-3"
                    >
                      <div className="flex flex-wrap items-start justify-between gap-3">
                        <div className="space-y-1 min-w-0">
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="px-2 py-0.5 rounded-md bg-[var(--workspace-surface)] border border-[var(--workspace-border)] font-mono text-[11px] font-bold">
                              {res.agreementNumber || 'RES'}
                            </span>
                            <span
                              className={`px-2 py-0.5 rounded-md text-[11px] font-semibold border ${
                                res.status === 'Picked Up / Completed' || res.status === 'Paid in Full'
                                  ? 'bg-[var(--workspace-sage-tint)] border-[var(--workspace-sage)]/50 text-[var(--workspace-sage)]'
                                  : res.status === 'Cancelled'
                                    ? 'bg-[var(--workspace-subtle)] border-[var(--workspace-border)] text-[var(--workspace-muted)]'
                                    : 'bg-[var(--workspace-surface)] border-[var(--workspace-border)] text-[var(--workspace-ink)]'
                              }`}
                            >
                              {res.status}
                            </span>
                            <h3 className="text-sm font-semibold text-[var(--workspace-ink)]">
                              {res.itemLabel}
                            </h3>
                          </div>

                          <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-[var(--workspace-muted)]">
                            <span>
                              Buyer: <strong className="privacy-sensitive text-[var(--workspace-ink)]">{client?.fullName || res.clientName}</strong>
                            </span>
                            {client?.phone && <span className="privacy-sensitive">{client.phone}</span>}
                            <span>Reserved {formatReadableDate(res.reservedDateIso)}</span>
                            {res.pickupScheduledDateIso && (
                              <span>Pickup: {formatReadableDate(res.pickupScheduledDateIso)}</span>
                            )}
                            {res.holdExpiresDateIso && !fin.isDepositSatisfied && (
                              <span>Hold expires: {formatReadableDate(res.holdExpiresDateIso)}</span>
                            )}
                            {linkedAnimal && (
                              <button
                                type="button"
                                onClick={() => onOpenAnimal(linkedAnimal.id)}
                                className="min-h-[44px] inline-flex items-center gap-1 text-[var(--workspace-sage)] hover:underline font-medium"
                              >
                                {linkedAnimal.name}
                                <ExternalLink className="w-3 h-3" aria-hidden="true" />
                              </button>
                            )}
                          </div>
                        </div>

                        <div className="text-right font-mono tabular-nums space-y-0.5">
                          <div className="privacy-sensitive text-sm font-bold">
                            {formatCurrencyCents(fin.totalPriceCents, currencyCode)}
                          </div>
                          <div className="text-[11px] text-[var(--workspace-muted)]">
                            Paid <span className="privacy-sensitive">{formatCurrencyCents(fin.depositPaidCents, currencyCode)}</span> · Bal{' '}
                            <strong className="privacy-sensitive text-[var(--workspace-ink)]">
                              {formatCurrencyCents(fin.balanceRemainingCents, currencyCode)}
                            </strong>
                          </div>
                        </div>
                      </div>

                      {/* Deposit & Balance Progress Bar */}
                      <div className="space-y-1">
                        <div className="flex items-center justify-between text-[11px] text-[var(--workspace-muted)]">
                          <span>
                            Deposit <span className="privacy-sensitive">{formatCurrencyCents(fin.depositPaidCents, currencyCode)}</span> /{' '}
                            <span className="privacy-sensitive">{formatCurrencyCents(fin.depositRequiredCents, currencyCode)}</span> required (
                            {fin.depositCoveragePercent}%)
                          </span>
                          <span>{fin.totalPaidPercent}% of total price paid</span>
                        </div>
                        <div className="h-2 rounded-full bg-[var(--workspace-surface)] border border-[var(--workspace-border)] overflow-hidden">
                          <div
                            className="h-full bg-[var(--workspace-sage)] transition-all"
                            style={{ width: `${fin.totalPaidPercent}%` }}
                          />
                        </div>
                      </div>

                      {res.notes && (
                        <p className="text-xs text-[var(--workspace-muted)] bg-[var(--workspace-surface)] rounded-lg px-3 py-2 border border-[var(--workspace-border)]/70">
                          {res.notes}
                        </p>
                      )}

                      <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                        <div className="flex flex-wrap items-center gap-2">
                          {!isTerminal && (
                            <button
                              type="button"
                              onClick={() => openRecordPaymentModal(res)}
                              className="min-h-[44px] px-3 py-1 rounded-xl bg-[var(--workspace-sage)] text-[var(--workspace-on-sage)] text-xs font-semibold inline-flex items-center gap-1"
                            >
                              <DollarSign className="w-3.5 h-3.5" aria-hidden="true" />
                              Record Payment
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={() => setPrintAgreementRes(res)}
                            className="min-h-[44px] px-3 py-1 rounded-xl border border-[var(--workspace-border)] bg-[var(--workspace-surface)] hover:bg-[var(--workspace-subtle)] text-xs font-semibold inline-flex items-center gap-1.5"
                          >
                            <Printer className="w-3.5 h-3.5 text-[var(--workspace-sage)]" aria-hidden="true" />
                            Sales Agreement
                          </button>
                          {!isTerminal && (
                            <button
                              type="button"
                              onClick={() => openCompleteSaleModal(res)}
                              className="min-h-[44px] px-3 py-1 rounded-xl border border-[var(--workspace-sage)]/60 bg-[var(--workspace-sage-tint)] hover:brightness-105 text-xs font-semibold text-[var(--workspace-ink)] inline-flex items-center gap-1.5"
                            >
                              <CheckCircle2 className="w-3.5 h-3.5 text-[var(--workspace-sage)]" aria-hidden="true" />
                              Complete Sale
                            </button>
                          )}
                        </div>

                        <div className="flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() => openEditReservationModal(res)}
                            className="min-h-[44px] px-2.5 py-1 rounded-xl border border-[var(--workspace-border)] bg-[var(--workspace-surface)] hover:bg-[var(--workspace-subtle)] text-xs font-medium inline-flex items-center gap-1"
                          >
                            <Edit3 className="w-3.5 h-3.5" aria-hidden="true" />
                            Edit
                          </button>
                          <button
                            type="button"
                            onClick={() =>
                              handleDeleteWithConfirm(deleteKey, () => onDeleteReservation(res.id))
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
                    </article>
                  );
                })
              )}
            </div>
          )}
    </>
  );
}
