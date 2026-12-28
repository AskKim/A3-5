/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Breedings, chores, care logs and their cascade deletes must write the same
 * rows in one transaction (or in the memory fallback) so no orphan task or photo is left behind.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Batch deletes and paired saves of `src/storage/webSqliteEntityWrites.ts` against real sql.js in
 * memory and against the fallback snapshot, including the empty-list no-ops and cascade rules.
 */

import path from 'node:path';
import initSqlJs, { type Database, type SqlJsStatic } from 'sql.js';
import { beforeAll, describe, expect, it, vi } from 'vitest';

vi.mock('sql.js/dist/sql-wasm.wasm?url', () => ({
  default: path.resolve(process.cwd(), 'node_modules/sql.js/dist/sql-wasm.wasm'),
}));

import { makeAnimal, makeEmptySnapshot } from '../../domain/__tests__/testFixtures';
import type { WorkspaceSnapshot } from '../../domain/models';
import { PEDIGREE_SQLITE_SCHEMA } from '../sqliteSchema';
import { WebSqliteEntityWrites } from '../webSqliteEntityWrites';
import {
  makeBreeding,
  makeCareLog,
  makePhoto,
  makeReservation,
  makeTask,
  makeWool,
} from './support/collectionFixtures';

class TestHost extends WebSqliteEntityWrites {
  public db: Database | null = null;
  public fallbackSnapshot: WorkspaceSnapshot | null = null;
  public reasons: string[] = [];

  protected async withLockedWrite(reason: string, mutate: () => void): Promise<void> {
    this.reasons.push(reason);
    mutate();
  }

  protected async restoreDbFromDisk(): Promise<void> {
    // No disk in this host; rollback behavior is covered at the adapter.
  }
}

let SQL: SqlJsStatic;

beforeAll(async () => {
  SQL = await initSqlJs({
    locateFile: (file: string) => path.resolve(process.cwd(), 'node_modules/sql.js/dist', file),
  });
});

function hostDb(): TestHost {
  const host = new TestHost();
  const db = new SQL.Database();
  db.exec(PEDIGREE_SQLITE_SCHEMA);
  host.db = db;
  return host;
}

function hostFallback(): TestHost {
  const host = new TestHost();
  host.fallbackSnapshot = makeEmptySnapshot({ animals: [], animalPhotos: [] });
  return host;
}

function count(host: TestHost, table: string): number {
  const result = host.db!.exec(`SELECT COUNT(*) FROM ${table}`);
  return Number(result[0].values[0][0]);
}

