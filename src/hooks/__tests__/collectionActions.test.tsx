// @vitest-environment jsdom
/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The flat collections — money, clients, reservations, wool, mileage, journal
 * and the judge notebook — plus the CRM reminder task. Every one of them travels through the same
 * write path, so this suite checks the part each action actually owns: how the draft is cleaned up
 * before it reaches the database, what the toast says, and which tombstone the other devices see.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * `useCollectionActions` (src/hooks/workspaceStore/useCollectionActions.ts).
 *
 * The queue, revision allocation and outbox diff live in `entityCrudController` and are covered
 * there. Here the adapters are stubs and the real controller runs, so a test fails when a builder
 * drops a default, a describe string stops naming the record, or a delete stops sending
 * `__delete__`. The reservation save is the one action with a cascade: it advances the linked
 * waitlist entry, and a cancelled reservation must leave that entry alone.
 */

import { renderHook } from '@testing-library/react';
import { parseBackupArchiveOffThread } from '../../storage/offThreadWorkerClient';
import { mergePhotosOnlyIntoSnapshot } from '../../domain/backupArchive';
import { parseWorkspaceBackupJsonWithStamp } from '../../domain/syncAndExports';
import { installImportedSnapshot } from '../workspaceStore/backupImportController';
import { describe, expect, it, vi } from 'vitest';
import type { CrmFollowUpReminder } from '@askkim/pedigree-crm/clientCrm';
import type {
  AnimalReservation,
  ClientContact,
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
  YouthProjectBook,
} from '../../domain/models';
import { todayDateIso } from '../../domain/models';
import type { SyncOperation } from '../../domain/syncOutbox';
import { makeAnimal, makeEmptySnapshot } from '../../domain/__tests__/testFixtures';
import { BoundedPhotoDataCache } from '../../storage/photoHydration';
import type { EntityCrudPorts } from '../workspaceStore/entityCrudController';
import {
  useCollectionActions,
  type CollectionActionsDeps,
} from '../workspaceStore/useCollectionActions';

// The backup importers are the one family whose heavy work lives behind dynamic imports; mocking the
// three modules keeps this suite on the hook's own branches (which notify message, which early return,
// which rethrow) instead of re-testing the parsers and the controller they already own.
vi.mock('../../domain/syncAndExports', async (importOriginal) => ({
  ...(await importOriginal<typeof import('../../domain/syncAndExports')>()),
  parseWorkspaceBackupJsonWithStamp: vi.fn(),
}));
vi.mock('../../storage/offThreadWorkerClient', async (importOriginal) => ({
  ...(await importOriginal<typeof import('../../storage/offThreadWorkerClient')>()),
  parseBackupArchiveOffThread: vi.fn(),
}));
vi.mock('../../domain/backupArchive', async (importOriginal) => ({
  ...(await importOriginal<typeof import('../../domain/backupArchive')>()),
  mergePhotosOnlyIntoSnapshot: vi.fn(),
}));
vi.mock('../workspaceStore/backupImportController', async (importOriginal) => ({
  ...(await importOriginal<typeof import('../workspaceStore/backupImportController')>()),
  installImportedSnapshot: vi.fn(),
}));

/** The adapter surface the hook expects; the port itself is module-private now. */
type CollectionActionsAdapterPort = NonNullable<
  Parameters<typeof useCollectionActions>[0]['adapterRef']['current']
>;

const TS = '2026-03-01T12:00:00.000Z';
const TODAY = todayDateIso();

type LedgerDraft = Omit<LedgerEntry, 'id' | 'createdAt' | 'updatedAt'>;
type ProcessingDraft = Omit<ProcessingLog, 'id' | 'createdAt' | 'updatedAt'>;
type YouthDraft = Omit<YouthProjectBook, 'id' | 'createdAt' | 'updatedAt'>;
type ClientDraft = Omit<ClientContact, 'id' | 'createdAt' | 'updatedAt'>;
type WaitlistDraft = Omit<WaitlistEntry, 'id' | 'createdAt' | 'updatedAt'>;
type ReservationDraft = Omit<AnimalReservation, 'id' | 'createdAt' | 'updatedAt'>;
type WoolDraft = Omit<WoolHarvest, 'id' | 'createdAt' | 'updatedAt'>;
type MileageDraft = Omit<MileageLog, 'id' | 'createdAt' | 'updatedAt'>;
type JournalDraft = Omit<JournalEntry, 'id' | 'createdAt' | 'updatedAt'>;
type JudgeClubDraft = Omit<JudgeClubContact, 'id' | 'createdAt' | 'updatedAt'>;
type JudgeAssignmentDraft = Omit<JudgeAssignment, 'id' | 'createdAt' | 'updatedAt'>;
type JudgeExpenseDraft = Omit<JudgeExpense, 'id' | 'createdAt' | 'updatedAt'>;

function ledgerDraft(overrides: Partial<LedgerDraft> = {}): LedgerDraft {
  return {
    species: 'Rabbit',
    dateIso: '2026-02-01',
    entryType: 'expense',
    category: 'feed',
    amountCents: 2500,
    title: 'Feed',
    vendorOrParty: '',
    notes: '',
    ...overrides,
  };
}

function processingDraft(overrides: Partial<ProcessingDraft> = {}): ProcessingDraft {
  return {
    species: 'Rabbit',
    title: 'Spring harvest',
    scheduledDateIso: '',
    harvestDateIso: '',
    status: 'Processed',
    animalCount: 2,
    liveWeightGrams: 4000,
    dressedWeightGrams: 2000,
    peltCount: 2,
    peltGrade: 'Prime',
    peltColorNotes: '',
    notes: '',
    ...overrides,
  };
}

function youthDraft(overrides: Partial<YouthDraft> = {}): YouthDraft {
  return {
    species: 'Rabbit',
    organization: '4-H',
    projectTitle: 'Meat Pen',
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
    ...overrides,
  };
}

