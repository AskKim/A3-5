// @vitest-environment jsdom
/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The last dark arms of the pedigree lookup and of the collection action
 * families: the judge notebook, the client register, the finance half and the two backup importers.
 * Each test drives one hook the way a screen does and checks what it does on the branch the older
 * suites did not reach — a refused write, a parent that only the cache knows, an archive that has to
 * be unpacked, and an import that stops before it touches the store.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Residual suite for row S5 of `workorder-coverage-store-hooks-3`
 * (`src/hooks/workspaceStore/usePedigreeLookup.ts`,
 * `collectionJudgeNotebookActions.ts`, `collectionClientRegisterActions.ts`,
 * `collectionFinanceActions.ts`, `collectionBackupImportActions.ts`).
 *
 * The hooks are called through `renderHook` with stub ports, so the real `entityCrudController` runs
 * and each family's builder, describe string and failure label are exercised end to end. The three
 * heavy importers are mocked at their module boundary: this suite owns the hooks' own early returns,
 * not the parsers the backup controller already tests.
 */

import { renderHook } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import type {
  Animal,
  AnimalReservation,
  ClientContact,
  JudgeAssignment,
  JudgeClubContact,
  JudgeExpense,
  ProcessingLog,
  WorkspaceSnapshot,
  YouthProjectBook,
} from '../../domain/models';
import { makeAnimal, makeEmptySnapshot } from '../../domain/__tests__/testFixtures';
import { BoundedPhotoDataCache } from '../../storage/photoHydration';
import { parseBackupArchiveOffThread } from '../../storage/offThreadWorkerClient';
import { installImportedSnapshot } from '../workspaceStore/backupImportController';
import { loadOpfsHerdArchive } from '../../storage/opfsStorage';
import type { EntityCrudPorts } from '../workspaceStore/entityCrudController';
import type { CollectionActionsDeps } from '../workspaceStore/collectionActionDeps';
import { useCollectionBackupImportActions } from '../workspaceStore/collectionBackupImportActions';
import { useCollectionClientRegisterActions } from '../workspaceStore/collectionClientRegisterActions';
import { useCollectionFinanceActions } from '../workspaceStore/collectionFinanceActions';
import { useCollectionJudgeNotebookActions } from '../workspaceStore/collectionJudgeNotebookActions';
import {
  checkPedigreeBranchesHaveAncestorsAction,
  loadPedigreeNeighborhoodAction,
  usePedigreeLookup,
  type PedigreeLookupDeps,
} from '../workspaceStore/usePedigreeLookup';

vi.mock('../../storage/offThreadWorkerClient', async (importOriginal) => ({
  ...(await importOriginal<typeof import('../../storage/offThreadWorkerClient')>()),
  parseBackupArchiveOffThread: vi.fn(),
}));
vi.mock('../workspaceStore/backupImportController', async (importOriginal) => ({
  ...(await importOriginal<typeof import('../workspaceStore/backupImportController')>()),
  installImportedSnapshot: vi.fn(),
}));
vi.mock('../../storage/opfsStorage', () => ({
  isOpfsSupported: () => true,
  loadOpfsHerdArchive: vi.fn(async () => null),
}));

const TS = '2026-03-01T12:00:00.000Z';

type Adapter = NonNullable<CollectionActionsDeps['adapterRef']['current']>;
type ClubDraft = Omit<JudgeClubContact, 'id' | 'createdAt' | 'updatedAt'>;
type AssignmentDraft = Omit<JudgeAssignment, 'id' | 'createdAt' | 'updatedAt'>;
type ExpenseDraft = Omit<JudgeExpense, 'id' | 'createdAt' | 'updatedAt'>;
type ClientDraft = Omit<ClientContact, 'id' | 'createdAt' | 'updatedAt'>;
type ReservationDraft = Omit<AnimalReservation, 'id' | 'createdAt' | 'updatedAt'>;
type ProcessingDraft = Omit<ProcessingLog, 'id' | 'createdAt' | 'updatedAt'>;
type YouthDraft = Omit<YouthProjectBook, 'id' | 'createdAt' | 'updatedAt'>;

