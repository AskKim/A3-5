/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The page that fills a phone on purpose must not write the whole database
 * again for every row. This measures the bytes the real adapter writes while a stress run's rows go
 * in, at three sizes, and prints the cost of one row. One row must cost about the same at 10,000
 * rows as at 100.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * The write path under `StorageStressPage`: `WebSqliteAdapter.save*` → `withLockedWrite` →
 * `persistToDiskLocked` → `db.export()` → one `idbSetAtomic` of the whole SQLite image. The bytes are
 * counted at that last seam (`idbSetAtomic`), because that is the write the phone pays for.
 *
 * The rows are the Detonate dataset sliced to each size, so every size has the same row mix
 * (animals, breedings, photos) as the real button.
 */

import 'fake-indexeddb/auto';
import path from 'node:path';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { buildStorageStressDataset, type StorageStressDataset } from '../../domain/storageStress';
import { makeEmptySnapshot } from '../../domain/__tests__/testFixtures';
import { writeStressRun } from '../../app/storageStressRun';

vi.mock('sql.js/dist/sql-wasm.wasm?url', () => ({
  default: path.resolve(process.cwd(), 'node_modules/sql.js/dist/sql-wasm.wasm'),
}));

const written = vi.hoisted(() => ({ bytes: 0, writes: 0 }));
/** The faked IndexedDB lane: the one owner reads back what it wrote. */
const idbState = vi.hoisted(() => new Map<string, unknown>());

vi.mock('../sqliteIdbPersistence', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../sqliteIdbPersistence')>();
  const record = (key: string, value: unknown) => {
    idbState.set(key, value);
    if (key !== actual.IDB_PRIMARY_KEY) return;
    const size =
      value instanceof Uint8Array
        ? value.byteLength
        : typeof value === 'string'
          ? value.length
          : 0;
    written.bytes += size;
    written.writes += 1;
  };
  return {
    ...actual,
    idbGet: async <T,>(key: string): Promise<T | undefined> => idbState.get(key) as T | undefined,
    idbDelete: async (key: string) => {
      idbState.delete(key);
    },
    idbSet: async (key: string, value: unknown) => {
      record(key, value);
    },
    idbSetAtomic: async (entries: Array<{ key: string; value: unknown }>) => {
      for (const entry of entries) record(entry.key, entry.value);
    },
  };
});

vi.mock('../storageProtection', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../storageProtection')>();
  return {
    ...actual,
    saveRollingSnapshotBackup: async () => true,
    listRollingSnapshotBackups: async () => [],
    requestPersistentStorage: async () => ({ persisted: false, supported: false }),
  };
});

import { WebSqliteAdapter } from '../webSqliteAdapter';

const DETONATE = buildStorageStressDataset('detonate')!;
const DETONATE_ROWS =
  DETONATE.animals.length + DETONATE.breedings.length + DETONATE.photos.length + 1;

/** A slice of the Detonate dataset with the same row mix, sized to `rows` total rows. */
function datasetOfSize(rows: number): StorageStressDataset & { total: number } {
  const photoRatio = DETONATE.photos.length / DETONATE_ROWS;
  const breedingRatio = DETONATE.breedings.length / DETONATE_ROWS;
  const photos = Math.max(1, Math.round(rows * photoRatio));
  const breedings = Math.max(0, Math.round(rows * breedingRatio));
  const animals = Math.max(1, rows - photos - breedings - 1);
  return {
    ...DETONATE,
    counts: {
      ...DETONATE.counts,
      animals,
      breedings,
      photos,
      weighIns: breedings * 3,
    },
    animals: DETONATE.animals.slice(0, animals),
    breedings: DETONATE.breedings.slice(0, breedings),
    photos: DETONATE.photos.slice(0, photos),
    total: animals + breedings + photos + 1,
  };
}

async function freshAdapter(): Promise<WebSqliteAdapter> {
  // A fresh device for every size: no database and no counters carried over.
  idbState.clear();
  const adapter = new WebSqliteAdapter();
  await adapter.initialize({ lightweightPhotos: true });
  await adapter.replaceSnapshot(makeEmptySnapshot());
  written.bytes = 0;
  written.writes = 0;
  return adapter;
}

function resetCounters(): void {
  written.bytes = 0;
  written.writes = 0;
}

beforeEach(() => {
  resetCounters();
});

afterEach(() => {
  vi.clearAllTimers();
});

describe('storage written per row by a stress run', () => {
  it('costs about the same per row at 100 rows as at 10,000 rows', async () => {
    const measure = async (rows: number) => {
      const data = datasetOfSize(rows);
      const adapter = await freshAdapter();
      await writeStressRun(adapter, data);
      return {
        rows: data.total,
        writes: written.writes,
        bytes: written.bytes,
        bytesPerRow: written.bytes / data.total,
      };
    };

    const small = await measure(100);
    const large = await measure(10_000);
    // The two figures the answer quotes, kept in the test output so they can be repeated.
    // eslint-disable-next-line no-console
    console.log(
      `[cost] 100 rows: ${small.writes} write(s), ${Math.round(small.bytesPerRow).toLocaleString()} B/row; ` +
        `10,000 rows: ${large.writes} write(s), ${Math.round(large.bytesPerRow).toLocaleString()} B/row`
    );

    expect(small.bytesPerRow).toBeGreaterThan(0);
    // Flat, not superlinear: ten times the rows may not cost more than twice the bytes for one row.
    expect(large.bytesPerRow).toBeLessThanOrEqual(small.bytesPerRow * 2);
    // And the number of whole-database writes does not grow with the set either.
    expect(large.writes).toBeLessThanOrEqual(small.writes + 3);
  }, 240_000);
});