function clientDraft(overrides: Partial<ClientDraft> = {}): ClientDraft {
  return {
    species: 'Rabbit',
    fullName: 'Ada Lovelace',
    ranchOrHerdName: '',
    email: '',
    phone: '',
    preferredContact: 'sms',
    clientKind: 'pet_buyer',
    cityState: '',
    shippingAddress: '',
    tags: [],
    notes: '',
    ...overrides,
  };
}

function waitlistDraft(overrides: Partial<WaitlistDraft> = {}): WaitlistDraft {
  return {
    species: 'Rabbit',
    clientId: '',
    clientName: 'Buyer',
    priorityRank: 1,
    status: 'Active',
    intent: 'Show / Breeding',
    desiredBreed: '',
    desiredVariety: '',
    preferredSex: 'Any',
    requestedByDateIso: '',
    inquiryDateIso: '2026-02-01',
    followUpDateIso: '',
    lastContactedDateIso: '',
    notes: '',
    ...overrides,
  };
}

function reservationDraft(overrides: Partial<ReservationDraft> = {}): ReservationDraft {
  return {
    species: 'Rabbit',
    agreementNumber: '',
    clientId: '',
    clientName: 'Buyer',
    itemLabel: '',
    status: 'Pending Deposit',
    reservedDateIso: '2026-02-01',
    holdExpiresDateIso: '',
    totalPriceCents: 5000,
    depositRequiredCents: 5000,
    depositPaidCents: 5000,
    depositDueDateIso: '',
    depositPaidDateIso: '',
    pickupScheduledDateIso: '',
    completedDateIso: '',
    balanceReminderDateIso: '',
    paymentMethod: '',
    termsSummary: '',
    healthGuaranteeNotes: '',
    notes: '',
    ...overrides,
  };
}

function woolDraft(overrides: Partial<WoolDraft> = {}): WoolDraft {
  return {
    species: 'Rabbit',
    animalId: 'animal-1',
    harvestDateIso: '2026-02-01',
    primeWeightGrams: 100,
    gradeWeightGrams: 20,
    harvestMethod: 'Shear',
    notes: '',
    ...overrides,
  };
}

function mileageDraft(overrides: Partial<MileageDraft> = {}): MileageDraft {
  return {
    species: 'Rabbit',
    dateIso: '2026-02-01',
    purpose: 'Show Travel',
    origin: 'Home',
    destination: 'Fairgrounds',
    roundTrip: true,
    miles: 40,
    rateCentsPerMile: 70,
    taxDeductible: true,
    notes: '',
    ...overrides,
  };
}

function journalDraft(overrides: Partial<JournalDraft> = {}): JournalDraft {
  return {
    species: 'Rabbit',
    entryDateIso: '2026-02-01',
    title: 'Note',
    body: '',
    colorCategory: 'sage',
    starRating: 0,
    tags: [],
    pinned: false,
    ...overrides,
  };
}

function judgeClubDraft(overrides: Partial<JudgeClubDraft> = {}): JudgeClubDraft {
  return {
    species: 'Rabbit',
    clubName: 'River Valley',
    sanctioningBody: 'ARBA',
    contactPerson: '',
    roleTitle: '',
    email: '',
    phone: '',
    cityState: '',
    venueName: '',
    notes: '',
    ...overrides,
  };
}

function judgeAssignmentDraft(overrides: Partial<JudgeAssignmentDraft> = {}): JudgeAssignmentDraft {
  return {
    species: 'Rabbit',
    showName: 'Spring Show',
    clubName: '',
    sanctioningBody: 'ARBA',
    showDateIso: '2026-04-01',
    endDateIso: '',
    location: '',
    venueAddress: '',
    assignmentRole: '',
    breedsAssigned: '',
    bidStatus: 'Bid Submitted',
    bidSubmittedDateIso: '',
    bidResponseDueIso: '',
    contractStatus: 'Not Sent',
    contractNumber: '',
    contractSignedDateIso: '',
    judgingFeeCents: 0,
    perDiemCents: 0,
    hotelProvided: false,
    mileageReimbursementRateCents: 70,
    estimatedMiles: 0,
    actualMiles: 0,
    feePaid: false,
    feePaidDateIso: '',
    contractTermsSummary: '',
    notes: '',
    ...overrides,
  };
}

function judgeExpenseDraft(overrides: Partial<JudgeExpenseDraft> = {}): JudgeExpenseDraft {
  return {
    species: 'Rabbit',
    dateIso: '2026-02-01',
    category: 'Other',
    description: 'Parking',
    vendor: '',
    amountCents: 1500,
    reimbursable: false,
    reimbursed: false,
    reimbursedDateIso: '',
    taxDeductible: true,
    notes: '',
    ...overrides,
  };
}

function crmReminder(overrides: Partial<CrmFollowUpReminder> = {}): CrmFollowUpReminder {
  return {
    id: 'reminder-1',
    kind: 'deposit_due_soon',
    urgency: 'due_soon',
    entityType: 'reservation',
    entityId: 'res-1',
    clientId: 'client-1',
    clientName: 'Ada',
    title: 'Deposit due',
    detail: 'Deposit is due in two days.',
    targetDateIso: '2026-03-05',
    daysDelta: 2,
    suggestedTaskTitle: 'Call about deposit',
    suggestedTaskCategory: 'Care',
    suggestedTaskPriority: 'High',
    ...overrides,
  };
}

interface HarnessOptions {
  snapshot?: Partial<WorkspaceSnapshot>;
  fail?: ReadonlyArray<keyof CollectionActionsAdapterPort>;
}

