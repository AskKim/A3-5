/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: the new/edit reservation form: agreement number, pricing, deposit and pickup terms.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Reservation editor dialog.
 *
 * Split out of `src/components/ClientCrmScreen.tsx`; the screen keeps every hook, handler,
 * lock and dialog ref and passes a `Pick<CrmBindings, …>` slice in. Move markup between the
 * panels and the screen freely, but keep the pick list honest — it is the module's inputs.
 */

import type { CrmBindings } from './crmTypes';
import { RESERVATION_STATUSES, ReservationStatus } from '../../domain/models';
import { DialogShell } from '../DialogShell';
import { Check, X } from 'lucide-react';

export function ReservationFormDialog({ bindings }: { bindings: Pick<
    CrmBindings,
    | 'availableAnimals'
    | 'breedings'
    | 'clientById'
    | 'clientContacts'
    | 'currencyCode'
    | 'handleSaveReservationForm'
    | 'herdById'
    | 'reservationDialogRef'
    | 'reservationDraft'
    | 'reservationSubmitLock'
    | 'setReservationDraft'
  > }) {
  const { availableAnimals, breedings, clientById, clientContacts, currencyCode, handleSaveReservationForm, herdById, reservationDialogRef, reservationDraft, reservationSubmitLock, setReservationDraft } = bindings;
  return (
    <>
        {/* RESERVATION MODAL */}
        {reservationDraft && (
          <DialogShell
            dialogRef={reservationDialogRef}
            ariaLabelledBy="crm-reservation-modal-title"
            onBackdropDismiss={() => {
              if (!reservationSubmitLock.isSubmitting) {setReservationDraft(null);};
            }}
            className="fixed inset-0 kb-overlay z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center"
          >
            <form
              onSubmit={(e) => void handleSaveReservationForm(e)}
              className="bg-[var(--workspace-surface)] border border-[var(--workspace-border)] rounded-2xl w-full max-w-2xl kb-sheet-90vh overflow-y-auto p-5 space-y-4 focus:outline-none scrollbar-themed"
            >
              <div className="flex items-start justify-between gap-3">
                <h2 id="crm-reservation-modal-title" className="font-display text-lg font-semibold">
                  {reservationDraft.id ? 'Edit Reservation & Deposit' : 'New Animal / Litter Reservation'}
                </h2>
                <button
                  type="button"
                  onClick={() => setReservationDraft(null)}
                  aria-label="Close reservation modal"
                  className="min-h-[34px] min-w-[34px] rounded-lg hover:bg-[var(--workspace-subtle)] flex items-center justify-center"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                <label className="space-y-1">
                  <span className="font-semibold">Agreement #</span>
                  <input
                    type="text"
                    value={reservationDraft.agreementNumber}
                    onChange={(e) =>
                      setReservationDraft((prev) =>
                        prev ? { ...prev, agreementNumber: e.target.value } : prev
                      )
                    }
                    className="w-full min-h-[38px] px-3 py-1.5 rounded-xl bg-[var(--workspace-canvas)] border border-[var(--workspace-border)] font-mono"
                  />
                </label>

                <label className="space-y-1">
                  <span className="font-semibold">Status</span>
                  <select
                    value={reservationDraft.status}
                    onChange={(e) =>
                      setReservationDraft((prev) =>
                        prev ? { ...prev, status: e.target.value as ReservationStatus } : prev
                      )
                    }
                    className="w-full min-h-[38px] px-3 py-1.5 rounded-xl bg-[var(--workspace-canvas)] border border-[var(--workspace-border)]"
                  >
                    {RESERVATION_STATUSES.map((s) => (
                      <option key={s} value={s}>
                        {s}
                      </option>
                    ))}
                  </select>
                </label>

                <label className="space-y-1">
                  <span className="font-semibold">Saved Client</span>
                  <select
                    value={reservationDraft.clientId}
                    onChange={(e) => {
                      const selected = clientById.get(e.target.value);
                      setReservationDraft((prev) =>
                        prev
                          ? {
                              ...prev,
                              clientId: e.target.value,
                              clientName: selected?.fullName || prev.clientName,
                            }
                          : prev
                      );
                    }}
                    className="w-full min-h-[38px] px-3 py-1.5 rounded-xl bg-[var(--workspace-canvas)] border border-[var(--workspace-border)]"
                  >
                    <option value="">-- Enter buyer name directly --</option>
                    {clientContacts.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.fullName}
                      </option>
                    ))}
                  </select>
                </label>

                <label className="space-y-1">
                  <span className="font-semibold">Buyer Name *</span>
                  <input
                    type="text"
                    required
                    value={reservationDraft.clientName}
                    onChange={(e) =>
                      setReservationDraft((prev) =>
                        prev ? { ...prev, clientName: e.target.value } : prev
                      )
                    }
                    className="w-full min-h-[38px] px-3 py-1.5 rounded-xl bg-[var(--workspace-canvas)] border border-[var(--workspace-border)]"
                  />
                </label>

                <label className="space-y-1">
                  <span className="font-semibold">Linked Animal</span>
                  <select
                    value={reservationDraft.animalId}
                    onChange={(e) => {
                      const linked = herdById.get(e.target.value);
                      setReservationDraft((prev) =>
                        prev
                          ? {
                              ...prev,
                              animalId: e.target.value,
                              itemLabel:
                                linked && !prev.itemLabel
                                  ? `${linked.name}${linked.tattoo ? ` (#${linked.tattoo})` : ''}`
                                  : prev.itemLabel,
                            }
                          : prev
                      );
                    }}
                    className="w-full min-h-[38px] px-3 py-1.5 rounded-xl bg-[var(--workspace-canvas)] border border-[var(--workspace-border)]"
                  >
                    <option value="">-- Optional specific animal --</option>
                    {availableAnimals.map((a) => (
                      <option key={a.id} value={a.id}>
                        {a.name} {a.tattoo ? `(#${a.tattoo})` : ''} · {a.sex}
                      </option>
                    ))}
                  </select>
                </label>

                <label className="space-y-1">
                  <span className="font-semibold">Linked Pairing / Litter</span>
                  <select
                    value={reservationDraft.breedingId}
                    onChange={(e) =>
                      setReservationDraft((prev) =>
                        prev ? { ...prev, breedingId: e.target.value } : prev
                      )
                    }
                    className="w-full min-h-[38px] px-3 py-1.5 rounded-xl bg-[var(--workspace-canvas)] border border-[var(--workspace-border)]"
                  >
                    <option value="">-- Optional litter pick pairing --</option>
                    {breedings.map((b) => (
                      <option key={b.id} value={b.id}>
                        {b.sireName || 'Sire'} × {b.damName || 'Dam'} ({b.status})
                      </option>
                    ))}
                  </select>
                </label>

                <label className="space-y-1 sm:col-span-2">
                  <span className="font-semibold">Reserved Animal / Litter Pick Description *</span>
                  <input
                    type="text"
                    required
                    placeholder="e.g. Black Doe #B14 or 1st Pick Buck from Fall Litter"
                    value={reservationDraft.itemLabel}
                    onChange={(e) =>
                      setReservationDraft((prev) =>
                        prev ? { ...prev, itemLabel: e.target.value } : prev
                      )
                    }
                    className="w-full min-h-[38px] px-3 py-1.5 rounded-xl bg-[var(--workspace-canvas)] border border-[var(--workspace-border)]"
                  />
                </label>

                <label className="space-y-1">
                  <span className="font-semibold">Total Price ({currencyCode})</span>
                  <input
                    type="number"
                    step="0.01"
                    min={0}
                    value={reservationDraft.totalPrice}
                    onChange={(e) =>
                      setReservationDraft((prev) =>
                        prev ? { ...prev, totalPrice: e.target.value } : prev
                      )
                    }
                    className="w-full min-h-[38px] px-3 py-1.5 rounded-xl bg-[var(--workspace-canvas)] border border-[var(--workspace-border)]"
                  />
                </label>

                <label className="space-y-1">
                  <span className="font-semibold">Deposit Required ({currencyCode})</span>
                  <input
                    type="number"
                    step="0.01"
                    min={0}
                    value={reservationDraft.depositRequired}
                    onChange={(e) =>
                      setReservationDraft((prev) =>
                        prev ? { ...prev, depositRequired: e.target.value } : prev
                      )
                    }
                    className="w-full min-h-[38px] px-3 py-1.5 rounded-xl bg-[var(--workspace-canvas)] border border-[var(--workspace-border)]"
                  />
                </label>

                <label className="space-y-1">
                  <span className="font-semibold">Deposit / Payments Paid ({currencyCode})</span>
                  <input
                    type="number"
                    step="0.01"
                    min={0}
                    value={reservationDraft.depositPaid}
                    onChange={(e) =>
                      setReservationDraft((prev) =>
                        prev ? { ...prev, depositPaid: e.target.value } : prev
                      )
                    }
                    className="w-full min-h-[38px] px-3 py-1.5 rounded-xl bg-[var(--workspace-canvas)] border border-[var(--workspace-border)]"
                  />
                </label>

                <label className="space-y-1">
                  <span className="font-semibold">Payment Method</span>
                  <input
                    type="text"
                    placeholder="Cash, Venmo, Zelle, Check..."
                    value={reservationDraft.paymentMethod}
                    onChange={(e) =>
                      setReservationDraft((prev) =>
                        prev ? { ...prev, paymentMethod: e.target.value } : prev
                      )
                    }
                    className="w-full min-h-[38px] px-3 py-1.5 rounded-xl bg-[var(--workspace-canvas)] border border-[var(--workspace-border)]"
                  />
                </label>

                <label className="space-y-1">
                  <span className="font-semibold">Deposit Due Date</span>
                  <input
                    type="date"
                    value={reservationDraft.depositDueDateIso}
                    onChange={(e) =>
                      setReservationDraft((prev) =>
                        prev ? { ...prev, depositDueDateIso: e.target.value } : prev
                      )
                    }
                    className="w-full min-h-[38px] px-3 py-1.5 rounded-xl bg-[var(--workspace-canvas)] border border-[var(--workspace-border)]"
                  />
                </label>

                <label className="space-y-1">
                  <span className="font-semibold">Hold Expires Date</span>
                  <input
                    type="date"
                    value={reservationDraft.holdExpiresDateIso}
                    onChange={(e) =>
                      setReservationDraft((prev) =>
                        prev ? { ...prev, holdExpiresDateIso: e.target.value } : prev
                      )
                    }
                    className="w-full min-h-[38px] px-3 py-1.5 rounded-xl bg-[var(--workspace-canvas)] border border-[var(--workspace-border)]"
                  />
                </label>

                <label className="space-y-1">
                  <span className="font-semibold">Balance Reminder Date</span>
                  <input
                    type="date"
                    value={reservationDraft.balanceReminderDateIso}
                    onChange={(e) =>
                      setReservationDraft((prev) =>
                        prev ? { ...prev, balanceReminderDateIso: e.target.value } : prev
                      )
                    }
                    className="w-full min-h-[38px] px-3 py-1.5 rounded-xl bg-[var(--workspace-canvas)] border border-[var(--workspace-border)]"
                  />
                </label>

                <label className="space-y-1">
                  <span className="font-semibold">Scheduled Pickup Date</span>
                  <input
                    type="date"
                    value={reservationDraft.pickupScheduledDateIso}
                    onChange={(e) =>
                      setReservationDraft((prev) =>
                        prev ? { ...prev, pickupScheduledDateIso: e.target.value } : prev
                      )
                    }
                    className="w-full min-h-[38px] px-3 py-1.5 rounded-xl bg-[var(--workspace-canvas)] border border-[var(--workspace-border)]"
                  />
                </label>

                <label className="space-y-1 sm:col-span-2">
                  <span className="font-semibold">Custom Deposit Terms (Optional)</span>
                  <textarea
                    rows={2}
                    placeholder="Leave blank for standard non-refundable deposit & pedigree transfer clause."
                    value={reservationDraft.termsSummary}
                    onChange={(e) =>
                      setReservationDraft((prev) =>
                        prev ? { ...prev, termsSummary: e.target.value } : prev
                      )
                    }
                    className="w-full px-3 py-2 rounded-xl bg-[var(--workspace-canvas)] border border-[var(--workspace-border)]"
                  />
                </label>

                <label className="space-y-1 sm:col-span-2">
                  <span className="font-semibold">Notes</span>
                  <textarea
                    rows={2}
                    value={reservationDraft.notes}
                    onChange={(e) =>
                      setReservationDraft((prev) => (prev ? { ...prev, notes: e.target.value } : prev))
                    }
                    className="w-full px-3 py-2 rounded-xl bg-[var(--workspace-canvas)] border border-[var(--workspace-border)]"
                  />
                </label>
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setReservationDraft(null)}
                  className="min-h-[38px] px-4 py-2 rounded-xl border border-[var(--workspace-border)] text-xs font-medium"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={reservationSubmitLock.isSubmitting}
                  className="min-h-[38px] px-4 py-2 rounded-xl bg-[var(--workspace-sage)] text-[var(--workspace-on-sage)] text-xs font-semibold disabled:opacity-60"
                >
                  {reservationSubmitLock.isSubmitting ? 'Saving...' : 'Save Reservation'}
                </button>
              </div>
            </form>
          </DialogShell>
        )}
    </>
  );
}
