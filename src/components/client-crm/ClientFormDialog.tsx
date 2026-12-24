/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: the new/edit client contact form and its guarded dialog shell.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Client contact editor dialog: identity, contact preference, tags and notes.
 *
 * Split out of `src/components/ClientCrmScreen.tsx`; the screen keeps every hook, handler,
 * lock and dialog ref and passes a `Pick<CrmBindings, …>` slice in. Move markup between the
 * panels and the screen freely, but keep the pick list honest — it is the module's inputs.
 */

import type { CrmBindings } from './crmTypes';
import { CLIENT_KINDS, ClientKind, PREFERRED_CONTACT_METHODS, PreferredContactMethod } from '../../domain/models';
import { DialogShell } from '../DialogShell';
import { X } from 'lucide-react';

export function ClientFormDialog({ bindings }: { bindings: Pick<
    CrmBindings,
    | 'clientDialogRef'
    | 'clientDraft'
    | 'clientSubmitLock'
    | 'handleSaveClientForm'
    | 'setClientDraft'
  > }) {
  const { clientDialogRef, clientDraft, clientSubmitLock, handleSaveClientForm, setClientDraft } = bindings;
  return (
    <>
        {/* CLIENT MODAL */}
        {clientDraft && (
          <DialogShell
            dialogRef={clientDialogRef}
            ariaLabelledBy="crm-client-modal-title"
            onBackdropDismiss={() => {
              if (!clientSubmitLock.isSubmitting) setClientDraft(null);
            }}
            className="fixed inset-0 kb-overlay z-(--z-modal) bg-black/60 backdrop-blur-xs flex items-center justify-center"
          >
            <form
              onSubmit={(e) => void handleSaveClientForm(e)}
              className="bg-[var(--workspace-surface)] border border-[var(--workspace-border)] rounded-2xl w-full max-w-lg kb-sheet-90vh overflow-y-auto p-5 space-y-4 focus:outline-none scrollbar-themed"
            >
              <div className="flex items-start justify-between gap-3">
                <h2 id="crm-client-modal-title" className="font-display text-lg font-semibold">
                  {clientDraft.id ? 'Edit Client Contact' : 'New Client Contact'}
                </h2>
                <button
                  type="button"
                  onClick={() => setClientDraft(null)}
                  aria-label="Close client modal"
                  className="min-h-[34px] min-w-[34px] rounded-lg hover:bg-[var(--workspace-subtle)] flex items-center justify-center"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                <label className="space-y-1 sm:col-span-2">
                  <span className="font-semibold">Full Name *</span>
                  <input
                    type="text"
                    required
                    value={clientDraft.fullName}
                    onChange={(e) =>
                      setClientDraft((prev) => (prev ? { ...prev, fullName: e.target.value } : prev))
                    }
                    className="w-full min-h-[38px] px-3 py-1.5 rounded-xl bg-[var(--workspace-canvas)] border border-[var(--workspace-border)]"
                  />
                </label>

                <label className="space-y-1">
                  <span className="font-semibold">Ranch / Herd Name</span>
                  <input
                    type="text"
                    value={clientDraft.ranchOrHerdName}
                    onChange={(e) =>
                      setClientDraft((prev) =>
                        prev ? { ...prev, ranchOrHerdName: e.target.value } : prev
                      )
                    }
                    className="w-full min-h-[38px] px-3 py-1.5 rounded-xl bg-[var(--workspace-canvas)] border border-[var(--workspace-border)]"
                  />
                </label>

                <label className="space-y-1">
                  <span className="font-semibold">Client Type</span>
                  <select
                    value={clientDraft.clientKind}
                    onChange={(e) =>
                      setClientDraft((prev) =>
                        prev ? { ...prev, clientKind: e.target.value as ClientKind } : prev
                      )
                    }
                    className="w-full min-h-[38px] px-3 py-1.5 rounded-xl bg-[var(--workspace-canvas)] border border-[var(--workspace-border)]"
                  >
                    {CLIENT_KINDS.map((k) => (
                      <option key={k.value} value={k.value}>
                        {k.label}
                      </option>
                    ))}
                  </select>
                </label>

                <label className="space-y-1">
                  <span className="font-semibold">Phone</span>
                  <input
                    type="tel"
                    value={clientDraft.phone}
                    onChange={(e) =>
                      setClientDraft((prev) => (prev ? { ...prev, phone: e.target.value } : prev))
                    }
                    className="w-full min-h-[38px] px-3 py-1.5 rounded-xl bg-[var(--workspace-canvas)] border border-[var(--workspace-border)]"
                  />
                </label>

                <label className="space-y-1">
                  <span className="font-semibold">Email</span>
                  <input
                    type="email"
                    value={clientDraft.email}
                    onChange={(e) =>
                      setClientDraft((prev) => (prev ? { ...prev, email: e.target.value } : prev))
                    }
                    className="w-full min-h-[38px] px-3 py-1.5 rounded-xl bg-[var(--workspace-canvas)] border border-[var(--workspace-border)]"
                  />
                </label>

                <label className="space-y-1">
                  <span className="font-semibold">Preferred Contact</span>
                  <select
                    value={clientDraft.preferredContact}
                    onChange={(e) =>
                      setClientDraft((prev) =>
                        prev
                          ? { ...prev, preferredContact: e.target.value as PreferredContactMethod }
                          : prev
                      )
                    }
                    className="w-full min-h-[38px] px-3 py-1.5 rounded-xl bg-[var(--workspace-canvas)] border border-[var(--workspace-border)]"
                  >
                    {PREFERRED_CONTACT_METHODS.map((m) => (
                      <option key={m.value} value={m.value}>
                        {m.label}
                      </option>
                    ))}
                  </select>
                </label>

                <label className="space-y-1">
                  <span className="font-semibold">City / State</span>
                  <input
                    type="text"
                    value={clientDraft.cityState}
                    onChange={(e) =>
                      setClientDraft((prev) => (prev ? { ...prev, cityState: e.target.value } : prev))
                    }
                    className="w-full min-h-[38px] px-3 py-1.5 rounded-xl bg-[var(--workspace-canvas)] border border-[var(--workspace-border)]"
                  />
                </label>

                <label className="space-y-1 sm:col-span-2">
                  <span className="font-semibold">Pickup / Shipping Address</span>
                  <input
                    type="text"
                    value={clientDraft.shippingAddress}
                    onChange={(e) =>
                      setClientDraft((prev) =>
                        prev ? { ...prev, shippingAddress: e.target.value } : prev
                      )
                    }
                    className="w-full min-h-[38px] px-3 py-1.5 rounded-xl bg-[var(--workspace-canvas)] border border-[var(--workspace-border)]"
                  />
                </label>

                <label className="space-y-1 sm:col-span-2">
                  <span className="font-semibold">Tags (comma-separated)</span>
                  <input
                    type="text"
                    placeholder="Repeat buyer, Show home, Transport"
                    value={clientDraft.tagsText}
                    onChange={(e) =>
                      setClientDraft((prev) => (prev ? { ...prev, tagsText: e.target.value } : prev))
                    }
                    className="w-full min-h-[38px] px-3 py-1.5 rounded-xl bg-[var(--workspace-canvas)] border border-[var(--workspace-border)]"
                  />
                </label>

                <label className="space-y-1 sm:col-span-2">
                  <span className="font-semibold">Notes</span>
                  <textarea
                    rows={2}
                    value={clientDraft.notes}
                    onChange={(e) =>
                      setClientDraft((prev) => (prev ? { ...prev, notes: e.target.value } : prev))
                    }
                    className="w-full px-3 py-2 rounded-xl bg-[var(--workspace-canvas)] border border-[var(--workspace-border)]"
                  />
                </label>
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setClientDraft(null)}
                  className="min-h-[38px] px-4 py-2 rounded-xl border border-[var(--workspace-border)] text-xs font-medium"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={clientSubmitLock.isSubmitting}
                  className="min-h-[38px] px-4 py-2 rounded-xl bg-[var(--workspace-sage)] text-[var(--workspace-on-sage)] text-xs font-semibold disabled:opacity-60"
                >
                  {clientSubmitLock.isSubmitting ? 'Saving...' : 'Save Client'}
                </button>
              </div>
            </form>
          </DialogShell>
        )}
    </>
  );
}
