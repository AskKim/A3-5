import { describe, expect, it } from 'vitest';
import type {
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
  WaitlistEntry,
  WoolHarvest,
  WorkspaceSnapshot,
  WorkspaceTask,
  YouthProjectBook,
} from '../models';
import {
  buildCleanBackupFileName,
  buildSpeciesSafetyBackupFileName,
  describePlatformImportComplete,
  exportSpeciesBackupJson,
  exportWorkspaceBackupJson,
  generateWorkspaceBackupJsonChunks,
  mergeWorkspaceSnapshots,
  stripSampleDataFromSnapshot,
} from '../syncAndExports';
import { makeAnimal, makeEmptySnapshot, makeSettings, makeSpeciesProfile } from './testFixtures';

const TS = '2026-01-15T12:00:00.000Z';

const COLLECTION_KEYS = [
  'animalPhotos',
  'feedBatches',
  'feedAllocations',
  'ledgerEntries',
  'processingLogs',
  'youthProjectBooks',
  'clientContacts',
  'waitlistEntries',
  'animalReservations',
  'woolHarvests',
  'mileageLogs',
  'journalEntries',
  'judgeClubs',
  'judgeAssignments',
  'judgeExpenses',
] as const;

const STRIP_SPARSE_KEYS = [
  ...COLLECTION_KEYS,
  'cages',
  'tasks',
  'careLogs',
  'shows',
] as const;

function deleteFields<T extends object>(value: T, keys: readonly string[]): T {
  const copy = { ...value };
  for (const key of keys) Reflect.deleteProperty(copy, key);
  return copy;
}

function makePhoto(id: string, overrides: Partial<AnimalPhoto> = {}): AnimalPhoto {
  return {
    id,
    species: 'Rabbit',
    animalId: 'real-a',
    isPrimary: false,
    sortOrder: 0,
    caption: '',
    originalFileName: 'photo.png',
    mimeType: 'image/png',
    width: 100,
    height: 100,
    originalBytes: 100,
    storedBytes: 80,
    thumbnailDataUrl: '',
    dataUrl: '',
    createdAt: TS,
    updatedAt: TS,
    ...overrides,
  };
}

function makeCage(id: string, overrides: Partial<CageLocation> = {}): CageLocation {
  return {
    id,
    species: 'Rabbit',
    label: id,
    section: '',
    capacity: 1,
    notes: '',
    createdAt: TS,
    updatedAt: TS,
    ...overrides,
  };
}

function makeBreeding(id: string, overrides: Partial<BreedingRecord> = {}): BreedingRecord {
  return {
    id,
    species: 'Rabbit',
    sireId: '',
    damId: '',
    sireName: '',
    damName: '',
    bredDateIso: '2026-01-01',
    expectedDueDateIso: '2026-02-01',
    actualBirthDateIso: '',
    projectedCoiPercent: 0,
    liveCount: 0,
    stillbornCount: 0,
    fosteredCount: 0,
    weanedCount: 0,
    offspringCreated: false,
    status: 'Bred',
    notes: '',
    createdAt: TS,
    updatedAt: TS,
    ...overrides,
  };
}

function makeTask(id: string, overrides: Partial<WorkspaceTask> = {}): WorkspaceTask {
  return {
    id,
    species: 'Rabbit',
    title: id,
    category: 'Care',
    priority: 'Normal',
    dueDateIso: '2026-01-01',
    linkedAnimalId: '',
    linkedAnimalName: '',
    linkedBreedingId: '',
    completed: false,
    createdAt: TS,
    updatedAt: TS,
    ...overrides,
  };
}

function makeCareLog(id: string, overrides: Partial<CareLog> = {}): CareLog {
  return {
    id,
    species: 'Rabbit',
    animalId: 'real-a',
    dateIso: '2026-01-01',
    type: 'Weight Check',
    title: id,
    weightGrams: 0,
    showLegEarned: false,
    notes: '',
    createdAt: TS,
    updatedAt: TS,
    ...overrides,
  };
}

function makeShow(id: string, overrides: Partial<ShowEvent> = {}): ShowEvent {
  return {
    id,
    species: 'Rabbit',
    name: id,
    location: '',
    sanctioningBody: '',
    eventDateIso: '2026-01-01',
    entryDeadlineIso: '',
    enteredAnimalIds: [],
    notes: '',
    createdAt: TS,
    updatedAt: TS,
    ...overrides,
  };
}

