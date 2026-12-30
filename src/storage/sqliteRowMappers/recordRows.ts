/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Maps youth project book, wool harvest, mileage log, journal entry and task rows back into app records.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Record and journal mappers moved verbatim out of `src/storage/sqliteRowMappers.ts` (R10(a)); the barrel re-exports them.
 */
import { normalizeJournalTags } from '@askkim/pedigree-journal/journal';
import {
  DEFAULT_IRS_MILEAGE_RATE_CENTS,
  JournalEntry,
  MileageLog,
  WorkspaceTask,
  WoolHarvest,
  YouthProjectBook,
  normalizeJournalColorCategory,
  normalizeJournalStarRating,
  normalizeMileageTripPurpose,
  normalizeWoolHarvestMethod,
  normalizeYouthOrgType,
  normalizeYouthProjectFeedLogs,
} from '../../domain/models';
import { sanitizeSpeciesMemo } from '../../domain/speciesMemo';
import { normalizeTaskZone } from '../../domain/taskZoneFilter';
import { normalizeIagarbScorecard } from '@askkim/wool/woolFiber';
import {
  normalizeSqliteTaskCategory,
  normalizeSqliteTaskPriority,
  type SqliteRowMapperContext,
} from './context';

export function mapYouthProjectBookRow(
  r: Record<string, unknown>,
  ctx: SqliteRowMapperContext
): YouthProjectBook {
  const linkedAnimalIds = ctx.safeArray<string>(
    ctx.safeParseJson<string[]>(
      r.linked_animal_ids_json || '[]',
      [],
      `youth_project_books(${String(r.id)}).linked_animal_ids_json`
    )
  );
  const linkedBreedingIds = ctx.safeArray<string>(
    ctx.safeParseJson<string[]>(
      r.linked_breeding_ids_json || '[]',
      [],
      `youth_project_books(${String(r.id)}).linked_breeding_ids_json`
    )
  );
  const feedLogs = normalizeYouthProjectFeedLogs(
    ctx.safeParseJson<unknown[]>(
      r.feed_logs_json || '[]',
      [],
      `youth_project_books(${String(r.id)}).feed_logs_json`
    )
  );
  return {
    id: String(r.id),
    species: String(r.species),
    organization: normalizeYouthOrgType(r.organization, '4-H'),
    projectTitle: String(r.project_title || ''),
    memberName: String(r.member_name || ''),
    clubOrChapter: String(r.club_or_chapter || ''),
    leaderOrAdvisor: String(r.leader_or_advisor || ''),
    projectYear: String(r.project_year || ''),
    startDateIso: String(r.start_date_iso || ''),
    endDateIso: String(r.end_date_iso || ''),
    status: String(r.status) === 'Completed' ? 'Completed' : 'Active',
    linkedAnimalIds,
    linkedBreedingIds,
    startingInventoryValueCents: Math.round(
      ctx.finiteNonNeg(r.starting_inventory_value_cents, 0)
    ),
    endingInventoryValueCents: Math.round(
      ctx.finiteNonNeg(r.ending_inventory_value_cents, 0)
    ),
    feedLogs,
    goalsAndReflection: String(r.goals_and_reflection || ''),
    showAndCommunityNotes: String(r.show_and_community_notes || ''),
    notes: String(r.notes || ''),
    createdAt: String(r.created_at),
    updatedAt: String(r.updated_at),
  };
}

export function mapWoolHarvestRow(
  r: Record<string, unknown>,
  ctx: SqliteRowMapperContext
): WoolHarvest {
  const intervalRaw = Math.round(ctx.finiteNonNeg(r.shearing_interval_days, 0));
  const stapleRaw = ctx.finiteNonNeg(r.staple_length_mm, 0);
  const rawScoreJson = r.iagarb_score_json
    ? ctx.safeParseJson<Record<string, unknown> | null>(
        r.iagarb_score_json,
        null,
        `wool_harvests(${String(r.id)}).iagarb_score_json`
      )
    : null;
  const iagarbScore =
    rawScoreJson && Object.keys(rawScoreJson).length > 0
      ? normalizeIagarbScorecard(rawScoreJson)
      : undefined;
  return {
    id: String(r.id),
    species: String(r.species),
    animalId: String(r.animal_id || ''),
    harvestDateIso: String(r.harvest_date_iso || ''),
    ...(intervalRaw > 0 ? { shearingIntervalDays: intervalRaw } : {}),
    primeWeightGrams: Math.round(ctx.finiteNonNeg(r.prime_weight_grams, 0)),
    gradeWeightGrams: Math.round(ctx.finiteNonNeg(r.grade_weight_grams, 0)),
    harvestMethod: normalizeWoolHarvestMethod(r.harvest_method, 'Shear'),
    ...(stapleRaw > 0 ? { stapleLengthMm: stapleRaw } : {}),
    ...(iagarbScore ? { iagarbScore } : {}),
    witnessedBy: String(r.witnessed_by || ''),
    notes: String(r.notes || ''),
    createdAt: String(r.created_at),
    updatedAt: String(r.updated_at),
  };
}

