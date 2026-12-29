/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Writes judge club, assignment and expense rows into SQLite and handles unknown fields.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Upsert writers for judge tables, known-field checks and unknown-field preservation.
 */

import {
  Database,
  normalizeJudgeAssignment,
  normalizeJudgeClubContact,
  normalizeJudgeExpense,
  JudgeAssignment,
  JudgeClubContact,
  JudgeExpense,
  isAllowedSyncField,
} from './shared';

export function upsertJudgeClubRow(db: Database, jc: JudgeClubContact): void {
  const clean = normalizeJudgeClubContact(jc) ?? jc;
  db.run(
    `INSERT OR REPLACE INTO judge_clubs
     (id, species, club_name, sanctioning_body, contact_person, role_title, email, phone, city_state, venue_name, notes, created_at, updated_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [
      clean.id,
      clean.species,
      clean.clubName,
      clean.sanctioningBody || 'ARBA',
      clean.contactPerson || '',
      clean.roleTitle || '',
      clean.email || '',
      clean.phone || '',
      clean.cityState || '',
      clean.venueName || '',
      clean.notes || '',
      clean.createdAt,
      clean.updatedAt,
    ]
  );
  saveUnknownFields(db, 'judge_clubs', jc, clean.id);
}

export function upsertJudgeAssignmentRow(db: Database, ja: JudgeAssignment): void {
  const clean = normalizeJudgeAssignment(ja) ?? ja;
  db.run(
    `INSERT OR REPLACE INTO judge_assignments
     (id, species, show_name, club_id, club_name, sanctioning_body, show_date_iso, end_date_iso, location, venue_address, assignment_role, breeds_assigned, bid_status, bid_submitted_date_iso, bid_response_due_iso, contract_status, contract_number, contract_signed_date_iso, judging_fee_cents, per_diem_cents, hotel_provided, mileage_reimbursement_rate_cents, estimated_miles, actual_miles, linked_mileage_log_id, fee_paid, fee_paid_date_iso, contract_terms_summary, notes, created_at, updated_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [
      clean.id,
      clean.species,
      clean.showName,
      clean.clubId || '',
      clean.clubName || '',
      clean.sanctioningBody || 'ARBA',
      clean.showDateIso || '',
      clean.endDateIso || '',
      clean.location || '',
      clean.venueAddress || '',
      clean.assignmentRole || '',
      clean.breedsAssigned || '',
      clean.bidStatus,
      clean.bidSubmittedDateIso || '',
      clean.bidResponseDueIso || '',
      clean.contractStatus,
      clean.contractNumber || '',
      clean.contractSignedDateIso || '',
      clean.judgingFeeCents,
      clean.perDiemCents,
      clean.hotelProvided ? 1 : 0,
      clean.mileageReimbursementRateCents,
      clean.estimatedMiles,
      clean.actualMiles,
      clean.linkedMileageLogId || '',
      clean.feePaid ? 1 : 0,
      clean.feePaidDateIso || '',
      clean.contractTermsSummary || '',
      clean.notes || '',
      clean.createdAt,
      clean.updatedAt,
    ]
  );
  saveUnknownFields(db, 'judge_assignments', ja, clean.id);
}

export function upsertJudgeExpenseRow(db: Database, jx: JudgeExpense): void {
  const clean = normalizeJudgeExpense(jx) ?? jx;
  db.run(
    `INSERT OR REPLACE INTO judge_expenses
     (id, species, assignment_id, date_iso, category, description, vendor, amount_cents, reimbursable, reimbursed, reimbursed_date_iso, tax_deductible, notes, created_at, updated_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [
      clean.id,
      clean.species,
      clean.assignmentId || '',
      clean.dateIso || '',
      clean.category,
      clean.description,
      clean.vendor || '',
      clean.amountCents,
      clean.reimbursable ? 1 : 0,
      clean.reimbursed ? 1 : 0,
      clean.reimbursedDateIso || '',
      clean.taxDeductible ? 1 : 0,
      clean.notes || '',
      clean.createdAt,
      clean.updatedAt,
    ]
  );
  saveUnknownFields(db, 'judge_expenses', jx, clean.id);
}


const UNKNOWN_FIELD_METADATA = ['id', '_rev', 'createdAt', 'updatedAt'];
const UNKNOWN_FIELD_LEGACY = [
  'warrenName', 'earTag', 'birthDateMillis', 'bredDateMillis', 'expectedDueDateMillis',
  'actualKindleDateMillis', 'dueDateMillis', 'dateMillis', 'eventDateMillis', 'entryDeadlineMillis',
];
const UNKNOWN_ANIMAL_EXTRA = [
  'deletedAtIso', 'needsFixLater', 'importShowName', 'importShowAward', 'offloadedColdKey',
  'offloadedAtIso',
];
const UNKNOWN_SETTINGS_EXTRA = [
  'calendarImport', 'autoOffloadRetiredToOpfs', 'feedTagPurgeWindowDays', 'showShowBreederTerms',
  'lastBackupMeta', 'lastRestoreMeta', 'backupReminderSnoozedUntilMs',
];
const ANIMAL_KNOWN_EXTRA = new Set([...UNKNOWN_FIELD_METADATA, ...UNKNOWN_FIELD_LEGACY, ...UNKNOWN_ANIMAL_EXTRA]);
const SETTINGS_KNOWN_EXTRA = new Set([...UNKNOWN_FIELD_METADATA, ...UNKNOWN_FIELD_LEGACY, ...UNKNOWN_SETTINGS_EXTRA]);
const UNSAFE_UNKNOWN_KEYS = new Set(['__proto__', 'constructor', 'prototype']);

/** True when this build knows the field on an animal record. */
export const isKnownAnimalField = (key: string): boolean =>
  isAllowedSyncField('animal', key) || ANIMAL_KNOWN_EXTRA.has(key);

/** True when this build knows the field on the settings record. */
export const isKnownSettingsField = (key: string): boolean =>
  isAllowedSyncField('settings', key) || SETTINGS_KNOWN_EXTRA.has(key);

const knownColumnsCache = new Map<string, ReadonlySet<string>>();

/** Domain field names for a table's column names: snake_case and `_json` suffixes become camelCase. */
export function knownFieldsFromColumns(columns: Iterable<string>): ReadonlySet<string> {
  const known = new Set(['_rev']);
  for (const column of columns) {
    if (!/^(?:unknown|extra)_(?:settings_)?json$/.test(column)) {
      known.add(column.replace(/_json$/, '').replace(/_([a-z0-9])/g, (_, ch: string) => ch.toUpperCase()));
    }
  }
  return known;
}

function knownFieldsForTable(db: Database, table: string): ReadonlySet<string> {
  let known = knownColumnsCache.get(table);
  if (!known) {
    const columns = (db.exec(`PRAGMA table_info(${table});`)[0]?.values ?? []).map((row) =>
      String(row[1])
    );
    known = knownFieldsFromColumns(columns);
    knownColumnsCache.set(table, known);
  }
  return known;
}

/** Stores unknown fields in the row's reserved column without dropping them or failing on them. */
export function saveUnknownFields(db: Database, table: string, record: object, id?: string): void {
  const json = JSON.stringify(extractUnknownFields(record, knownFieldsForTable(db, table)));
  if (json !== '{}') {
    db.run(`UPDATE ${table} SET unknown_json = ? WHERE id = ?`, [
      json,
      String(id ?? (record as { id?: unknown }).id ?? ''),
    ]);
  }
}

const isKnownKey = (
  isKnown: ReadonlySet<string> | ((key: string) => boolean)
): ((key: string) => boolean) =>
  typeof isKnown === 'function' ? isKnown : (key: string) => isKnown.has(key);

/** Fields on `record` that are not known, skipping unsafe keys and undefined values. */
export function extractUnknownFields(
  record: unknown,
  isKnown: ReadonlySet<string> | ((key: string) => boolean)
): Record<string, unknown> {
  const out: Record<string, unknown> = {};
  if (!record || typeof record !== 'object' || Array.isArray(record)) return out;
  const known = isKnownKey(isKnown);
  for (const [key, value] of Object.entries(record as Record<string, unknown>)) {
    if (known(key) || UNSAFE_UNKNOWN_KEYS.has(key) || value === undefined) continue;
    out[key] = value;
  }
  return out;
}

/** Copies unknown fields onto a parsed record, so a save or export can carry them along. */
export function attachUnknownFields<T extends object>(
  record: T,
  source: unknown,
  isKnown: ReadonlySet<string> | ((key: string) => boolean)
): T {
  return Object.assign(record, extractUnknownFields(source, isKnown));
}

