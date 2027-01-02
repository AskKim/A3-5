/** @license SPDX-License-Identifier: AGPL-3.0-or-later */
// SQLite row writer coverage part 1

import { afterEach, beforeAll, describe, expect, it } from 'vitest';
import {
  BAD_TEXT,
  FULL,
  THUMB,
  TS,
  closeTestDb,
  db,
  freshDb,
  initSqliteTestDb,
  makeAllocation,
  makeAnimal,
  makeCage,
  makeCareLog,
  makeFeedBatch,
  makeLedgerEntry,
  makeSettings,
  makeShow,
  makeSpeciesProfile,
  readRow,
  upsertAnimalRow,
  upsertCageRow,
  upsertCareLogRow,
  upsertFeedAllocationRow,
  upsertFeedBatchRow,
  upsertLedgerEntryRow,
  upsertSettingsRow,
  upsertShowRow,
  upsertSpeciesRow,
} from './sqliteRowWritersCoverage.helper';
import type { Animal, CageLocation, CareLog, FeedAllocation, FeedBatch, LedgerEntry, ShowEvent, SpeciesProfile, WorkspaceSettings } from './sqliteRowWritersCoverage.helper';

beforeAll(initSqliteTestDb);

afterEach(() => {
  closeTestDb();
});


describe('upsertSettingsRow', () => {
  it('writes the sparse defaults when optional settings are missing', () => {
    freshDb();
    upsertSettingsRow(db, {
      workspaceName: 'W',
      breederName: 'B',
      preferredUnit: 'g',
      defaultSpecies: 'Rabbit',
      pinnedLandingSpecies: 'Rabbit',
      defaultGenerations: 3,
      themeMode: 'light',
      updatedAt: TS,
    } as unknown as WorkspaceSettings);
    const row = readRow('workspace_settings', 'workspace_settings');
    expect(row.workspace_name).toBe('W');
    expect(row.currency_code).toBe('USD');
    expect(row.image_optimization_preset).toBe('balanced');
    expect(row.custom_colors_json).toBe('{}');
    const extra = JSON.parse(String(row.extra_settings_json));
    expect(extra).not.toHaveProperty('showHomeSummaryGrid');
    expect(extra.workspaceNameOnboarded).toBe(false);
    expect(extra.ignoredTaskIds).toEqual([]);
    expect(extra.dismissedTaskGroupKeys).toEqual({});
    expect(extra.dismissedMemoAlertSignatures).toEqual({});
    expect(extra.speciesHubBlockOrder).toEqual({});
    expect(extra.speciesHerdView).toEqual({});
    expect(extra.includePhotoOnPedigree).toBe(false);
    expect(extra.showShowBreederTerms).toBe(true);
    expect(extra.autoOffloadRetiredToOpfs).toBe(false);
    expect(extra.enableJudgeNotebook).toBe(false);
    expect(extra.breederLogoDataUrl).toBeUndefined();
    expect(extra.feedTagPurgeWindowDays).toBe(60);
  });

  it('writes every filled setting, sanitises the logo and trims contact fields', () => {
    freshDb();
    upsertSettingsRow(db, makeSettings({
      id: 'custom-id',
      currencyCode: 'CAD',
      customColors: { primary: '#123456' },
      imageOptimizationPreset: 'high',
      workspaceNameOnboarded: true,
      setupCompletedAt: TS,
      initialWorkspaceMode: 'show',
      ignoredTaskIds: ['t1'],
      dismissedTaskGroupKeys: { g: ['k'] },
      dismissedMemoAlertSignatures: { m: 'sig' },
      speciesHubBlockOrder: { Rabbit: ['a'] },
      speciesHerdView: { Rabbit: 'grid' },
      pedigreePreviewGenerations: 4,
      includePhotoOnPedigree: true,
      breederLogoDataUrl: FULL,
      breederEmail: '  a@b.test  ',
      breederPhone: ' 555 ',
      breederAddress: ' 1 Road ',
      breederLocation: ' Town ',
      breederZip: ' 00000 ',
      breederCountry: ' US ',
      breederWebsite: ' https://x.test ',
      showcaseTagline: ' Tag ',
      calendarSync: {},
      calendarImport: {},
      weatherForecast: {},
      barnTemperatureLogs: [
        { date: '2026-07-04', minTemp: 68, maxTemp: 92.5, unit: '°F', note: 'Hot afternoon' },
      ],
      barnTemperatureAlertThresholds: { unit: '°F', highTemp: 85, lowTemp: 32 },
      lastBackupMeta: { at: TS } as never,
      lastRestoreMeta: { at: TS } as never,
      backupReminderSnoozedUntilMs: 123,
      autoOffloadRetiredToOpfs: true,
      feedTagPurgeWindowDays: 30,
      enableJudgeNotebook: true,
      showShowBreederTerms: false,
      updatedAt: TS,
    } as unknown as WorkspaceSettings));
    const row = readRow('workspace_settings', 'custom-id');
    expect(row.currency_code).toBe('CAD');
    expect(row.custom_colors_json).toBe('{"primary":"#123456"}');
    expect(row.image_optimization_preset).toBe('high');
    const extra = JSON.parse(String(row.extra_settings_json));
    expect(extra).not.toHaveProperty('showHomeSummaryGrid');
    expect(extra.workspaceNameOnboarded).toBe(true);
    expect(extra.ignoredTaskIds).toEqual(['t1']);
    expect(extra.breederLogoDataUrl).toBe(FULL);
    expect(extra.breederEmail).toBe('a@b.test');
    expect(extra.breederPhone).toBe('555');
    expect(extra.showShowBreederTerms).toBe(false);
    expect(extra.feedTagPurgeWindowDays).toBe(30);
    expect(extra.barnTemperatureLogs).toEqual([
      { date: '2026-07-04', minTemp: 68, maxTemp: 92.5, unit: '°F', note: 'Hot afternoon' },
    ]);
    expect(extra.barnTemperatureAlertThresholds).toEqual({ unit: '°F', highTemp: 85, lowTemp: 32 });
  });

  it('drops an unsafe logo data URL and unfilled text settings', () => {
    freshDb();
    upsertSettingsRow(db, makeSettings({
      id: 'logo-test',
      breederLogoDataUrl: 'data:image/svg+xml;base64,PHN2Zz48L3N2Zz4=',
      breederEmail: '   ',
      breederPhone: undefined,
      breederAddress: undefined,
      breederLocation: undefined,
      breederZip: undefined,
      breederCountry: undefined,
      breederWebsite: undefined,
      showcaseTagline: undefined,
    }));
    const extra = JSON.parse(String(readRow('workspace_settings', 'logo-test').extra_settings_json));
    expect(extra.breederLogoDataUrl).toBeUndefined();
    expect(extra.breederEmail).toBeUndefined();
  });
});


