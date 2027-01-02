/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * Honest behaviour tests for `src/storage/sqliteRowMappers.ts`: every mapper is driven with a rich
 * row and with a sparse or malformed row, so both the sanitised values and the fallbacks are real.
 */
import { describe, expect, it } from 'vitest';
import {
  createSqliteRowMapperContext,
  mapAnimalPhotoRow,
  mapAnimalReservationRow,
  mapBreedingRow,
  mapCageRow,
  mapCareLogRow,
  mapClientContactRow,
  mapFeedAllocationRow,
  mapFeedBatchRow,
  mapJournalEntryRow,
  mapJudgeAssignmentRow,
  mapJudgeClubRow,
  mapJudgeExpenseRow,
  mapLedgerEntryRow,
  mapMileageLogRow,
  mapProcessingLogRow,
  mapSettingsRow,
  mapShowRow,
  mapSpeciesProfileRow,
  mapSqliteAnimalRow,
  mapTaskRow,
  mapWaitlistEntryRow,
  mapWoolHarvestRow,
  mapYouthProjectBookRow,
  type SafeParseSqliteJsonFn,
} from '../sqliteRowMappers';

const VALID_PHOTO = 'data:image/png;base64,AQID';

interface ParseCall {
  raw: unknown;
  fallback: unknown;
  contextLabel: string;
}

function makeHarness() {
  const calls: ParseCall[] = [];
  const safeParseJson: SafeParseSqliteJsonFn = <T,>(
    raw: unknown,
    fallback: T,
    contextLabel: string
  ): T => {
    calls.push({ raw, fallback, contextLabel });
    if (raw === null || raw === undefined || raw === '') return fallback;
    try {
      const parsed = JSON.parse(String(raw));
      return parsed === null || parsed === undefined ? fallback : (parsed as T);
    } catch {
      return fallback;
    }
  };
  const ctx = createSqliteRowMapperContext(safeParseJson);
  return { calls, safeParseJson, ctx };
}

describe('sqlite row mapper context helpers', () => {
  it('returns fallbacks and counts every sanitised number', () => {
    const { ctx } = makeHarness();

    expect(ctx.finiteNum(null, 7)).toBe(7);
    expect(ctx.finiteNum(undefined, 7)).toBe(7);
    expect(ctx.finiteNum('', 7)).toBe(7);
    expect(ctx.finiteNum('12.5', 0)).toBe(12.5);
    expect(ctx.finiteNum('not-a-number', 9)).toBe(9);
    expect(ctx.getSanitizedNumericCount()).toBe(1);

    expect(ctx.finiteNonNeg(-3, 5)).toBe(5);
    expect(ctx.finiteNonNeg('bad')).toBe(0);
    expect(ctx.finiteNonNeg('4')).toBe(4);
    expect(ctx.finiteNonNeg('', 2)).toBe(2);
    expect(ctx.getSanitizedNumericCount()).toBe(3);

    expect(ctx.safeArray([1, 2])).toEqual([1, 2]);
    expect(ctx.safeArray('not-an-array')).toEqual([]);
    expect(ctx.safeArray(null)).toEqual([]);
  });
});

