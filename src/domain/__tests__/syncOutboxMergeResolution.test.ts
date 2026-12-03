/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */
import { describe, expect, it } from 'vitest';
import {
  makeAnimal,
  makeEmptySnapshot,
  makeSettings,
  makeSpeciesProfile,
} from './testFixtures';
import { mergeDeltaOperations } from '../syncOutbox';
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
import { MAX_DELTA_OPERATIONS, type SyncEntityType, type SyncOperation } from '../inputSanitization';

const TS = '2026-06-01T10:00:00.000Z';
const LOCAL_TS = '2026-01-15T12:00:00.000Z';
const IMAGE = 'data:image/png;base64,iVBORw0KGgo=';

/** A collection row with the fields this merge reads; the cast keeps the model honest at use. */
const row = <T>(value: { id: string; updatedAt: string; _rev?: number } & Record<string, unknown>) =>
  value as unknown as T;

const photo = (over: Partial<AnimalPhoto> = {}): AnimalPhoto =>
  ({
    id: 'p1',
    species: 'Rabbit',
    animalId: 'a1',
    isPrimary: false,
    sortOrder: 1,
    caption: 'front',
    originalFileName: 'front.png',
    mimeType: 'image/png',
    width: 10,
    height: 10,
    originalBytes: 10,
    storedBytes: 10,
    thumbnailDataUrl: '',
    dataUrl: '',
    createdAt: LOCAL_TS,
    updatedAt: LOCAL_TS,
    ...over,
  }) as AnimalPhoto;

const show = (over: Partial<ShowEvent> = {}): ShowEvent =>
  ({
    id: 'sh1',
    species: 'Rabbit',
    name: 'County Fair',
    location: 'Hall',
    sanctioningBody: 'ARBA',
    eventDateIso: '2026-05-01',
    entryDeadlineIso: '',
    enteredAnimalIds: [],
    notes: '',
    createdAt: LOCAL_TS,
    updatedAt: LOCAL_TS,
    ...over,
  }) as ShowEvent;

const baseSnapshot = (): WorkspaceSnapshot =>
  makeEmptySnapshot({
    settings: makeSettings({ workspaceName: 'Willow Creek' }),
    speciesProfiles: [
      makeSpeciesProfile('Rabbit'),
      makeSpeciesProfile('Sheep'),
    ],
    animals: [makeAnimal('a1', { name: 'Clover', tattoo: 'A1', weightGrams: 4500 })],
    animalPhotos: [photo()],
    cages: [row<CageLocation>({ id: 'c1', label: 'R-1', notes: '', updatedAt: LOCAL_TS })],
    breedings: [
      row<BreedingRecord>({ id: 'b1', damName: 'Doe', sireName: 'Buck', updatedAt: LOCAL_TS }),
    ],
    tasks: [row<WorkspaceTask>({ id: 't1', title: 'Weigh kits', updatedAt: LOCAL_TS })],
    careLogs: [row<CareLog>({ id: 'cl1', title: 'Nail trim', updatedAt: LOCAL_TS })],
    shows: [show()],
    feedBatches: [
      row<FeedBatch>({
        id: 'fb1',
        brand: 'Manna',
        productName: 'Grow',
        lotNumber: 'L1',
        updatedAt: LOCAL_TS,
      }),
    ],
    feedAllocations: [
      row<FeedAllocation>({
        id: 'fa1',
        targetLabel: 'Pen A',
        targetType: 'pen',
        quantity: 3,
        unit: 'lbs',
        updatedAt: LOCAL_TS,
      }),
    ],
    ledgerEntries: [
      row<LedgerEntry>({ id: 'le1', title: 'Feed bill', updatedAt: LOCAL_TS }),
    ],
    processingLogs: [
      row<ProcessingLog>({ id: 'pl1', title: 'Freezer batch', updatedAt: LOCAL_TS }),
    ],
    youthProjectBooks: [
      row<YouthProjectBook>({ id: 'yp1', projectTitle: 'Market Pen', updatedAt: LOCAL_TS }),
    ],
    clientContacts: [
      row<ClientContact>({ id: 'cc1', fullName: 'Jo Whitfield', updatedAt: LOCAL_TS }),
    ],
    waitlistEntries: [
      row<WaitlistEntry>({ id: 'wl1', clientName: 'Jo', priorityRank: 2, updatedAt: LOCAL_TS }),
    ],
    animalReservations: [
      row<AnimalReservation>({
        id: 'ar1',
        agreementNumber: 'AGR-7',
        clientName: 'Jo',
        updatedAt: LOCAL_TS,
      }),
    ],
    woolHarvests: [
      row<WoolHarvest>({ id: 'wh1', harvestDateIso: '2026-05-01', updatedAt: LOCAL_TS }),
    ],
    mileageLogs: [
      row<MileageLog>({ id: 'ml1', purpose: 'Vet visit', dateIso: '2026-05-02', updatedAt: LOCAL_TS }),
    ],
    journalEntries: [
      row<JournalEntry>({
        id: 'je1',
        title: 'Kindling notes',
        entryDateIso: '2026-05-03',
        updatedAt: LOCAL_TS,
      }),
    ],
    judgeClubs: [
      row<JudgeClubContact>({ id: 'jc1', clubName: 'Blue Ridge Club', updatedAt: LOCAL_TS }),
    ],
    judgeAssignments: [
      row<JudgeAssignment>({
        id: 'ja1',
        showName: 'County Fair',
        showDateIso: '2026-05-04',
        updatedAt: LOCAL_TS,
      }),
    ],
    judgeExpenses: [
      row<JudgeExpense>({
        id: 'jx1',
        description: 'Entry fee',
        dateIso: '2026-05-05',
        updatedAt: LOCAL_TS,
      }),
    ],
  });