describe('upsertSpeciesRow', () => {
  it('writes sparse defaults and rounds positive ages', () => {
    freshDb();
    upsertSpeciesRow(db, {
      id: 'sp-1',
      name: 'Rabbit',
      gestationDays: 31,
      rebreedDaysAfterBirth: 16,
      weanDaysAfterBirth: 42,
      birthEventLabel: 'Kindling',
      maleLabel: 'Buck',
      femaleLabel: 'Doe',
      offspringLabel: 'Kit',
      exampleBreeds: ['Rex'],
      milestones: [],
      createdAt: TS,
      updatedAt: TS,
    } as SpeciesProfile);
    let row = readRow('species_profiles', 'sp-1');
    expect(row.sort_order).toBe(0);
    expect(row.default_animal_prefix).toBe('');
    expect(row.preferred_unit).toBe('');
    expect(row.maturity_days).toBe(0);
    expect(row.junior_age_months).toBe(0);
    expect(row.ear_number_uniqueness).toBe('Sex');
    expect(row.record_stillborn_offspring).toBe(0);

    upsertSpeciesRow(db, {
      ...makeSpeciesProfile('Goat'),
      id: 'sp-2',
      sortOrder: 2,
      defaultAnimalPrefix: 'G',
      preferredUnit: 'kg',
      memoText: 'memo',
      memoUpdatedAt: TS,
      maturityDays: 12.6,
      juniorAgeMonths: 3.6,
      earNumberUniqueness: 'None',
      recordStillbornOffspring: true,
    } as unknown as SpeciesProfile);
    row = readRow('species_profiles', 'sp-2');
    expect(row.sort_order).toBe(2);
    expect(row.memo_text).toBe('memo');
    expect(row.maturity_days).toBe(13);
    expect(row.junior_age_months).toBe(4);
    expect(row.ear_number_uniqueness).toBe('None');
    expect(row.record_stillborn_offspring).toBe(1);
  });

  it('keeps a negative age at zero while a truthy value takes the guard', () => {
    freshDb();
    upsertSpeciesRow(db, {
      ...makeSpeciesProfile('Rabbit'),
      id: 'sp-3',
      maturityDays: -2,
      juniorAgeMonths: -1,
    } as SpeciesProfile);
    const row = readRow('species_profiles', 'sp-3');
    expect(row.maturity_days).toBe(0);
    expect(row.junior_age_months).toBe(0);
  });
});


