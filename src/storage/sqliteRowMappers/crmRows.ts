/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Maps client contact, waitlist entry and animal reservation rows back into app records.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * CRM mappers moved verbatim out of `src/storage/sqliteRowMappers.ts` (R10(a)); the barrel re-exports them.
 */
import {
  AnimalReservation,
  ClientContact,
  WaitlistEntry,
  normalizeClientKind,
  normalizePreferredContactMethod,
  normalizeReservationStatus,
  normalizeWaitlistIntent,
  normalizeWaitlistStatus,
} from '../../domain/models';
import type { SqliteRowMapperContext } from './context';

export function mapClientContactRow(
  r: Record<string, unknown>,
  ctx: SqliteRowMapperContext
): ClientContact {
  const tags = ctx.safeArray<string>(
    ctx.safeParseJson<string[]>(
      r.tags_json || '[]',
      [],
      `client_contacts(${String(r.id)}).tags_json`
    )
  )
    .filter((t) => typeof t === 'string' && t.trim().length > 0)
    .map((t) => t.trim());
  return {
    id: String(r.id),
    species: String(r.species),
    fullName: String(r.full_name || ''),
    ranchOrHerdName: String(r.ranch_or_herd_name || ''),
    email: String(r.email || ''),
    phone: String(r.phone || ''),
    preferredContact: normalizePreferredContactMethod(r.preferred_contact, 'sms'),
    clientKind: normalizeClientKind(r.client_kind, 'pet_buyer'),
    cityState: String(r.city_state || ''),
    shippingAddress: String(r.shipping_address || ''),
    tags,
    notes: String(r.notes || ''),
    createdAt: String(r.created_at),
    updatedAt: String(r.updated_at),
  };
}

export function mapWaitlistEntryRow(
  r: Record<string, unknown>,
  ctx: SqliteRowMapperContext
): WaitlistEntry {
  const rawSex = String(r.preferred_sex || 'Any');
  const preferredSex: WaitlistEntry['preferredSex'] =
    rawSex === 'Male' || rawSex === 'Female' ? rawSex : 'Any';
  const maxBudgetRaw = Math.round(ctx.finiteNonNeg(r.max_budget_cents, 0));
  return {
    id: String(r.id),
    species: String(r.species),
    clientId: String(r.client_id || ''),
    clientName: String(r.client_name || ''),
    priorityRank: Math.max(1, Math.round(ctx.finiteNonNeg(r.priority_rank, 1))),
    status: normalizeWaitlistStatus(r.status, 'Active'),
    intent: normalizeWaitlistIntent(r.intent, 'Show / Breeding'),
    desiredBreed: String(r.desired_breed || ''),
    desiredVariety: String(r.desired_variety || ''),
    preferredSex,
    ...(r.preferred_breeding_id
      ? { preferredBreedingId: String(r.preferred_breeding_id) }
      : {}),
    requestedByDateIso: String(r.requested_by_date_iso || ''),
    inquiryDateIso: String(r.inquiry_date_iso || ''),
    followUpDateIso: String(r.follow_up_date_iso || ''),
    lastContactedDateIso: String(r.last_contacted_date_iso || ''),
    ...(maxBudgetRaw > 0 ? { maxBudgetCents: maxBudgetRaw } : {}),
    notes: String(r.notes || ''),
    createdAt: String(r.created_at),
    updatedAt: String(r.updated_at),
  };
}

export function mapAnimalReservationRow(
  r: Record<string, unknown>,
  ctx: SqliteRowMapperContext
): AnimalReservation {
  const pickOrderRaw = Math.round(ctx.finiteNonNeg(r.pick_order, 0));
  return {
    id: String(r.id),
    species: String(r.species),
    agreementNumber: String(r.agreement_number || ''),
    clientId: String(r.client_id || ''),
    clientName: String(r.client_name || ''),
    ...(r.waitlist_entry_id ? { waitlistEntryId: String(r.waitlist_entry_id) } : {}),
    ...(r.animal_id ? { animalId: String(r.animal_id) } : {}),
    ...(r.breeding_id ? { breedingId: String(r.breeding_id) } : {}),
    ...(pickOrderRaw > 0 ? { pickOrder: pickOrderRaw } : {}),
    itemLabel: String(r.item_label || ''),
    status: normalizeReservationStatus(r.status, 'Pending Deposit'),
    reservedDateIso: String(r.reserved_date_iso || ''),
    holdExpiresDateIso: String(r.hold_expires_date_iso || ''),
    totalPriceCents: Math.round(ctx.finiteNonNeg(r.total_price_cents, 0)),
    depositRequiredCents: Math.round(ctx.finiteNonNeg(r.deposit_required_cents, 0)),
    depositPaidCents: Math.round(ctx.finiteNonNeg(r.deposit_paid_cents, 0)),
    depositDueDateIso: String(r.deposit_due_date_iso || ''),
    depositPaidDateIso: String(r.deposit_paid_date_iso || ''),
    pickupScheduledDateIso: String(r.pickup_scheduled_date_iso || ''),
    completedDateIso: String(r.completed_date_iso || ''),
    balanceReminderDateIso: String(r.balance_reminder_date_iso || ''),
    paymentMethod: String(r.payment_method || ''),
    ...(r.ledger_entry_id ? { ledgerEntryId: String(r.ledger_entry_id) } : {}),
    termsSummary: String(r.terms_summary || ''),
    healthGuaranteeNotes: String(r.health_guarantee_notes || ''),
    notes: String(r.notes || ''),
    createdAt: String(r.created_at),
    updatedAt: String(r.updated_at),
  };
}
