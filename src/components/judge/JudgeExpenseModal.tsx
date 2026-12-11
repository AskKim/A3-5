/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The expense editor dialog: entry fields, category and payer selects, the mileage link and the save/cancel row.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Region extracted verbatim from `JudgeNotebookScreen.tsx` on 2026-12-02 (IMP-574). The screen owns
 * every handler, submit lock and piece of state; this module renders the same element tree in the
 * same order and keeps the same guards, formatting and copy.
 */
import { X } from 'lucide-react';
import { FormEvent } from 'react';
import { JUDGE_EXPENSE_CATEGORIES, JudgeAssignment, JudgeExpenseCategory } from '../../domain/models';
import { DialogShell } from '../DialogShell';
import type { ExpenseFormState } from './judgeNotebookTypes';
import type { Dispatch, RefObject, SetStateAction } from 'react';

export interface JudgeExpenseModalProps {
  baseId: string;
  closeExpenseModal: () => void;
  currencyCode: string;
  expenseDialogRef: RefObject<HTMLDivElement | null>;
  expenseError: string | null;
  expenseForm: ExpenseFormState;
  expenseModalOpen: boolean;
  handleSubmitExpense: (e: FormEvent<Element>) => Promise<void>;
  setExpenseForm: Dispatch<SetStateAction<ExpenseFormState>>;
  submitLock: { isSubmitting: boolean; isLockedNow: () => boolean; runLocked: <T>(fn: () => T | Promise<T>) => Promise<{ skipped: boolean; value?: T | undefined; }>; };
  judgeAssignments: JudgeAssignment[];
}