describe('upsertAnimalRow', () => {
  it('writes sparse defaults and filled values', () => {
    freshDb();
    upsertAnimalRow(db, {
      ...makeAnimal('a-1'),
      archived: false,
      needsAttention: false,
      needsFixLater: false,
      weanedDateIso: undefined,
      culled: false,
      cullKind: undefined,
      cullDateIso: undefined,
      cullReason: undefined,
      deceasedDateIso: undefined,
      deathCause: undefined,
      soldDateIso: undefined,
      salePriceCents: undefined,
      purchaseCostCents: undefined,
      buyerName: undefined,
      forSale: false,
      askingPriceCents: undefined,
      saleNotes: undefined,
      offloadedColdKey: undefined,
      offloadedAtIso: undefined,
      deletedAtIso: undefined,
    } as unknown as Animal);
    let row = readRow('animals', 'a-1');
    expect(row.archived).toBe(0);
    expect(row.needs_attention).toBe(0);
    expect(row.needs_fix_later).toBe(0);
    expect(row.culled).toBe(0);
    expect(row.for_sale).toBe(0);
    expect(row.sale_price_cents).toBe(0);
    expect(row.deleted_at_iso).toBe('');

    upsertAnimalRow(db, {
      ...makeAnimal('a-2'),
      archived: false,
      cullKind: 'Soft',
      needsAttention: true,
      needsFixLater: true,
      weanedDateIso: '2026-02-02',
      culled: true,
      cullDateIso: '2026-02-03',
      cullReason: 'health',
      deceasedDateIso: '2026-02-04',
      deathCause: 'age',
      soldDateIso: '2026-02-05',
      salePriceCents: 2500.4,
      purchaseCostCents: 1200.6,
      buyerName: 'Ada',
      forSale: true,
      askingPriceCents: 3000.6,
      saleNotes: 'sold',
      offloadedColdKey: 'cold',
      offloadedAtIso: TS,
      deletedAtIso: TS,
    } as unknown as Animal);
    row = readRow('animals', 'a-2');
    expect(row.needs_attention).toBe(1);
    expect(row.weaned_date_iso).toBe('2026-02-02');
    expect(row.culled).toBe(1);
    expect(row.sale_price_cents).toBe(2500);
    expect(row.purchase_cost_cents).toBe(1201);
    expect(row.for_sale).toBe(1);
    expect(row.asking_price_cents).toBe(3001);
    expect(row.offloaded_cold_key).toBe('cold');
    expect(row.deleted_at_iso).toBe(TS);
  });

  it('turns for-sale off for every status that cannot be sold and for negative prices', () => {
    freshDb();
    upsertAnimalRow(db, {
      ...makeAnimal('a-3'),
      forSale: true,
      status: 'Sold',
      archived: false,
      salePriceCents: -5,
      purchaseCostCents: -1,
      askingPriceCents: -2,
    } as Animal);
    expect(readRow('animals', 'a-3').for_sale).toBe(0);
    expect(readRow('animals', 'a-3').sale_price_cents).toBe(0);
    expect(readRow('animals', 'a-3').purchase_cost_cents).toBe(0);
    expect(readRow('animals', 'a-3').asking_price_cents).toBe(0);

    for (const [id, status, archived] of [
      ['a-4', 'Deceased', false],
      ['a-5', 'Archived', false],
      ['a-6', 'Active', true],
    ] as const) {
      upsertAnimalRow(db, { ...makeAnimal(id), forSale: true, status, archived } as Animal);
      expect(readRow('animals', id).for_sale).toBe(0);
    }
  });
});