function makeFeedBatch(id: string, overrides: Partial<FeedBatch> = {}): FeedBatch {
  return {
    id,
    species: 'Rabbit',
    brand: '',
    productName: id,
    lotNumber: '',
    millCode: '',
    manufactureDateIso: '',
    purchaseDateIso: '2026-01-01',
    bagCount: 0,
    bagWeightValue: 0,
    bagWeightUnit: 'lbs',
    totalQuantity: 0,
    remainingQuantity: 0,
    lowStockThreshold: 0,
    supplierName: '',
    notes: '',
    createdAt: TS,
    updatedAt: TS,
    ...overrides,
  };
}

function makeFeedAllocation(id: string, overrides: Partial<FeedAllocation> = {}): FeedAllocation {
  return {
    id,
    species: 'Rabbit',
    feedBatchId: '',
    targetType: 'general',
    targetId: '',
    targetLabel: '',
    dateIso: '2026-01-01',
    quantity: 0,
    unit: 'lbs',
    notes: '',
    createdAt: TS,
    updatedAt: TS,
    ...overrides,
  };
}

function makeLedgerEntry(id: string, overrides: Partial<LedgerEntry> = {}): LedgerEntry {
  return {
    id,
    species: 'Rabbit',
    dateIso: '2026-01-01',
    entryType: 'expense',
    category: 'other',
    amountCents: 0,
    title: id,
    vendorOrParty: '',
    notes: '',
    createdAt: TS,
    updatedAt: TS,
    ...overrides,
  };
}

function makeProcessingLog(id: string, overrides: Partial<ProcessingLog> = {}): ProcessingLog {
  return {
    id,
    species: 'Rabbit',
    title: id,
    scheduledDateIso: '',
    harvestDateIso: '',
    status: 'Scheduled',
    animalCount: 0,
    liveWeightGrams: 0,
    dressedWeightGrams: 0,
    peltCount: 0,
    peltGrade: '',
    peltColorNotes: '',
    notes: '',
    createdAt: TS,
    updatedAt: TS,
    ...overrides,
  };
}

