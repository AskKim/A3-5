/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Proves an older build's offloaded animals move into the cold store once, that
 * the animal and its pedigree come back, that a second run does nothing, and that a failed move
 * never deletes the keeper's data.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * `migrateLegacyColdStore` in `src/storage/coldStoreMigration.ts` (this file).
 *
 * The old folder is named once, by `LEGACY_COLD_DIR`; this test imports that constant instead of
 * spelling the word, so it cannot become a second place the old name lives.
 *
 * Cases:
 * 1. a bundle plus index in the old folder moves to `/cold`, the old folder ends empty, the animal
 *    loads from the cold store and its ancestor resolves into the pedigree;
 * 2. a second run reports nothing to do and still lists one bundle — the move cannot double-count;
 * 3. a write that fails part-way reports failure, leaves the old folder whole and writes no cold
 *    index, so the next boot retries instead of believing the move finished.
 */
import { afterEach, describe, expect, it, vi } from 'vitest';
import { buildColdStoreBundle } from '../../domain/backupVault';
import { makeAnimal, makeEmptySnapshot } from '../../domain/__tests__/testFixtures';
import type { Animal } from '../../domain/models';
import {
  loadPedigreeNeighborhoodAction,
  type PedigreeLookupDeps,
} from '../../hooks/workspaceStore/usePedigreeLookup';
import { writeFileToOpfsDir } from '@engine/storage/opfsStream';
import { createInMemoryOpfsMock } from './support/inMemoryOpfs';
import { COLD_COPY_CHUNK_BYTES, LEGACY_COLD_DIR, migrateLegacyColdStore } from '../coldStoreMigration';
import {
  listOpfsColdBundles,
  loadOpfsColdBundle,
  setOpfsRootResolverForTest,
} from '../opfsStorage';

afterEach(() => {
  setOpfsRootResolverForTest(null);
});

const COLD_INDEX = 'cold-index.json';
const LEGACY_INDEX = `${LEGACY_COLD_DIR}-index.json`;
const LEGACY_BUNDLE_SUFFIX = '.legacy.zip';

const ids = (animals: Animal[]): string[] => animals.map((animal) => animal.id).sort();

/** A foal A whose sire B and grandsire D were offloaded: D then lives only in the bundle. */
function lineageSnapshot() {
  const grandsire = makeAnimal('D', { name: 'Grandsire', status: 'Archived', archived: true });
  const sire = makeAnimal('B', { name: 'Sire', sireId: 'D', status: 'Archived', archived: true });
  const foal = makeAnimal('A', { name: 'Foal', sireId: 'B' });
  return makeEmptySnapshot({ animals: [foal, sire, grandsire] });
}

/** Writes one bundle and its index into the old folder, as the pre-rename build left them. */
async function seedLegacyBundle(rootHandle: Awaited<ReturnType<typeof createInMemoryOpfsMock>>['rootHandle']) {
  const snapshot = lineageSnapshot();
  const bundle = buildColdStoreBundle(snapshot, ['B', 'D']);
  const legacyFileName = `${bundle.coldKey}${LEGACY_BUNDLE_SUFFIX}`;
  const legacyDir = await rootHandle.getDirectoryHandle(LEGACY_COLD_DIR, { create: true });
  await writeFileToOpfsDir(legacyDir, legacyFileName, bundle.zipBytes);
  const index = [
    {
      coldKey: bundle.coldKey,
      fileName: legacyFileName,
      createdAtIso: '2026-11-20T09:00:00.000Z',
      schemaVersion: 3,
      byteSize: bundle.zipBytes.byteLength,
      checksumSha256: 'legacy',
      speciesSummary: ['Rabbit'],
      animalCount: 2,
      photoCount: 0,
      careLogCount: 0,
      animals: [],
    },
  ];
  await writeFileToOpfsDir(
    legacyDir,
    LEGACY_INDEX,
    new TextEncoder().encode(JSON.stringify(index, null, 2))
  );
  return { bundle, snapshot };
}