function createHarness(options: HarnessOptions = {}) {
  const saved: Array<{ method: string; row: unknown }> = [];
  const deleted: Array<{ method: string; id: string }> = [];
  const replaced: WorkspaceSnapshot[] = [];
  const failing = new Set<string>((options.fail ?? []).map(String));

  const maybeFail = (method: string) => {
    if (failing.has(method)) throw new Error(`${method} failed`);
  };
  const persist =
    (method: string) =>
    async (row: unknown): Promise<void> => {
      maybeFail(method);
      saved.push({ method, row });
    };
  const drop =
    (method: string) =>
    async (id: string): Promise<void> => {
      maybeFail(method);
      deleted.push({ method, id });
    };

  const adapter: CollectionActionsAdapterPort = {
    saveAnimal: persist('saveAnimal'),
    saveAnimalReservation: persist('saveAnimalReservation'),
    saveClientContact: persist('saveClientContact'),
    saveJournalEntry: persist('saveJournalEntry'),
    saveJudgeAssignment: persist('saveJudgeAssignment'),
    saveJudgeClub: persist('saveJudgeClub'),
    saveJudgeExpense: persist('saveJudgeExpense'),
    saveLedgerEntry: persist('saveLedgerEntry'),
    saveMileageLog: persist('saveMileageLog'),
    saveProcessingLog: persist('saveProcessingLog'),
    saveTask: persist('saveTask'),
    saveWaitlistEntry: persist('saveWaitlistEntry'),
    saveWoolHarvest: persist('saveWoolHarvest'),
    saveYouthProjectBook: persist('saveYouthProjectBook'),
    replaceSnapshot: async (snapshot) => {
      maybeFail('replaceSnapshot');
      replaced.push(snapshot);
    },
    deleteAnimalReservation: drop('deleteAnimalReservation'),
    deleteClientContact: drop('deleteClientContact'),
    deleteJournalEntry: drop('deleteJournalEntry'),
    deleteJudgeAssignment: drop('deleteJudgeAssignment'),
    deleteJudgeClub: drop('deleteJudgeClub'),
    deleteJudgeExpense: drop('deleteJudgeExpense'),
    deleteLedgerEntry: drop('deleteLedgerEntry'),
    deleteMileageLog: drop('deleteMileageLog'),
    deleteProcessingLog: drop('deleteProcessingLog'),
    deleteWaitlistEntry: drop('deleteWaitlistEntry'),
    deleteWoolHarvest: drop('deleteWoolHarvest'),
    deleteYouthProjectBook: drop('deleteYouthProjectBook'),
  };

  const snapshot = makeEmptySnapshot(options.snapshot ?? {});
  const snapshotRef: { current: WorkspaceSnapshot | null } = { current: snapshot };
  const recordedOps: SyncOperation[][] = [];
  const recordOutboxOps = vi.fn(async (ops: SyncOperation[]) => {
    recordedOps.push(ops);
  });
  const reloadFromAdapter = vi.fn(async () => {});
  const notify = vi.fn();
  const reportPersistenceFailure = vi.fn();
  let counter = 0;
  let generatedId = 0;

  const entityCrudPorts: EntityCrudPorts = {
    snapshotRef,
    fallbackSnapshot: () => snapshot,
    enqueueStoreMutation: async <T,>(task: () => Promise<T>) => task(),
    nextEntityRev: (_entityUuid, currentRev) => (currentRev ?? 0) + 1,
    recordOutboxOps,
    reloadFromAdapter,
    notify,
    reportPersistenceFailure,
    deviceId: 'device-test',
    allocateNextLogicalCounter: () => {
      counter += 1;
      return counter;
    },
    nowIsoUtc: () => TS,
    generateId: () => {
      generatedId += 1;
      return `generated-${generatedId}`;
    },
  };

  const deps: CollectionActionsDeps = {
    entityCrudPorts,
    adapterRef: { current: adapter },
    snapshot,
    snapshotRef,
    photoCacheRef: { current: new BoundedPhotoDataCache(8, 8192) },
    saveSafetyRollingBackup: async () => null,
    deviceId: 'device-test',
    nextEntityRev: (_entityUuid, currentRev) => (currentRev ?? 0) + 1,
    notify,
    reportPersistenceFailure,
    enqueueStoreMutation: async <T,>(task: () => Promise<T>) => task(),
    reloadFromAdapter,
    recordOutboxOps,
    activeSpeciesNameRef: { current: 'Angora' },
    clearLocalSyncAndBackupReminderState: async () => {},
    setWipedRecoveryContext: vi.fn(),
    setImportConflictAlert: vi.fn(),
    allocateNextLogicalCounter: () => {
      counter += 1;
      return counter;
    },
    nowIsoUtc: () => TS,
  };

  const { result } = renderHook(() => useCollectionActions(deps));

  const rows = (method: string) =>
    saved.filter((entry) => entry.method === method).map((entry) => entry.row);

  return {
    actions: result.current,
    snapshot,
    snapshotRef,
    saved,
    deleted,
    replaced,
    recordedOps,
    recordOutboxOps,
    reloadFromAdapter,
    notify,
    reportPersistenceFailure,
    rows,
  };
}

