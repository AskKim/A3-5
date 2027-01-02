/** @license SPDX-License-Identifier: AGPL-3.0-or-later */
// SQLite row mapper coverage part 1

import { describe, expect, it } from 'vitest';
import {
  mapAnimalPhotoRow,
  mapBreedingRow,
  mapCageRow,
  mapCareLogRow,
  mapSettingsRow,
  mapShowRow,
  mapSpeciesProfileRow,
  mapSqliteAnimalRow,
  mapTaskRow,
  makeHarness,
  VALID_PHOTO,
} from './sqliteRowMappersCoverage.helper';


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
