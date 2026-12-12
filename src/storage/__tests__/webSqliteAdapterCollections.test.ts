/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The browser database is the only copy of a breeder's herd, so every table
 * needs a real write-then-read round trip — not a mock that agrees with itself. This suite saves
 * one row through the single-row writer and one through the batch writer, reads the snapshot back,
 * deletes, and checks the row is gone.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * `WebSqliteAdapter` collection writers, batch writers, deletes and the raw SQLite export/import
 * path, against real sql.js in memory and a stubbed IndexedDB/locks layer. Route-level suites cover
 * the UI above this; here the SQL, the row mappers and the snapshot readers are the subject.
 */

import path from 'node:path';
import { afterEach, describe, expect, it, vi } from 'vitest';
import type { WorkspaceSnapshot } from '../../domain/models';
import {
  makeAnimal,
  makeEmptySnapshot,
  makeSpeciesProfile,
} from '../../domain/__tests__/testFixtures';
import {
  FULL,
  THUMB,
  makeCage,
  makeBreeding,
  makeTask,
  makeCareLog,
  makeShow,
  makeFeedBatch,
  makeAllocation,
  makeLedgerEntry,
  makeProcessingLog,
  makeYouthBook,
  makeClient,
  makeWaitlist,
  makeReservation,
  makeWool,
  makeMileage,
  makeJournal,
  makeJudgeClub,
  makeJudgeAssignment,
  makeJudgeExpense,
  makePhoto,
} from './support/collectionFixtures';

vi.mock('sql.js/dist/sql-wasm.wasm?url', () => ({
  default: path.resolve(process.cwd(), 'node_modules/sql.js/dist/sql-wasm.wasm'),
}));

import { WebSqliteAdapter } from '../webSqliteAdapter';

interface MockRequest<T = unknown> {
  result: T | null;
  error: Error | null;
  onupgradeneeded: (() => void) | null;
  onsuccess: (() => void) | null;
  onerror: (() => void) | null;
}

interface MockTransaction {
  oncomplete: (() => void) | null;
  onerror: (() => void) | null;
  onabort: (() => void) | null;
  error: Error | null;
  objectStore: (storeName: string) => {
    get: (key: string) => MockRequest;
    getAll: () => MockRequest<unknown[]>;
    put: (val: unknown, key?: string) => Record<string, never>;
    delete: (key: string) => Record<string, never>;
    clear: () => Record<string, never>;
  };
}

function installInMemoryIdb() {
  const kvStores = new Map<string, Map<string, unknown>>([
    ['sqlite_files', new Map()],
    ['pedigree_rolling_backups', new Map()],
  ]);
  const lsMap = new Map<string, string>();

  const indexedDbMock = {
    open() {
      const req: MockRequest = {
        result: null,
        error: null,
        onupgradeneeded: null,
        onsuccess: null,
        onerror: null,
      };
      queueMicrotask(() => {
        const fakeDb = {
          objectStoreNames: {
            contains: (name: string) => kvStores.has(name),
          },
          close() {},
          transaction() {
            const tx: MockTransaction = {
              oncomplete: null,
              onerror: null,
              onabort: null,
              error: null,
              objectStore(storeName: string) {
                let map = kvStores.get(storeName);
                if (!map) {
                  map = new Map();
                  kvStores.set(storeName, map);
                }
                const finish = () => queueMicrotask(() => tx.oncomplete?.());
                return {
                  get(key: string) {
                    const r: MockRequest = {
                      result: null,
                      error: null,
                      onupgradeneeded: null,
                      onsuccess: null,
                      onerror: null,
                    };
                    queueMicrotask(() => {
                      r.result = map!.get(key) ?? null;
                      r.onsuccess?.();
                    });
                    return r;
                  },
                  getAll() {
                    const r: MockRequest<unknown[]> = {
                      result: [],
                      error: null,
                      onupgradeneeded: null,
                      onsuccess: null,
                      onerror: null,
                    };
                    queueMicrotask(() => {
                      r.result = Array.from(map!.values());
                      r.onsuccess?.();
                    });
                    return r;
                  },
                  put(val: unknown, key?: string) {
                    const cloned =
                      val instanceof Uint8Array ? new Uint8Array(val) : structuredClone(val);
                    map!.set(String(key ?? ''), cloned);
                    finish();
                    return {};
                  },
                  delete(key: string) {
                    map!.delete(key);
                    finish();
                    return {};
                  },
                  clear() {
                    map!.clear();
                    finish();
                    return {};
                  },
                };
              },
            };
            return tx;
          },
        };
        req.result = fakeDb;
        req.onsuccess?.();
      });
      return req;
    },
  };

  vi.stubGlobal('indexedDB', indexedDbMock);
  vi.stubGlobal('localStorage', {
    getItem: (k: string) => lsMap.get(k) ?? null,
    setItem: (k: string, v: string) => lsMap.set(k, String(v)),
    removeItem: (k: string) => lsMap.delete(k),
    clear: () => lsMap.clear(),
  });
  vi.stubGlobal('window', {
    addEventListener: () => undefined,
    removeEventListener: () => undefined,
  });
}

