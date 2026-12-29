/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * Behaviour test for the sync outbox entity handler table: every entity type routes to its
 * named handler and returns the same applied/noop result the switch returned.
 */

import { describe, expect, it } from 'vitest';
import {
  makeAnimal,
  makeEmptySnapshot,
  makeSettings,
  makeSpeciesProfile,
} from './testFixtures';
import { mergeDeltaOperations } from '../syncOutbox/merge';
import type {
  AnimalPhoto,
  AnimalReservation,
  BreedingRecord,
  CageLocation,
  CareLog,
  ClientContact,
  FeedAllocation,
  FeedBatch,
  ShowEvent,
  JournalEntry,
  JudgeAssignment,
  JudgeClubContact,
  JudgeExpense,
  LedgerEntry,
  MileageLog,
  ProcessingLog,
  WaitlistEntry,
  WoolHarvest,
  WorkspaceSnapshot,
  WorkspaceTask,
  YouthProjectBook,
} from '../models';
import type { SyncEntityType, SyncOperation } from '../inputSanitization';

const TS = '2026-06-01T10:00:00.000Z';
const LOCAL_TS = '2026-01-15T12:00:00.000Z';

const row = <T>(value: { id: string; updatedAt: string; _rev?: number } & Record<string, unknown>) =>
  value as unknown as T;

const baseSnapshot = (): WorkspaceSnapshot =>
  makeEmptySnapshot({
    settings: makeSettings({ workspaceName: 'Willow Creek' }),
    speciesProfiles: [makeSpeciesProfile('Rabbit')],
    animals: [makeAnimal('a1', { name: 'Clover', weightGrams: 4500 })],
    animalPhotos: [
      {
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
      } as AnimalPhoto,
    ],
    cages: [row<CageLocation>({ id: 'c1', label: 'R-1', notes: '', updatedAt: LOCAL_TS })],
    breedings: [
      row<BreedingRecord>({ id: 'b1', damName: 'Doe', sireName: 'Buck', updatedAt: LOCAL_TS }),
    ],
    tasks: [row<WorkspaceTask>({ id: 't1', title: 'Weigh kits', updatedAt: LOCAL_TS })],
    careLogs: [row<CareLog>({ id: 'cl1', title: 'Nail trim', updatedAt: LOCAL_TS })],
    shows: [
      {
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
      } as ShowEvent,
    ],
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

type Case = {
  type: SyncEntityType;
  uuid: string;
  field: string;
  value: unknown;
  read: (snapshot: WorkspaceSnapshot) => unknown;
};

const cases = (speciesId: string): Case[] => [
  { type: 'animal', uuid: 'a1', field: 'weightGrams', value: 4800, read: (s) => s.animals[0].weightGrams },
  { type: 'photo', uuid: 'p1', field: 'caption', value: 'side', read: (s) => s.animalPhotos?.[0]?.caption },
  { type: 'cage', uuid: 'c1', field: 'notes', value: 'deep clean', read: (s) => s.cages[0].notes },
  { type: 'breeding', uuid: 'b1', field: 'liveCount', value: 6, read: (s) => s.breedings[0].liveCount },
  { type: 'task', uuid: 't1', field: 'completed', value: true, read: (s) => s.tasks[0].completed },
  { type: 'careLog', uuid: 'cl1', field: 'notes', value: 'settled', read: (s) => s.careLogs[0].notes },
  { type: 'show', uuid: 'sh1', field: 'notes', value: 'warm hall', read: (s) => s.shows[0].notes },
  { type: 'feedBatch', uuid: 'fb1', field: 'remainingQuantity', value: 5, read: (s) => s.feedBatches?.[0]?.remainingQuantity },
  { type: 'feedAllocation', uuid: 'fa1', field: 'quantity', value: 4, read: (s) => s.feedAllocations?.[0]?.quantity },
  { type: 'ledgerEntry', uuid: 'le1', field: 'title', value: 'Feed bill 2', read: (s) => s.ledgerEntries?.[0]?.title },
  { type: 'processingLog', uuid: 'pl1', field: 'title', value: 'Freezer batch 2', read: (s) => s.processingLogs?.[0]?.title },
  { type: 'youthProjectBook', uuid: 'yp1', field: 'projectTitle', value: 'Market Pen 2', read: (s) => s.youthProjectBooks?.[0]?.projectTitle },
  { type: 'clientContact', uuid: 'cc1', field: 'fullName', value: 'Jo W.', read: (s) => s.clientContacts?.[0]?.fullName },
  { type: 'waitlistEntry', uuid: 'wl1', field: 'priorityRank', value: 1, read: (s) => s.waitlistEntries?.[0]?.priorityRank },
  { type: 'animalReservation', uuid: 'ar1', field: 'agreementNumber', value: 'AGR-8', read: (s) => s.animalReservations?.[0]?.agreementNumber },
  { type: 'woolHarvest', uuid: 'wh1', field: 'harvestDateIso', value: '2026-05-06', read: (s) => s.woolHarvests?.[0]?.harvestDateIso },
  { type: 'mileageLog', uuid: 'ml1', field: 'purpose', value: 'Show trip', read: (s) => s.mileageLogs?.[0]?.purpose },
  { type: 'journalEntry', uuid: 'je1', field: 'title', value: 'Kindling update', read: (s) => s.journalEntries?.[0]?.title },
  { type: 'judgeClub', uuid: 'jc1', field: 'clubName', value: 'New Club', read: (s) => s.judgeClubs?.[0]?.clubName },
  { type: 'judgeAssignment', uuid: 'ja1', field: 'showName', value: 'State Fair', read: (s) => s.judgeAssignments?.[0]?.showName },
  { type: 'judgeExpense', uuid: 'jx1', field: 'description', value: 'Fuel', read: (s) => s.judgeExpenses?.[0]?.description },
  { type: 'species', uuid: speciesId, field: 'name', value: 'Rex Rabbit', read: (s) => s.speciesProfiles.find((p) => p.id === speciesId)?.name },
  { type: 'settings', uuid: 'default', field: 'themeMode', value: 'dark', read: (s) => s.settings.themeMode },
];

describe('syncOutbox merge dispatch table', () => {
  it('routes every entity type to its handler and returns the switch result', () => {
    const snapshot = baseSnapshot();
    const speciesId = snapshot.speciesProfiles[0].id;
    const rows = cases(speciesId);
    expect(rows).toHaveLength(23);
    let seq = 0;
    for (const entry of rows) {
      seq += 1;
      const operation: SyncOperation = {
        op_id: `op-${seq}`,
        entity_type: entry.type,
        entity_uuid: entry.uuid,
        device_id: 'dev-a',
        timestamp: TS,
        logical_counter: seq,
        field_name: entry.field,
        new_value: entry.value,
        record_rev: 4,
      };
      const result = mergeDeltaOperations(baseSnapshot(), [], [operation], 'dev-a');
      expect(entry.read(result.nextSnapshot), `${entry.type}.${entry.field}`).toEqual(entry.value);
      expect(result.appliedOpCount, entry.type).toBe(1);
      expect(result.newConflicts, entry.type).toEqual([]);
    }
  });
});