describe('deleteAnimalsBatch and deleteAnimalPhotosBatch', () => {
  it('ignores an empty animal id list with no write', async () => {
    const host = hostFallback();
    await host.deleteAnimalsBatch([]);
    expect(host.reasons).toEqual([]);
    expect(host.fallbackSnapshot!.animals).toEqual([]);
  });

  it('cascades animal batch delete through photos, care logs, wool and reservations in SQLite', async () => {
    const host = hostDb();
    await host.saveAnimalsBatch([makeAnimal('a1'), makeAnimal('a2')]);
    await host.saveAnimalPhoto(makePhoto('p1', { animalId: 'a1' }));
    await host.saveAnimalPhoto(makePhoto('p2', { animalId: 'a2' }));
    await host.saveCareLog({ ...makeCareLog('c1'), animalId: 'a1' });
    await host.saveWoolHarvest({ ...makeWool('w1'), animalId: 'a1' });
    await host.saveAnimalReservation({ ...makeReservation('r1'), animalId: 'a1' });

    await host.deleteAnimalsBatch(['a1']);

    expect(count(host, 'animals')).toBe(1);
    expect(count(host, 'animal_photos')).toBe(1);
    expect(count(host, 'care_logs')).toBe(0);
    expect(count(host, 'wool_harvests')).toBe(0);
    expect(count(host, 'animal_reservations')).toBe(0);
    expect(host.reasons.at(-1)).toBe('deleteAnimalsBatch');
  });

  it('cascades animal batch delete through every fallback collection', async () => {
    const host = hostFallback();
    const snap = host.fallbackSnapshot!;
    snap.animals = [makeAnimal('a1'), makeAnimal('a2')];
    snap.animalPhotos = [makePhoto('p1', { animalId: 'a1' }), makePhoto('p2', { animalId: 'a2' })];
    snap.careLogs = [{ ...makeCareLog('c1'), animalId: 'a1' }, { ...makeCareLog('c2'), animalId: 'a2' }];
    snap.woolHarvests = [{ ...makeWool('w1'), animalId: 'a1' }, { ...makeWool('w2'), animalId: 'a2' }];
    snap.animalReservations = [
      { ...makeReservation('r1'), animalId: 'a1' },
      { ...makeReservation('r2'), animalId: 'a2' },
    ];

    await host.deleteAnimalsBatch(['a1']);

    expect(snap.animals.map((a) => a.id)).toEqual(['a2']);
    expect(snap.animalPhotos!.map((p) => p.id)).toEqual(['p2']);
    expect(snap.careLogs.map((c) => c.id)).toEqual(['c2']);
    expect(snap.woolHarvests!.map((w) => w.id)).toEqual(['w2']);
    expect(snap.animalReservations!.map((r) => r.id)).toEqual(['r2']);
  });

  it('deletes only the marked photos in SQLite and in the fallback snapshot', async () => {
    const dbHost = hostDb();
    await dbHost.saveAnimalPhoto(makePhoto('p1', { animalId: 'a1' }));
    await dbHost.saveAnimalPhoto(makePhoto('p2', { animalId: 'a1' }));
    await dbHost.deleteAnimalPhotosBatch([]);
    expect(count(dbHost, 'animal_photos')).toBe(2);
    await dbHost.deleteAnimalPhotosBatch(['p1']);
    expect(count(dbHost, 'animal_photos')).toBe(1);

    const host = hostFallback();
    host.fallbackSnapshot!.animalPhotos = [
      makePhoto('p1', { animalId: 'a1' }),
      makePhoto('p2', { animalId: 'a1' }),
    ];
    await host.deleteAnimalPhotosBatch([]);
    expect(host.fallbackSnapshot!.animalPhotos).toHaveLength(2);
    await host.deleteAnimalPhotosBatch(['p2']);
    expect(host.fallbackSnapshot!.animalPhotos!.map((p) => p.id)).toEqual(['p1']);
    expect(host.reasons).toContain('deleteAnimalPhotosBatch');
  });
});

describe('saveBreedingWithTasks and saveCareLogWithAnimal', () => {
  it('saves a breeding with new parents and chores in one SQLite transaction', async () => {
    const host = hostDb();
    const breeding = makeBreeding('litter-1');
    await host.saveBreedingWithTasks(
      breeding,
      [makeAnimal('sire'), makeAnimal('dam')],
      [{ ...makeTask('t1'), linkedBreedingId: 'litter-1' }]
    );

    expect(count(host, 'animals')).toBe(2);
    expect(count(host, 'breedings')).toBe(1);
    expect(count(host, 'workspace_tasks')).toBe(1);
    expect(host.reasons).toEqual(['saveBreedingWithTasks']);
  });

  it('saves a breeding with tasks into the fallback snapshot and skips empty lists', async () => {
    const host = hostFallback();
    const breeding = makeBreeding('litter-1');
    await host.saveBreedingWithTasks(breeding, [], []);
    expect(host.fallbackSnapshot!.breedings.map((b) => b.id)).toEqual(['litter-1']);
    expect(host.fallbackSnapshot!.animals).toEqual([]);
    expect(host.fallbackSnapshot!.tasks).toEqual([]);

    await host.saveBreedingWithTasks(
      makeBreeding('litter-2'),
      [makeAnimal('litter-animal')],
      [{ ...makeTask('t2'), linkedBreedingId: 'litter-2' }]
    );
    expect(host.fallbackSnapshot!.animals.map((a) => a.id)).toContain('litter-animal');
    expect(host.fallbackSnapshot!.breedings.map((b) => b.id)).toEqual(['litter-1', 'litter-2']);
    expect(host.fallbackSnapshot!.tasks.map((t) => t.id)).toContain('t2');
  });

  it('saves a care log alone and with a changed animal weight in SQLite', async () => {
    const host = hostDb();
    const log = { ...makeCareLog('c1'), animalId: 'a1' };
    await host.saveCareLogWithAnimal(log);
    expect(count(host, 'care_logs')).toBe(1);
    expect(count(host, 'animals')).toBe(0);

    const animal = makeAnimal('a1', { weight: 4.2 } as never);
    await host.saveCareLogWithAnimal({ ...log, id: 'c2' }, animal);
    expect(count(host, 'care_logs')).toBe(2);
    expect(count(host, 'animals')).toBe(1);
  });

  it('saves a care log alone and with an animal into the fallback snapshot', async () => {
    const host = hostFallback();
    const log = { ...makeCareLog('c1'), animalId: 'a1' };
    await host.saveCareLogWithAnimal(log);
    expect(host.fallbackSnapshot!.careLogs.map((l) => l.id)).toEqual(['c1']);
    expect(host.fallbackSnapshot!.animals).toEqual([]);

    await host.saveCareLogWithAnimal({ ...log, id: 'c2' }, makeAnimal('a9'));
    expect(host.fallbackSnapshot!.careLogs.map((l) => l.id)).toEqual(['c1', 'c2']);
    expect(host.fallbackSnapshot!.animals.map((a) => a.id)).toEqual(['a9']);
  });
});

