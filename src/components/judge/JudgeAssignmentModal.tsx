/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The assignment editor dialog: show details, dates, entry and premium fees, placements and the save/cancel row.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Region extracted verbatim from `JudgeNotebookScreen.tsx` on 2026-12-02 (IMP-574). The screen owns
 * every handler, submit lock and piece of state; this module renders the same element tree in the
 * same order and keeps the same guards, formatting and copy.
 */
import { X } from 'lucide-react';
import { FormEvent } from 'react';
import { JUDGE_BID_STATUSES, JUDGE_CONTRACT_STATUSES, JudgeBidStatus, JudgeClubContact, JudgeContractStatus } from '../../domain/models';
import { DialogShell } from '../DialogShell';
import { DialogFooter } from '../DialogFooter';
import type { AssignmentFormState } from './judgeNotebookTypes';
import type { Dispatch, RefObject, SetStateAction } from 'react';
import type { useAsyncSubmitLock } from '@utils/useAsyncSubmitLock';
import type { MileageLog } from '../../domain/models';

interface JudgeAssignmentModalProps {
  assignmentDialogRef: RefObject<HTMLDivElement | null>;
  assignmentError: string | null;
  assignmentForm: AssignmentFormState;
  assignmentModalOpen: boolean;
  baseId: string;
  closeAssignmentModal: () => void;
  clubById: Map<string, JudgeClubContact>;
  currencyCode: string;
  handleSubmitAssignment: (e: FormEvent<Element>) => Promise<void>;
  setAssignmentForm: Dispatch<SetStateAction<AssignmentFormState>>;
  submitLock: ReturnType<typeof useAsyncSubmitLock>;
  judgeClubs: JudgeClubContact[];
  mileageLogs: MileageLog[];
}

