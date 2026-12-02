/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The shows and bids tab: the show cards with their entry fees, premium tracking, placements and the financial footer.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Region extracted verbatim from `JudgeNotebookScreen.tsx` on 2026-12-02 (IMP-574). The screen owns
 * every handler, submit lock and piece of state; this module renders the same element tree in the
 * same order and keeps the same guards, formatting and copy.
 */
import { Building2, Calendar, Check, Edit3, MapPin, Plus, Printer, Receipt, Search, Trash2 } from 'lucide-react';
import { evaluateJudgeAssignmentFinancials } from '../../domain/judgeNotebook';
import { formatCurrencyCents, formatReadableDate, JUDGE_BID_STATUSES, JUDGE_CONTRACT_STATUSES, JudgeAssignment, JudgeBidStatus, JudgeClubContact, JudgeContractStatus, JudgeExpense, todayDateIso } from '../../domain/models';
import type { JudgeTabId } from './judgeNotebookTypes';
import type { MileageLog } from '../../domain/models';
import type { Dispatch, SetStateAction } from 'react';

export interface JudgeShowsTabProps {
  actionLock: { lockedKeys: string[]; hasAnyLocked: boolean; isKeyLocked: (key: string) => boolean; runKeyLocked: <T>(key: string, fn: () => T | Promise<T>) => Promise<{ skipped: boolean; value?: T | undefined; }>; };
  activeTab: JudgeTabId;
  bidStatusFilter: "all" | JudgeBidStatus;
  confirmDeleteAssignmentId: string | null;
  contractStatusFilter: "all" | JudgeContractStatus;
  currencyCode: string;
  filteredAssignments: JudgeAssignment[];
  handleOpenEditAssignment: (assignment: JudgeAssignment) => void;
  handleOpenNewAssignment: (club?: JudgeClubContact | undefined) => void;
  handleOpenNewExpense: (assignmentId?: string) => void;
  handleQuickAssignmentPatch: (assignment: JudgeAssignment, patch: Partial<JudgeAssignment>, lockKey: string) => void;
  mileageLogById: Map<string, MileageLog>;
  searchQuery: string;
  setActiveTab: Dispatch<SetStateAction<JudgeTabId>>;
  setBidStatusFilter: Dispatch<SetStateAction<"all" | JudgeBidStatus>>;
  setConfirmDeleteAssignmentId: Dispatch<SetStateAction<string | null>>;
  setContractStatusFilter: Dispatch<SetStateAction<"all" | JudgeContractStatus>>;
  setPreviewContractAssignmentId: Dispatch<SetStateAction<string | null>>;
  setSearchQuery: Dispatch<SetStateAction<string>>;
  setTimeframeFilter: Dispatch<SetStateAction<"all" | "past" | "unpaid" | "upcoming">>;
  timeframeFilter: "all" | "past" | "unpaid" | "upcoming";
  getBidStatusToneClass: (status: JudgeBidStatus) => string;
  judgeExpenses: JudgeExpense[];
  mileageLogs: MileageLog[];
  onDeleteJudgeAssignment: (id: string) => void | Promise<void>;
}

