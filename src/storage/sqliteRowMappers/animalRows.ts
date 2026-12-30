/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Maps animal, photo, cage, breeding, care-log and show rows back into app records.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Animal and herd mappers moved verbatim out of `src/storage/sqliteRowMappers.ts` (R10(a)); the barrel re-exports them.
 */
import {
  Animal,
  AnimalPhoto,
  BreedingRecord,
  CageLocation,
  CareLog,
  ShowEvent,
  normalizeAnimalStatus,
  normalizeCullKind,
  normalizeHousingUnitType,
  normalizeIgnoredConflicts,
  normalizeLitterWeightMilestones,
  normalizeOwnershipType,
  normalizePalpationResult,
  normalizeRufusLevel,
  normalizeServiceFeeDirection,
  normalizeUltrasoundResult,
  reconcileCarrierTraitLists,
} from '../../domain/models';
import { mergeEnteredAnimalIdsWithResults, normalizeShowResults } from '@askkim/pedigree-shows/showResults';
import { extractUnknownFields, isKnownAnimalField } from '../sqliteRowWriters';
import {
  normalizeSqliteBreedingStatus,
  normalizeSqliteCareLogType,
  type SafeParseSqliteJsonFn,
  type SqliteRowMapperContext,
} from './context';

export function mapSqliteAnimalRow(
  r: Record<string, unknown>,
  safeParseJson: SafeParseSqliteJsonFn,
  finiteNonNeg?: (raw: unknown, fallback?: number) => number,
  safeArray?: <T>(val: unknown) => T[]
): Animal {
  const sanitizeNonNeg =
    finiteNonNeg ??
    ((raw: unknown, fallback = 0): number => {
      if (raw === null || raw === undefined || raw === '') return fallback;
      const num = Number(raw);
      return Number.isFinite(num) && num >= 0 ? num : fallback;
    });
  const toSafeArray =
    safeArray ?? (<T>(val: unknown): T[] => (Array.isArray(val) ? (val as T[]) : []));

  const animalLabel = String(r.name || r.id || 'unknown');
  const suspectedRaw = safeParseJson<unknown>(
    r.suspected_carrier_of_json || '[]',
    [],
    `animals(${animalLabel}).suspected_carrier_of_json`
  );
  const confirmedRaw = safeParseJson<unknown>(
    r.confirmed_carrier_of_json || '[]',
    [],
    `animals(${animalLabel}).confirmed_carrier_of_json`
  );
  const clearedRaw = safeParseJson<unknown>(
    r.cleared_carrier_of_json || '[]',
    [],
    `animals(${animalLabel}).cleared_carrier_of_json`
  );
  const carriers = reconcileCarrierTraitLists(suspectedRaw, confirmedRaw, clearedRaw);
  const rawSex = String(r.sex || 'Unknown');
  const sex: Animal['sex'] =
    rawSex === 'Male' || rawSex === 'Female' ? rawSex : 'Unknown';
  const status: Animal['status'] = normalizeAnimalStatus(
    typeof r.status === 'string' ? r.status : undefined
  );

  const mapped: Animal = {
    id: String(r.id),
    tattoo: String(r.tattoo),
    name: String(r.name),
    species: String(r.species),
    breed: String(r.breed),
    variety: String(r.variety),
    sex,
    status,
    archived: Number(r.archived) === 1,
    needsAttention: Number(r.needs_attention) === 1,
    ignoredConflicts: normalizeIgnoredConflicts(
      safeParseJson(
        r.ignored_conflicts_json || '[]',
        [],
        `animals(${animalLabel}).ignored_conflicts_json`
      )
    ),
    needsFixLater: Number(r.needs_fix_later) === 1 ? true : undefined,
    birthDateIso: String(r.birth_date_iso),
    weanedDateIso: r.weaned_date_iso ? String(r.weaned_date_iso) : undefined,
    weightGrams: sanitizeNonNeg(r.weight_grams, 0),
    genotype: toSafeArray(
      safeParseJson(
        r.genotype_json || '[]',
        [],
        `animals(${animalLabel}).genotype_json`
      )
    ),
    genotypeRaw: String(r.genotype_raw),
    rufusLevel: normalizeRufusLevel(r.rufus_level),
    suspectedCarrierOf: carriers.suspectedCarrierOf,
    confirmedCarrierOf: carriers.confirmedCarrierOf,
    clearedCarrierOf: carriers.clearedCarrierOf,
    registrationNumber: String(r.registration_number),
    grandChampionNumber: String(r.grand_champion_number),
    legsCount: sanitizeNonNeg(r.legs_count, 0),
    cageLocation: String(r.cage_location),
    breederName: String(r.breeder_name),
    ownerName: String(r.owner_name),
    ownershipType: normalizeOwnershipType(r.ownership_type, 'Owned'),
    culled: Number(r.culled) === 1,
    cullKind: r.cull_kind ? normalizeCullKind(String(r.cull_kind)) : undefined,
    cullDateIso: String(r.cull_date_iso || ''),
    cullReason: String(r.cull_reason || ''),
    deceasedDateIso: String(r.deceased_date_iso || ''),
    deathCause: String(r.death_cause || ''),
    soldDateIso: String(r.sold_date_iso || ''),
    salePriceCents: sanitizeNonNeg(r.sale_price_cents, 0),
    purchaseCostCents: sanitizeNonNeg(r.purchase_cost_cents, 0),
    buyerName: String(r.buyer_name || ''),
    forSale:
      Number(r.for_sale) === 1 &&
      status !== 'Sold' &&
      status !== 'Deceased' &&
      status !== 'Archived' &&
      Number(r.archived) !== 1,
    askingPriceCents: sanitizeNonNeg(r.asking_price_cents, 0),
    saleNotes: String(r.sale_notes || ''),
    sireId: String(r.sire_id),
    damId: String(r.dam_id),
    notes: String(r.notes),
    offloadedColdKey: r.offloaded_cold_key ? String(r.offloaded_cold_key) : undefined,
    offloadedAtIso: r.offloaded_at_iso ? String(r.offloaded_at_iso) : undefined,
    deletedAtIso: (r.deleted_at_iso as string) || undefined,
    createdAt: String(r.created_at),
    updatedAt: String(r.updated_at),
  };
  // Fields a newer build wrote stay on the animal instead of being dropped on read.
  const extras = safeParseJson<Record<string, unknown>>(
    r.extra_json || '{}',
    {},
    `animals(${animalLabel}).extra_json`
  );
  return Object.assign(mapped, extractUnknownFields(extras, isKnownAnimalField));
}