export function JudgeAssignmentModal({
  assignmentDialogRef,
  assignmentError,
  assignmentForm,
  assignmentModalOpen,
  baseId,
  closeAssignmentModal,
  clubById,
  currencyCode,
  handleSubmitAssignment,
  setAssignmentForm,
  submitLock,
  judgeClubs,
  mileageLogs,
}: JudgeAssignmentModalProps) {
  return (
    <>
{/* ASSIGNMENT EDITOR MODAL */}
{assignmentModalOpen && (
  <DialogShell
    dialogRef={assignmentDialogRef}
    ariaLabelledBy={`${baseId}-assign-title`}
    onBackdropDismiss={closeAssignmentModal}
    className="fixed inset-0 kb-overlay z-(--z-modal) bg-black/60 backdrop-blur-xs flex items-center justify-center"
  >
    <form
      onSubmit={(e) => void handleSubmitAssignment(e)}
      className="bg-[var(--workspace-surface)] border border-[var(--workspace-border)] rounded-2xl w-full max-w-2xl kb-sheet-90vh overflow-y-auto p-6 space-y-4 focus:outline-none scrollbar-themed"
    >
      <div className="flex items-start justify-between gap-3">
        <div>
          <h2 id={`${baseId}-assign-title`} className="font-display text-xl font-semibold">
            {assignmentForm.id ? 'Edit Show Assignment' : 'New Show Assignment / Bid'}
          </h2>
          <p className="text-xs text-[var(--workspace-muted)]">
            Manage show dates, bid progress, contract terms, fee payments, and mileage.
          </p>
        </div>
        <button
          type="button"
          onClick={closeAssignmentModal}
          aria-label="Close show assignment modal"
          className="min-h-[38px] min-w-[38px] rounded-lg hover:bg-[var(--workspace-subtle)] flex items-center justify-center"
        >
          <X className="w-5 h-5" />
        </button>
      </div>

      {assignmentError && (
        <div
          id={`${baseId}-assign-error`}
          role="alert"
          className="p-3 rounded-xl bg-[var(--workspace-terracotta-tint)] border border-[var(--workspace-terracotta)] text-xs font-medium"
        >
          {assignmentError}
        </div>
      )}

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
        <div className="sm:col-span-2">
          <label htmlFor={`${baseId}-showName`} className="block font-semibold mb-1">
            Show / Convention Name *
          </label>
          <input
            id={`${baseId}-showName`}
            type="text"
            required
            value={assignmentForm.showName}
            onChange={(e) =>
              setAssignmentForm((prev) => ({ ...prev, showName: e.target.value }))
            }
            placeholder="e.g., Tri-County Spring Double Open"
            aria-invalid={Boolean(assignmentError)}
            aria-describedby={assignmentError ? `${baseId}-assign-error` : undefined}
            className="w-full min-h-[40px] px-3 py-2 rounded-xl bg-[var(--workspace-canvas)] border border-[var(--workspace-border)]"
          />
        </div>

        <div>
          <label htmlFor={`${baseId}-clubPick`} className="block font-semibold mb-1">
            Club Contact Directory
          </label>
          <select
            id={`${baseId}-clubPick`}
            value={assignmentForm.clubId}
            onChange={(e) => {
              const nextId = e.target.value;
              const club = clubById.get(nextId);
              setAssignmentForm((prev) => ({
                ...prev,
                clubId: nextId,
                clubName: club ? club.clubName : prev.clubName,
                sanctioningBody: club ? club.sanctioningBody : prev.sanctioningBody,
                location: club && !prev.location ? club.cityState : prev.location,
                venueAddress: club && !prev.venueAddress ? club.venueName : prev.venueAddress,
              }));
            }}
            className="w-full min-h-[40px] px-3 py-2 rounded-xl bg-[var(--workspace-canvas)] border border-[var(--workspace-border)]"
          >
            <option value="">— Custom / Unlinked Club —</option>
            {judgeClubs.map((c) => (
              <option key={c.id} value={c.id}>
                {c.clubName}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label htmlFor={`${baseId}-clubName`} className="block font-semibold mb-1">
            Host Club Name
          </label>
          <input
            id={`${baseId}-clubName`}
            type="text"
            value={assignmentForm.clubName}
            onChange={(e) =>
              setAssignmentForm((prev) => ({ ...prev, clubName: e.target.value }))
            }
            placeholder="Host club or fairgrounds"
            className="w-full min-h-[40px] px-3 py-2 rounded-xl bg-[var(--workspace-canvas)] border border-[var(--workspace-border)]"
          />
        </div>

        <div>
          <label htmlFor={`${baseId}-sanction`} className="block font-semibold mb-1">
            Sanctioning Body
          </label>
          <input
            id={`${baseId}-sanction`}
            type="text"
            value={assignmentForm.sanctioningBody}
            onChange={(e) =>
              setAssignmentForm((prev) => ({ ...prev, sanctioningBody: e.target.value }))
            }
            placeholder="ARBA, ADGA, 4-H..."
            className="w-full min-h-[40px] px-3 py-2 rounded-xl bg-[var(--workspace-canvas)] border border-[var(--workspace-border)]"
          />
        </div>

        <div>
          <label htmlFor={`${baseId}-role`} className="block font-semibold mb-1">
            Assignment Role
          </label>
          <input
            id={`${baseId}-role`}
            type="text"
            value={assignmentForm.assignmentRole}
            onChange={(e) =>
              setAssignmentForm((prev) => ({ ...prev, assignmentRole: e.target.value }))
            }
            placeholder="All-Breed Open & Youth"
            className="w-full min-h-[40px] px-3 py-2 rounded-xl bg-[var(--workspace-canvas)] border border-[var(--workspace-border)]"
          />
        </div>

        <div>
          <label htmlFor={`${baseId}-showDate`} className="block font-semibold mb-1">
            Show Start Date
          </label>
          <input
            id={`${baseId}-showDate`}
            type="date"
            required
            value={assignmentForm.showDateIso}
            onChange={(e) =>
              setAssignmentForm((prev) => ({ ...prev, showDateIso: e.target.value }))
            }
            aria-invalid={Boolean(assignmentError)}
            aria-describedby={assignmentError ? `${baseId}-assign-error` : undefined}
            className="w-full min-h-[40px] px-3 py-2 rounded-xl bg-[var(--workspace-canvas)] border border-[var(--workspace-border)] font-mono"
          />
        </div>

        <div>
          <label htmlFor={`${baseId}-endDate`} className="block font-semibold mb-1">
            Show End Date (if multi-day)
          </label>
          <input
            id={`${baseId}-endDate`}
            type="date"
            value={assignmentForm.endDateIso}
            onChange={(e) =>
              setAssignmentForm((prev) => ({ ...prev, endDateIso: e.target.value }))
            }
            aria-invalid={Boolean(assignmentError)}
            aria-describedby={assignmentError ? `${baseId}-assign-error` : undefined}
            className="w-full min-h-[40px] px-3 py-2 rounded-xl bg-[var(--workspace-canvas)] border border-[var(--workspace-border)] font-mono"
          />
        </div>

        <div>
          <label htmlFor={`${baseId}-location`} className="block font-semibold mb-1">
            City / State
          </label>
          <input
            id={`${baseId}-location`}
            type="text"
            value={assignmentForm.location}
            onChange={(e) =>
              setAssignmentForm((prev) => ({ ...prev, location: e.target.value }))
            }
            className="w-full min-h-[40px] px-3 py-2 rounded-xl bg-[var(--workspace-canvas)] border border-[var(--workspace-border)]"
          />
        </div>

        <div>
          <label htmlFor={`${baseId}-venue`} className="block font-semibold mb-1">
            Venue / Fairgrounds Address
          </label>
          <input
            id={`${baseId}-venue`}
            type="text"
            value={assignmentForm.venueAddress}
            onChange={(e) =>
              setAssignmentForm((prev) => ({ ...prev, venueAddress: e.target.value }))
            }
            className="w-full min-h-[40px] px-3 py-2 rounded-xl bg-[var(--workspace-canvas)] border border-[var(--workspace-border)]"
          />
        </div>

        <div className="sm:col-span-2">
          <label htmlFor={`${baseId}-breeds`} className="block font-semibold mb-1">
            Breeds / Specialties Assigned
          </label>
          <input
            id={`${baseId}-breeds`}
            type="text"
            value={assignmentForm.breedsAssigned}
            onChange={(e) =>
              setAssignmentForm((prev) => ({ ...prev, breedsAssigned: e.target.value }))
            }
            placeholder="Holland Lop, Mini Rex, Netherland Dwarf, BIS"
            className="w-full min-h-[40px] px-3 py-2 rounded-xl bg-[var(--workspace-canvas)] border border-[var(--workspace-border)]"
          />
        </div>

        <div>
          <label htmlFor={`${baseId}-bidStatus`} className="block font-semibold mb-1">
            Bid Status
          </label>
          <select
            id={`${baseId}-bidStatus`}
            value={assignmentForm.bidStatus}
            onChange={(e) =>
              setAssignmentForm((prev) => ({
                ...prev,
                bidStatus: e.target.value as JudgeBidStatus,
              }))
            }
            className="w-full min-h-[40px] px-3 py-2 rounded-xl bg-[var(--workspace-canvas)] border border-[var(--workspace-border)]"
          >
            {JUDGE_BID_STATUSES.map((st) => (
              <option key={st} value={st}>
                {st}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label htmlFor={`${baseId}-contractStatus`} className="block font-semibold mb-1">
            Contract Status
          </label>
          <select
            id={`${baseId}-contractStatus`}
            value={assignmentForm.contractStatus}
            onChange={(e) =>
              setAssignmentForm((prev) => ({
                ...prev,
                contractStatus: e.target.value as JudgeContractStatus,
              }))
            }
            className="w-full min-h-[40px] px-3 py-2 rounded-xl bg-[var(--workspace-canvas)] border border-[var(--workspace-border)]"
          >
            {JUDGE_CONTRACT_STATUSES.map((st) => (
              <option key={st} value={st}>
                {st}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label htmlFor={`${baseId}-bidSubmitted`} className="block font-semibold mb-1">
            Bid Submitted Date
          </label>
          <input
            id={`${baseId}-bidSubmitted`}
            type="date"
            value={assignmentForm.bidSubmittedDateIso}
            onChange={(e) =>
              setAssignmentForm((prev) => ({ ...prev, bidSubmittedDateIso: e.target.value }))
            }
            className="w-full min-h-[40px] px-3 py-2 rounded-xl bg-[var(--workspace-canvas)] border border-[var(--workspace-border)] font-mono"
          />
        </div>

        <div>
          <label htmlFor={`${baseId}-bidDue`} className="block font-semibold mb-1">
            Bid Response Due
          </label>
          <input
            id={`${baseId}-bidDue`}
            type="date"
            value={assignmentForm.bidResponseDueIso}
            onChange={(e) =>
              setAssignmentForm((prev) => ({ ...prev, bidResponseDueIso: e.target.value }))
            }
            className="w-full min-h-[40px] px-3 py-2 rounded-xl bg-[var(--workspace-canvas)] border border-[var(--workspace-border)] font-mono"
          />
        </div>

        <div>
          <label htmlFor={`${baseId}-contractNum`} className="block font-semibold mb-1">
            Contract / Agreement #
          </label>
          <input
            id={`${baseId}-contractNum`}
            type="text"
            value={assignmentForm.contractNumber}
            onChange={(e) =>
              setAssignmentForm((prev) => ({ ...prev, contractNumber: e.target.value }))
            }
            className="w-full min-h-[40px] px-3 py-2 rounded-xl bg-[var(--workspace-canvas)] border border-[var(--workspace-border)] font-mono"
          />
        </div>

        <div>
          <label htmlFor={`${baseId}-signedDate`} className="block font-semibold mb-1">
            Contract Signed Date
          </label>
          <input
            id={`${baseId}-signedDate`}
            type="date"
            value={assignmentForm.contractSignedDateIso}
            onChange={(e) =>
              setAssignmentForm((prev) => ({
                ...prev,
                contractSignedDateIso: e.target.value,
              }))
            }
            className="w-full min-h-[40px] px-3 py-2 rounded-xl bg-[var(--workspace-canvas)] border border-[var(--workspace-border)] font-mono"
          />
        </div>

        <div>
          <label htmlFor={`${baseId}-fee`} className="block font-semibold mb-1">
            Judging Fee ({currencyCode})
          </label>
          <input
            id={`${baseId}-fee`}
            type="number"
            min="0"
            step="0.01"
            value={assignmentForm.judgingFeeDollars}
            onChange={(e) =>
              setAssignmentForm((prev) => ({ ...prev, judgingFeeDollars: e.target.value }))
            }
            placeholder="0.00"
            className="w-full min-h-[40px] px-3 py-2 rounded-xl bg-[var(--workspace-canvas)] border border-[var(--workspace-border)] font-mono"
          />
        </div>

        <div>
          <label htmlFor={`${baseId}-perDiem`} className="block font-semibold mb-1">
            Per Diem / Meals ({currencyCode})
          </label>
          <input
            id={`${baseId}-perDiem`}
            type="number"
            min="0"
            step="0.01"
            value={assignmentForm.perDiemDollars}
            onChange={(e) =>
              setAssignmentForm((prev) => ({ ...prev, perDiemDollars: e.target.value }))
            }
            placeholder="0.00"
            className="w-full min-h-[40px] px-3 py-2 rounded-xl bg-[var(--workspace-canvas)] border border-[var(--workspace-border)] font-mono"
          />
        </div>

        <div>
          <label htmlFor={`${baseId}-estMiles`} className="block font-semibold mb-1">
            Estimated Round-Trip Miles
          </label>
          <input
            id={`${baseId}-estMiles`}
            type="number"
            min="0"
            step="0.1"
            value={assignmentForm.estimatedMiles}
            onChange={(e) =>
              setAssignmentForm((prev) => ({ ...prev, estimatedMiles: e.target.value }))
            }
            placeholder="0.0"
            className="w-full min-h-[40px] px-3 py-2 rounded-xl bg-[var(--workspace-canvas)] border border-[var(--workspace-border)] font-mono"
          />
        </div>

        <div>
          <label htmlFor={`${baseId}-actMiles`} className="block font-semibold mb-1">
            Actual Miles Driven
          </label>
          <input
            id={`${baseId}-actMiles`}
            type="number"
            min="0"
            step="0.1"
            value={assignmentForm.actualMiles}
            onChange={(e) =>
              setAssignmentForm((prev) => ({ ...prev, actualMiles: e.target.value }))
            }
            placeholder="0.0"
            className="w-full min-h-[40px] px-3 py-2 rounded-xl bg-[var(--workspace-canvas)] border border-[var(--workspace-border)] font-mono"
          />
        </div>

        <div>
          <label htmlFor={`${baseId}-mileRate`} className="block font-semibold mb-1">
            Mileage Rate (cents / mile)
          </label>
          <input
            id={`${baseId}-mileRate`}
            type="number"
            min="0"
            step="1"
            value={assignmentForm.mileageReimbursementRateCents}
            onChange={(e) =>
              setAssignmentForm((prev) => ({
                ...prev,
                mileageReimbursementRateCents: e.target.value,
              }))
            }
            className="w-full min-h-[40px] px-3 py-2 rounded-xl bg-[var(--workspace-canvas)] border border-[var(--workspace-border)] font-mono"
          />
        </div>

        <div>
          <label htmlFor={`${baseId}-mileLog`} className="block font-semibold mb-1">
            Linked Mileage Tax Trip
          </label>
          <select
            id={`${baseId}-mileLog`}
            value={assignmentForm.linkedMileageLogId}
            onChange={(e) =>
              setAssignmentForm((prev) => ({ ...prev, linkedMileageLogId: e.target.value }))
            }
            className="w-full min-h-[40px] px-3 py-2 rounded-xl bg-[var(--workspace-canvas)] border border-[var(--workspace-border)]"
          >
            <option value="">— None Linked —</option>
            {mileageLogs.map((m) => (
              <option key={m.id} value={m.id}>
                {m.dateIso} · {m.destination || m.purpose} ({m.miles.toFixed(1)} mi)
              </option>
            ))}
          </select>
        </div>

        <div className="sm:col-span-2 flex flex-wrap items-center gap-4 pt-1">
          <label className="inline-flex items-center gap-2 cursor-pointer">
            <input
              type="checkbox"
              checked={assignmentForm.hotelProvided}
              onChange={(e) =>
                setAssignmentForm((prev) => ({ ...prev, hotelProvided: e.target.checked }))
              }
              className="w-4 h-4 accent-[var(--workspace-sage)]"
            />
            <span>Hotel / Lodging Provided by Host Club</span>
          </label>

          <label className="inline-flex items-center gap-2 cursor-pointer">
            <input
              type="checkbox"
              checked={assignmentForm.feePaid}
              onChange={(e) =>
                setAssignmentForm((prev) => ({ ...prev, feePaid: e.target.checked }))
              }
              className="w-4 h-4 accent-[var(--workspace-sage)]"
            />
            <span>Judging Fee Paid</span>
          </label>

          {assignmentForm.feePaid && (
            <input
              type="date"
              aria-label="Fee Paid Date"
              value={assignmentForm.feePaidDateIso}
              onChange={(e) =>
                setAssignmentForm((prev) => ({ ...prev, feePaidDateIso: e.target.value }))
              }
              className="min-h-[34px] px-2.5 py-1 rounded-lg bg-[var(--workspace-canvas)] border border-[var(--workspace-border)] font-mono"
            />
          )}
        </div>

        <div className="sm:col-span-2">
          <label htmlFor={`${baseId}-terms`} className="block font-semibold mb-1">
            Contract Terms &amp; Provisions
          </label>
          <textarea
            id={`${baseId}-terms`}
            rows={2}
            value={assignmentForm.contractTermsSummary}
            onChange={(e) =>
              setAssignmentForm((prev) => ({
                ...prev,
                contractTermsSummary: e.target.value,
              }))
            }
            placeholder="Airfare/mileage cap, airport pickup, youth workshop, breed limits..."
            className="w-full px-3 py-2 rounded-xl bg-[var(--workspace-canvas)] border border-[var(--workspace-border)]"
          />
        </div>

        <div className="sm:col-span-2">
          <label htmlFor={`${baseId}-assignNotes`} className="block font-semibold mb-1">
            Private Judge Notes
          </label>
          <textarea
            id={`${baseId}-assignNotes`}
            rows={2}
            value={assignmentForm.notes}
            onChange={(e) =>
              setAssignmentForm((prev) => ({ ...prev, notes: e.target.value }))
            }
            className="w-full px-3 py-2 rounded-xl bg-[var(--workspace-canvas)] border border-[var(--workspace-border)]"
          />
        </div>
      </div>

      <DialogFooter
        className="flex items-center justify-end gap-2 pt-2 border-t border-[var(--workspace-border)]"
        size="md"
        onCancel={closeAssignmentModal}
        isSubmitting={submitLock.isSubmitting}
        busyLabel="Saving..."
        submitLabel="Save Assignment"
      />
    </form>
  </DialogShell>
)}
    </>
  );
}