describe('mapSettingsRow', () => {
  it('reads every stored field and every nested extra setting', () => {
    const { ctx } = makeHarness();
    const row: Record<string, unknown> = {
      id: 'settings-1',
      workspace_name: 'Oak Farm',
      breeder_name: 'Sample Owner',
      preferred_unit: 'kg',
      currency_code: 'eur',
      default_species: 'Goat',
      pinned_landing_species: 'Rabbit',
      default_generations: '6',
      theme_mode: 'dark',
      custom_colors_json: '{"lightPrimary":"#112233"}',
      image_optimization_preset: 'high_detail',
      updated_at: '2026-05-01T00:00:00.000Z',
      extra_settings_json: JSON.stringify({
        pedigreePreviewGenerations: 7,
        showHomeSummaryGrid: false,
        workspaceNameOnboarded: true,
        setupCompletedAt: '  2026-05-01  ',
        initialWorkspaceMode: 'import',
        ignoredTaskIds: ['task-1', 'task-2'],
        dismissedTaskGroupKeys: { births: '2026-05-01' },
        dismissedMemoAlertSignatures: { memo: 'sig' },
        speciesHubBlockOrder: { herd: ['a'] },
        includePhotoOnPedigree: true,
        breederLogoDataUrl: VALID_PHOTO,
        breederEmail: '  owner@example.com  ',
        breederPhone: '  555-0100  ',
        breederAddress: '  1 Farm Road  ',
        breederLocation: '  Sample State  ',
        breederZip: '  00000  ',
        breederCountry: '  USA  ',
        breederWebsite: '  https://example.com  ',
        showcaseTagline: '  Best rabbits  ',
        calendarSync: { enabled: true },
        calendarImport: { enabled: true },
        weatherForecast: { provider: 'open-meteo' },
        barnTemperatureLogs: [
          { date: '2026-07-04', minTemp: 68, maxTemp: 92.5, unit: '°F', note: 'Hot afternoon' },
        ],
        barnTemperatureAlertThresholds: { unit: '°F', highTemp: 85, lowTemp: 32 },
        lastBackupMeta: { at: '2026-01-01' },
        lastRestoreMeta: { at: '2026-02-01' },
        backupReminderSnoozedUntilMs: 12345,
        autoOffloadRetiredToOpfs: true,
        feedTagPurgeWindowDays: 30,
        enableJudgeNotebook: true,
        showShowBreederTerms: false,
      }),
    };

    const mapped = mapSettingsRow(row, ctx);
    expect(mapped.id).toBe('settings-1');
    expect(mapped.workspaceName).toBe('Oak Farm');
    expect(mapped.breederName).toBe('Sample Owner');
    expect(mapped.preferredUnit).toBe('kg');
    expect(mapped.currencyCode).toBe('EUR');
    expect(mapped.defaultSpecies).toBe('Goat');
    expect(mapped.pinnedLandingSpecies).toBe('Rabbit');
    expect(mapped.defaultGenerations).toBe(6);
    expect(mapped.pedigreePreviewGenerations).toBe(7);
    expect(mapped.themeMode).toBe('dark');
    expect(mapped.customColors).toEqual({ lightPrimary: '#112233' });
    expect(mapped.imageOptimizationPreset).toBe('high_detail');
    expect(mapped.workspaceNameOnboarded).toBe(true);
    expect(mapped.setupCompletedAt).toBe('2026-05-01');
    expect(mapped.initialWorkspaceMode).toBe('import');
    expect(mapped.ignoredTaskIds).toEqual(['task-1', 'task-2']);
    expect(mapped.dismissedTaskGroupKeys).toEqual({ births: '2026-05-01' });
    expect(mapped.dismissedMemoAlertSignatures).toEqual({ memo: 'sig' });
    expect(mapped.speciesHubBlockOrder).toEqual({ herd: ['a'] });
    expect(mapped.includePhotoOnPedigree).toBe(true);
    expect(mapped.breederLogoDataUrl).toBe(VALID_PHOTO);
    expect(mapped.breederEmail).toBe('owner@example.com');
    expect(mapped.breederPhone).toBe('555-0100');
    expect(mapped.breederAddress).toBe('1 Farm Road');
    expect(mapped.breederLocation).toBe('Sample State');
    expect(mapped.breederZip).toBe('00000');
    expect(mapped.breederCountry).toBe('USA');
    expect(mapped.breederWebsite).toBe('https://example.com');
    expect(mapped.showcaseTagline).toBe('Best rabbits');
    expect(mapped.lastBackupMeta).toEqual({ at: '2026-01-01' });
    expect(mapped.lastRestoreMeta).toEqual({ at: '2026-02-01' });
    expect(mapped.backupReminderSnoozedUntilMs).toBe(12345);
    expect(mapped.autoOffloadRetiredToOpfs).toBe(true);
    expect(mapped.feedTagPurgeWindowDays).toBe(30);
    expect(mapped.enableJudgeNotebook).toBe(true);
    expect(mapped.showShowBreederTerms).toBe(false);
    expect(mapped.barnTemperatureLogs).toEqual([
      { date: '2026-07-04', minTemp: 68, maxTemp: 92.5, unit: '°F', note: 'Hot afternoon' },
    ]);
    expect(mapped.barnTemperatureAlertThresholds).toEqual({ unit: '°F', highTemp: 85, lowTemp: 32 });
    expect(mapped.updatedAt).toBe('2026-05-01T00:00:00.000Z');
  });

  it('falls back to the defaults when the row has no extra settings', () => {
    const { ctx } = makeHarness();
    const mapped = mapSettingsRow(
      {
        id: 'settings-2',
        workspace_name: 'Empty Farm',
        breeder_name: '',
        preferred_unit: 'bogus',
        currency_code: 'zz',
        default_species: '',
        pinned_landing_species: null,
        default_generations: '9',
        theme_mode: 'light',
        custom_colors_json: '',
        image_optimization_preset: 'bogus',
        updated_at: '',
      },
      ctx
    );

    expect(mapped.defaultSpecies).toBe('Rabbit');
    expect(mapped.pinnedLandingSpecies).toBe('');
    expect(mapped.defaultGenerations).toBe(3);
    expect(mapped.pedigreePreviewGenerations).toBeUndefined();
    expect(mapped.preferredUnit).toBe('lbs_oz');
    expect(mapped.currencyCode).toBe('USD');
    expect(mapped.themeMode).toBe('light');
    expect(mapped.customColors).toBeUndefined();
    expect(mapped.imageOptimizationPreset).toBe('balanced');
    expect(mapped.workspaceNameOnboarded).toBe(false);
    expect(mapped.setupCompletedAt).toBeUndefined();
    expect(mapped.initialWorkspaceMode).toBeUndefined();
    expect(mapped.ignoredTaskIds).toEqual([]);
    expect(mapped.dismissedTaskGroupKeys).toEqual({});
    expect(mapped.dismissedMemoAlertSignatures).toEqual({});
    expect(mapped.speciesHubBlockOrder).toEqual({});
    expect(mapped.includePhotoOnPedigree).toBe(false);
    expect(mapped.breederLogoDataUrl).toBeUndefined();
    expect(mapped.breederEmail).toBeUndefined();
    expect(mapped.breederPhone).toBeUndefined();
    expect(mapped.breederAddress).toBeUndefined();
    expect(mapped.breederLocation).toBeUndefined();
    expect(mapped.breederZip).toBeUndefined();
    expect(mapped.breederCountry).toBeUndefined();
    expect(mapped.breederWebsite).toBeUndefined();
    expect(mapped.showcaseTagline).toBeUndefined();
    expect(mapped.calendarImport).toBeUndefined();
    expect(mapped.lastBackupMeta).toBeUndefined();
    expect(mapped.lastRestoreMeta).toBeUndefined();
    expect(mapped.backupReminderSnoozedUntilMs).toBeUndefined();
    expect(mapped.showShowBreederTerms).toBe(true);
    expect(mapped.updatedAt).not.toBe('');
  });

  it('rejects malformed extra settings and keeps the safe defaults', () => {
    const { ctx } = makeHarness();
    const mapped = mapSettingsRow(
      {
        id: 'settings-3',
        workspace_name: 'Odd Farm',
        breeder_name: 'Sample Owner',
        preferred_unit: 'lbs',
        currency_code: 'gbp',
        default_species: 'Sheep',
        pinned_landing_species: '',
        default_generations: '5',
        theme_mode: 'other',
        custom_colors_json: '{"lightPrimary":"#445566"}',
        image_optimization_preset: 'compact',
        updated_at: '2026-06-01T00:00:00.000Z',
        extra_settings_json: JSON.stringify({
          pedigreePreviewGenerations: 2,
          showHomeSummaryGrid: 'yes',
          workspaceNameOnboarded: 1,
          setupCompletedAt: '   ',
          initialWorkspaceMode: 'sample',
          dismissedTaskGroupKeys: 'not-an-object',
          dismissedMemoAlertSignatures: null,
          speciesHubBlockOrder: null,
          breederLogoDataUrl: 'not-an-image',
          breederEmail: '   ',
          breederPhone: 42,
          breederAddress: '',
          breederLocation: null,
          breederZip: '   ',
          breederCountry: 3,
          breederWebsite: '',
          showcaseTagline: '   ',
          lastBackupMeta: 'text',
          lastRestoreMeta: null,
          backupReminderSnoozedUntilMs: 'soon',
          feedTagPurgeWindowDays: 45,
          showShowBreederTerms: true,
        }),
      },
      ctx
    );

    expect(mapped.pedigreePreviewGenerations).toBeUndefined();
    expect(mapped.workspaceNameOnboarded).toBe(false);
    expect(mapped.setupCompletedAt).toBeUndefined();
    expect(mapped.initialWorkspaceMode).toBe('sample');
    expect(mapped.dismissedTaskGroupKeys).toEqual({});
    expect(mapped.dismissedMemoAlertSignatures).toEqual({});
    expect(mapped.speciesHubBlockOrder).toEqual({});
    expect(mapped.breederLogoDataUrl).toBeUndefined();
    expect(mapped.breederEmail).toBeUndefined();
    expect(mapped.breederPhone).toBeUndefined();
    expect(mapped.breederAddress).toBeUndefined();
    expect(mapped.breederLocation).toBeUndefined();
    expect(mapped.breederZip).toBeUndefined();
    expect(mapped.breederCountry).toBeUndefined();
    expect(mapped.breederWebsite).toBeUndefined();
    expect(mapped.showcaseTagline).toBeUndefined();
    expect(mapped.lastBackupMeta).toBeUndefined();
    expect(mapped.lastRestoreMeta).toBeUndefined();
    expect(mapped.backupReminderSnoozedUntilMs).toBeUndefined();
    expect(mapped.feedTagPurgeWindowDays).toBe(60);
    expect(mapped.showShowBreederTerms).toBe(true);
    expect(mapped.imageOptimizationPreset).toBe('compact');
    expect(mapped.currencyCode).toBe('GBP');
  });
});

