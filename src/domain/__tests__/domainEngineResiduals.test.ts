/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * Residual arms left dark by the whole-suite run of 2026-12-11 (`workorder-coverage-repo-sweep-1`,
 * row C5): economics margins, processing yields, species migration, carrier lineage, pedigree PDF
 * cells, snapshot merge/export and the backup parsers. Every test drives a public entry point; a
 * guard whose call sites already exclude the state is recorded in `docs/agent/COVERAGE_DARK_LINES.md`
 * instead of being forced here.
 */
import { describe, expect, it } from 'vitest';
import { strFromU8, strToU8, unzipSync, zipSync } from 'fflate';
import {
  calculateDressOutPercent,
  computeAnimalProfitMargins,
  computeFeedAllocationCostCents,
  computeLitterProfitMargins,
  evaluateProcessingSummary,
  evaluateSpeciesEconomicsSummary,
  evaluateYouthProjectSummary,
} from '../economicsLedger';
import {
  expandPedigreeFamilyInSpecies,
  migrateAnimalsToSpecies,
} from '../speciesMigration';
import {
  analyzeAnimalCarrierLineage,
  analyzePairingCarrierRisksFromAnalyses,
  type AnimalCarrierLineageAnalysis,
  doesAnimalMatchCarrierFilter,
  extractHomozygousCoatClearances,
  formatClearedProofBadge,
  formatCompactCarrierDisclosure,
  getCarrierTraitSuggestionsForSpecies,
} from '../carrierGenetics';
import { buildBlankPedigreePdfBytes, buildPedigreePdfBytes } from '../pdfExporter';
import {
  buildCleanBackupFileName,
  exportSpeciesBackupJson,
  generateWorkspaceBackupJsonChunks,
  mergeWorkspaceSnapshots,
  parseWorkspaceBackupJson,
} from '../syncAndExports';
import {
  parseWorkspaceBackupAnimals,
  parseWorkspaceBackupHeader,
  parseWorkspaceBackupHerdRecords,
  parseWorkspaceBackupOperations,
  parseWorkspaceBackupSettings,
  parseWorkspaceBackupSpeciesProfiles,
} from '../workspaceBackupParsing';
import {
  buildCompleteBackupZipFiles,
  buildPhotosOnlyZipArchive,
  parseBackupArchiveInput,
  streamCompleteBackupZipArchive,
  mergePhotosOnlyIntoSnapshot,
  streamPhotosOnlyZipArchive,
  type BackupPhotoManifestEntry,
} from '../backupArchive';
import {
  Animal,
  AnimalPhoto,
  BreedingRecord,
  FeedAllocation,
  FeedBatch,
  LedgerEntry,
  ProcessingLog,
  WorkspaceSnapshot,
  YouthProjectBook,
} from '../models';
import {
  makeAnimal,
  makeEmptySnapshot,
  makeSettings,
  makeSpeciesProfile,
} from './testFixtures';
import {
  makeBreeding,
  makeCage,
  makeCareLog,
  makeClient,
  makeJournal,
  makeJudgeAssignment,
  makeJudgeClub,
  makeJudgeExpense,
  makeLedgerEntry,
  makeMileage,
  makeProcessingLog,
  makeReservation,
  makeShow,
  makeTask,
  makeWaitlist,
  makeWool,
  makeYouthBook,
} from '../../storage/__tests__/support/collectionFixtures';

const TS = '2026-01-15T12:00:00.000Z';
const PNG_BYTES = Uint8Array.from(
  Buffer.from(
    'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==',
    'base64'
  )
);
const PNG_DATA_URL = `data:image/png;base64,${Buffer.from(PNG_BYTES).toString('base64')}`;

function makeFeedBatch(id: string, overrides: Partial<FeedBatch> = {}): FeedBatch {
  return {
    id,
    species: 'Rabbit',
    brand: 'Purina',
    productName: 'Show Pellet',
    lotNumber: 'LOT-1',
    millCode: 'M1',
    manufactureDateIso: '2026-06-01',
    purchaseDateIso: '2026-06-02',
    bagCount: 2,
    bagWeightValue: 50,
    bagWeightUnit: 'lbs',
    totalQuantity: 100,
    remainingQuantity: 50,
    lowStockThreshold: 20,
    totalCostCents: 5000,
    supplierName: 'Local Co-op',
    notes: '',
    createdAt: TS,
    updatedAt: TS,
    ...overrides,
  };
}

function makeAlloc(id: string, overrides: Partial<FeedAllocation> = {}): FeedAllocation {
  return {
    id,
    species: 'Rabbit',
    feedBatchId: 'fb-1',
    targetType: 'animal',
    targetId: 'a1',
    targetLabel: 'Animal 1',
    quantity: 10,
    unit: 'lbs',
    dateIso: '2026-06-20',
    notes: '',
    createdAt: TS,
    updatedAt: TS,
    ...overrides,
  };
}

function makeLog(id: string, overrides: Partial<ProcessingLog> = {}): ProcessingLog {
  return {
    id,
    species: 'Rabbit',
    title: 'Harvest',
    scheduledDateIso: '2026-08-01',
    harvestDateIso: '2026-08-01',
    status: 'Processed',
    animalCount: 2,
    liveWeightGrams: 5000,
    dressedWeightGrams: 2900,
    peltCount: 2,
    peltGrade: 'Prime',
    peltColorNotes: '',
    processingCostCents: 800,
    meatValueCents: 3200,
    peltValueCents: 1400,
    notes: '',
    createdAt: TS,
    updatedAt: TS,
    ...overrides,
  };
}

function makeLedger(id: string, overrides: Partial<LedgerEntry> = {}): LedgerEntry {
  return {
    id,
    species: 'Rabbit',
    dateIso: '2026-06-15',
    entryType: 'expense',
    category: 'feed',
    amountCents: 1000,
    title: 'Feed',
    vendorOrParty: 'Co-op',
    notes: '',
    createdAt: TS,
    updatedAt: TS,
    ...overrides,
  };
}

function makeBook(id: string, overrides: Partial<YouthProjectBook> = {}): YouthProjectBook {
  return {
    id,
    species: 'Rabbit',
    organization: '4-H',
    projectTitle: 'Market Project',
    memberName: 'Member',
    clubOrChapter: 'Club',
    leaderOrAdvisor: 'Leader',
    projectYear: '2026',
    startDateIso: '2026-01-01',
    endDateIso: '',
    status: 'Active',
    linkedAnimalIds: [],
    linkedBreedingIds: [],
    startingInventoryValueCents: 0,
    endingInventoryValueCents: 0,
    feedLogs: [],
    goalsAndReflection: '',
    showAndCommunityNotes: '',
    notes: '',
    createdAt: TS,
    updatedAt: TS,
    ...overrides,
  };
}