describe('ledger entries', () => {
  it('normalises a new income entry, strips the receipt from the outbox and reports it', async () => {
    const h = createHarness();

    const ok = await h.actions.saveLedgerEntry(
      ledgerDraft({
        dateIso: '',
        entryType: 'revenue' as LedgerEntry['entryType'],
        category: 'Feed & Hay' as LedgerEntry['category'],
        amountCents: -500,
        title: '  Hay haul  ',
        vendorOrParty: '  Co-op  ',
        notes: '  paid cash  ',
        receiptPhotoDataUrl: 'data:image/webp;base64,AAAA',
        receiptPhotoThumbnailDataUrl: 'data:image/webp;base64,AA',
      })
    );

    expect(ok).toBe(true);
    const row = h.rows('saveLedgerEntry')[0] as LedgerEntry;
    expect(row).toMatchObject({
      id: 'generated-1',
      dateIso: TODAY,
      entryType: 'income',
      category: 'feed',
      amountCents: 0,
      title: 'Hay haul',
      vendorOrParty: 'Co-op',
      notes: 'paid cash',
      _rev: 1,
      createdAt: TS,
      updatedAt: TS,
    });
    expect(h.notify).toHaveBeenCalledWith('Saved income: Hay haul.');
    expect(h.reloadFromAdapter).toHaveBeenCalledTimes(1);
    expect(h.recordedOps[0].some((op) => op.field_name === 'receiptPhotoDataUrl')).toBe(false);
  });

  it('defaults a blank expense and reports a refused write', async () => {
    const h = createHarness({ fail: ['saveLedgerEntry'] });

    const ok = await h.actions.saveLedgerEntry(
      ledgerDraft({
        title: '   ',
        entryType: 'cost' as LedgerEntry['entryType'],
        category: 'mystery' as LedgerEntry['category'],
        amountCents: 12.6,
      })
    );

    expect(ok).toBe(false);
    expect(h.reportPersistenceFailure).toHaveBeenCalledWith('save ledger entry Ledger Entry', expect.any(Error));
    expect(h.notify).not.toHaveBeenCalled();
  });

  it('deletes the entry and records its tombstone', async () => {
    const h = createHarness({
      snapshot: {
        ledgerEntries: [
          { ...ledgerDraft(), id: 'ledger-1', _rev: 2, createdAt: TS, updatedAt: TS },
        ],
      },
    });

    await h.actions.deleteLedgerEntry('ledger-1');

    expect(h.deleted).toEqual([{ method: 'deleteLedgerEntry', id: 'ledger-1' }]);
    expect(h.recordedOps[0][0]).toMatchObject({
      entity_type: 'ledgerEntry',
      entity_uuid: 'ledger-1',
      field_name: '__delete__',
    });
    expect(h.notify).toHaveBeenCalledWith('Ledger entry deleted.');
  });
});

describe('processing logs', () => {
  it('derives the dress-out percentage and fills defaults', async () => {
    const h = createHarness();

    const ok = await h.actions.saveProcessingLog(
      processingDraft({
        title: '  ',
        status: 'harvested' as ProcessingLog['status'],
        animalCount: 0,
        liveWeightGrams: 4000,
        dressedWeightGrams: 2000,
        peltCount: -2,
        peltGrade: 'prime' as ProcessingLog['peltGrade'],
        peltColorNotes: '  white  ',
      })
    );

    expect(ok).toBe(true);
    const row = h.rows('saveProcessingLog')[0] as ProcessingLog;
    expect(row).toMatchObject({
      title: 'Processing Batch',
      status: 'Processed',
      animalCount: 1,
      liveWeightGrams: 4000,
      dressedWeightGrams: 2000,
      dressOutPercent: 50,
      peltCount: 0,
      peltGrade: 'Prime',
      peltColorNotes: 'white',
    });
    expect(h.notify).toHaveBeenCalledWith('Saved processing log: Processing Batch (Processed).');
  });

  it('keeps an entered dress-out percentage when the weights cannot derive one', async () => {
    const h = createHarness();

    await h.actions.saveProcessingLog(
      processingDraft({
        liveWeightGrams: 0,
        dressedWeightGrams: 0,
        dressOutPercent: 33.3,
        status: 'planned' as ProcessingLog['status'],
      })
    );

    const row = h.rows('saveProcessingLog')[0] as ProcessingLog;
    expect(row).toMatchObject({ status: 'Scheduled', dressOutPercent: 33.3 });
    expect(row.liveWeightGrams).toBe(0);
  });

  it('deletes a log and names it', async () => {
    const h = createHarness();

    await h.actions.deleteProcessingLog('log-1');
    expect(h.deleted).toEqual([{ method: 'deleteProcessingLog', id: 'log-1' }]);
    expect(h.notify).toHaveBeenCalledWith('Processing log deleted.');
  });
});

describe('youth project books', () => {
  it('fills the member year and start date and keeps only a completed status', async () => {
    const h = createHarness();

    const id = await h.actions.saveYouthProjectBook(
      youthDraft({
        organization: 'ffa' as YouthProjectBook['organization'],
        projectTitle: '  ',
        projectYear: ' ',
        startDateIso: '',
        status: 'Done' as YouthProjectBook['status'],
        linkedAnimalIds: null as unknown as string[],
        startingInventoryValueCents: -100,
        feedLogs: [
          {
            id: 'feed-1',
            dateIso: '2026-02-01',
            feedType: '  Hay  ',
            quantity: 2,
            unit: ' ',
            costCents: 500,
          },
        ],
      })
    );

    expect(id).toBe(true);
    const row = h.rows('saveYouthProjectBook')[0] as YouthProjectBook;
    expect(row).toMatchObject({
      organization: 'FFA',
      projectTitle: 'Youth Livestock Project',
      projectYear: TODAY.slice(0, 4),
      startDateIso: TODAY,
      status: 'Active',
      linkedAnimalIds: [],
      linkedBreedingIds: [],
      startingInventoryValueCents: 0,
    });
    expect(row.feedLogs).toEqual([
      {
        id: 'feed-1',
        dateIso: '2026-02-01',
        feedType: 'Hay',
        quantity: 2,
        unit: 'lbs',
        costCents: 500,
      },
    ]);
    expect(h.notify).toHaveBeenCalledWith(
      'Saved FFA project book: Youth Livestock Project.'
    );
  });

  it('deletes a project book', async () => {
    const h = createHarness();

    await h.actions.deleteYouthProjectBook('book-1');
    expect(h.deleted).toEqual([{ method: 'deleteYouthProjectBook', id: 'book-1' }]);
    expect(h.notify).toHaveBeenCalledWith('Youth project record book deleted.');
  });
});

