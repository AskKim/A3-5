/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Writes client, waitlist, reservation, wool and mileage rows into SQLite.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Upsert writers for CRM, wool and mileage tables with normalized fields.
 */

import {
  Database,
  AnimalReservation,
  ClientContact,
  DEFAULT_IRS_MILEAGE_RATE_CENTS,
  MileageLog,
  normalizeClientKind,
  normalizeMileageTripPurpose,
  normalizePreferredContactMethod,
  normalizeReservationStatus,
  normalizeWaitlistIntent,
  normalizeWaitlistStatus,
  normalizeWoolHarvestMethod,
  WaitlistEntry,
  WoolHarvest,
  normalizeIagarbScorecard,
} from './shared';
import { saveUnknownFields, extractUnknownFields, isKnownAnimalField, isKnownSettingsField, knownFieldsFromColumns, attachUnknownFields } from './judgeRows';

export function upsertClientContactRow(db: Database, cc: ClientContact): void {
  db.run(
    `INSERT OR REPLACE INTO client_contacts
     (id, species, full_name, ranch_or_herd_name, email, phone, preferred_contact, client_kind, city_state, shipping_address, tags_json, notes, created_at, updated_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [
      cc.id,
      cc.species,
      cc.fullName || '',
      cc.ranchOrHerdName || '',
      cc.email || '',
      cc.phone || '',
      normalizePreferredContactMethod(cc.preferredContact, 'sms'),
      normalizeClientKind(cc.clientKind, 'pet_buyer'),
      cc.cityState || '',
      cc.shippingAddress || '',
      JSON.stringify(Array.isArray(cc.tags) ? cc.tags : []),
      cc.notes || '',
      cc.createdAt,
      cc.updatedAt,
    ]
  );
  saveUnknownFields(db, 'client_contacts', cc);
}

export function upsertWaitlistEntryRow(db: Database, wl: WaitlistEntry): void {
  const cleanSex =
    wl.preferredSex === 'Male' || wl.preferredSex === 'Female' ? wl.preferredSex : 'Any';
  db.run(
    `INSERT OR REPLACE INTO waitlist_entries
     (id, species, client_id, client_name, priority_rank, status, intent, desired_breed, desired_variety, preferred_sex, preferred_breeding_id, requested_by_date_iso, inquiry_date_iso, follow_up_date_iso, last_contacted_date_iso, max_budget_cents, notes, created_at, updated_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [
      wl.id,
      wl.species,
      wl.clientId || '',
      wl.clientName || '',
      Number.isFinite(Number(wl.priorityRank)) && Number(wl.priorityRank) >= 1
        ? Math.round(Number(wl.priorityRank))
        : 1,
      normalizeWaitlistStatus(wl.status, 'Active'),
      normalizeWaitlistIntent(wl.intent, 'Show / Breeding'),
      wl.desiredBreed || '',
      wl.desiredVariety || '',
      cleanSex,
      wl.preferredBreedingId || '',
      wl.requestedByDateIso || '',
      wl.inquiryDateIso || '',
      wl.followUpDateIso || '',
      wl.lastContactedDateIso || '',
      wl.maxBudgetCents && wl.maxBudgetCents > 0 ? Math.round(wl.maxBudgetCents) : 0,
      wl.notes || '',
      wl.createdAt,
      wl.updatedAt,
    ]
  );
  saveUnknownFields(db, 'waitlist_entries', wl);
}

export function upsertAnimalReservationRow(db: Database, ar: AnimalReservation): void {
  db.run(
    `INSERT OR REPLACE INTO animal_reservations
     (id, species, agreement_number, client_id, client_name, waitlist_entry_id, animal_id, breeding_id, pick_order, item_label, status, reserved_date_iso, hold_expires_date_iso, total_price_cents, deposit_required_cents, deposit_paid_cents, deposit_due_date_iso, deposit_paid_date_iso, pickup_scheduled_date_iso, completed_date_iso, balance_reminder_date_iso, payment_method, ledger_entry_id, terms_summary, health_guarantee_notes, notes, created_at, updated_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [
      ar.id,
      ar.species,
      ar.agreementNumber || '',
      ar.clientId || '',
      ar.clientName || '',
      ar.waitlistEntryId || '',
      ar.animalId || '',
      ar.breedingId || '',
      ar.pickOrder && ar.pickOrder > 0 ? Math.round(ar.pickOrder) : 0,
      ar.itemLabel || '',
      normalizeReservationStatus(ar.status, 'Pending Deposit'),
      ar.reservedDateIso || '',
      ar.holdExpiresDateIso || '',
      Number.isFinite(Number(ar.totalPriceCents)) && Number(ar.totalPriceCents) >= 0
        ? Math.round(Number(ar.totalPriceCents))
        : 0,
      Number.isFinite(Number(ar.depositRequiredCents)) && Number(ar.depositRequiredCents) >= 0
        ? Math.round(Number(ar.depositRequiredCents))
        : 0,
      Number.isFinite(Number(ar.depositPaidCents)) && Number(ar.depositPaidCents) >= 0
        ? Math.round(Number(ar.depositPaidCents))
        : 0,
      ar.depositDueDateIso || '',
      ar.depositPaidDateIso || '',
      ar.pickupScheduledDateIso || '',
      ar.completedDateIso || '',
      ar.balanceReminderDateIso || '',
      ar.paymentMethod || '',
      ar.ledgerEntryId || '',
      ar.termsSummary || '',
      ar.healthGuaranteeNotes || '',
      ar.notes || '',
      ar.createdAt,
      ar.updatedAt,
    ]
  );
  saveUnknownFields(db, 'animal_reservations', ar);
}

export function upsertWoolHarvestRow(db: Database, wh: WoolHarvest): void {
  const interval =
    typeof wh.shearingIntervalDays === 'number' &&
    Number.isFinite(wh.shearingIntervalDays) &&
    wh.shearingIntervalDays > 0
      ? Math.round(wh.shearingIntervalDays)
      : 0;
  const staple =
    typeof wh.stapleLengthMm === 'number' &&
    Number.isFinite(wh.stapleLengthMm) &&
    wh.stapleLengthMm > 0
      ? wh.stapleLengthMm
      : 0;
  const scoreJson = wh.iagarbScore ? JSON.stringify(normalizeIagarbScorecard(wh.iagarbScore)) : '{}';
  db.run(
    `INSERT OR REPLACE INTO wool_harvests
     (id, species, animal_id, harvest_date_iso, shearing_interval_days, prime_weight_grams, grade_weight_grams, harvest_method, staple_length_mm, iagarb_score_json, witnessed_by, notes, created_at, updated_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [
      wh.id,
      wh.species,
      wh.animalId || '',
      wh.harvestDateIso || '',
      interval,
      Number.isFinite(Number(wh.primeWeightGrams)) && Number(wh.primeWeightGrams) >= 0
        ? Math.round(Number(wh.primeWeightGrams))
        : 0,
      Number.isFinite(Number(wh.gradeWeightGrams)) && Number(wh.gradeWeightGrams) >= 0
        ? Math.round(Number(wh.gradeWeightGrams))
        : 0,
      normalizeWoolHarvestMethod(wh.harvestMethod, 'Shear'),
      staple,
      scoreJson,
      wh.witnessedBy || '',
      wh.notes || '',
      wh.createdAt,
      wh.updatedAt,
    ]
  );
  saveUnknownFields(db, 'wool_harvests', wh);
}

export function upsertMileageLogRow(db: Database, ml: MileageLog): void {
  const milesVal =
    Number.isFinite(Number(ml.miles)) && Number(ml.miles) >= 0
      ? Number(Number(ml.miles).toFixed(1))
      : 0;
  const rateVal =
    Number.isFinite(Number(ml.rateCentsPerMile)) && Number(ml.rateCentsPerMile) >= 0
      ? Math.round(Number(ml.rateCentsPerMile))
      : DEFAULT_IRS_MILEAGE_RATE_CENTS;
  const tollsVal =
    Number.isFinite(Number(ml.parkingAndTollsCents)) && Number(ml.parkingAndTollsCents) > 0
      ? Math.round(Number(ml.parkingAndTollsCents))
      : 0;
  const odoStart =
    ml.odometerStart !== undefined &&
    ml.odometerStart !== null &&
    Number.isFinite(Number(ml.odometerStart)) &&
    Number(ml.odometerStart) >= 0
      ? Number(Number(ml.odometerStart).toFixed(1))
      : null;
  const odoEnd =
    ml.odometerEnd !== undefined &&
    ml.odometerEnd !== null &&
    Number.isFinite(Number(ml.odometerEnd)) &&
    Number(ml.odometerEnd) >= 0
      ? Number(Number(ml.odometerEnd).toFixed(1))
      : null;
  db.run(
    `INSERT OR REPLACE INTO mileage_logs
     (id, species, date_iso, purpose, origin, destination, round_trip, miles, odometer_start, odometer_end, rate_cents_per_mile, parking_and_tolls_cents, linked_show_id, linked_client_id, vehicle_label, tax_deductible, notes, created_at, updated_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [
      ml.id,
      ml.species,
      ml.dateIso || '',
      normalizeMileageTripPurpose(ml.purpose, 'Show Travel'),
      ml.origin || '',
      ml.destination || '',
      ml.roundTrip ? 1 : 0,
      milesVal,
      odoStart,
      odoEnd,
      rateVal,
      tollsVal,
      ml.linkedShowId || '',
      ml.linkedClientId || '',
      ml.vehicleLabel || '',
      ml.taxDeductible !== false ? 1 : 0,
      ml.notes || '',
      ml.createdAt,
      ml.updatedAt,
    ]
  );
  saveUnknownFields(db, 'mileage_logs', ml);
}


