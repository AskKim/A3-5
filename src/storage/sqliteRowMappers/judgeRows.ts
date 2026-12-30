/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Maps judge club, judge assignment and judge expense rows back into app records.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Judge notebook mappers moved verbatim out of `src/storage/sqliteRowMappers.ts` (R10(a)); the barrel re-exports them.
 */
import {
  normalizeJudgeAssignment,
  normalizeJudgeClubContact,
  normalizeJudgeExpense,
} from '@askkim/pedigree-judge/judgeNotebook';
import {
  DEFAULT_IRS_MILEAGE_RATE_CENTS,
  JudgeAssignment,
  JudgeClubContact,
  JudgeExpense,
} from '../../domain/models';
import type { SqliteRowMapperContext } from './context';

export function mapJudgeClubRow(r: Record<string, unknown>): JudgeClubContact | null {
  return normalizeJudgeClubContact({
    id: String(r.id),
    species: String(r.species || 'Rabbit'),
    clubName: String(r.club_name || ''),
    sanctioningBody: String(r.sanctioning_body || 'ARBA'),
    contactPerson: String(r.contact_person || ''),
    roleTitle: String(r.role_title || ''),
    email: String(r.email || ''),
    phone: String(r.phone || ''),
    cityState: String(r.city_state || ''),
    venueName: String(r.venue_name || ''),
    notes: String(r.notes || ''),
    createdAt: String(r.created_at),
    updatedAt: String(r.updated_at),
  });
}

export function mapJudgeAssignmentRow(
  r: Record<string, unknown>,
  ctx: SqliteRowMapperContext
): JudgeAssignment | null {
  return normalizeJudgeAssignment({
    id: String(r.id),
    species: String(r.species || 'Rabbit'),
    showName: String(r.show_name || ''),
    clubId: r.club_id ? String(r.club_id) : undefined,
    clubName: String(r.club_name || ''),
    sanctioningBody: String(r.sanctioning_body || 'ARBA'),
    showDateIso: String(r.show_date_iso || ''),
    endDateIso: String(r.end_date_iso || ''),
    location: String(r.location || ''),
    venueAddress: String(r.venue_address || ''),
    assignmentRole: String(r.assignment_role || ''),
    breedsAssigned: String(r.breeds_assigned || ''),
    bidStatus: r.bid_status,
    bidSubmittedDateIso: String(r.bid_submitted_date_iso || ''),
    bidResponseDueIso: String(r.bid_response_due_iso || ''),
    contractStatus: r.contract_status,
    contractNumber: String(r.contract_number || ''),
    contractSignedDateIso: String(r.contract_signed_date_iso || ''),
    judgingFeeCents: Math.round(ctx.finiteNonNeg(r.judging_fee_cents, 0)),
    perDiemCents: Math.round(ctx.finiteNonNeg(r.per_diem_cents, 0)),
    hotelProvided: Number(r.hotel_provided) !== 0,
    mileageReimbursementRateCents: Math.round(
      ctx.finiteNonNeg(r.mileage_reimbursement_rate_cents, DEFAULT_IRS_MILEAGE_RATE_CENTS)
    ),
    estimatedMiles: Number(ctx.finiteNonNeg(r.estimated_miles, 0).toFixed(1)),
    actualMiles: Number(ctx.finiteNonNeg(r.actual_miles, 0).toFixed(1)),
    linkedMileageLogId: r.linked_mileage_log_id ? String(r.linked_mileage_log_id) : undefined,
    feePaid: Number(r.fee_paid) !== 0,
    feePaidDateIso: String(r.fee_paid_date_iso || ''),
    contractTermsSummary: String(r.contract_terms_summary || ''),
    notes: String(r.notes || ''),
    createdAt: String(r.created_at),
    updatedAt: String(r.updated_at),
  });
}

export function mapJudgeExpenseRow(
  r: Record<string, unknown>,
  ctx: SqliteRowMapperContext
): JudgeExpense | null {
  return normalizeJudgeExpense({
    id: String(r.id),
    species: String(r.species || 'Rabbit'),
    assignmentId: r.assignment_id ? String(r.assignment_id) : undefined,
    dateIso: String(r.date_iso || ''),
    category: r.category,
    description: String(r.description || ''),
    vendor: String(r.vendor || ''),
    amountCents: Math.round(ctx.finiteNonNeg(r.amount_cents, 0)),
    reimbursable: Number(r.reimbursable) !== 0,
    reimbursed: Number(r.reimbursed) !== 0,
    reimbursedDateIso: String(r.reimbursed_date_iso || ''),
    taxDeductible: Number(r.tax_deductible) !== 0,
    notes: String(r.notes || ''),
    createdAt: String(r.created_at),
    updatedAt: String(r.updated_at),
  });
}