describe('client contacts and the waitlist', () => {
  it('cleans tags and contact preferences for a new buyer', async () => {
    const h = createHarness();

    const id = await h.actions.saveClientContact(
      clientDraft({
        fullName: '  ',
        preferredContact: 'text' as ClientContact['preferredContact'],
        clientKind: 'companion' as ClientContact['clientKind'],
        tags: ['  show  ', 'SHOW', 'pet', '  '],
        email: '  ada@example.com ',
        cityState: '  Anytown, ST  ',
      })
    );

    expect(id).toBe('generated-1');
    const row = h.rows('saveClientContact')[0] as ClientContact;
    expect(row).toMatchObject({
      fullName: 'Buyer',
      preferredContact: 'sms',
      clientKind: 'pet_buyer',
      tags: ['show', 'SHOW', 'pet'],
      email: 'ada@example.com',
      cityState: 'Anytown, ST',
    });
    expect(h.notify).toHaveBeenCalledWith('Saved client contact: Buyer.');
  });

  it('takes the linked client name and clamps the waitlist rank', async () => {
    const h = createHarness({
      snapshot: {
        clientContacts: [
          {
            ...clientDraft({ fullName: 'Ada Lovelace' }),
            id: 'client-1',
            createdAt: TS,
            updatedAt: TS,
          },
        ],
      },
    });

    const id = await h.actions.saveWaitlistEntry(
      waitlistDraft({
        clientId: 'client-1',
        clientName: 'Ignored',
        priorityRank: 0,
        status: 'waiting' as WaitlistEntry['status'],
        intent: 'pet' as WaitlistEntry['intent'],
        preferredSex: 'Other' as WaitlistEntry['preferredSex'],
        inquiryDateIso: '',
        maxBudgetCents: 0,
      })
    );

    expect(id).toBe('generated-1');
    const row = h.rows('saveWaitlistEntry')[0] as WaitlistEntry;
    expect(row).toMatchObject({
      clientName: 'Ada Lovelace',
      priorityRank: 1,
      status: 'Active',
      intent: 'Pet / Companion',
      preferredSex: 'Any',
      inquiryDateIso: TODAY,
    });
    expect(row.maxBudgetCents).toBeUndefined();
    expect(h.notify).toHaveBeenCalledWith('Saved waitlist entry #1 for Ada Lovelace.');
  });

  it('deletes a client and a waitlist entry', async () => {
    const h = createHarness();

    await h.actions.deleteClientContact('client-1');
    await h.actions.deleteWaitlistEntry('wait-1');

    expect(h.deleted).toEqual([
      { method: 'deleteClientContact', id: 'client-1' },
      { method: 'deleteWaitlistEntry', id: 'wait-1' },
    ]);
    expect(h.notify).toHaveBeenCalledWith('Client contact deleted.');
    expect(h.notify).toHaveBeenCalledWith('Waitlist entry deleted.');
  });
});

describe('animal reservations', () => {
  it('numbers the agreement, resolves the buyer and suggests a deposit-paid status', async () => {
    const h = createHarness({
      snapshot: {
        clientContacts: [
          {
            ...clientDraft({ fullName: 'Ada Lovelace' }),
            id: 'client-1',
            createdAt: TS,
            updatedAt: TS,
          },
        ],
        animalReservations: [
          {
            ...reservationDraft({ agreementNumber: 'SA-0003', clientName: 'Someone' }),
            id: 'res-old',
            createdAt: TS,
            updatedAt: TS,
          },
        ],
        waitlistEntries: [],
      },
    });

    const id = await h.actions.saveAnimalReservation(
      reservationDraft({
        clientId: 'client-1',
        clientName: '',
        itemLabel: ' ',
        status: 'Pending Deposit',
        reservedDateIso: '',
        totalPriceCents: 6000,
        depositRequiredCents: 5000,
        depositPaidCents: 5000,
      })
    );

    expect(id).toBe('generated-1');
    const row = h.rows('saveAnimalReservation')[0] as AnimalReservation;
    expect(row).toMatchObject({
      agreementNumber: 'SA-0004',
      clientName: 'Ada Lovelace',
      itemLabel: 'Reserved Animal / Pick',
      status: 'Deposit Paid',
      reservedDateIso: TODAY,
      totalPriceCents: 6000,
      depositPaidCents: 5000,
    });
    expect(h.notify).toHaveBeenCalledWith(
      'Saved reservation SA-0004 (Ada Lovelace).'
    );
  });

  it('advances the linked waitlist entry when the sale completes and leaves it alone when cancelled', async () => {
    const h = createHarness({
      snapshot: {
        waitlistEntries: [
          { ...waitlistDraft(), id: 'wait-1', _rev: 1, createdAt: TS, updatedAt: TS },
          { ...waitlistDraft(), id: 'wait-2', _rev: 1, createdAt: TS, updatedAt: TS },
        ],
      },
    });

    await h.actions.saveAnimalReservation(
      reservationDraft({
        status: 'Picked Up / Completed',
        waitlistEntryId: 'wait-1',
        depositPaidCents: 5000,
      })
    );
    await h.actions.saveAnimalReservation(
      reservationDraft({
        status: 'Cancelled',
        waitlistEntryId: 'wait-2',
        depositPaidCents: 0,
        depositRequiredCents: 5000,
      })
    );

    const waitlistSaves = h.rows('saveWaitlistEntry') as WaitlistEntry[];
    expect(waitlistSaves).toHaveLength(1);
    expect(waitlistSaves[0]).toMatchObject({
      id: 'wait-1',
      status: 'Fulfilled',
      _rev: 2,
      updatedAt: TS,
    });
    const waitlistOpTypes = h.recordedOps.flat().filter((op) => op.entity_type === 'waitlistEntry');
    expect(waitlistOpTypes.length).toBeGreaterThan(0);
    expect(h.notify).toHaveBeenCalledWith(expect.stringContaining('Saved reservation'));
  });

  it('deletes a reservation with its revision and reports a refused delete', async () => {
    const h = createHarness({
      snapshot: {
        animalReservations: [
          { ...reservationDraft(), id: 'res-1', _rev: 4, createdAt: TS, updatedAt: TS },
        ],
      },
    });

    await h.actions.deleteAnimalReservation('res-1');

    expect(h.deleted).toEqual([{ method: 'deleteAnimalReservation', id: 'res-1' }]);
    expect(h.recordedOps[0][0]).toMatchObject({
      entity_type: 'animalReservation',
      entity_uuid: 'res-1',
      field_name: '__delete__',
    });
    expect(h.notify).toHaveBeenCalledWith('Reservation deleted.');

    const failing = createHarness({ fail: ['deleteAnimalReservation'] });
    await failing.actions.deleteAnimalReservation('res-1');
    expect(failing.reportPersistenceFailure).toHaveBeenCalledWith(
      'delete reservation',
      expect.any(Error)
    );
    expect(failing.notify).not.toHaveBeenCalled();
  });
});