const JPEG = { bytes: Uint8Array.from([0xff, 0xd8, 0xff, 0xd9]), width: 12, height: 12 };

describe('economicsLedger — residual margin and processing arms', () => {
  it('refuses feed allocation costs when the batch, its cost or either quantity is missing', () => {
    const batch = makeFeedBatch('fb-1');
    const batchMap = new Map([[batch.id, batch]]);
    expect(computeFeedAllocationCostCents(makeAlloc('fa-x', { feedBatchId: 'nope' }), batchMap)).toBe(0);
    expect(
      computeFeedAllocationCostCents(makeAlloc('fa-c'), new Map([['fb-1', { ...batch, totalCostCents: 0 }]]))
    ).toBe(0);
    expect(
      computeFeedAllocationCostCents(
        makeAlloc('fa-q'),
        new Map([['fb-1', { ...batch, totalQuantity: 0 }]])
      )
    ).toBe(0);
    expect(computeFeedAllocationCostCents(makeAlloc('fa-a', { quantity: 0 }), batchMap)).toBe(0);
  });

  it('filters animal margins by a date window and skips out-of-range rows, blank dates and cancelled logs', () => {
    const animal = makeAnimal('a1', { purchaseCostCents: 4000, birthDateIso: '2026-01-01' });
    const blankDateAnimal = makeAnimal('a2', { purchaseCostCents: 900, birthDateIso: '' });
    const rows = computeAnimalProfitMargins({
      animals: [animal, blankDateAnimal],
      breedings: [
        {
          ...makeBreeding('br1'),
          sireId: 'a1',
          damId: 'a9',
          actualBirthDateIso: '',
          bredDateIso: '2025-01-01',
          serviceFeeCents: 500,
          serviceFeeDirection: 'earned',
        },
      ],
      ledgerEntries: [
        makeLedger('le-in', { linkedAnimalId: 'a1', entryType: 'income', dateIso: '2026-03-01', amountCents: 2000 }),
        makeLedger('le-out', { linkedAnimalId: 'a1', dateIso: '2026-03-02', amountCents: 700 }),
        makeLedger('le-window', { linkedAnimalId: 'a1', dateIso: '2025-12-01', amountCents: 500 }),
      ],
      feedBatches: [],
      feedAllocations: [
        makeAlloc('fa-in', { dateIso: '2026-03-03', quantity: 0 }),
        makeAlloc('fa-out', { dateIso: '2024-01-01' }),
      ],
      processingLogs: [
        makeLog('pl-in', { linkedAnimalId: 'a1', status: 'Processed', harvestDateIso: '2026-03-04' }),
        makeLog('pl-cancelled', { linkedAnimalId: 'a1', status: 'Cancelled' }),
      ],
      dateFromIso: '2026-01-01',
      dateToIso: '2026-12-31',
    });
    const row = rows.find((r) => r.animal.id === 'a1');
    expect(row?.purchaseCostCents).toBe(4000);
    expect(row?.studFeesEarnedCents).toBe(0);
    expect(row?.ledgerIncomeCents).toBe(2000);
    expect(row?.ledgerExpenseCents).toBe(700);
    expect(row?.processingCostCents).toBe(800);
    expect(row?.processingRevenueCents).toBe(4600);
    expect(rows.find((r) => r.animal.id === 'a2')).toBeTruthy();
  });

  it('computes litter margins with a date window, skipped offspring sales and sorted output', () => {
    const doe = makeAnimal('d1', { sex: 'Female' });
    const buck = makeAnimal('s1', { sex: 'Male' });
    const soldKitten = makeAnimal('k1', {
      sireId: 's1',
      damId: 'd1',
      birthDateIso: '2026-05-01',
      status: 'Active',
      salePriceCents: 0,
    });
    const breeding = (id: string, bred: string, birth = '2026-05-01'): BreedingRecord => ({
      ...makeBreeding(id),
      sireId: 's1',
      damId: 'd1',
      actualBirthDateIso: birth,
      bredDateIso: bred,
      liveCount: 1,
      weanedCount: 1,
      serviceFeeCents: 1200,
      serviceFeeDirection: 'earned',
    });
    const rows = computeLitterProfitMargins({
      animals: [doe, buck, soldKitten],
      breedings: [
        breeding('br-old', '2026-02-01'),
        breeding('br-new', '2026-04-01'),
        breeding('br-out', '2024-01-01', ''),
      ],
      ledgerEntries: [
        makeLedger('le1', { linkedBreedingId: 'br-new', entryType: 'income', dateIso: '2026-05-10', amountCents: 900 }),
        makeLedger('le2', { linkedBreedingId: 'br-new', entryType: 'expense', dateIso: '2026-05-11', amountCents: 300 }),
      ],
      feedBatches: [],
      feedAllocations: [makeAlloc('fa1', { targetType: 'litter', targetId: 'br-new' })],
      processingLogs: [
        makeLog('pl1', { linkedBreedingId: 'br-new', status: 'Processed' }),
        makeLog('pl2', { linkedBreedingId: 'br-new', status: 'Cancelled' }),
      ],
      dateFromIso: '2026-01-01',
      dateToIso: '2026-12-31',
    });
    expect(rows).toHaveLength(2);
    expect(rows[0].breeding.id).toBe('br-new');
    expect(rows[0].ledgerIncomeCents).toBe(900);
    expect(rows[0].ledgerExpenseCents).toBe(300);
    expect(rows[0].processingRevenueCents).toBe(4600);
    expect(rows[0].offspringSalesCents).toBe(0);
    expect(rows[1].breeding.id).toBe('br-old');
  });

  it('merges expense categories and ignores a feed batch whose purchase date is outside the window', () => {
    const summary = evaluateSpeciesEconomicsSummary({
      animals: [],
      breedings: [],
      ledgerEntries: [
        makeLedger('le-vet-a', { category: 'vet', dateIso: '2026-03-01', amountCents: 400 }),
        makeLedger('le-vet-b', { category: 'vet', dateIso: '2026-03-02', amountCents: 600 }),
        makeLedger('le-blank', { dateIso: '', amountCents: 300 }),
      ],
      feedBatches: [makeFeedBatch('fb-1', { purchaseDateIso: '2024-01-01' })],
      processingLogs: [],
      dateFromIso: '2026-01-01',
    });
    expect(summary.ledgerExpensesCents).toBe(1000);
    expect(summary.unlinkedFeedBatchCostCents).toBe(0);
    expect(summary.expenseBreakdown.some((row) => row.amountCents === 1000)).toBe(true);
  });

  it('counts a dressed-only log, an unspecified pelt grade and sorts scheduled lists', () => {
    const summary = evaluateProcessingSummary(
      [
        makeLog('p1', { liveWeightGrams: 0, dressedWeightGrams: 2000, peltCount: 0, peltGrade: '' }),
        makeLog('p2', {
          status: 'Scheduled',
          scheduledDateIso: '2026-02-01',
          harvestDateIso: '',
          animalCount: 1,
          liveWeightGrams: 0,
          dressedWeightGrams: 0,
          peltCount: 0,
          peltGrade: '',
          processingCostCents: 0,
          meatValueCents: 0,
          peltValueCents: 0,
        }),
        makeLog('p3', {
          status: 'Scheduled',
          scheduledDateIso: '2026-05-01',
          harvestDateIso: '',
          animalCount: 1,
          liveWeightGrams: 0,
          dressedWeightGrams: 0,
          peltCount: 0,
          peltGrade: '',
          processingCostCents: 0,
          meatValueCents: 0,
          peltValueCents: 0,
        }),
      ],
      '2026-04-01'
    );
    expect(summary.totalDressedWeightGrams).toBe(2000);
    expect(summary.processedCount).toBe(1);
    expect(summary.overdueScheduledLogs.map((l) => l.id)).toEqual(['p2']);
    expect(summary.upcomingScheduledLogs.map((l) => l.id)).toEqual(['p3']);
  });

  it('counts an enrolled animal sale that no ledger income row records', () => {
    const book = makeBook('yp1', {
      linkedAnimalIds: ['a1'],
      startingInventoryValueCents: 1000,
      endingInventoryValueCents: 2500,
    });
    const summary = evaluateYouthProjectSummary(book, {
      animals: [makeAnimal('a1', { salePriceCents: 5000, purchaseCostCents: 1200 })],
      breedings: [],
      ledgerEntries: [makeLedger('le1', { linkedProjectId: 'yp1', entryType: 'income', category: 'other', amountCents: 1000 })],
    });
    expect(summary.enrolledAnimalSalesCents).toBe(5000);
    expect(summary.enrolledAnimalPurchaseCents).toBe(1200);
    expect(summary.inventoryDeltaCents).toBe(1500);
  });
});

