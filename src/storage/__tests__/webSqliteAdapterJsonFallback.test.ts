/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Sometimes the SQLite engine itself will not start — a truncated WASM
 * download, a browser that refuses the fetch, a machine so short of memory the module cannot
 * compile. The herd must not disappear with it: the adapter falls back to keeping the whole
 * workspace as a plain JSON snapshot and every save, delete, photo lookup and pedigree walk still
 * has to work on that snapshot for the rest of the session.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * `WebSqliteAdapter` with the sql.js WASM deliberately unreachable: `initialize` lands on the JSON
 * fallback (`db` null, `fallbackSnapshot` live), `engineName` names the in-memory store, and the
 * fallback write/delete/query closures are exercised against real snapshots rather than a mock.
 */

import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

vi.mock('sql.js', () => ({
  // The engine itself refuses to start, the way a blocked fetch or an out-of-memory compile does.
  default: () => Promise.reject(new Error('sql.js refused to initialise in this session')),
}));

import type { AnimalPhoto } from '../../domain/models';
import { makeAnimal, makeEmptySnapshot, makeSpeciesProfile } from '../../domain/__tests__/testFixtures';
import { WebSqliteAdapter } from '../webSqliteAdapter';

const TS = '2026-06-01T12:00:00.000Z';
const THUMB =
  'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNk+A8AAQUBAScY42YAAAAASUVORK5CYII=';
const FULL =
  'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNkYPhfDwAChwGA60e6kgAAAABJRU5ErkJggg==';

function makePhoto(id: string, overrides: Partial<AnimalPhoto> = {}): AnimalPhoto {
  return {
    id,
    species: 'Rabbit',
    animalId: 'fb-animal',
    isPrimary: true,
    sortOrder: 0,
    caption: '',
    originalFileName: `${id}.png`,
    mimeType: 'image/png',
    width: 1,
    height: 1,
    originalBytes: 68,
    storedBytes: 68,
    thumbnailDataUrl: THUMB,
    dataUrl: FULL,
    createdAt: TS,
    updatedAt: TS,
    ...overrides,
  };
}

async function boot(tabId: string) {
  const adapter = new WebSqliteAdapter(tabId);
  const snapshot = await adapter.initialize({ lightweightPhotos: true });
  return { adapter, snapshot };
}

beforeEach(() => {
  // No IndexedDB either, so the failed WASM load is an ephemeral-but-usable session.
  vi.stubGlobal('indexedDB', undefined);
});

afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