export function mapMileageLogRow(
  r: Record<string, unknown>,
  ctx: SqliteRowMapperContext
): MileageLog {
  const hasOdoStart =
    r.odometer_start !== null &&
    r.odometer_start !== undefined &&
    r.odometer_start !== '' &&
    Number.isFinite(Number(r.odometer_start)) &&
    Number(r.odometer_start) >= 0;
  const hasOdoEnd =
    r.odometer_end !== null &&
    r.odometer_end !== undefined &&
    r.odometer_end !== '' &&
    Number.isFinite(Number(r.odometer_end)) &&
    Number(r.odometer_end) >= 0;
  const tolls = Math.round(ctx.finiteNonNeg(r.parking_and_tolls_cents, 0));
  return {
    id: String(r.id),
    species: String(r.species),
    dateIso: String(r.date_iso || ''),
    purpose: normalizeMileageTripPurpose(r.purpose, 'Show Travel'),
    origin: String(r.origin || ''),
    destination: String(r.destination || ''),
    roundTrip: Number(r.round_trip) !== 0,
    miles: Number(ctx.finiteNonNeg(r.miles, 0).toFixed(1)),
    ...(hasOdoStart ? { odometerStart: Number(Number(r.odometer_start).toFixed(1)) } : {}),
    ...(hasOdoEnd ? { odometerEnd: Number(Number(r.odometer_end).toFixed(1)) } : {}),
    rateCentsPerMile: Math.round(
      ctx.finiteNonNeg(r.rate_cents_per_mile, DEFAULT_IRS_MILEAGE_RATE_CENTS)
    ),
    ...(tolls > 0 ? { parkingAndTollsCents: tolls } : {}),
    ...(r.linked_show_id ? { linkedShowId: String(r.linked_show_id) } : {}),
    ...(r.linked_client_id ? { linkedClientId: String(r.linked_client_id) } : {}),
    ...(r.vehicle_label ? { vehicleLabel: String(r.vehicle_label) } : {}),
    taxDeductible: Number(r.tax_deductible) !== 0,
    notes: String(r.notes || ''),
    createdAt: String(r.created_at),
    updatedAt: String(r.updated_at),
  };
}

export function mapJournalEntryRow(
  r: Record<string, unknown>,
  ctx: SqliteRowMapperContext
): JournalEntry {
  const parsedTags = r.tags_json
    ? ctx.safeParseJson<unknown[]>(r.tags_json, [], `journal_entries(${String(r.id)}).tags_json`)
    : [];
  const parsedAnimalIds = r.linked_animal_ids_json
    ? ctx.safeParseJson<unknown[]>(
        r.linked_animal_ids_json,
        [],
        `journal_entries(${String(r.id)}).linked_animal_ids_json`
      )
    : [];
  const linkedAnimalIds = Array.isArray(parsedAnimalIds)
    ? parsedAnimalIds.filter((x): x is string => typeof x === 'string' && x.trim().length > 0)
    : [];
  return {
    id: String(r.id),
    species: String(r.species),
    entryDateIso: String(r.entry_date_iso || ''),
    title: String(r.title || 'Journal Entry'),
    body: sanitizeSpeciesMemo(String(r.body || '')),
    colorCategory: normalizeJournalColorCategory(r.color_category),
    starRating: normalizeJournalStarRating(r.star_rating),
    tags: normalizeJournalTags(parsedTags),
    pinned: Boolean(Number(r.pinned)),
    ...(linkedAnimalIds.length > 0 ? { linkedAnimalIds } : {}),
    createdAt: String(r.created_at),
    updatedAt: String(r.updated_at),
  };
}

export function mapTaskRow(r: Record<string, unknown>): WorkspaceTask {
  const assigneeZone = normalizeTaskZone(r.assignee_zone);
  return {
    id: String(r.id),
    species: String(r.species),
    title: String(r.title),
    category: normalizeSqliteTaskCategory(r.category),
    priority: normalizeSqliteTaskPriority(r.priority),
    ...(typeof r.start_date_iso === 'string' && r.start_date_iso.trim()
      ? { startDateIso: r.start_date_iso.trim() }
      : {}),
    dueDateIso: String(r.due_date_iso),
    linkedAnimalId: String(r.linked_animal_id),
    linkedAnimalName: String(r.linked_animal_name),
    linkedBreedingId: String(r.linked_breeding_id),
    ...(assigneeZone ? { assigneeZone } : {}),
    completed: Number(r.completed) === 1,
    createdAt: String(r.created_at),
    updatedAt: String(r.updated_at),
  };
}