export function JudgeShowsTab({
  actionLock,
  activeTab,
  bidStatusFilter,
  confirmDeleteAssignmentId,
  contractStatusFilter,
  currencyCode,
  filteredAssignments,
  handleOpenEditAssignment,
  handleOpenNewAssignment,
  handleOpenNewExpense,
  handleQuickAssignmentPatch,
  mileageLogById,
  searchQuery,
  setActiveTab,
  setBidStatusFilter,
  setConfirmDeleteAssignmentId,
  setContractStatusFilter,
  setPreviewContractAssignmentId,
  setSearchQuery,
  setTimeframeFilter,
  timeframeFilter,
  getBidStatusToneClass,
  judgeExpenses,
  mileageLogs,
  onDeleteJudgeAssignment,
}: JudgeShowsTabProps) {
  return (
    <>
{/* TAB 1: SHOWS & BIDS */}
{activeTab === 'assignments' && (
  <section className="space-y-4">
    <div className="bg-[var(--workspace-surface)] border border-[var(--workspace-border)] rounded-2xl p-4 flex flex-col lg:flex-row lg:items-center justify-between gap-3">
      <div className="flex flex-wrap items-center gap-2 flex-1">
        <div className="relative flex-1 min-w-[200px]">
          <Search
            className="w-4 h-4 text-[var(--workspace-muted)] absolute left-3 top-1/2 -translate-y-1/2"
            aria-hidden="true"
          />
          <input
            type="search"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search show name, club, breeds, location..."
            aria-label="Search shows and bids"
            className="w-full min-h-[40px] pl-9 pr-3 py-1.5 rounded-xl bg-[var(--workspace-canvas)] border border-[var(--workspace-border)] text-xs"
          />
        </div>

        <select
          aria-label="Filter by bid status"
          value={bidStatusFilter}
          onChange={(e) =>
            setBidStatusFilter(e.target.value as 'all' | JudgeBidStatus)
          }
          className="min-h-[40px] px-3 py-1.5 rounded-xl bg-[var(--workspace-canvas)] border border-[var(--workspace-border)] text-xs"
        >
          <option value="all">All Bid Statuses</option>
          {JUDGE_BID_STATUSES.map((st) => (
            <option key={st} value={st}>
              {st}
            </option>
          ))}
        </select>

        <select
          aria-label="Filter by contract status"
          value={contractStatusFilter}
          onChange={(e) =>
            setContractStatusFilter(e.target.value as 'all' | JudgeContractStatus)
          }
          className="min-h-[40px] px-3 py-1.5 rounded-xl bg-[var(--workspace-canvas)] border border-[var(--workspace-border)] text-xs"
        >
          <option value="all">All Contracts</option>
          {JUDGE_CONTRACT_STATUSES.map((st) => (
            <option key={st} value={st}>
              {st}
            </option>
          ))}
        </select>

        <select
          aria-label="Filter by timeframe"
          value={timeframeFilter}
          onChange={(e) =>
            setTimeframeFilter(
              e.target.value as 'all' | 'upcoming' | 'past' | 'unpaid'
            )
          }
          className="min-h-[40px] px-3 py-1.5 rounded-xl bg-[var(--workspace-canvas)] border border-[var(--workspace-border)] text-xs"
        >
          <option value="all">All Dates</option>
          <option value="upcoming">Upcoming</option>
          <option value="past">Past / Completed</option>
          <option value="unpaid">Unpaid Fees</option>
        </select>
      </div>

      <button
        type="button"
        onClick={() => handleOpenNewAssignment()}
        className="min-h-[42px] px-4 py-2 rounded-xl bg-[var(--workspace-sage)] text-[var(--workspace-on-sage)] text-xs font-semibold inline-flex items-center justify-center gap-2 shrink-0"
      >
        <Plus className="w-4 h-4" aria-hidden="true" />
        <span>Add Show / Bid</span>
      </button>
    </div>

    {filteredAssignments.length === 0 ? (
      <div className="bg-[var(--workspace-surface)] border border-[var(--workspace-border)] rounded-2xl p-8 text-center space-y-3">
        <p className="text-sm font-semibold">No matching judging shows or bids yet</p>
        <p className="text-xs text-[var(--workspace-muted)] max-w-md mx-auto">
          Log your first judging inquiry, submitted bid, or confirmed show weekend to track
          conflicts, contracts, fees, and mileage.
        </p>
        <button
          type="button"
          onClick={() => handleOpenNewAssignment()}
          className="min-h-[40px] px-4 py-2 rounded-xl bg-[var(--workspace-sage)] text-[var(--workspace-on-sage)] text-xs font-semibold inline-flex items-center gap-1.5"
        >
          <Plus className="w-4 h-4" aria-hidden="true" />
          <span>Log Show Assignment</span>
        </button>
      </div>
    ) : (
      <div className="space-y-3">
        {filteredAssignments.map((a) => {
          const fin = evaluateJudgeAssignmentFinancials(a, judgeExpenses, mileageLogs);
          const dateDisplay =
            a.endDateIso && a.endDateIso !== a.showDateIso
              ? `${formatReadableDate(a.showDateIso)} – ${formatReadableDate(a.endDateIso)}`
              : formatReadableDate(a.showDateIso);
          const linkedTrip = a.linkedMileageLogId
            ? mileageLogById.get(a.linkedMileageLogId)
            : undefined;

          return (
            <article
              key={a.id}
              className="bg-[var(--workspace-surface)] border border-[var(--workspace-border)] rounded-2xl p-4 sm:p-5 space-y-3"
            >
              <div className="flex flex-col md:flex-row md:items-start justify-between gap-3">
                <div className="space-y-1 min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <h2 className="font-display text-lg font-semibold text-[var(--workspace-ink)]">
                      {a.showName}
                    </h2>
                    <span
                      className={`px-2 py-0.5 rounded-md border text-[11px] font-semibold ${getBidStatusToneClass(a.bidStatus)}`}
                    >
                      {a.bidStatus}
                    </span>
                    <span className="px-2 py-0.5 rounded-md border border-[var(--workspace-border)] bg-[var(--workspace-canvas)] text-[11px] font-medium text-[var(--workspace-muted)]">
                      Contract: {a.contractStatus}
                    </span>
                  </div>
                  <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-[var(--workspace-muted)]">
                    <span className="inline-flex items-center gap-1 font-medium text-[var(--workspace-ink)]">
                      <Calendar className="w-3.5 h-3.5 text-[var(--workspace-sage)]" aria-hidden="true" />
                      {dateDisplay}
                    </span>
                    {a.clubName && (
                      <span className="inline-flex items-center gap-1">
                        <Building2 className="w-3.5 h-3.5" aria-hidden="true" />
                        {a.clubName} ({a.sanctioningBody})
                      </span>
                    )}
                    {a.location && (
                      <span className="inline-flex items-center gap-1">
                        <MapPin className="w-3.5 h-3.5" aria-hidden="true" />
                        {a.location}
                      </span>
                    )}
                  </div>
                  {(a.assignmentRole || a.breedsAssigned) && (
                    <p className="text-xs text-[var(--workspace-muted)]">
                      {a.assignmentRole}
                      {a.assignmentRole && a.breedsAssigned ? ' · ' : ''}
                      {a.breedsAssigned}
                    </p>
                  )}
                </div>

                <div className="flex flex-wrap items-center gap-1.5 shrink-0">
                  <button
                    type="button"
                    onClick={() => setPreviewContractAssignmentId(a.id)}
                    className="min-h-[36px] px-3 py-1.5 rounded-xl border border-[var(--workspace-border)] hover:bg-[var(--workspace-subtle)] text-xs font-medium inline-flex items-center gap-1.5"
                  >
                    <Printer className="w-3.5 h-3.5 text-[var(--workspace-sage)]" aria-hidden="true" />
                    <span>Contract</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setActiveTab('expenses');
                      handleOpenNewExpense(a.id);
                    }}
                    className="min-h-[36px] px-3 py-1.5 rounded-xl border border-[var(--workspace-border)] hover:bg-[var(--workspace-subtle)] text-xs font-medium inline-flex items-center gap-1.5"
                  >
                    <Receipt className="w-3.5 h-3.5 text-[var(--workspace-sage)]" aria-hidden="true" />
                    <span>+ Expense</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => handleOpenEditAssignment(a)}
                    aria-label={`Edit ${a.showName}`}
                    className="min-h-[36px] px-3 py-1.5 rounded-xl border border-[var(--workspace-border)] hover:bg-[var(--workspace-subtle)] text-xs font-medium inline-flex items-center gap-1.5"
                  >
                    <Edit3 className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>Edit</span>
                  </button>
                  {confirmDeleteAssignmentId === a.id ? (
                    <div className="inline-flex items-center gap-1">
                      <button
                        type="button"
                        disabled={actionLock.isKeyLocked(`del-assign:${a.id}`)}
                        onClick={() =>
                          void actionLock.runKeyLocked(`del-assign:${a.id}`, async () => {
                            await onDeleteJudgeAssignment(a.id);
                            setConfirmDeleteAssignmentId(null);
                          })
                        }
                        className="min-h-[36px] px-2.5 py-1 rounded-xl bg-[var(--workspace-terracotta)] text-white text-xs font-semibold"
                      >
                        Confirm Delete
                      </button>
                      <button
                        type="button"
                        onClick={() => setConfirmDeleteAssignmentId(null)}
                        className="min-h-[36px] px-2 py-1 rounded-xl border border-[var(--workspace-border)] text-xs"
                      >
                        Cancel
                      </button>
                    </div>
                  ) : (
                    <button
                      type="button"
                      onClick={() => setConfirmDeleteAssignmentId(a.id)}
                      aria-label={`Delete ${a.showName}`}
                      className="min-h-[36px] min-w-[36px] rounded-xl border border-[var(--workspace-border)] hover:bg-[var(--workspace-terracotta-tint)] text-[var(--workspace-muted)] hover:text-[var(--workspace-terracotta)] inline-flex items-center justify-center"
                    >
                      <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                    </button>
                  )}
                </div>
              </div>

              {/* Financials & Quick Status Footer */}
              <div className="pt-2.5 border-t border-[var(--workspace-border)]/70 flex flex-col lg:flex-row lg:items-center justify-between gap-2.5 text-xs">
                <div className="flex flex-wrap items-center gap-x-4 gap-y-1 font-mono tabular-nums">
                  <span>
                    Fee+PerDiem:{' '}
                    <strong>
                      {formatCurrencyCents(fin.grossFeeAndPerDiemCents, currencyCode)}
                    </strong>
                  </span>
                  <span>
                    Miles: <strong>{fin.effectiveMiles.toFixed(1)} mi</strong> (
                    {formatCurrencyCents(fin.mileageAllowanceCents, currencyCode)})
                    {linkedTrip ? ` · Trip: ${linkedTrip.destination || linkedTrip.dateIso}` : ''}
                  </span>
                  <span>
                    Expenses:{' '}
                    <strong>{formatCurrencyCents(fin.totalExpensesCents, currencyCode)}</strong>
                    {fin.pendingReimbursementCents > 0
                      ? ` (${formatCurrencyCents(fin.pendingReimbursementCents, currencyCode)} reimb. due)`
                      : ''}
                  </span>
                  <span>
                    Hotel: <strong>{a.hotelProvided ? 'Provided' : 'Self'}</strong>
                  </span>
                </div>

                <div className="flex flex-wrap items-center gap-1.5">
                  {a.bidStatus === 'Bid Submitted' && (
                    <button
                      type="button"
                      onClick={() =>
                        handleQuickAssignmentPatch(
                          a,
                          { bidStatus: 'Bid Accepted' },
                          'accept-bid'
                        )
                      }
                      className="min-h-[30px] px-2.5 py-1 rounded-lg border border-[var(--workspace-sage)] text-[11px] font-semibold hover:bg-[var(--workspace-sage-tint)]"
                    >
                      Mark Bid Accepted
                    </button>
                  )}
                  {a.contractStatus !== 'Signed by Both' &&
                    a.contractStatus !== 'Completed' &&
                    a.bidStatus !== 'Declined' &&
                    a.bidStatus !== 'Cancelled' && (
                      <button
                        type="button"
                        onClick={() =>
                          handleQuickAssignmentPatch(
                            a,
                            {
                              bidStatus: 'Contracted',
                              contractStatus: 'Signed by Both',
                              contractSignedDateIso:
                                a.contractSignedDateIso || todayDateIso(),
                            },
                            'sign-contract'
                          )
                        }
                        className="min-h-[30px] px-2.5 py-1 rounded-lg border border-[var(--workspace-sage)] text-[11px] font-semibold hover:bg-[var(--workspace-sage-tint)]"
                      >
                        Mark Contract Signed
                      </button>
                    )}
                  {a.judgingFeeCents + a.perDiemCents > 0 && (
                    <button
                      type="button"
                      onClick={() =>
                        handleQuickAssignmentPatch(
                          a,
                          {
                            feePaid: !a.feePaid,
                            feePaidDateIso: !a.feePaid ? todayDateIso() : '',
                          },
                          'toggle-fee-paid'
                        )
                      }
                      className={`min-h-[30px] px-2.5 py-1 rounded-lg border text-[11px] font-semibold inline-flex items-center gap-1 ${
                        a.feePaid
                          ? 'border-[var(--workspace-sage)] bg-[var(--workspace-sage-tint)]'
                          : 'border-[var(--workspace-border)] hover:bg-[var(--workspace-subtle)]'
                      }`}
                    >
                      <Check className="w-3 h-3" aria-hidden="true" />
                      <span>{a.feePaid ? 'Fee Paid' : 'Mark Fee Paid'}</span>
                    </button>
                  )}
                </div>
              </div>
            </article>
          );
        })}
      </div>
    )}
  </section>
)}
    </>
  );
}