export function mapAnimalPhotoRow(
  r: Record<string, unknown>,
  ctx: SqliteRowMapperContext,
  lightweightPhotos?: boolean
): AnimalPhoto {
  return {
    id: String(r.id),
    species: String(r.species),
    animalId: String(r.animal_id),
    isPrimary: Number(r.is_primary) === 1,
    sortOrder: ctx.finiteNum(r.sort_order, 0),
    caption: String(r.caption || ''),
    originalFileName: String(r.original_file_name || ''),
    mimeType: String(r.mime_type || 'image/webp'),
    width: ctx.finiteNonNeg(r.width, 0),
    height: ctx.finiteNonNeg(r.height, 0),
    originalBytes: ctx.finiteNonNeg(r.original_bytes, 0),
    storedBytes: ctx.finiteNonNeg(r.stored_bytes, 0),
    thumbnailDataUrl: String(r.thumbnail_data_url || r.data_url || ''),
    dataUrl: lightweightPhotos ? '' : String(r.data_url || ''),
    createdAt: String(r.created_at),
    updatedAt: String(r.updated_at),
  };
}

export function mapCageRow(r: Record<string, unknown>, ctx: SqliteRowMapperContext): CageLocation {
  const unitType = normalizeHousingUnitType(r.unit_type);
  const feedLotName = r.feed_lot_name ? String(r.feed_lot_name) : '';
  const feedStockRemaining = ctx.finiteNonNeg(r.feed_stock_remaining, 0);
  const feedStockUnit = r.feed_stock_unit ? String(r.feed_stock_unit) : '';
  const dailyRationNote = r.daily_ration_note ? String(r.daily_ration_note) : '';
  const feedLowThreshold = ctx.finiteNonNeg(r.feed_low_threshold, 0);
  const maintenanceIntervalDays = Math.round(ctx.finiteNonNeg(r.maintenance_interval_days, 0));
  const maintenanceTaskLabel = r.maintenance_task_label ? String(r.maintenance_task_label) : '';
  const lastMaintenanceDateIso = r.last_maintenance_date_iso
    ? String(r.last_maintenance_date_iso)
    : '';
  return {
    id: String(r.id),
    species: String(r.species),
    label: String(r.label),
    section: String(r.section),
    capacity: Math.max(1, ctx.finiteNonNeg(r.capacity, 1)),
    notes: String(r.notes),
    ...(unitType ? { unitType } : {}),
    ...(feedLotName ? { feedLotName } : {}),
    ...(feedStockRemaining > 0 ? { feedStockRemaining } : {}),
    ...(feedStockUnit ? { feedStockUnit } : {}),
    ...(dailyRationNote ? { dailyRationNote } : {}),
    ...(feedLowThreshold > 0 ? { feedLowThreshold } : {}),
    ...(maintenanceIntervalDays > 0 ? { maintenanceIntervalDays } : {}),
    ...(maintenanceTaskLabel ? { maintenanceTaskLabel } : {}),
    ...(lastMaintenanceDateIso ? { lastMaintenanceDateIso } : {}),
    createdAt: String(r.created_at),
    updatedAt: String(r.updated_at),
  };
}