describe('mapSpeciesProfileRow', () => {
  it('reads the full profile and its JSON collections', () => {
    const { ctx } = makeHarness();
    const mapped = mapSpeciesProfileRow(
      {
        id: 'sp-1',
        name: 'Goat',
        sort_order: '2',
        default_animal_prefix: 'G',
        preferred_unit: 'lbs',
        memo_text: '  dairy line  ',
        memo_updated_at: '2026-01-01',
        gestation_days: '150',
        rebreed_days_after_birth: '60',
        wean_days_after_birth: '90',
        maturity_days: '365',
        junior_age_months: '6',
        birth_event_label: 'Kidding',
        male_label: 'Buck',
        female_label: 'Doe',
        offspring_label: 'Kid',
        example_breeds_json: '["Nigerian Dwarf"]',
        milestones_json: '[]',
        breed_overrides_json: '[]',
        target_weight_curve_json: '[]',
        crossbreed_json: '{}',
        ear_number_uniqueness: 'Always Allowed',
        record_stillborn_offspring: true,
        created_at: '2026-01-01',
        updated_at: '2026-01-02',
      },
      4,
      ctx
    );

    expect(mapped.id).toBe('sp-1');
    expect(mapped.name).toBe('Goat');
    expect(mapped.sortOrder).toBe(2);
    expect(mapped.defaultAnimalPrefix).toBe('G');
    expect(mapped.preferredUnit).toBe('lbs');
    expect(mapped.gestationDays).toBe(150);
    expect(mapped.rebreedDaysAfterBirth).toBe(60);
    expect(mapped.weanDaysAfterBirth).toBe(90);
    expect(mapped.maturityDays).toBe(365);
    expect(mapped.juniorAgeMonths).toBe(6);
    expect(mapped.exampleBreeds).toEqual(['Nigerian Dwarf']);
    expect(mapped.milestones).toEqual([]);
    expect(mapped.breedOverrides).toEqual([]);
    expect(mapped.targetWeightCurve).toEqual([]);
    expect(mapped.earNumberUniqueness).toBe('Always Allowed');
    expect(mapped.recordStillbornOffspring).toBe(true);
  });

  it('falls back when the optional profile fields are missing or invalid', () => {
    const { ctx } = makeHarness();
    const mapped = mapSpeciesProfileRow(
      {
        id: 'sp-2',
        name: 'Sheep',
        preferred_unit: 'stones',
        maturity_days: '0',
        junior_age_months: '-2',
        birth_event_label: 'Lambing',
        male_label: 'Ram',
        female_label: 'Ewe',
        offspring_label: 'Lamb',
        created_at: '2026-01-01',
        updated_at: '2026-01-02',
      },
      9,
      ctx
    );

    expect(mapped.sortOrder).toBe(9);
    expect(mapped.defaultAnimalPrefix).toBe('');
    expect(mapped.preferredUnit).toBeUndefined();
    expect(mapped.memoText).toBe('');
    expect(mapped.memoUpdatedAt).toBe('');
    expect(mapped.gestationDays).toBe(31);
    expect(mapped.rebreedDaysAfterBirth).toBe(28);
    expect(mapped.weanDaysAfterBirth).toBe(42);
    expect(mapped.maturityDays).toBeUndefined();
    expect(mapped.juniorAgeMonths).toBeUndefined();
    expect(mapped.exampleBreeds).toEqual([]);
    expect(mapped.milestones).toEqual([]);
    expect(mapped.breedOverrides).toEqual([]);
    expect(mapped.targetWeightCurve).toEqual([]);
  });
});

describe('mapSqliteAnimalRow', () => {
  it('uses its own sanitizers and records the fallback label without a name or id', () => {
    const { calls, safeParseJson } = makeHarness();
    const mapped = mapSqliteAnimalRow(
      {
        tattoo: 'T1',
        species: 'Rabbit',
        breed: 'Mini Rex',
        variety: '',
        sex: 'Female',
        status: 'Active',
        birth_date_iso: '2026-01-01',
        weight_grams: 'bad',
        legs_count: '3',
        genotype_json: '{"not":"an array"}',
        notes: 'n',
      },
      safeParseJson
    );

    expect(mapped.weightGrams).toBe(0);
    expect(mapped.legsCount).toBe(3);
    expect(mapped.genotype).toEqual([]);
    expect(mapped.sex).toBe('Female');
    expect(calls[0]?.contextLabel).toBe('animals(unknown).suspected_carrier_of_json');
    expect(calls.some((c) => c.contextLabel === 'animals(unknown).genotype_json')).toBe(true);
  });

  it('reads the optional animal fields, cull kind and offload stamps', () => {
    const { calls, safeParseJson } = makeHarness();
    const mapped = mapSqliteAnimalRow(
      {
        id: 'a-1',
        tattoo: 'T2',
        name: '',
        species: 'Rabbit',
        breed: 'Mini Rex',
        variety: 'Castor',
        sex: 'Male',
        status: 'Sold',
        archived: 0,
        needs_attention: 1,
        needs_fix_later: 1,
        weaned_date_iso: '2026-03-01',
        weight_grams: '12',
        legs_count: '2',
        culled: 1,
        cull_kind: 'hard',
        for_sale: 1,
        offloaded_cold_key: 'cold/key',
        offloaded_at_iso: '2026-04-01',
        deleted_at_iso: '2026-04-02T10:20:30.000Z',
        genotype_json: '["A","a"]',
        suspected_carrier_of_json: '[]',
        confirmed_carrier_of_json: '[]',
        cleared_carrier_of_json: '[]',
      },
      safeParseJson
    );

    expect(mapped.id).toBe('a-1');
    expect(mapped.needsAttention).toBe(true);
    expect(mapped.needsFixLater).toBe(true);
    expect(mapped.weanedDateIso).toBe('2026-03-01');
    expect(mapped.weightGrams).toBe(12);
    expect(mapped.culled).toBe(true);
    expect(mapped.cullKind).toBe('Hard');
    expect(mapped.forSale).toBe(false);
    expect(mapped.offloadedColdKey).toBe('cold/key');
    expect(mapped.offloadedAtIso).toBe('2026-04-01');
    expect(mapped.deletedAtIso).toBe('2026-04-02T10:20:30.000Z');
    expect(mapped.genotype).toEqual(['A', 'a']);
    expect(calls[0]?.contextLabel).toBe('animals(a-1).suspected_carrier_of_json');
  });

  it('only offers an animal for sale when it is not sold, deceased, archived or archived-flagged', () => {
    const { safeParseJson } = makeHarness();
    const base: Record<string, unknown> = {
      id: 'a-2',
      name: 'Sale',
      species: 'Rabbit',
      for_sale: 1,
      archived: 0,
    };

    const baseMapped = mapSqliteAnimalRow({ ...base, status: 'Active' }, safeParseJson);
    expect(baseMapped.forSale).toBe(true);
    const sold = mapSqliteAnimalRow({ ...base, status: 'Sold' }, safeParseJson);
    expect(sold.forSale).toBe(false);
    const deceased = mapSqliteAnimalRow({ ...base, status: 'Deceased' }, safeParseJson);
    expect(deceased.forSale).toBe(false);
    const archivedStatus = mapSqliteAnimalRow({ ...base, status: 'Archived' }, safeParseJson);
    expect(archivedStatus.forSale).toBe(false);
    const archivedFlag = mapSqliteAnimalRow({ ...base, status: 'Active', archived: 1 }, safeParseJson);
    expect(archivedFlag.forSale).toBe(false);
  });

  it('defaults the animal sanitizer when a negative or non-finite value arrives', () => {
    const { safeParseJson } = makeHarness();
    const mapped = mapSqliteAnimalRow(
      {
        id: 'a-3',
        name: 'Negative',
        species: 'Rabbit',
        weight_grams: '-4',
        legs_count: 'not-a-number',
        sale_price_cents: '-1',
        purchase_cost_cents: 'bad',
        asking_price_cents: '-9',
      },
      safeParseJson
    );

    expect(mapped.weightGrams).toBe(0);
    expect(mapped.legsCount).toBe(0);
    expect(mapped.salePriceCents).toBe(0);
    expect(mapped.purchaseCostCents).toBe(0);
    expect(mapped.askingPriceCents).toBe(0);
  });
});

describe('mapAnimalPhotoRow', () => {
  it('keeps the stored facts for a full row and falls back for a sparse one', () => {
    const { ctx } = makeHarness();
    const full = mapAnimalPhotoRow(
      {
        id: 'p-1',
        species: 'Rabbit',
        animal_id: 'a-1',
        is_primary: 1,
        sort_order: '2',
        caption: 'front',
        original_file_name: 'front.jpg',
        mime_type: 'image/jpeg',
        width: '640',
        height: '480',
        original_bytes: '1000',
        stored_bytes: '500',
        thumbnail_data_url: 'thumb',
        data_url: 'data',
        created_at: '2026-01-01',
        updated_at: '2026-01-02',
      },
      ctx
    );
    expect(full.isPrimary).toBe(true);
    expect(full.sortOrder).toBe(2);
    expect(full.originalFileName).toBe('front.jpg');
    expect(full.mimeType).toBe('image/jpeg');
    expect(full.thumbnailDataUrl).toBe('thumb');
    expect(full.dataUrl).toBe('data');

    const sparse = mapAnimalPhotoRow(
      { id: 'p-2', species: 'Rabbit', animal_id: 'a-1', data_url: 'only-data' },
      ctx,
      true
    );
    expect(sparse.originalFileName).toBe('');
    expect(sparse.mimeType).toBe('image/webp');
    expect(sparse.thumbnailDataUrl).toBe('only-data');
    expect(sparse.dataUrl).toBe('');
  });
});