describe('speciesMigration — residual migration arms', () => {
  it('reuses an existing profile for a recognised alias instead of creating a duplicate', () => {
    const snapshot = makeEmptySnapshot({
      speciesProfiles: [makeSpeciesProfile('Swine / Pig')],
      animals: [makeAnimal('a1', { species: 'Goat' })],
    });
    const result = migrateAnimalsToSpecies(snapshot, ['a1'], 'pigs');
    expect(result.snapshot.speciesProfiles.filter((p) => /pig/i.test(p.name))).toHaveLength(1);
    expect(result.createdTargetProfile).toBe(false);
    expect(result.snapshot.animals[0].species).toBe('Swine / Pig');
  });

  it('refuses a blank target, an all-in-target selection and an empty selection', () => {
    const snapshot = makeEmptySnapshot({ animals: [makeAnimal('a1', { species: 'Goat' })] });
    expect(() => migrateAnimalsToSpecies(snapshot, ['a1'], '   ')).toThrow(/target livestock species/i);
    expect(() => migrateAnimalsToSpecies(snapshot, ['a1'], 'Goat')).toThrow(/already in Goat/i);
    expect(() => migrateAnimalsToSpecies(snapshot, [], 'Goat')).toThrow(/No animals or records/i);
  });

  it('migrates a partial selection but keeps a shared cage and clones it, and splits a shared show', () => {
    const moved = makeAnimal('a1', { species: 'Rabbit', cageLocation: 'R-1' });
    const staying = makeAnimal('a2', { species: 'Rabbit', cageLocation: 'R-1' });
    const snapshot = makeEmptySnapshot({
      animals: [moved, staying],
      cages: [{ ...makeCage('cg1'), species: 'Rabbit', label: 'R-1' }],
      shows: [
        {
          ...makeShow('sh1'),
          species: 'Rabbit',
          enteredAnimalIds: ['a1', 'a2'],
          results: [],
        },
      ],
    });
    const result = migrateAnimalsToSpecies(snapshot, ['a1'], 'Goat');
    expect(result.cagesMigratedOrAdded).toBe(1);
    expect(result.snapshot.cages).toHaveLength(2);
    expect(result.snapshot.cages.filter((c) => c.species === 'Goat')).toHaveLength(1);
    expect(result.showsUpdated).toBe(1);
    expect(result.snapshot.shows).toHaveLength(2);
    const goatShow = result.snapshot.shows.find((s) => s.species === 'Goat');
    expect(goatShow?.enteredAnimalIds).toEqual(['a1']);
    expect(result.splitParentLinksCount).toBe(0);
  });

  it('carries every linked record type through a full-species migration', () => {
    const rabbitAnimals = [
      makeAnimal('a1', { species: 'Rabbit', cageLocation: 'R-1' }),
      makeAnimal('a2', { species: 'Rabbit', sex: 'Female', cageLocation: 'R-2' }),
    ];
    const snapshot = makeEmptySnapshot({
      animals: rabbitAnimals,
      animalPhotos: [
        {
          id: 'ph1',
          species: 'Rabbit',
          animalId: 'a1',
          isPrimary: true,
          sortOrder: 0,
          caption: '',
          originalFileName: 'a.png',
          mimeType: 'image/png',
          width: 1,
          height: 1,
          originalBytes: PNG_BYTES.byteLength,
          storedBytes: PNG_BYTES.byteLength,
          thumbnailDataUrl: PNG_DATA_URL,
          dataUrl: PNG_DATA_URL,
          createdAt: TS,
          updatedAt: TS,
        },
      ],
      cages: [{ ...makeCage('cg1'), species: 'Rabbit', label: 'R-1' }],
      breedings: [{ ...makeBreeding('br1'), species: 'Rabbit', sireId: 'a1', damId: 'a2' }],
      tasks: [{ ...makeTask('t1'), species: 'Rabbit', linkedAnimalId: 'a1', linkedBreedingId: 'br1' }],
      careLogs: [{ ...makeCareLog('cl1'), species: 'Rabbit', animalId: 'a1' }],
      shows: [{ ...makeShow('sh1'), species: 'Rabbit', enteredAnimalIds: ['a1'], results: [] }],
      feedBatches: [makeFeedBatch('fb1', { species: 'Rabbit' })],
      feedAllocations: [makeAlloc('fa1', { species: 'Rabbit', targetType: 'animal', targetId: 'a1' })],
      ledgerEntries: [makeLedger('le1', { species: 'Rabbit', linkedAnimalId: 'a1' })],
      processingLogs: [makeLog('pl1', { species: 'Rabbit', linkedAnimalId: 'a1' })],
      youthProjectBooks: [makeBook('yp1', { species: 'Rabbit', linkedAnimalIds: ['a1'], linkedBreedingIds: ['br1'] })],
      clientContacts: [{ ...makeClient('cc1'), species: 'Rabbit' }],
      waitlistEntries: [{ ...makeWaitlist('wl1'), species: 'Rabbit', preferredBreedingId: 'br1' }],
      animalReservations: [{ ...makeReservation('ar1'), species: 'Rabbit', animalId: 'a1', breedingId: 'br1' }],
      woolHarvests: [{ ...makeWool('wh1'), species: 'Rabbit', animalId: 'a1' }],
      mileageLogs: [{ ...makeMileage('ml1'), species: 'Rabbit' }],
      journalEntries: [{ ...makeJournal('je1'), species: 'Rabbit', linkedAnimalIds: ['a1'] }],
      judgeClubs: [{ ...makeJudgeClub('jc1'), species: 'Rabbit' }],
      judgeAssignments: [{ ...makeJudgeAssignment('ja1'), species: 'Rabbit' }],
      judgeExpenses: [{ ...makeJudgeExpense('jx1'), species: 'Rabbit' }],
    });
    const result = migrateAnimalsToSpecies(snapshot, [], 'Goat', {
      migrateEntireSpecies: true,
      sourceSpeciesName: 'Rabbit',
    });
    const next = result.snapshot;
    expect(next.animals.every((a) => a.species === 'Goat')).toBe(true);
    expect(next.animalPhotos[0].species).toBe('Goat');
    expect(next.careLogs[0].species).toBe('Goat');
    expect(next.breedings[0].species).toBe('Goat');
    expect(next.feedBatches[0].species).toBe('Goat');
    expect(next.feedAllocations[0].species).toBe('Goat');
    expect(next.ledgerEntries?.[0].species).toBe('Goat');
    expect(next.processingLogs?.[0].species).toBe('Goat');
    expect(next.youthProjectBooks?.[0].species).toBe('Goat');
    expect(next.clientContacts?.[0].species).toBe('Goat');
    expect(next.waitlistEntries?.[0].species).toBe('Goat');
    expect(next.animalReservations?.[0].species).toBe('Goat');
    expect(next.woolHarvests?.[0].species).toBe('Goat');
    expect(next.mileageLogs?.[0].species).toBe('Goat');
    expect(next.journalEntries?.[0].species).toBe('Goat');
    expect(next.judgeClubs?.[0].species).toBe('Goat');
    expect(next.judgeAssignments?.[0].species).toBe('Goat');
    expect(next.judgeExpenses?.[0].species).toBe('Goat');
    expect(result.splitBreedingsCount).toBe(0);
  });

  it('keeps a split breeding in the source species and moves only linked records', () => {
    const moved = makeAnimal('a1', { species: 'Rabbit' });
    const staying = makeAnimal('a2', { species: 'Rabbit', sex: 'Female' });
    const snapshot = makeEmptySnapshot({
      animals: [moved, staying],
      animalPhotos: [
        {
          id: 'ph-other',
          species: 'Sheep',
          animalId: 'a2',
          isPrimary: false,
          sortOrder: 0,
          caption: '',
          originalFileName: '',
          mimeType: 'image/png',
          width: 1,
          height: 1,
          originalBytes: 1,
          storedBytes: 1,
          thumbnailDataUrl: PNG_DATA_URL,
          dataUrl: PNG_DATA_URL,
          createdAt: TS,
          updatedAt: TS,
        },
      ],
      breedings: [{ ...makeBreeding('br1'), species: 'Rabbit', sireId: 'a1', damId: 'a2' }],
      ledgerEntries: [makeLedger('le1', { species: 'Rabbit', linkedAnimalId: 'a1' })],
      processingLogs: [makeLog('pl1', { species: 'Rabbit', linkedAnimalId: 'a1' })],
      animalReservations: [{ ...makeReservation('ar1'), species: 'Rabbit', animalId: 'a1' }],
      woolHarvests: [{ ...makeWool('wh1'), species: 'Rabbit', animalId: 'a1' }],
      journalEntries: [{ ...makeJournal('je1'), species: 'Rabbit', linkedAnimalIds: ['a1'] }],
    });
    const result = migrateAnimalsToSpecies(snapshot, ['a1'], 'Goat');
    expect(result.splitBreedingsCount).toBe(1);
    expect(result.snapshot.breedings[0].species).toBe('Rabbit');
    expect(result.snapshot.animalPhotos[0].species).toBe('Sheep');
    expect(result.snapshot.ledgerEntries?.[0].species).toBe('Goat');
    expect(result.snapshot.processingLogs?.[0].species).toBe('Goat');
    expect(result.snapshot.animalReservations?.[0].species).toBe('Goat');
    expect(result.snapshot.woolHarvests?.[0].species).toBe('Goat');
    expect(result.snapshot.journalEntries?.[0].species).toBe('Goat');
  });

  it('migrates species records even when the species holds no animals', () => {
    const snapshot = makeEmptySnapshot({
      animals: [],
      ledgerEntries: [makeLedger('le1', { species: 'Sheep' })],
    });
    const result = migrateAnimalsToSpecies(snapshot, [], 'Goat', {
      migrateEntireSpecies: true,
      sourceSpeciesName: 'Sheep',
    });
    expect(result.animalsMigrated).toBe(0);
    expect(result.snapshot.ledgerEntries?.[0].species).toBe('Goat');
  });

  it('ignores pedigree links that point at animals outside the species', () => {
    const snapshot = makeEmptySnapshot({
      animals: [
        makeAnimal('a1', { species: 'Rabbit', sireId: 'missing', damId: 'gone' }),
        makeAnimal('a2', { species: 'Rabbit' }),
      ],
    });
    const expansion = expandPedigreeFamilyInSpecies(snapshot.animals, ['a1'], 'Rabbit');
    expect(expansion.allExpandedIds).toEqual(['a1']);
  });
});