function makeYouthBook(id: string, overrides: Partial<YouthProjectBook> = {}): YouthProjectBook {
  return {
    id,
    species: 'Rabbit',
    organization: '4-H',
    projectTitle: id,
    memberName: '',
    clubOrChapter: '',
    leaderOrAdvisor: '',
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

function makeClientContact(id: string, overrides: Partial<ClientContact> = {}): ClientContact {
  return {
    id,
    species: 'Rabbit',
    fullName: id,
    ranchOrHerdName: '',
    email: '',
    phone: '',
    preferredContact: 'email',
    clientKind: 'other',
    cityState: '',
    shippingAddress: '',
    tags: [],
    notes: '',
    createdAt: TS,
    updatedAt: TS,
    ...overrides,
  };
}

function makeWaitlistEntry(id: string, overrides: Partial<WaitlistEntry> = {}): WaitlistEntry {
  return {
    id,
    species: 'Rabbit',
    clientId: '',
    clientName: id,
    priorityRank: 1,
    status: 'Active',
    intent: 'Any',
    desiredBreed: '',
    desiredVariety: '',
    preferredSex: 'Any',
    requestedByDateIso: '',
    inquiryDateIso: '2026-01-01',
    followUpDateIso: '',
    lastContactedDateIso: '',
    notes: '',
    createdAt: TS,
    updatedAt: TS,
    ...overrides,
  };
}

function makeReservation(id: string, overrides: Partial<AnimalReservation> = {}): AnimalReservation {
  return {
    id,
    species: 'Rabbit',
    agreementNumber: id,
    clientId: '',
    clientName: '',
    itemLabel: id,
    status: 'Inquiry Hold',
    reservedDateIso: '2026-01-01',
    holdExpiresDateIso: '',
    totalPriceCents: 0,
    depositRequiredCents: 0,
    depositPaidCents: 0,
    depositDueDateIso: '',
    depositPaidDateIso: '',
    pickupScheduledDateIso: '',
    completedDateIso: '',
    balanceReminderDateIso: '',
    paymentMethod: '',
    termsSummary: '',
    healthGuaranteeNotes: '',
    notes: '',
    createdAt: TS,
    updatedAt: TS,
    ...overrides,
  };
}

function makeWoolHarvest(id: string, overrides: Partial<WoolHarvest> = {}): WoolHarvest {
  return {
    id,
    species: 'Rabbit',
    animalId: 'real-a',
    harvestDateIso: '2026-01-01',
    primeWeightGrams: 0,
    gradeWeightGrams: 0,
    harvestMethod: 'Shear',
    notes: '',
    createdAt: TS,
    updatedAt: TS,
    ...overrides,
  };
}

function makeMileageLog(id: string, overrides: Partial<MileageLog> = {}): MileageLog {
  return {
    id,
    species: 'Rabbit',
    dateIso: '2026-01-01',
    purpose: 'Show Travel',
    origin: '',
    destination: '',
    roundTrip: false,
    miles: 0,
    rateCentsPerMile: 0,
    taxDeductible: false,
    notes: '',
    createdAt: TS,
    updatedAt: TS,
    ...overrides,
  };
}

function makeJournalEntry(id: string, overrides: Partial<JournalEntry> = {}): JournalEntry {
  return {
    id,
    species: 'Rabbit',
    entryDateIso: '2026-01-01',
    title: id,
    body: '',
    colorCategory: 'slate',
    starRating: 0,
    tags: [],
    pinned: false,
    createdAt: TS,
    updatedAt: TS,
    ...overrides,
  };
}

function makeJudgeClub(id: string, overrides: Partial<JudgeClubContact> = {}): JudgeClubContact {
  return {
    id,
    species: 'Rabbit',
    clubName: id,
    sanctioningBody: 'ARBA',
    contactPerson: '',
    roleTitle: '',
    email: '',
    phone: '',
    cityState: '',
    venueName: '',
    notes: '',
    createdAt: TS,
    updatedAt: TS,
    ...overrides,
  };
}

function makeJudgeAssignment(id: string, overrides: Partial<JudgeAssignment> = {}): JudgeAssignment {
  return {
    id,
    species: 'Rabbit',
    showName: id,
    clubName: '',
    sanctioningBody: '',
    showDateIso: '2026-01-01',
    endDateIso: '',
    location: '',
    venueAddress: '',
    assignmentRole: '',
    breedsAssigned: '',
    bidStatus: 'Inquiry',
    bidSubmittedDateIso: '',
    bidResponseDueIso: '',
    contractStatus: 'Not Sent',
    contractNumber: '',
    contractSignedDateIso: '',
    judgingFeeCents: 0,
    perDiemCents: 0,
    hotelProvided: false,
    mileageReimbursementRateCents: 0,
    estimatedMiles: 0,
    actualMiles: 0,
    feePaid: false,
    feePaidDateIso: '',
    contractTermsSummary: '',
    notes: '',
    createdAt: TS,
    updatedAt: TS,
    ...overrides,
  };
}

function makeJudgeExpense(id: string, overrides: Partial<JudgeExpense> = {}): JudgeExpense {
  return {
    id,
    species: 'Rabbit',
    dateIso: '2026-01-01',
    category: 'Other',
    description: id,
    vendor: '',
    amountCents: 0,
    reimbursable: false,
    reimbursed: false,
    reimbursedDateIso: '',
    taxDeductible: false,
    notes: '',
    createdAt: TS,
    updatedAt: TS,
    ...overrides,
  };
}

describe('syncAndExports — backlog coverage arms', () => {
  it('merges incoming photos with blob preservation and missing timestamps', () => {
    const local = makeEmptySnapshot({
      animals: [makeAnimal('a-ts', { name: 'Local', updatedAt: '' })],
      animalPhotos: [
        makePhoto('p-old', {
          dataUrl: '',
          thumbnailDataUrl: '',
          updatedAt: '2026-02-01T00:00:00.000Z',
          mimeType: 'image/png',
          width: 100,
          height: 200,
          originalBytes: 300,
          storedBytes: 250,
        }),
        makePhoto('p-inc-newer', {
          dataUrl: '',
          thumbnailDataUrl: '',
          updatedAt: '2026-01-01T00:00:00.000Z',
          mimeType: 'image/jpeg',
          width: 50,
          height: 60,
          originalBytes: 70,
          storedBytes: 40,
        }),
        makePhoto('p-blob', {
          dataUrl: 'local-data',
          thumbnailDataUrl: 'local-thumb',
          updatedAt: '2026-01-01T00:00:00.000Z',
        }),
        makePhoto('p-both-blobs', {
          dataUrl: 'old-data',
          thumbnailDataUrl: 'old-thumb',
          updatedAt: '2026-01-01T00:00:00.000Z',
        }),
        makePhoto('p-no-blob', {
          dataUrl: '',
          thumbnailDataUrl: '',
          updatedAt: '',
          mimeType: 'image/gif',
          width: 1,
          height: 1,
          originalBytes: 1,
          storedBytes: 1,
        }),
      ],
    });

    const incoming = makeEmptySnapshot({
      animals: [makeAnimal('a-ts', { name: 'Remote', updatedAt: '' })],
      animalPhotos: [
        makePhoto('p-new'),
        makePhoto('p-old', {
          dataUrl: 'incoming-data',
          thumbnailDataUrl: 'incoming-thumb',
          updatedAt: '2026-01-01T00:00:00.000Z',
          mimeType: '',
          width: 0,
          height: 0,
          originalBytes: 0,
          storedBytes: 0,
        }),
        makePhoto('p-inc-newer', {
          dataUrl: 'inc-data',
          thumbnailDataUrl: 'inc-thumb',
          updatedAt: '2026-03-01T00:00:00.000Z',
          mimeType: 'image/webp',
          width: 70,
          height: 80,
          originalBytes: 90,
          storedBytes: 60,
          caption: 'newer',
        }),
        makePhoto('p-blob', {
          dataUrl: '',
          thumbnailDataUrl: '',
          updatedAt: '2026-03-01T00:00:00.000Z',
          caption: 'blobless newer',
        }),
        makePhoto('p-both-blobs', {
          dataUrl: 'new-data',
          thumbnailDataUrl: 'new-thumb',
          updatedAt: '2026-03-01T00:00:00.000Z',
        }),
        makePhoto('p-no-blob', {
          dataUrl: '',
          thumbnailDataUrl: '',
          updatedAt: '',
          mimeType: 'image/png',
          width: 2,
          height: 2,
          originalBytes: 2,
          storedBytes: 2,
        }),
        makePhoto(''),
      ],
    });

    const report = mergeWorkspaceSnapshots(local, incoming);
    const merged = new Map(report.snapshot.animalPhotos.map((photo) => [photo.id, photo]));

    expect(report.animalsKeptNewer).toBe(1);
    expect(report.snapshot.animals[0].name).toBe('Local');
    expect(report.photosMerged).toBe(5);
    expect(report.snapshot.animalPhotos).toHaveLength(6);

    expect(merged.get('p-new')?.id).toBe('p-new');
    const oldPhoto = merged.get('p-old');
    expect(oldPhoto?.dataUrl).toBe('incoming-data');
    expect(oldPhoto?.mimeType).toBe('image/png');
    expect(oldPhoto?.width).toBe(100);
    expect(oldPhoto?.height).toBe(200);
    expect(oldPhoto?.originalBytes).toBe(300);
    expect(oldPhoto?.storedBytes).toBe(250);

    const incNewer = merged.get('p-inc-newer');
    expect(incNewer?.dataUrl).toBe('inc-data');
    expect(incNewer?.mimeType).toBe('image/webp');
    expect(incNewer?.caption).toBe('newer');

    const preservedBlob = merged.get('p-blob');
    expect(preservedBlob?.dataUrl).toBe('local-data');
    expect(preservedBlob?.thumbnailDataUrl).toBe('local-thumb');
    expect(preservedBlob?.caption).toBe('blobless newer');

    const bothBlobs = merged.get('p-both-blobs');
    expect(bothBlobs?.dataUrl).toBe('new-data');
    expect(bothBlobs?.thumbnailDataUrl).toBe('new-thumb');

    expect(merged.get('p-no-blob')?.mimeType).toBe('image/gif');
  });

  it('merges sparse snapshots with fallback settings and keeps the non-empty local species curve', () => {
    const localProfile = {
      ...makeSpeciesProfile('Rabbit'),
      updatedAt: '',
      memoText: 'Local memo',
      memoUpdatedAt: '2026-01-01T00:00:00.000Z',
      targetWeightCurve: [{ ageDays: 21, weightGrams: 500, label: 'Local goal' }],
    };
    const incomingProfile = {
      ...makeSpeciesProfile('Rabbit'),
      updatedAt: '',
      memoText: 'Incoming memo',
      memoUpdatedAt: '2026-02-01T00:00:00.000Z',
      targetWeightCurve: [{ ageDays: 56, weightGrams: 2000, label: 'Incoming goal' }],
    };
    const local = deleteFields(
      makeEmptySnapshot({
        settings: makeSettings({ updatedAt: '', workspaceName: 'Local WS' }),
        speciesProfiles: [localProfile],
      }),
      COLLECTION_KEYS
    );
    const incoming = deleteFields(
      makeEmptySnapshot({
        settings: makeSettings({ updatedAt: '', workspaceName: 'Incoming WS' }),
        speciesProfiles: [incomingProfile],
      }),
      COLLECTION_KEYS
    );

    const report = mergeWorkspaceSnapshots(local, incoming);
    const mergedRabbit = report.snapshot.speciesProfiles.find((sp) => sp.name === 'Rabbit');

    expect(report.snapshot.settings.workspaceName).toBe('Local WS');
    expect(mergedRabbit?.memoText).toBe('Incoming memo');
    expect(mergedRabbit?.targetWeightCurve).toEqual([
      { ageDays: 21, weightGrams: 500, label: 'Local goal' },
    ]);
    expect(report.snapshot.animalPhotos).toEqual([]);
    expect(report.snapshot.feedBatches).toEqual([]);
    expect(report.snapshot.feedAllocations).toEqual([]);
    expect(report.snapshot.ledgerEntries).toEqual([]);
    expect(report.snapshot.processingLogs).toEqual([]);
    expect(report.snapshot.youthProjectBooks).toEqual([]);
    expect(report.snapshot.clientContacts).toEqual([]);
    expect(report.snapshot.waitlistEntries).toEqual([]);
    expect(report.snapshot.animalReservations).toEqual([]);
    expect(report.snapshot.woolHarvests).toEqual([]);
    expect(report.snapshot.mileageLogs).toEqual([]);
    expect(report.snapshot.journalEntries).toEqual([]);
    expect(report.snapshot.judgeClubs).toEqual([]);
    expect(report.snapshot.judgeAssignments).toEqual([]);
    expect(report.snapshot.judgeExpenses).toEqual([]);
  });

  it('describes a matched-rows import with every extra count in the receipt', () => {
    const sentence = describePlatformImportComplete(
      'Spreadsheet importer',
      {
        animals: 0,
        parentLinks: 1,
        weights: 1,
        breedings: 1,
        careJournalEntries: 1,
      },
      1
    );

    expect(sentence).toBe(
      'Spreadsheet importer import complete: 1 row matched to animals already in your herd; no new animals added; ' +
        '1 parent link, 1 weight saved on the animals, 1 breeding, 1 care journal entry'
    );
  });

  it('builds filenames for missing names, default stamps, CSV exports and every species reason', () => {
    expect(buildCleanBackupFileName(undefined, 'csv')).toMatch(
      /^pedigree-export-\d{4}-\d{2}-\d{2}\.csv$/
    );

    expect(buildSpeciesSafetyBackupFileName(undefined, 'Rabbit')).toMatch(
      /^pedigree-rabbit-backup-\d{4}-\d{2}-\d{2}-\d{6}\.json$/
    );
    expect(
      buildSpeciesSafetyBackupFileName('My Workspace', 'Rabbit', 'pre-remove-species', 'stamp')
    ).toBe('pedigree-rabbit-pre-remove-species-stamp.json');
    expect(
      buildSpeciesSafetyBackupFileName('My Workspace', 'Rabbit', 'pre-delete-all', 'stamp')
    ).toBe('pedigree-rabbit-pre-delete-all-stamp.json');
  });

  it('sorts animals with missing species and names and counts missing collections in backups and chunks', () => {
    const snapshot = deleteFields(
      makeEmptySnapshot({
        animals: [
          makeAnimal('empty-1', { species: '', name: '' }),
          makeAnimal('empty-2', { species: '', name: '' }),
          makeAnimal('unlisted', { species: 'Unlisted', name: 'Zed' }),
        ],
      }),
      COLLECTION_KEYS
    );

    const json = exportWorkspaceBackupJson(snapshot);
    const parsed = JSON.parse(json);
    const otherBucket = parsed.workspaceSummary.bySpecies.find(
      (bucket: { species: string }) => bucket.species === 'Other'
    );
    const unlistedBucket = parsed.workspaceSummary.bySpecies.find(
      (bucket: { species: string }) => bucket.species === 'Unlisted'
    );

    expect(parsed.animals.map((animal: { id: string }) => animal.id)).toEqual([
      'empty-1',
      'empty-2',
      'unlisted',
    ]);
    expect(otherBucket).toMatchObject({ totalAnimals: 2, activeAnimals: 2 });
    expect(unlistedBucket).toMatchObject({ totalAnimals: 1, activeAnimals: 1 });
    expect(parsed.workspaceSummary.counts.animalPhotos).toBe(0);
    expect(parsed.workspaceSummary.counts.feedBatches).toBe(0);
    expect(parsed.workspaceSummary.counts.feedAllocations).toBe(0);
    expect(parsed.workspaceSummary.counts.ledgerEntries).toBe(0);
    expect(parsed.workspaceSummary.counts.processingLogs).toBe(0);
    expect(parsed.workspaceSummary.counts.youthProjectBooks).toBe(0);
    expect(parsed.workspaceSummary.counts.clientContacts).toBe(0);
    expect(parsed.workspaceSummary.counts.waitlistEntries).toBe(0);
    expect(parsed.workspaceSummary.counts.animalReservations).toBe(0);
    expect(parsed.workspaceSummary.counts.woolHarvests).toBe(0);
    expect(parsed.workspaceSummary.counts.mileageLogs).toBe(0);
    expect(parsed.workspaceSummary.counts.journalEntries).toBe(0);
    expect(parsed.workspaceSummary.counts.judgeClubs).toBe(0);
    expect(parsed.workspaceSummary.counts.judgeAssignments).toBe(0);
    expect(parsed.workspaceSummary.counts.judgeExpenses).toBe(0);
    expect(parsed.animalPhotos).toEqual([]);
    expect(parsed.feedBatches).toEqual([]);
    expect(parsed.feedAllocations).toEqual([]);
    expect(parsed.ledgerEntries).toEqual([]);
    expect(parsed.processingLogs).toEqual([]);
    expect(parsed.youthProjectBooks).toEqual([]);
    expect(parsed.clientContacts).toEqual([]);
    expect(parsed.waitlistEntries).toEqual([]);
    expect(parsed.animalReservations).toEqual([]);
    expect(parsed.woolHarvests).toEqual([]);
    expect(parsed.mileageLogs).toEqual([]);
    expect(parsed.journalEntries).toEqual([]);
    expect(parsed.judgeClubs).toEqual([]);
    expect(parsed.judgeAssignments).toEqual([]);
    expect(parsed.judgeExpenses).toEqual([]);

    const streamed = Array.from(generateWorkspaceBackupJsonChunks(snapshot, undefined, 4096)).join('');
    expect(JSON.parse(streamed).animals).toHaveLength(3);
  });

  it('streams sample-stripped backups and yields at both empty-section and closing-section chunk boundaries', () => {
    const withSamples = makeEmptySnapshot({
      animals: [
        makeAnimal('seed-rabbit-sire', { createdAt: TS, updatedAt: TS }),
        makeAnimal('real-a'),
      ],
      feedBatches: [makeFeedBatch('seed-batch'), makeFeedBatch('feed-real')],
    });
    const stripped = JSON.parse(
      Array.from(
        generateWorkspaceBackupJsonChunks(withSamples, { includeSampleData: false }, 4096)
      ).join('')
    );
    expect(stripped.animals.map((animal: { id: string }) => animal.id)).toEqual(['real-a']);
    expect(stripped.feedBatches.map((batch: { id: string }) => batch.id)).toEqual(['feed-real']);

    const hugeHeader = makeEmptySnapshot({
      settings: makeSettings({ workspaceName: 'W'.repeat(6000) }),
      speciesProfiles: [],
    });
    const emptySectionChunks = Array.from(
      generateWorkspaceBackupJsonChunks(hugeHeader, undefined, 4096)
    );
    expect(emptySectionChunks.length).toBeGreaterThan(1);
    expect(emptySectionChunks[0]).toContain('"speciesProfiles": [],\n');
    expect(emptySectionChunks[0].length).toBeGreaterThanOrEqual(4096);
    expect(JSON.parse(emptySectionChunks.join('')).workspaceSummary.workspaceName).toBe(
      'W'.repeat(6000)
    );

    const baseSnapshot = (notes: string) =>
      makeEmptySnapshot({
        speciesProfiles: [],
        judgeExpenses: [makeJudgeExpense('jx-1', { notes })],
      });
    const baseLength = exportWorkspaceBackupJson(baseSnapshot('')).lastIndexOf('  ]\n');
    let foundClosingBoundary = false;
    for (const desired of Array.from({length: 40}, (_,i)=>4076+i)) {
      const pad = desired - baseLength;
      if (pad < 0) continue;
      const chunks = Array.from(
        generateWorkspaceBackupJsonChunks(baseSnapshot('n'.repeat(pad)), undefined, 4096)
      );
      if (
        chunks[chunks.length - 1] === '}' &&
        chunks[chunks.length - 2]?.endsWith('  ]\n')
      ) {
        const parsed = JSON.parse(chunks.join(''));
        expect(parsed.judgeExpenses[0].notes).toHaveLength(pad);
        foundClosingBoundary = true;
        break;
      }
    }
    expect(foundClosingBoundary).toBe(true);
  });

  it('strips sample-managed rows from every collection and keeps edited sample animals with cleared parents', () => {
    const snapshot = makeEmptySnapshot({
      animals: [
        makeAnimal('seed-rabbit-sire', { createdAt: TS, updatedAt: TS }),
        makeAnimal('real-a', { sireId: '', damId: '' }),
        makeAnimal('seed-edited-sire', {
          createdAt: TS,
          updatedAt: '2026-02-01T00:00:00.000Z',
          sireId: 'seed-rabbit-sire',
          damId: '',
        }),
        makeAnimal('seed-edited-dam', {
          createdAt: TS,
          updatedAt: '2026-02-01T00:00:00.000Z',
          sireId: '',
          damId: 'seed-rabbit-sire',
        }),
        makeAnimal('real-child', { sireId: 'seed-rabbit-sire', damId: '' }),
      ],
      animalPhotos: [
        makePhoto('seed-photo', { animalId: 'real-a' }),
        makePhoto('photo-managed', { animalId: 'seed-rabbit-sire' }),
        makePhoto('photo-real', { animalId: 'real-a' }),
      ],
      cages: [makeCage('seed-cage'), makeCage('cage-real')],
      breedings: [makeBreeding('seed-breeding'), makeBreeding('b-real')],
      tasks: [
        makeTask('seed-task'),
        makeTask('task-managed-animal', { linkedAnimalId: 'seed-rabbit-sire' }),
        makeTask('task-managed-breeding', {
          linkedAnimalId: 'real-a',
          linkedBreedingId: 'seed-breeding',
        }),
        makeTask('task-plain', { linkedAnimalId: '', linkedBreedingId: '' }),
        makeTask('task-real', { linkedAnimalId: 'real-a', linkedBreedingId: 'b-real' }),
      ],
      careLogs: [
        makeCareLog('seed-care'),
        makeCareLog('care-managed', { animalId: 'seed-rabbit-sire' }),
        makeCareLog('care-real', { animalId: 'real-a' }),
      ],
      shows: [
        makeShow('seed-show'),
        makeShow('show-mixed', { enteredAnimalIds: ['seed-rabbit-sire', 'real-a'] }),
        makeShow('show-real', { enteredAnimalIds: ['real-a'] }),
      ],
      feedBatches: [makeFeedBatch('seed-batch'), makeFeedBatch('feed-real')],
      feedAllocations: [
        makeFeedAllocation('seed-alloc'),
        makeFeedAllocation('alloc-managed', { feedBatchId: 'seed-batch' }),
        makeFeedAllocation('alloc-real', { feedBatchId: 'feed-real' }),
      ],
      ledgerEntries: [makeLedgerEntry('seed-ledger'), makeLedgerEntry('ledger-real')],
      processingLogs: [
        makeProcessingLog('seed-processing'),
        makeProcessingLog('processing-real'),
      ],
      youthProjectBooks: [makeYouthBook('seed-youth'), makeYouthBook('youth-real')],
      clientContacts: [makeClientContact('seed-client'), makeClientContact('client-real')],
      waitlistEntries: [makeWaitlistEntry('seed-waitlist'), makeWaitlistEntry('waitlist-real')],
      animalReservations: [
        makeReservation('seed-reservation'),
        makeReservation('reservation-real'),
      ],
      woolHarvests: [
        makeWoolHarvest('seed-wool'),
        makeWoolHarvest('wool-managed', { animalId: 'seed-rabbit-sire' }),
        makeWoolHarvest('wool-real', { animalId: 'real-a' }),
      ],
      mileageLogs: [makeMileageLog('seed-mileage'), makeMileageLog('mileage-real')],
      journalEntries: [makeJournalEntry('seed-journal'), makeJournalEntry('journal-real')],
      judgeClubs: [makeJudgeClub('seed-club'), makeJudgeClub('club-real')],
      judgeAssignments: [
        makeJudgeAssignment('seed-assignment'),
        makeJudgeAssignment('assignment-real'),
      ],
      judgeExpenses: [makeJudgeExpense('seed-expense'), makeJudgeExpense('expense-real')],
    });

    const result = stripSampleDataFromSnapshot(snapshot);
    const byId = new Map(result.animals.map((animal) => [animal.id, animal]));

    expect(result.animals.map((animal) => animal.id)).toEqual([
      'real-a',
      'seed-edited-sire',
      'seed-edited-dam',
    ]);
    expect(byId.get('seed-edited-sire')?.sireId).toBe('');
    expect(byId.get('seed-edited-sire')?.damId).toBe('');
    expect(byId.get('seed-edited-dam')?.sireId).toBe('');
    expect(byId.get('seed-edited-dam')?.damId).toBe('');
    expect(byId.get('seed-edited-sire')?.updatedAt).not.toBe('2026-02-01T00:00:00.000Z');

    expect(result.animalPhotos.map((row) => row.id)).toEqual(['photo-real']);
    expect(result.cages.map((row) => row.id)).toEqual(['cage-real']);
    expect(result.breedings.map((row) => row.id)).toEqual(['b-real']);
    expect(result.tasks.map((row) => row.id)).toEqual(['task-plain', 'task-real']);
    expect(result.careLogs.map((row) => row.id)).toEqual(['care-real']);
    expect(result.shows.map((row) => row.id)).toEqual(['show-mixed', 'show-real']);
    expect(result.shows[0].enteredAnimalIds).toEqual(['real-a']);
    expect(result.feedBatches.map((row) => row.id)).toEqual(['feed-real']);
    expect(result.feedAllocations.map((row) => row.id)).toEqual(['alloc-real']);
    expect(result.woolHarvests?.map((row) => row.id)).toEqual(['wool-real']);
    expect(result.ledgerEntries?.map((row) => row.id)).toEqual(['ledger-real']);
    expect(result.processingLogs?.map((row) => row.id)).toEqual(['processing-real']);
    expect(result.youthProjectBooks?.map((row) => row.id)).toEqual(['youth-real']);
    expect(result.clientContacts?.map((row) => row.id)).toEqual(['client-real']);
    expect(result.waitlistEntries?.map((row) => row.id)).toEqual(['waitlist-real']);
    expect(result.animalReservations?.map((row) => row.id)).toEqual(['reservation-real']);
    expect(result.mileageLogs?.map((row) => row.id)).toEqual(['mileage-real']);
    expect(result.journalEntries?.map((row) => row.id)).toEqual(['journal-real']);
    expect(result.judgeClubs?.map((row) => row.id)).toEqual(['club-real']);
    expect(result.judgeAssignments?.map((row) => row.id)).toEqual(['assignment-real']);
    expect(result.judgeExpenses?.map((row) => row.id)).toEqual(['expense-real']);

    const sparse = stripSampleDataFromSnapshot(
      deleteFields(makeEmptySnapshot(), STRIP_SPARSE_KEYS)
    );
    expect(sparse.animals).toEqual([]);
    expect(sparse.animalPhotos).toEqual([]);
    expect(sparse.cages).toEqual([]);
    expect(sparse.breedings).toEqual([]);
    expect(sparse.tasks).toEqual([]);
    expect(sparse.careLogs).toEqual([]);
    expect(sparse.shows).toEqual([]);
    expect(sparse.feedBatches).toEqual([]);
    expect(sparse.feedAllocations).toEqual([]);
  });

  it('exports sparse single-species backups and follows species or animal-linked rows', () => {
    const sparseSnapshot = deleteFields(
      makeEmptySnapshot({
        speciesProfiles: [makeSpeciesProfile('Rabbit')],
        animals: [makeAnimal('r1', { species: 'Rabbit' })],
      }),
      COLLECTION_KEYS
    );

    const missingProfile = JSON.parse(
      exportSpeciesBackupJson(sparseSnapshot, 'Goat')
    );
    expect(missingProfile.backupScope).toBe('species');
    expect(missingProfile.backupReason).toBe('manual');
    expect(missingProfile.targetSpecies).toBe('Goat');
    expect(missingProfile.speciesProfiles).toEqual([]);
    expect(missingProfile.animalPhotos).toEqual([]);
    expect(missingProfile.feedBatches).toEqual([]);
    expect(missingProfile.feedAllocations).toEqual([]);
    expect(missingProfile.ledgerEntries).toEqual([]);
    expect(missingProfile.processingLogs).toEqual([]);
    expect(missingProfile.youthProjectBooks).toEqual([]);
    expect(missingProfile.clientContacts).toEqual([]);
    expect(missingProfile.waitlistEntries).toEqual([]);
    expect(missingProfile.animalReservations).toEqual([]);
    expect(missingProfile.woolHarvests).toEqual([]);
    expect(missingProfile.mileageLogs).toEqual([]);
    expect(missingProfile.journalEntries).toEqual([]);
    expect(missingProfile.judgeClubs).toEqual([]);
    expect(missingProfile.judgeAssignments).toEqual([]);
    expect(missingProfile.judgeExpenses).toEqual([]);

    const linkedSnapshot = makeEmptySnapshot({
      speciesProfiles: [makeSpeciesProfile('Rabbit')],
      animals: [makeAnimal('r1', { species: 'Rabbit' })],
      animalPhotos: [makePhoto('p-sheep', { species: 'Sheep', animalId: 'r1' })],
      careLogs: [makeCareLog('care-link', { species: 'Sheep', animalId: 'r1' })],
      woolHarvests: [makeWoolHarvest('wool-link', { species: 'Sheep', animalId: 'r1' })],
    });
    const rabbitOnly = JSON.parse(exportSpeciesBackupJson(linkedSnapshot, 'Rabbit'));
    expect(rabbitOnly.animalPhotos.map((row: { id: string }) => row.id)).toEqual(['p-sheep']);
    expect(rabbitOnly.careLogs.map((row: { id: string }) => row.id)).toEqual(['care-link']);
    expect(rabbitOnly.woolHarvests.map((row: { id: string }) => row.id)).toEqual(['wool-link']);
  });
});