describe('mapCageRow', () => {
  it('keeps every optional feed and maintenance field and omits them when absent', () => {
    const { ctx } = makeHarness();
    const full = mapCageRow(
      {
        id: 'c-1',
        species: 'Rabbit',
        label: 'Hutch 1',
        section: 'Barn',
        capacity: '4',
        notes: 'quiet',
        unit_type: 'pen',
        feed_lot_name: 'Lot A',
        feed_stock_remaining: '12',
        feed_stock_unit: 'lbs',
        daily_ration_note: 'half cup',
        feed_low_threshold: '3',
        maintenance_interval_days: '14.6',
        maintenance_task_label: 'Clean',
        last_maintenance_date_iso: '2026-01-01',
        created_at: '2026-01-01',
        updated_at: '2026-01-02',
      },
      ctx
    );
    expect(full.unitType).toBe('pen');
    expect(full.feedLotName).toBe('Lot A');
    expect(full.feedStockRemaining).toBe(12);
    expect(full.feedStockUnit).toBe('lbs');
    expect(full.dailyRationNote).toBe('half cup');
    expect(full.feedLowThreshold).toBe(3);
    expect(full.maintenanceIntervalDays).toBe(15);
    expect(full.maintenanceTaskLabel).toBe('Clean');
    expect(full.lastMaintenanceDateIso).toBe('2026-01-01');

    const sparse = mapCageRow(
      { id: 'c-2', species: 'Rabbit', label: 'Empty', section: 'Barn', capacity: 'bogus' },
      ctx
    );
    expect(sparse.capacity).toBe(1);
    expect(sparse.unitType).toBeUndefined();
    expect(sparse.feedLotName).toBeUndefined();
    expect(sparse.feedStockRemaining).toBeUndefined();
    expect(sparse.feedStockUnit).toBeUndefined();
    expect(sparse.dailyRationNote).toBeUndefined();
    expect(sparse.feedLowThreshold).toBeUndefined();
    expect(sparse.maintenanceIntervalDays).toBeUndefined();
    expect(sparse.maintenanceTaskLabel).toBeUndefined();
    expect(sparse.lastMaintenanceDateIso).toBeUndefined();
  });
});

describe('mapBreedingRow', () => {
  it('reads the full breeding row and falls back on unknown statuses', () => {
    const { ctx } = makeHarness();
    const full = mapBreedingRow(
      {
        id: 'b-1',
        species: 'Rabbit',
        sire_id: 's',
        dam_id: 'd',
        sire_name: 'Sire',
        dam_name: 'Dam',
        bred_date_iso: '2026-01-01',
        expected_due_date_iso: '2026-02-01',
        actual_birth_date_iso: '2026-02-02',
        projected_coi_percent: '6.5',
        live_count: '4',
        stillborn_count: '0',
        fostered_count: '1',
        weaned_count: '3',
        weaned_date_iso: '2026-03-01',
        offspring_created: 1,
        status: 'Bred',
        service_fee_cents: '2500',
        service_fee_direction: 'paid',
        ultrasound_date_iso: '2026-01-20',
        ultrasound_result: 'Positive',
        ultrasound_fetal_count: '4',
        ultrasound_projected_due_iso: '2026-02-01',
        palpation_date_iso: '2026-01-15',
        palpation_result: 'Probably pregnant',
        litter_weight_milestones_json: '[]',
        notes: 'good',
        created_at: '2026-01-01',
        updated_at: '2026-01-02',
      },
      ctx
    );
    expect(full.status).toBe('Bred');
    expect(full.serviceFeeDirection).toBe('paid');
    expect(full.ultrasoundResult).toBe('Positive');
    expect(full.palpationResult).toBe('Probably pregnant');
    expect(full.litterWeightMilestones).toEqual([]);

    const invalid = mapBreedingRow({ id: 'b-2', species: 'Rabbit', status: 'Unknown' }, ctx);
    expect(invalid.status).toBe('Planned');
    const nonString = mapBreedingRow({ id: 'b-3', species: 'Rabbit', status: 42 }, ctx);
    expect(nonString.status).toBe('Planned');
    const missing = mapBreedingRow({ id: 'b-4', species: 'Rabbit' }, ctx);
    expect(missing.status).toBe('Planned');
  });
});

describe('mapTaskRow and mapCareLogRow', () => {
  it('sanitises task categories, priorities and starts', () => {
    const high = mapTaskRow({
      id: 't-1',
      species: 'Rabbit',
      title: 'Feed',
      category: 'Care',
      priority: 'High',
      start_date_iso: ' 2026-01-01 ',
      due_date_iso: '2026-01-02',
      linked_animal_id: 'a',
      linked_animal_name: 'A',
      linked_breeding_id: 'b',
      completed: 1,
      created_at: '2026-01-01',
      updated_at: '2026-01-02',
    });
    expect(high.category).toBe('Care');
    expect(high.priority).toBe('High');
    expect(high.startDateIso).toBe('2026-01-01');
    expect(high.completed).toBe(true);

    const low = mapTaskRow({ id: 't-2', species: 'Rabbit', category: 'Bogus', priority: 'Low' });
    expect(low.category).toBe('Other');
    expect(low.priority).toBe('Low');
    expect(low.startDateIso).toBeUndefined();

    const fallback = mapTaskRow({ id: 't-3', species: 'Rabbit', category: 7, priority: 'Urgent' });
    expect(fallback.category).toBe('Other');
    expect(fallback.priority).toBe('Normal');

    const missing = mapTaskRow({ id: 't-4', species: 'Rabbit' });
    expect(missing.category).toBe('Other');
    expect(missing.priority).toBe('Normal');
  });

  it('sanitises care log types and body-condition scale', () => {
    const { ctx } = makeHarness();
    const full = mapCareLogRow(
      {
        id: 'cl-1',
        species: 'Rabbit',
        animal_id: 'a',
        date_iso: '2026-01-01',
        type: 'Health Score / BCS',
        title: 'Check',
        weight_grams: '100',
        show_leg_earned: 1,
        medication_name: 'med',
        dosage: '1 ml',
        administration_route: 'oral',
        withdrawal_days: '3',
        withdrawal_clear_date_iso: '2026-01-05',
        body_condition_score: '4',
        body_condition_scale: '5',
        famacha_score: '2',
        fecal_egg_count: '10',
        ultrasound_result: 'Negative',
        ultrasound_fetal_count: '0',
        notes: 'n',
        created_at: '2026-01-01',
        updated_at: '2026-01-02',
      },
      ctx
    );
    expect(full.type).toBe('Health Score / BCS');
    expect(full.bodyConditionScale).toBe(5);
    expect(full.medicationName).toBe('med');

    const invalid = mapCareLogRow({ id: 'cl-2', species: 'Rabbit', type: 'Bogus' }, ctx);
    expect(invalid.type).toBe('Journal Note');
    const nonString = mapCareLogRow({ id: 'cl-3', species: 'Rabbit', type: 9 }, ctx);
    expect(nonString.type).toBe('Journal Note');
    const missing = mapCareLogRow({ id: 'cl-4', species: 'Rabbit' }, ctx);
    expect(missing.type).toBe('Journal Note');
  });
});