let tabCounter = 0;

async function bootAdapter() {
  installInMemoryIdb();
  tabCounter += 1;
  const adapter = new WebSqliteAdapter(`collections-tab-${tabCounter}`);
  await adapter.initialize({ lightweightPhotos: true });
  return adapter;
}

const ids = (rows: ReadonlyArray<{ id: string }> | undefined) => (rows ?? []).map((row) => row.id);

afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

describe('settings, species and animals', () => {
  it('round-trips settings, single and batch species, and deletes a profile', async () => {
    const adapter = await bootAdapter();
    const goat = makeSpeciesProfile('Goat');
    const sheep = makeSpeciesProfile('Sheep');
    const initial = await adapter.loadSnapshot({ lightweightPhotos: true });

    await adapter.saveSettings({ ...initial.settings, workspaceName: 'Fox Hollow' });
    await adapter.saveSpeciesProfile(goat);
    await adapter.saveSpeciesProfilesBatch([sheep]);

    const saved = await adapter.loadSnapshot({ lightweightPhotos: true });
    expect(saved.settings.workspaceName).toBe('Fox Hollow');
    expect(ids(saved.speciesProfiles)).toEqual(expect.arrayContaining([goat.id, sheep.id]));

    await adapter.deleteSpeciesProfile(goat.id);
    const afterDelete = await adapter.loadSnapshot({ lightweightPhotos: true });
    expect(ids(afterDelete.speciesProfiles)).not.toContain(goat.id);
    expect(ids(afterDelete.speciesProfiles)).toContain(sheep.id);
  });

  it('round-trips animals, photos and both delete paths', async () => {
    const adapter = await bootAdapter();

    await adapter.saveAnimal(makeAnimal('a-1'));
    await adapter.saveAnimalsBatch([makeAnimal('a-2')]);
    await adapter.saveAnimalPhoto(makePhoto('photo-1'));
    await adapter.saveAnimalPhotosBatch([makePhoto('photo-2', { animalId: 'a-2' })]);

    const saved = await adapter.loadSnapshot({ lightweightPhotos: true });
    expect(ids(saved.animals)).toEqual(expect.arrayContaining(['a-1', 'a-2']));
    expect(ids(saved.animalPhotos)).toEqual(expect.arrayContaining(['photo-1', 'photo-2']));

    expect(await adapter.loadAnimalPhotoDataUrl('photo-2')).toBe(FULL);
    const batch = await adapter.loadAnimalPhotoDataUrlsBatch(['photo-1', 'photo-2']);
    expect(Object.keys(batch).sort()).toEqual(['photo-1', 'photo-2']);

    await adapter.deleteAnimalPhoto('photo-1');
    await adapter.deleteAnimalsBatch(['a-2']);
    const afterDelete = await adapter.loadSnapshot({ lightweightPhotos: true });
    expect(ids(afterDelete.animalPhotos)).not.toContain('photo-1');
    expect(ids(afterDelete.animals)).not.toContain('a-2');
    expect(ids(afterDelete.animals)).toContain('a-1');

    await adapter.deleteAnimal('a-1');
    expect(ids((await adapter.loadSnapshot({ lightweightPhotos: true })).animals)).not.toContain(
      'a-1'
    );
  });
});