describe('wool, mileage and journal records', () => {
  it('falls back to the active species and the harvest date', async () => {
    const h = createHarness();

    const id = await h.actions.saveWoolHarvest(
      woolDraft({
        species: '',
        harvestDateIso: 'not-a-date',
        primeWeightGrams: -5,
        gradeWeightGrams: 120,
        harvestMethod: 'combed' as WoolHarvest['harvestMethod'],
        notes: 'first clip',
      })
    );

    expect(id).toBe('generated-1');
    const row = h.rows('saveWoolHarvest')[0] as WoolHarvest;
    expect(row).toMatchObject({
      species: 'Angora',
      harvestDateIso: TODAY,
      primeWeightGrams: 0,
      gradeWeightGrams: 120,
      harvestMethod: 'Brush / Comb',
      notes: 'first clip',
    });
    expect(h.notify).toHaveBeenCalledWith(`Saved wool harvest (120 g on ${TODAY}).`);
  });

  it('normalises a mileage trip and keeps a non-deductible flag', async () => {
    const h = createHarness();

    await h.actions.saveMileageLog(
      mileageDraft({
        species: '',
        dateIso: '13/40/2026',
        purpose: 'vet visit' as MileageLog['purpose'],
        miles: 12.345,
        rateCentsPerMile: Number.NaN,
        taxDeductible: false,
      })
    );

    const row = h.rows('saveMileageLog')[0] as MileageLog;
    expect(row).toMatchObject({
      species: 'Angora',
      dateIso: TODAY,
      purpose: 'Veterinary',
      miles: 12.3,
      rateCentsPerMile: 70,
      taxDeductible: false,
    });
    expect(h.notify).toHaveBeenCalledWith(`Saved mileage trip (12.3 mi on ${TODAY}).`);
  });

  it('cleans journal tags, clamps the rating and titles a blank entry', async () => {
    const h = createHarness();

    await h.actions.saveJournalEntry(
      journalDraft({
        species: '',
        title: '   ',
        tags: ['#Care', 'care', 'Health', '  '],
        starRating: 9 as JournalEntry['starRating'],
        colorCategory: 'plum',
        pinned: true,
      })
    );

    const row = h.rows('saveJournalEntry')[0] as JournalEntry;
    expect(row).toMatchObject({
      species: 'Angora',
      title: 'Journal Entry',
      tags: ['Care', 'Health'],
      starRating: 5,
      colorCategory: 'plum',
      pinned: true,
    });
    expect(h.notify).toHaveBeenCalledWith('Saved journal entry "Journal Entry".');
  });

  it('deletes wool, mileage and journal rows', async () => {
    const h = createHarness();

    await h.actions.deleteWoolHarvest('wool-1');
    await h.actions.deleteMileageLog('trip-1');
    await h.actions.deleteJournalEntry('journal-1');

    expect(h.deleted).toEqual([
      { method: 'deleteWoolHarvest', id: 'wool-1' },
      { method: 'deleteMileageLog', id: 'trip-1' },
      { method: 'deleteJournalEntry', id: 'journal-1' },
    ]);
    expect(h.notify).toHaveBeenCalledWith('Wool harvest record deleted.');
    expect(h.notify).toHaveBeenCalledWith('Mileage trip deleted.');
    expect(h.notify).toHaveBeenCalledWith('Journal entry deleted.');
  });
});

describe("the judge's notebook", () => {
  it('defaults the sanctioning body, dates and contract state of an assignment', async () => {
    const h = createHarness();

    await h.actions.saveJudgeClub(
      judgeClubDraft({ clubName: '  River Valley  ', sanctioningBody: '', species: '' })
    );
    await h.actions.saveJudgeAssignment(
      judgeAssignmentDraft({
        species: '',
        showName: '  Spring Show  ',
        showDateIso: 'not-a-date',
        endDateIso: '2026-01-01',
        bidStatus: 'accepted' as JudgeAssignment['bidStatus'],
        contractStatus: 'bogus' as JudgeAssignment['contractStatus'],
        judgingFeeCents: -100,
        estimatedMiles: 12.345,
        mileageReimbursementRateCents: Number.NaN,
      })
    );
    await h.actions.saveJudgeExpense(
      judgeExpenseDraft({
        species: '',
        description: '  Hotel  ',
        dateIso: '',
        category: 'hotel stay' as JudgeExpense['category'],
        amountCents: 12.6,
        reimbursable: true,
        taxDeductible: undefined as unknown as boolean,
      })
    );

    const club = h.rows('saveJudgeClub')[0] as JudgeClubContact;
    expect(club).toMatchObject({
      clubName: 'River Valley',
      sanctioningBody: 'ARBA',
      species: 'Angora',
    });

    const assignment = h.rows('saveJudgeAssignment')[0] as JudgeAssignment;
    expect(assignment).toMatchObject({
      species: 'Angora',
      showName: 'Spring Show',
      showDateIso: TODAY,
      endDateIso: '',
      bidStatus: 'Bid Accepted',
      contractStatus: 'Not Sent',
      judgingFeeCents: 0,
      estimatedMiles: 12.3,
      mileageReimbursementRateCents: 70,
    });

    const expense = h.rows('saveJudgeExpense')[0] as JudgeExpense;
    expect(expense).toMatchObject({
      species: 'Angora',
      description: 'Hotel',
      dateIso: TODAY,
      category: 'Lodging / Hotel',
      amountCents: 13,
      reimbursable: true,
      taxDeductible: true,
    });

    expect(h.notify).toHaveBeenCalledWith('Saved club contact "River Valley".');
    expect(h.notify).toHaveBeenCalledWith('Saved show assignment "Spring Show".');
    expect(h.notify).toHaveBeenCalledWith('Saved judging expense "Hotel".');
  });

  it('deletes each notebook record with its own message', async () => {
    const h = createHarness();

    await h.actions.deleteJudgeClub('club-1');
    await h.actions.deleteJudgeAssignment('assignment-1');
    await h.actions.deleteJudgeExpense('expense-1');

    expect(h.deleted).toEqual([
      { method: 'deleteJudgeClub', id: 'club-1' },
      { method: 'deleteJudgeAssignment', id: 'assignment-1' },
      { method: 'deleteJudgeExpense', id: 'expense-1' },
    ]);
    expect(h.notify).toHaveBeenCalledWith('Club contact deleted.');
    expect(h.notify).toHaveBeenCalledWith('Show assignment deleted.');
    expect(h.notify).toHaveBeenCalledWith('Judging expense deleted.');
  });
});