describe('mapShowRow', () => {
  it('reads entered animals and results, and labels parse errors by name or id', () => {
    const { calls, ctx } = makeHarness();
    const full = mapShowRow(
      {
        id: 'sh-1',
        name: 'Spring Show',
        species: 'Rabbit',
        location: 'Hall',
        sanctioning_body: 'ARBA',
        event_date_iso: '2026-04-01',
        entry_deadline_iso: '2026-03-01',
        entered_animal_ids_json: '["a1"]',
        results_json: '[]',
        notes: 'ready',
        created_at: '2026-01-01',
        updated_at: '2026-01-02',
      },
      ctx
    );
    expect(full.enteredAnimalIds).toEqual(['a1']);
    expect(full.results).toBeUndefined();

    const byId = mapShowRow({ id: 'sh-2', species: 'Rabbit' }, ctx);
    expect(byId.enteredAnimalIds).toEqual([]);
    expect(calls.some((c) => c.contextLabel === 'shows(sh-2).entered_animal_ids_json')).toBe(true);

    const unnamed = mapShowRow({ species: 'Rabbit' }, ctx);
    expect(unnamed.enteredAnimalIds).toEqual([]);
    expect(calls.some((c) => c.contextLabel === 'shows(undefined).results_json')).toBe(true);
  });
});

describe('mapFeedBatchRow and mapFeedAllocationRow', () => {
  it('reads every feed batch field and photo fallback', () => {
    const { ctx } = makeHarness();
    const full = mapFeedBatchRow(
      {
        id: 'fb-1',
        species: 'Rabbit',
        brand: 'Brand',
        product_name: 'Pellets',
        lot_number: 'L1',
        mill_code: 'M1',
        manufacture_date_iso: '2025-12-01',
        purchase_date_iso: '2026-01-01',
        bag_count: '2',
        bag_weight_value: '50',
        bag_weight_unit: 'kg',
        total_quantity: '100',
        remaining_quantity: '80',
        low_stock_threshold: '10',
        total_cost_cents: '123.6',
        supplier_name: 'Feed Co',
        protein_percent: '16.5',
        notes: 'dry',
        tag_photo_data_url: VALID_PHOTO,
        tag_photo_thumbnail_data_url: 'not-an-image',
        tag_photo_mime_type: 'image/png',
        tag_photo_bytes: '1000',
        tag_photo_captured_date_iso: '2026-01-01',
        tag_photo_purged_at_iso: '2026-02-01',
        tag_photo_bytes_reclaimed: '400',
        ocr_raw_text: 'raw',
        ocr_confidence: '0.9',
        ocr_manual_override: 1,
        recall_flagged: 1,
        recall_note: 'check',
        created_at: '2026-01-01',
        updated_at: '2026-01-02',
      },
      ctx
    );
    expect(full.brand).toBe('Brand');
    expect(full.totalCostCents).toBe(124);
    expect(full.proteinPercent).toBe(16.5);
    expect(full.tagPhotoDataUrl).toBe(VALID_PHOTO);
    expect(full.tagPhotoThumbnailDataUrl).toBe(VALID_PHOTO);
    expect(full.tagPhotoMimeType).toBe('image/png');
    expect(full.tagPhotoBytes).toBe(1000);
    expect(full.tagPhotoCapturedDateIso).toBe('2026-01-01');
    expect(full.tagPhotoPurgedAtIso).toBe('2026-02-01');
    expect(full.tagPhotoBytesReclaimed).toBe(400);
    expect(full.ocrRawText).toBe('raw');
    expect(full.ocrConfidence).toBe(0.9);
    expect(full.ocrManualOverride).toBe(true);
    expect(full.recallFlagged).toBe(true);
    expect(full.recallNote).toBe('check');

    const lightweight = mapFeedBatchRow(
      {
        id: 'fb-2',
        species: 'Rabbit',
        product_name: 'Pellets',
        tag_photo_data_url: VALID_PHOTO,
        tag_photo_thumbnail_data_url: VALID_PHOTO,
      },
      ctx,
      true
    );
    expect(lightweight.tagPhotoDataUrl).toBeUndefined();
    expect(lightweight.tagPhotoThumbnailDataUrl).toBe(VALID_PHOTO);

    const sparse = mapFeedBatchRow({ id: 'fb-3', species: 'Rabbit', product_name: 'Pellets' }, ctx);
    expect(sparse.brand).toBe('');
    expect(sparse.bagWeightUnit).toBe('lbs');
    expect(sparse.supplierName).toBe('');
    expect(sparse.notes).toBe('');
    expect(sparse.tagPhotoDataUrl).toBeUndefined();

    const badPhoto = mapFeedBatchRow(
      {
        id: 'fb-4',
        species: 'Rabbit',
        product_name: 'Pellets',
        tag_photo_data_url: 'nope',
        tag_photo_thumbnail_data_url: 'nope',
      },
      ctx
    );
    expect(badPhoto.tagPhotoDataUrl).toBeUndefined();
    expect(badPhoto.tagPhotoThumbnailDataUrl).toBeUndefined();
  });

  it('reads feed allocation targets and falls back to general', () => {
    const { ctx } = makeHarness();
    const cage = mapFeedAllocationRow(
      {
        id: 'fa-1',
        species: 'Rabbit',
        feed_batch_id: 'fb-1',
        target_type: 'cage',
        target_id: 'c-1',
        target_label: 'Hutch 1',
        date_iso: '2026-01-01',
        quantity: '2',
        unit: 'kg',
        notes: 'morning',
        created_at: '2026-01-01',
        updated_at: '2026-01-02',
      },
      ctx
    );
    expect(cage.targetType).toBe('cage');
    expect(cage.targetId).toBe('c-1');
    expect(cage.targetLabel).toBe('Hutch 1');
    expect(cage.unit).toBe('kg');
    expect(cage.notes).toBe('morning');

    const litter = mapFeedAllocationRow(
      { id: 'fa-2', species: 'Rabbit', feed_batch_id: 'fb-1', target_type: 'litter' },
      ctx
    );
    expect(litter.targetType).toBe('litter');
    const animal = mapFeedAllocationRow(
      { id: 'fa-3', species: 'Rabbit', feed_batch_id: 'fb-1', target_type: 'animal' },
      ctx
    );
    expect(animal.targetType).toBe('animal');
    const invalid = mapFeedAllocationRow(
      { id: 'fa-4', species: 'Rabbit', feed_batch_id: 'fb-1', target_type: 'bogus' },
      ctx
    );
    expect(invalid.targetType).toBe('general');
    expect(invalid.targetLabel).toBe('');
    expect(invalid.unit).toBe('lbs');
    expect(invalid.notes).toBe('');
    const missing = mapFeedAllocationRow(
      { id: 'fa-5', species: 'Rabbit', feed_batch_id: 'fb-1' },
      ctx
    );
    expect(missing.targetType).toBe('general');
  });
});