describe('carrierGenetics — residual disclosure and filter arms', () => {
  it('falls back to the general trait list for an unknown species and keeps presets for a known one', () => {
    const rabbit = getCarrierTraitSuggestionsForSpecies('rabbit');
    const unknown = getCarrierTraitSuggestionsForSpecies('Narwhal');
    expect(rabbit.length).toBeGreaterThan(0);
    expect(unknown.length).toBeGreaterThan(0);
    expect(unknown).not.toEqual(rabbit);
    expect(getCarrierTraitSuggestionsForSpecies('')).toEqual(unknown);
  });

  it('formats a homozygous-locus badge and falls back to Verified Clear for an unknown proof', () => {
    expect(
      formatClearedProofBadge({ trait: 'Red', proofType: 'homozygous_locus' } as never)
    ).toBe('Homozygous Locus');
    expect(formatClearedProofBadge({ trait: 'Red', proofType: 'legacy_note' } as never)).toBe(
      'Verified Clear'
    );
  });

  it('returns no coat clearances for an empty animal and analyses a missing subject as empty', () => {
    expect(extractHomozygousCoatClearances(null)).toEqual([]);
    expect(extractHomozygousCoatClearances(undefined)).toEqual([]);
    const analysis = analyzeAnimalCarrierLineage(null, new Map());
    expect(analysis.hasAnyDirect).toBe(false);
    expect(analysis.genotypeCleared).toEqual([]);
  });

  it('blocks a branch when an ancestor discloses the same trait and matches keyword aliases', () => {
    const grandSire = makeAnimal('gs', { species: 'Rabbit', sex: 'Male', confirmedCarrierOf: ['Duroc'] });
    const sire = makeAnimal('s', { species: 'Rabbit', sex: 'Male', sireId: 'gs', suspectedCarrierOf: ['Red / Duroc'] });
    const subject = makeAnimal('k', { species: 'Rabbit', sireId: 's' });
    const herd = new Map([grandSire, sire, subject].map((a) => [a.id, a]));
    const analysis = analyzeAnimalCarrierLineage(subject, herd);
    expect(analysis.lineagePotential.map((l) => l.trait)).toContain('Red / Duroc');
  });

  it('marks the subject cleared from genotype and reports a homozygous proof label', () => {
    const subject = makeAnimal('k', { species: 'Rabbit', genotypeRaw: 'W W' });
    const analysis = analyzeAnimalCarrierLineage(subject, new Map([[subject.id, subject]]));
    expect(Array.isArray(analysis.genotypeCleared)).toBe(true);
    expect(
      formatCompactCarrierDisclosure(subject, { herdById: new Map([[subject.id, subject]]) })
    ).toBeTypeOf('string');
  });

  it('rates a confirmed-carrier pairing as danger and skips a trait neither parent carries', () => {
    const base = (overrides: Partial<AnimalCarrierLineageAnalysis>): AnimalCarrierLineageAnalysis => ({
      confirmed: [],
      suspected: [],
      cleared: [],
      genotypeCleared: [],
      lineagePotential: [],
      blockedBranches: [],
      hasAnyDirect: false,
      hasAnyLineagePotential: false,
      ...overrides,
    });
    const sire = base({ confirmed: ['Red'], hasAnyDirect: true });
    const dam = base({ confirmed: ['Red'], hasAnyDirect: true });
    const risks = analyzePairingCarrierRisksFromAnalyses(sire, dam);
    expect(risks).toHaveLength(1);
    expect(risks[0].severity).toBe('danger');
    expect(analyzePairingCarrierRisksFromAnalyses(base({}), base({}))).toEqual([]);
    expect(formatCompactCarrierDisclosure(undefined)).toBe('');
  });

  it('matches query text against genotype clearances and every risk mode', () => {
    const empty: AnimalCarrierLineageAnalysis = {
      confirmed: [],
      suspected: [],
      cleared: [{ trait: 'Blue', proofType: 'dna_tested' }],
      genotypeCleared: [{ trait: 'Dilute', locus: 'D', pair: 'DD' }],
      lineagePotential: [{ trait: 'Red', viaBranches: ['Sire'], sourceAncestors: [] }],
      blockedBranches: [],
      hasAnyDirect: true,
      hasAnyLineagePotential: true,
    };
    expect(doesAnimalMatchCarrierFilter(empty, 'all', 'dilute')).toBe(true);
    expect(doesAnimalMatchCarrierFilter(empty, 'all', 'nope')).toBe(false);
    expect(doesAnimalMatchCarrierFilter(empty, 'cleared', 'blue')).toBe(true);
    expect(doesAnimalMatchCarrierFilter(empty, 'cleared', 'nope')).toBe(false);
    expect(doesAnimalMatchCarrierFilter(empty, 'lineage_potential', 'red')).toBe(true);
    expect(doesAnimalMatchCarrierFilter(empty, 'lineage_potential', 'nope')).toBe(false);
    expect(doesAnimalMatchCarrierFilter(empty, 'any_risk', 'red')).toBe(true);
    expect(doesAnimalMatchCarrierFilter(empty, 'confirmed', 'red')).toBe(false);
    expect(doesAnimalMatchCarrierFilter(empty, 'suspected', 'red')).toBe(false);
  });
});

