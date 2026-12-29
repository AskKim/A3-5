/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Writes breeding, task, care-log, show and journal rows into SQLite.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Upsert writers for the breeding-family tables with normalized fields.
 */

import {
  Database,
  normalizeJournalTags,
  normalizeTaskZone,
  JournalEntry,
  WorkspaceTask,
  BreedingRecord,
  CareLog,
  normalizeJournalColorCategory,
  normalizeJournalStarRating,
  normalizeLitterWeightMilestones,
  normalizePalpationResult,
  normalizeServiceFeeDirection,
  normalizeUltrasoundResult,
  ShowEvent,
  mergeEnteredAnimalIdsWithResults,
  normalizeShowResults,
  sanitizeSpeciesMemo,
} from './shared';
import { saveUnknownFields, extractUnknownFields, isKnownAnimalField, isKnownSettingsField, knownFieldsFromColumns, attachUnknownFields } from './judgeRows';

export function upsertBreedingRow(db: Database, b: BreedingRecord): void {
  db.run(
    `INSERT OR REPLACE INTO breedings
     (id, species, sire_id, dam_id, sire_name, dam_name, bred_date_iso, expected_due_date_iso, actual_birth_date_iso, projected_coi_percent, live_count, stillborn_count, fostered_count, weaned_count, weaned_date_iso, offspring_created, status, service_fee_cents, service_fee_direction, ultrasound_date_iso, ultrasound_result, ultrasound_fetal_count, ultrasound_projected_due_iso, palpation_date_iso, palpation_result, litter_weight_milestones_json, notes, created_at, updated_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [
      b.id,
      b.species,
      b.sireId,
      b.damId,
      b.sireName,
      b.damName,
      b.bredDateIso,
      b.expectedDueDateIso,
      b.actualBirthDateIso,
      b.projectedCoiPercent,
      b.liveCount,
      b.stillbornCount,
      b.fosteredCount,
      b.weanedCount,
      b.weanedDateIso || '',
      b.offspringCreated ? 1 : 0,
      b.status,
      b.serviceFeeCents && b.serviceFeeCents > 0 ? Math.round(b.serviceFeeCents) : 0,
      normalizeServiceFeeDirection(b.serviceFeeDirection),
      b.ultrasoundDateIso || '',
      normalizeUltrasoundResult(b.ultrasoundResult),
      b.ultrasoundFetalCount && b.ultrasoundFetalCount > 0
        ? Math.round(b.ultrasoundFetalCount)
        : 0,
      b.ultrasoundProjectedDueIso || '',
      b.palpationDateIso || '',
      normalizePalpationResult(b.palpationResult),
      JSON.stringify(normalizeLitterWeightMilestones(b.litterWeightMilestones)),
      b.notes,
      b.createdAt,
      b.updatedAt,
    ]
  );
  saveUnknownFields(db, 'breedings', b);
}

export function upsertTaskRow(db: Database, t: WorkspaceTask): void {
  db.run(
    `INSERT OR REPLACE INTO workspace_tasks
     (id, species, title, category, priority, start_date_iso, due_date_iso, linked_animal_id, linked_animal_name, linked_breeding_id, assignee_zone, completed, created_at, updated_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [
      t.id,
      t.species,
      t.title,
      t.category,
      t.priority,
      t.startDateIso || '',
      t.dueDateIso,
      t.linkedAnimalId,
      t.linkedAnimalName,
      t.linkedBreedingId,
      normalizeTaskZone(t.assigneeZone) || '',
      t.completed ? 1 : 0,
      t.createdAt,
      t.updatedAt,
    ]
  );
  saveUnknownFields(db, 'workspace_tasks', t);
}

export function upsertCareLogRow(db: Database, l: CareLog): void {
  db.run(
    `INSERT OR REPLACE INTO care_logs
     (id, species, animal_id, date_iso, type, title, weight_grams, show_leg_earned, medication_name, dosage, administration_route, withdrawal_days, withdrawal_clear_date_iso, body_condition_score, body_condition_scale, famacha_score, fecal_egg_count, ultrasound_result, ultrasound_fetal_count, notes, created_at, updated_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [
      l.id,
      l.species,
      l.animalId,
      l.dateIso,
      l.type,
      l.title,
      l.weightGrams,
      l.showLegEarned ? 1 : 0,
      l.medicationName || '',
      l.dosage || '',
      l.administrationRoute || '',
      l.withdrawalDays && l.withdrawalDays > 0 ? Math.round(l.withdrawalDays) : 0,
      l.withdrawalClearDateIso || '',
      l.bodyConditionScore && l.bodyConditionScore > 0 ? Number(l.bodyConditionScore) : 0,
      l.bodyConditionScale === 9 || l.bodyConditionScale === 5 ? l.bodyConditionScale : 0,
      l.famachaScore && l.famachaScore > 0 ? Math.round(l.famachaScore) : 0,
      l.fecalEggCount && l.fecalEggCount > 0 ? Math.round(l.fecalEggCount) : 0,
      normalizeUltrasoundResult(l.ultrasoundResult),
      l.ultrasoundFetalCount && l.ultrasoundFetalCount > 0
        ? Math.round(l.ultrasoundFetalCount)
        : 0,
      l.notes,
      l.createdAt,
      l.updatedAt,
    ]
  );
  saveUnknownFields(db, 'care_logs', l);
}

export function upsertShowRow(db: Database, s: ShowEvent): void {
  const cleanResults = normalizeShowResults(s.results ?? [], { dropEmpty: false });
  const syncedEnteredIds = mergeEnteredAnimalIdsWithResults(s.enteredAnimalIds ?? [], cleanResults);
  db.run(
    `INSERT OR REPLACE INTO shows
     (id, species, name, location, sanctioning_body, event_date_iso, entry_deadline_iso, entered_animal_ids_json, results_json, notes, created_at, updated_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [
      s.id,
      s.species,
      s.name,
      s.location,
      s.sanctioningBody,
      s.eventDateIso,
      s.entryDeadlineIso,
      JSON.stringify(syncedEnteredIds),
      JSON.stringify(cleanResults),
      s.notes,
      s.createdAt,
      s.updatedAt,
    ]
  );
  saveUnknownFields(db, 'shows', s);
}


export function upsertJournalEntryRow(db: Database, je: JournalEntry): void {
  db.run(
    `INSERT OR REPLACE INTO journal_entries
     (id, species, entry_date_iso, title, body, color_category, star_rating, tags_json, pinned, linked_animal_ids_json, created_at, updated_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [
      je.id,
      je.species,
      je.entryDateIso || '',
      je.title || 'Journal Entry',
      sanitizeSpeciesMemo(je.body || ''),
      normalizeJournalColorCategory(je.colorCategory),
      normalizeJournalStarRating(je.starRating),
      JSON.stringify(normalizeJournalTags(je.tags)),
      je.pinned ? 1 : 0,
      JSON.stringify(Array.isArray(je.linkedAnimalIds) ? je.linkedAnimalIds : []),
      je.createdAt,
      je.updatedAt,
    ]
  );
  saveUnknownFields(db, 'journal_entries', je);
}