describe('mapLedgerEntryRow and mapProcessingLogRow', () => {
  it('reads ledger links, receipt fields and lightweight fallbacks', () => {
    const { ctx } = makeHarness();
    const full = mapLedgerEntryRow(
      {
        id: 'le-1',
        species: 'Rabbit',
        date_iso: '2026-01-01',
        entry_type: 'expense',
        category: 'feed',
        amount_cents: '100.4',
        title: 'Feed',
        vendor_or_party: 'Feed Co',
        linked_animal_id: 'a-1',
        linked_breeding_id: 'b-1',
        linked_feed_batch_id: 'fb-1',
        linked_project_id: 'yp-1',
        receipt_photo_data_url: VALID_PHOTO,
        receipt_photo_thumbnail_data_url: 'bad-thumb',
        receipt_photo_mime_type: 'image/png',
        receipt_photo_bytes: '500',
        notes: 'paid',
        created_at: '2026-01-01',
        updated_at: '2026-01-02',
      },
      ctx
    );
    expect(full.amountCents).toBe(100);
    expect(full.title).toBe('Feed');
    expect(full.vendorOrParty).toBe('Feed Co');
    expect(full.linkedAnimalId).toBe('a-1');
    expect(full.linkedBreedingId).toBe('b-1');
    expect(full.linkedFeedBatchId).toBe('fb-1');
    expect(full.linkedProjectId).toBe('yp-1');
    expect(full.receiptPhotoDataUrl).toBe(VALID_PHOTO);
    expect(full.receiptPhotoThumbnailDataUrl).toBe(VALID_PHOTO);
    expect(full.receiptPhotoMimeType).toBe('image/png');
    expect(full.receiptPhotoBytes).toBe(500);

    const lightweight = mapLedgerEntryRow(
      {
        id: 'le-2',
        species: 'Rabbit',
        receipt_photo_data_url: VALID_PHOTO,
        receipt_photo_thumbnail_data_url: '',
      },
      ctx,
      true
    );
    expect(lightweight.dateIso).toBe('');
    expect(lightweight.title).toBe('');
    expect(lightweight.vendorOrParty).toBe('');
    expect(lightweight.linkedAnimalId).toBeUndefined();
    expect(lightweight.receiptPhotoDataUrl).toBeUndefined();
    expect(lightweight.receiptPhotoThumbnailDataUrl).toBeUndefined();
    expect(lightweight.receiptPhotoMimeType).toBeUndefined();
    expect(lightweight.receiptPhotoBytes).toBeUndefined();
    expect(lightweight.notes).toBe('');

    const badReceipt = mapLedgerEntryRow(
      { id: 'le-3', species: 'Rabbit', receipt_photo_data_url: 'not-an-image' },
      ctx
    );
    expect(badReceipt.receiptPhotoDataUrl).toBeUndefined();
  });

  it('reads processing log values and omits zero optional amounts', () => {
    const { ctx } = makeHarness();
    const full = mapProcessingLogRow(
      {
        id: 'pl-1',
        species: 'Rabbit',
        title: 'Butcher day',
        linked_animal_id: 'a-1',
        linked_breeding_id: 'b-1',
        scheduled_date_iso: '2026-01-01',
        harvest_date_iso: '2026-01-02',
        status: 'Scheduled',
        animal_count: '3',
        live_weight_grams: '2000',
        dressed_weight_grams: '1100',
        dress_out_percent: '55',
        pelt_count: '1',
        pelt_grade: 'Prime',
        pelt_color_notes: 'dark',
        processing_cost_cents: '100.4',
        meat_value_cents: '250',
        pelt_value_cents: '30.6',
        notes: 'n',
        created_at: '2026-01-01',
        updated_at: '2026-01-02',
      },
      ctx
    );
    expect(full.title).toBe('Butcher day');
    expect(full.linkedAnimalId).toBe('a-1');
    expect(full.linkedBreedingId).toBe('b-1');
    expect(full.status).toBe('Scheduled');
    expect(full.animalCount).toBe(3);
    expect(full.dressOutPercent).toBe(55);
    expect(full.processingCostCents).toBe(100);
    expect(full.meatValueCents).toBe(250);
    expect(full.peltValueCents).toBe(31);

    const sparse = mapProcessingLogRow({ id: 'pl-2', species: 'Rabbit' }, ctx);
    expect(sparse.title).toBe('');
    expect(sparse.linkedAnimalId).toBeUndefined();
    expect(sparse.linkedBreedingId).toBeUndefined();
    expect(sparse.animalCount).toBe(1);
    expect(sparse.dressOutPercent).toBeUndefined();
    expect(sparse.processingCostCents).toBeUndefined();
    expect(sparse.meatValueCents).toBeUndefined();
    expect(sparse.peltValueCents).toBeUndefined();
  });
});

describe('mapYouthProjectBookRow and mapClientContactRow', () => {
  it('reads youth project arrays, status and optional text', () => {
    const { ctx } = makeHarness();
    const full = mapYouthProjectBookRow(
      {
        id: 'yp-1',
        species: 'Rabbit',
        organization: '4-H',
        project_title: 'Meat Pen',
        member_name: 'Sam',
        club_or_chapter: 'County',
        leader_or_advisor: 'Pat',
        project_year: '2026',
        start_date_iso: '2026-01-01',
        end_date_iso: '2026-08-01',
        status: 'Completed',
        linked_animal_ids_json: '["a1"]',
        linked_breeding_ids_json: '["b1"]',
        starting_inventory_value_cents: '100',
        ending_inventory_value_cents: '250.6',
        feed_logs_json: '[]',
        goals_and_reflection: 'learned',
        show_and_community_notes: 'won',
        notes: 'n',
        created_at: '2026-01-01',
        updated_at: '2026-01-02',
      },
      ctx
    );
    expect(full.status).toBe('Completed');
    expect(full.linkedAnimalIds).toEqual(['a1']);
    expect(full.linkedBreedingIds).toEqual(['b1']);
    expect(full.endingInventoryValueCents).toBe(251);
    expect(full.feedLogs).toEqual([]);
    expect(full.goalsAndReflection).toBe('learned');
    expect(full.showAndCommunityNotes).toBe('won');

    const sparse = mapYouthProjectBookRow({ id: 'yp-2', species: 'Rabbit' }, ctx);
    expect(sparse.status).toBe('Active');
    expect(sparse.linkedAnimalIds).toEqual([]);
    expect(sparse.linkedBreedingIds).toEqual([]);
    expect(sparse.feedLogs).toEqual([]);
    expect(sparse.projectTitle).toBe('');
    expect(sparse.memberName).toBe('');
    expect(sparse.clubOrChapter).toBe('');
    expect(sparse.leaderOrAdvisor).toBe('');
    expect(sparse.projectYear).toBe('');
    expect(sparse.startDateIso).toBe('');
    expect(sparse.endDateIso).toBe('');
    expect(sparse.goalsAndReflection).toBe('');
    expect(sparse.showAndCommunityNotes).toBe('');
    expect(sparse.notes).toBe('');
  });

  it('trims and filters client contact tags', () => {
    const { ctx } = makeHarness();
    const full = mapClientContactRow(
      {
        id: 'cc-1',
        species: 'Rabbit',
        full_name: 'Alex',
        ranch_or_herd_name: 'Hill',
        email: 'a@example.com',
        phone: '555',
        preferred_contact: 'email',
        client_kind: 'show_breeder',
        city_state: 'Anytown, ST',
        shipping_address: '1 Road',
        tags_json: '[" show ", "", "   ", 42, "pet"]',
        notes: 'n',
        created_at: '2026-01-01',
        updated_at: '2026-01-02',
      },
      ctx
    );
    expect(full.tags).toEqual(['show', 'pet']);
    expect(full.fullName).toBe('Alex');
    expect(full.ranchOrHerdName).toBe('Hill');
    expect(full.email).toBe('a@example.com');
    expect(full.phone).toBe('555');
    expect(full.preferredContact).toBe('email');
    expect(full.clientKind).toBe('show_breeder');
    expect(full.cityState).toBe('Anytown, ST');
    expect(full.shippingAddress).toBe('1 Road');
    expect(full.notes).toBe('n');

    const sparse = mapClientContactRow({ id: 'cc-2', species: 'Rabbit' }, ctx);
    expect(sparse.tags).toEqual([]);
    expect(sparse.fullName).toBe('');
    expect(sparse.ranchOrHerdName).toBe('');
    expect(sparse.email).toBe('');
    expect(sparse.phone).toBe('');
    expect(sparse.preferredContact).toBe('sms');
    expect(sparse.clientKind).toBe('pet_buyer');
    expect(sparse.cityState).toBe('');
    expect(sparse.shippingAddress).toBe('');
    expect(sparse.notes).toBe('');
  });
});

