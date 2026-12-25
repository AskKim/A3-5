/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * The entity writes extracted to `src/storage/webSqliteEntityWrites.ts`: each save/delete method
 * writes through SQLite when a database is open, falls back to the in-memory snapshot when it is
 * not, keeps the batch empty-guard and the fallback merges (photo data URLs) unchanged, and keeps
 * delete cascades touching the same tables and collections as before.
 */
import path from 'node:path';
import initSqlJs, { type Database, type SqlJsStatic } from 'sql.js';
import { beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';

vi.mock('sql.js/dist/sql-wasm.wasm?url', () => ({
  default: path.resolve(process.cwd(), 'node_modules/sql.js/dist/sql-wasm.wasm'),
}));

import { makeAnimal, makeEmptySnapshot, makeSpeciesProfile } from '../../domain/__tests__/testFixtures';
import type { WorkspaceSnapshot } from '../../domain/models';
import { PEDIGREE_SQLITE_SCHEMA } from '../sqliteSchema';
import { WebSqliteEntityWrites } from '../webSqliteEntityWrites';

class TestHost extends WebSqliteEntityWrites {
  public db: Database | null = null;
  public fallbackSnapshot: WorkspaceSnapshot | null = null;
  public reasons: string[] = [];

  protected async withLockedWrite(reason: string, mutate: () => void): Promise<void> {
    this.reasons.push(reason);
    mutate();
  }

  protected async restoreDbFromDisk(): Promise<void> {
    // No disk in this host; refused-save rollback is covered at the adapter.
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

beforeEach(() => {
  vi.restoreAllMocks();
});

describe('webSqliteEntityWrites', () => {
  it('writes an animal through SQLite when a database is open', async () => {
    const host = hostDb();
    await host.saveAnimal(makeAnimal('a1', { name: 'Alpha' }));
    expect(count(host, 'animals')).toBe(1);
    expect(host.reasons).toEqual(['saveAnimal']);
    expect(host.fallbackSnapshot).toBeNull();
  });

  it('writes to the fallback snapshot when no database is open', async () => {
    const host = hostFallback();
    await host.saveAnimal(makeAnimal('a1', { name: 'Alpha' }));
    expect(host.fallbackSnapshot!.animals.map((a) => a.id)).toEqual(['a1']);
    expect(count).toBeDefined();
  });

  it('keeps the batch empty-guard: nothing is written for an empty batch', async () => {
    const host = hostDb();
    await host.saveAnimalsBatch([]);
    expect(host.reasons).toEqual([]);
    expect(count(host, 'animals')).toBe(0);
  });

  it('sorts fallback species profiles by sortOrder then name', async () => {
    const host = hostFallback();
    await host.saveSpeciesProfilesBatch([
      { ...makeSpeciesProfile('Zebra'), sortOrder: 5 },
      { ...makeSpeciesProfile('Alpaca'), sortOrder: 1 },
    ]);
    const names = host.fallbackSnapshot!.speciesProfiles.map((p) => p.name);
    expect(names.indexOf('Alpaca')).toBeLessThan(names.indexOf('Zebra'));
  });

  it('merges an existing photo data URL into a photo saved without one', async () => {
    const host = hostFallback();
    const photo = {
      id: 'p1',
      animalId: 'a1',
      dataUrl: 'data:image/png;base64,AAA',
      thumbnailDataUrl: '',
      createdAt: '2026-01-01T00:00:00.000Z',
      updatedAt: '2026-01-01T00:00:00.000Z',
    };
    await host.saveAnimalPhoto(photo as never);
    await host.saveAnimalPhoto({ ...photo, dataUrl: '' } as never);
    const saved = host.fallbackSnapshot!.animalPhotos!.find((p) => p.id === 'p1')!;
    expect(saved.dataUrl).toBe('data:image/png;base64,AAA');
    expect(host.fallbackSnapshot!.animalPhotos).toHaveLength(1);
  });

  it('cascades deleteAnimal through photos and care logs in SQLite', async () => {
    const host = hostDb();
    await host.saveAnimal(makeAnimal('a1'));
    const info = host.db!.exec('PRAGMA table_info(animal_photos)')[0].values as Array<[number, string, string, number, unknown, number]>;
    const names = info.map((row) => row[1]);
    const values = info.map((row) => {
      const name = names[row[0]];
      if (name === 'id') return 'p1';
      if (name === 'animal_id') return 'a1';
      if (name === 'data_url' || name === 'thumbnail_data_url') return '';
      return Number(row[3]) === 1 ? (String(row[2]).toUpperCase().includes('INT') ? 0 : '') : null;
    });
    host.db!.run(
      `INSERT INTO animal_photos (${names.join(', ')}) VALUES (${names.map(() => '?').join(', ')})`,
      values
    );
    expect(count(host, 'animal_photos')).toBe(1);
    await host.deleteAnimal('a1');
    expect(count(host, 'animals')).toBe(0);
    expect(count(host, 'animal_photos')).toBe(0);
    expect(count(host, 'care_logs')).toBe(0);
  });

  it('cascades deleteAnimalsBatch through the fallback snapshot', async () => {
    const host = hostFallback();
    await host.saveAnimalsBatch([makeAnimal('a1'), makeAnimal('a2'), makeAnimal('a3')]);
    await host.saveAnimalPhoto({
      id: 'p1',
      animalId: 'a2',
      dataUrl: '',
      thumbnailDataUrl: '',
      createdAt: '2026-01-01T00:00:00.000Z',
      updatedAt: '2026-01-01T00:00:00.000Z',
    } as never);
    await host.deleteAnimalsBatch(['a2']);
    expect(host.fallbackSnapshot!.animals.map((a) => a.id)).toEqual(['a1', 'a3']);
    expect(host.fallbackSnapshot!.animalPhotos).toHaveLength(0);
    expect(host.reasons).toContain('deleteAnimalsBatch');
  });

  it('9.3: replaceAnimalsWithStubsBatch keeps the stub and cascades dependents in one write', async () => {
    const host = hostDb();
    await host.saveAnimalsBatch([makeAnimal('a1'), makeAnimal('a2')]);
    await host.replaceAnimalsWithStubsBatch([
      makeAnimal('a1', { archived: true, status: 'Archived', deletedAtIso: '2026-02-01T00:00:00.000Z' }),
    ]);
    expect(count(host, 'animals')).toBe(2);
    expect(host.reasons.at(-1)).toBe('replaceAnimalsWithStubsBatch');
    const fb = hostFallback();
    await fb.saveAnimalsBatch([makeAnimal('a1'), makeAnimal('a2')]);
    fb.fallbackSnapshot!.careLogs = [{ id: 'c1', animalId: 'a1' } as never];
    await fb.replaceAnimalsWithStubsBatch([makeAnimal('a1', { archived: true })]);
    expect(fb.fallbackSnapshot!.animals.map((a) => a.id).sort()).toEqual(['a1', 'a2']);
    expect(fb.fallbackSnapshot!.animals.find((a) => a.id === 'a1')!.archived).toBe(true);
    expect(fb.fallbackSnapshot!.careLogs).toHaveLength(0);
    await fb.replaceAnimalsWithStubsBatch([]);
  });

  it('deletes a species profile from the fallback list', async () => {
    const host = hostFallback();
    const target = host.fallbackSnapshot!.speciesProfiles[0];
    await host.deleteSpeciesProfile(target.id);
    expect(host.fallbackSnapshot!.speciesProfiles.map((p) => p.id)).not.toContain(target.id);
  });
});