describe('deleteBreedingsBatch and deleteTasksBatch', () => {
  it('deletes litters with their chores and reservations in SQLite', async () => {
    const host = hostDb();
    await host.saveBreeding(makeBreeding('litter-1'));
    await host.saveBreeding(makeBreeding('litter-2'));
    await host.saveTask({ ...makeTask('t1'), linkedBreedingId: 'litter-1' });
    await host.saveTask({ ...makeTask('t2'), linkedBreedingId: 'litter-2' });
    await host.saveAnimalReservation({ ...makeReservation('r1'), breedingId: 'litter-1' });

    await host.deleteBreedingsBatch([]);
    expect(count(host, 'breedings')).toBe(2);
    await host.deleteBreedingsBatch(['litter-1']);

    expect(count(host, 'breedings')).toBe(1);
    expect(count(host, 'workspace_tasks')).toBe(1);
    expect(count(host, 'animal_reservations')).toBe(0);
  });

  it('cascades litter batch delete through the fallback tasks and reservations', async () => {
    const host = hostFallback();
    const snap = host.fallbackSnapshot!;
    snap.breedings = [makeBreeding('litter-1'), makeBreeding('litter-2')];
    snap.tasks = [
      { ...makeTask('t1'), linkedBreedingId: 'litter-1' },
      { ...makeTask('t2'), linkedBreedingId: 'litter-2' },
      makeTask('t3'),
    ];
    snap.animalReservations = [
      { ...makeReservation('r1'), breedingId: 'litter-1' },
      { ...makeReservation('r2'), breedingId: 'litter-2' },
      makeReservation('r3'),
    ];

    await host.deleteBreedingsBatch(['litter-1']);

    expect(snap.breedings.map((b) => b.id)).toEqual(['litter-2']);
    expect(snap.tasks.map((t) => t.id)).toEqual(['t2', 't3']);
    expect(snap.animalReservations!.map((r) => r.id)).toEqual(['r2', 'r3']);
  });

  it('deletes tasks in batch in SQLite and in the fallback snapshot, ignoring an empty list', async () => {
    const dbHost = hostDb();
    await dbHost.saveTasksBatch([makeTask('t1'), makeTask('t2')]);
    await dbHost.deleteTasksBatch([]);
    expect(count(dbHost, 'workspace_tasks')).toBe(2);
    await dbHost.deleteTasksBatch(['t1']);
    expect(count(dbHost, 'workspace_tasks')).toBe(1);

    const host = hostFallback();
    host.fallbackSnapshot!.tasks = [makeTask('t1'), makeTask('t2')];
    await host.deleteTasksBatch([]);
    expect(host.fallbackSnapshot!.tasks).toHaveLength(2);
    await host.deleteTasksBatch(['t1']);
    expect(host.fallbackSnapshot!.tasks.map((t) => t.id)).toEqual(['t2']);
  });
});
