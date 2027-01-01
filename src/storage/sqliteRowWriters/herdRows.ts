/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Writes settings, species, animal, photo and cage rows into SQLite.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Upsert writers for the core herd tables with normalized settings and images.
 */

import {
  Database,
  sanitizeSafeRasterImageDataUrl,
  Animal,
  AnimalPhoto,
  WorkspaceSettings,
  CageLocation,
  normalizeBreedScheduleOverrides,
  normalizeCrossbreedSettings,
  normalizeRecordStillbornOffspring,
  normalizeCalendarSyncSettings,
  normalizeCurrencyCode,
  normalizeFeedPurgeWindowDays,
  normalizeIgnoredConflicts,
  normalizeOwnershipType,
  normalizeRufusLevel,
  normalizeTargetWeightCurve,
  normalizeWeatherForecastSettings,
  reconcileCarrierTraitLists,
  SpeciesProfile,
  normalizeCalendarImportSettings,
  sanitizeSpeciesMemo,
} from './shared';
import { saveUnknownFields, extractUnknownFields, isKnownAnimalField, isKnownSettingsField, knownFieldsFromColumns, attachUnknownFields } from './judgeRows';
import { sanitizeRecurringChoreDays } from '../../domain/recurringChoreBackup';

export function upsertSettingsRow(db: Database, s: WorkspaceSettings): void {
  const extraSettings: Record<string, unknown> = {
    workspaceNameOnboarded: s.workspaceNameOnboarded ?? false,
    setupCompletedAt: s.setupCompletedAt ?? undefined,    initialWorkspaceMode: s.initialWorkspaceMode ?? undefined,
    ignoredTaskIds: s.ignoredTaskIds ?? [],
    dismissedTaskGroupKeys: s.dismissedTaskGroupKeys ?? {},
    dismissedMemoAlertSignatures: s.dismissedMemoAlertSignatures ?? {},
    recurringChoreDays: sanitizeRecurringChoreDays(s.recurringChoreDays),
    allSpeciesMemoText: sanitizeSpeciesMemo(s.allSpeciesMemoText ?? ''),
    allSpeciesMemoUpdatedAt: s.allSpeciesMemoUpdatedAt ?? undefined,
    speciesHubBlockOrder: s.speciesHubBlockOrder ?? {},
    speciesHerdView: s.speciesHerdView ?? {},
    pedigreePreviewGenerations: s.pedigreePreviewGenerations ?? undefined,
    includePhotoOnPedigree: s.includePhotoOnPedigree ?? false,
    breederLogoDataUrl: s.breederLogoDataUrl
      ? sanitizeSafeRasterImageDataUrl(s.breederLogoDataUrl) || undefined
      : undefined,
    breederEmail: s.breederEmail?.trim() || undefined,
    breederPhone: s.breederPhone?.trim() || undefined,
    breederAddress: s.breederAddress?.trim() || undefined,
    breederLocation: s.breederLocation?.trim() || undefined,
    breederZip: s.breederZip?.trim() || undefined,
    breederCountry: s.breederCountry?.trim() || undefined,
    breederWebsite: s.breederWebsite?.trim() || undefined,
    showcaseTagline: s.showcaseTagline?.trim() || undefined,
    calendarSync: s.calendarSync ? normalizeCalendarSyncSettings(s.calendarSync) : undefined,
    calendarImport: s.calendarImport
      ? normalizeCalendarImportSettings(s.calendarImport)
      : undefined,
    weatherForecast: s.weatherForecast
      ? normalizeWeatherForecastSettings(s.weatherForecast)
      : undefined,
    lastBackupMeta: s.lastBackupMeta ?? undefined,
    lastRestoreMeta: s.lastRestoreMeta ?? undefined,
    backupReminderSnoozedUntilMs: s.backupReminderSnoozedUntilMs ?? undefined,
    autoOffloadRetiredToOpfs: Boolean(s.autoOffloadRetiredToOpfs),
    feedTagPurgeWindowDays: normalizeFeedPurgeWindowDays(s.feedTagPurgeWindowDays, 60),
    enableJudgeNotebook: Boolean(s.enableJudgeNotebook),
    showShowBreederTerms: s.showShowBreederTerms !== false,
  };
  // Fields a newer build wrote stay in the extra JSON instead of being dropped on save.
  Object.assign(extraSettings, extractUnknownFields(s, isKnownSettingsField));
  const extraJson = JSON.stringify(extraSettings);
  db.run(
    `INSERT OR REPLACE INTO workspace_settings
     (id, workspace_name, breeder_name, preferred_unit, currency_code, default_species, pinned_landing_species, default_generations, theme_mode, custom_colors_json, image_optimization_preset, extra_settings_json, updated_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [
      s.id || 'workspace_settings',
      s.workspaceName,
      s.breederName,
      s.preferredUnit,
      normalizeCurrencyCode(s.currencyCode, 'USD'),
      s.defaultSpecies,
      s.pinnedLandingSpecies,
      s.defaultGenerations,
      s.themeMode,
      JSON.stringify(s.customColors || {}),
      s.imageOptimizationPreset || 'balanced',
      extraJson,
      s.updatedAt,
    ]
  );
}

export function upsertSpeciesRow(db: Database, sp: SpeciesProfile): void {
  db.run(
    `INSERT OR REPLACE INTO species_profiles
     (id, name, sort_order, default_animal_prefix, preferred_unit, memo_text, memo_updated_at, gestation_days, rebreed_days_after_birth, wean_days_after_birth, maturity_days, junior_age_months, birth_event_label, male_label, female_label, offspring_label, example_breeds_json, milestones_json, breed_overrides_json, target_weight_curve_json, crossbreed_json, ear_number_uniqueness, record_stillborn_offspring, created_at, updated_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [
      sp.id,
      sp.name,
      sp.sortOrder ?? 0,
      sp.defaultAnimalPrefix || '',
      sp.preferredUnit || '',
      sanitizeSpeciesMemo(sp.memoText ?? ''),
      String(sp.memoUpdatedAt || ''),
      sp.gestationDays,
      sp.rebreedDaysAfterBirth,
      sp.weanDaysAfterBirth,
      sp.maturityDays && sp.maturityDays > 0 ? Math.round(sp.maturityDays) : 0,
      // The ARBA junior age drives the Kit-to-Junior promotion, so a restore must keep it.
      sp.juniorAgeMonths && sp.juniorAgeMonths > 0 ? Math.round(sp.juniorAgeMonths) : 0,
      sp.birthEventLabel,
      sp.maleLabel,
      sp.femaleLabel,
      sp.offspringLabel,
      JSON.stringify(sp.exampleBreeds),
      JSON.stringify(sp.milestones),
      JSON.stringify(normalizeBreedScheduleOverrides(sp.breedOverrides)),
      JSON.stringify(normalizeTargetWeightCurve(sp.targetWeightCurve)),
      JSON.stringify(normalizeCrossbreedSettings(sp.crossbreed)),
      sp.earNumberUniqueness || 'Sex',
      normalizeRecordStillbornOffspring(sp.recordStillbornOffspring) ? 1 : 0,
      sp.createdAt,
      sp.updatedAt,
    ]
  );
  saveUnknownFields(db, 'species_profiles', sp);
}

export function upsertAnimalRow(db: Database, a: Animal): void {
  const carriers = reconcileCarrierTraitLists(
    a.suspectedCarrierOf,
    a.confirmedCarrierOf,
    a.clearedCarrierOf
  );
  db.run(
    `INSERT OR REPLACE INTO animals
     (id, tattoo, name, species, breed, variety, sex, status, archived, needs_attention, ignored_conflicts_json, needs_fix_later, birth_date_iso, weaned_date_iso, weight_grams, genotype_json, genotype_raw, rufus_level, suspected_carrier_of_json, confirmed_carrier_of_json, cleared_carrier_of_json, registration_number, grand_champion_number, legs_count, cage_location, breeder_name, owner_name, ownership_type, culled, cull_kind, cull_date_iso, cull_reason, deceased_date_iso, death_cause, sold_date_iso, sale_price_cents, purchase_cost_cents, buyer_name, for_sale, asking_price_cents, sale_notes, sire_id, dam_id, notes, offloaded_cold_key, offloaded_at_iso, deleted_at_iso, extra_json, created_at, updated_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [
      a.id,
      a.tattoo,
      a.name,
      a.species,
      a.breed,
      a.variety,
      a.sex,
      a.status,
      a.archived ? 1 : 0,
      a.needsAttention ? 1 : 0,
      JSON.stringify(normalizeIgnoredConflicts(a.ignoredConflicts)),
      a.needsFixLater ? 1 : 0,
      a.birthDateIso,
      a.weanedDateIso || '',
      a.weightGrams,
      JSON.stringify(a.genotype),
      a.genotypeRaw,
      normalizeRufusLevel(a.rufusLevel),
      JSON.stringify(carriers.suspectedCarrierOf),
      JSON.stringify(carriers.confirmedCarrierOf),
      JSON.stringify(carriers.clearedCarrierOf),
      a.registrationNumber,
      a.grandChampionNumber,
      a.legsCount,
      a.cageLocation,
      a.breederName,
      a.ownerName,
      normalizeOwnershipType(a.ownershipType, 'Owned'),
      a.culled ? 1 : 0,
      a.cullKind || '',
      a.cullDateIso || '',
      a.cullReason || '',
      a.deceasedDateIso || '',
      a.deathCause || '',
      a.soldDateIso || '',
      a.salePriceCents && a.salePriceCents > 0 ? Math.round(a.salePriceCents) : 0,
      a.purchaseCostCents && a.purchaseCostCents > 0 ? Math.round(a.purchaseCostCents) : 0,
      a.buyerName || '',
      a.forSale &&
      a.status !== 'Sold' &&
      a.status !== 'Deceased' &&
      a.status !== 'Archived' &&
      !a.archived
        ? 1
        : 0,
      a.askingPriceCents && a.askingPriceCents > 0 ? Math.round(a.askingPriceCents) : 0,
      a.saleNotes || '',
      a.sireId,
      a.damId,
      a.notes,
      a.offloadedColdKey || '',
      a.offloadedAtIso || '',
      a.deletedAtIso || '',
      JSON.stringify(extractUnknownFields(a, isKnownAnimalField)),
      a.createdAt,
      a.updatedAt,
    ]
  );
}

export function upsertAnimalPhotoRow(db: Database, p: AnimalPhoto): void {
  let resolvedDataUrl = p.dataUrl;
  let resolvedThumbnail = p.thumbnailDataUrl;
  if (!resolvedDataUrl || !resolvedThumbnail) {
    // A caption-only edit copies the snapshot photo, whose preview the shared budget trimmed, so an
    // empty incoming value must keep the stored one instead of wiping it.
    const stmt = db.prepare('SELECT data_url, thumbnail_data_url FROM animal_photos WHERE id = ? LIMIT 1');
    try {
      stmt.bind([p.id]);
      if (stmt.step()) {
        const existing = stmt.getAsObject() as { data_url?: unknown; thumbnail_data_url?: unknown };
        if (!resolvedDataUrl) resolvedDataUrl = String(existing.data_url || '');
        if (!resolvedThumbnail) resolvedThumbnail = String(existing.thumbnail_data_url || '');
      }
    } finally {
      stmt.free();
    }
  }
  db.run(
    `INSERT OR REPLACE INTO animal_photos
     (id, species, animal_id, is_primary, sort_order, caption, original_file_name, mime_type, width, height, original_bytes, stored_bytes, thumbnail_data_url, data_url, created_at, updated_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [
      p.id,
      p.species,
      p.animalId,
      p.isPrimary ? 1 : 0,
      p.sortOrder,
      p.caption,
      p.originalFileName,
      p.mimeType,
      p.width,
      p.height,
      p.originalBytes,
      p.storedBytes,
      resolvedThumbnail,
      resolvedDataUrl,
      p.createdAt,
      p.updatedAt,
    ]
  );
  saveUnknownFields(db, 'animal_photos', p);
}

export function upsertCageRow(db: Database, c: CageLocation): void {
  db.run(
    `INSERT OR REPLACE INTO cages
     (id, species, label, section, capacity, notes, unit_type, feed_lot_name, feed_stock_remaining, feed_stock_unit, daily_ration_note, feed_low_threshold, maintenance_interval_days, maintenance_task_label, last_maintenance_date_iso, created_at, updated_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [
      c.id,
      c.species,
      c.label,
      c.section,
      c.capacity,
      c.notes,
      c.unitType || '',
      c.feedLotName || '',
      Number.isFinite(Number(c.feedStockRemaining)) && Number(c.feedStockRemaining) > 0
        ? Number(c.feedStockRemaining)
        : 0,
      c.feedStockUnit || '',
      c.dailyRationNote || '',
      Number.isFinite(Number(c.feedLowThreshold)) && Number(c.feedLowThreshold) > 0
        ? Number(c.feedLowThreshold)
        : 0,
      Number.isFinite(Number(c.maintenanceIntervalDays)) && Number(c.maintenanceIntervalDays) > 0
        ? Math.round(Number(c.maintenanceIntervalDays))
        : 0,
      c.maintenanceTaskLabel || '',
      c.lastMaintenanceDateIso || '',
      c.createdAt,
      c.updatedAt,
    ]
  );
  saveUnknownFields(db, 'cages', c);
}