export function mapBreedingRow(
  r: Record<string, unknown>,
  ctx: SqliteRowMapperContext
): BreedingRecord {
  return {
    id: String(r.id),
    species: String(r.species),
    sireId: String(r.sire_id),
    damId: String(r.dam_id),
    sireName: String(r.sire_name),
    damName: String(r.dam_name),
    bredDateIso: String(r.bred_date_iso),
    expectedDueDateIso: String(r.expected_due_date_iso),
    actualBirthDateIso: String(r.actual_birth_date_iso),
    projectedCoiPercent: ctx.finiteNonNeg(r.projected_coi_percent, 0),
    liveCount: ctx.finiteNonNeg(r.live_count, 0),
    stillbornCount: ctx.finiteNonNeg(r.stillborn_count, 0),
    fosteredCount: ctx.finiteNum(r.fostered_count, 0),
    weanedCount: ctx.finiteNonNeg(r.weaned_count, 0),
    weanedDateIso: String(r.weaned_date_iso || ''),
    offspringCreated: Number(r.offspring_created) === 1,
    status: normalizeSqliteBreedingStatus(r.status),
    serviceFeeCents: ctx.finiteNonNeg(r.service_fee_cents, 0),
    serviceFeeDirection: normalizeServiceFeeDirection(r.service_fee_direction),
    ultrasoundDateIso: String(r.ultrasound_date_iso || ''),
    ultrasoundResult: normalizeUltrasoundResult(r.ultrasound_result),
    ultrasoundFetalCount: ctx.finiteNonNeg(r.ultrasound_fetal_count, 0),
    ultrasoundProjectedDueIso: String(r.ultrasound_projected_due_iso || ''),
    palpationDateIso: String(r.palpation_date_iso || ''),
    palpationResult: normalizePalpationResult(r.palpation_result),
    litterWeightMilestones: normalizeLitterWeightMilestones(
      ctx.safeArray(
        ctx.safeParseJson(
          r.litter_weight_milestones_json || '[]',
          [],
          `breedings(${String(r.id)}).litter_weight_milestones_json`
        )
      )
    ),
    notes: String(r.notes),
    createdAt: String(r.created_at),
    updatedAt: String(r.updated_at),
  };
}

export function mapCareLogRow(r: Record<string, unknown>, ctx: SqliteRowMapperContext): CareLog {
  const bcsScale = Number(r.body_condition_scale);
  return {
    id: String(r.id),
    species: String(r.species),
    animalId: String(r.animal_id),
    dateIso: String(r.date_iso),
    type: normalizeSqliteCareLogType(r.type),
    title: String(r.title),
    weightGrams: ctx.finiteNonNeg(r.weight_grams, 0),
    showLegEarned: Number(r.show_leg_earned) === 1,
    medicationName: String(r.medication_name || ''),
    dosage: String(r.dosage || ''),
    administrationRoute: String(r.administration_route || ''),
    withdrawalDays: ctx.finiteNonNeg(r.withdrawal_days, 0),
    withdrawalClearDateIso: String(r.withdrawal_clear_date_iso || ''),
    bodyConditionScore: ctx.finiteNonNeg(r.body_condition_score, 0),
    ...(bcsScale === 9 || bcsScale === 5 ? { bodyConditionScale: bcsScale as 5 | 9 } : {}),
    famachaScore: ctx.finiteNonNeg(r.famacha_score, 0),
    fecalEggCount: ctx.finiteNonNeg(r.fecal_egg_count, 0),
    ultrasoundResult: normalizeUltrasoundResult(r.ultrasound_result),
    ultrasoundFetalCount: ctx.finiteNonNeg(r.ultrasound_fetal_count, 0),
    notes: String(r.notes),
    createdAt: String(r.created_at),
    updatedAt: String(r.updated_at),
  };
}

export function mapShowRow(r: Record<string, unknown>, ctx: SqliteRowMapperContext): ShowEvent {
  const parsedEnteredIds = ctx.safeArray<string>(
    ctx.safeParseJson<string[]>(
      r.entered_animal_ids_json || '[]',
      [],
      `shows(${String(r.name || r.id)}).entered_animal_ids_json`
    )
  );
  const parsedResults = normalizeShowResults(
    ctx.safeParseJson<unknown[]>(
      r.results_json || '[]',
      [],
      `shows(${String(r.name || r.id)}).results_json`
    ),
    { dropEmpty: false }
  );
  return {
    id: String(r.id),
    species: String(r.species),
    name: String(r.name),
    location: String(r.location),
    sanctioningBody: String(r.sanctioning_body),
    eventDateIso: String(r.event_date_iso),
    entryDeadlineIso: String(r.entry_deadline_iso),
    enteredAnimalIds: mergeEnteredAnimalIdsWithResults(parsedEnteredIds, parsedResults),
    results: parsedResults.length > 0 ? parsedResults : undefined,
    notes: String(r.notes),
    createdAt: String(r.created_at),
    updatedAt: String(r.updated_at),
  };
}
