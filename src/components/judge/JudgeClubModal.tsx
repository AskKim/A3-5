/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The club contact editor dialog: club details, contact fields and the save/cancel row.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Region extracted verbatim from `JudgeNotebookScreen.tsx` on 2026-12-02 (IMP-574). The screen owns
 * every handler, submit lock and piece of state; this module renders the same element tree in the
 * same order and keeps the same guards, formatting and copy.
 */
import { Phone, X } from 'lucide-react';
import { FormEvent } from 'react';
import { DialogShell } from '../DialogShell';
import type { ClubFormState } from './judgeNotebookTypes';
import type { Dispatch, RefObject, SetStateAction } from 'react';

export interface JudgeClubModalProps {
  baseId: string;
  closeClubModal: () => void;
  clubDialogRef: RefObject<HTMLDivElement | null>;
  clubError: string | null;
  clubForm: ClubFormState;
  clubModalOpen: boolean;
  handleSubmitClub: (e: FormEvent<Element>) => Promise<void>;
  setClubForm: Dispatch<SetStateAction<ClubFormState>>;
  submitLock: { isSubmitting: boolean; isLockedNow: () => boolean; runLocked: <T>(fn: () => T | Promise<T>) => Promise<{ skipped: boolean; value?: T | undefined; }>; };
}