export function JudgeExpenseModal({
  baseId,
  closeExpenseModal,
  currencyCode,
  expenseDialogRef,
  expenseError,
  expenseForm,
  expenseModalOpen,
  handleSubmitExpense,
  setExpenseForm,
  submitLock,
  judgeAssignments,
}: JudgeExpenseModalProps) {
  return (
    <>
{/* EXPENSE EDITOR MODAL */}
{expenseModalOpen && (
  <DialogShell
    dialogRef={expenseDialogRef}
    ariaLabelledBy={`${baseId}-exp-title`}
    onBackdropDismiss={closeExpenseModal}
    className="fixed inset-0 kb-overlay z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center"
  >
    <form
      onSubmit={(e) => void handleSubmitExpense(e)}
      className="bg-[var(--workspace-surface)] border border-[var(--workspace-border)] rounded-2xl w-full max-w-lg kb-sheet-90vh overflow-y-auto p-6 space-y-4 focus:outline-none scrollbar-themed"
    >
      <div className="flex items-start justify-between gap-3">
        <div>
          <h2 id={`${baseId}-exp-title`} className="font-display text-xl font-semibold">
            {expenseForm.id ? 'Edit Judging Expense' : 'Log Judging Expense'}
          </h2>
          <p className="text-xs text-[var(--workspace-muted)]">
            Track lodging, airfare, rental cars, meals, coats, or license fees.
          </p>
        </div>
        <button
          type="button"
          onClick={closeExpenseModal}
          aria-label="Close expense modal"
          className="min-h-[38px] min-w-[38px] rounded-lg hover:bg-[var(--workspace-subtle)] flex items-center justify-center"
        >
          <X className="w-5 h-5" />
        </button>
      </div>

      {expenseError && (
        <div
          role="alert"
          className="p-3 rounded-xl bg-[var(--workspace-terracotta-tint)] border border-[var(--workspace-terracotta)] text-xs font-medium"
        >
          {expenseError}
        </div>
      )}

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
        <div className="sm:col-span-2">
          <label htmlFor={`${baseId}-eShow`} className="block font-semibold mb-1">
            Linked Show Assignment
          </label>
          <select
            id={`${baseId}-eShow`}
            value={expenseForm.assignmentId}
            onChange={(e) =>
              setExpenseForm((p) => ({ ...p, assignmentId: e.target.value }))
            }
            className="w-full min-h-[40px] px-3 py-2 rounded-xl bg-[var(--workspace-canvas)] border border-[var(--workspace-border)]"
          >
            <option value="">— General Judging Overhead (Unlinked) —</option>
            {judgeAssignments.map((a) => (
              <option key={a.id} value={a.id}>
                {a.showDateIso} · {a.showName}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label htmlFor={`${baseId}-eDate`} className="block font-semibold mb-1">
            Date
          </label>
          <input
            id={`${baseId}-eDate`}
            type="date"
            required
            value={expenseForm.dateIso}
            onChange={(e) => setExpenseForm((p) => ({ ...p, dateIso: e.target.value }))}
            className="w-full min-h-[40px] px-3 py-2 rounded-xl bg-[var(--workspace-canvas)] border border-[var(--workspace-border)] font-mono"
          />
        </div>

        <div>
          <label htmlFor={`${baseId}-eCat`} className="block font-semibold mb-1">
            Category
          </label>
          <select
            id={`${baseId}-eCat`}
            value={expenseForm.category}
            onChange={(e) =>
              setExpenseForm((p) => ({
                ...p,
                category: e.target.value as JudgeExpenseCategory,
              }))
            }
            className="w-full min-h-[40px] px-3 py-2 rounded-xl bg-[var(--workspace-canvas)] border border-[var(--workspace-border)]"
          >
            {JUDGE_EXPENSE_CATEGORIES.map((cat) => (
              <option key={cat} value={cat}>
                {cat}
              </option>
            ))}
          </select>
        </div>

        <div className="sm:col-span-2">
          <label htmlFor={`${baseId}-eDesc`} className="block font-semibold mb-1">
            Description *
          </label>
          <input
            id={`${baseId}-eDesc`}
            type="text"
            required
            value={expenseForm.description}
            onChange={(e) =>
              setExpenseForm((p) => ({ ...p, description: e.target.value }))
            }
            placeholder="2-night hotel near fairgrounds"
            className="w-full min-h-[40px] px-3 py-2 rounded-xl bg-[var(--workspace-canvas)] border border-[var(--workspace-border)]"
          />
        </div>

        <div>
          <label htmlFor={`${baseId}-eVendor`} className="block font-semibold mb-1">
            Vendor / Carrier
          </label>
          <input
            id={`${baseId}-eVendor`}
            type="text"
            value={expenseForm.vendor}
            onChange={(e) => setExpenseForm((p) => ({ ...p, vendor: e.target.value }))}
            className="w-full min-h-[40px] px-3 py-2 rounded-xl bg-[var(--workspace-canvas)] border border-[var(--workspace-border)]"
          />
        </div>

        <div>
          <label htmlFor={`${baseId}-eAmt`} className="block font-semibold mb-1">
            Amount ({currencyCode}) *
          </label>
          <input
            id={`${baseId}-eAmt`}
            type="number"
            required
            min="0.01"
            step="0.01"
            value={expenseForm.amountDollars}
            onChange={(e) =>
              setExpenseForm((p) => ({ ...p, amountDollars: e.target.value }))
            }
            placeholder="0.00"
            className="w-full min-h-[40px] px-3 py-2 rounded-xl bg-[var(--workspace-canvas)] border border-[var(--workspace-border)] font-mono"
          />
        </div>

        <div className="sm:col-span-2 flex flex-wrap items-center gap-4 pt-1">
          <label className="inline-flex items-center gap-2 cursor-pointer">
            <input
              type="checkbox"
              checked={expenseForm.reimbursable}
              onChange={(e) =>
                setExpenseForm((p) => ({
                  ...p,
                  reimbursable: e.target.checked,
                  reimbursed: e.target.checked ? p.reimbursed : false,
                }))
              }
              className="w-4 h-4 accent-[var(--workspace-sage)]"
            />
            <span>Club Reimbursable</span>
          </label>

          {expenseForm.reimbursable && (
            <label className="inline-flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={expenseForm.reimbursed}
                onChange={(e) =>
                  setExpenseForm((p) => ({ ...p, reimbursed: e.target.checked }))
                }
                className="w-4 h-4 accent-[var(--workspace-sage)]"
              />
              <span>Reimbursed</span>
            </label>
          )}

          {expenseForm.reimbursable && expenseForm.reimbursed && (
            <input
              type="date"
              aria-label="Reimbursed date"
              value={expenseForm.reimbursedDateIso}
              onChange={(e) =>
                setExpenseForm((p) => ({ ...p, reimbursedDateIso: e.target.value }))
              }
              className="min-h-[34px] px-2.5 py-1 rounded-lg bg-[var(--workspace-canvas)] border border-[var(--workspace-border)] font-mono"
            />
          )}

          <label className="inline-flex items-center gap-2 cursor-pointer">
            <input
              type="checkbox"
              checked={expenseForm.taxDeductible}
              onChange={(e) =>
                setExpenseForm((p) => ({ ...p, taxDeductible: e.target.checked }))
              }
              className="w-4 h-4 accent-[var(--workspace-sage)]"
            />
            <span>Tax-Deductible</span>
          </label>
        </div>

        <div className="sm:col-span-2">
          <label htmlFor={`${baseId}-eNotes`} className="block font-semibold mb-1">
            Notes
          </label>
          <textarea
            id={`${baseId}-eNotes`}
            rows={2}
            value={expenseForm.notes}
            onChange={(e) => setExpenseForm((p) => ({ ...p, notes: e.target.value }))}
            className="w-full px-3 py-2 rounded-xl bg-[var(--workspace-canvas)] border border-[var(--workspace-border)]"
          />
        </div>
      </div>

      <div className="flex items-center justify-end gap-2 pt-2 border-t border-[var(--workspace-border)]">
        <button
          type="button"
          onClick={closeExpenseModal}
          className="min-h-[42px] px-4 py-2 rounded-xl border border-[var(--workspace-border)] text-xs font-medium"
        >
          Cancel
        </button>
        <button
          type="submit"
          disabled={submitLock.isSubmitting}
          className="min-h-[42px] px-5 py-2 rounded-xl bg-[var(--workspace-sage)] text-[var(--workspace-on-sage)] text-xs font-semibold disabled:opacity-60"
        >
          {submitLock.isSubmitting ? 'Saving...' : 'Save Expense'}
        </button>
      </div>
    </form>
  </DialogShell>
)}
    </>
  );
}