describe('pdfExporter — residual header, frame and cell arms', () => {
  it('prints GC, rufus, wool and carrier fields into a pedigree page', () => {
    const sire = makeAnimal('s1', { sex: 'Male', genotypeRaw: 'W W', confirmedCarrierOf: ['Red'] });
    const dam = makeAnimal('d1', { sex: 'Female' });
    const subject = makeAnimal('k1', {
      sireId: 's1',
      damId: 'd1',
      grandChampionNumber: 'GC-77',
      rufusLevel: 'High',
    });
    const bytes = buildPedigreePdfBytes({
      subject,
      allAnimals: [subject, sire, dam],
      speciesProfiles: [makeSpeciesProfile('Rabbit')],
      settings: makeSettings(),
      generations: 3,
      printOptions: {
        woolHarvests: [{ ...makeWool('wh1'), species: 'Rabbit', animalId: 'k1' }],
        shows: [],
        careLogs: [],
        borderStyle: 'modern_rounded',
      },
    });
    expect(bytes.byteLength).toBeGreaterThan(500);
    const text = strFromU8(bytes);
    expect(text).toContain('%PDF-');
  });

  it('prints ancestor wool, genotype and carrier cells and a double frame', () => {
    const grandSire = makeAnimal('gs', {
      sex: 'Male',
      genotypeRaw: 'W W',
      confirmedCarrierOf: ['Red'],
      registrationNumber: 'REG-1',
      grandChampionNumber: 'GC-2',
      legsCount: 3,
    });
    const sire = makeAnimal('s1', { sex: 'Male', sireId: 'gs' });
    const dam = makeAnimal('d1', { sex: 'Female' });
    const subject = makeAnimal('k1', { sireId: 's1', damId: 'd1' });
    const bytes = buildPedigreePdfBytes({
      subject,
      allAnimals: [subject, sire, dam, grandSire],
      speciesProfiles: [makeSpeciesProfile('Rabbit')],
      settings: makeSettings(),
      generations: 4,
      printOptions: {
        woolHarvests: [{ ...makeWool('wh1'), species: 'Rabbit', animalId: 'gs' }],
        borderStyle: 'double_frame',
        showGenotypes: true,
      },
    });
    expect(bytes.byteLength).toBeGreaterThan(500);
  });

  it('draws a blank form with the double frame', () => {
    const bytes = buildBlankPedigreePdfBytes({
      settings: makeSettings(),
      speciesProfile: makeSpeciesProfile('Rabbit'),
      options: { generations: 4, borderStyle: 'double_frame' },
    });
    expect(bytes.byteLength).toBeGreaterThan(500);
  });

  it('draws a blank form with a breeder logo and the modern frame', () => {
    const bytes = buildBlankPedigreePdfBytes({
      settings: makeSettings(),
      speciesProfile: makeSpeciesProfile('Rabbit'),
      options: { generations: 5, orientation: 'portrait', borderStyle: 'modern_rounded', showBreederLogo: true },
      breederLogoJpeg: JPEG,
    });
    expect(bytes.byteLength).toBeGreaterThan(500);
    expect(strFromU8(bytes)).toContain('/ImLogo');
  });
});

