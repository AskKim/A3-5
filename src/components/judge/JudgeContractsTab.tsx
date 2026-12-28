/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The contracts and bid-pipeline tab: its filter bar and the contract table.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Region extracted verbatim from `JudgeNotebookScreen.tsx` on 2026-12-02 (IMP-574). The screen owns
 * every handler, submit lock and piece of state; this module renders the same element tree in the
 * same order and keeps the same guards, formatting and copy.
 */
import { Plus, Printer } from 'lucide-react';
import { formatCurrencyCents, JudgeAssignment, JudgeClubContact } from '../../domain/models';
import type { JudgeTabId } from './judgeNotebookTypes';
import type { Dispatch, SetStateAction } from 'react';

interface JudgeContractsTabProps {
  activeTab: JudgeTabId;
  currencyCode: string;
  handleOpenEditAssignment: (assignment: JudgeAssignment) => void;
  handleOpenNewAssignment: (club?: JudgeClubContact | undefined) => void;
  scopedAssignmentsForReport: JudgeAssignment[];
  setPreviewContractAssignmentId: Dispatch<SetStateAction<string | null>>;
}

export function JudgeContractsTab({
  activeTab,
  currencyCode,
  handleOpenEditAssignment,
  handleOpenNewAssignment,
  scopedAssignmentsForReport,
  setPreviewContractAssignmentId,
}: JudgeContractsTabProps) {
  return (
    <>
{/* TAB 2: CONTRACTS & BID PIPELINE */}
{activeTab === 'contracts' && (
  <section className="space-y-4">
    <div className="bg-[var(--workspace-surface)] border border-[var(--workspace-border)] rounded-2xl p-4 flex flex-wrap items-center justify-between gap-3">
      <div>
        <h2 className="font-display text-lg font-semibold">
          Contracts &amp; Bid Response Pipeline
        </h2>
        <p className="text-xs text-[var(--workspace-muted)]">
          Track submitted bids, response deadlines, signed contracts, and generate printable
          Judging Agreements for clubs.
        </p>
      </div>
      <button
        type="button"
        onClick={() => handleOpenNewAssignment()}
        className="min-h-[40px] px-3.5 py-2 rounded-xl bg-[var(--workspace-sage)] text-[var(--workspace-on-sage)] text-xs font-semibold inline-flex items-center gap-1.5"
      >
        <Plus className="w-4 h-4" aria-hidden="true" />
        <span>New Show Contract</span>
      </button>
    </div>

    <div className="bg-[var(--workspace-surface)] border border-[var(--workspace-border)] rounded-2xl overflow-x-auto">
      <table aria-label="Show contracts" className="w-full text-left text-xs">
        <thead>
          <tr className="border-b border-[var(--workspace-border)] bg-[var(--workspace-canvas)] text-[11px] uppercase tracking-wider text-[var(--workspace-muted)]">
            <th scope="col" className="py-3 px-4">Show Date</th>
            <th scope="col" className="py-3 px-4">Show &amp; Club</th>
            <th scope="col" className="py-3 px-4">Bid Status / Due</th>
            <th scope="col" className="py-3 px-4">Contract # / Status</th>
            <th scope="col" className="py-3 px-4">Fee &amp; Payment</th>
            <th scope="col" className="py-3 px-4 text-right">Actions</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-[var(--workspace-border)]">
          {scopedAssignmentsForReport.length === 0 ? (
            <tr>
              <td colSpan={6} className="py-8 px-4 text-center text-[var(--workspace-muted)]">
                No contracts or bids recorded for this scope yet.
              </td>
            </tr>
          ) : (
            scopedAssignmentsForReport.map((a) => (
              <tr key={a.id} className="hover:bg-[var(--workspace-canvas)]/60">
                <td className="py-3 px-4 font-mono tabular-nums whitespace-nowrap">
                  {a.showDateIso}
                </td>
                <td className="py-3 px-4">
                  <div className="font-semibold text-[var(--workspace-ink)]">{a.showName}</div>
                  <div className="text-[11px] text-[var(--workspace-muted)]">
                    {a.clubName || 'No club assigned'} · {a.sanctioningBody}
                  </div>
                </td>
                <td className="py-3 px-4">
                  <div className="font-medium">{a.bidStatus}</div>
                  {a.bidResponseDueIso && (
                    <div className="text-[11px] text-[var(--workspace-muted)] font-mono">
                      Due {a.bidResponseDueIso}
                    </div>
                  )}
                </td>
                <td className="py-3 px-4">
                  <div className="font-medium">{a.contractStatus}</div>
                  <div className="text-[11px] text-[var(--workspace-muted)] font-mono">
                    {a.contractNumber ? `#${a.contractNumber}` : 'No #'}
                    {a.contractSignedDateIso ? ` · Signed ${a.contractSignedDateIso}` : ''}
                  </div>
                </td>
                <td className="py-3 px-4 font-mono tabular-nums">
                  <div>
                    <span className="privacy-sensitive">{formatCurrencyCents(a.judgingFeeCents + a.perDiemCents, currencyCode)}</span>
                  </div>
                  <div className="text-[11px] text-[var(--workspace-muted)]">
                    {a.feePaid
                      ? `Paid ${a.feePaidDateIso || ''}`
                      : 'Unpaid'}
                  </div>
                </td>
                <td className="py-3 px-4 text-right whitespace-nowrap">
                  <div className="inline-flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => setPreviewContractAssignmentId(a.id)}
                      className="min-h-[34px] px-2.5 py-1 rounded-lg border border-[var(--workspace-sage)] bg-[var(--workspace-sage-tint)] text-xs font-semibold inline-flex items-center gap-1"
                    >
                      <Printer className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>View Agreement</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => handleOpenEditAssignment(a)}
                      className="min-h-[34px] px-2.5 py-1 rounded-lg border border-[var(--workspace-border)] hover:bg-[var(--workspace-subtle)] text-xs"
                    >
                      Terms
                    </button>
                  </div>
                </td>
              </tr>
            ))
          )}
        </tbody>
      </table>
    </div>
  </section>
)}
    </>
  );
}