describe('mapWaitlistEntryRow and mapAnimalReservationRow', () => {
  it('reads waitlist fields and normalises preferred sex', () => {
    const { ctx } = makeHarness();
    const full = mapWaitlistEntryRow(
      {
        id: 'w-1',
        species: 'Rabbit',
        client_id: 'cc-1',
        client_name: 'Alex',
        priority_rank: '3',
        status: 'Matched',
        intent: 'Pet / Companion',
        desired_breed: 'Mini Rex',
        desired_variety: 'Castor',
        preferred_sex: 'Female',
        preferred_breeding_id: 'b-1',
        requested_by_date_iso: '2026-06-01',
        inquiry_date_iso: '2026-01-01',
        follow_up_date_iso: '2026-02-01',
        last_contacted_date_iso: '2026-01-15',
        max_budget_cents: '50000',
        notes: 'n',
        created_at: '2026-01-01',
        updated_at: '2026-01-02',
      },
      ctx
    );
    expect(full.clientId).toBe('cc-1');
    expect(full.clientName).toBe('Alex');
    expect(full.priorityRank).toBe(3);
    expect(full.status).toBe('Matched');
    expect(full.intent).toBe('Pet / Companion');
    expect(full.preferredSex).toBe('Female');
    expect(full.preferredBreedingId).toBe('b-1');
    expect(full.inquiryDateIso).toBe('2026-01-01');
    expect(full.maxBudgetCents).toBe(50000);

    const sparse = mapWaitlistEntryRow({ id: 'w-2', species: 'Rabbit' }, ctx);
    expect(sparse.clientId).toBe('');
    expect(sparse.clientName).toBe('');
    expect(sparse.priorityRank).toBe(1);
    expect(sparse.status).toBe('Active');
    expect(sparse.intent).toBe('Show / Breeding');
    expect(sparse.preferredSex).toBe('Any');
    expect(sparse.preferredBreedingId).toBeUndefined();
    expect(sparse.inquiryDateIso).toBe('');
    expect(sparse.maxBudgetCents).toBeUndefined();

    const other = mapWaitlistEntryRow(
      { id: 'w-3', species: 'Rabbit', preferred_sex: 'Other' },
      ctx
    );
    expect(other.preferredSex).toBe('Any');
  });

  it('reads reservation links, pick order and money values', () => {
    const { ctx } = makeHarness();
    const full = mapAnimalReservationRow(
      {
        id: 'r-1',
        species: 'Rabbit',
        agreement_number: 'AG-1',
        client_id: 'cc-1',
        client_name: 'Alex',
        waitlist_entry_id: 'w-1',
        animal_id: 'a-1',
        breeding_id: 'b-1',
        pick_order: '2',
        item_label: 'Castor doe',
        status: 'Deposit Paid',
        reserved_date_iso: '2026-01-01',
        hold_expires_date_iso: '2026-01-10',
        total_price_cents: '15000',
        deposit_required_cents: '5000',
        deposit_paid_cents: '5000',
        deposit_due_date_iso: '2026-01-05',
        deposit_paid_date_iso: '2026-01-05',
        pickup_scheduled_date_iso: '2026-02-01',
        completed_date_iso: '2026-02-01',
        balance_reminder_date_iso: '2026-01-20',
        payment_method: 'cash',
        ledger_entry_id: 'le-1',
        terms_summary: 'terms',
        health_guarantee_notes: 'healthy',
        notes: 'n',
        created_at: '2026-01-01',
        updated_at: '2026-01-02',
      },
      ctx
    );
    expect(full.agreementNumber).toBe('AG-1');
    expect(full.clientId).toBe('cc-1');
    expect(full.clientName).toBe('Alex');
    expect(full.waitlistEntryId).toBe('w-1');
    expect(full.animalId).toBe('a-1');
    expect(full.breedingId).toBe('b-1');
    expect(full.pickOrder).toBe(2);
    expect(full.itemLabel).toBe('Castor doe');
    expect(full.reservedDateIso).toBe('2026-01-01');
    expect(full.totalPriceCents).toBe(15000);
    expect(full.ledgerEntryId).toBe('le-1');

    const sparse = mapAnimalReservationRow({ id: 'r-2', species: 'Rabbit' }, ctx);
    expect(sparse.agreementNumber).toBe('');
    expect(sparse.clientId).toBe('');
    expect(sparse.clientName).toBe('');
    expect(sparse.waitlistEntryId).toBeUndefined();
    expect(sparse.animalId).toBeUndefined();
    expect(sparse.breedingId).toBeUndefined();
    expect(sparse.pickOrder).toBeUndefined();
    expect(sparse.itemLabel).toBe('');
    expect(sparse.status).toBe('Pending Deposit');
    expect(sparse.reservedDateIso).toBe('');
    expect(sparse.ledgerEntryId).toBeUndefined();
  });
});

describe('mapWoolHarvestRow and mapMileageLogRow', () => {
  it('reads wool harvest values and scorecards, skipping empty score JSON', () => {
    const { ctx } = makeHarness();
    const full = mapWoolHarvestRow(
      {
        id: 'wh-1',
        species: 'Sheep',
        animal_id: 'a-1',
        harvest_date_iso: '2026-05-01',
        shearing_interval_days: '365',
        prime_weight_grams: '1200',
        grade_weight_grams: '900',
        harvest_method: 'Pluck',
        staple_length_mm: '80',
        iagarb_score_json: JSON.stringify({
          weightPts: 18,
          bodyTypePts: 17,
          densityLengthPts: 12,
          uniformityPts: 9,
          texturePts: 10,
          furnishingsPts: 6,
          conditionPts: 4,
          evaluatorName: 'Judge',
          evaluationDateIso: '2026-05-01',
        }),
        witnessed_by: 'Sample Witness',
        notes: 'n',
        created_at: '2026-01-01',
        updated_at: '2026-01-02',
      },
      ctx
    );
    expect(full.animalId).toBe('a-1');
    expect(full.harvestDateIso).toBe('2026-05-01');
    expect(full.shearingIntervalDays).toBe(365);
    expect(full.stapleLengthMm).toBe(80);
    expect(full.harvestMethod).toBe('Pluck');
    expect(full.iagarbScore?.totalPts).toBe(76);
    expect(full.witnessedBy).toBe('Sample Witness');

    const emptyScore = mapWoolHarvestRow(
      { id: 'wh-2', species: 'Sheep', iagarb_score_json: '{}' },
      ctx
    );
    expect(emptyScore.animalId).toBe('');
    expect(emptyScore.harvestDateIso).toBe('');
    expect(emptyScore.iagarbScore).toBeUndefined();

    const missing = mapWoolHarvestRow({ id: 'wh-3', species: 'Sheep' }, ctx);
    expect(missing.iagarbScore).toBeUndefined();
    expect(missing.shearingIntervalDays).toBeUndefined();
    expect(missing.stapleLengthMm).toBeUndefined();
  });

  it('reads mileage fields and omits every invalid odometer value', () => {
    const { ctx } = makeHarness();
    const full = mapMileageLogRow(
      {
        id: 'ml-1',
        species: 'Rabbit',
        date_iso: '2026-03-01',
        purpose: 'Feed Pickup',
        origin: 'Home',
        destination: 'Feed Co',
        round_trip: 1,
        miles: '12.34',
        odometer_start: '100.04',
        odometer_end: '200.06',
        rate_cents_per_mile: '70',
        parking_and_tolls_cents: '5.4',
        linked_show_id: 'sh-1',
        linked_client_id: 'cc-1',
        vehicle_label: 'Truck',
        tax_deductible: 1,
        notes: 'n',
        created_at: '2026-01-01',
        updated_at: '2026-01-02',
      },
      ctx
    );
    expect(full.dateIso).toBe('2026-03-01');
    expect(full.origin).toBe('Home');
    expect(full.destination).toBe('Feed Co');
    expect(full.miles).toBe(12.3);
    expect(full.odometerStart).toBe(100);
    expect(full.odometerEnd).toBe(200.1);
    expect(full.parkingAndTollsCents).toBe(5);
    expect(full.linkedShowId).toBe('sh-1');
    expect(full.linkedClientId).toBe('cc-1');
    expect(full.vehicleLabel).toBe('Truck');
    expect(full.roundTrip).toBe(true);
    expect(full.taxDeductible).toBe(true);

    const sparse = mapMileageLogRow({ id: 'ml-2', species: 'Rabbit' }, ctx);
    expect(sparse.dateIso).toBe('');
    expect(sparse.origin).toBe('');
    expect(sparse.destination).toBe('');
    expect(sparse.odometerStart).toBeUndefined();
    expect(sparse.odometerEnd).toBeUndefined();
    expect(sparse.parkingAndTollsCents).toBeUndefined();
    expect(sparse.linkedShowId).toBeUndefined();
    expect(sparse.linkedClientId).toBeUndefined();
    expect(sparse.vehicleLabel).toBeUndefined();
    expect(sparse.notes).toBe('');

    const badOdometers: Array<Record<string, unknown>> = [
      { odometer_start: null, odometer_end: null },
      { odometer_start: undefined, odometer_end: undefined },
      { odometer_start: '', odometer_end: '' },
      { odometer_start: 'abc', odometer_end: 'abc' },
      { odometer_start: '-5', odometer_end: '-5' },
    ];
    for (const row of badOdometers) {
      const mapped = mapMileageLogRow({ id: 'ml-3', species: 'Rabbit', ...row }, ctx);
      expect(mapped.odometerStart).toBeUndefined();
      expect(mapped.odometerEnd).toBeUndefined();
    }
  });
});