describe('breeding, tasks and care logs', () => {
  it('round-trips breedings, tasks and care history', async () => {
    const adapter = await bootAdapter();

    await adapter.saveBreeding(makeBreeding('litter-1'));
    await adapter.saveTask(makeTask('task-1'));
    await adapter.saveTasksBatch([makeTask('task-2')]);
    await adapter.saveCareLog(makeCareLog('log-1'));
    await adapter.saveCareLogsBatch([makeCareLog('log-2')]);

    const saved = await adapter.loadSnapshot({ lightweightPhotos: true });
    expect(ids(saved.breedings)).toContain('litter-1');
    expect(ids(saved.tasks)).toEqual(expect.arrayContaining(['task-1', 'task-2']));
    expect(ids(saved.careLogs)).toEqual(expect.arrayContaining(['log-1', 'log-2']));

    await adapter.deleteBreeding('litter-1');
    await adapter.deleteTask('task-1');
    await adapter.deleteTasksBatch(['task-2']);
    await adapter.deleteCareLog('log-1');

    const afterDelete = await adapter.loadSnapshot({ lightweightPhotos: true });
    expect(ids(afterDelete.breedings)).not.toContain('litter-1');
    expect(ids(afterDelete.tasks)).not.toEqual(expect.arrayContaining(['task-1', 'task-2']));
    expect(ids(afterDelete.careLogs)).not.toContain('log-1');
    expect(ids(afterDelete.careLogs)).toContain('log-2');
  });
});

describe('cages, shows and feed inventory', () => {
  it('trims a trailing space off a cage label before it is stored', async () => {
    const adapter = await bootAdapter();

    await adapter.saveCage({ ...makeCage('cage-trim'), label: 'Hutch R-06   ' });

    const saved = await adapter.loadSnapshot({ lightweightPhotos: true });
    expect(saved.cages.find((c) => c.id === 'cage-trim')?.label).toBe('Hutch R-06');
  });

  it('round-trips cages, shows, feed lots, allocations and tag photos', async () => {
    const adapter = await bootAdapter();

    await adapter.saveCage(makeCage('cage-1'));
    await adapter.saveShow(makeShow('show-1'));
    await adapter.saveFeedBatch(
      makeFeedBatch('batch-1', { tagPhotoDataUrl: FULL, tagPhotoThumbnailDataUrl: THUMB })
    );
    await adapter.saveFeedBatchesBatch([makeFeedBatch('batch-2')]);
    await adapter.saveFeedAllocation(makeAllocation('alloc-1'));

    const saved = await adapter.loadSnapshot({ lightweightPhotos: true });
    expect(ids(saved.cages)).toContain('cage-1');
    expect(ids(saved.shows)).toContain('show-1');
    expect(ids(saved.feedBatches)).toEqual(expect.arrayContaining(['batch-1', 'batch-2']));
    expect(ids(saved.feedAllocations)).toContain('alloc-1');

    expect(await adapter.loadFeedBatchTagPhotoDataUrl('batch-1')).toBe(FULL);
    const tagBatch = await adapter.loadFeedBatchTagPhotoDataUrlsBatch(['batch-1']);
    expect(Object.keys(tagBatch)).toEqual(['batch-1']);

    await adapter.deleteCage('cage-1');
    await adapter.deleteShow('show-1');
    await adapter.deleteFeedBatch('batch-1');
    await adapter.deleteFeedAllocation('alloc-1');

    const afterDelete = await adapter.loadSnapshot({ lightweightPhotos: true });
    expect(ids(afterDelete.cages)).not.toContain('cage-1');
    expect(ids(afterDelete.shows)).not.toContain('show-1');
    expect(ids(afterDelete.feedBatches)).not.toContain('batch-1');
    expect(ids(afterDelete.feedAllocations)).not.toContain('alloc-1');
    expect(ids(afterDelete.feedBatches)).toContain('batch-2');
  });
});