describe('upsertCageRow', () => {
  it('defaults blank fields and invalid numeric strings, and rounds positive values', () => {
    freshDb();
    upsertCageRow(db, {
      ...makeCage('c-1'),
      unitType: undefined,
      feedLotName: undefined,
      feedStockRemaining: BAD_TEXT,
      feedStockUnit: undefined,
      dailyRationNote: undefined,
      feedLowThreshold: BAD_TEXT,
      maintenanceIntervalDays: BAD_TEXT,
      maintenanceTaskLabel: undefined,
      lastMaintenanceDateIso: undefined,
    } as unknown as CageLocation);
    let row = readRow('cages', 'c-1');
    expect(row.unit_type).toBe('');
    expect(row.feed_stock_remaining).toBe(0);
    expect(row.feed_low_threshold).toBe(0);
    expect(row.maintenance_interval_days).toBe(0);

    upsertCageRow(db, {
      ...makeCage('c-2'),
      unitType: 'pen',
      feedLotName: 'Lot',
      feedStockRemaining: -1,
      feedStockUnit: 'kg',
      dailyRationNote: 'note',
      feedLowThreshold: -2,
      maintenanceIntervalDays: -3,
      maintenanceTaskLabel: 'Clean',
      lastMaintenanceDateIso: TS,
    } as CageLocation);
    row = readRow('cages', 'c-2');
    expect(row.feed_stock_remaining).toBe(0);
    expect(row.feed_low_threshold).toBe(0);
    expect(row.maintenance_interval_days).toBe(0);

    upsertCageRow(db, {
      ...makeCage('c-3'),
      feedStockRemaining: 4.5,
      feedLowThreshold: 2.5,
      maintenanceIntervalDays: 7.6,
    } as CageLocation);
    row = readRow('cages', 'c-3');
    expect(row.feed_stock_remaining).toBe(4.5);
    expect(row.feed_low_threshold).toBe(2.5);
    expect(row.maintenance_interval_days).toBe(8);
  });
});


describe('upsertCareLogRow', () => {
  it('defaults every optional measurement and covers both body-condition scales', () => {
    freshDb();
    upsertCareLogRow(db, {
      ...makeCareLog('cl-1'),
      showLegEarned: false,
      medicationName: undefined,
      dosage: undefined,
      administrationRoute: undefined,
      withdrawalDays: undefined,
      withdrawalClearDateIso: undefined,
      bodyConditionScore: undefined,
      bodyConditionScale: 7,
      famachaScore: undefined,
      fecalEggCount: undefined,
      ultrasoundResult: undefined,
      ultrasoundFetalCount: undefined,
    } as unknown as CareLog);
    let row = readRow('care_logs', 'cl-1');
    expect(row.show_leg_earned).toBe(0);
    expect(row.medication_name).toBe('');
    expect(row.withdrawal_days).toBe(0);
    expect(row.body_condition_scale).toBe(0);
    expect(row.famacha_score).toBe(0);
    expect(row.ultrasound_fetal_count).toBe(0);

    upsertCareLogRow(db, {
      ...makeCareLog('cl-2'),
      showLegEarned: true,
      medicationName: 'Med',
      dosage: '1 ml',
      administrationRoute: 'oral',
      withdrawalDays: -2,
      withdrawalClearDateIso: TS,
      bodyConditionScore: -1,
      bodyConditionScale: 9,
      famachaScore: -1,
      fecalEggCount: -1,
      ultrasoundResult: 'Negative',
      ultrasoundFetalCount: -1,
    } as CareLog);
    row = readRow('care_logs', 'cl-2');
    expect(row.show_leg_earned).toBe(1);
    expect(row.medication_name).toBe('Med');
    expect(row.withdrawal_days).toBe(0);
    expect(row.body_condition_score).toBe(0);
    expect(row.body_condition_scale).toBe(9);
    expect(row.famacha_score).toBe(0);
    expect(row.ultrasound_result).toBe('Negative');

    upsertCareLogRow(db, {
      ...makeCareLog('cl-3'),
      withdrawalDays: 5.6,
      bodyConditionScore: 6,
      bodyConditionScale: 5,
      famachaScore: 3.4,
      fecalEggCount: 12.6,
      ultrasoundFetalCount: 4.6,
    } as CareLog);
    row = readRow('care_logs', 'cl-3');
    expect(row.withdrawal_days).toBe(6);
    expect(row.body_condition_score).toBe(6);
    expect(row.body_condition_scale).toBe(5);
    expect(row.famacha_score).toBe(3);
    expect(row.fecal_egg_count).toBe(13);
    expect(row.ultrasound_fetal_count).toBe(5);
  });
});


