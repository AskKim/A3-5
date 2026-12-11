/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: the new/edit waitlist inquiry form: queue rank, intent, desired stock and dates.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Waitlist inquiry editor dialog.
 *
 * Split out of `src/components/ClientCrmScreen.tsx`; the screen keeps every hook, handler,
 * lock and dialog ref and passes a `Pick<CrmBindings, …>` slice in. Move markup between the
 * panels and the screen freely, but keep the pick list honest — it is the module's inputs.
 */

import type { CrmBindings } from './crmTypes';
import { WAITLIST_INTENTS, WAITLIST_STATUSES, WaitlistIntent, WaitlistStatus } from '../../domain/models';
import { DialogShell } from '../DialogShell';
import { X } from 'lucide-react';

export function WaitlistFormDialog({ bindings }: { bindings: Pick<
    CrmBindings,
    | 'activeBreedings'
    | 'clientById'
    | 'clientContacts'
    | 'currencyCode'
    | 'handleSaveWaitlistForm'
    | 'setWaitlistDraft'
    | 'speciesProfile'
    | 'waitlistDialogRef'
    | 'waitlistDraft'
    | 'waitlistSubmitLock'
  > }) {
  const { activeBreedings, clientById, clientContacts, currencyCode, handleSaveWaitlistForm, setWaitlistDraft, speciesProfile, waitlistDialogRef, waitlistDraft, waitlistSubmitLock } = bindings;
  return (
    <>
        {/* WAITLIST MODAL */}
        {waitlistDraft && (
          <DialogShell
            dialogRef={waitlistDialogRef}
            ariaLabelledBy="crm-waitlist-modal-title"
            onBackdropDismiss={() => {
              if (!waitlistSubmitLock.isSubmitting) {setWaitlistDraft(null);};
            }}
            className="fixed inset-0 kb-overlay z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center"
          >
            <form
              onSubmit={(e) => void handleSaveWaitlistForm(e)}
              className="bg-[var(--workspace-surface)] border border-[var(--workspace-border)] rounded-2xl w-full max-w-lg kb-sheet-90vh overflow-y-auto p-5 space-y-4 focus:outline-none scrollbar-themed"
            >
              <div className="flex items-start justify-between gap-3">
                <h2 id="crm-waitlist-modal-title" className="font-display text-lg font-semibold">
                  {waitlistDraft.id ? 'Edit Waitlist Inquiry' : 'New Buyer Waitlist Inquiry'}
                </h2>
                <button
                  type="button"
                  onClick={() => setWaitlistDraft(null)}
                  aria-label="Close waitlist modal"
                  className="min-h-[34px] min-w-[34px] rounded-lg hover:bg-[var(--workspace-subtle)] flex items-center justify-center"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                <label className="space-y-1">
                  <span className="font-semibold">Saved Client</span>
                  <select
                    value={waitlistDraft.clientId}
                    onChange={(e) => {
                      const selected = clientById.get(e.target.value);
                      setWaitlistDraft((prev) =>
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
                    <option value="">-- Enter name directly --</option>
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
                    value={waitlistDraft.clientName}
                    onChange={(e) =>
                      setWaitlistDraft((prev) =>
                        prev ? { ...prev, clientName: e.target.value } : prev
                      )
                    }
                    className="w-full min-h-[38px] px-3 py-1.5 rounded-xl bg-[var(--workspace-canvas)] border border-[var(--workspace-border)]"
                  />
                </label>

                <label className="space-y-1">
                  <span className="font-semibold">Queue Rank</span>
                  <input
                    type="number"
                    min={1}
                    value={waitlistDraft.priorityRank}
                    onChange={(e) =>
                      setWaitlistDraft((prev) =>
                        prev ? { ...prev, priorityRank: e.target.value } : prev
                      )
                    }
                    className="w-full min-h-[38px] px-3 py-1.5 rounded-xl bg-[var(--workspace-canvas)] border border-[var(--workspace-border)]"
                  />
                </label>

                <label className="space-y-1">
                  <span className="font-semibold">Status</span>
                  <select
                    value={waitlistDraft.status}
                    onChange={(e) =>
                      setWaitlistDraft((prev) =>
                        prev ? { ...prev, status: e.target.value as WaitlistStatus } : prev
                      )
                    }
                    className="w-full min-h-[38px] px-3 py-1.5 rounded-xl bg-[var(--workspace-canvas)] border border-[var(--workspace-border)]"
                  >
                    {WAITLIST_STATUSES.map((s) => (
                      <option key={s} value={s}>
                        {s}
                      </option>
                    ))}
                  </select>
                </label>

                <label className="space-y-1">
                  <span className="font-semibold">Buyer Intent</span>
                  <select
                    value={waitlistDraft.intent}
                    onChange={(e) =>
                      setWaitlistDraft((prev) =>
                        prev ? { ...prev, intent: e.target.value as WaitlistIntent } : prev
                      )
                    }
                    className="w-full min-h-[38px] px-3 py-1.5 rounded-xl bg-[var(--workspace-canvas)] border border-[var(--workspace-border)]"
                  >
                    {WAITLIST_INTENTS.map((i) => (
                      <option key={i} value={i}>
                        {i}
                      </option>
                    ))}
                  </select>
                </label>

                <label className="space-y-1">
                  <span className="font-semibold">Preferred Sex</span>
                  <select
                    value={waitlistDraft.preferredSex}
                    onChange={(e) =>
                      setWaitlistDraft((prev) =>
                        prev
                          ? { ...prev, preferredSex: e.target.value as 'Any' | 'Male' | 'Female' }
                          : prev
                      )
                    }
                    className="w-full min-h-[38px] px-3 py-1.5 rounded-xl bg-[var(--workspace-canvas)] border border-[var(--workspace-border)]"
                  >
                    <option value="Any">Any Sex</option>
                    <option value="Male">{speciesProfile.maleLabel} (Male)</option>
                    <option value="Female">{speciesProfile.femaleLabel} (Female)</option>
                  </select>
                </label>

                <label className="space-y-1">
                  <span className="font-semibold">Desired Breed</span>
                  <input
                    type="text"
                    value={waitlistDraft.desiredBreed}
                    onChange={(e) =>
                      setWaitlistDraft((prev) =>
                        prev ? { ...prev, desiredBreed: e.target.value } : prev
                      )
                    }
                    className="w-full min-h-[38px] px-3 py-1.5 rounded-xl bg-[var(--workspace-canvas)] border border-[var(--workspace-border)]"
                  />
                </label>

                <label className="space-y-1">
                  <span className="font-semibold">Desired Variety / Color</span>
                  <input
                    type="text"
                    value={waitlistDraft.desiredVariety}
                    onChange={(e) =>
                      setWaitlistDraft((prev) =>
                        prev ? { ...prev, desiredVariety: e.target.value } : prev
                      )
                    }
                    className="w-full min-h-[38px] px-3 py-1.5 rounded-xl bg-[var(--workspace-canvas)] border border-[var(--workspace-border)]"
                  />
                </label>

                <label className="space-y-1 sm:col-span-2">
                  <span className="font-semibold">Preferred Pairing / Litter</span>
                  <select
                    value={waitlistDraft.preferredBreedingId}
                    onChange={(e) =>
                      setWaitlistDraft((prev) =>
                        prev ? { ...prev, preferredBreedingId: e.target.value } : prev
                      )
                    }
                    className="w-full min-h-[38px] px-3 py-1.5 rounded-xl bg-[var(--workspace-canvas)] border border-[var(--workspace-border)]"
                  >
                    <option value="">-- Any pairing --</option>
                    {activeBreedings.map((b) => (
                      <option key={b.id} value={b.id}>
                        {b.sireName || 'Sire'} × {b.damName || 'Dam'} ({b.status})
                      </option>
                    ))}
                  </select>
                </label>

                <label className="space-y-1">
                  <span className="font-semibold">Inquiry Date</span>
                  <input
                    type="date"
                    value={waitlistDraft.inquiryDateIso}
                    onChange={(e) =>
                      setWaitlistDraft((prev) =>
                        prev ? { ...prev, inquiryDateIso: e.target.value } : prev
                      )
                    }
                    className="w-full min-h-[38px] px-3 py-1.5 rounded-xl bg-[var(--workspace-canvas)] border border-[var(--workspace-border)]"
                  />
                </label>

                <label className="space-y-1">
                  <span className="font-semibold">Follow-Up Reminder Date</span>
                  <input
                    type="date"
                    value={waitlistDraft.followUpDateIso}
                    onChange={(e) =>
                      setWaitlistDraft((prev) =>
                        prev ? { ...prev, followUpDateIso: e.target.value } : prev
                      )
                    }
                    className="w-full min-h-[38px] px-3 py-1.5 rounded-xl bg-[var(--workspace-canvas)] border border-[var(--workspace-border)]"
                  />
                </label>

                <label className="space-y-1">
                  <span className="font-semibold">Needed By Date</span>
                  <input
                    type="date"
                    value={waitlistDraft.requestedByDateIso}
                    onChange={(e) =>
                      setWaitlistDraft((prev) =>
                        prev ? { ...prev, requestedByDateIso: e.target.value } : prev
                      )
                    }
                    className="w-full min-h-[38px] px-3 py-1.5 rounded-xl bg-[var(--workspace-canvas)] border border-[var(--workspace-border)]"
                  />
                </label>

                <label className="space-y-1">
                  <span className="font-semibold">Max Budget ({currencyCode})</span>
                  <input
                    type="number"
                    step="0.01"
                    min={0}
                    value={waitlistDraft.maxBudget}
                    onChange={(e) =>
                      setWaitlistDraft((prev) =>
                        prev ? { ...prev, maxBudget: e.target.value } : prev
                      )
                    }
                    className="w-full min-h-[38px] px-3 py-1.5 rounded-xl bg-[var(--workspace-canvas)] border border-[var(--workspace-border)]"
                  />
                </label>

                <label className="space-y-1 sm:col-span-2">
                  <span className="font-semibold">Notes</span>
                  <textarea
                    rows={2}
                    value={waitlistDraft.notes}
                    onChange={(e) =>
                      setWaitlistDraft((prev) => (prev ? { ...prev, notes: e.target.value } : prev))
                    }
                    className="w-full px-3 py-2 rounded-xl bg-[var(--workspace-canvas)] border border-[var(--workspace-border)]"
                  />
                </label>
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setWaitlistDraft(null)}
                  className="min-h-[38px] px-4 py-2 rounded-xl border border-[var(--workspace-border)] text-xs font-medium"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={waitlistSubmitLock.isSubmitting}
                  className="min-h-[38px] px-4 py-2 rounded-xl bg-[var(--workspace-sage)] text-[var(--workspace-on-sage)] text-xs font-semibold disabled:opacity-60"
                >
                  {waitlistSubmitLock.isSubmitting ? 'Saving...' : 'Save Waitlist'}
                </button>
              </div>
            </form>
          </DialogShell>
        )}
    </>
  );
}
