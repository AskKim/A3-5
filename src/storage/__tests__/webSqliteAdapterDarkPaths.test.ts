/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: When SQLite cannot start — a blocked WASM download, lockdown mode, a
 * browser with no IndexedDB — the app keeps working on an in-memory JSON copy of the workspace.
 * Every record family a keeper can save, every photo lookup and both reset buttons have to keep
 * working on that copy too, or a private-browsing session would silently lose the herd.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * `WebSqliteAdapter` with sql.js deliberately unable to initialise and no IndexedDB, so
 * `initialize` lands on the JSON snapshot (`db` null, `fallbackSnapshot` live). The subject is the
 * dark half of the adapter: the fallback write/delete closures for every collection, the photo
 * hydration paths and their unsafe-URL refusal, the empty-argument guards, the pedigree walk's
 * depth bound, and the reset/raw-byte entry points.
 */

import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

vi.mock('sql.js', () => ({
  // The engine never starts, the way a blocked fetch or an out-of-memory compile behaves.
  default: () => Promise.reject(new Error('sql.js refused to initialise in this session')),
}));

import type { IStorageAdapter } from '../../engine/storage/storageAdapter.interface';
import { makeAnimal, makeEmptySnapshot, makeSettings } from '../../domain/__tests__/testFixtures';
import { WebSqliteAdapter } from '../webSqliteAdapter';
import {
  FULL,
  THUMB,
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

const UNSAFE = 'javascript:alert("not an image")';

const FALLBACK_KEY = 'pedigree_fallback_json';
const EPOCH_KEY = 'pedigree_write_epoch';

/** Minimal backing store: a key/value map, the flush hook and a name for the engine label. */
class FakeBackingStore implements IStorageAdapter {
  readonly name = 'Test Vault';
  readonly capabilities = {
    driver: 'memory' as const,
    isPersistent: true,
    supportsBinary: true,
    supportsTransactions: false,
    supportsFlush: true,
    supportsClose: false,
    supportsQuerying: false,
    supportsStreaming: false,
  };
  readonly map = new Map<string, Uint8Array | string>();
  flushes = 0;

  async isSupported(): Promise<boolean> {
    return true;
  }
  async initialize(): Promise<void> {}
  async getItem(key: string): Promise<Uint8Array | string | null> {
    return this.map.get(key) ?? null;
  }
  async setItem(key: string, value: Uint8Array | string): Promise<void> {
    this.map.set(key, value);
  }
  async removeItem(key: string): Promise<void> {
    this.map.delete(key);
  }
  async clear(): Promise<void> {
    this.map.clear();
  }
  async keys(): Promise<string[]> {
    return [...this.map.keys()];
  }
  async hasItem(key: string): Promise<boolean> {
    return this.map.has(key);
  }
  async getQuotaInfo(): Promise<{ bytesUsed: number }> {
    return { bytesUsed: 0 };
  }
  async flush(): Promise<void> {
    this.flushes += 1;
  }
}

async function bootFallback(tabId: string): Promise<WebSqliteAdapter> {
  const adapter = new WebSqliteAdapter(tabId);
  await adapter.initialize();
  return adapter;
}

async function loaded(adapter: WebSqliteAdapter) {
  return adapter.loadSnapshot({ lightweightPhotos: true });
}

beforeEach(() => {
  // No IndexedDB either, so the failed WASM load is an ephemeral-but-usable session.
  vi.stubGlobal('indexedDB', undefined);
});

afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

describe('JSON fallback saves every collection a keeper edits', () => {
  it('stores one row of each family and reads it back', async () => {
    const adapter = await bootFallback('dark-single');

    await adapter.saveSettings(makeSettings());
    await adapter.saveCage(makeCage('dark-cage'));
    await adapter.saveBreeding(makeBreeding('dark-breeding'));
    await adapter.saveTask(makeTask('dark-task'));
    await adapter.saveCareLog(makeCareLog('dark-care'));
    await adapter.saveShow(makeShow('dark-show'));
    await adapter.saveFeedBatch(makeFeedBatch('dark-feed'));
    await adapter.saveFeedAllocation(makeAllocation('dark-allocation'));
    await adapter.saveLedgerEntry(makeLedgerEntry('dark-ledger'));
    await adapter.saveProcessingLog(makeProcessingLog('dark-processing'));
    await adapter.saveYouthProjectBook(makeYouthBook('dark-youth'));
    await adapter.saveClientContact(makeClient('dark-client'));
    await adapter.saveWaitlistEntry(makeWaitlist('dark-waitlist'));
    await adapter.saveAnimalReservation(makeReservation('dark-reservation'));
    await adapter.saveWoolHarvest(makeWool('dark-wool'));
    await adapter.saveMileageLog(makeMileage('dark-mileage'));
    await adapter.saveJournalEntry(makeJournal('dark-journal'));
    await adapter.saveJudgeClub(makeJudgeClub('dark-judge-club'));
    await adapter.saveJudgeAssignment(makeJudgeAssignment('dark-judge-assignment'));
    await adapter.saveJudgeExpense(makeJudgeExpense('dark-judge-expense'));

    const snap = await loaded(adapter);
    expect(snap.settings).toEqual(makeSettings());
    expect(snap.cages.map((row) => row.id)).toContain('dark-cage');
    expect(snap.breedings.map((row) => row.id)).toContain('dark-breeding');
    expect(snap.tasks.map((row) => row.id)).toContain('dark-task');
    expect(snap.careLogs.map((row) => row.id)).toContain('dark-care');
    expect(snap.shows.map((row) => row.id)).toContain('dark-show');
    expect(snap.feedBatches?.map((row) => row.id)).toContain('dark-feed');
    expect(snap.feedAllocations?.map((row) => row.id)).toContain('dark-allocation');
    expect(snap.ledgerEntries?.map((row) => row.id)).toContain('dark-ledger');
    expect(snap.processingLogs?.map((row) => row.id)).toContain('dark-processing');
    expect(snap.youthProjectBooks?.map((row) => row.id)).toContain('dark-youth');
    expect(snap.clientContacts?.map((row) => row.id)).toContain('dark-client');
    expect(snap.waitlistEntries?.map((row) => row.id)).toContain('dark-waitlist');
    expect(snap.animalReservations?.map((row) => row.id)).toContain('dark-reservation');
    expect(snap.woolHarvests?.map((row) => row.id)).toContain('dark-wool');
    expect(snap.mileageLogs?.map((row) => row.id)).toContain('dark-mileage');
    expect(snap.journalEntries?.map((row) => row.id)).toContain('dark-journal');
    expect(snap.judgeClubs?.map((row) => row.id)).toContain('dark-judge-club');
    expect(snap.judgeAssignments?.map((row) => row.id)).toContain('dark-judge-assignment');
    expect(snap.judgeExpenses?.map((row) => row.id)).toContain('dark-judge-expense');
  });

  it('writes each family in a batch and removes the rows again', async () => {
    const adapter = await bootFallback('dark-batch');

    await adapter.saveCage(makeCage('db-cage-1'));
    await adapter.saveCage(makeCage('db-cage-2'));
    await adapter.saveBreeding(makeBreeding('db-breed-1'));
    await adapter.saveBreeding(makeBreeding('db-breed-2'));
    await adapter.saveTasksBatch([makeTask('db-task-1'), makeTask('db-task-2')]);
    await adapter.saveCareLogsBatch([makeCareLog('db-care-1'), makeCareLog('db-care-2')]);
    await adapter.saveShow(makeShow('db-show-1'));
    await adapter.saveShow(makeShow('db-show-2'));
    await adapter.saveFeedBatchesBatch([makeFeedBatch('db-feed-1'), makeFeedBatch('db-feed-2')]);
    await adapter.saveFeedAllocation(makeAllocation('db-allocation-1'));
    await adapter.saveFeedAllocation(makeAllocation('db-allocation-2'));
    await adapter.saveLedgerEntriesBatch([
      makeLedgerEntry('db-ledger-1'),
      makeLedgerEntry('db-ledger-2'),
    ]);
    await adapter.saveProcessingLogsBatch([
      makeProcessingLog('db-processing-1'),
      makeProcessingLog('db-processing-2'),
    ]);
    await adapter.saveYouthProjectBooksBatch([
      makeYouthBook('db-youth-1'),
      makeYouthBook('db-youth-2'),
    ]);
    await adapter.saveClientContactsBatch([makeClient('db-client-1'), makeClient('db-client-2')]);
    await adapter.saveWaitlistEntriesBatch([
      makeWaitlist('db-waitlist-1'),
      makeWaitlist('db-waitlist-2'),
    ]);
    await adapter.saveAnimalReservationsBatch([
      makeReservation('db-reservation-1'),
      makeReservation('db-reservation-2'),
    ]);
    await adapter.saveWoolHarvestsBatch([makeWool('db-wool-1'), makeWool('db-wool-2')]);
    await adapter.saveMileageLogsBatch([makeMileage('db-mileage-1'), makeMileage('db-mileage-2')]);
    await adapter.saveJournalEntriesBatch([
      makeJournal('db-journal-1'),
      makeJournal('db-journal-2'),
    ]);
    await adapter.saveJudgeClubsBatch([
      makeJudgeClub('db-judge-club-1'),
      makeJudgeClub('db-judge-club-2'),
    ]);
    await adapter.saveJudgeAssignmentsBatch([
      makeJudgeAssignment('db-judge-assignment-1'),
      makeJudgeAssignment('db-judge-assignment-2'),
    ]);
    await adapter.saveJudgeExpensesBatch([
      makeJudgeExpense('db-judge-expense-1'),
      makeJudgeExpense('db-judge-expense-2'),
    ]);

    let snap = await loaded(adapter);
    expect(snap.cages.filter((row) => row.id.startsWith('db-cage-'))).toHaveLength(2);
    expect(snap.breedings.filter((row) => row.id.startsWith('db-breed-'))).toHaveLength(2);
    expect(snap.tasks.filter((row) => row.id.startsWith('db-task-'))).toHaveLength(2);
    expect(snap.careLogs.filter((row) => row.id.startsWith('db-care-'))).toHaveLength(2);
    expect(snap.shows.filter((row) => row.id.startsWith('db-show-'))).toHaveLength(2);
    expect(snap.feedBatches?.filter((row) => row.id.startsWith('db-feed-'))).toHaveLength(2);
    expect(
      snap.feedAllocations?.filter((row) => row.id.startsWith('db-allocation-'))
    ).toHaveLength(2);
    expect(snap.ledgerEntries?.filter((row) => row.id.startsWith('db-ledger-'))).toHaveLength(2);
    expect(snap.processingLogs?.filter((row) => row.id.startsWith('db-processing-'))).toHaveLength(
      2
    );
    expect(snap.youthProjectBooks?.filter((row) => row.id.startsWith('db-youth-'))).toHaveLength(2);
    expect(snap.clientContacts?.filter((row) => row.id.startsWith('db-client-'))).toHaveLength(2);
    expect(snap.waitlistEntries?.filter((row) => row.id.startsWith('db-waitlist-'))).toHaveLength(
      2
    );
    expect(
      snap.animalReservations?.filter((row) => row.id.startsWith('db-reservation-'))
    ).toHaveLength(2);
    expect(snap.woolHarvests?.filter((row) => row.id.startsWith('db-wool-'))).toHaveLength(2);
    expect(snap.mileageLogs?.filter((row) => row.id.startsWith('db-mileage-'))).toHaveLength(2);
    expect(snap.journalEntries?.filter((row) => row.id.startsWith('db-journal-'))).toHaveLength(2);
    expect(snap.judgeClubs?.filter((row) => row.id.startsWith('db-judge-club-'))).toHaveLength(2);
    expect(
      snap.judgeAssignments?.filter((row) => row.id.startsWith('db-judge-assignment-'))
    ).toHaveLength(2);
    expect(
      snap.judgeExpenses?.filter((row) => row.id.startsWith('db-judge-expense-'))
    ).toHaveLength(2);

    await adapter.deleteCage('db-cage-1');
    await adapter.deleteBreeding('db-breed-1');
    await adapter.deleteTask('db-task-1');
    await adapter.deleteTasksBatch(['db-task-2']);
    await adapter.deleteCareLog('db-care-1');
    await adapter.deleteShow('db-show-1');
    await adapter.deleteFeedBatch('db-feed-1');
    await adapter.deleteFeedAllocation('db-allocation-1');
    await adapter.deleteLedgerEntry('db-ledger-1');
    await adapter.deleteProcessingLog('db-processing-1');
    await adapter.deleteYouthProjectBook('db-youth-1');
    await adapter.deleteClientContact('db-client-1');
    await adapter.deleteWaitlistEntry('db-waitlist-1');
    await adapter.deleteAnimalReservation('db-reservation-1');
    await adapter.deleteWoolHarvest('db-wool-1');
    await adapter.deleteMileageLog('db-mileage-1');
    await adapter.deleteJournalEntry('db-journal-1');
    await adapter.deleteJudgeClub('db-judge-club-1');
    await adapter.deleteJudgeAssignment('db-judge-assignment-1');
    await adapter.deleteJudgeExpense('db-judge-expense-1');

    snap = await loaded(adapter);
    expect(snap.cages.map((row) => row.id)).toContain('db-cage-2');
    expect(snap.breedings.map((row) => row.id)).toContain('db-breed-2');
    expect(snap.careLogs.map((row) => row.id)).toContain('db-care-2');
    expect(snap.shows.map((row) => row.id)).toContain('db-show-2');
    expect(snap.ledgerEntries?.map((row) => row.id)).toContain('db-ledger-2');
    expect(snap.judgeExpenses?.map((row) => row.id)).toContain('db-judge-expense-2');
    expect(snap.judgeClubs?.map((row) => row.id)).not.toContain('db-judge-club-1');
    expect(snap.judgeAssignments?.map((row) => row.id)).not.toContain('db-judge-assignment-1');
    expect(snap.feedBatches?.map((row) => row.id)).not.toContain('db-feed-1');
    expect(snap.feedAllocations?.map((row) => row.id)).not.toContain('db-allocation-1');
    expect(snap.processingLogs?.map((row) => row.id)).not.toContain('db-processing-1');
    expect(snap.youthProjectBooks?.map((row) => row.id)).not.toContain('db-youth-1');
    expect(snap.clientContacts?.map((row) => row.id)).not.toContain('db-client-1');
    expect(snap.waitlistEntries?.map((row) => row.id)).not.toContain('db-waitlist-1');
    expect(snap.animalReservations?.map((row) => row.id)).not.toContain('db-reservation-1');
    expect(snap.woolHarvests?.map((row) => row.id)).not.toContain('db-wool-1');
    expect(snap.mileageLogs?.map((row) => row.id)).not.toContain('db-mileage-1');
    expect(snap.journalEntries?.map((row) => row.id)).not.toContain('db-journal-1');
    expect(snap.tasks.map((row) => row.id)).not.toContain('db-task-1');
    expect(snap.tasks.map((row) => row.id)).not.toContain('db-task-2');
    expect(snap.cages.map((row) => row.id)).not.toContain('db-cage-1');
    expect(snap.breedings.map((row) => row.id)).not.toContain('db-breed-1');
    expect(snap.careLogs.map((row) => row.id)).not.toContain('db-care-1');
    expect(snap.shows.map((row) => row.id)).not.toContain('db-show-1');
  });

  it('treats an empty batch as a no-op instead of a write', async () => {
    const adapter = await bootFallback('dark-empty-batches');
    const before = await loaded(adapter);

    await adapter.saveTasksBatch([]);
    await adapter.saveLedgerEntriesBatch([]);
    await adapter.deleteTasksBatch([]);

    const after = await loaded(adapter);
    expect(after.cages.map((row) => row.id)).toEqual(before.cages.map((row) => row.id));
    expect(after.tasks.map((row) => row.id)).toEqual(before.tasks.map((row) => row.id));
  });

  it('drops an empty show result list rather than storing an empty array', async () => {
    const adapter = await bootFallback('dark-show-results');

    await adapter.saveShow({ ...makeShow('dark-show-empty'), results: [] });

    const snap = await loaded(adapter);
    const stored = snap.shows.find((row) => row.id === 'dark-show-empty');
    expect(stored?.results).toBeUndefined();
  });

  it('keeps the full tag photo when a later feed save only carries the thumbnail', async () => {
    const adapter = await bootFallback('dark-feed-merge');

    await adapter.saveFeedBatch(makeFeedBatch('dark-feed-photo', { tagPhotoDataUrl: FULL }));
    await adapter.saveFeedBatch(
      makeFeedBatch('dark-feed-photo', { tagPhotoDataUrl: '', tagPhotoThumbnailDataUrl: THUMB })
    );

    const snap = await adapter.loadSnapshot();
    expect(snap.feedBatches?.find((row) => row.id === 'dark-feed-photo')?.tagPhotoDataUrl).toBe(
      FULL
    );
  });

  it('keeps the full receipt photo when a later ledger save only carries the thumbnail', async () => {
    const adapter = await bootFallback('dark-ledger-merge');

    await adapter.saveLedgerEntry({
      ...makeLedgerEntry('dark-ledger-photo'),
      receiptPhotoDataUrl: FULL,
    });
    await adapter.saveLedgerEntry({
      ...makeLedgerEntry('dark-ledger-photo'),
      receiptPhotoDataUrl: '',
      receiptPhotoThumbnailDataUrl: THUMB,
    });

    const snap = await adapter.loadSnapshot();
    expect(
      snap.ledgerEntries?.find((row) => row.id === 'dark-ledger-photo')?.receiptPhotoDataUrl
    ).toBe(FULL);
  });
});

describe('JSON fallback cleanup when an animal is deleted', () => {
  it('deletes the animal together with its photos, care logs and wool records', async () => {
    const adapter = await bootFallback('dark-delete-animal');
    await adapter.replaceSnapshot(
      makeEmptySnapshot({
        animals: [makeAnimal('dark-doomed'), makeAnimal('dark-kept')],
        animalPhotos: [
          makePhoto('dark-doomed-photo', { animalId: 'dark-doomed' }),
          makePhoto('dark-kept-photo', { animalId: 'dark-kept' }),
        ],
        careLogs: [
          { ...makeCareLog('dark-doomed-care'), animalId: 'dark-doomed' },
          { ...makeCareLog('dark-kept-care'), animalId: 'dark-kept' },
        ],
        woolHarvests: [
          { ...makeWool('dark-doomed-wool'), animalId: 'dark-doomed' },
          { ...makeWool('dark-kept-wool'), animalId: 'dark-kept' },
        ],
      })
    );

    await adapter.deleteAnimal('dark-doomed');
    await adapter.deleteAnimalsBatch(['dark-kept']);

    const snap = await adapter.loadSnapshot({ lightweightPhotos: true });
    expect(snap.animals).toEqual([]);
    expect(snap.animalPhotos).toEqual([]);
    expect(snap.careLogs).toEqual([]);
    expect(snap.woolHarvests).toEqual([]);
  });
});

describe('JSON fallback photo hydration and empty-argument guards', () => {
  it('reads animal photos from the snapshot and ignores an unknown id', async () => {
    const adapter = await bootFallback('dark-photos');
    await adapter.saveAnimalPhoto(makePhoto('dark-photo', { animalId: 'dark-animal' }));

    await expect(adapter.loadAnimalPhotoDataUrl('dark-photo')).resolves.toBe(FULL);
    await expect(adapter.loadAnimalPhotoDataUrl('dark-photo-missing')).resolves.toBeNull();
    await expect(adapter.loadAnimalPhotoDataUrl('')).resolves.toBeNull();
    await expect(adapter.loadAnimalPhotoDataUrlsBatch(['dark-photo'])).resolves.toEqual({
      'dark-photo': FULL,
    });
    await expect(adapter.loadAnimalPhotoDataUrlsBatch()).resolves.toEqual({});
  });

  it('reads a feed tag photo and refuses one that is not a safe raster image', async () => {
    const adapter = await bootFallback('dark-tag-photos');
    await adapter.saveFeedBatch(makeFeedBatch('dark-tag-safe', { tagPhotoDataUrl: FULL }));
    await adapter.saveFeedBatch(
      makeFeedBatch('dark-tag-unsafe', { tagPhotoDataUrl: UNSAFE, tagPhotoThumbnailDataUrl: UNSAFE })
    );

    await expect(adapter.loadFeedBatchTagPhotoDataUrl('dark-tag-safe')).resolves.toBe(FULL);
    await expect(adapter.loadFeedBatchTagPhotoDataUrl('')).resolves.toBeNull();
    await expect(adapter.loadFeedBatchTagPhotoDataUrl('dark-tag-missing')).resolves.toBeNull();
    await expect(adapter.loadFeedBatchTagPhotoDataUrlsBatch(['dark-tag-safe'])).resolves.toEqual({
      'dark-tag-safe': FULL,
    });
    await expect(adapter.loadFeedBatchTagPhotoDataUrlsBatch()).resolves.toEqual({});
  });

  it('reads a ledger receipt photo and refuses one that is not a safe raster image', async () => {
    const adapter = await bootFallback('dark-receipt-photos');
    await adapter.saveLedgerEntry({
      ...makeLedgerEntry('dark-receipt-safe'),
      receiptPhotoDataUrl: '',
      receiptPhotoThumbnailDataUrl: THUMB,
    });
    await adapter.saveLedgerEntry({
      ...makeLedgerEntry('dark-receipt-unsafe'),
      receiptPhotoDataUrl: UNSAFE,
    });

    await expect(adapter.loadLedgerEntryReceiptPhotoDataUrl('dark-receipt-safe')).resolves.toBe(
      THUMB
    );
    await expect(adapter.loadLedgerEntryReceiptPhotoDataUrl('')).resolves.toBeNull();
    await expect(
      adapter.loadLedgerEntryReceiptPhotoDataUrl('dark-receipt-missing')
    ).resolves.toBeNull();
    await expect(
      adapter.loadLedgerEntryReceiptPhotoDataUrlsBatch(['dark-receipt-safe'])
    ).resolves.toEqual({ 'dark-receipt-safe': THUMB });
    await expect(
      adapter.loadLedgerEntryReceiptPhotoDataUrlsBatch(['dark-receipt-unsafe'])
    ).resolves.toEqual({});
    await expect(adapter.loadLedgerEntryReceiptPhotoDataUrlsBatch()).resolves.toEqual({});
  });

  it('answers a pedigree query with no usable roots without scanning the snapshot', async () => {
    const adapter = await bootFallback('dark-pedigree-empty');

    await expect(adapter.queryPedigreeNeighborhood([], 3)).resolves.toEqual([]);
    await expect(adapter.queryPedigreeNeighborhood(['', '  '], 3)).resolves.toEqual([]);
    await expect(adapter.queryPedigreeBranchAncestorsExist([])).resolves.toEqual({});
    await expect(adapter.queryPedigreeBranchAncestorsExist(['', '  '])).resolves.toEqual({});
  });

  it('bounds the pedigree walk and skips a root that is not in the snapshot', async () => {
    const adapter = await bootFallback('dark-pedigree-depth');
    await adapter.replaceSnapshot(
      makeEmptySnapshot({
        animals: [
          makeAnimal('dark-child', { sireId: 'dark-sire', damId: 'dark-dam' }),
          makeAnimal('dark-sire', { sireId: 'dark-grand' }),
          makeAnimal('dark-dam', { sireId: 'dark-grand' }),
          makeAnimal('dark-grand'),
        ],
      })
    );

    const shallow = await adapter.queryPedigreeNeighborhood(['dark-child'], 0);
    expect(shallow.map((animal) => animal.id)).toEqual(['dark-child']);

    await adapter.saveAnimal(makeAnimal('dark-lost-sire-child', { sireId: 'dark-gone' }));
    await adapter.saveAnimal(
      makeAnimal('dark-archived-child', { offloadedArchiveKey: 'opfs/archive/child.json' })
    );
    const answers = await adapter.queryPedigreeBranchAncestorsExist([
      'dark-lost-sire-child',
      'dark-archived-child',
      'dark-missing',
    ]);
    expect(answers).toEqual({
      'dark-lost-sire-child': false,
      'dark-archived-child': true,
      'dark-missing': false,
    });

    const deep = await adapter.queryPedigreeNeighborhood(['dark-child', 'dark-missing'], 99);
    expect(new Set(deep.map((animal) => animal.id))).toEqual(
      new Set(['dark-child', 'dark-sire', 'dark-dam', 'dark-grand'])
    );
  });
});

describe('JSON fallback seeding', () => {
  it('fills the sample herds when the caller explicitly asks for them', async () => {
    const adapter = new WebSqliteAdapter('dark-seed-sample');
    const seeded = await adapter.initialize({ initialSeed: 'sample' });

    expect(seeded.speciesProfiles.length).toBeGreaterThan(0);
    expect(seeded.animals.length).toBeGreaterThan(0);
    await expect(adapter.loadSnapshot({ lightweightPhotos: true })).resolves.toBeTruthy();
  });
});

describe('JSON fallback reset and raw-byte entry points', () => {
  it('names the store it is actually using and exports no raw bytes without a database', async () => {
    const adapter = new WebSqliteAdapter('dark-engine-name');
    expect(adapter.engineName).toBe('Local IndexedDB Store');

    await adapter.initialize();
    expect(adapter.engineName).toBe('Ephemeral In-Memory Store (Private/Restricted Mode)');
    expect(adapter.getNewerSchemaNotice()).toBeNull();
    await expect(adapter.exportRawSqliteBytes()).resolves.toBeNull();
  });

  it('rebuilds a usable empty store from reset and rebuild', async () => {
    const adapter = await bootFallback('dark-reset');
    await adapter.saveAnimal(makeAnimal('dark-reset-animal'));

    const reset = await adapter.resetConnection();
    expect(reset.animals.map((animal) => animal.id)).not.toContain('dark-reset-animal');
    await expect(adapter.loadAnimalPhotoDataUrl('dark-anything')).resolves.toBeNull();

    await adapter.saveAnimal(makeAnimal('dark-rebuild-animal'));
    const rebuilt = await adapter.rebuildCleanDatabase();
    expect(rebuilt.animals.map((animal) => animal.id)).not.toContain('dark-rebuild-animal');
    expect(adapter.isEphemeralMode()).toBe(true);
  });

  it('refuses raw bytes that are not a SQLite file', async () => {
    const adapter = await bootFallback('dark-raw-bytes');
    const notSqlite = new Uint8Array([1, 2, 3, 4]);

    await expect(adapter.inspectRawSqliteBytes(notSqlite)).rejects.toThrow(/SQLite/i);
    // The engine could not be loaded in this session, so the import reports the loader failure.
    await expect(adapter.importRawSqliteBytes(notSqlite)).rejects.toThrow(
      /sql\.js refused to initialise|SQLite WebAssembly engine is not available/
    );
  });
});

describe('a backing store that outlives a failed SQLite engine', () => {
  it('restores the JSON mirror the backing store holds and writes through it', async () => {
    const store = new FakeBackingStore();
    store.map.set(
      FALLBACK_KEY,
      JSON.stringify(
        makeEmptySnapshot({ animals: [makeAnimal('bk-restored', { name: 'Restored Doe' })] })
      )
    );
    store.map.set(EPOCH_KEY, JSON.stringify({ epoch: 4, writerTabId: 'other-tab' }));

    const adapter = new WebSqliteAdapter('dark-backing-store', store);
    expect(adapter.engineName).toBe('Local Store (Test Vault)');

    const booted = await adapter.initialize();
    expect(booted.animals.map((animal) => animal.id)).toContain('bk-restored');
    expect(adapter.getLoadedEpoch()).toBe(4);

    await adapter.saveAnimal(makeAnimal('bk-saved', { name: 'Saved Doe' }));
    const persisted = JSON.parse(String(store.map.get(FALLBACK_KEY)));
    expect(persisted.animals.map((animal: { id: string }) => animal.id)).toEqual(
      expect.arrayContaining(['bk-restored', 'bk-saved'])
    );
    expect(store.flushes).toBeGreaterThan(0);
    expect(JSON.parse(String(store.map.get(EPOCH_KEY))).epoch).toBeGreaterThan(4);

    // The lightweight read used by the boot path must not hand back full photo bytes.
    await adapter.saveAnimalPhoto(makePhoto('bk-photo', { animalId: 'bk-saved' }));
    const light = await adapter.loadSnapshot({ lightweightPhotos: true });
    expect(light.animalPhotos?.find((photo) => photo.id === 'bk-photo')?.dataUrl).toBeFalsy();
  });

  it('starts empty when the backing store has no mirror and an unreadable epoch', async () => {
    const store = new FakeBackingStore();
    store.map.set(EPOCH_KEY, '{not json');

    const adapter = new WebSqliteAdapter('dark-backing-store-empty', store);
    const booted = await adapter.initialize();

    expect(booted.animals).toEqual([]);
    expect(adapter.getLoadedEpoch()).toBeGreaterThanOrEqual(0);
    await expect(adapter.loadSnapshot()).resolves.toBeTruthy();
  });
});
