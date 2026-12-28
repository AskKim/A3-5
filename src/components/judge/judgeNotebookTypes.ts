/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The judge notebook's shared type surface, so the tab panels and dialogs can name the forms they edit.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Declarations moved verbatim out of `JudgeNotebookScreen.tsx` on 2026-12-02 (IMP-574): the section
 * union and the three editor form states. Types only — the screen still owns every instance.
 */
import type { JudgeBidStatus, JudgeContractStatus, JudgeExpenseCategory } from '../../domain/models';

export type JudgeTabId = 'assignments' | 'contracts' | 'expenses' | 'clubs';
export interface AssignmentFormState {
  id?: string;
  _rev?: number;
  showName: string;
  clubId: string;
  clubName: string;
  sanctioningBody: string;
  showDateIso: string;
  endDateIso: string;
  location: string;
  venueAddress: string;
  assignmentRole: string;
  breedsAssigned: string;
  bidStatus: JudgeBidStatus;
  bidSubmittedDateIso: string;
  bidResponseDueIso: string;
  contractStatus: JudgeContractStatus;
  contractNumber: string;
  contractSignedDateIso: string;
  judgingFeeDollars: string;
  perDiemDollars: string;
  hotelProvided: boolean;
  mileageReimbursementRateCents: string;
  estimatedMiles: string;
  actualMiles: string;
  linkedMileageLogId: string;
  feePaid: boolean;
  feePaidDateIso: string;
  contractTermsSummary: string;
  notes: string;
}
export interface ClubFormState {
  id?: string;
  _rev?: number;
  clubName: string;
  sanctioningBody: string;
  contactPerson: string;
  roleTitle: string;
  email: string;
  phone: string;
  cityState: string;
  venueName: string;
  notes: string;
}
export interface ExpenseFormState {
  id?: string;
  _rev?: number;
  assignmentId: string;
  dateIso: string;
  category: JudgeExpenseCategory;
  description: string;
  vendor: string;
  amountDollars: string;
  reimbursable: boolean;
  reimbursed: boolean;
  reimbursedDateIso: string;
  taxDeductible: boolean;
  notes: string;
}
