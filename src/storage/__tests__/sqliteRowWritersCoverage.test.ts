/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Every domain-to-row writer in `sqliteRowWriters.ts` is driven through its
 * real upsert function into a real SQLite database, checking both the defaulted values a sparse
 * record gets and the rounded or sanitised values a filled record gets.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Coverage sweep backlog suite for `src/storage/sqliteRowWriters.ts`. The module is never mocked
 * and sql.js runs the real schema. Each writer gets one sparse record (hitting the default and
 * fallback arms) and one filled record (hitting the positive arms); numeric guards also get a
 * non-finite and a negative value so both sides of `isFinite(...) && ... > 0` run.
 */
import path from 'node:path';
import initSqlJs, { type Database, type SqlJsStatic } from 'sql.js';
import { afterEach, beforeAll, describe, expect, it, vi } from 'vitest';

vi.mock('sql.js/dist/sql-wasm.wasm?url', () => ({
  default: path.resolve(process.cwd(), 'node_modules/sql.js/dist/sql-wasm.wasm'),
}));

import type {
  Animal,
  AnimalPhoto,
  AnimalReservation,
  BreedingRecord,
  CageLocation,
  CareLog,
  ClientContact,
  FeedAllocation,
  FeedBatch,
  JournalEntry,
  JudgeAssignment,
  JudgeClubContact,
  JudgeExpense,
  LedgerEntry,
  MileageLog,
  ProcessingLog,
  ShowEvent,
  SpeciesProfile,
  WaitlistEntry,
  WoolHarvest,
  WorkspaceSettings,
  WorkspaceTask,
  YouthProjectBook,
} from '../../domain/models';
import { makeAnimal, makeSettings, makeSpeciesProfile } from '../../domain/__tests__/testFixtures';
import { PEDIGREE_SQLITE_SCHEMA } from '../sqliteSchema';
import {
  upsertAnimalPhotoRow,
  upsertAnimalReservationRow,
  upsertAnimalRow,
  upsertBreedingRow,
  upsertCageRow,
  upsertCareLogRow,
  upsertClientContactRow,
  upsertFeedAllocationRow,
  upsertFeedBatchRow,
  upsertJournalEntryRow,
  upsertJudgeAssignmentRow,
  upsertJudgeClubRow,
  upsertJudgeExpenseRow,
  upsertLedgerEntryRow,
  upsertMileageLogRow,
  upsertProcessingLogRow,
  upsertSettingsRow,
  upsertShowRow,
  upsertSpeciesRow,
  upsertTaskRow,
  upsertWaitlistEntryRow,
  upsertWoolHarvestRow,
  upsertYouthProjectBookRow,
} from '../sqliteRowWriters';
import {
  FULL,
  THUMB,
  TS,
  makeAllocation,
  makeBreeding,
  makeCage,
  makeCareLog,
  makeClient,
  makeFeedBatch,
  makeJournal,
  makeJudgeAssignment,
  makeJudgeClub,
  makeJudgeExpense,
  makeLedgerEntry,
  makeMileage,
  makePhoto,
  makeProcessingLog,
  makeReservation,
  makeShow,
  makeTask,
  makeWaitlist,
  makeWool,
  makeYouthBook,
} from './support/collectionFixtures';

const BAD_TEXT = 'not-a-number' as unknown as number;

let SQL: SqlJsStatic;
let db: Database;

beforeAll(async () => {
  SQL = await initSqlJs({
    locateFile: (file: string) => path.resolve(process.cwd(), 'node_modules/sql.js/dist', file),
  });
});

afterEach(() => {
  db?.close();
});

function freshDb(): Database {
  db?.close();
  db = new SQL.Database();
  db.run(PEDIGREE_SQLITE_SCHEMA);
  return db;
}

function readRow(table: string, id: string): Record<string, unknown> {
  const stmt = db.prepare(`SELECT * FROM ${table} WHERE id = ? LIMIT 1`);
  try {
    stmt.bind([id]);
    if (!stmt.step()) return {};
    return stmt.getAsObject() as Record<string, unknown>;
  } finally {
    stmt.free();
  }
}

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

