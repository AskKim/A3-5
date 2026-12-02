/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The expenses and mileage tab: the linked mileage strip, the expense toolbar and the expense table.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Region extracted verbatim from `JudgeNotebookScreen.tsx` on 2026-12-02 (IMP-574). The screen owns
 * every handler, submit lock and piece of state; this module renders the same element tree in the
 * same order and keeps the same guards, formatting and copy.
 */
import { Car, Plus, Search, Trash2 } from 'lucide-react';
import { formatCurrencyCents, JUDGE_EXPENSE_CATEGORIES, JudgeAssignment, JudgeExpense, JudgeExpenseCategory } from '../../domain/models';
import type { JudgeTabId } from './judgeNotebookTypes';
import type { JudgeNotebookSummary } from '../../domain/judgeNotebook';
import type { Dispatch, SetStateAction } from 'react';
import type { MileageLog } from '../../domain/models';

export interface JudgeExpensesTabProps {
  actionLock: { lockedKeys: string[]; hasAnyLocked: boolean; isKeyLocked: (key: string) => boolean; runKeyLocked: <T>(key: string, fn: () => T | Promise<T>) => Promise<{ skipped: boolean; value?: T | undefined; }>; };
  activeTab: JudgeTabId;
  assignmentById: Map<string, JudgeAssignment>;
  confirmDeleteExpenseId: string | null;
  currencyCode: string;
  expenseCategoryFilter: "all" | JudgeExpenseCategory;
  expenseSearch: string;
  filteredExpenses: JudgeExpense[];
  handleOpenEditExpense: (expense: JudgeExpense) => void;
  handleOpenNewExpense: (assignmentId?: string) => void;
  handleQuickMarkExpenseReimbursed: (expense: JudgeExpense) => void;
  setConfirmDeleteExpenseId: Dispatch<SetStateAction<string | null>>;
  setExpenseCategoryFilter: Dispatch<SetStateAction<"all" | JudgeExpenseCategory>>;
  setExpenseSearch: Dispatch<SetStateAction<string>>;
  summary: JudgeNotebookSummary;
  mileageLogs: MileageLog[];
  onDeleteJudgeExpense: (id: string) => void | Promise<void>;
  onOpenEconomics: (() => void) | undefined;
}