export function JudgeClubModal({
  baseId,
  closeClubModal,
  clubDialogRef,
  clubError,
  clubForm,
  clubModalOpen,
  handleSubmitClub,
  setClubForm,
  submitLock,
}: JudgeClubModalProps) {
  return (
    <>
{/* CLUB CONTACT EDITOR MODAL */}
{clubModalOpen && (
  <DialogShell
    dialogRef={clubDialogRef}
    ariaLabelledBy={`${baseId}-club-title`}
    onBackdropDismiss={closeClubModal}
    className="fixed inset-0 kb-overlay z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center"
  >
    <form
      onSubmit={(e) => void handleSubmitClub(e)}
      className="bg-[var(--workspace-surface)] border border-[var(--workspace-border)] rounded-2xl w-full max-w-lg kb-sheet-90vh overflow-y-auto p-6 space-y-4 focus:outline-none scrollbar-themed"
    >
      <div className="flex items-start justify-between gap-3">
        <div>
          <h2 id={`${baseId}-club-title`} className="font-display text-xl font-semibold">
            {clubForm.id ? 'Edit Club Contact' : 'New Show Club Contact'}
          </h2>
          <p className="text-xs text-[var(--workspace-muted)]">
            Keep show secretaries, superintendents, and venue details handy.
          </p>
        </div>
        <button
          type="button"
          onClick={closeClubModal}
          aria-label="Close club contact modal"
          className="min-h-[38px] min-w-[38px] rounded-lg hover:bg-[var(--workspace-subtle)] flex items-center justify-center"
        >
          <X className="w-5 h-5" />
        </button>
      </div>

      {clubError && (
        <div
          role="alert"
          className="p-3 rounded-xl bg-[var(--workspace-terracotta-tint)] border border-[var(--workspace-terracotta)] text-xs font-medium"
        >
          {clubError}
        </div>
      )}

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
        <div className="sm:col-span-2">
          <label htmlFor={`${baseId}-cName`} className="block font-semibold mb-1">
            Club / Organization Name *
          </label>
          <input
            id={`${baseId}-cName`}
            type="text"
            required
            value={clubForm.clubName}
            onChange={(e) => setClubForm((p) => ({ ...p, clubName: e.target.value }))}
            className="w-full min-h-[40px] px-3 py-2 rounded-xl bg-[var(--workspace-canvas)] border border-[var(--workspace-border)]"
          />
        </div>
        <div>
          <label htmlFor={`${baseId}-cSanction`} className="block font-semibold mb-1">
            Sanctioning Body
          </label>
          <input
            id={`${baseId}-cSanction`}
            type="text"
            value={clubForm.sanctioningBody}
            onChange={(e) => setClubForm((p) => ({ ...p, sanctioningBody: e.target.value }))}
            className="w-full min-h-[40px] px-3 py-2 rounded-xl bg-[var(--workspace-canvas)] border border-[var(--workspace-border)]"
          />
        </div>
        <div>
          <label htmlFor={`${baseId}-cPerson`} className="block font-semibold mb-1">
            Contact Person
          </label>
          <input
            id={`${baseId}-cPerson`}
            type="text"
            value={clubForm.contactPerson}
            onChange={(e) => setClubForm((p) => ({ ...p, contactPerson: e.target.value }))}
            className="w-full min-h-[40px] px-3 py-2 rounded-xl bg-[var(--workspace-canvas)] border border-[var(--workspace-border)]"
          />
        </div>
        <div>
          <label htmlFor={`${baseId}-cRole`} className="block font-semibold mb-1">
            Role Title
          </label>
          <input
            id={`${baseId}-cRole`}
            type="text"
            value={clubForm.roleTitle}
            onChange={(e) => setClubForm((p) => ({ ...p, roleTitle: e.target.value }))}
            placeholder="Show Secretary / Judge Chair"
            className="w-full min-h-[40px] px-3 py-2 rounded-xl bg-[var(--workspace-canvas)] border border-[var(--workspace-border)]"
          />
        </div>
        <div>
          <label htmlFor={`${baseId}-cEmail`} className="block font-semibold mb-1">
            Email
          </label>
          <input
            id={`${baseId}-cEmail`}
            type="email"
            value={clubForm.email}
            onChange={(e) => setClubForm((p) => ({ ...p, email: e.target.value }))}
            className="w-full min-h-[40px] px-3 py-2 rounded-xl bg-[var(--workspace-canvas)] border border-[var(--workspace-border)]"
          />
        </div>
        <div>
          <label htmlFor={`${baseId}-cPhone`} className="block font-semibold mb-1">
            Phone
          </label>
          <input
            id={`${baseId}-cPhone`}
            type="tel"
            value={clubForm.phone}
            onChange={(e) => setClubForm((p) => ({ ...p, phone: e.target.value }))}
            className="w-full min-h-[40px] px-3 py-2 rounded-xl bg-[var(--workspace-canvas)] border border-[var(--workspace-border)]"
          />
        </div>
        <div>
          <label htmlFor={`${baseId}-cCity`} className="block font-semibold mb-1">
            City / State
          </label>
          <input
            id={`${baseId}-cCity`}
            type="text"
            value={clubForm.cityState}
            onChange={(e) => setClubForm((p) => ({ ...p, cityState: e.target.value }))}
            className="w-full min-h-[40px] px-3 py-2 rounded-xl bg-[var(--workspace-canvas)] border border-[var(--workspace-border)]"
          />
        </div>
        <div className="sm:col-span-2">
          <label htmlFor={`${baseId}-cVenue`} className="block font-semibold mb-1">
            Usual Venue / Fairgrounds
          </label>
          <input
            id={`${baseId}-cVenue`}
            type="text"
            value={clubForm.venueName}
            onChange={(e) => setClubForm((p) => ({ ...p, venueName: e.target.value }))}
            className="w-full min-h-[40px] px-3 py-2 rounded-xl bg-[var(--workspace-canvas)] border border-[var(--workspace-border)]"
          />
        </div>
        <div className="sm:col-span-2">
          <label htmlFor={`${baseId}-cNotes`} className="block font-semibold mb-1">
            Notes
          </label>
          <textarea
            id={`${baseId}-cNotes`}
            rows={2}
            value={clubForm.notes}
            onChange={(e) => setClubForm((p) => ({ ...p, notes: e.target.value }))}
            className="w-full px-3 py-2 rounded-xl bg-[var(--workspace-canvas)] border border-[var(--workspace-border)]"
          />
        </div>
      </div>

      <div className="flex items-center justify-end gap-2 pt-2 border-t border-[var(--workspace-border)]">
        <button
          type="button"
          onClick={closeClubModal}
          className="min-h-[42px] px-4 py-2 rounded-xl border border-[var(--workspace-border)] text-xs font-medium"
        >
          Cancel
        </button>
        <button
          type="submit"
          disabled={submitLock.isSubmitting}
          className="min-h-[42px] px-5 py-2 rounded-xl bg-[var(--workspace-sage)] text-[var(--workspace-on-sage)] text-xs font-semibold disabled:opacity-60"
        >
          {submitLock.isSubmitting ? 'Saving...' : 'Save Club Contact'}
        </button>
      </div>
    </form>
  </DialogShell>
)}
    </>
  );
}