describe('upsertShowRow', () => {
  it('accepts missing result and entered lists and syncs entries from results', () => {
    freshDb();
    upsertShowRow(db, {
      ...makeShow('s-1'),
      results: undefined,
      enteredAnimalIds: undefined,
    } as unknown as ShowEvent);
    let row = readRow('shows', 's-1');
    expect(row.entered_animal_ids_json).toBe('[]');
    expect(row.results_json).toBe('[]');

    upsertShowRow(db, {
      ...makeShow('s-2'),
      enteredAnimalIds: ['a-1'],
      results: [{ animalId: 'a-2', className: 'Rex', placement: '1', legsEarned: 2 }] as never,
    });
    row = readRow('shows', 's-2');
    expect(JSON.parse(String(row.entered_animal_ids_json))).toContain('a-2');
    expect(JSON.parse(String(row.results_json))).toHaveLength(1);
  });
});


describe('upsertFeedBatchRow', () => {
  it('fills blanks and converts invalid or negative numbers to defaults', () => {
    freshDb();
    upsertFeedBatchRow(db, {
      id: 'f-1',
      species: 'Rabbit',
      brand: undefined,
      productName: 'Feed',
      lotNumber: undefined,
      millCode: undefined,
      manufactureDateIso: undefined,
      purchaseDateIso: '2026-02-01',
      bagCount: BAD_TEXT,
      bagWeightValue: -1,
      bagWeightUnit: undefined,
      totalQuantity: BAD_TEXT,
      remainingQuantity: -1,
      lowStockThreshold: BAD_TEXT,
      totalCostCents: undefined,
      supplierName: undefined,
      proteinPercent: undefined,
      notes: undefined,
      tagPhotoDataUrl: undefined,
      tagPhotoThumbnailDataUrl: undefined,
      tagPhotoMimeType: undefined,
      tagPhotoBytes: undefined,
      tagPhotoCapturedDateIso: undefined,
      tagPhotoPurgedAtIso: undefined,
      tagPhotoBytesReclaimed: undefined,
      ocrRawText: undefined,
      ocrConfidence: undefined,
      ocrManualOverride: false,
      recallFlagged: false,
      recallNote: undefined,
      createdAt: TS,
      updatedAt: TS,
    } as unknown as FeedBatch);
    const row = readRow('feed_batches', 'f-1');
    expect(row.brand).toBe('');
    expect(row.lot_number).toBe('');
    expect(row.bag_count).toBe(0);
    expect(row.bag_weight_value).toBe(0);
    expect(row.bag_weight_unit).toBe('lbs');
    expect(row.total_quantity).toBe(0);
    expect(row.remaining_quantity).toBe(0);
    expect(row.low_stock_threshold).toBe(0);
    expect(row.total_cost_cents).toBe(0);
    expect(row.protein_percent).toBe(0);
    expect(row.ocr_manual_override).toBe(0);
    expect(row.recall_flagged).toBe(0);
  });

  it('rounds positive numbers and stores every optional OCR and recall field', () => {
    freshDb();
    upsertFeedBatchRow(db, makeFeedBatch('f-2', {
      brand: 'Purina',
      lotNumber: 'L-9',
      millCode: 'M',
      manufactureDateIso: '2026-01-01',
      bagCount: 3.5,
      bagWeightValue: 40.5,
      bagWeightUnit: 'kg',
      totalQuantity: 141.75,
      remainingQuantity: 100.25,
      lowStockThreshold: 5,
      totalCostCents: 1234.4,
      supplierName: 'Co',
      proteinPercent: 16.5,
      notes: 'note',
      tagPhotoDataUrl: FULL,
      tagPhotoThumbnailDataUrl: THUMB,
      tagPhotoMimeType: 'image/png',
      tagPhotoBytes: 128.4,
      tagPhotoCapturedDateIso: TS,
      tagPhotoPurgedAtIso: TS,
      tagPhotoBytesReclaimed: 12.6,
      ocrRawText: 'raw',
      ocrConfidence: 0.92,
      ocrManualOverride: true,
      recallFlagged: true,
      recallNote: 'recall',
    }));
    const row = readRow('feed_batches', 'f-2');
    expect(row.bag_count).toBe(3.5);
    expect(row.total_cost_cents).toBe(1234);
    expect(row.protein_percent).toBe(16.5);
    expect(row.tag_photo_data_url).toBe(FULL);
    expect(row.tag_photo_bytes).toBe(128);
    expect(row.tag_photo_bytes_reclaimed).toBe(13);
    expect(row.ocr_confidence).toBe(0.92);
    expect(row.ocr_manual_override).toBe(1);
    expect(row.recall_flagged).toBe(1);
  });

  it('falls back through every tag photo arm, including missing and empty stored rows', () => {
    freshDb();
    // A valid full image with a blanked preview fills the preview from the image.
    upsertFeedBatchRow(db, makeFeedBatch('f-blank-thumb', {
      tagPhotoDataUrl: FULL,
      tagPhotoThumbnailDataUrl: '',
      tagPhotoPurgedAtIso: '',
    }));
    expect(readRow('feed_batches', 'f-blank-thumb').tag_photo_thumbnail_data_url).toBe(FULL);

    // A preview without a full image restores the full image from the stored row.
    upsertFeedBatchRow(db, makeFeedBatch('f-thumb-only', {
      tagPhotoDataUrl: FULL,
      tagPhotoThumbnailDataUrl: THUMB,
      tagPhotoPurgedAtIso: '',
    }));
    upsertFeedBatchRow(db, makeFeedBatch('f-thumb-only', {
      tagPhotoDataUrl: '',
      tagPhotoThumbnailDataUrl: THUMB,
      tagPhotoPurgedAtIso: '',
    }));
    expect(readRow('feed_batches', 'f-thumb-only').tag_photo_data_url).toBe(FULL);
    expect(readRow('feed_batches', 'f-thumb-only').tag_photo_thumbnail_data_url).toBe(THUMB);

    // A preview without any stored row keeps the preview and an empty full image.
    upsertFeedBatchRow(db, makeFeedBatch('f-thumb-new', {
      tagPhotoDataUrl: '',
      tagPhotoThumbnailDataUrl: THUMB,
      tagPhotoPurgedAtIso: '',
    }));
    expect(readRow('feed_batches', 'f-thumb-new').tag_photo_data_url).toBe('');

    // Unsafe image and an unusable thumbnail fall back to the sanitised photo (empty here).
    upsertFeedBatchRow(db, makeFeedBatch('f-3', {
      tagPhotoDataUrl: 'data:text/plain;base64,QQ==',
      tagPhotoThumbnailDataUrl: 'data:text/plain;base64,QQ==',
      tagPhotoPurgedAtIso: '',
    }));
    expect(readRow('feed_batches', 'f-3').tag_photo_data_url).toBe('');
    expect(readRow('feed_batches', 'f-3').tag_photo_thumbnail_data_url).toBe('');

    // Valid photo plus unsafe thumbnail uses the photo as the thumbnail.
    upsertFeedBatchRow(db, makeFeedBatch('f-4', {
      tagPhotoDataUrl: FULL,
      tagPhotoThumbnailDataUrl: 'data:text/plain;base64,QQ==',
      tagPhotoPurgedAtIso: '',
    }));
    expect(readRow('feed_batches', 'f-4').tag_photo_thumbnail_data_url).toBe(FULL);

    // Stored row exists with a non-image column and a missing column.
    upsertFeedBatchRow(db, makeFeedBatch('f-5', {
      tagPhotoDataUrl: '',
      tagPhotoThumbnailDataUrl: '',
      tagPhotoPurgedAtIso: '',
    }));
    expect(readRow('feed_batches', 'f-5').tag_photo_data_url).toBe('');

    // An existing row whose stored value is a valid image is restored for both columns.
    upsertFeedBatchRow(db, makeFeedBatch('f-6', {
      tagPhotoDataUrl: FULL,
      tagPhotoThumbnailDataUrl: THUMB,
      tagPhotoPurgedAtIso: '',
    }));
    upsertFeedBatchRow(db, makeFeedBatch('f-6', {
      tagPhotoDataUrl: '',
      tagPhotoThumbnailDataUrl: '',
      tagPhotoPurgedAtIso: '',
    }));
    expect(readRow('feed_batches', 'f-6').tag_photo_data_url).toBe(FULL);
    expect(readRow('feed_batches', 'f-6').tag_photo_thumbnail_data_url).toBe(THUMB);

    // A stored non-image value sanitises to empty, and an empty id skips the lookup.
    db.run("UPDATE feed_batches SET tag_photo_data_url = 'plain', tag_photo_thumbnail_data_url = '' WHERE id = 'f-6'");
    upsertFeedBatchRow(db, makeFeedBatch('f-6', {
      tagPhotoDataUrl: '',
      tagPhotoThumbnailDataUrl: '',
      tagPhotoPurgedAtIso: '',
    }));
    expect(readRow('feed_batches', 'f-6').tag_photo_data_url).toBe('');

    upsertFeedBatchRow(db, makeFeedBatch('', {
      tagPhotoDataUrl: '',
      tagPhotoThumbnailDataUrl: '',
      tagPhotoPurgedAtIso: '',
    }));
    const emptyIdRow = readRow('feed_batches', '');
    expect(emptyIdRow.id).toBe('');
    expect(emptyIdRow.tag_photo_data_url).toBe('');
    expect(emptyIdRow.tag_photo_thumbnail_data_url).toBe('');
  });
});


