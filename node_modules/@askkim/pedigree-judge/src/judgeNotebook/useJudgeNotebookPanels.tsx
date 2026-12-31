/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: State hooks for the Judge Notebook assignment, club and expense panels, including their form drafts and save actions.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Owns the screen state and returns the model object its parts receive.
 */
import { FormEvent, useCallback, useState } from 'react';
import { JudgeAssignment, JudgeClubContact, JudgeExpense, moneyInputError, parseDollarsToCents, todayDateIso } from '@askkim/pedigree-host/domain/models';
import { useAccessibleDialog } from '@askkim/offline-pwa-engine/react/useAccessibleDialog';
import { JudgeAssignmentModal } from '../judge/JudgeAssignmentModal';
import { JudgeClubModal } from '../judge/JudgeClubModal';
import { JudgeExpenseModal } from '../judge/JudgeExpenseModal';
import type { AssignmentFormState, ClubFormState, ExpenseFormState } from '../judge/judgeNotebookTypes';
import { assignmentToForm, clubToForm, expenseToForm, makeEmptyAssignmentForm, makeEmptyClubForm, makeEmptyExpenseForm, parseNonNegNumber } from './judgeNotebookFormAdapters';
import type { JudgeNotebookState } from './useJudgeNotebookState';
type Save<T> = (draft: Omit<T, 'id' | 'createdAt' | 'updatedAt'> & { id?: string }) => Promise<string | null> | Promise<boolean> | void;
export function useJudgeAssignmentPanel(state: JudgeNotebookState, onSaveJudgeAssignment: Save<JudgeAssignment>) {
  const { baseId, currencyCode, speciesProfile, submitLock, actionLock, clubById, judgeClubs, mileageLogs } = state;
  const [assignmentModalOpen, setAssignmentModalOpen] = useState(false);
  const [assignmentForm, setAssignmentForm] = useState<AssignmentFormState>(() => makeEmptyAssignmentForm(speciesProfile.name));
  const [assignmentError, setAssignmentError] = useState<string | null>(null);
  const closeAssignmentModal = useCallback(() => { setAssignmentError(null); setAssignmentModalOpen(false); }, []);
  const assignmentDialogRef = useAccessibleDialog({ isOpen: assignmentModalOpen, onClose: closeAssignmentModal });
  const handleOpenNewAssignment = (club?: JudgeClubContact) => { setAssignmentError(null); setAssignmentForm(makeEmptyAssignmentForm(speciesProfile.name, club)); setAssignmentModalOpen(true); };
  const handleOpenEditAssignment = (assignment: JudgeAssignment) => { setAssignmentError(null); setAssignmentForm(assignmentToForm(assignment)); setAssignmentModalOpen(true); };
  const handleSubmitAssignment = async (e: FormEvent) => {
    e.preventDefault();
    if (!assignmentForm.showName.trim()) {
      setAssignmentError('Show or convention name is required.');
      return;
    }
    if (assignmentForm.endDateIso && assignmentForm.endDateIso < assignmentForm.showDateIso) {
      setAssignmentError('End date cannot be earlier than the show start date.');
      return;
    }
    const feeError = moneyInputError(assignmentForm.judgingFeeDollars) || moneyInputError(assignmentForm.perDiemDollars);
    if (feeError) {
      setAssignmentError(feeError);
      return;
    }
    setAssignmentError(null);
    await submitLock.runLocked(async () => {
      const rateCents = Math.max(0, Math.round(Number.parseFloat(assignmentForm.mileageReimbursementRateCents) || 0));
      await onSaveJudgeAssignment({ ...(assignmentForm.id ? { id: assignmentForm.id } : {}), ...(assignmentForm._rev !== undefined ? { _rev: assignmentForm._rev } : {}), species: speciesProfile.name, showName: assignmentForm.showName.trim(), ...(assignmentForm.clubId ? { clubId: assignmentForm.clubId } : {}), clubName: assignmentForm.clubName.trim(), sanctioningBody: assignmentForm.sanctioningBody.trim() || 'ARBA', showDateIso: assignmentForm.showDateIso || todayDateIso(), endDateIso: assignmentForm.endDateIso, location: assignmentForm.location.trim(), venueAddress: assignmentForm.venueAddress.trim(), assignmentRole: assignmentForm.assignmentRole.trim(), breedsAssigned: assignmentForm.breedsAssigned.trim(), bidStatus: assignmentForm.bidStatus, bidSubmittedDateIso: assignmentForm.bidSubmittedDateIso, bidResponseDueIso: assignmentForm.bidResponseDueIso, contractStatus: assignmentForm.contractStatus, contractNumber: assignmentForm.contractNumber.trim(), contractSignedDateIso: assignmentForm.contractSignedDateIso, judgingFeeCents: parseDollarsToCents(assignmentForm.judgingFeeDollars), perDiemCents: parseDollarsToCents(assignmentForm.perDiemDollars), hotelProvided: assignmentForm.hotelProvided, mileageReimbursementRateCents: rateCents, estimatedMiles: parseNonNegNumber(assignmentForm.estimatedMiles, 1), actualMiles: parseNonNegNumber(assignmentForm.actualMiles, 1), ...(assignmentForm.linkedMileageLogId ? { linkedMileageLogId: assignmentForm.linkedMileageLogId } : {}), feePaid: assignmentForm.feePaid, feePaidDateIso: assignmentForm.feePaid ? assignmentForm.feePaidDateIso || todayDateIso() : '', contractTermsSummary: assignmentForm.contractTermsSummary.trim(), notes: assignmentForm.notes.trim(), });
      closeAssignmentModal();
    });
  };
  const handleQuickAssignmentPatch = (assignment: JudgeAssignment, patch: Partial<JudgeAssignment>, lockKey: string) => {
    void actionLock.runKeyLocked(`${lockKey}:${assignment.id}`, async () => {
      await onSaveJudgeAssignment({ ...assignment, ...patch, });
    });
  };
  const assignmentModal = <JudgeAssignmentModal {...{
              assignmentDialogRef, assignmentError, assignmentForm, assignmentModalOpen, baseId, closeAssignmentModal, clubById, currencyCode, handleSubmitAssignment, setAssignmentForm, submitLock, judgeClubs, mileageLogs,
 }} />;
  return { assignmentModal, handleOpenNewAssignment, handleOpenEditAssignment, handleQuickAssignmentPatch };
}
export function useJudgeClubPanel(state: JudgeNotebookState, onSaveJudgeClub: Save<JudgeClubContact>) {
  const { baseId, speciesProfile, submitLock, actionLock } = state;
  const [clubModalOpen, setClubModalOpen] = useState(false);
  const [clubForm, setClubForm] = useState<ClubFormState>(() => makeEmptyClubForm(speciesProfile.name));
  const [clubError, setClubError] = useState<string | null>(null);
  const closeClubModal = useCallback(() => { setClubError(null); setClubModalOpen(false); }, []);
  const clubDialogRef = useAccessibleDialog({ isOpen: clubModalOpen, onClose: closeClubModal });
  const handleOpenNewClub = () => { setClubError(null); setClubForm(makeEmptyClubForm(speciesProfile.name)); setClubModalOpen(true); };
  const handleOpenEditClub = (club: JudgeClubContact) => { setClubError(null); setClubForm(clubToForm(club)); setClubModalOpen(true); };
  const handleSubmitClub = async (e: FormEvent) => {
    e.preventDefault();
    if (!clubForm.clubName.trim()) {
      setClubError('Club or host organization name is required.');
      return;
    }
    setClubError(null);
    await submitLock.runLocked(async () => {
      await onSaveJudgeClub({ ...(clubForm.id ? { id: clubForm.id } : {}), ...(clubForm._rev !== undefined ? { _rev: clubForm._rev } : {}), species: speciesProfile.name, clubName: clubForm.clubName.trim(), sanctioningBody: clubForm.sanctioningBody.trim() || 'ARBA', contactPerson: clubForm.contactPerson.trim(), roleTitle: clubForm.roleTitle.trim(), email: clubForm.email.trim(), phone: clubForm.phone.trim(), cityState: clubForm.cityState.trim(), venueName: clubForm.venueName.trim(), notes: clubForm.notes.trim(), });
      closeClubModal();
    });
  };
  const clubModal = <JudgeClubModal {...{
              baseId, closeClubModal, clubDialogRef, clubError, clubForm, clubModalOpen, handleSubmitClub, setClubForm, submitLock,
 }} />;
  return { clubModal, handleOpenNewClub, handleOpenEditClub };
}
export function useJudgeExpensePanel(state: JudgeNotebookState, onSaveJudgeExpense: Save<JudgeExpense>) {
  const { baseId, currencyCode, speciesProfile, submitLock, actionLock, judgeAssignments } = state;
  const [expenseModalOpen, setExpenseModalOpen] = useState(false);
  const [expenseForm, setExpenseForm] = useState<ExpenseFormState>(() => makeEmptyExpenseForm(speciesProfile.name));
  const [expenseError, setExpenseError] = useState<string | null>(null);
  const closeExpenseModal = useCallback(() => { setExpenseError(null); setExpenseModalOpen(false); }, []);
  const expenseDialogRef = useAccessibleDialog({ isOpen: expenseModalOpen, onClose: closeExpenseModal });
  const handleOpenNewExpense = (assignmentId = '') => { setExpenseError(null); setExpenseForm(makeEmptyExpenseForm(speciesProfile.name, assignmentId)); setExpenseModalOpen(true); };
  const handleOpenEditExpense = (expense: JudgeExpense) => { setExpenseError(null); setExpenseForm(expenseToForm(expense)); setExpenseModalOpen(true); };
  const handleSubmitExpense = async (e: FormEvent) => {
    e.preventDefault();
    if (!expenseForm.description.trim()) {
      setExpenseError('Expense description is required.');
      return;
    }
    const amountError = moneyInputError(expenseForm.amountDollars);
    if (amountError) {
      setExpenseError(amountError);
      return;
    }
    const amountCents = parseDollarsToCents(expenseForm.amountDollars);
    if (amountCents <= 0) {
      setExpenseError('Enter a valid amount greater than zero.');
      return;
    }
    setExpenseError(null);
    await submitLock.runLocked(async () => {
      await onSaveJudgeExpense({ ...(expenseForm.id ? { id: expenseForm.id } : {}), ...(expenseForm._rev !== undefined ? { _rev: expenseForm._rev } : {}), species: speciesProfile.name, ...(expenseForm.assignmentId ? { assignmentId: expenseForm.assignmentId } : {}), dateIso: expenseForm.dateIso || todayDateIso(), category: expenseForm.category, description: expenseForm.description.trim(), vendor: expenseForm.vendor.trim(), amountCents, reimbursable: expenseForm.reimbursable, reimbursed: expenseForm.reimbursable && expenseForm.reimbursed, reimbursedDateIso: expenseForm.reimbursable && expenseForm.reimbursed ? expenseForm.reimbursedDateIso || todayDateIso() : '', taxDeductible: expenseForm.taxDeductible, notes: expenseForm.notes.trim(), });
      closeExpenseModal();
    });
  };
  const handleQuickMarkExpenseReimbursed = (expense: JudgeExpense) => {
    void actionLock.runKeyLocked(`reimburse:${expense.id}`, async () => {
      await onSaveJudgeExpense({ ...expense, reimbursable: true, reimbursed: !expense.reimbursed, reimbursedDateIso: !expense.reimbursed ? todayDateIso() : '', });
    });
  };
  const expenseModal = <JudgeExpenseModal {...{
              baseId, closeExpenseModal, currencyCode, expenseDialogRef, expenseError, expenseForm, expenseModalOpen, handleSubmitExpense, setExpenseForm, submitLock, judgeAssignments,
 }} />;
  return { expenseModal, handleOpenNewExpense, handleOpenEditExpense, handleQuickMarkExpenseReimbursed };
}