/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Client and buyer records: who buys, who waits, and what they agreed to. Moved here from the end of `models.ts` so the core shapes stop sharing one file with the sales workflow.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Verbatim move out of `src/domain/models.ts` (nothing renamed, reordered or reworded).
 * `models.ts` imports the record types it embeds and re-exports everything below, so every
 * existing import path and symbol keeps working. This module imports nothing, so no cycle is
 * possible; keep it that way — a normaliser here that needs another model belongs back in
 * `models.ts` instead.
 */

export type PreferredContactMethod = 'email' | 'phone' | 'sms' | 'in_person' | 'other';

/** Contact methods with UI labels. */
export const PREFERRED_CONTACT_METHODS: ReadonlyArray<{
  value: PreferredContactMethod;
  label: string;
}> = [
  { value: 'sms', label: 'Text / SMS' },
  { value: 'phone', label: 'Phone Call' },
  { value: 'email', label: 'Email' },
  { value: 'in_person', label: 'In Person / Visit' },
  { value: 'other', label: 'Other' },
];

/** Coerces stored contact preferences, defaulting to SMS. */
export function normalizePreferredContactMethod(
  raw: unknown,
  fallback: PreferredContactMethod = 'sms'
): PreferredContactMethod {
  if (typeof raw !== 'string') return fallback;
  const clean = raw.trim().toLowerCase();
  if (clean === 'email' || clean === 'mail') return 'email';
  if (clean === 'phone' || clean === 'call') return 'phone';
  if (clean === 'sms' || clean === 'text') return 'sms';
  if (clean === 'in_person' || clean === 'in person' || clean === 'workspace') return 'in_person';
  if (clean === 'other') return 'other';
  return fallback;
}

/** Segment a client belongs to. */
export type ClientKind =
  | 'pet_buyer'
  | 'show_breeder'
  | 'commercial_meat'
  | 'youth_4h_ffa'
  | 'rescue_partner'
  | 'other';

/** Client kinds with UI labels. */
export const CLIENT_KINDS: ReadonlyArray<{
  value: ClientKind;
  label: string;
}> = [
  { value: 'pet_buyer', label: 'Pet / Companion Buyer' },
  { value: 'show_breeder', label: 'Show & Breeding Program' },
  { value: 'youth_4h_ffa', label: '4-H / FFA Youth Buyer' },
  { value: 'commercial_meat', label: 'Commercial / Meat / Homestead' },
  { value: 'rescue_partner', label: 'Partner / Exchange' },
  { value: 'other', label: 'Other Client' },
];

/** Matches a stored client kind by keyword, else the fallback. */
export function normalizeClientKind(
  raw: unknown,
  fallback: ClientKind = 'pet_buyer'
): ClientKind {
  if (typeof raw !== 'string') return fallback;
  const clean = raw.trim().toLowerCase();
  const valid = new Set<ClientKind>(CLIENT_KINDS.map((o) => o.value));
  if (valid.has(clean as ClientKind)) return clean as ClientKind;
  if (clean.includes('show') || clean.includes('breed')) return 'show_breeder';
  if (clean.includes('4-h') || clean.includes('4h') || clean.includes('ffa') || clean.includes('youth')) {
    return 'youth_4h_ffa';
  }
  if (clean.includes('meat') || clean.includes('commercial') || clean.includes('homestead')) {
    return 'commercial_meat';
  }
  if (clean.includes('rescue') || clean.includes('partner')) return 'rescue_partner';
  if (clean.includes('pet') || clean.includes('companion')) return 'pet_buyer';
  return fallback;
}

/**
 * Local-first breeder CRM client contact record, scoped to a `species`.
 */
export interface ClientContact {
  id: string;
  species: string;
  fullName: string;
  ranchOrHerdName: string;
  email: string;
  phone: string;
  preferredContact: PreferredContactMethod;
  clientKind: ClientKind;
  cityState: string;
  shippingAddress: string;
  tags: string[];
  notes: string;
  _rev?: number;
  createdAt: string;
  updatedAt: string;
}

/** Where a buyer sits in the waitlist workflow. */
export type WaitlistStatus =
  | 'Active'
  | 'Matched'
  | 'Deposited'
  | 'Fulfilled'
  | 'Paused'
  | 'Cancelled';

/** All waitlist statuses, in workflow order. */
export const WAITLIST_STATUSES: ReadonlyArray<WaitlistStatus> = [
  'Active',
  'Matched',
  'Deposited',
  'Fulfilled',
  'Paused',
  'Cancelled',
];

/** Coerces stored waitlist text, including reserved and sold. */
export function normalizeWaitlistStatus(
  raw: unknown,
  fallback: WaitlistStatus = 'Active'
): WaitlistStatus {
  if (typeof raw !== 'string') return fallback;
  const clean = raw.trim().toLowerCase();
  if (clean === 'active' || clean === 'waiting' || clean === 'open') return 'Active';
  if (clean === 'matched') return 'Matched';
  if (clean === 'deposited' || clean === 'reserved') return 'Deposited';
  if (clean === 'fulfilled' || clean === 'completed' || clean === 'sold') return 'Fulfilled';
  if (clean === 'paused' || clean === 'hold') return 'Paused';
  if (clean === 'cancelled' || clean === 'canceled') return 'Cancelled';
  return fallback;
}