describe('upsertFeedAllocationRow', () => {
  it('defaults blank strings and invalid or negative quantities, then keeps filled values', () => {
    freshDb();
    upsertFeedAllocationRow(db, {
      ...makeAllocation('fa-1'),
      targetId: undefined,
      targetLabel: undefined,
      quantity: BAD_TEXT,
      unit: undefined,
      notes: undefined,
    } as unknown as FeedAllocation);
    let row = readRow('feed_allocations', 'fa-1');
    expect(row.target_id).toBe('');
    expect(row.target_label).toBe('');
    expect(row.quantity).toBe(0);
    expect(row.unit).toBe('lbs');
    expect(row.notes).toBe('');

    upsertFeedAllocationRow(db, { ...makeAllocation('fa-2'), quantity: -4 } as FeedAllocation);
    expect(readRow('feed_allocations', 'fa-2').quantity).toBe(0);

    upsertFeedAllocationRow(db, {
      ...makeAllocation('fa-3'),
      targetId: 'a-1',
      targetLabel: 'Pen',
      quantity: 2.5,
      unit: 'kg',
      notes: 'fed',
    });
    row = readRow('feed_allocations', 'fa-3');
    expect(row.target_id).toBe('a-1');
    expect(row.quantity).toBe(2.5);
    expect(row.unit).toBe('kg');
    expect(row.notes).toBe('fed');
  });
});