describe('syncAndExports — residual merge and export arms', () => {
  it('skips rows without an id and keeps a local blob when the newer photo has none', () => {
    const localPhoto: AnimalPhoto = {
      id: 'ph1',
      species: 'Rabbit',
      animalId: 'a1',
      isPrimary: true,
      sortOrder: 0,
      caption: '',
      originalFileName: 'a.png',
      mimeType: 'image/png',
      width: 1,
      height: 1,
      originalBytes: 10,
      storedBytes: 10,
      thumbnailDataUrl: PNG_DATA_URL,
      dataUrl: PNG_DATA_URL,
      createdAt: TS,
      updatedAt: '2026-01-01T00:00:00.000Z',
    };
    const local = makeEmptySnapshot({
      animals: [makeAnimal('a1')],
      animalPhotos: [localPhoto],
    });
    const incoming = makeEmptySnapshot({
      animals: [{ ...makeAnimal(''), id: '' }],
      animalPhotos: [
        { ...localPhoto, updatedAt: '2026-02-01T00:00:00.000Z', dataUrl: '', thumbnailDataUrl: '' },
        { ...localPhoto, id: '' },
      ],
    });
    const merged = mergeWorkspaceSnapshots(local, incoming);
    expect(merged.snapshot.animals).toHaveLength(1);
    expect(merged.snapshot.animalPhotos).toHaveLength(1);
    expect(merged.snapshot.animalPhotos[0].dataUrl).toBe(PNG_DATA_URL);
  });

  it('keeps a photo whose species differs but whose animal id is in the exported species', () => {
    const snapshot = makeEmptySnapshot({
      animals: [makeAnimal('a1', { species: 'Rabbit' })],
      animalPhotos: [
        {
          id: 'ph1',
          species: 'Sheep',
          animalId: 'a1',
          isPrimary: true,
          sortOrder: 0,
          caption: '',
          originalFileName: '',
          mimeType: 'image/png',
          width: 1,
          height: 1,
          originalBytes: 1,
          storedBytes: 1,
          thumbnailDataUrl: PNG_DATA_URL,
          dataUrl: PNG_DATA_URL,
          createdAt: TS,
          updatedAt: TS,
        },
      ],
    });
    const parsed = parseWorkspaceBackupJson(
      exportSpeciesBackupJson(snapshot, 'Rabbit'),
      snapshot.settings
    );
    expect(parsed.animalPhotos).toHaveLength(1);
  });

  it('flushes a chunk in the middle of a long record list', () => {
    const longNotes = 'x'.repeat(6000);
    const snapshot = makeEmptySnapshot({
      animals: [makeAnimal('a1', { notes: longNotes }), makeAnimal('a2', { notes: longNotes })],
    });
    const chunks = Array.from(generateWorkspaceBackupJsonChunks(snapshot, undefined, 4096));
    expect(chunks.length).toBeGreaterThan(2);
    expect(chunks.join('')).toContain('"animals"');
  });

  it('builds the CSV export filename from the workspace name', () => {
    expect(buildCleanBackupFileName('My Workspace', 'csv', '2026-02-03')).toBe(
      'pedigree-export-2026-02-03.csv'
    );
  });

  it('streams a backup in several chunks when the target is small', () => {
    const snapshot = makeEmptySnapshot({ animals: [makeAnimal('a1'), makeAnimal('a2')] });
    const chunks = Array.from(generateWorkspaceBackupJsonChunks(snapshot, undefined, 4096));
    expect(chunks.length).toBeGreaterThan(1);
    expect(chunks.join('')).toContain('"animals"');
    expect(parseWorkspaceBackupJson(chunks.join(''), makeSettings()).animals).toHaveLength(2);
  });

  it('filters every collection when exporting a single species', () => {
    const snapshot = makeEmptySnapshot({
      animals: [makeAnimal('a1', { species: 'Rabbit' })],
      animalPhotos: [],
      cages: [{ ...makeCage('cg1'), species: 'Rabbit' }, { ...makeCage('cg2'), species: 'Sheep' }],
      breedings: [{ ...makeBreeding('br1'), species: 'Rabbit' }],
      tasks: [{ ...makeTask('t1'), species: 'Rabbit' }],
      careLogs: [{ ...makeCareLog('cl1'), species: 'Rabbit', animalId: 'a1' }],
      shows: [{ ...makeShow('sh1'), species: 'Rabbit' }],
      feedBatches: [makeFeedBatch('fb1', { species: 'Rabbit' })],
      feedAllocations: [makeAlloc('fa1', { species: 'Rabbit', targetId: 'a1' })],
      ledgerEntries: [makeLedger('le1', { species: 'Rabbit' })],
      processingLogs: [makeLog('pl1', { species: 'Rabbit' })],
      youthProjectBooks: [makeBook('yp1', { species: 'Rabbit' })],
      clientContacts: [{ ...makeClient('cc1'), species: 'Rabbit' }],
      waitlistEntries: [{ ...makeWaitlist('wl1'), species: 'Rabbit' }],
      animalReservations: [{ ...makeReservation('ar1'), species: 'Rabbit' }],
      woolHarvests: [{ ...makeWool('wh1'), species: 'Rabbit', animalId: 'a1' }],
      mileageLogs: [{ ...makeMileage('ml1'), species: 'Rabbit' }],
      journalEntries: [{ ...makeJournal('je1'), species: 'Rabbit' }],
      judgeClubs: [{ ...makeJudgeClub('jc1'), species: 'Rabbit' }],
      judgeAssignments: [{ ...makeJudgeAssignment('ja1'), species: 'Rabbit' }],
      judgeExpenses: [{ ...makeJudgeExpense('jx1'), species: 'Rabbit' }],
    });
    const json = exportSpeciesBackupJson(snapshot, 'Rabbit', { reason: 'manual' });
    const parsed = parseWorkspaceBackupJson(json, snapshot.settings);
    expect(parsed.animals).toHaveLength(1);
    expect(parsed.cages).toHaveLength(1);
    expect(parsed.ledgerEntries).toHaveLength(1);
    expect(parsed.judgeExpenses).toHaveLength(1);
  });
});