describe('CRM reminder tasks', () => {
  it('turns a reminder into a task named after the linked animal and records the outbox diff', async () => {
    const h = createHarness({
      snapshot: {
        animals: [makeAnimal('animal-1', { name: 'Ada Doe' })],
      },
    });

    const ok = await h.actions.createCrmReminderTask(
      'Rabbit',
      crmReminder({ linkedAnimalId: 'animal-1' })
    );

    expect(ok).toBe(true);
    const task = h.rows('saveTask')[0] as {
      id: string;
      species: string;
      title: string;
      category: string;
      priority: string;
      dueDateIso: string;
      linkedAnimalId: string;
      linkedAnimalName: string;
      _rev: number;
    };
    expect(task).toMatchObject({
      species: 'Rabbit',
      title: 'Call about deposit',
      category: 'Care',
      priority: 'High',
      dueDateIso: '2026-03-05',
      linkedAnimalId: 'animal-1',
      linkedAnimalName: 'Ada Doe',
      _rev: 1,
    });
    expect(task.id).toBeTruthy();
    expect(h.recordedOps[0][0]).toMatchObject({ entity_type: 'task' });
    expect(h.notify).toHaveBeenCalledWith('Added Master Task: Call about deposit');
  });

  it('returns false when the task cannot be written', async () => {
    const h = createHarness({ fail: ['saveTask'] });

    const ok = await h.actions.createCrmReminderTask(
      'Rabbit',
      crmReminder({ targetDateIso: '', linkedAnimalId: undefined })
    );

    expect(ok).toBe(false);
    expect(h.reportPersistenceFailure).toHaveBeenCalledWith(
      'create CRM task Call about deposit',
      expect.any(Error)
    );
    expect(h.notify).not.toHaveBeenCalled();
  });
});