export function JudgeExpensesTab({
  actionLock,
  activeTab,
  assignmentById,
  confirmDeleteExpenseId,
  currencyCode,
  expenseCategoryFilter,
  expenseSearch,
  filteredExpenses,
  handleOpenEditExpense,
  handleOpenNewExpense,
  handleQuickMarkExpenseReimbursed,
  setConfirmDeleteExpenseId,
  setExpenseCategoryFilter,
  setExpenseSearch,
  summary,
  mileageLogs,
  onDeleteJudgeExpense,
  onOpenEconomics,
}: JudgeExpensesTabProps) {
  return (
    <>
{/* TAB 3: EXPENSES & MILEAGE */}
{activeTab === 'expenses' && (
  <section className="space-y-4">
    <div className="grid grid-cols-1 md:grid-cols-3 gap-3 text-xs">
      <div className="bg-[var(--workspace-surface)] border border-[var(--workspace-border)] rounded-2xl p-4 space-y-1">
        <div className="text-[11px] text-[var(--workspace-muted)] uppercase">Total Expenses</div>
        <div className="font-mono text-lg font-bold tabular-nums">
          {formatCurrencyCents(summary.totalExpensesCents, currencyCode)}
        </div>
      </div>
      <div className="bg-[var(--workspace-surface)] border border-[var(--workspace-border)] rounded-2xl p-4 space-y-1">
        <div className="text-[11px] text-[var(--workspace-muted)] uppercase">
          Pending Club Reimbursement
        </div>
        <div className="font-mono text-lg font-bold tabular-nums">
          {formatCurrencyCents(summary.pendingReimbursementCents, currencyCode)}
        </div>
      </div>
      <div className="bg-[var(--workspace-surface)] border border-[var(--workspace-border)] rounded-2xl p-4 space-y-1">
        <div className="text-[11px] text-[var(--workspace-muted)] uppercase">
          Unreimbursed Tax-Deductible
        </div>
        <div className="font-mono text-lg font-bold tabular-nums">
          {formatCurrencyCents(summary.taxDeductibleExpensesCents, currencyCode)}
        </div>
      </div>
    </div>

    {/* Linked Mileage Log Integration Strip */}
    <div className="bg-[var(--workspace-surface)] border border-[var(--workspace-border)] rounded-2xl p-4 space-y-2.5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <Car className="w-4 h-4 text-[var(--workspace-sage)]" aria-hidden="true" />
          <h2 className="font-display text-base font-semibold">
            Show Travel Mileage Integration ({summary.totalMiles.toFixed(1)} mi total)
          </h2>
        </div>
        {onOpenEconomics && (
          <button
            type="button"
            onClick={onOpenEconomics}
            className="min-h-[34px] px-3 py-1 rounded-xl border border-[var(--workspace-border)] hover:bg-[var(--workspace-subtle)] text-xs font-medium"
          >
            Open Mileage Tax Log ({mileageLogs.length} trips)
          </button>
        )}
      </div>
      <p className="text-xs text-[var(--workspace-muted)]">
        Each show assignment uses Actual Miles first, then any linked Mileage Tax Log trip,
        then Estimated Miles. Edit any assignment to link a recorded Mileage Log trip.
      </p>
    </div>

    {/* Expense Toolbar */}
    <div className="bg-[var(--workspace-surface)] border border-[var(--workspace-border)] rounded-2xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
      <div className="flex flex-wrap items-center gap-2 flex-1">
        <div className="relative flex-1 min-w-[200px]">
          <Search
            className="w-4 h-4 text-[var(--workspace-muted)] absolute left-3 top-1/2 -translate-y-1/2"
            aria-hidden="true"
          />
          <input
            type="search"
            value={expenseSearch}
            onChange={(e) => setExpenseSearch(e.target.value)}
            placeholder="Search expense, vendor, linked show..."
            aria-label="Search judging expenses"
            className="w-full min-h-[40px] pl-9 pr-3 py-1.5 rounded-xl bg-[var(--workspace-canvas)] border border-[var(--workspace-border)] text-xs"
          />
        </div>
        <select
          aria-label="Filter expense category"
          value={expenseCategoryFilter}
          onChange={(e) =>
            setExpenseCategoryFilter(e.target.value as 'all' | JudgeExpenseCategory)
          }
          className="min-h-[40px] px-3 py-1.5 rounded-xl bg-[var(--workspace-canvas)] border border-[var(--workspace-border)] text-xs"
        >
          <option value="all">All Categories</option>
          {JUDGE_EXPENSE_CATEGORIES.map((cat) => (
            <option key={cat} value={cat}>
              {cat}
            </option>
          ))}
        </select>
      </div>
      <button
        type="button"
        onClick={() => handleOpenNewExpense()}
        className="min-h-[42px] px-4 py-2 rounded-xl bg-[var(--workspace-sage)] text-[var(--workspace-on-sage)] text-xs font-semibold inline-flex items-center gap-2 shrink-0"
      >
        <Plus className="w-4 h-4" aria-hidden="true" />
        <span>Log Judging Expense</span>
      </button>
    </div>

    {filteredExpenses.length === 0 ? (
      <div className="bg-[var(--workspace-surface)] border border-[var(--workspace-border)] rounded-2xl p-8 text-center space-y-2">
        <p className="text-sm font-semibold">No judging expenses logged in this filter</p>
        <p className="text-xs text-[var(--workspace-muted)]">
          Record airfare, hotel, meals, judging coats, or license renewals and track club
          reimbursements.
        </p>
      </div>
    ) : (
      <div className="space-y-2.5">
        {filteredExpenses.map((exp) => {
          const linkedShow = exp.assignmentId
            ? assignmentById.get(exp.assignmentId)
            : undefined;
          return (
            <div
              key={exp.id}
              className="bg-[var(--workspace-surface)] border border-[var(--workspace-border)] rounded-2xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs"
            >
              <div className="space-y-1 min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-mono text-[11px] text-[var(--workspace-muted)]">
                    {exp.dateIso}
                  </span>
                  <span className="font-semibold text-sm text-[var(--workspace-ink)]">
                    {exp.description}
                  </span>
                  <span className="px-2 py-0.5 rounded-md border border-[var(--workspace-border)] bg-[var(--workspace-canvas)] text-[11px]">
                    {exp.category}
                  </span>
                </div>
                <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[var(--workspace-muted)]">
                  {exp.vendor && <span>Vendor: {exp.vendor}</span>}
                  {linkedShow && <span>Show: {linkedShow.showName}</span>}
                  <span>
                    {exp.reimbursable
                      ? exp.reimbursed
                        ? `Reimbursed ${exp.reimbursedDateIso || ''}`
                        : 'Reimbursable (Pending)'
                      : 'Not Reimbursable'}
                  </span>
                  <span>{exp.taxDeductible ? 'Tax-Deductible' : 'Non-Deductible'}</span>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2 shrink-0">
                <span className="font-mono text-sm font-bold tabular-nums mr-1">
                  {formatCurrencyCents(exp.amountCents, currencyCode)}
                </span>
                {exp.reimbursable && (
                  <button
                    type="button"
                    onClick={() => handleQuickMarkExpenseReimbursed(exp)}
                    className={`min-h-[34px] px-2.5 py-1 rounded-lg border text-[11px] font-semibold ${
                      exp.reimbursed
                        ? 'border-[var(--workspace-sage)] bg-[var(--workspace-sage-tint)]'
                        : 'border-[var(--workspace-border)] hover:bg-[var(--workspace-subtle)]'
                    }`}
                  >
                    {exp.reimbursed ? 'Reimbursed' : 'Mark Reimbursed'}
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => handleOpenEditExpense(exp)}
                  aria-label={`Edit ${exp.description}`}
                  className="min-h-[34px] px-2.5 py-1 rounded-lg border border-[var(--workspace-border)] hover:bg-[var(--workspace-subtle)]"
                >
                  Edit
                </button>
                {confirmDeleteExpenseId === exp.id ? (
                  <div className="inline-flex items-center gap-1">
                    <button
                      type="button"
                      disabled={actionLock.isKeyLocked(`del-exp:${exp.id}`)}
                      onClick={() =>
                        void actionLock.runKeyLocked(`del-exp:${exp.id}`, async () => {
                          await onDeleteJudgeExpense(exp.id);
                          setConfirmDeleteExpenseId(null);
                        })
                      }
                      className="min-h-[34px] px-2.5 py-1 rounded-lg bg-[var(--workspace-terracotta)] text-white font-semibold"
                    >
                      Confirm
                    </button>
                    <button
                      type="button"
                      onClick={() => setConfirmDeleteExpenseId(null)}
                      className="min-h-[34px] px-2 py-1 rounded-lg border border-[var(--workspace-border)]"
                    >
                      Cancel
                    </button>
                  </div>
                ) : (
                  <button
                    type="button"
                    onClick={() => setConfirmDeleteExpenseId(exp.id)}
                    aria-label={`Delete ${exp.description}`}
                    className="min-h-[34px] min-w-[34px] rounded-lg border border-[var(--workspace-border)] hover:bg-[var(--workspace-terracotta-tint)] text-[var(--workspace-muted)] hover:text-[var(--workspace-terracotta)] inline-flex items-center justify-center"
                  >
                    <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                  </button>
                )}
              </div>
            </div>
          );
        })}
      </div>
    )}
  </section>
)}
    </>
  );
}