describe('money, processing and youth books', () => {
  it('round-trips ledger entries, processing logs and project books with receipt hydration', async () => {
    const adapter = await bootAdapter();

    await adapter.saveLedgerEntry(makeLedgerEntry('ledger-1'));
    await adapter.saveLedgerEntriesBatch([makeLedgerEntry('ledger-2')]);
    await adapter.saveProcessingLog(makeProcessingLog('processing-1'));
    await adapter.saveProcessingLogsBatch([makeProcessingLog('processing-2')]);
    await adapter.saveYouthProjectBook(makeYouthBook('book-1'));
    await adapter.saveYouthProjectBooksBatch([makeYouthBook('book-2')]);

    const saved = await adapter.loadSnapshot({ lightweightPhotos: true });
    expect(ids(saved.ledgerEntries)).toEqual(expect.arrayContaining(['ledger-1', 'ledger-2']));
    expect(ids(saved.processingLogs)).toEqual(
      expect.arrayContaining(['processing-1', 'processing-2'])
    );
    expect(ids(saved.youthProjectBooks)).toEqual(expect.arrayContaining(['book-1', 'book-2']));

    expect(await adapter.loadLedgerEntryReceiptPhotoDataUrl('ledger-1')).toBe(FULL);
    const receipts = await adapter.loadLedgerEntryReceiptPhotoDataUrlsBatch(['ledger-1']);
    expect(Object.keys(receipts)).toEqual(['ledger-1']);

    await adapter.deleteLedgerEntry('ledger-1');
    await adapter.deleteProcessingLog('processing-1');
    await adapter.deleteYouthProjectBook('book-1');

    const afterDelete = await adapter.loadSnapshot({ lightweightPhotos: true });
    expect(ids(afterDelete.ledgerEntries)).not.toContain('ledger-1');
    expect(ids(afterDelete.processingLogs)).not.toContain('processing-1');
    expect(ids(afterDelete.youthProjectBooks)).not.toContain('book-1');
    expect(ids(afterDelete.ledgerEntries)).toContain('ledger-2');
  });
});

describe('CRM records', () => {
  it('round-trips clients, the waitlist and reservations', async () => {
    const adapter = await bootAdapter();

    await adapter.saveClientContact(makeClient('client-1'));
    await adapter.saveClientContactsBatch([makeClient('client-2')]);
    await adapter.saveWaitlistEntry(makeWaitlist('wait-1'));
    await adapter.saveWaitlistEntriesBatch([makeWaitlist('wait-2')]);
    await adapter.saveAnimalReservation(makeReservation('res-1'));
    await adapter.saveAnimalReservationsBatch([makeReservation('res-2')]);

    const saved = await adapter.loadSnapshot({ lightweightPhotos: true });
    expect(ids(saved.clientContacts)).toEqual(expect.arrayContaining(['client-1', 'client-2']));
    expect(ids(saved.waitlistEntries)).toEqual(expect.arrayContaining(['wait-1', 'wait-2']));
    expect(ids(saved.animalReservations)).toEqual(expect.arrayContaining(['res-1', 'res-2']));

    await adapter.deleteClientContact('client-1');
    await adapter.deleteWaitlistEntry('wait-1');
    await adapter.deleteAnimalReservation('res-1');

    const afterDelete = await adapter.loadSnapshot({ lightweightPhotos: true });
    expect(ids(afterDelete.clientContacts)).not.toContain('client-1');
    expect(ids(afterDelete.waitlistEntries)).not.toContain('wait-1');
    expect(ids(afterDelete.animalReservations)).not.toContain('res-1');
    expect(ids(afterDelete.animalReservations)).toContain('res-2');
  });
});