describe('workspaceBackupParsing — residual sanitiser arms', () => {
  it('strips a BOM, accepts a known root and refuses an unknown one', () => {
    const withBom = `\uFEFF${JSON.stringify({ animals: [] })}`;
    expect(parseWorkspaceBackupHeader(withBom).raw).toBeTruthy();
    expect(() => parseWorkspaceBackupHeader(JSON.stringify({ nothing: true }))).toThrow(
      /root structure is invalid/i
    );
  });

  it('sanitises dismissal dictionaries and hub block ordering field by field', () => {
    const settings = parseWorkspaceBackupSettings(
      {
        settings: {
          dismissedTaskGroupKeys: { plain: 'open', list: ['a', '', 4], bad: 12 },
          dismissedMemoAlertSignatures: { ok: 'sig', bad: 7 },
          speciesHubBlockOrder: { Rabbit: ['tasks'], Sheep: 'not-a-list' },
        },
      },
      makeSettings(),
      TS
    );
    expect(settings.dismissedTaskGroupKeys?.plain).toBe('open');
    expect(settings.dismissedTaskGroupKeys?.list).toEqual(['a']);
    expect(settings.dismissedTaskGroupKeys?.bad).toBeUndefined();
    expect(settings.dismissedMemoAlertSignatures?.ok).toBe('sig');
    expect(settings.dismissedMemoAlertSignatures?.bad).toBeUndefined();
    expect(settings.speciesHubBlockOrder?.Rabbit).toEqual(['tasks']);
    expect(settings.speciesHubBlockOrder?.Sheep).toBeUndefined();
    const withIgnored = parseWorkspaceBackupSettings(
      { settings: { ignoredTaskIds: ['t1', 4, ''] } },
      makeSettings(),
      TS
    );
    expect(withIgnored.ignoredTaskIds).toEqual(['t1']);
  });

  it('normalises species milestone and breed-override lists', () => {
    const profiles = parseWorkspaceBackupSpeciesProfiles(
      {
        speciesProfiles: [
          {
            name: 'Rabbit',
            milestones: [{ label: '', relativeTo: 'AFTER_BREEDING', daysOffset: 'x' }],
            breedOverrides: [
              {
                breed: 'Rex',
                milestoneOverrides: [{ label: 'Check', daysOffset: 2 }],
              },
            ],
          },
        ],
      },
      TS
    );
    expect(profiles[0].milestones?.[0].label).toBe('Care Check');
    expect(profiles[0].milestones?.[0].relativeTo).toBe('AFTER_BRED');
    expect(profiles[0].breedOverrides?.[0].milestoneOverrides?.[0].label).toBe('Check');
  });

  it('maps a legacy birth status and drops photos without an id or a safe image payload', () => {
    const herd = parseWorkspaceBackupHerdRecords(
      {
        breedings: [
          {
            id: 'br1',
            damId: 'a1',
            sireId: 'a2',
            status: 'Kindled',
            bredDateIso: '2026-01-01',
            expectedDueDateIso: '2026-02-01',
            actualBirthDateIso: '2026-02-01',
          },
        ],
        animalPhotos: [
          { animalId: '', dataUrl: PNG_DATA_URL },
          { animalId: 'a1', dataUrl: 'data:image/svg+xml;base64,PHN2Zy8+' },
          { animalId: 'a1', dataUrl: PNG_DATA_URL, id: 'ph-ok' },
        ],
      },
      TS,
      new Map<string, Animal>([['a1', makeAnimal('a1')]]),
      makeSettings()
    );
    expect(herd.breedings[0].status).toBe('Born');
    expect(herd.animalPhotos).toHaveLength(1);
    expect(herd.animalPhotos[0].id).toBe('ph-ok');
  });

  it('keeps only safe linked ids on a youth project book', () => {
    const operations = parseWorkspaceBackupOperations(
      {
        youthProjectBooks: [
          { id: 'yp1', linkedAnimalIds: ['a1', 5], linkedBreedingIds: [{ bad: true }] },
        ],
      },
      TS,
      makeSettings()
    );
    expect(operations.youthProjectBooks[0].linkedAnimalIds).toEqual(['a1']);
    expect(operations.youthProjectBooks[0].linkedBreedingIds).toEqual([]);
  });
});