function clubDraft(overrides: Partial<ClubDraft> & { id?: string } = {}): ClubDraft & { id?: string } {
  return {
    species: '',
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

function assignmentDraft(overrides: Partial<AssignmentDraft> & { id?: string } = {}): AssignmentDraft & { id?: string } {
  return {
    species: '',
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

function expenseDraft(overrides: Partial<ExpenseDraft> & { id?: string } = {}): ExpenseDraft & { id?: string } {
  return {
    species: '',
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

function processingDraft(overrides: Partial<ProcessingDraft> & { id?: string } = {}): ProcessingDraft & { id?: string } {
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

function youthDraft(overrides: Partial<YouthDraft> & { id?: string } = {}): YouthDraft & { id?: string } {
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

interface HarnessOptions {
  snapshot?: Partial<WorkspaceSnapshot>;
  fail?: ReadonlyArray<string>;
}

function createHarness(options: HarnessOptions = {}) {
  const saved: Array<{ method: string; row: unknown }> = [];
  const deleted: Array<{ method: string; id: string }> = [];
  const failing = new Set<string>(options.fail ?? []);

  const maybeFail = (method: string) => {
    if (failing.has(method)) throw new Error(`${method} refused`);
  };
  const persist = (method: string) => async (row: unknown): Promise<void> => {
    maybeFail(method);
    saved.push({ method, row });
  };
  const drop = (method: string) => async (id: string): Promise<void> => {
    maybeFail(method);
    deleted.push({ method, id });
  };

  const adapter: Adapter = {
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
    replaceSnapshot: async (next) => {
      maybeFail('replaceSnapshot');
      saved.push({ method: 'replaceSnapshot', row: next });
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
  const notify = vi.fn();
  const reportPersistenceFailure = vi.fn();
  const reloadFromAdapter = vi.fn(async () => {});
  const recordOutboxOps = vi.fn(async () => {});
  let counter = 0;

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
    generateId: () => `generated-${counter + 1}`,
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

  return { deps, adapter, saved, deleted, notify, reportPersistenceFailure, snapshotRef };
}

function savedRows(harness: ReturnType<typeof createHarness>, method: string): Array<Record<string, unknown>> {
  return harness.saved.filter((entry) => entry.method === method).map((entry) => entry.row) as Array<
    Record<string, unknown>
  >;
}

describe('judge notebook residual arms', () => {
  it('saves a club and falls back to the active species, then deletes it', async () => {
    const h = createHarness();
    const { result } = renderHook(() => useCollectionJudgeNotebookActions(h.deps));

    const id = await result.current.saveJudgeClub(clubDraft());

    expect(id).toBe('generated-1');
    expect(savedRows(h, 'saveJudgeClub')[0]).toMatchObject({
      clubName: 'River Valley',
      species: 'Angora',
    });
    expect(h.notify).toHaveBeenCalledWith('Saved club contact "River Valley".');

    await result.current.deleteJudgeClub('club-1');
    expect(h.deleted).toEqual([{ method: 'deleteJudgeClub', id: 'club-1' }]);
  });

  it('names the refused club, assignment and expense writes', async () => {
    const h = createHarness({
      fail: ['saveJudgeClub', 'saveJudgeAssignment', 'saveJudgeExpense'],
    });
    const { result } = renderHook(() => useCollectionJudgeNotebookActions(h.deps));

    expect(await result.current.saveJudgeClub(clubDraft())).toBeNull();
    expect(await result.current.saveJudgeAssignment(assignmentDraft())).toBeNull();
    expect(await result.current.saveJudgeExpense(expenseDraft())).toBeNull();

    expect(h.reportPersistenceFailure).toHaveBeenCalledWith(
      'save club contact',
      expect.any(Error)
    );
    expect(h.reportPersistenceFailure).toHaveBeenCalledWith(
      'save show assignment',
      expect.any(Error)
    );
    expect(h.reportPersistenceFailure).toHaveBeenCalledWith(
      'save judging expense',
      expect.any(Error)
    );
    expect(h.notify).not.toHaveBeenCalled();
  });

  it('updates an existing club, assignment and expense by reading the saved rows', async () => {
    const club: JudgeClubContact = { ...clubDraft(), id: 'club-1', createdAt: TS, updatedAt: TS, _rev: 2 };
    const assignment: JudgeAssignment = {
      ...assignmentDraft(),
      id: 'show-1',
      createdAt: TS,
      updatedAt: TS,
      _rev: 2,
    };
    const expense: JudgeExpense = {
      ...expenseDraft(),
      id: 'expense-1',
      createdAt: TS,
      updatedAt: TS,
      _rev: 2,
    };
    const h = createHarness({
      snapshot: {
        judgeClubs: [club],
        judgeAssignments: [assignment],
        judgeExpenses: [expense],
      },
    });
    const { result } = renderHook(() => useCollectionJudgeNotebookActions(h.deps));

    expect(await result.current.saveJudgeClub(clubDraft({ id: 'club-1', clubName: 'New River' }))).toBe(
      'club-1'
    );
    expect(await result.current.saveJudgeAssignment(assignmentDraft({ id: 'show-1' }))).toBe(
      'show-1'
    );
    expect(await result.current.saveJudgeExpense(expenseDraft({ id: 'expense-1' }))).toBe(
      'expense-1'
    );

    expect(savedRows(h, 'saveJudgeClub')[0]).toMatchObject({ _rev: 3, createdAt: TS });
    expect(savedRows(h, 'saveJudgeAssignment')[0]).toMatchObject({ _rev: 3 });
    expect(savedRows(h, 'saveJudgeExpense')[0]).toMatchObject({ _rev: 3 });
  });

  it('deletes an assignment and an expense through the shared controller', async () => {
    const h = createHarness();
    const { result } = renderHook(() => useCollectionJudgeNotebookActions(h.deps));

    await result.current.deleteJudgeAssignment('show-1');
    await result.current.deleteJudgeExpense('expense-1');

    expect(h.deleted).toEqual([
      { method: 'deleteJudgeAssignment', id: 'show-1' },
      { method: 'deleteJudgeExpense', id: 'expense-1' },
    ]);
    expect(h.notify).toHaveBeenCalledWith('Show assignment deleted.');
    expect(h.notify).toHaveBeenCalledWith('Judging expense deleted.');
  });
});

describe('client register residual arms', () => {
  it('names the refused contact, waitlist and reservation writes', async () => {
    const h = createHarness({
      fail: ['saveClientContact', 'saveWaitlistEntry', 'saveAnimalReservation'],
    });
    const { result } = renderHook(() => useCollectionClientRegisterActions(h.deps));

    expect(await result.current.saveClientContact(clientDraft())).toBeNull();
    expect(await result.current.saveWaitlistEntry({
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
    })).toBeNull();
    expect(await result.current.saveAnimalReservation(reservationDraft())).toBeNull();

    expect(h.reportPersistenceFailure).toHaveBeenCalledWith(
      'save client contact Ada Lovelace',
      expect.any(Error)
    );
    expect(h.reportPersistenceFailure).toHaveBeenCalledWith(
      'save waitlist entry for Buyer',
      expect.any(Error)
    );
    expect(h.reportPersistenceFailure).toHaveBeenCalledWith(
      expect.stringContaining('save reservation'),
      expect.any(Error)
    );
    expect(h.notify).not.toHaveBeenCalled();
  });

  it('stops the waitlist cascade when a reservation carries no waitlist link', async () => {
    const h = createHarness();
    const { result } = renderHook(() => useCollectionClientRegisterActions(h.deps));

    const id = await result.current.saveAnimalReservation(reservationDraft());

    expect(id).toBe('generated-1');
    expect(savedRows(h, 'saveWaitlistEntry')).toEqual([]);
    expect(h.notify).toHaveBeenCalledWith(expect.stringContaining('Saved reservation'));
  });

  it('leaves a closed waitlist link alone when the reservation saves', async () => {
    const h = createHarness({
      snapshot: {
        waitlistEntries: [
          {
            id: 'w-closed',
            species: 'Rabbit',
            clientId: '',
            clientName: 'Buyer',
            priorityRank: 1,
            status: 'Cancelled',
            intent: 'Show / Breeding',
            desiredBreed: '',
            desiredVariety: '',
            preferredSex: 'Any',
            requestedByDateIso: '',
            inquiryDateIso: '2026-02-01',
            followUpDateIso: '',
            lastContactedDateIso: '',
            notes: '',
            _rev: 1,
            createdAt: TS,
            updatedAt: TS,
          },
        ],
      },
    });
    const { result } = renderHook(() => useCollectionClientRegisterActions(h.deps));

    const id = await result.current.saveAnimalReservation(
      reservationDraft({ waitlistEntryId: 'w-closed' })
    );

    expect(id).toBe('generated-1');
    expect(savedRows(h, 'saveWaitlistEntry')).toEqual([]);
  });
});

describe('finance residual arms', () => {
  it('updates an existing processing log and project book by reading the saved rows', async () => {
    const log: ProcessingLog = {
      ...processingDraft(),
      id: 'log-1',
      createdAt: TS,
      updatedAt: TS,
      _rev: 2,
    };
    const book: YouthProjectBook = {
      ...youthDraft(),
      id: 'book-1',
      createdAt: TS,
      updatedAt: TS,
      _rev: 2,
    };
    const h = createHarness({ snapshot: { processingLogs: [log], youthProjectBooks: [book] } });
    const { result } = renderHook(() => useCollectionFinanceActions(h.deps));

    expect(await result.current.saveProcessingLog(processingDraft({ id: 'log-1' }))).toBe(true);
    expect(await result.current.saveYouthProjectBook(youthDraft({ id: 'book-1' }))).toBe(true);

    expect(savedRows(h, 'saveProcessingLog')[0]).toMatchObject({ _rev: 3 });
    expect(savedRows(h, 'saveYouthProjectBook')[0]).toMatchObject({ _rev: 3 });
  });

  it('saves and deletes a processing log, and names a refused one', async () => {
    const h = createHarness();
    const { result } = renderHook(() => useCollectionFinanceActions(h.deps));

    expect(await result.current.saveProcessingLog(processingDraft())).toBe(true);
    expect(savedRows(h, 'saveProcessingLog')[0]).toMatchObject({
      title: 'Spring harvest',
      dressOutPercent: 50,
    });

    await result.current.deleteProcessingLog('log-1');
    expect(h.deleted).toEqual([{ method: 'deleteProcessingLog', id: 'log-1' }]);

    const refused = createHarness({ fail: ['saveProcessingLog'] });
    const refusedHook = renderHook(() => useCollectionFinanceActions(refused.deps));
    expect(await refusedHook.result.current.saveProcessingLog(processingDraft())).toBe(false);
    expect(refused.reportPersistenceFailure).toHaveBeenCalledWith(
      'save processing log Spring harvest',
      expect.any(Error)
    );
  });

  it('saves and deletes a youth project book, and names a refused one', async () => {
    const h = createHarness();
    const { result } = renderHook(() => useCollectionFinanceActions(h.deps));

    expect(await result.current.saveYouthProjectBook(youthDraft())).toBe(true);
    expect(savedRows(h, 'saveYouthProjectBook')[0]).toMatchObject({
      projectTitle: 'Meat Pen',
      organization: '4-H',
    });

    await result.current.deleteYouthProjectBook('book-1');
    expect(h.deleted).toEqual([{ method: 'deleteYouthProjectBook', id: 'book-1' }]);

    const refused = createHarness({ fail: ['saveYouthProjectBook'] });
    const refusedHook = renderHook(() => useCollectionFinanceActions(refused.deps));
    expect(await refusedHook.result.current.saveYouthProjectBook(youthDraft())).toBe(false);
    expect(refused.reportPersistenceFailure).toHaveBeenCalledWith(
      'save youth project book Meat Pen',
      expect.any(Error)
    );
  });
});

describe('backup import residual arms', () => {
  it('does nothing when there is no snapshot to restore into', async () => {
    const h = createHarness();
    h.snapshotRef.current = null;
    const { result } = renderHook(() => useCollectionBackupImportActions(h.deps));

    await expect(result.current.importJsonBackup('{}', 'replace')).resolves.toBeUndefined();
    await expect(
      result.current.importBackupArchiveBytes(new Uint8Array([1]), 'herd.zip', 'merge')
    ).resolves.toBeUndefined();
    expect(h.notify).not.toHaveBeenCalled();
  });

  it('stops the archive import when the installer declines the snapshot', async () => {
    const h = createHarness();
    const parsed = {
      kind: 'full',
      snapshot: makeEmptySnapshot(),
      photosReconstructed: 0,
      sourceFormat: 'zip',
    };
    vi.mocked(parseBackupArchiveOffThread).mockResolvedValueOnce(
      parsed as unknown as Awaited<ReturnType<typeof parseBackupArchiveOffThread>>
    );
    vi.mocked(installImportedSnapshot).mockResolvedValueOnce(null);
    const { result } = renderHook(() => useCollectionBackupImportActions(h.deps));

    await expect(
      result.current.importBackupArchiveBytes(new Uint8Array([1]), 'herd.zip', 'replace')
    ).resolves.toBeUndefined();
    expect(h.notify).not.toHaveBeenCalled();
  });
});

describe('pedigree lookup residual arms', () => {
  function createDeps(animals: Animal[], port: PedigreeLookupDeps['adapterRef']['current'] = null) {
    const ancestorCache = new Map<string, Animal>();
    const deps: PedigreeLookupDeps = {
      snapshotRef: { current: { ...makeEmptySnapshot(), animals } },
      adapterRef: { current: port },
      ancestorCacheRef: { current: ancestorCache },
      loadedArchiveKeysRef: { current: new Set<string>() },
    };
    return { deps, ancestorCache };
  }

  it('visits a shared grandparent once when two parents point at the same animal', async () => {
    const granddam = makeAnimal('g1', { name: 'granddam' });
    const sire = makeAnimal('s1', { name: 'sire', sireId: 'g1' });
    const dam = makeAnimal('d1', { name: 'dam', sireId: 'g1' });
    const child = makeAnimal('c1', { name: 'child', sireId: 's1', damId: 'd1' });
    const { deps } = createDeps([granddam, sire, dam, child]);

    const rows = await loadPedigreeNeighborhoodAction(deps, ['c1'], 2);

    expect(rows.map((a) => a.id).sort()).toEqual(['c1', 'd1', 'g1', 's1']);
  });

  it('resolves one missing parent from the cache for two children and walks its parent', async () => {
    const granddam = makeAnimal('g1', { name: 'granddam' });
    const sharedSire = makeAnimal('p1', { name: 'shared sire', sireId: 'g1' });
    const childA = makeAnimal('c1', { name: 'child a', sireId: 'p1' });
    const childB = makeAnimal('c2', { name: 'child b', damId: 'p1' });
    const { deps, ancestorCache } = createDeps([childA, childB]);
    ancestorCache.set('p1', sharedSire);
    ancestorCache.set('g1', granddam);

    const rows = await loadPedigreeNeighborhoodAction(deps, ['c1', 'c2'], 2);

    expect(rows.map((a) => a.id).sort()).toEqual(['c1', 'c2', 'g1', 'p1']);
  });

  it('evicts the least-recently-used entry while hydrating an archive', async () => {
    const stub = makeAnimal('stub', {
      name: 'stub',
      sireId: 'archived-sire',
      offloadedArchiveKey: 'arc-big',
    });
    const archived = Array.from({ length: 260 }, (_, index) =>
      makeAnimal(`arch-${index}`, { name: `archived ${index}` })
    );
    vi.mocked(loadOpfsHerdArchive).mockResolvedValueOnce({
      unpacked: { animals: [stub, ...archived] },
    } as unknown as Awaited<ReturnType<typeof loadOpfsHerdArchive>>);
    const { deps, ancestorCache } = createDeps([stub]);

    const rows = await loadPedigreeNeighborhoodAction(deps, ['stub'], 1);

    expect(rows.length).toBeGreaterThan(0);
    expect(ancestorCache.size).toBeLessThanOrEqual(256);
    expect(ancestorCache.has('arch-259')).toBe(true);
    expect(ancestorCache.has('arch-0')).toBe(false);
  });

  it('keeps the ancestor cache bounded when the adapter resolves more than its limit', async () => {
    const many = Array.from({ length: 300 }, (_, index) => makeAnimal(`row-${index}`));
    const query = vi.fn(async () => many);
    const { deps, ancestorCache } = createDeps([], { queryPedigreeNeighborhood: query });

    const rows = await loadPedigreeNeighborhoodAction(deps, ['row-0'], 6);

    expect(rows).toHaveLength(300);
    expect(ancestorCache.size).toBe(256);
    expect(ancestorCache.has('row-0')).toBe(false);
    expect(ancestorCache.has('row-299')).toBe(true);
  });

  it('exposes both lookups through the hook and answers from the snapshot', async () => {
    const parent = makeAnimal('sire', { name: 'sire' });
    const child = makeAnimal('child', { name: 'child', sireId: 'sire' });
    const { deps } = createDeps([parent, child]);
    const { result } = renderHook(() => usePedigreeLookup(deps));

    const hasAncestors = await result.current.checkPedigreeBranchesHaveAncestors(['child']);

    expect(hasAncestors).toEqual({ child: true });
    const rows = await result.current.loadPedigreeNeighborhood(['child'], 1);
    expect(rows.map((a) => a.id).sort()).toEqual(['child', 'sire']);
  });

  it('still answers the branch check through the action when no adapter is attached', async () => {
    const { deps } = createDeps([makeAnimal('only', { name: 'only' })]);

    await expect(checkPedigreeBranchesHaveAncestorsAction(deps, ['only'])).resolves.toEqual({
      only: false,
    });
  });
});
