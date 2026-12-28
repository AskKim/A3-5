/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: the record-payment dialog.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Record payment dialog: amount, date and method for one reservation.
 *
 * Split out of `src/components/ClientCrmScreen.tsx`; the screen keeps every hook, handler,
 * lock and dialog ref and passes a `Pick<CrmBindings, …>` slice in. Move markup between the
 * panels and the screen freely, but keep the pick list honest — it is the module's inputs.
 */

import type { CrmBindings } from './crmTypes';
import { DialogShell } from '../DialogShell';
import { DialogFooter } from '../DialogFooter';
import { X } from 'lucide-react';

export function PaymentDialog({ bindings }: { bindings: Pick<
    CrmBindings,
    | 'crmFormError'
    | 'currencyCode'
    | 'handleRecordPaymentSubmit'
    | 'paymentAmountInput'
    | 'paymentDateInput'
    | 'paymentDialogRef'
    | 'paymentMethodInput'
    | 'paymentModalRes'
    | 'paymentSubmitLock'
    | 'setPaymentAmountInput'
    | 'setPaymentDateInput'
    | 'setPaymentMethodInput'
    | 'setPaymentModalRes'
  > }) {
  const { crmFormError, currencyCode, handleRecordPaymentSubmit, paymentAmountInput, paymentDateInput, paymentDialogRef, paymentMethodInput, paymentModalRes, paymentSubmitLock, setPaymentAmountInput, setPaymentDateInput, setPaymentMethodInput, setPaymentModalRes } = bindings;
  return (
    <>
        {/* RECORD PAYMENT MODAL */}
        {paymentModalRes && (
          <DialogShell
            dialogRef={paymentDialogRef}
            ariaLabelledBy="crm-payment-modal-title"
            onBackdropDismiss={() => {
              if (!paymentSubmitLock.isSubmitting) {setPaymentModalRes(null);};
            }}
            className="fixed inset-0 kb-overlay z-(--z-modal) bg-black/60 backdrop-blur-xs flex items-center justify-center"
          >
            <form
              onSubmit={(e) => void handleRecordPaymentSubmit(e)}
              className="bg-[var(--workspace-surface)] border border-[var(--workspace-border)] rounded-2xl w-full max-w-md p-5 space-y-4 focus:outline-none"
            >
              <div className="flex items-start justify-between gap-3">
                <div>
                  <h2 id="crm-payment-modal-title" className="font-display text-lg font-semibold">
                    Record Payment — {paymentModalRes.agreementNumber}
                  </h2>
                  <p className="text-xs text-[var(--workspace-muted)]">
                    <span className="privacy-sensitive">{paymentModalRes.clientName}</span> · {paymentModalRes.itemLabel}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setPaymentModalRes(null)}
                  aria-label="Close payment modal"
                  className="min-h-[34px] min-w-[34px] rounded-lg hover:bg-[var(--workspace-subtle)] flex items-center justify-center"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              {crmFormError && (
                <div role="alert" className="p-3 rounded-xl bg-[var(--workspace-terracotta-tint)] border border-[var(--workspace-terracotta)] text-xs font-medium">
                  {crmFormError}
                </div>
              )}

              <div className="space-y-3 text-xs">
                <label className="block space-y-1">
                  <span className="font-semibold">Payment Received ({currencyCode}) *</span>
                  <input
                    type="text"
                    inputMode="decimal"
                    required
                    value={paymentAmountInput}
                    onChange={(e) => setPaymentAmountInput(e.target.value)}
                    className="privacy-sensitive w-full min-h-[38px] px-3 py-1.5 rounded-xl bg-[var(--workspace-canvas)] border border-[var(--workspace-border)] font-mono"
                  />
                </label>

                <label className="block space-y-1">
                  <span className="font-semibold">Payment Date</span>
                  <input
                    type="date"
                    value={paymentDateInput}
                    onChange={(e) => setPaymentDateInput(e.target.value)}
                    className="w-full min-h-[38px] px-3 py-1.5 rounded-xl bg-[var(--workspace-canvas)] border border-[var(--workspace-border)]"
                  />
                </label>

                <label className="block space-y-1">
                  <span className="font-semibold">Payment Method</span>
                  <input
                    type="text"
                    placeholder="Venmo, Zelle, Cash, Check..."
                    value={paymentMethodInput}
                    onChange={(e) => setPaymentMethodInput(e.target.value)}
                    className="w-full min-h-[38px] px-3 py-1.5 rounded-xl bg-[var(--workspace-canvas)] border border-[var(--workspace-border)]"
                  />
                </label>
              </div>

              <DialogFooter
                onCancel={() => setPaymentModalRes(null)}
                isSubmitting={paymentSubmitLock.isSubmitting}
                busyLabel="Saving..."
                submitLabel="Apply Payment"
              />
            </form>
          </DialogShell>
        )}
    </>
  );
}