describe('upsertLedgerEntryRow', () => {
  it('writes blanks, defaults invalid strings, and rounds valid and invalid numbers', () => {
    freshDb();
    upsertLedgerEntryRow(db, {
      id: 'le-1',
      species: 'Rabbit',
      dateIso: undefined,
      entryType: 'bogus',
      category: 'bogus',
      amountCents: BAD_TEXT,
      title: undefined,
      vendorOrParty: undefined,
      linkedAnimalId: undefined,
      linkedBreedingId: undefined,
      linkedFeedBatchId: undefined,
      linkedProjectId: undefined,
      receiptPhotoDataUrl: undefined,
      receiptPhotoThumbnailDataUrl: undefined,
      receiptPhotoMimeType: undefined,
      receiptPhotoBytes: undefined,
      notes: undefined,
      createdAt: TS,
      updatedAt: TS,
    } as unknown as LedgerEntry);
    let row = readRow('ledger_entries', 'le-1');
    expect(row.date_iso).toBe('');
    expect(row.entry_type).toBe('expense');
    expect(row.category).toBe('other');
    expect(row.amount_cents).toBe(0);
    expect(row.title).toBe('');
    expect(row.vendor_or_party).toBe('');
    expect(row.receipt_photo_data_url).toBe('');
    expect(row.receipt_photo_bytes).toBe(0);

    upsertLedgerEntryRow(db, {
      ...makeLedgerEntry('le-2'),
      amountCents: -5,
      receiptPhotoDataUrl: FULL,
      receiptPhotoThumbnailDataUrl: THUMB,
      receiptPhotoBytes: -1,
      linkedAnimalId: 'a-1',
      linkedBreedingId: 'b-1',
      linkedFeedBatchId: 'f-1',
      linkedProjectId: 'y-1',
    } as LedgerEntry);
    row = readRow('ledger_entries', 'le-2');
    expect(row.amount_cents).toBe(0);
    expect(row.receipt_photo_bytes).toBe(0);
    expect(row.linked_animal_id).toBe('a-1');
    expect(row.linked_project_id).toBe('y-1');

    upsertLedgerEntryRow(db, {
      ...makeLedgerEntry('le-3'),
      amountCents: 1999.6,
      receiptPhotoDataUrl: FULL,
      receiptPhotoThumbnailDataUrl: THUMB,
      receiptPhotoBytes: 99.4,
      receiptPhotoMimeType: 'image/png',
      notes: 'note',
    } as LedgerEntry);
    row = readRow('ledger_entries', 'le-3');
    expect(row.amount_cents).toBe(2000);
    expect(row.receipt_photo_data_url).toBe(FULL);
    expect(row.receipt_photo_thumbnail_data_url).toBe(THUMB);
    expect(row.receipt_photo_bytes).toBe(99);
    expect(row.receipt_photo_mime_type).toBe('image/png');
  });

  it('covers the receipt photo restore and removal arms', () => {
    freshDb();
    upsertLedgerEntryRow(db, { ...makeLedgerEntry('le-4'), receiptPhotoDataUrl: FULL, receiptPhotoThumbnailDataUrl: THUMB });
    upsertLedgerEntryRow(db, { ...makeLedgerEntry('le-4'), receiptPhotoDataUrl: '', receiptPhotoThumbnailDataUrl: '' });
    expect(readRow('ledger_entries', 'le-4').receipt_photo_data_url).toBe(FULL);
    expect(readRow('ledger_entries', 'le-4').receipt_photo_thumbnail_data_url).toBe(THUMB);

    upsertLedgerEntryRow(db, { ...makeLedgerEntry('le-5'), receiptPhotoDataUrl: '', receiptPhotoThumbnailDataUrl: '' });
    expect(readRow('ledger_entries', 'le-5').receipt_photo_data_url).toBe('');

    upsertLedgerEntryRow(db, { ...makeLedgerEntry('le-6'), receiptPhotoDataUrl: FULL, receiptPhotoThumbnailDataUrl: '' });
    expect(readRow('ledger_entries', 'le-6').receipt_photo_thumbnail_data_url).toBe(FULL);

    upsertLedgerEntryRow(db, { ...makeLedgerEntry('le-7'), receiptPhotoDataUrl: '', receiptPhotoThumbnailDataUrl: THUMB });
    expect(readRow('ledger_entries', 'le-7').receipt_photo_data_url).toBe('');

    upsertLedgerEntryRow(db, { ...makeLedgerEntry('le-8'), receiptPhotoDataUrl: 'data:text/plain;base64,QQ==', receiptPhotoThumbnailDataUrl: 'data:text/plain;base64,QQ==' });
    expect(readRow('ledger_entries', 'le-8').receipt_photo_data_url).toBe('');

    upsertLedgerEntryRow(db, { ...makeLedgerEntry('le-9'), receiptPhotoDataUrl: FULL, receiptPhotoThumbnailDataUrl: 'data:text/plain;base64,QQ==' });
    expect(readRow('ledger_entries', 'le-9').receipt_photo_thumbnail_data_url).toBe(FULL);

    upsertLedgerEntryRow(db, { ...makeLedgerEntry('le-10'), receiptPhotoDataUrl: '', receiptPhotoThumbnailDataUrl: '' });
    expect(readRow('ledger_entries', 'le-10').receipt_photo_data_url).toBe('');

    db.run("UPDATE ledger_entries SET receipt_photo_data_url = 'plain', receipt_photo_thumbnail_data_url = '' WHERE id = 'le-4'");
    upsertLedgerEntryRow(db, { ...makeLedgerEntry('le-4'), receiptPhotoDataUrl: '', receiptPhotoThumbnailDataUrl: '' });
    expect(readRow('ledger_entries', 'le-4').receipt_photo_data_url).toBe('');
  });
});
