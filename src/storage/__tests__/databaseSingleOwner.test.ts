/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Two checks that the database has one owner. The first saves a small herd,
 * wipes the app, imports the saved file back, and asks for the same rows. The second writes a
 * Storage Stress set next to two keeper rows, clears the marked rows, and asks two readers for the
 * same answer while the keeper's rows are still there.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Single-owner suite for `src/storage/databaseStore.ts` as the app reaches it, through
 * `WebSqliteAdapter` and the stress writer. Deterministic: no timers, no network, no real OPFS.
 *
 * The IndexedDB stand-in below is copied from `webSqliteAdapterInternals.test.ts` so this suite
 * needs no shared harness file. The module under test is never mocked; only the browser surfaces
 * it needs (`indexedDB`, `localStorage`, `window`) are stubbed. With no OPFS in the test runtime
 * the store resolves the `indexeddb` lane, which is the same interface the OPFS lane serves.
 */

import path from 'node:path';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { installInMemoryIdb } from './support/inMemoryIdb';
import type { BreedingRecord } from '../../domain/models';
import { makeAnimal, makeSpeciesProfile } from '../../domain/__tests__/testFixtures';
import {
  buildStorageStressDataset,
  isEmptyStorageStressSelection,
  selectStorageStressIds,
  STRESS_SPECIES,
} from '../../domain/storageStress';
import { removeStressRun, writeStressRun } from '../../app/storageStressRun';
import {
  getDatabaseLane,
  readDatabaseBytes,
  resetDatabaseStoreForTests,
} from '../databaseStore';
import { WebSqliteAdapter } from '../webSqliteAdapter';

vi.mock('sql.js/dist/sql-wasm.wasm?url', () => ({
  default: path.resolve(process.cwd(), 'node_modules/sql.js/dist/sql-wasm.wasm'),
}));


/** One keeper litter row, so Clear has a row outside the marker to leave alone. */
function makeKeeperBreeding(id: string): BreedingRecord {
  return {
    id,
    species: 'Rabbit',
    sireId: 'keeper-a1',
    damId: 'keeper-a2',
    sireName: 'Keeper Buck',
    damName: 'Keeper Doe',
    bredDateIso: '2026-02-01',
    expectedDueDateIso: '2026-03-04',
    actualBirthDateIso: '2026-03-05',
    projectedCoiPercent: 0,
    liveCount: 4,
    stillbornCount: 0,
    fosteredCount: 0,
    weanedCount: 4,
    offspringCreated: false,
    status: 'Weaned',
    litterWeightMilestones: [],
    notes: 'keeper row',
    createdAt: '2026-02-01T00:00:00.000Z',
    updatedAt: '2026-02-01T00:00:00.000Z',
  };
}

/** The fields a round trip must bring back untouched. */
function animalRowsForComparison(rows: ReadonlyArray<{ id: string; name: string; tattoo: string; notes?: string }>) {
  return rows
    .map((row) => ({ id: row.id, name: row.name, tattoo: row.tattoo, notes: row.notes ?? '' }))
    .sort((left, right) => left.id.localeCompare(right.id));
}

beforeEach(() => {
  resetDatabaseStoreForTests();
});

afterEach(() => {
  vi.unstubAllGlobals();
});