let opSeq = 0;

const op = (over: Partial<SyncOperation> = {}): SyncOperation => {
  opSeq += 1;
  return {
    op_id: `op-${opSeq}`,
    entity_type: 'animal',
    entity_uuid: 'a1',
    device_id: 'dev-a',
    timestamp: TS,
    logical_counter: opSeq,
    field_name: 'weightGrams',
    new_value: 4600,
    ...over,
  };
};

const fieldEditRow = (): Array<{
  type: SyncEntityType;
  uuid: string;
  field: string;
  value: unknown;
  read: (snapshot: WorkspaceSnapshot) => unknown;
}> => [
  { type: 'animal', uuid: 'a1', field: 'weightGrams', value: 4800, read: (s) => s.animals[0].weightGrams },
  { type: 'photo', uuid: 'p1', field: 'caption', value: 'side', read: (s) => s.animalPhotos?.[0]?.caption },
  { type: 'cage', uuid: 'c1', field: 'notes', value: 'deep clean', read: (s) => s.cages[0].notes },
  { type: 'breeding', uuid: 'b1', field: 'liveCount', value: 6, read: (s) => s.breedings[0].liveCount },
  { type: 'task', uuid: 't1', field: 'completed', value: true, read: (s) => s.tasks[0].completed },
  { type: 'careLog', uuid: 'cl1', field: 'notes', value: 'settled', read: (s) => s.careLogs[0].notes },
  { type: 'show', uuid: 'sh1', field: 'notes', value: 'warm hall', read: (s) => s.shows[0].notes },
  {
    type: 'feedBatch',
    uuid: 'fb1',
    field: 'remainingQuantity',
    value: 5,
    read: (s) => s.feedBatches?.[0]?.remainingQuantity,
  },
  {
    type: 'feedAllocation',
    uuid: 'fa1',
    field: 'quantity',
    value: 4,
    read: (s) => s.feedAllocations?.[0]?.quantity,
  },
  { type: 'ledgerEntry', uuid: 'le1', field: 'title', value: 'Feed bill 2', read: (s) => s.ledgerEntries?.[0]?.title },
  {
    type: 'processingLog',
    uuid: 'pl1',
    field: 'title',
    value: 'Freezer batch 2',
    read: (s) => s.processingLogs?.[0]?.title,
  },
  {
    type: 'youthProjectBook',
    uuid: 'yp1',
    field: 'projectTitle',
    value: 'Market Pen 2',
    read: (s) => s.youthProjectBooks?.[0]?.projectTitle,
  },
  {
    type: 'clientContact',
    uuid: 'cc1',
    field: 'fullName',
    value: 'Jo W.',
    read: (s) => s.clientContacts?.[0]?.fullName,
  },
  {
    type: 'waitlistEntry',
    uuid: 'wl1',
    field: 'priorityRank',
    value: 1,
    read: (s) => s.waitlistEntries?.[0]?.priorityRank,
  },
  {
    type: 'animalReservation',
    uuid: 'ar1',
    field: 'agreementNumber',
    value: 'AGR-8',
    read: (s) => s.animalReservations?.[0]?.agreementNumber,
  },
  {
    type: 'woolHarvest',
    uuid: 'wh1',
    field: 'harvestDateIso',
    value: '2026-05-06',
    read: (s) => s.woolHarvests?.[0]?.harvestDateIso,
  },
  {
    type: 'mileageLog',
    uuid: 'ml1',
    field: 'purpose',
    value: 'Show trip',
    read: (s) => s.mileageLogs?.[0]?.purpose,
  },
  {
    type: 'journalEntry',
    uuid: 'je1',
    field: 'title',
    value: 'Kindling update',
    read: (s) => s.journalEntries?.[0]?.title,
  },
  {
    type: 'judgeClub',
    uuid: 'jc1',
    field: 'clubName',
    value: 'New Club',
    read: (s) => s.judgeClubs?.[0]?.clubName,
  },
  {
    type: 'judgeAssignment',
    uuid: 'ja1',
    field: 'showName',
    value: 'State Fair',
    read: (s) => s.judgeAssignments?.[0]?.showName,
  },
  {
    type: 'judgeExpense',
    uuid: 'jx1',
    field: 'description',
    value: 'Fuel',
    read: (s) => s.judgeExpenses?.[0]?.description,
  },
];

