import path from 'node:path';
import initSqlJs, { type Database, type SqlJsStatic } from 'sql.js';
import { beforeAll, describe, expect, it, vi } from 'vitest';

vi.mock('sql.js/dist/sql-wasm.wasm?url', () => ({
  default: path.resolve(process.cwd(), 'node_modules/sql.js/dist/sql-wasm.wasm'),
}));

import { makeEmptySnapshot } from '../../domain/__tests__/testFixtures';
import type { AnimalPhoto, WorkspaceSnapshot } from '../../domain/models';
import { PEDIGREE_SQLITE_SCHEMA } from '../sqliteSchema';
import { WebSqliteEntityWrites } from '../webSqliteEntityWrites';

class TestHost extends WebSqliteEntityWrites {
  public db: Database | null = null;
  public fallbackSnapshot: WorkspaceSnapshot | null = null;
  protected async withLockedWrite(_reason: string, mutate: () => void): Promise<void> {
    mutate();
  }
}

let SQL: SqlJsStatic;
beforeAll(async () => {
  SQL = await initSqlJs({
    locateFile: (file: string) => path.resolve(process.cwd(), 'node_modules/sql.js/dist', file),
  });
});

const photo = (over: Partial<AnimalPhoto> = {}): AnimalPhoto =>
  ({
    id: 'p1',
    species: 'Rabbit',
    animalId: 'a1',
    isPrimary: true,
    sortOrder: 0,
    caption: '',
    originalFileName: 'p.jpg',
    mimeType: 'image/jpeg',
    width: 10,
    height: 10,
    originalBytes: 100,
    storedBytes: 100,
    thumbnailDataUrl: 'data:image/jpeg;base64,THUMB',
    dataUrl: 'data:image/jpeg;base64,FULL',
    createdAt: '2026-01-01T00:00:00.000Z',
    updatedAt: '2026-01-01T00:00:00.000Z',
    ...over,
  }) as AnimalPhoto;

describe('repro: a metadata-only photo save wipes the stored thumbnail', () => {
  it('keeps thumbnail_data_url when the incoming photo has no preview', async () => {
    const host = new TestHost();
    const db = new SQL.Database();
    db.exec(PEDIGREE_SQLITE_SCHEMA);
    host.db = db;

    await host.saveAnimalPhoto(photo());
    // The caption edit path copies the snapshot's photo, whose preview the shared budget trimmed.
    await host.saveAnimalPhoto(photo({ caption: 'Retitled', thumbnailDataUrl: '' }));

    const row = db.exec('SELECT data_url, thumbnail_data_url, caption FROM animal_photos')[0].values[0];
    expect(row[2]).toBe('Retitled');
    expect(row[1]).toBe('data:image/jpeg;base64,THUMB');
  });

  it('keeps the preview in the fallback snapshot merge too', async () => {
    const host = new TestHost();
    host.fallbackSnapshot = makeEmptySnapshot({ animals: [], animalPhotos: [] });
    await host.saveAnimalPhoto(photo());
    await host.saveAnimalPhoto(photo({ caption: 'Retitled', thumbnailDataUrl: '' }));
    expect(host.fallbackSnapshot.animalPhotos[0].thumbnailDataUrl).toBe(
      'data:image/jpeg;base64,THUMB'
    );
  });
});