describe('fiber, mileage and journal', () => {
  it('round-trips wool, mileage and journal rows', async () => {
    const adapter = await bootAdapter();

    await adapter.saveWoolHarvest(makeWool('wool-1'));
    await adapter.saveWoolHarvestsBatch([makeWool('wool-2')]);
    await adapter.saveMileageLog(makeMileage('trip-1'));
    await adapter.saveMileageLogsBatch([makeMileage('trip-2')]);
    await adapter.saveJournalEntry(makeJournal('journal-1'));
    await adapter.saveJournalEntriesBatch([makeJournal('journal-2')]);

    const saved = await adapter.loadSnapshot({ lightweightPhotos: true });
    expect(ids(saved.woolHarvests)).toEqual(expect.arrayContaining(['wool-1', 'wool-2']));
    expect(ids(saved.mileageLogs)).toEqual(expect.arrayContaining(['trip-1', 'trip-2']));
    expect(ids(saved.journalEntries)).toEqual(expect.arrayContaining(['journal-1', 'journal-2']));

    await adapter.deleteWoolHarvest('wool-1');
    await adapter.deleteMileageLog('trip-1');
    await adapter.deleteJournalEntry('journal-1');

    const afterDelete = await adapter.loadSnapshot({ lightweightPhotos: true });
    expect(ids(afterDelete.woolHarvests)).not.toContain('wool-1');
    expect(ids(afterDelete.mileageLogs)).not.toContain('trip-1');
    expect(ids(afterDelete.journalEntries)).not.toContain('journal-1');
    expect(ids(afterDelete.journalEntries)).toContain('journal-2');
  });
});

describe("the judge's notebook tables", () => {
  it('round-trips clubs, assignments and expenses', async () => {
    const adapter = await bootAdapter();

    await adapter.saveJudgeClub(makeJudgeClub('club-1'));
    await adapter.saveJudgeClubsBatch([makeJudgeClub('club-2')]);
    await adapter.saveJudgeAssignment(makeJudgeAssignment('judge-1'));
    await adapter.saveJudgeAssignmentsBatch([makeJudgeAssignment('judge-2')]);
    await adapter.saveJudgeExpense(makeJudgeExpense('expense-1'));
    await adapter.saveJudgeExpensesBatch([makeJudgeExpense('expense-2')]);

    const saved = await adapter.loadSnapshot({ lightweightPhotos: true });
    expect(ids(saved.judgeClubs)).toEqual(expect.arrayContaining(['club-1', 'club-2']));
    expect(ids(saved.judgeAssignments)).toEqual(expect.arrayContaining(['judge-1', 'judge-2']));
    expect(ids(saved.judgeExpenses)).toEqual(expect.arrayContaining(['expense-1', 'expense-2']));

    await adapter.deleteJudgeClub('club-1');
    await adapter.deleteJudgeAssignment('judge-1');
    await adapter.deleteJudgeExpense('expense-1');

    const afterDelete = await adapter.loadSnapshot({ lightweightPhotos: true });
    expect(ids(afterDelete.judgeClubs)).not.toContain('club-1');
    expect(ids(afterDelete.judgeAssignments)).not.toContain('judge-1');
    expect(ids(afterDelete.judgeExpenses)).not.toContain('expense-1');
    expect(ids(afterDelete.judgeExpenses)).toContain('expense-2');
  });
});