describe('JSON fallback when SQLite cannot load', () => {
  it('saves through the JSON fallback when structuredClone is unavailable', async () => {
    const { adapter } = await boot('fallback-no-structured-clone');
    vi.stubGlobal('structuredClone', undefined);

    await expect(
      adapter.saveAnimal(makeAnimal('a-noclone', { name: 'No Clone' }))
    ).resolves.toBeUndefined();
    expect((await adapter.loadSnapshot()).animals.map((a) => a.id)).toContain('a-noclone');
  });

  it('boots an empty workspace on the in-memory JSON store and says so', async () => {
    const { adapter, snapshot } = await boot('fallback-boot');

    expect(adapter.isEphemeralMode()).toBe(true);
    expect(adapter.engineName).toBe('Ephemeral In-Memory Store (Private/Restricted Mode)');
    // A restricted session must not fill itself with sample records either.
    expect(snapshot.animals).toEqual([]);
    expect(snapshot.speciesProfiles.length).toBeGreaterThan(0);
    expect(adapter.getLoadedEpoch()).toBeGreaterThanOrEqual(1);
    expect(adapter.getWipedRecoveryContext()).toBeNull();
    expect(adapter.getCorruptionRecoveryNotice()).toBeNull();

    const loaded = await adapter.loadSnapshot({ lightweightPhotos: true });
    expect(loaded.animals.map((animal) => animal.id)).toEqual(
      snapshot.animals.map((animal) => animal.id)
    );
  });

  it('saves, batches and deletes animals straight into the JSON snapshot', async () => {
    const { adapter } = await boot('fallback-writes');

    await adapter.saveAnimal(makeAnimal('fb-1', { name: 'Fallback Doe' }));
    await adapter.saveAnimalsBatch([makeAnimal('fb-2'), makeAnimal('fb-3')]);
    let loaded = await adapter.loadSnapshot({ lightweightPhotos: true });
    expect(loaded.animals.filter((animal) => animal.id.startsWith('fb-'))).toHaveLength(3);

    await adapter.deleteAnimal('fb-1');
    await adapter.deleteAnimalsBatch(['fb-2']);
    loaded = await adapter.loadSnapshot({ lightweightPhotos: true });
    expect(loaded.animals.map((animal) => animal.id)).toContain('fb-3');
    expect(loaded.animals.map((animal) => animal.id)).not.toContain('fb-1');
    expect(loaded.animals.map((animal) => animal.id)).not.toContain('fb-2');
  });

  it('keeps the original photo bytes when a later save only carries the thumbnail', async () => {
    const { adapter } = await boot('fallback-photos');

    await adapter.saveAnimalPhoto(makePhoto('fb-photo'));
    // A list refresh re-saves the same row without its bytes; the stored photo must survive that.
    await adapter.saveAnimalPhoto(makePhoto('fb-photo', { dataUrl: '' }));
    await expect(adapter.loadAnimalPhotoDataUrl('fb-photo')).resolves.toBe(FULL);

    await adapter.saveAnimalPhotosBatch([
      makePhoto('fb-photo-2', { animalId: 'fb-other', dataUrl: '' }),
    ]);
    await expect(adapter.loadAnimalPhotoDataUrlsBatch(['fb-photo', 'fb-photo-2'])).resolves.toEqual({
      'fb-photo': FULL,
      // Newer rows only ever had a thumbnail here, so that is what the list view gets back.
      'fb-photo-2': THUMB,
    });

    await adapter.deleteAnimalPhoto('fb-photo');
    await expect(adapter.loadAnimalPhotoDataUrl('fb-photo')).resolves.toBeNull();
  });

  it('treats an empty batch as a no-op instead of a write', async () => {
    const { adapter } = await boot('fallback-empty-batch');
    const before = await adapter.loadSnapshot({ lightweightPhotos: true });

    await adapter.saveAnimalsBatch([]);
    await adapter.saveAnimalPhotosBatch([]);
    await adapter.deleteAnimalsBatch([]);

    const after = await adapter.loadSnapshot({ lightweightPhotos: true });
    expect(after.animals.map((animal) => animal.id)).toEqual(
      before.animals.map((animal) => animal.id)
    );
  });

  it('replaces the whole snapshot and rehydrates photos that arrive without bytes', async () => {
    const { adapter } = await boot('fallback-replace');
    await adapter.saveAnimalPhoto(makePhoto('fb-keep', { animalId: 'fb-a' }));

    await adapter.replaceSnapshot(
      makeEmptySnapshot({
        animals: [makeAnimal('fb-a', { name: 'Replaced Doe' })],
        animalPhotos: [makePhoto('fb-keep', { animalId: 'fb-a', dataUrl: '' })],
      })
    );

    const loaded = await adapter.loadSnapshot({ lightweightPhotos: true });
    expect(loaded.animals.map((animal) => animal.id)).toEqual(['fb-a']);
    await expect(adapter.loadAnimalPhotoDataUrl('fb-keep')).resolves.toBe(FULL);
  });

  it('keeps species profiles ordered by sort order and then by name', async () => {
    const { adapter } = await boot('fallback-species');

    const yak = { ...makeSpeciesProfile('Yak'), sortOrder: undefined };
    await adapter.saveSpeciesProfile(yak);
    await adapter.saveSpeciesProfilesBatch([
      { ...makeSpeciesProfile('Zebu'), sortOrder: 1 },
      { ...makeSpeciesProfile('Alpaca'), sortOrder: 2 },
    ]);

    const loaded = await adapter.loadSnapshot({ lightweightPhotos: true });
    const names = loaded.speciesProfiles.map((profile) => profile.name);
    // Explicit sort orders win, and a profile saved without one sorts after them.
    expect(names.indexOf('Zebu')).toBeLessThan(names.indexOf('Alpaca'));
    expect(names.indexOf('Alpaca')).toBeLessThan(names.indexOf('Yak'));
    expect(names.length).toBeGreaterThanOrEqual(3);

    await adapter.deleteSpeciesProfile(yak.id);
    const afterDelete = await adapter.loadSnapshot({ lightweightPhotos: true });
    expect(afterDelete.speciesProfiles.map((profile) => profile.name)).not.toContain('Yak');
  });

  it('walks the pedigree and reports parent presence from the JSON snapshot', async () => {
    const { adapter } = await boot('fallback-pedigree');
    await adapter.replaceSnapshot(
      makeEmptySnapshot({
        animals: [
          makeAnimal('fb-child', { sireId: 'fb-sire', damId: 'fb-dam' }),
          makeAnimal('fb-sire', { sireId: 'fb-grand' }),
          makeAnimal('fb-dam', { sireId: 'fb-grand' }),
          makeAnimal('fb-grand'),
          makeAnimal('fb-orphan', { sireId: 'fb-gone', damId: 'fb-also-gone' }),
          makeAnimal('fb-archived', { offloadedColdKey: 'opfs/cold/fb-archived.json' }),
        ],
      })
    );

    const neighborhood = await adapter.queryPedigreeNeighborhood(['fb-child'], 2);
    expect(new Set(neighborhood.map((animal) => animal.id))).toEqual(
      new Set(['fb-child', 'fb-sire', 'fb-dam', 'fb-grand'])
    );

    const answers = await adapter.queryPedigreeBranchAncestorsExist([
      'fb-child',
      'fb-orphan',
      'fb-archived',
    ]);
    expect(answers).toEqual({ 'fb-child': true, 'fb-orphan': false, 'fb-archived': true });
  });
});