describe('cold-store-migration', () => {
  it('moves a bundle from the old folder, loads the animal and resolves its ancestor', async () => {
    const mock = createInMemoryOpfsMock();
    setOpfsRootResolverForTest(async () => mock.rootHandle);
    const { bundle, snapshot } = await seedLegacyBundle(mock.rootHandle);

    const result = await migrateLegacyColdStore();
    expect(result).toEqual({ status: 'moved', bundles: 1 });

    // Move, not copy: the old folder holds nothing once the index is written.
    const legacyNode = mock.rootNode.dirs.get(LEGACY_COLD_DIR);
    expect(legacyNode?.files.size).toBe(0);

    const coldNode = mock.rootNode.dirs.get('cold');
    expect(coldNode?.files.has(COLD_INDEX)).toBe(true);
    expect(coldNode?.files.has(`${bundle.coldKey}.cold.zip`)).toBe(true);

    const listed = await listOpfsColdBundles();
    expect(listed.map((entry) => entry.coldKey)).toEqual([bundle.coldKey]);
    expect(listed[0]?.animalCount).toBe(2);

    const loaded = await loadOpfsColdBundle(bundle.coldKey, snapshot.settings);
    expect(ids(loaded?.unpacked.animals ?? [])).toEqual(['B', 'D']);

    // The workspace keeps the sire stub without the grandsire row: only the cold store has D.
    const after = bundle.nextActiveSnapshot;
    const sparse = { ...after, animals: after.animals.filter((animal) => animal.id !== 'D') };
    const deps: PedigreeLookupDeps = {
      snapshotRef: { current: sparse },
      adapterRef: { current: null },
      ancestorCacheRef: { current: new Map() },
      loadedColdKeysRef: { current: new Set() },
    };
    const resolved = await loadPedigreeNeighborhoodAction(deps, ['A'], 2);
    expect(ids(resolved)).toEqual(['A', 'B', 'D']);
  });

  it('is a no-op on a second run and cannot double-count', async () => {
    const mock = createInMemoryOpfsMock();
    setOpfsRootResolverForTest(async () => mock.rootHandle);
    await seedLegacyBundle(mock.rootHandle);

    expect(await migrateLegacyColdStore()).toEqual({ status: 'moved', bundles: 1 });
    expect(await migrateLegacyColdStore()).toEqual({ status: 'none' });

    const listed = await listOpfsColdBundles();
    expect(listed).toHaveLength(1);
  });

  it('copies a bundle larger than one chunk without ever reading the whole file', async () => {
    const mock = createInMemoryOpfsMock();
    setOpfsRootResolverForTest(async () => mock.rootHandle);

    // Two chunks plus a remainder: any whole-file read would show up as a read larger than the
    // allowance below, so the test does not depend on how a runtime implements Blob.
    const size = COLD_COPY_CHUNK_BYTES * 2 + 4096;
    const big = new Uint8Array(size);
    for (let offset = 0; offset < size; offset += 4096) big[offset] = (offset / 4096) % 251;
    const legacyDir = await mock.rootHandle.getDirectoryHandle(LEGACY_COLD_DIR, { create: true });
    await writeFileToOpfsDir(legacyDir, 'big.legacy.zip', big);
    await writeFileToOpfsDir(
      legacyDir,
      LEGACY_INDEX,
      new TextEncoder().encode(
        JSON.stringify([{ coldKey: 'big', fileName: 'big.legacy.zip', animalCount: 0, animals: [] }])
      )
    );

    // Every blob read this run takes is recorded with its size; a whole-file read of the bundle
    // would record `size` (~2 MiB) and fail the ceiling below.
    const originalArrayBuffer = Blob.prototype.arrayBuffer;
    const readSizes: number[] = [];
    const arrayBufferSpy = vi
      .spyOn(Blob.prototype, 'arrayBuffer')
      .mockImplementation(function (this: Blob) {
        readSizes.push(this.size);
        return originalArrayBuffer.call(this);
      });
    try {
      expect(await migrateLegacyColdStore()).toEqual({ status: 'moved', bundles: 1 });
    } finally {
      arrayBufferSpy.mockRestore();
    }

    expect(readSizes.length).toBeGreaterThan(1);
    expect(Math.max(...readSizes)).toBeLessThanOrEqual(COLD_COPY_CHUNK_BYTES);

    const moved = mock.rootNode.dirs.get('cold')?.files.get('big.cold.zip');
    expect(moved?.bytes.byteLength).toBe(size);
    expect(Array.from(moved!.bytes.slice(0, 64))).toEqual(Array.from(big.slice(0, 64)));
    expect(Array.from(moved!.bytes.slice(size - 64))).toEqual(Array.from(big.slice(size - 64)));
  });

  it('leaves the old data whole and reports failure when a write fails part-way', async () => {
    const failColdWrites = { armed: false };
    const mock = createInMemoryOpfsMock({
      onCreateWritable: (fileName) => ({
        throwOnWrite:
          failColdWrites.armed && fileName.endsWith('.cold.zip')
            ? new Error('simulated disk full')
            : undefined,
        spyClose: vi.fn(),
      }),
    });
    setOpfsRootResolverForTest(async () => mock.rootHandle);
    await seedLegacyBundle(mock.rootHandle);

    failColdWrites.armed = true;
    const result = await migrateLegacyColdStore();
    expect(result.status).toBe('failed');

    // Nothing old was deleted, and no cold index claims the move finished.
    const legacyNode = mock.rootNode.dirs.get(LEGACY_COLD_DIR);
    expect(legacyNode?.files.size).toBe(2);
    const coldNode = mock.rootNode.dirs.get('cold');
    expect(coldNode?.files.has(COLD_INDEX)).toBe(false);

    // With the fault cleared, the next boot retries and still moves exactly one bundle.
    failColdWrites.armed = false;
    expect(await migrateLegacyColdStore()).toEqual({ status: 'moved', bundles: 1 });
  });
});