describe('whole-snapshot replace and raw SQLite bytes', () => {
  it('replaces the snapshot in one write', async () => {
    const adapter = await bootAdapter();
    const replacement: WorkspaceSnapshot = makeEmptySnapshot({
      animals: [makeAnimal('replacement-1')],
      tasks: [makeTask('replacement-task')],
    });

    await adapter.replaceSnapshot(replacement);

    const saved = await adapter.loadSnapshot({ lightweightPhotos: true });
    expect(ids(saved.animals)).toContain('replacement-1');
    expect(ids(saved.tasks)).toContain('replacement-task');
  });

  it('exports a real SQLite file, inspects it and imports it into a second adapter', async () => {
    const adapter = await bootAdapter();
    await adapter.saveAnimalsBatch([makeAnimal('raw-1'), makeAnimal('raw-2')]);

    const bytes = await adapter.exportRawSqliteBytes();
    expect(bytes).toBeInstanceOf(Uint8Array);
    expect(String.fromCharCode(...bytes!.slice(0, 5))).toBe('SQLit');

    const inspected = await adapter.inspectRawSqliteBytes(bytes!, { lightweightPhotos: true });
    expect(ids(inspected.animals)).toEqual(expect.arrayContaining(['raw-1', 'raw-2']));

    const second = new WebSqliteAdapter('collections-tab-imported');
    const imported = await second.importRawSqliteBytes(bytes!, { lightweightPhotos: true });
    expect(ids(imported.animals)).toEqual(expect.arrayContaining(['raw-1', 'raw-2']));
    expect(ids((await second.loadSnapshot({ lightweightPhotos: true })).animals)).toEqual(
      expect.arrayContaining(['raw-1', 'raw-2'])
    );
  });

  it('exposes the epoch and recovery accessors a fresh adapter starts with', async () => {
    const adapter = await bootAdapter();

    expect(adapter.isEphemeralMode()).toBe(false);
    expect(typeof adapter.getLoadedEpoch()).toBe('number');
    expect(adapter.getWipedRecoveryContext()).toBeNull();
    expect(adapter.getCorruptionRecoveryNotice()).toBeNull();
  });

  // The release question: does a finished setup survive a reload? Two adapters share one database
  // here, the same way two page loads share one file on disk.
  it('keeps the finished-setup stamp after the database is closed and opened again', async () => {
    installInMemoryIdb();
    const first = new WebSqliteAdapter('setup-stamp-write');
    await first.initialize({ lightweightPhotos: true });
    const base = await first.loadSnapshot({ lightweightPhotos: true });
    const stamp = '2026-12-12T10:00:00.000Z';

    await first.replaceSnapshot({
      ...base,
      settings: { ...base.settings, setupCompletedAt: stamp, workspaceName: 'Willow Bend' },
    });

    const second = new WebSqliteAdapter('setup-stamp-read');
    await second.initialize({ lightweightPhotos: true });
    const reread = await second.loadSnapshot({ lightweightPhotos: true });
    console.log('setupCompletedAt stored as', JSON.stringify(reread.settings.setupCompletedAt));

    expect(reread.settings.workspaceName).toBe('Willow Bend');
    expect(reread.settings.setupCompletedAt).toBe(stamp);
  });
});