describe('upsertAnimalPhotoRow', () => {
  it('keeps stored images on a blank incoming value and reads missing columns individually', () => {
    freshDb();
    upsertAnimalPhotoRow(db, makePhoto('p-1'));
    upsertAnimalPhotoRow(db, makePhoto('p-0', { dataUrl: '', thumbnailDataUrl: '', isPrimary: false }));
    expect(readRow('animal_photos', 'p-0').is_primary).toBe(0);
    upsertAnimalPhotoRow(db, makePhoto('p-0', { dataUrl: '', thumbnailDataUrl: '' }));
    expect(readRow('animal_photos', 'p-0').data_url).toBe('');
    expect(readRow('animal_photos', 'p-0').thumbnail_data_url).toBe('');
    expect(readRow('animal_photos', 'p-1').data_url).toBe(FULL);

    upsertAnimalPhotoRow(db, makePhoto('p-1', { dataUrl: '', thumbnailDataUrl: '' }));
    expect(readRow('animal_photos', 'p-1').data_url).toBe(FULL);
    expect(readRow('animal_photos', 'p-1').thumbnail_data_url).toBe(THUMB);

    upsertAnimalPhotoRow(db, makePhoto('p-1', { dataUrl: '', thumbnailDataUrl: THUMB }));
    expect(readRow('animal_photos', 'p-1').data_url).toBe(FULL);

    upsertAnimalPhotoRow(db, makePhoto('p-1', { dataUrl: FULL, thumbnailDataUrl: '' }));
    expect(readRow('animal_photos', 'p-1').thumbnail_data_url).toBe(THUMB);

    upsertAnimalPhotoRow(db, makePhoto('p-new', { dataUrl: '', thumbnailDataUrl: '' }));
    const row = readRow('animal_photos', 'p-new');
    expect(row.data_url).toBe('');
    expect(row.thumbnail_data_url).toBe('');
    expect(row.is_primary).toBe(1);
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

describe('upsertBreedingRow', () => {
  it('writes blanks, invalid and negative values as defaults and rounds positives', () => {
    freshDb();
    upsertBreedingRow(db, {
      ...makeBreeding('b-1'),
      weanedDateIso: undefined,
      serviceFeeCents: undefined,
      serviceFeeDirection: undefined,
      ultrasoundDateIso: undefined,
      ultrasoundResult: undefined,
      ultrasoundFetalCount: undefined,
      ultrasoundProjectedDueIso: undefined,
      palpationDateIso: undefined,
      palpationResult: undefined,
      litterWeightMilestones: undefined,
    } as unknown as BreedingRecord);
    let row = readRow('breedings', 'b-1');
    expect(row.weaned_date_iso).toBe('');
    expect(row.service_fee_cents).toBe(0);
    expect(row.service_fee_direction).toBe('none');
    expect(row.ultrasound_fetal_count).toBe(0);
    expect(row.litter_weight_milestones_json).toBe('[]');

    upsertBreedingRow(db, {
      ...makeBreeding('b-2'),
      weanedDateIso: '2026-03-01',
      serviceFeeCents: -5,
      serviceFeeDirection: 'paid',
      ultrasoundDateIso: '2026-02-20',
      ultrasoundResult: 'Positive',
      ultrasoundFetalCount: -2,
      ultrasoundProjectedDueIso: '2026-03-04',
      palpationDateIso: '2026-02-15',
      palpationResult: 'Probably pregnant',
      litterWeightMilestones: [],
      offspringCreated: true,
    } as unknown as BreedingRecord);
    row = readRow('breedings', 'b-2');
    expect(row.service_fee_cents).toBe(0);
    expect(row.service_fee_direction).toBe('paid');
    expect(row.ultrasound_result).toBe('Positive');
    expect(row.ultrasound_fetal_count).toBe(0);
    expect(row.offspring_created).toBe(1);

    upsertBreedingRow(db, {
      ...makeBreeding('b-3'),
      serviceFeeCents: 150.6,
      ultrasoundFetalCount: 4.6,
    } as BreedingRecord);
    row = readRow('breedings', 'b-3');
    expect(row.service_fee_cents).toBe(151);
    expect(row.ultrasound_fetal_count).toBe(5);
  });
});

describe('upsertTaskRow', () => {
  it('writes a sparse task and a completed filled task', () => {
    freshDb();
    upsertTaskRow(db, {
      ...makeTask('t-1'),
      startDateIso: undefined,
      completed: false,
    } as unknown as WorkspaceTask);
    expect(readRow('workspace_tasks', 't-1').start_date_iso).toBe('');
    expect(readRow('workspace_tasks', 't-1').completed).toBe(0);

    upsertTaskRow(db, { ...makeTask('t-2'), startDateIso: '2026-02-01', completed: true });
    expect(readRow('workspace_tasks', 't-2').start_date_iso).toBe('2026-02-01');
    expect(readRow('workspace_tasks', 't-2').completed).toBe(1);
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

describe('upsertProcessingLogRow', () => {
  it('defaults blanks, invalid values and out-of-range counts', () => {
    freshDb();
    upsertProcessingLogRow(db, {
      id: 'pl-1',
      species: 'Rabbit',
      title: undefined,
      linkedAnimalId: undefined,
      linkedBreedingId: undefined,
      scheduledDateIso: undefined,
      harvestDateIso: undefined,
      status: 'bogus',
      animalCount: BAD_TEXT,
      liveWeightGrams: BAD_TEXT,
      dressedWeightGrams: -1,
      dressOutPercent: BAD_TEXT,
      peltCount: -1,
      peltGrade: 'bogus',
      peltColorNotes: undefined,
      processingCostCents: undefined,
      meatValueCents: undefined,
      peltValueCents: undefined,
      notes: undefined,
      createdAt: TS,
      updatedAt: TS,
    } as unknown as ProcessingLog);
    const row = readRow('processing_logs', 'pl-1');
    expect(row.title).toBe('');
    expect(row.linked_animal_id).toBe('');
    expect(row.status).toBe('Processed');
    expect(row.animal_count).toBe(1);
    expect(row.live_weight_grams).toBe(0);
    expect(row.dressed_weight_grams).toBe(0);
    expect(row.dress_out_percent).toBe(0);
    expect(row.pelt_count).toBe(0);
    expect(row.pelt_grade).toBe('');
    expect(row.processing_cost_cents).toBe(0);
    expect(row.meat_value_cents).toBe(0);
    expect(row.pelt_value_cents).toBe(0);
  });

  it('rounds positive fields and treats a zero count and negative percent as defaults', () => {
    freshDb();
    upsertProcessingLogRow(db, {
      ...makeProcessingLog('pl-2'),
      animalCount: 0,
      dressOutPercent: -10,
      processingCostCents: -1,
      meatValueCents: -1,
      peltValueCents: -1,
    } as ProcessingLog);
    let row = readRow('processing_logs', 'pl-2');
    expect(row.animal_count).toBe(1);
    expect(row.dress_out_percent).toBe(0);
    expect(row.processing_cost_cents).toBe(0);
    expect(row.meat_value_cents).toBe(0);
    expect(row.pelt_value_cents).toBe(0);

    upsertProcessingLogRow(db, {
      ...makeProcessingLog('pl-3'),
      title: 'Batch',
      linkedAnimalId: 'a-1',
      linkedBreedingId: 'b-1',
      scheduledDateIso: '2026-02-01',
      harvestDateIso: '2026-02-02',
      status: 'Scheduled',
      animalCount: 2.6,
      liveWeightGrams: 4000.4,
      dressedWeightGrams: 2000.6,
      dressOutPercent: 50.5,
      peltCount: 2.4,
      peltGrade: 'Prime',
      peltColorNotes: 'white',
      processingCostCents: 100.6,
      meatValueCents: 200.4,
      peltValueCents: 50.5,
      notes: 'note',
    } as ProcessingLog);
    row = readRow('processing_logs', 'pl-3');
    expect(row.animal_count).toBe(3);
    expect(row.live_weight_grams).toBe(4000);
    expect(row.dressed_weight_grams).toBe(2001);
    expect(row.dress_out_percent).toBe(50.5);
    expect(row.pelt_grade).toBe('Prime');
    expect(row.processing_cost_cents).toBe(101);
    expect(row.meat_value_cents).toBe(200);
    expect(row.pelt_value_cents).toBe(51);
    expect(row.scheduled_date_iso).toBe('2026-02-01');
    expect(row.pelt_color_notes).toBe('white');
  });
});

describe('upsertYouthProjectBookRow', () => {
  it('defaults blanks, invalid numbers and non-array lists, then keeps completed values', () => {
    freshDb();
    upsertYouthProjectBookRow(db, {
      id: 'yp-1',
      species: 'Rabbit',
      organization: 'bogus',
      projectTitle: undefined,
      memberName: undefined,
      clubOrChapter: undefined,
      leaderOrAdvisor: undefined,
      projectYear: undefined,
      startDateIso: undefined,
      endDateIso: undefined,
      status: 'Active',
      linkedAnimalIds: 'nope',
      linkedBreedingIds: 'nope',
      startingInventoryValueCents: BAD_TEXT,
      endingInventoryValueCents: -1,
      feedLogs: 'nope',
      goalsAndReflection: undefined,
      showAndCommunityNotes: undefined,
      notes: undefined,
      createdAt: TS,
      updatedAt: TS,
    } as unknown as YouthProjectBook);
    let row = readRow('youth_project_books', 'yp-1');
    expect(row.organization).toBe('4-H');
    expect(row.project_title).toBe('');
    expect(row.member_name).toBe('');
    expect(row.status).toBe('Active');
    expect(row.linked_animal_ids_json).toBe('[]');
    expect(row.linked_breeding_ids_json).toBe('[]');
    expect(row.starting_inventory_value_cents).toBe(0);
    expect(row.ending_inventory_value_cents).toBe(0);
    expect(row.feed_logs_json).toBe('[]');

    upsertYouthProjectBookRow(db, {
      ...makeYouthBook('yp-2'),
      organization: 'FFA',
      projectTitle: 'Pen',
      memberName: 'Ada',
      clubOrChapter: 'Club',
      leaderOrAdvisor: 'Leader',
      projectYear: '2026',
      startDateIso: '2026-01-01',
      endDateIso: '2026-06-01',
      status: 'Completed',
      linkedAnimalIds: ['a-1'],
      linkedBreedingIds: ['b-1'],
      startingInventoryValueCents: 100.4,
      endingInventoryValueCents: 150.6,
      feedLogs: [],
      goalsAndReflection: 'goal',
      showAndCommunityNotes: 'show',
      notes: 'note',
    });
    row = readRow('youth_project_books', 'yp-2');
    expect(row.organization).toBe('FFA');
    expect(row.status).toBe('Completed');
    expect(row.linked_animal_ids_json).toBe('["a-1"]');
    expect(row.starting_inventory_value_cents).toBe(100);
    expect(row.ending_inventory_value_cents).toBe(151);
    expect(row.goals_and_reflection).toBe('goal');
  });
});

describe('upsertClientContactRow', () => {
  it('defaults blanks, invalid contact kinds and non-array tags, then keeps filled values', () => {
    freshDb();
    upsertClientContactRow(db, {
      id: 'cc-1',
      species: 'Rabbit',
      fullName: undefined,
      ranchOrHerdName: undefined,
      email: undefined,
      phone: undefined,
      preferredContact: 'bogus',
      clientKind: 'bogus',
      cityState: undefined,
      shippingAddress: undefined,
      tags: 'nope',
      notes: undefined,
      createdAt: TS,
      updatedAt: TS,
    } as unknown as ClientContact);
    let row = readRow('client_contacts', 'cc-1');
    expect(row.full_name).toBe('');
    expect(row.preferred_contact).toBe('sms');
    expect(row.client_kind).toBe('pet_buyer');
    expect(row.tags_json).toBe('[]');

    upsertClientContactRow(db, {
      ...makeClient('cc-2'),
      fullName: 'Ada',
      ranchOrHerdName: 'Ranch',
      email: 'a@b.test',
      phone: '555',
      preferredContact: 'email',
      clientKind: 'show_breeder',
      cityState: 'Town, ST',
      shippingAddress: '1 Road',
      tags: ['repeat'],
      notes: 'note',
    });
    row = readRow('client_contacts', 'cc-2');
    expect(row.full_name).toBe('Ada');
    expect(row.preferred_contact).toBe('email');
    expect(row.client_kind).toBe('show_breeder');
    expect(row.tags_json).toBe('["repeat"]');
    expect(row.shipping_address).toBe('1 Road');
  });
});

describe('upsertWaitlistEntryRow', () => {
  it('normalises sex, rank, status, intent and budget for invalid and filled values', () => {
    freshDb();
    upsertWaitlistEntryRow(db, {
      id: 'wl-1',
      species: 'Rabbit',
      clientId: undefined,
      clientName: undefined,
      priorityRank: BAD_TEXT,
      status: 'bogus',
      intent: 'bogus',
      desiredBreed: undefined,
      desiredVariety: undefined,
      preferredSex: 'Any',
      preferredBreedingId: undefined,
      requestedByDateIso: undefined,
      inquiryDateIso: undefined,
      followUpDateIso: undefined,
      lastContactedDateIso: undefined,
      maxBudgetCents: undefined,
      notes: undefined,
      createdAt: TS,
      updatedAt: TS,
    } as unknown as WaitlistEntry);
    let row = readRow('waitlist_entries', 'wl-1');
    expect(row.client_id).toBe('');
    expect(row.priority_rank).toBe(1);
    expect(row.status).toBe('Active');
    expect(row.intent).toBe('Show / Breeding');
    expect(row.preferred_sex).toBe('Any');
    expect(row.max_budget_cents).toBe(0);

    upsertWaitlistEntryRow(db, {
      ...makeWaitlist('wl-2'),
      priorityRank: -2,
      preferredSex: 'Other' as never,
      maxBudgetCents: -5,
      clientId: 'c-1',
      clientName: 'Ada',
      desiredBreed: 'Rex',
      desiredVariety: 'Castor',
      preferredBreedingId: 'b-1',
      requestedByDateIso: '2026-02-01',
      inquiryDateIso: '2026-02-02',
      followUpDateIso: '2026-02-03',
      lastContactedDateIso: '2026-02-04',
      notes: 'note',
    } as WaitlistEntry);
    row = readRow('waitlist_entries', 'wl-2');
    expect(row.priority_rank).toBe(1);
    expect(row.preferred_sex).toBe('Any');
    expect(row.max_budget_cents).toBe(0);
    expect(row.desired_breed).toBe('Rex');
    expect(row.last_contacted_date_iso).toBe('2026-02-04');

    for (const [id, sex] of [['wl-3', 'Male'], ['wl-4', 'Female']] as const) {
      upsertWaitlistEntryRow(db, { ...makeWaitlist(id), preferredSex: sex });
      expect(readRow('waitlist_entries', id).preferred_sex).toBe(sex);
    }

    upsertWaitlistEntryRow(db, {
      ...makeWaitlist('wl-5'),
      priorityRank: 3.6,
      maxBudgetCents: 5000.6,
    });
    row = readRow('waitlist_entries', 'wl-5');
    expect(row.priority_rank).toBe(4);
    expect(row.max_budget_cents).toBe(5001);
  });
});

describe('upsertAnimalReservationRow', () => {
  it('defaults blanks and invalid numbers, and keeps rounded filled values', () => {
    freshDb();
    upsertAnimalReservationRow(db, {
      id: 'ar-1',
      species: 'Rabbit',
      agreementNumber: undefined,
      clientId: undefined,
      clientName: undefined,
      waitlistEntryId: undefined,
      animalId: undefined,
      breedingId: undefined,
      pickOrder: 0,
      itemLabel: undefined,
      status: 'bogus',
      reservedDateIso: undefined,
      holdExpiresDateIso: undefined,
      totalPriceCents: BAD_TEXT,
      depositRequiredCents: -1,
      depositPaidCents: BAD_TEXT,
      depositDueDateIso: undefined,
      depositPaidDateIso: undefined,
      pickupScheduledDateIso: undefined,
      completedDateIso: undefined,
      balanceReminderDateIso: undefined,
      paymentMethod: undefined,
      ledgerEntryId: undefined,
      termsSummary: undefined,
      healthGuaranteeNotes: undefined,
      notes: undefined,
      createdAt: TS,
      updatedAt: TS,
    } as unknown as AnimalReservation);
    let row = readRow('animal_reservations', 'ar-1');
    expect(row.agreement_number).toBe('');
    expect(row.pick_order).toBe(0);
    expect(row.status).toBe('Pending Deposit');
    expect(row.total_price_cents).toBe(0);
    expect(row.deposit_required_cents).toBe(0);
    expect(row.deposit_paid_cents).toBe(0);

    upsertAnimalReservationRow(db, {
      ...makeReservation('ar-2'),
      agreementNumber: 'SA-2',
      clientId: 'c-1',
      clientName: 'Ada',
      waitlistEntryId: 'wl-1',
      animalId: 'a-1',
      breedingId: 'b-1',
      pickOrder: -2,
      itemLabel: 'Pick',
      status: 'Picked Up / Completed',
      reservedDateIso: '2026-02-01',
      holdExpiresDateIso: '2026-02-08',
      totalPriceCents: 6000.4,
      depositRequiredCents: 5000.6,
      depositPaidCents: 2500.4,
      depositDueDateIso: '2026-02-02',
      depositPaidDateIso: '2026-02-03',
      pickupScheduledDateIso: '2026-03-01',
      completedDateIso: '2026-03-02',
      balanceReminderDateIso: '2026-02-20',
      paymentMethod: 'cash',
      ledgerEntryId: 'le-1',
      termsSummary: 'terms',
      healthGuaranteeNotes: 'health',
      notes: 'note',
    });
    row = readRow('animal_reservations', 'ar-2');
    expect(row.pick_order).toBe(0);
    expect(row.status).toBe('Picked Up / Completed');
    expect(row.total_price_cents).toBe(6000);
    expect(row.deposit_required_cents).toBe(5001);
    expect(row.deposit_paid_cents).toBe(2500);
    expect(row.payment_method).toBe('cash');
    expect(row.health_guarantee_notes).toBe('health');

    upsertAnimalReservationRow(db, { ...makeReservation('ar-3'), pickOrder: 2.6 });
    expect(readRow('animal_reservations', 'ar-3').pick_order).toBe(3);
  });
});

describe('upsertWoolHarvestRow', () => {
  it('defaults blanks, invalid and negative values, and keeps positive measurements', () => {
    freshDb();
    upsertWoolHarvestRow(db, {
      id: 'wh-1',
      species: 'Rabbit',
      animalId: undefined,
      harvestDateIso: undefined,
      shearingIntervalDays: '5' as unknown as number,
      primeWeightGrams: BAD_TEXT,
      gradeWeightGrams: -1,
      harvestMethod: 'bogus',
      stapleLengthMm: '20' as unknown as number,
      iagarbScore: undefined,
      witnessedBy: undefined,
      notes: undefined,
      createdAt: TS,
      updatedAt: TS,
    } as unknown as WoolHarvest);
    let row = readRow('wool_harvests', 'wh-1');
    expect(row.animal_id).toBe('');
    expect(row.shearing_interval_days).toBe(0);
    expect(row.prime_weight_grams).toBe(0);
    expect(row.grade_weight_grams).toBe(0);
    expect(row.harvest_method).toBe('Shear');
    expect(row.staple_length_mm).toBe(0);
    expect(row.iagarb_score_json).toBe('{}');

    upsertWoolHarvestRow(db, {
      ...makeWool('wh-2'),
      shearingIntervalDays: -1,
      stapleLengthMm: -1,
      primeWeightGrams: -1,
      gradeWeightGrams: 0,
      iagarbScore: { weightPts: 20 } as never,
    } as unknown as WoolHarvest);
    row = readRow('wool_harvests', 'wh-2');
    expect(row.shearing_interval_days).toBe(0);
    expect(row.staple_length_mm).toBe(0);
    expect(row.prime_weight_grams).toBe(0);
    expect(row.iagarb_score_json).not.toBe('{}');

    upsertWoolHarvestRow(db, {
      ...makeWool('wh-3'),
      animalId: 'a-1',
      harvestDateIso: '2026-02-01',
      shearingIntervalDays: 180.6,
      primeWeightGrams: 100.4,
      gradeWeightGrams: 20.6,
      harvestMethod: 'Brush / Comb',
      stapleLengthMm: 25.5,
      iagarbScore: { weightPts: 20 } as never,
      witnessedBy: 'Ada',
      notes: 'note',
    } as WoolHarvest);
    row = readRow('wool_harvests', 'wh-3');
    expect(row.shearing_interval_days).toBe(181);
    expect(row.prime_weight_grams).toBe(100);
    expect(row.grade_weight_grams).toBe(21);
    expect(row.harvest_method).toBe('Brush / Comb');
    expect(row.staple_length_mm).toBe(25.5);
    expect(row.witnessed_by).toBe('Ada');
  });
});

describe('upsertMileageLogRow', () => {
  it('defaults blanks, invalid and negative values, and keeps rounded filled values', () => {
    freshDb();
    upsertMileageLogRow(db, {
      id: 'ml-1',
      species: 'Rabbit',
      dateIso: undefined,
      purpose: 'bogus',
      origin: undefined,
      destination: undefined,
      roundTrip: false,
      miles: BAD_TEXT,
      odometerStart: undefined,
      odometerEnd: null as unknown as number,
      rateCentsPerMile: BAD_TEXT,
      parkingAndTollsCents: undefined,
      linkedShowId: undefined,
      linkedClientId: undefined,
      vehicleLabel: undefined,
      taxDeductible: false,
      notes: undefined,
      createdAt: TS,
      updatedAt: TS,
    } as unknown as MileageLog);
    let row = readRow('mileage_logs', 'ml-1');
    expect(row.date_iso).toBe('');
    expect(row.purpose).toBe('Show Travel');
    expect(row.origin).toBe('');
    expect(row.round_trip).toBe(0);
    expect(row.miles).toBe(0);
    expect(row.odometer_start).toBeNull();
    expect(row.odometer_end).toBeNull();
    expect(row.rate_cents_per_mile).toBe(70);
    expect(row.parking_and_tolls_cents).toBe(0);
    expect(row.tax_deductible).toBe(0);

    upsertMileageLogRow(db, {
      ...makeMileage('ml-2'),
      roundTrip: false,
      miles: -1,
      odometerStart: -1,
      odometerEnd: 'abc' as unknown as number,
      rateCentsPerMile: -2,
      parkingAndTollsCents: -3,
      taxDeductible: true,
    } as MileageLog);
    row = readRow('mileage_logs', 'ml-2');
    expect(row.round_trip).toBe(0);
    expect(row.miles).toBe(0);
    expect(row.odometer_start).toBeNull();
    expect(row.odometer_end).toBeNull();
    expect(row.rate_cents_per_mile).toBe(70);
    expect(row.parking_and_tolls_cents).toBe(0);
    expect(row.tax_deductible).toBe(1);

    upsertMileageLogRow(db, {
      ...makeMileage('ml-3'),
      dateIso: '2026-02-01',
      purpose: 'Show Travel',
      origin: 'Home',
      destination: 'Fair',
      roundTrip: true,
      miles: 12.345,
      odometerStart: 100.25,
      odometerEnd: 112.6,
      rateCentsPerMile: 67.6,
      parkingAndTollsCents: 5.6,
      linkedShowId: 's-1',
      linkedClientId: 'c-1',
      vehicleLabel: 'Truck',
      notes: 'note',
      taxDeductible: undefined as unknown as boolean,
    });
    row = readRow('mileage_logs', 'ml-3');
    expect(row.round_trip).toBe(1);
    expect(row.miles).toBe(12.3);
    expect(row.odometer_start).toBe(100.3);
    expect(row.odometer_end).toBe(112.6);
    expect(row.rate_cents_per_mile).toBe(68);
    expect(row.parking_and_tolls_cents).toBe(6);
    expect(row.linked_show_id).toBe('s-1');
    expect(row.vehicle_label).toBe('Truck');
    expect(row.tax_deductible).toBe(1);

    upsertMileageLogRow(db, { ...makeMileage('ml-4'), rateCentsPerMile: 0, parkingAndTollsCents: 0 });
    row = readRow('mileage_logs', 'ml-4');
    expect(row.rate_cents_per_mile).toBe(0);
    expect(row.parking_and_tolls_cents).toBe(0);
  });
});

describe('upsertJournalEntryRow', () => {
  it('defaults blanks, invalid categories and non-array lists, then keeps filled values', () => {
    freshDb();
    upsertJournalEntryRow(db, {
      id: 'je-1',
      species: 'Rabbit',
      entryDateIso: undefined,
      title: undefined,
      body: undefined,
      colorCategory: 'bogus',
      starRating: 'bogus' as unknown as number,
      tags: 'nope',
      pinned: false,
      linkedAnimalIds: 'nope',
      createdAt: TS,
      updatedAt: TS,
    } as unknown as JournalEntry);
    let row = readRow('journal_entries', 'je-1');
    expect(row.entry_date_iso).toBe('');
    expect(row.title).toBe('Journal Entry');
    expect(row.body).toBe('');
    expect(row.color_category).toBe('sage');
    expect(row.star_rating).toBe(0);
    expect(row.tags_json).toBe('["nope"]');
    expect(row.pinned).toBe(0);
    expect(row.linked_animal_ids_json).toBe('[]');

    upsertJournalEntryRow(db, {
      ...makeJournal('je-2'),
      entryDateIso: '2026-02-01',
      title: 'Note',
      body: 'Body',
      colorCategory: 'sky',
      starRating: 4,
      tags: ['tag'],
      pinned: true,
      linkedAnimalIds: ['a-1'],
    } as JournalEntry);
    row = readRow('journal_entries', 'je-2');
    expect(row.title).toBe('Note');
    expect(row.body).toBe('Body');
    expect(row.color_category).toBe('sky');
    expect(row.star_rating).toBe(4);
    expect(row.tags_json).toBe('["tag"]');
    expect(row.pinned).toBe(1);
    expect(row.linked_animal_ids_json).toBe('["a-1"]');
  });
});

describe('judge writers', () => {
  it('writes normalized judge clubs and falls back when the normalizer rejects the row', () => {
    freshDb();
    upsertJudgeClubRow(db, makeJudgeClub('jc-1'));
    let row = readRow('judge_clubs', 'jc-1');
    expect(row.club_name).toBe('River Valley');
    expect(row.sanctioning_body).toBe('ARBA');

    upsertJudgeClubRow(db, {
      ...makeJudgeClub('jc-2'),
      sanctioningBody: undefined,
      contactPerson: undefined,
      roleTitle: undefined,
      email: undefined,
      phone: undefined,
      cityState: undefined,
      venueName: undefined,
      notes: undefined,
      clubName: '',
    } as unknown as JudgeClubContact);
    row = readRow('judge_clubs', 'jc-2');
    expect(row.club_name).toBe('');
    expect(row.sanctioning_body).toBe('ARBA');
    expect(row.contact_person).toBe('');
  });

  it('writes normalized judge assignments and falls back when the normalizer rejects the row', () => {
    freshDb();
    upsertJudgeAssignmentRow(db, {
      ...makeJudgeAssignment('ja-1'),
      clubId: 'jc-1',
      clubName: 'River Valley',
      location: 'Fair',
      venueAddress: '1 Road',
      assignmentRole: 'Judge',
      breedsAssigned: 'Rex',
      bidSubmittedDateIso: '2026-01-01',
      bidResponseDueIso: '2026-01-15',
      contractNumber: 'C-1',
      contractSignedDateIso: '2026-01-20',
      judgingFeeCents: 50000,
      perDiemCents: 5000,
      hotelProvided: true,
      linkedMileageLogId: 'ml-1',
      feePaid: true,
      feePaidDateIso: '2026-04-02',
      contractTermsSummary: 'terms',
      notes: 'note',
    });
    let row = readRow('judge_assignments', 'ja-1');
    expect(row.club_id).toBe('jc-1');
    expect(row.hotel_provided).toBe(1);
    expect(row.fee_paid).toBe(1);
    expect(row.linked_mileage_log_id).toBe('ml-1');
    expect(row.contract_terms_summary).toBe('terms');

    upsertJudgeAssignmentRow(db, {
      ...makeJudgeAssignment('ja-2'),
      showName: '',
      sanctioningBody: undefined,
      clubId: undefined,
      clubName: undefined,
      showDateIso: undefined,
      endDateIso: undefined,
      location: undefined,
      venueAddress: undefined,
      assignmentRole: undefined,
      breedsAssigned: undefined,
      bidSubmittedDateIso: undefined,
      bidResponseDueIso: undefined,
      contractNumber: undefined,
      contractSignedDateIso: undefined,
      linkedMileageLogId: undefined,
      feePaidDateIso: undefined,
      contractTermsSummary: undefined,
      notes: undefined,
      hotelProvided: false,
      feePaid: false,
    } as unknown as JudgeAssignment);
    row = readRow('judge_assignments', 'ja-2');
    expect(row.show_name).toBe('');
    expect(row.sanctioning_body).toBe('ARBA');
    expect(row.hotel_provided).toBe(0);
    expect(row.fee_paid).toBe(0);
    expect(row.club_id).toBe('');
  });

  it('writes normalized judge expenses and falls back when the normalizer rejects the row', () => {
    freshDb();
    upsertJudgeExpenseRow(db, {
      ...makeJudgeExpense('jx-1'),
      assignmentId: 'ja-1',
      dateIso: '2026-02-01',
      category: 'Lodging / Hotel',
      description: 'Hotel',
      vendor: 'Hotel Co',
      amountCents: 1500,
      reimbursable: true,
      reimbursed: true,
      reimbursedDateIso: '2026-02-10',
      taxDeductible: true,
      notes: 'note',
    });
    let row = readRow('judge_expenses', 'jx-1');
    expect(row.assignment_id).toBe('ja-1');
    expect(row.vendor).toBe('Hotel Co');
    expect(row.amount_cents).toBe(1500);
    expect(row.reimbursable).toBe(1);
    expect(row.reimbursed).toBe(1);
    expect(row.tax_deductible).toBe(1);

    upsertJudgeExpenseRow(db, {
      ...makeJudgeExpense('jx-2'),
      description: '',
      assignmentId: undefined,
      dateIso: undefined,
      category: 'Other',
      vendor: undefined,
      reimbursable: false,
      reimbursed: false,
      reimbursedDateIso: undefined,
      taxDeductible: false,
      notes: undefined,
    } as unknown as JudgeExpense);
    row = readRow('judge_expenses', 'jx-2');
    expect(row.description).toBe('');
    expect(row.assignment_id).toBe('');
    expect(row.reimbursable).toBe(0);
    expect(row.reimbursed).toBe(0);
    expect(row.tax_deductible).toBe(0);
  });
});