describe('mapJournalEntryRow', () => {
  it('filters linked animal ids and trims nothing on the way', () => {
    const { ctx } = makeHarness();
    const full = mapJournalEntryRow(
      {
        id: 'j-1',
        species: 'Rabbit',
        entry_date_iso: '2026-01-01',
        title: 'Note',
        body: 'text',
        color_category: 'blue',
        star_rating: '4',
        tags_json: '["health"]',
        pinned: 1,
        linked_animal_ids_json: '["a1", 5, "", "   ", "a2"]',
        created_at: '2026-01-01',
        updated_at: '2026-01-02',
      },
      ctx
    );
    expect(full.entryDateIso).toBe('2026-01-01');
    expect(full.title).toBe('Note');
    expect(full.linkedAnimalIds).toEqual(['a1', 'a2']);
    expect(full.pinned).toBe(true);

    const nonArray = mapJournalEntryRow(
      {
        id: 'j-2',
        species: 'Rabbit',
        linked_animal_ids_json: '{"not":"an array"}',
      },
      ctx
    );
    expect(nonArray.entryDateIso).toBe('');
    expect(nonArray.title).toBe('Journal Entry');
    expect(nonArray.linkedAnimalIds).toBeUndefined();

    const sparse = mapJournalEntryRow({ id: 'j-3', species: 'Rabbit' }, ctx);
    expect(sparse.tags).toEqual([]);
    expect(sparse.linkedAnimalIds).toBeUndefined();
  });
});

describe('judge row mappers', () => {
  it('reads a full judge club and falls back on missing optional fields', () => {
    const full = mapJudgeClubRow({
      id: 'jc-1',
      species: 'Goat',
      club_name: 'County Club',
      sanctioning_body: 'ADGA',
      contact_person: 'Pat',
      role_title: 'Secretary',
      email: 'pat@example.com',
      phone: '555',
      city_state: 'Anytown, ST',
      venue_name: 'Hall',
      notes: 'n',
      created_at: '2026-01-01',
      updated_at: '2026-01-02',
    });
    expect(full).not.toBeNull();
    expect(full?.species).toBe('Goat');
    expect(full?.clubName).toBe('County Club');
    expect(full?.sanctioningBody).toBe('ADGA');
    expect(full?.contactPerson).toBe('Pat');

    const sparse = mapJudgeClubRow({ id: 'jc-2', club_name: 'Local Club' });
    expect(sparse).not.toBeNull();
    expect(sparse?.species).toBe('Rabbit');
    expect(sparse?.sanctioningBody).toBe('ARBA');
    expect(sparse?.contactPerson).toBe('');

    expect(mapJudgeClubRow({ id: 'jc-3', club_name: '' })).toBeNull();
  });

  it('reads a full judge assignment and falls back on missing optional fields', () => {
    const { ctx } = makeHarness();
    const full = mapJudgeAssignmentRow(
      {
        id: 'ja-1',
        species: 'Goat',
        show_name: 'Spring Show',
        club_id: 'jc-1',
        club_name: 'County Club',
        sanctioning_body: 'ADGA',
        show_date_iso: '2026-04-01',
        end_date_iso: '2026-04-02',
        location: 'Hall',
        venue_address: '1 Road',
        assignment_role: 'Judge',
        breeds_assigned: 'Nigerian Dwarf',
        bid_status: 'Submitted',
        bid_submitted_date_iso: '2026-01-01',
        bid_response_due_iso: '2026-02-01',
        contract_status: 'Signed',
        contract_number: 'C-1',
        contract_signed_date_iso: '2026-01-15',
        judging_fee_cents: '20000',
        per_diem_cents: '5000',
        hotel_provided: 1,
        mileage_reimbursement_rate_cents: '70',
        estimated_miles: '120.06',
        actual_miles: '125.04',
        linked_mileage_log_id: 'ml-1',
        fee_paid: 1,
        fee_paid_date_iso: '2026-04-02',
        contract_terms_summary: 'terms',
        notes: 'n',
        created_at: '2026-01-01',
        updated_at: '2026-01-02',
      },
      ctx
    );
    expect(full).not.toBeNull();
    expect(full?.species).toBe('Goat');
    expect(full?.showName).toBe('Spring Show');
    expect(full?.clubId).toBe('jc-1');
    expect(full?.sanctioningBody).toBe('ADGA');
    expect(full?.showDateIso).toBe('2026-04-01');
    expect(full?.linkedMileageLogId).toBe('ml-1');
    expect(full?.judgingFeeCents).toBe(20000);
    expect(full?.hotelProvided).toBe(true);

    const sparse = mapJudgeAssignmentRow(
      { id: 'ja-2', show_name: 'Local Show' },
      ctx
    );
    expect(sparse).not.toBeNull();
    expect(sparse?.species).toBe('Rabbit');
    expect(sparse?.sanctioningBody).toBe('ARBA');
    expect(sparse?.clubId).toBeUndefined();
    expect(sparse?.showDateIso).not.toBe('');
    expect(sparse?.linkedMileageLogId).toBeUndefined();

    expect(mapJudgeAssignmentRow({ id: 'ja-3', show_name: '' }, ctx)).toBeNull();
  });

  it('reads a full judge expense and falls back on missing optional fields', () => {
    const { ctx } = makeHarness();
    const full = mapJudgeExpenseRow(
      {
        id: 'je-1',
        species: 'Goat',
        assignment_id: 'ja-1',
        date_iso: '2026-04-01',
        category: 'travel',
        description: 'Fuel',
        vendor: 'Gas Co',
        amount_cents: '45.6',
        reimbursable: 1,
        reimbursed: 1,
        reimbursed_date_iso: '2026-04-10',
        tax_deductible: 1,
        notes: 'n',
        created_at: '2026-01-01',
        updated_at: '2026-01-02',
      },
      ctx
    );
    expect(full).not.toBeNull();
    expect(full?.species).toBe('Goat');
    expect(full?.assignmentId).toBe('ja-1');
    expect(full?.dateIso).toBe('2026-04-01');
    expect(full?.description).toBe('Fuel');
    expect(full?.amountCents).toBe(46);
    expect(full?.reimbursable).toBe(true);
    expect(full?.reimbursed).toBe(true);

    const sparse = mapJudgeExpenseRow({ id: 'je-2', description: 'Entry' }, ctx);
    expect(sparse).not.toBeNull();
    expect(sparse?.species).toBe('Rabbit');
    expect(sparse?.assignmentId).toBeUndefined();
    expect(sparse?.dateIso).not.toBe('');
    expect(sparse?.description).toBe('Entry');
    expect(sparse?.amountCents).toBe(0);

    expect(mapJudgeExpenseRow({ id: 'je-3', description: '' }, ctx)).toBeNull();
  });
});
