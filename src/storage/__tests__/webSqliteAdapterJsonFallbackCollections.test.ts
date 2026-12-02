/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: When SQLite cannot start, the workspace lives as one JSON snapshot for the
 * session. This suite proves every collection — cages, breedings, tasks, shows, feed, money, youth,
 * clients, wool, mileage, journal and judging — still saves, batches, deletes and reads photos there,
 * so a failed engine degrades the app instead of losing a whole area of the herd.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * The `db === null` half of every `WebSqliteAdapter` collection method. The collection suite runs
 * the same rows through real sql.js; here `sql.js` refuses to load, so each method's fallback closure
 * writes into `fallbackSnapshot` and the assertions read it back through `loadSnapshot`. Covers the
 * single/batch writers, every delete, the feed-tag and ledger-receipt photo readers, the pedigree
 * walkers and `replaceSnapshot` on the fallback store.
 */

import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

vi.mock('sql.js', () => ({
  default: () => Promise.reject(new Error('sql.js refused to initialise in this session')),
}));

import { makeAnimal, makeEmptySnapshot, makeSpeciesProfile } from '../../domain/__tests__/testFixtures';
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

const TS = '2026-06-01T12:00:00.000Z';

async function boot(tabId: string) {
  const adapter = new WebSqliteAdapter(tabId);
  await adapter.initialize({ lightweightPhotos: true });
  return adapter;
}

beforeEach(() => {
  vi.stubGlobal('indexedDB', undefined);
});

afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

