/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Form adapters for Judge Notebook assignments, clubs and expenses: defaults, cents and number parsing, and form to record conversions.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Helper module; see the exported functions and types for exact contracts.
 */
import { createJudgeAssignmentDraft, createJudgeClubDraft, createJudgeExpenseDraft } from '@askkim/pedigree-judge/judgeNotebook';
import { DEFAULT_IRS_MILEAGE_RATE_CENTS, JudgeAssignment, JudgeClubContact, JudgeExpense } from '../../domain/models';
import type { AssignmentFormState, ClubFormState, ExpenseFormState } from '../judge/judgeNotebookTypes';
export function formatCentsInput(cents: number): string {
  return cents > 0 ? (cents / 100).toFixed(2) : '';
}
export function parseNonNegNumber(raw: string, decimals = 1): number {
const num = Number.parseFloat(raw.trim());
  if (!Number.isFinite(num) || num < 0) return 0;
  return Number(num.toFixed(decimals));
}
export function makeEmptyAssignmentForm(species: string, club?: JudgeClubContact): AssignmentFormState {
const draft = createJudgeAssignmentDraft(species);
return { showName: '', clubId: club?.id || '', clubName: club?.clubName || '', sanctioningBody: club?.sanctioningBody || draft.sanctioningBody, showDateIso: draft.showDateIso, endDateIso: '', location: club?.cityState || '', venueAddress: club?.venueName || '', assignmentRole: draft.assignmentRole, breedsAssigned: '', bidStatus: draft.bidStatus, bidSubmittedDateIso: draft.bidSubmittedDateIso, bidResponseDueIso: '', contractStatus: draft.contractStatus, contractNumber: '', contractSignedDateIso: '', judgingFeeDollars: '', perDiemDollars: '', hotelProvided: false, mileageReimbursementRateCents: String(DEFAULT_IRS_MILEAGE_RATE_CENTS), estimatedMiles: '', actualMiles: '', linkedMileageLogId: '', feePaid: false, feePaidDateIso: '', contractTermsSummary: '', notes: '', };
}
export function assignmentToForm(a: JudgeAssignment): AssignmentFormState {
return { id: a.id, ...(a._rev !== undefined ? { _rev: a._rev } : {}), showName: a.showName, clubId: a.clubId || '', clubName: a.clubName, sanctioningBody: a.sanctioningBody, showDateIso: a.showDateIso, endDateIso: a.endDateIso, location: a.location, venueAddress: a.venueAddress, assignmentRole: a.assignmentRole, breedsAssigned: a.breedsAssigned, bidStatus: a.bidStatus, bidSubmittedDateIso: a.bidSubmittedDateIso, bidResponseDueIso: a.bidResponseDueIso, contractStatus: a.contractStatus, contractNumber: a.contractNumber, contractSignedDateIso: a.contractSignedDateIso, judgingFeeDollars: formatCentsInput(a.judgingFeeCents), perDiemDollars: formatCentsInput(a.perDiemCents), hotelProvided: a.hotelProvided, mileageReimbursementRateCents: String(a.mileageReimbursementRateCents), estimatedMiles: a.estimatedMiles > 0 ? String(a.estimatedMiles) : '', actualMiles: a.actualMiles > 0 ? String(a.actualMiles) : '', linkedMileageLogId: a.linkedMileageLogId || '', feePaid: a.feePaid, feePaidDateIso: a.feePaidDateIso, contractTermsSummary: a.contractTermsSummary, notes: a.notes, };
}
export function makeEmptyClubForm(species: string): ClubFormState {
const draft = createJudgeClubDraft(species);
return { clubName: '', sanctioningBody: draft.sanctioningBody, contactPerson: '', roleTitle: draft.roleTitle, email: '', phone: '', cityState: '', venueName: '', notes: '', };
}
export function clubToForm(c: JudgeClubContact): ClubFormState {
return { id: c.id, ...(c._rev !== undefined ? { _rev: c._rev } : {}), clubName: c.clubName, sanctioningBody: c.sanctioningBody, contactPerson: c.contactPerson, roleTitle: c.roleTitle, email: c.email, phone: c.phone, cityState: c.cityState, venueName: c.venueName, notes: c.notes, };
}
export function makeEmptyExpenseForm(species: string, assignmentId = ''): ExpenseFormState {
const draft = createJudgeExpenseDraft(species);
return { assignmentId, dateIso: draft.dateIso, category: draft.category, description: '', vendor: '', amountDollars: '', reimbursable: true, reimbursed: false, reimbursedDateIso: '', taxDeductible: true, notes: '', };
}
export function expenseToForm(e: JudgeExpense): ExpenseFormState {
return { id: e.id, ...(e._rev !== undefined ? { _rev: e._rev } : {}), assignmentId: e.assignmentId || '', dateIso: e.dateIso, category: e.category, description: e.description, vendor: e.vendor, amountDollars: formatCentsInput(e.amountCents), reimbursable: e.reimbursable, reimbursed: e.reimbursed, reimbursedDateIso: e.reimbursedDateIso, taxDeductible: e.taxDeductible, notes: e.notes, };
}