describe('pedigree graph queries', () => {
  it('answers an empty or blank root list without touching the database', async () => {
    const adapter = await bootAdapter();

    await expect(adapter.queryPedigreeNeighborhood([], 3)).resolves.toEqual([]);
    await expect(adapter.queryPedigreeNeighborhood(['', '   '], 3)).resolves.toEqual([]);
    await expect(adapter.queryPedigreeBranchAncestorsExist([])).resolves.toEqual({});
    await expect(adapter.queryPedigreeBranchAncestorsExist(['', ' '])).resolves.toEqual({});
  });

  it('walks one generation at a time, dedupes a shared grandparent and drops dangling links', async () => {
    const adapter = await bootAdapter();
    await adapter.replaceSnapshot(
      makeEmptySnapshot({
        animals: [
          makeAnimal('child', { sireId: 'sire', damId: 'dam' }),
          makeAnimal('sire', { sireId: 'grandsire', damId: 'missing-dam' }),
          makeAnimal('dam', { sireId: 'grandsire' }),
          makeAnimal('grandsire'),
          makeAnimal('unrelated'),
        ],
      })
    );

    await expect(adapter.queryPedigreeNeighborhood(['child'], 0)).resolves.toMatchObject([
      { id: 'child' },
    ]);
    const oneLevel = ids(await adapter.queryPedigreeNeighborhood(['child'], 1));
    expect([...oneLevel].sort()).toEqual(['child', 'dam', 'sire']);

    const twoLevels = ids(await adapter.queryPedigreeNeighborhood(['child'], 2));
    expect([...twoLevels].sort()).toEqual(['child', 'dam', 'grandsire', 'sire']);
    expect(twoLevels.filter((id) => id === 'grandsire')).toHaveLength(1);
    expect(twoLevels).not.toContain('unrelated');
    // A parent that was sold off with no record left is simply absent, not an error.
    expect(twoLevels).not.toContain('missing-dam');
  });

  it('terminates on a parent cycle and clamps an oversized depth to eight generations', async () => {
    const adapter = await bootAdapter();
    const chain = Array.from({ length: 12 }, (_, index) =>
      index === 11 ? makeAnimal('link-11') : makeAnimal(`link-${index}`, { sireId: `link-${index + 1}` })
    );
    // The oldest link points back at the youngest: a corrupt pedigree must not loop forever.
    chain[11] = makeAnimal('link-11', { sireId: 'link-0' });
    await adapter.replaceSnapshot(makeEmptySnapshot({ animals: chain }));

    const clamped = ids(await adapter.queryPedigreeNeighborhood(['link-0'], 99));
    expect(clamped).toHaveLength(9);
    expect(new Set(clamped)).toEqual(
      new Set(Array.from({ length: 9 }, (_, index) => `link-${index}`))
    );

    const belowZero = ids(await adapter.queryPedigreeNeighborhood(['link-0'], -4));
    expect(belowZero).toEqual(['link-0']);
  });

  it('fetches roots in batches of sixty-four and refuses to grow past the record cap', async () => {
    const adapter = await bootAdapter();
    const many = Array.from({ length: 130 }, (_, index) => makeAnimal(`root-${index}`));
    await adapter.saveAnimalsBatch(many);

    const roots = ids(await adapter.queryPedigreeNeighborhood(many.map((row) => row.id), 1));
    expect(roots).toHaveLength(130);

    const crowd = Array.from({ length: 520 }, (_, index) => makeAnimal(`crowd-${index}`));
    await adapter.saveAnimalsBatch(crowd);
    const capped = ids(await adapter.queryPedigreeNeighborhood(crowd.map((row) => row.id), 0));
    // A runaway pedigree request stops at 512 animals instead of freezing the tab.
    expect(capped).toHaveLength(512);
  });

  it('reports a parent only when the parent really exists, or the branch is archived', async () => {
    const adapter = await bootAdapter();
    await adapter.replaceSnapshot(
      makeEmptySnapshot({
        animals: [
          makeAnimal('with-sire', { sireId: 'present-sire' }),
          makeAnimal('present-sire'),
          makeAnimal('with-dam', { damId: 'present-sire' }),
          makeAnimal('with-missing', { sireId: 'gone', damId: 'gone-too' }),
          makeAnimal('archived', { offloadedArchiveKey: 'opfs/archive/archived.json' }),
          makeAnimal('loner'),
        ],
      })
    );

    const answers = await adapter.queryPedigreeBranchAncestorsExist([
      'with-sire',
      'with-dam',
      'with-missing',
      'archived',
      'loner',
      'never-saved',
    ]);

    expect(answers).toEqual({
      'with-sire': true,
      'with-dam': true,
      'with-missing': false,
      archived: true,
      loner: false,
    });
    // An id that is not in the database at all has no answer to give.
    expect(answers).not.toHaveProperty('never-saved');
  });

  it('checks more than sixty-four distinct candidate parents in one request', async () => {
    const adapter = await bootAdapter();
    const parents = Array.from({ length: 70 }, (_, index) => makeAnimal(`p-${index}`));
    const kids = Array.from({ length: 70 }, (_, index) =>
      makeAnimal(`k-${index}`, { sireId: `p-${index}` })
    );
    await adapter.saveAnimalsBatch([...parents, ...kids]);

    const answers = await adapter.queryPedigreeBranchAncestorsExist(kids.map((row) => row.id));

    expect(Object.keys(answers)).toHaveLength(70);
    expect(Object.values(answers).every(Boolean)).toBe(true);
  });
});