describe('collection backup imports', () => {
  const installed = (
    current: WorkspaceSnapshot,
    merged?: {
      animalsAdded: number;
      animalsUpdated: number;
      animalsKeptNewer?: number;
      breedsFolded?: number;
      photosMerged: number;
    },
    landed: WorkspaceSnapshot = current
  ) => ({
    snapshot: landed,
    merged: merged && { animalsKeptNewer: 0, breedsFolded: 0, ...merged },
    alertMessage: '',
  });

  // A parse result now carries the messages its readers produced beside the snapshot itself.
  const parsedFile = (snapshot: Record<string, unknown>, readWarnings: string[] = []) =>
    ({ snapshot, declaredSchemaVersion: null, readWarnings } as unknown as ReturnType<
      typeof parseWorkspaceBackupJsonWithStamp
    >);

  it('restores a JSON replace and says what arrived', async () => {
    const h = createHarness();
    const landedFile = { animals: [{ id: 'a1' }, { id: 'a2' }], animalPhotos: [{ id: 'p1' }] };
    vi.mocked(parseWorkspaceBackupJsonWithStamp).mockReturnValue(parsedFile(landedFile));
    vi.mocked(installImportedSnapshot).mockResolvedValue(
      installed(h.snapshot!, undefined, landedFile as unknown as WorkspaceSnapshot)
    );

    await h.actions.importJsonBackup('{}', 'replace');

    expect(h.notify).toHaveBeenCalledWith(
      'Restored 2 animals (2 active, 0 archived) & 1 photo from JSON backup.'
    );
  });

  it('does not lend the current workspace settings to a replace restore', async () => {
    const h = createHarness();
    vi.mocked(parseWorkspaceBackupJsonWithStamp).mockReturnValue(
      parsedFile({ animals: [], animalPhotos: [] })
    );
    vi.mocked(installImportedSnapshot).mockResolvedValue(installed(h.snapshot!));

    await h.actions.importJsonBackup('{}', 'replace');

    const fallback = vi.mocked(parseWorkspaceBackupJsonWithStamp).mock.calls.at(-1)![1];
    expect(fallback.breederName).toBe('');
    expect(fallback.workspaceName).toBe('My Workspace');
  });

  it('keeps the current settings as the fallback for a merge', async () => {
    const h = createHarness();
    vi.mocked(parseWorkspaceBackupJsonWithStamp).mockReturnValue(
      parsedFile({ animals: [], animalPhotos: [] })
    );
    vi.mocked(installImportedSnapshot).mockResolvedValue(installed(h.snapshot!));

    await h.actions.importJsonBackup('{}', 'merge');

    const fallback = vi.mocked(parseWorkspaceBackupJsonWithStamp).mock.calls.at(-1)![1];
    expect(fallback).toBe(h.snapshot!.settings);
  });

  it('reports the merge counts for a JSON merge', async () => {
    const h = createHarness();
    vi.mocked(parseWorkspaceBackupJsonWithStamp).mockReturnValue(
      parsedFile({ animals: [], animalPhotos: [], animalWeights: [] })
    );
    vi.mocked(installImportedSnapshot).mockResolvedValue(
      installed(h.snapshot!, { animalsAdded: 1, animalsUpdated: 2, photosMerged: 0 })
    );

    await h.actions.importJsonBackup('{}', 'merge');

    expect(h.notify).toHaveBeenCalledWith(
      'UUID/Timestamp sync complete: +1 added, 2 updated, 0 photos merged.'
    );
  });

  it('stays quiet when the restore installs nothing', async () => {
    const h = createHarness();
    vi.mocked(parseWorkspaceBackupJsonWithStamp).mockReturnValue(
      parsedFile({ animals: [], animalPhotos: [] })
    );
    vi.mocked(installImportedSnapshot).mockResolvedValue(null);

    await h.actions.importJsonBackup('{}', 'replace');

    expect(h.notify).not.toHaveBeenCalled();
  });

  it('reports a JSON parse failure and rethrows it', async () => {
    const h = createHarness();
    const boom = new Error('not a backup');
    vi.mocked(parseWorkspaceBackupJsonWithStamp).mockImplementation(() => {
      throw boom;
    });

    await expect(h.actions.importJsonBackup('{}', 'replace')).rejects.toThrow('not a backup');
    expect(h.reportPersistenceFailure).toHaveBeenCalledWith('import JSON backup', boom);
  });

  it('merges a photos-only archive without touching the records', async () => {
    const h = createHarness();
    vi.mocked(parseBackupArchiveOffThread).mockResolvedValue({
      kind: 'photos_only',
      photos: [],
      manifestEntries: [],
      readWarnings: ['2 photo file(s) named in "photos.zip" were left out because they are missing or are not readable images. Add them again.'],
    } as unknown as Awaited<ReturnType<typeof parseBackupArchiveOffThread>>);
    vi.mocked(mergePhotosOnlyIntoSnapshot).mockReturnValue({
      nextSnapshot: h.snapshot!,
      photosAdded: 2,
      photosUpdated: 1,
      unmatchedSkipped: 3,
    } as unknown as ReturnType<typeof mergePhotosOnlyIntoSnapshot>);

    await h.actions.importBackupArchiveBytes(new Uint8Array([1]), 'photos.zip', 'merge');

    expect(h.replaced).toEqual([h.snapshot]);
    expect(h.reloadFromAdapter).toHaveBeenCalled();
    expect(h.notify).toHaveBeenCalledWith(
      'Photos archive merged: +2 added, 1 updated (3 unmatched skipped). 2 photo file(s) named in "photos.zip" were left out because they are missing or are not readable images. Add them again.'
    );
  });

  it('refuses to replace the records with a photos-only archive', async () => {
    const h = createHarness();
    vi.mocked(parseBackupArchiveOffThread).mockResolvedValue({
      kind: 'photos_only',
      photos: [],
      manifestEntries: [],
    } as unknown as Awaited<ReturnType<typeof parseBackupArchiveOffThread>>);

    await expect(
      h.actions.importBackupArchiveBytes(new Uint8Array([1]), 'photos.zip', 'replace')
    ).rejects.toThrow('This ZIP contains only animal photos');
  });

  it('restores a full archive and names the source format', async () => {
    const h = createHarness();
    vi.mocked(parseBackupArchiveOffThread).mockResolvedValue({
      kind: 'full',
      snapshot: { animals: [{ id: 'a1' }, { id: 'a2' }] },
      photosReconstructed: 3,
      sourceFormat: 'zip',
      photos: [],
      manifestEntries: [],
    } as unknown as Awaited<ReturnType<typeof parseBackupArchiveOffThread>>);
    vi.mocked(installImportedSnapshot).mockResolvedValue(installed(h.snapshot!));

    await h.actions.importBackupArchiveBytes(new Uint8Array([1]), 'herd.zip', 'replace');

    expect(h.notify).toHaveBeenCalledWith(
      'Restored 2 animals (2 active, 0 archived) & 3 photos from ZIP backup.'
    );
  });

  it('reports the merge counts for a full archive merge', async () => {
    const h = createHarness();
    vi.mocked(parseBackupArchiveOffThread).mockResolvedValue({
      kind: 'full',
      snapshot: { animals: [] },
      photosReconstructed: 0,
      sourceFormat: 'json',
      photos: [],
      manifestEntries: [],
    } as unknown as Awaited<ReturnType<typeof parseBackupArchiveOffThread>>);
    vi.mocked(installImportedSnapshot).mockResolvedValue(
      installed(h.snapshot!, { animalsAdded: 4, animalsUpdated: 0, photosMerged: 2 })
    );

    await h.actions.importBackupArchiveBytes(new Uint8Array([1]), 'herd.json', 'merge');

    expect(h.notify).toHaveBeenCalledWith('Merge complete: +4 added, 0 updated, 2 photos merged.');
  });

  it('logs and rethrows an archive that cannot be parsed', async () => {
    const h = createHarness();
    vi.mocked(parseBackupArchiveOffThread).mockRejectedValue(new Error('bad zip'));

    await expect(
      h.actions.importBackupArchiveBytes(new Uint8Array([1, 2]), 'bad.zip', 'merge')
    ).rejects.toThrow('bad zip');
    expect(h.notify).not.toHaveBeenCalled();
  });

  it('collection backup imports do nothing when the store has no snapshot yet', async () => {
    const h = createHarness();
    h.snapshotRef.current = null;
    vi.mocked(parseWorkspaceBackupJsonWithStamp).mockClear();

    await h.actions.importJsonBackup('{}', 'replace');

    expect(parseWorkspaceBackupJsonWithStamp).not.toHaveBeenCalled();
    expect(h.notify).not.toHaveBeenCalled();
  });
});