describe('JSON fallback collection writes', () => {
  it('saves, batches and deletes every collection row on the in-memory snapshot', async () => {
    const adapter = await boot('fallback-collections');
    expect(adapter.isEphemeralMode()).toBe(true);

    await adapter.saveCage(makeCage('cage-1'));
    await adapter.saveBreeding(makeBreeding('breeding-1'));
    await adapter.saveTask(makeTask('task-1'));
    await adapter.saveTasksBatch([makeTask('task-2')]);
    await adapter.saveCareLog(makeCareLog('log-1'));
    await adapter.saveCareLogsBatch([makeCareLog('log-2')]);
    await adapter.saveShow(makeShow('show-1'));
    await adapter.saveFeedBatch(makeFeedBatch('batch-1'));
    await adapter.saveFeedBatchesBatch([makeFeedBatch('batch-2')]);
    await adapter.saveFeedAllocation(makeAllocation('alloc-1'));
    await adapter.saveLedgerEntry(makeLedgerEntry('ledger-1'));
    await adapter.saveProcessingLog(makeProcessingLog('processing-1'));
    await adapter.saveProcessingLogsBatch([makeProcessingLog('processing-2')]);
    await adapter.saveYouthProjectBook(makeYouthBook('book-1'));
    await adapter.saveYouthProjectBooksBatch([makeYouthBook('book-2')]);
    await adapter.saveClientContact(makeClient('client-1'));
    await adapter.saveClientContactsBatch([makeClient('client-2')]);
    await adapter.saveWaitlistEntry(makeWaitlist('wait-1'));
    await adapter.saveAnimalReservation(makeReservation('res-1'));
    await adapter.saveWoolHarvest(makeWool('wool-1'));
    await adapter.saveMileageLog(makeMileage('mileage-1'));
    await adapter.saveJournalEntry(makeJournal('journal-1'));
    await adapter.saveJudgeClub(makeJudgeClub('club-1'));
    await adapter.saveJudgeAssignment(makeJudgeAssignment('assignment-1'));
    await adapter.saveJudgeExpense(makeJudgeExpense('expense-1'));

    const saved = await adapter.loadSnapshot({ lightweightPhotos: true });
    const ids = (rows?: ReadonlyArray<{ id: string }>) => (rows ?? []).map((row) => row.id);
    expect(ids(saved.cages)).toContain('cage-1');
    expect(ids(saved.breedings)).toContain('breeding-1');
    expect(ids(saved.tasks)).toEqual(expect.arrayContaining(['task-1', 'task-2']));
    expect(ids(saved.careLogs)).toEqual(expect.arrayContaining(['log-1', 'log-2']));
    expect(ids(saved.shows)).toContain('show-1');
    expect(ids(saved.feedBatches)).toEqual(expect.arrayContaining(['batch-1', 'batch-2']));
    expect(ids(saved.feedAllocations)).toContain('alloc-1');
    expect(ids(saved.ledgerEntries)).toContain('ledger-1');
    expect(ids(saved.processingLogs)).toEqual(
      expect.arrayContaining(['processing-1', 'processing-2'])
    );
    expect(ids(saved.youthProjectBooks)).toEqual(expect.arrayContaining(['book-1', 'book-2']));
    expect(ids(saved.clientContacts)).toEqual(expect.arrayContaining(['client-1', 'client-2']));
    expect(ids(saved.waitlistEntries)).toContain('wait-1');
    expect(ids(saved.animalReservations)).toContain('res-1');
    expect(ids(saved.woolHarvests)).toContain('wool-1');
    expect(ids(saved.mileageLogs)).toContain('mileage-1');
    expect(ids(saved.journalEntries)).toContain('journal-1');
    expect(ids(saved.judgeClubs)).toContain('club-1');
    expect(ids(saved.judgeAssignments)).toContain('assignment-1');
    expect(ids(saved.judgeExpenses)).toContain('expense-1');

    await adapter.deleteCage('cage-1');
    await adapter.deleteBreeding('breeding-1');
    await adapter.deleteTask('task-1');
    await adapter.deleteTasksBatch(['task-2']);
    await adapter.deleteCareLog('log-1');
    await adapter.deleteShow('show-1');
    await adapter.deleteFeedBatch('batch-1');
    await adapter.deleteFeedAllocation('alloc-1');
    await adapter.deleteLedgerEntry('ledger-1');
    await adapter.deleteProcessingLog('processing-1');
    await adapter.deleteYouthProjectBook('book-1');
    await adapter.deleteClientContact('client-1');
    await adapter.deleteWaitlistEntry('wait-1');
    await adapter.deleteAnimalReservation('res-1');
    await adapter.deleteWoolHarvest('wool-1');
    await adapter.deleteMileageLog('mileage-1');
    await adapter.deleteJournalEntry('journal-1');
    await adapter.deleteJudgeClub('club-1');
    await adapter.deleteJudgeAssignment('assignment-1');
    await adapter.deleteJudgeExpense('expense-1');

    const deleted = await adapter.loadSnapshot({ lightweightPhotos: true });
    expect(ids(deleted.cages)).not.toContain('cage-1');
    expect(ids(deleted.breedings)).not.toContain('breeding-1');
    expect(ids(deleted.tasks)).not.toContain('task-1');
    expect(ids(deleted.tasks)).not.toContain('task-2');
    expect(ids(deleted.careLogs)).not.toContain('log-1');
    expect(ids(deleted.shows)).not.toContain('show-1');
    expect(ids(deleted.feedBatches)).not.toContain('batch-1');
    expect(ids(deleted.feedAllocations)).not.toContain('alloc-1');
    expect(ids(deleted.ledgerEntries)).not.toContain('ledger-1');
    expect(ids(deleted.processingLogs)).not.toContain('processing-1');
    expect(ids(deleted.youthProjectBooks)).not.toContain('book-1');
    expect(ids(deleted.clientContacts)).not.toContain('client-1');
    expect(ids(deleted.waitlistEntries)).not.toContain('wait-1');
    expect(ids(deleted.animalReservations)).not.toContain('res-1');
    expect(ids(deleted.woolHarvests)).not.toContain('wool-1');
    expect(ids(deleted.mileageLogs)).not.toContain('mileage-1');
    expect(ids(deleted.journalEntries)).not.toContain('journal-1');
    expect(ids(deleted.judgeClubs)).not.toContain('club-1');
    expect(ids(deleted.judgeAssignments)).not.toContain('assignment-1');
    expect(ids(deleted.judgeExpenses)).not.toContain('expense-1');
  });

  it('saves settings and species profiles, sorts them and deletes one on the fallback store', async () => {
    const adapter = await boot('fallback-settings');
    const goat = makeSpeciesProfile('Goat');
    const rabbit = makeSpeciesProfile('Rabbit');
    const settings = makeEmptySnapshot().settings;

    await adapter.saveSettings(settings);
    await adapter.saveSpeciesProfile(goat);
    await adapter.saveSpeciesProfilesBatch([rabbit]);

    const saved = await adapter.loadSnapshot({ lightweightPhotos: true });
    expect(saved.settings).toEqual(settings);
    expect(saved.speciesProfiles.map((profile) => profile.name)).toEqual(
      expect.arrayContaining(['Goat', 'Rabbit'])
    );

    await adapter.deleteSpeciesProfile(goat.id);
    const deleted = await adapter.loadSnapshot({ lightweightPhotos: true });
    expect(deleted.speciesProfiles.map((profile) => profile.id)).not.toContain(goat.id);
  });

  it('reads feed-tag and ledger-receipt photos from the fallback snapshot', async () => {
    const adapter = await boot('fallback-receipts');
    await adapter.saveFeedBatch(
      makeFeedBatch('batch-tag', {
        tagPhotoDataUrl: FULL,
        tagPhotoThumbnailDataUrl: THUMB,
      })
    );
    await adapter.saveLedgerEntry(makeLedgerEntry('ledger-receipt'));

    await expect(adapter.loadFeedBatchTagPhotoDataUrl('batch-tag')).resolves.toBe(FULL);
    await expect(adapter.loadFeedBatchTagPhotoDataUrlsBatch(['batch-tag'])).resolves.toEqual({
      'batch-tag': FULL,
    });
    await expect(adapter.loadLedgerEntryReceiptPhotoDataUrl('ledger-receipt')).resolves.toBe(FULL);
    await expect(
      adapter.loadLedgerEntryReceiptPhotoDataUrlsBatch(['ledger-receipt'])
    ).resolves.toEqual({ 'ledger-receipt': FULL });
    await expect(adapter.loadFeedBatchTagPhotoDataUrl('missing')).resolves.toBeNull();
    await expect(adapter.loadLedgerEntryReceiptPhotoDataUrl('missing')).resolves.toBeNull();
  });

  it('walks the pedigree and reports ancestor existence from the fallback snapshot', async () => {
    const adapter = await boot('fallback-pedigree');
    const sire = makeAnimal('a-sire', { name: 'Sire' });
    const dam = makeAnimal('a-dam', { name: 'Dam' });
    const child = makeAnimal('a-child', { name: 'Child', sireId: 'a-sire', damId: 'a-dam' });
    const orphan = makeAnimal('a-orphan', { name: 'Orphan', sireId: 'a-missing', damId: '' });
    const archived = makeAnimal('a-archived', { name: 'Archived', offloadedArchiveKey: 'key-1' });
    for (const animal of [sire, dam, child, orphan, archived]) await adapter.saveAnimal(animal);

    const neighborhood = await adapter.queryPedigreeNeighborhood(['a-child'], 2);
    expect(neighborhood.map((animal) => animal.id)).toEqual(
      expect.arrayContaining(['a-child', 'a-sire', 'a-dam'])
    );
    await expect(adapter.queryPedigreeNeighborhood([], 2)).resolves.toEqual([]);

    await expect(
      adapter.queryPedigreeBranchAncestorsExist(['a-child', 'a-orphan', 'a-archived', 'a-gone'])
    ).resolves.toEqual({
      'a-child': true,
      'a-orphan': false,
      'a-archived': true,
      'a-gone': false,
    });
    await expect(adapter.queryPedigreeBranchAncestorsExist([])).resolves.toEqual({});
  });

  it('replaces the whole fallback snapshot and reloads it', async () => {
    const adapter = await boot('fallback-replace');
    const replacement = makeEmptySnapshot({
      animals: [makeAnimal('a-new', { name: 'New Doe' })],
      cages: [makeCage('cage-new')],
    });

    await adapter.replaceSnapshot(replacement);

    const loaded = await adapter.loadSnapshot({ lightweightPhotos: true });
    expect(loaded.animals.map((animal) => animal.id)).toEqual(['a-new']);
    expect(loaded.cages.map((cage) => cage.id)).toEqual(['cage-new']);
    expect(loaded.settings).toEqual(replacement.settings);
    expect(TS).toBeDefined();
  });
});