/** What the buyer wants the animal for. */
export type WaitlistIntent =
  | 'Show / Breeding'
  | 'Pet / Companion'
  | '4-H / FFA Youth'
  | 'Meat / Commercial'
  | 'Any';

/** All waitlist intents. */
export const WAITLIST_INTENTS: ReadonlyArray<WaitlistIntent> = [
  'Show / Breeding',
  'Pet / Companion',
  '4-H / FFA Youth',
  'Meat / Commercial',
  'Any',
];

/** Matches a stored intent by keyword, else the fallback. */
export function normalizeWaitlistIntent(
  raw: unknown,
  fallback: WaitlistIntent = 'Show / Breeding'
): WaitlistIntent {
  if (typeof raw !== 'string') return fallback;
  const clean = raw.trim().toLowerCase();
  if (clean.includes('show') || clean.includes('breed')) return 'Show / Breeding';
  if (clean.includes('pet') || clean.includes('companion')) return 'Pet / Companion';
  if (clean.includes('4-h') || clean.includes('4h') || clean.includes('ffa') || clean.includes('youth')) {
    return '4-H / FFA Youth';
  }
  if (clean.includes('meat') || clean.includes('commercial')) return 'Meat / Commercial';
  if (clean === 'any') return 'Any';
  return fallback;
}

/**
 * Buyer waitlist inquiry & preference record, scoped to a `species`.
 */
export interface WaitlistEntry {
  id: string;
  species: string;
  clientId: string;
  clientName: string;
  priorityRank: number;
  status: WaitlistStatus;
  intent: WaitlistIntent;
  desiredBreed: string;
  desiredVariety: string;
  preferredSex: 'Any' | 'Male' | 'Female';
  preferredBreedingId?: string;
  requestedByDateIso: string; // YYYY-MM-DD or ""
  inquiryDateIso: string; // YYYY-MM-DD
  followUpDateIso: string; // YYYY-MM-DD or ""
  lastContactedDateIso: string; // YYYY-MM-DD or ""
  maxBudgetCents?: number;
  notes: string;
  _rev?: number;
  createdAt: string;
  updatedAt: string;
}

/** Where a reservation stands, from inquiry hold to pickup. */
export type ReservationStatus =
  | 'Inquiry Hold'
  | 'Pending Deposit'
  | 'Deposit Paid'
  | 'Paid in Full'
  | 'Ready for Pickup'
  | 'Picked Up / Completed'
  | 'Cancelled';

/** All reservation statuses, in workflow order. */
export const RESERVATION_STATUSES: ReadonlyArray<ReservationStatus> = [
  'Inquiry Hold',
  'Pending Deposit',
  'Deposit Paid',
  'Paid in Full',
  'Ready for Pickup',
  'Picked Up / Completed',
  'Cancelled',
];

/** Coerces stored reservation text, else the fallback. */
export function normalizeReservationStatus(
  raw: unknown,
  fallback: ReservationStatus = 'Pending Deposit'
): ReservationStatus {
  if (typeof raw !== 'string') return fallback;
  const clean = raw.trim().toLowerCase();
  if (clean === 'inquiry hold' || clean === 'hold') return 'Inquiry Hold';
  if (clean === 'pending deposit' || clean === 'pending') return 'Pending Deposit';
  if (clean === 'deposit paid' || clean === 'deposited') return 'Deposit Paid';
  if (clean === 'paid in full' || clean === 'paid') return 'Paid in Full';
  if (clean === 'ready for pickup' || clean === 'ready') return 'Ready for Pickup';
  if (
    clean === 'picked up / completed' ||
    clean === 'completed' ||
    clean === 'picked up' ||
    clean === 'sold'
  ) {
    return 'Picked Up / Completed';
  }
  if (clean === 'cancelled' || clean === 'canceled') return 'Cancelled';
  return fallback;
}

/**
 * Animal or litter-pick reservation with deposit schedule, hold expiration,
 * follow-up reminders, and printable sales agreement metadata, scoped to a `species`.
 */
export interface AnimalReservation {
  id: string;
  species: string;
  agreementNumber: string;
  clientId: string;
  clientName: string;
  waitlistEntryId?: string;
  animalId?: string;
  breedingId?: string;
  pickOrder?: number;
  itemLabel: string;
  status: ReservationStatus;
  reservedDateIso: string; // YYYY-MM-DD
  holdExpiresDateIso: string; // YYYY-MM-DD or ""
  totalPriceCents: number;
  depositRequiredCents: number;
  depositPaidCents: number;
  depositDueDateIso: string; // YYYY-MM-DD or ""
  depositPaidDateIso: string; // YYYY-MM-DD or ""
  pickupScheduledDateIso: string; // YYYY-MM-DD or ""
  completedDateIso: string; // YYYY-MM-DD or ""
  balanceReminderDateIso: string; // YYYY-MM-DD or ""
  paymentMethod: string;
  ledgerEntryId?: string;
  termsSummary: string;
  healthGuaranteeNotes: string;
  notes: string;
  _rev?: number;
  createdAt: string;
  updatedAt: string;
}