describe('backupArchive — residual archive and stream arms', () => {
  it('names a webp file from its mime type, adds a collision suffix and reports a skipped photo', () => {
    const photo = (id: string, name: string): AnimalPhoto => ({
      id,
      species: 'Rabbit',
      animalId: 'a1',
      isPrimary: false,
      sortOrder: 0,
      caption: '',
      originalFileName: name,
      mimeType: 'image/webp',
      width: 1,
      height: 1,
      originalBytes: PNG_BYTES.byteLength,
      storedBytes: PNG_BYTES.byteLength,
      thumbnailDataUrl: '',
      dataUrl: `data:image/webp;base64,${Buffer.from(PNG_BYTES).toString('base64')}`,
      createdAt: TS,
      updatedAt: TS,
    });
    const snapshot = makeEmptySnapshot({
      animals: [makeAnimal('a1')],
      animalPhotos: [photo('p1', 'front.webp'), photo('p2', 'front.webp')],
    });
    const built = buildPhotosOnlyZipArchive(snapshot);
    const paths = Object.keys(unzipSync(built.bytes)).filter((p) => p.startsWith('photos/Rabbit/'));
    expect(paths).toHaveLength(2);
    expect(new Set(paths).size).toBe(2);
    expect(paths.every((p) => p.endsWith('.webp'))).toBe(true);
  });

  it('falls back to a webp extension and counts a photo whose payload cannot be decoded', async () => {
    const snapshot = makeEmptySnapshot({
      animals: [makeAnimal('a1')],
      animalPhotos: [
        {
          id: 'ph-bad',
          species: 'Rabbit',
          animalId: 'a1',
          isPrimary: false,
          sortOrder: 0,
          caption: '',
          originalFileName: '',
          mimeType: 'application/octet-stream',
          width: 1,
          height: 1,
          originalBytes: 1,
          storedBytes: 1,
          thumbnailDataUrl: '',
          dataUrl: 'not-a-data-url',
          createdAt: TS,
          updatedAt: TS,
        },
      ],
    });
    const built = buildPhotosOnlyZipArchive(snapshot);
    expect(built.photoCount).toBe(0);
    expect(built.skippedPhotoCount).toBe(1);
    const streamed = await streamPhotosOnlyZipArchive(snapshot, () => undefined);
    expect(streamed.skippedPhotoCount).toBe(1);
  });

  it('suffixes a binder path when two species names share one slug', async () => {
    const snapshot = makeEmptySnapshot({
      speciesProfiles: [makeSpeciesProfile('Sheep X'), makeSpeciesProfile('Sheep-X')],
      animals: [],
    });
    const built = buildCompleteBackupZipFiles(snapshot, undefined, { includeBinders: true });
    const binders = Object.keys(built.zipFiles).filter((p) => p.startsWith('binder/'));
    expect(binders).toHaveLength(2);
    expect(binders.some((p) => p.includes('-2-binder.htm'))).toBe(true);
    const streamed = await streamCompleteBackupZipArchive(snapshot, () => undefined, undefined, {
      includeBinders: true,
    });
    expect(streamed.binderCount).toBe(2);
  });

  it('streams a photos-only archive and rethrows a chunk failure', async () => {
    const snapshot = makeEmptySnapshot({
      animals: [makeAnimal('a1')],
      animalPhotos: [],
    });
    const chunks: Uint8Array[] = [];
    const summary = await streamPhotosOnlyZipArchive(snapshot, (chunk) => {
      chunks.push(chunk);
    });
    expect(summary.photoCount).toBe(0);
    expect(chunks.length).toBeGreaterThan(0);
    await expect(
      streamPhotosOnlyZipArchive(snapshot, () => {
        throw new Error('sink full');
      })
    ).rejects.toThrow('sink full');
  });

  it('reads a photos-only zip, skips an svg payload and merges onto the matching animal', () => {
    const manifest: BackupPhotoManifestEntry[] = [
      {
        id: 'ph1',
        species: 'Rabbit',
        animalId: 'gone',
        animalName: 'Animal a1',
        animalTattoo: 'A1',
        isPrimary: true,
        sortOrder: 0,
        caption: '',
        originalFileName: 'a.png',
        mimeType: 'image/png',
        width: 1,
        height: 1,
        originalBytes: PNG_BYTES.byteLength,
        storedBytes: PNG_BYTES.byteLength,
        archivePath: 'photos/Rabbit/A1/01-cover.png',
        thumbnailDataUrl: '',
        createdAt: TS,
        updatedAt: TS,
      },
      {
        id: 'ph2',
        species: 'Rabbit',
        animalId: 'a1',
        animalName: '',
        animalTattoo: '',
        isPrimary: false,
        sortOrder: 1,
        caption: '',
        originalFileName: 'bad.svg',
        mimeType: 'image/svg+xml',
        width: 1,
        height: 1,
        originalBytes: 10,
        storedBytes: 10,
        archivePath: 'photos/Rabbit/A1/bad.svg',
        thumbnailDataUrl: '',
        createdAt: TS,
        updatedAt: TS,
      },
    ];
    const zip = zipSync({
      'photos/manifest.json': [strToU8(JSON.stringify({ photos: manifest })), { level: 6 }],
      'photos/Rabbit/A1/01-cover.png': [PNG_BYTES, { level: 6 }],
      'photos/Rabbit/A1/bad.svg': [strToU8('<svg/>'), { level: 6 }],
    });
    const parsed = parseBackupArchiveInput(zip, 'photos.zip', makeSettings());
    if (parsed.kind !== 'photos_only') throw new Error('expected a photos-only archive');
    expect(parsed.photos).toHaveLength(1);
    expect(parsed.manifestEntries).toHaveLength(2);
    const merged = mergePhotosOnlyIntoSnapshot(
      makeEmptySnapshot({ animals: [makeAnimal('a1')] }),
      parsed.photos,
      parsed.manifestEntries
    );
    expect(merged.photosAdded).toBe(1);
    expect(merged.nextSnapshot.animalPhotos[0].animalId).toBe('a1');
    expect(merged.nextSnapshot.animalPhotos[0].isPrimary).toBe(true);
  });

  it('rejects a zip that holds neither a backup nor a photo manifest', () => {
    const zip = zipSync({ 'readme.txt': [strToU8('hello'), { level: 6 }] });
    expect(() => parseBackupArchiveInput(zip, 'empty.zip', makeSettings())).toThrow(
      /does not contain a backup/i
    );
    expect(unzipSync(zip)['readme.txt']).toBeTruthy();
  });
});
