/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: the complete-handoff dialog, including the active-withdrawal disclosure.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Complete sale dialog: completion date, animal-sold and ledger flags.
 *
 * Split out of `src/components/ClientCrmScreen.tsx`; the screen keeps every hook, handler,
 * lock and dialog ref and passes a `Pick<CrmBindings, …>` slice in. Move markup between the
 * panels and the screen freely, but keep the pick list honest — it is the module's inputs.
 */

import type { CrmBindings } from './crmTypes';
import { formatCurrencyCents, formatReadableDate } from '../../domain/models';
import { DialogShell } from '../DialogShell';
import { AlertTriangle, X } from 'lucide-react';

export function CompleteSaleDialog({ bindings }: { bindings: Pick<
    CrmBindings,
    | 'completeMarkAnimalSold'
    | 'completeRecordLedger'
    | 'completeSaleDate'
    | 'completeSaleDialogRef'
    | 'completeSaleRes'
    | 'completeSaleSubmitLock'
    | 'completeSaleWithdrawal'
    | 'currencyCode'
    | 'handleCompleteSaleSubmit'
    | 'setCompleteMarkAnimalSold'
    | 'setCompleteRecordLedger'
    | 'setCompleteSaleDate'
    | 'setCompleteSaleRes'
  > }) {
  const { completeMarkAnimalSold, completeRecordLedger, completeSaleDate, completeSaleDialogRef, completeSaleRes, completeSaleSubmitLock, completeSaleWithdrawal, currencyCode, handleCompleteSaleSubmit, setCompleteMarkAnimalSold, setCompleteRecordLedger, setCompleteSaleDate, setCompleteSaleRes } = bindings;
  return (
    <>
        {/* COMPLETE SALE MODAL */}
        {completeSaleRes && (
          <DialogShell
            dialogRef={completeSaleDialogRef}
            ariaLabelledBy="crm-complete-sale-title"
            onBackdropDismiss={() => {
              if (!completeSaleSubmitLock.isSubmitting) {setCompleteSaleRes(null);};
            }}
            className="fixed inset-0 kb-overlay z-(--z-modal) bg-black/60 backdrop-blur-xs flex items-center justify-center"
          >
            <form
              onSubmit={(e) => void handleCompleteSaleSubmit(e)}
              className="bg-[var(--workspace-surface)] border border-[var(--workspace-border)] rounded-2xl w-full max-w-md p-5 space-y-4 focus:outline-none"
            >
              <div className="flex items-start justify-between gap-3">
                <div>
                  <h2 id="crm-complete-sale-title" className="font-display text-lg font-semibold">
                    Complete Handoff &amp; Sale
                  </h2>
                  <p className="text-xs text-[var(--workspace-muted)]">
                    {completeSaleRes.agreementNumber} · {completeSaleRes.clientName}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setCompleteSaleRes(null)}
                  aria-label="Close complete sale modal"
                  className="min-h-[34px] min-w-[34px] rounded-lg hover:bg-[var(--workspace-subtle)] flex items-center justify-center"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              {completeSaleWithdrawal && (
                <div className="rounded-xl border border-[var(--workspace-terracotta)] bg-[var(--workspace-terracotta-tint)] p-3 text-xs flex items-start gap-2">
                  <AlertTriangle
                    className="w-4 h-4 text-[var(--workspace-terracotta)] shrink-0 mt-0.5"
                    aria-hidden="true"
                  />
                  <div>
                    <div className="font-semibold">Active Medication Withdrawal</div>
                    <div className="text-[11px] text-[var(--workspace-muted)]">
                      {completeSaleWithdrawal.medicationSummary} clears{' '}
                      {formatReadableDate(completeSaleWithdrawal.clearDateIso)}. Ensure buyer receives disclosure on the printable Sales Agreement.
                    </div>
                  </div>
                </div>
              )}

              <div className="space-y-3 text-xs">
                <label className="block space-y-1">
                  <span className="font-semibold">Pickup / Completion Date</span>
                  <input
                    type="date"
                    value={completeSaleDate}
                    onChange={(e) => setCompleteSaleDate(e.target.value)}
                    className="w-full min-h-[38px] px-3 py-1.5 rounded-xl bg-[var(--workspace-canvas)] border border-[var(--workspace-border)]"
                  />
                </label>

                {completeSaleRes.animalId && (
                  <label className="flex items-center gap-2 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={completeMarkAnimalSold}
                      onChange={(e) => setCompleteMarkAnimalSold(e.target.checked)}
                      className="rounded border-[var(--workspace-border)]"
                    />
                    <span>Mark linked animal status as Sold &amp; record buyer</span>
                  </label>
                )}

                <label className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={completeRecordLedger}
                    onChange={(e) => setCompleteRecordLedger(e.target.checked)}
                    className="rounded border-[var(--workspace-border)]"
                  />
                  <span>
                    Record {formatCurrencyCents(Math.max(completeSaleRes.totalPriceCents, completeSaleRes.depositPaidCents), currencyCode)} income entry in Economics Ledger
                  </span>
                </label>
              </div>

              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setCompleteSaleRes(null)}
                  className="min-h-[38px] px-4 py-2 rounded-xl border border-[var(--workspace-border)] text-xs font-medium"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={completeSaleSubmitLock.isSubmitting}
                  className="min-h-[38px] px-4 py-2 rounded-xl bg-[var(--workspace-sage)] text-[var(--workspace-on-sage)] text-xs font-semibold disabled:opacity-60"
                >
                  {completeSaleSubmitLock.isSubmitting ? 'Completing...' : 'Complete Sale'}
                </button>
              </div>
            </form>
          </DialogShell>
        )}
    </>
  );
}