describe('sync outbox merge resolution', () => {
  it('applies a field edit to every synced collection and stamps the incoming timestamp', () => {
    for (const entry of fieldEditRow()) {
      const result = mergeDeltaOperations(
        baseSnapshot(),
        [],
        [
          op({
            entity_type: entry.type,
            entity_uuid: entry.uuid,
            field_name: entry.field,
            new_value: entry.value,
            record_rev: 4,
          }),
        ],
        'dev-a'
      );
      expect(entry.read(result.nextSnapshot), `${entry.type}.${entry.field}`).toEqual(entry.value);
      expect(result.appliedOpCount).toBe(1);
      expect(result.newConflicts).toEqual([]);
    }
  });

  it('renames a species profile and keeps the profile list sorted', () => {
    const result = mergeDeltaOperations(
      baseSnapshot(),
      [],
      [
        op({
          entity_type: 'species',
          entity_uuid: baseSnapshot().speciesProfiles[0].id,
          field_name: 'name',
          new_value: 'Rex Rabbit',
          record_rev: 2,
        }),
      ],
      'dev-a'
    );
    expect(result.nextSnapshot.speciesProfiles.map((s) => s.name)).toEqual(['Rex Rabbit', 'Sheep']);
  });

  it('writes a settings field and sanitizes the custom palette to allowed hex keys', () => {
    const result = mergeDeltaOperations(
      baseSnapshot(),
      [],
      [
        op({
          entity_type: 'settings',
          entity_uuid: 'default',
          field_name: 'themeMode',
          new_value: 'dark',
          record_rev: 2,
        }),
        op({
          entity_type: 'settings',
          entity_uuid: 'default',
          field_name: 'customColors',
          new_value: { lightPrimary: '#aabbcc', darkAccent: '#123456', madeUp: '#ffffff' },
          record_rev: 3,
        }),
      ],
      'dev-a'
    );
    expect(result.nextSnapshot.settings.themeMode).toBe('dark');
    expect(result.nextSnapshot.settings.customColors).toEqual({
      lightPrimary: '#AABBCC',
      darkAccent: '#123456',
    });
    expect(result.nextSnapshot.settings.updatedAt).toBe(TS);
    expect(result.nextSnapshot.settings._rev).toBe(3);
  });

  it('drops an unreadable custom palette instead of writing it', () => {
    const result = mergeDeltaOperations(
      baseSnapshot(),
      [],
      [
        op({
          entity_type: 'settings',
          entity_uuid: 'default',
          field_name: 'customColors',
          new_value: 'not-a-palette',
        }),
      ],
      'dev-a'
    );
    expect(result.nextSnapshot.settings.customColors).toBeUndefined();
  });

  it('ignores create and delete operations addressed to the settings record', () => {
    const result = mergeDeltaOperations(
      baseSnapshot(),
      [],
      [
        op({ entity_type: 'settings', entity_uuid: 'default', field_name: '__create__', new_value: { themeMode: 'dark' } }),
        op({ entity_type: 'settings', entity_uuid: 'default', field_name: '__delete__', new_value: true }),
      ],
      'dev-a'
    );
    expect(result.nextSnapshot.settings.themeMode).toBe('light');
    expect(result.appliedOpCount).toBe(2);
  });

  it('cleans species memos, missing memo timestamps and breed overrides on the merged snapshot', () => {
    const snapshot = baseSnapshot();
    snapshot.speciesProfiles = [
      {
        ...makeSpeciesProfile('Rabbit'),
        memoText: 'Kindling\u0000 notes',
        memoUpdatedAt: 42,
        breedOverrides: [
          { breed: '  Rex ', gestationDays: 30.6 },
          { breed: '' },
          'junk',
        ],
      },
      { ...makeSpeciesProfile('Sheep'), sortOrder: 1 },
    ] as WorkspaceSnapshot['speciesProfiles'];

    const result = mergeDeltaOperations(
      snapshot,
      [],
      [op({ entity_type: 'settings', entity_uuid: 'default', field_name: 'themeMode', new_value: 'dark' })],
      'dev-a'
    );

    const rabbit = result.nextSnapshot.speciesProfiles.find((s) => s.name === 'Rabbit');
    expect(rabbit?.memoText).toBe('Kindling notes');
    expect(rabbit?.memoUpdatedAt).toBe('');
    expect(rabbit?.breedOverrides).toHaveLength(1);
    expect(rabbit?.breedOverrides?.[0]).toMatchObject({ breed: 'Rex', gestationDays: 31 });
    expect(result.nextSnapshot.speciesProfiles.map((s) => s.name)).toEqual(['Sheep', 'Rabbit']);
  });

  it('creates a record in every collection, forcing the operation id and revision', () => {
    const creations: Array<{ type: SyncEntityType; uuid: string; value: Record<string, unknown> }> = [
      { type: 'animal', uuid: 'a2', value: { name: 'Pip' } },
      { type: 'photo', uuid: 'p2', value: { animalId: 'a1', caption: 'rear', dataUrl: '', thumbnailDataUrl: '' } },
      { type: 'cage', uuid: 'c2', value: { label: 'R-2' } },
      { type: 'breeding', uuid: 'b2', value: { damName: 'Doe', sireName: 'Buck' } },
      { type: 'task', uuid: 't2', value: { title: 'Clean cages' } },
      { type: 'careLog', uuid: 'cl2', value: { title: 'Water' } },
      { type: 'show', uuid: 'sh2', value: { name: 'State Fair' } },
      { type: 'feedBatch', uuid: 'fb2', value: { productName: 'Bloom' } },
      { type: 'feedAllocation', uuid: 'fa2', value: { quantity: 1 } },
      { type: 'ledgerEntry', uuid: 'le2', value: { title: 'Entry fee' } },
      { type: 'processingLog', uuid: 'pl2', value: { title: 'Batch 2' } },
      { type: 'youthProjectBook', uuid: 'yp2', value: { projectTitle: 'Pen 2' } },
      { type: 'clientContact', uuid: 'cc2', value: { fullName: 'Sam' } },
      { type: 'waitlistEntry', uuid: 'wl2', value: { clientName: 'Sam' } },
      { type: 'animalReservation', uuid: 'ar2', value: { agreementNumber: 'AGR-9' } },
      { type: 'woolHarvest', uuid: 'wh2', value: { harvestDateIso: '2026-05-07' } },
      { type: 'mileageLog', uuid: 'ml2', value: { purpose: 'Feed run' } },
      { type: 'journalEntry', uuid: 'je2', value: { title: 'Weigh-in' } },
      { type: 'judgeClub', uuid: 'jc2', value: { clubName: 'Valley Club' } },
      { type: 'judgeAssignment', uuid: 'ja2', value: { showName: 'State Fair' } },
      { type: 'judgeExpense', uuid: 'jx2', value: { description: 'Parking' } },
      { type: 'species', uuid: 'species-goat', value: { name: 'Goat' } },
    ];

    for (const creation of creations) {
      const result = mergeDeltaOperations(
        baseSnapshot(),
        [],
        [
          op({
            entity_type: creation.type,
            entity_uuid: creation.uuid,
            field_name: '__create__',
            new_value: { id: 'ignored', ...creation.value },
            record_rev: 2.6,
          }),
        ],
        'dev-a'
      );
      const collections: Array<Array<{ id: string; _rev?: number }>> = [
        result.nextSnapshot.animals,
        result.nextSnapshot.animalPhotos ?? [],
        result.nextSnapshot.cages,
        result.nextSnapshot.breedings,
        result.nextSnapshot.tasks,
        result.nextSnapshot.careLogs,
        result.nextSnapshot.shows,
        result.nextSnapshot.feedBatches ?? [],
        result.nextSnapshot.feedAllocations ?? [],
        result.nextSnapshot.ledgerEntries ?? [],
        result.nextSnapshot.processingLogs ?? [],
        result.nextSnapshot.youthProjectBooks ?? [],
        result.nextSnapshot.clientContacts ?? [],
        result.nextSnapshot.waitlistEntries ?? [],
        result.nextSnapshot.animalReservations ?? [],
        result.nextSnapshot.woolHarvests ?? [],
        result.nextSnapshot.mileageLogs ?? [],
        result.nextSnapshot.journalEntries ?? [],
        result.nextSnapshot.judgeClubs ?? [],
        result.nextSnapshot.judgeAssignments ?? [],
        result.nextSnapshot.judgeExpenses ?? [],
        result.nextSnapshot.speciesProfiles,
      ];
      const created = collections.flat().find((item) => item.id === creation.uuid);
      expect(created, `${creation.type} create`).toBeDefined();
      expect(created?._rev).toBe(2);
    }
  });

  it('keeps the local record when a create arrives for an id it already has', () => {
    const result = mergeDeltaOperations(
      baseSnapshot(),
      [op({ op_id: 'local-create', field_name: '__create__', new_value: { name: 'Clover' }, device_id: 'dev-a' })],
      [op({ field_name: '__create__', new_value: { name: 'Impostor' }, device_id: 'dev-b' })],
      'dev-a'
    );
    expect(result.nextSnapshot.animals).toHaveLength(1);
    expect(result.nextSnapshot.animals[0].name).toBe('Clover');
    expect(result.newConflicts).toEqual([]);
  });

  it('ignores a create whose value is not an object, because validation refuses it first', () => {
    const result = mergeDeltaOperations(
      baseSnapshot(),
      [],
      [op({ entity_uuid: 'a9', field_name: '__create__', new_value: null })],
      'dev-a'
    );
    expect(result.nextSnapshot.animals.map((a) => a.id)).toEqual(['a1']);
    expect(result.appliedOpCount).toBe(0);
  });

  it('deletes a record through its delete operation and treats an unknown id as a no-op', () => {
    const deleted = mergeDeltaOperations(
      baseSnapshot(),
      [],
      [
        op({ entity_uuid: 't1', entity_type: 'task', field_name: '__delete__', new_value: true }),
        op({ entity_uuid: 't9', entity_type: 'task', field_name: '__delete__', new_value: true }),
      ],
      'dev-a'
    );
    expect(deleted.nextSnapshot.tasks).toEqual([]);
    expect(deleted.appliedOpCount).toBe(2);
  });

  it('sanitizes a photo created with only a thumbnail, an empty pair or an unsafe payload', () => {
    const thumbnailOnly = mergeDeltaOperations(
      baseSnapshot(),
      [],
      [
        op({
          entity_type: 'photo',
          entity_uuid: 'p3',
          field_name: '__create__',
          new_value: { animalId: 'a1', dataUrl: '', thumbnailDataUrl: IMAGE },
        }),
      ],
      'dev-a'
    );
    const createdThumb = thumbnailOnly.nextSnapshot.animalPhotos?.find((p) => p.id === 'p3');
    expect(createdThumb?.dataUrl).toBe(IMAGE);
    expect(createdThumb?.thumbnailDataUrl).toBe(IMAGE);

    const unsafe = mergeDeltaOperations(
      baseSnapshot(),
      [],
      [
        op({
          entity_type: 'photo',
          entity_uuid: 'p4',
          field_name: '__create__',
          new_value: { animalId: 'a1', dataUrl: 'javascript:alert(1)', thumbnailDataUrl: '' },
        }),
      ],
      'dev-a'
    );
    expect(unsafe.nextSnapshot.animalPhotos?.some((p) => p.id === 'p4')).toBe(false);

    const empty = mergeDeltaOperations(
      baseSnapshot(),
      [],
      [
        op({
          entity_type: 'photo',
          entity_uuid: 'p5',
          field_name: '__create__',
          new_value: { animalId: 'a1', dataUrl: '', thumbnailDataUrl: '' },
        }),
      ],
      'dev-a'
    );
    const createdEmpty = empty.nextSnapshot.animalPhotos?.find((p) => p.id === 'p5');
    expect(createdEmpty).toMatchObject({ dataUrl: '', thumbnailDataUrl: '' });
  });

  it('falls back to a safe data URL when a created photo carries an unsafe thumbnail', () => {
    const result = mergeDeltaOperations(
      baseSnapshot(),
      [],
      [
        op({
          entity_type: 'photo',
          entity_uuid: 'p6',
          field_name: '__create__',
          new_value: { animalId: 'a1', dataUrl: IMAGE, thumbnailDataUrl: 'data:text/html,<script>' },
        }),
      ],
      'dev-a'
    );
    const created = result.nextSnapshot.animalPhotos?.find((p) => p.id === 'p6');
    expect(created?.dataUrl).toBe(IMAGE);
    expect(created?.thumbnailDataUrl).toBe(IMAGE);
  });

  it('keeps and normalizes a photo data URL only when it is a safe raster payload', () => {
    const unsafe = mergeDeltaOperations(
      baseSnapshot(),
      [],
      [
        op({
          entity_type: 'photo',
          entity_uuid: 'p1',
          field_name: 'dataUrl',
          new_value: 'data:image/svg+xml;base64,AAAA',
        }),
      ],
      'dev-a'
    );
    expect(unsafe.nextSnapshot.animalPhotos?.[0]?.dataUrl).toBe('');

    const safe = mergeDeltaOperations(
      baseSnapshot(),
      [],
      [
        op({
          entity_type: 'photo',
          entity_uuid: 'p1',
          field_name: 'dataUrl',
          new_value: ' data:image/pjpeg;base64,AA BB ',
        }),
      ],
      'dev-a'
    );
    expect(safe.nextSnapshot.animalPhotos?.[0]?.dataUrl).toBe('data:image/jpeg;base64,AABB');
  });

  it('normalizes show results and merges the entered animals when a show is created', () => {
    const result = mergeDeltaOperations(
      baseSnapshot(),
      [],
      [
        op({
          entity_type: 'show',
          entity_uuid: 'sh3',
          field_name: '__create__',
          new_value: {
            name: 'State Fair',
            enteredAnimalIds: ['a1', 'a1', ''],
            results: [
              { animalId: 'a2', pointsEarned: 3 },
              { animalId: '__proto__' },
              { pointsEarned: 5 },
              'junk',
            ],
          },
        }),
      ],
      'dev-a'
    );
    const created = result.nextSnapshot.shows.find((s) => s.id === 'sh3');
    expect(created?.results?.map((r) => r.animalId)).toEqual(['a2']);
    expect(created?.enteredAnimalIds).toEqual(['a1', 'a2']);
  });

  it('clears show results when the merged results list normalizes to empty', () => {
    const result = mergeDeltaOperations(
      baseSnapshot(),
      [],
      [op({ entity_type: 'show', entity_uuid: 'sh1', field_name: 'results', new_value: ['junk'] })],
      'dev-a'
    );
    expect(result.nextSnapshot.shows[0].results).toBeUndefined();
  });

  it('refuses a delta above the rational operation limit', () => {
    const tooMany = Array.from({ length: MAX_DELTA_OPERATIONS + 1 }, () =>
      op({ field_name: 'weightGrams', new_value: 4600 })
    );
    expect(() => mergeDeltaOperations(baseSnapshot(), [], tooMany, 'dev-a')).toThrow(
      /exceeding the rational limit/
    );
  });

  it('records one conflict when two devices write the same field, with the higher revision winning', () => {
    const mine = op({
      op_id: 'mine',
      device_id: 'dev-a',
      record_rev: 2,
      timestamp: '2026-06-01T10:00:00.000Z',
      new_value: 4600,
    });
    const theirs = op({
      op_id: 'theirs',
      device_id: 'dev-b',
      record_rev: 3,
      timestamp: '2026-06-01T10:05:00.000Z',
      new_value: 4800,
    });

    const result = mergeDeltaOperations(baseSnapshot(), [mine], [theirs], 'dev-a');

    expect(result.newConflicts).toHaveLength(1);
    const conflict = result.newConflicts[0];
    expect(conflict).toMatchObject({
      entity_type: 'animal',
      entity_uuid: 'a1',
      entity_label: 'Clover (A1)',
      field_name: 'weightGrams',
      winning_value: 4800,
      winning_device_id: 'dev-b',
      losing_value: 4600,
      losing_device_id: 'dev-a',
      resolved: false,
    });
    expect(Number.isNaN(Date.parse(conflict.detected_at))).toBe(false);
    expect(conflict.conflict_id).not.toBe('');
    expect(result.nextSnapshot.animals[0].weightGrams).toBe(4800);
  });

  it('does not record a conflict when both devices wrote the same value, the same device, or an add-only operation', () => {
    const existing = op({ op_id: 'existing', device_id: 'dev-a', record_rev: 2, new_value: 4600 });

    const sameValue = mergeDeltaOperations(
      baseSnapshot(),
      [existing],
      [op({ op_id: 'same', device_id: 'dev-b', record_rev: 3, new_value: 4600 })],
      'dev-a'
    );
    expect(sameValue.newConflicts).toEqual([]);

    const sameDevice = mergeDeltaOperations(
      baseSnapshot(),
      [existing],
      [op({ op_id: 'again', device_id: 'dev-a', record_rev: 3, new_value: 4800 })],
      'dev-a'
    );
    expect(sameDevice.newConflicts).toEqual([]);

    const addOnly = mergeDeltaOperations(
      baseSnapshot(),
      [op({ op_id: 'local-create', field_name: '__create__', new_value: { name: 'Clover' } })],
      [op({ op_id: 'peer-create', field_name: '__create__', device_id: 'dev-b', new_value: { name: 'Other' } })],
      'dev-a'
    );
    expect(addOnly.newConflicts).toEqual([]);
  });

  it('skips a conflict when the two edits are more than seven days apart and no revision supersedes', () => {
    const oldEdit = op({
      op_id: 'old',
      device_id: 'dev-a',
      timestamp: '2026-05-01T10:00:00.000Z',
      new_value: 4600,
    });
    const newEdit = op({
      op_id: 'new',
      device_id: 'dev-b',
      timestamp: '2026-05-20T10:00:00.000Z',
      new_value: 4800,
    });

    const result = mergeDeltaOperations(baseSnapshot(), [oldEdit], [newEdit], 'dev-a');

    expect(result.newConflicts).toEqual([]);
    expect(result.nextSnapshot.animals[0].weightGrams).toBe(4800);
  });

  it('records a conflict across a long gap when a later revision supersedes the older one', () => {
    const oldEdit = op({
      op_id: 'old',
      device_id: 'dev-a',
      record_rev: 2,
      timestamp: '2026-05-01T10:00:00.000Z',
      new_value: 4600,
    });
    const newEdit = op({
      op_id: 'new',
      device_id: 'dev-b',
      record_rev: 3,
      timestamp: '2026-05-20T10:00:00.000Z',
      new_value: 4800,
    });

    const result = mergeDeltaOperations(baseSnapshot(), [oldEdit], [newEdit], 'dev-a');

    expect(result.newConflicts).toHaveLength(1);
    expect(result.newConflicts[0]).toMatchObject({
      winning_value: 4800,
      winning_device_id: 'dev-b',
      losing_value: 4600,
    });
  });

  it('keeps the newer revision when a stale write arrives for a field it already merged', () => {
    const snapshot = baseSnapshot();
    snapshot.animals[0].weightGrams = 4900;
    const newer = op({
      op_id: 'newer',
      device_id: 'dev-b',
      record_rev: 4,
      timestamp: '2026-06-01T10:00:00.000Z',
      new_value: 4900,
    });
    const stale = op({
      op_id: 'stale',
      device_id: 'dev-a',
      record_rev: 2,
      timestamp: '2026-06-01T11:00:00.000Z',
      new_value: 4100,
    });

    const result = mergeDeltaOperations(snapshot, [newer], [stale], 'dev-a');

    expect(result.nextSnapshot.animals[0].weightGrams).toBe(4900);
    expect(result.newConflicts).toHaveLength(1);
    expect(result.newConflicts[0]).toMatchObject({ winning_value: 4900, losing_value: 4100 });
    expect(result.mergedOperations.map((o) => o.op_id)).toEqual(['newer', 'stale']);
    expect(result.appliedOpCount).toBe(1);
  });

  it('applies inversions in revision order so the newest revision wins inside one delta', () => {
    const older = op({ op_id: 'older', device_id: 'dev-a', record_rev: 2, new_value: 4200 });
    const newer = op({ op_id: 'newer', device_id: 'dev-a', record_rev: 5, new_value: 5000 });

    const result = mergeDeltaOperations(baseSnapshot(), [], [newer, older], 'dev-a');

    expect(result.nextSnapshot.animals[0].weightGrams).toBe(5000);
    expect(result.nextSnapshot.animals[0]._rev).toBe(5);
    expect(result.mergedOperations.map((o) => o.op_id)).toBeDefined();
  });

  it('ignores malformed operations and returns the local snapshot untouched when nothing is new', () => {
    const snapshot = baseSnapshot();
    const malformed = mergeDeltaOperations(
      snapshot,
      [],
      [
        { op_id: 'bad', entity_type: 'dragon', entity_uuid: 'x', device_id: 'dev-a', timestamp: TS, logical_counter: 1, field_name: 'name', new_value: 'x' } as unknown as SyncOperation,
        { op_id: 'bad-2', entity_type: 'animal' } as unknown as SyncOperation,
      ],
      'dev-a'
    );
    expect(malformed.nextSnapshot).toBe(snapshot);
    expect(malformed.appliedOpCount).toBe(0);
    expect(malformed.newConflicts).toEqual([]);

    const seen = op({ op_id: 'seen' });
    const duplicate = mergeDeltaOperations(snapshot, [seen], [seen], 'dev-a');
    expect(duplicate.nextSnapshot).toBe(snapshot);
    expect(duplicate.mergedOperations).toHaveLength(1);
    expect(duplicate.appliedOpCount).toBe(0);
  });

  it('labels every conflict by the record it belongs to, and falls back to the id when no label exists', () => {
    const snapshot = baseSnapshot();
    const rabbit = snapshot.speciesProfiles[0];
    const cases: Array<{ type: SyncEntityType; uuid: string; field: string; label: string }> = [
      { type: 'animal', uuid: 'a1', field: 'weightGrams', label: 'Clover (A1)' },
      { type: 'breeding', uuid: 'b1', field: 'liveCount', label: 'Doe × Buck' },
      { type: 'task', uuid: 't1', field: 'title', label: 'Weigh kits' },
      { type: 'species', uuid: rabbit.id, field: 'name', label: rabbit.name },
      { type: 'feedBatch', uuid: 'fb1', field: 'productName', label: 'Manna Grow (Lot L1)' },
      { type: 'feedAllocation', uuid: 'fa1', field: 'quantity', label: 'Pen A (3 lbs)' },
      { type: 'ledgerEntry', uuid: 'le1', field: 'title', label: 'Feed bill' },
      { type: 'processingLog', uuid: 'pl1', field: 'title', label: 'Freezer batch' },
      { type: 'youthProjectBook', uuid: 'yp1', field: 'projectTitle', label: 'Market Pen' },
      { type: 'clientContact', uuid: 'cc1', field: 'fullName', label: 'Jo Whitfield' },
      { type: 'waitlistEntry', uuid: 'wl1', field: 'priorityRank', label: 'Jo (#2)' },
      { type: 'animalReservation', uuid: 'ar1', field: 'agreementNumber', label: 'AGR-7' },
      { type: 'woolHarvest', uuid: 'wh1', field: 'harvestDateIso', label: 'Wool Harvest (2026-05-01)' },
      { type: 'mileageLog', uuid: 'ml1', field: 'purpose', label: 'Vet visit (2026-05-02)' },
      { type: 'journalEntry', uuid: 'je1', field: 'title', label: 'Kindling notes' },
      { type: 'judgeClub', uuid: 'jc1', field: 'clubName', label: 'Blue Ridge Club' },
      { type: 'judgeAssignment', uuid: 'ja1', field: 'showName', label: 'County Fair (2026-05-04)' },
      { type: 'judgeExpense', uuid: 'jx1', field: 'description', label: 'Entry fee (2026-05-05)' },
      { type: 'settings', uuid: 'default', field: 'themeMode', label: 'Workspace Settings' },
      { type: 'photo', uuid: 'p1', field: 'caption', label: 'p1' },
      { type: 'cage', uuid: 'c1', field: 'notes', label: 'c1' },
      { type: 'careLog', uuid: 'cl1', field: 'title', label: 'cl1' },
      { type: 'show', uuid: 'sh1', field: 'notes', label: 'sh1' },
      { type: 'animal', uuid: 'missing', field: 'weightGrams', label: 'missing' },
    ];

    for (const entry of cases) {
      const result = mergeDeltaOperations(
        snapshot,
        [
          op({
            op_id: `existing-${entry.type}`,
            entity_type: entry.type,
            entity_uuid: entry.uuid,
            field_name: entry.field,
            device_id: 'dev-a',
            record_rev: 2,
            new_value: 'first',
          }),
        ],
        [
          op({
            op_id: `incoming-${entry.type}`,
            entity_type: entry.type,
            entity_uuid: entry.uuid,
            field_name: entry.field,
            device_id: 'dev-b',
            record_rev: 3,
            new_value: 'second',
          }),
        ],
        'dev-a'
      );
      expect(result.newConflicts[0]?.entity_label, `${entry.type} label`).toBe(entry.label);
    }
  });
});