describe('one database owner', () => {
  it('gives back identical rows after export, wipe and import', async () => {
    installInMemoryIdb();
    const adapter = new WebSqliteAdapter('one-owner-round-trip');
    await adapter.initialize({ initialSeed: 'empty' });

    await adapter.saveSpeciesProfile(makeSpeciesProfile('Rabbit'));
    await adapter.saveAnimalsBatch([
      makeAnimal('keep-1', { name: 'Clover', notes: 'first keeper row' }),
      makeAnimal('keep-2', { name: 'Birch', notes: 'second keeper row' }),
      makeAnimal('keep-3', { name: 'Hazel' }),
    ]);

    const before = await adapter.loadSnapshot({ lightweightPhotos: true });
    const beforeRows = animalRowsForComparison(before.animals);
    expect(beforeRows).toHaveLength(3);

    // The one owner holds the image the app just saved. The test lane has no OPFS, so this is the
    // IndexedDB lane, read back through the same function the OPFS lane uses.
    expect(getDatabaseLane()).not.toBeNull();
    const savedBytes = await readDatabaseBytes();
    expect(savedBytes).not.toBeNull();
    expect(savedBytes!.byteLength).toBeGreaterThan(0);

    const exported = await adapter.exportRawSqliteBytes();
    expect(exported).not.toBeNull();
    expect(exported!.byteLength).toBeGreaterThan(0);

    // The explicit wipe: the keeper asked for it, and it clears only the database.
    await adapter.rebuildCleanDatabase({ initialSeed: 'empty' });
    const wiped = await adapter.loadSnapshot({ lightweightPhotos: true });
    expect(wiped.animals).toHaveLength(0);

    await adapter.importRawSqliteBytes(exported!);
    const after = await adapter.loadSnapshot({ lightweightPhotos: true });
    expect(animalRowsForComparison(after.animals)).toEqual(beforeRows);
  });

  it('removes exactly the stress rows and two readers agree on the count afterwards', async () => {
    installInMemoryIdb();
    const adapter = new WebSqliteAdapter('one-owner-stress');
    await adapter.initialize({ initialSeed: 'empty' });

    // Two keeper rows, one of them in the same species the tool writes into: neither may go.
    const keeperAnimals = [
      makeAnimal('keeper-a1', { name: 'Keeper Buck', notes: 'keeper row' }),
      makeAnimal('keeper-a2', { name: 'Keeper Doe', species: STRESS_SPECIES, notes: 'keeper row' }),
    ];
    const keeperBreeding = makeKeeperBreeding('keeper-b1');
    await adapter.saveAnimalsBatch(keeperAnimals);
    await adapter.saveBreeding(keeperBreeding);

    const dataset = buildStorageStressDataset('small');
    expect(dataset).not.toBeNull();
    const written = await writeStressRun(adapter, dataset!);
    const expectedRows =
      dataset!.animals.length + dataset!.breedings.length + dataset!.photos.length + 1;
    expect(written).toBe(expectedRows);

    const firstReader = await adapter.loadSnapshot({ lightweightPhotos: true });
    const marked = selectStorageStressIds(firstReader);
    expect(marked.animalIds).toHaveLength(dataset!.animals.length);
    expect(marked.breedingIds).toHaveLength(dataset!.breedings.length);
    expect(marked.photoIds).toHaveLength(dataset!.photos.length);
    expect(marked.profileIds).toHaveLength(1);
    expect(isEmptyStorageStressSelection(marked)).toBe(false);

    const removed = await removeStressRun(adapter, marked);
    expect(removed).toBe(expectedRows);

    // Two independent readers, no reload of the app: they must see the same rows as each other.
    const readerOne = await adapter.loadSnapshot({ lightweightPhotos: true });
    const readerTwo = await adapter.loadSnapshot({ lightweightPhotos: true });
    expect(isEmptyStorageStressSelection(selectStorageStressIds(readerOne))).toBe(true);
    expect(isEmptyStorageStressSelection(selectStorageStressIds(readerTwo))).toBe(true);
    expect(readerOne.animals.map((row) => row.id).sort()).toEqual(
      readerTwo.animals.map((row) => row.id).sort()
    );

    // Exactly the two keeper rows are left, unchanged.
    expect(readerOne.animals.map((row) => row.id).sort()).toEqual(['keeper-a1', 'keeper-a2']);
    expect(readerOne.animals.find((row) => row.id === 'keeper-a1')?.name).toBe('Keeper Buck');
    expect(readerOne.animals.find((row) => row.id === 'keeper-a1')?.notes).toBe('keeper row');
    expect(readerOne.breedings.map((row) => row.id)).toEqual(['keeper-b1']);
    // `toMatchObject`: the row mapper fills newer columns the keeper never set (fees, ultrasound),
    // and those defaults must not hide a changed keeper value.
    expect(readerOne.breedings[0]).toMatchObject(keeperBreeding);
    expect(readerOne.animalPhotos ?? []).toHaveLength(0);
  });
});
