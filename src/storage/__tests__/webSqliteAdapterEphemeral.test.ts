/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: In Private Browsing, Lockdown Mode or a browser that has refused
 * IndexedDB, the app still has to work: a breeder can look at their herd and add a record for this
 * session, but nothing is written to disk. Every write in the SQLite adapter has a branch for that
 * mode, and the export button still has to produce a real `.sqlite` file from memory. If any of
 * those branches silently tried to persist, the whole save would fail and the screen would look
 * broken instead of merely temporary.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * `WebSqliteAdapter` with no IndexedDB available: `initialize` takes the ephemeral path (empty
 * workspace shell, in-memory SQLite), `isEphemeralMode()` reports it, no write tries to reach persistence,
 * a second adapter is fully independent, and `exportRawSqliteBytes` still yields a real database
 * that `inspectRawSqliteBytes` can read back.
 */

import path from 'node:path';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

vi.mock('sql.js/dist/sql-wasm.wasm?url', () => ({
  default: path.resolve(process.cwd(), 'node_modules/sql.js/dist/sql-wasm.wasm'),
}));

import type { Animal } from '../../domain/models';
import { WebSqliteAdapter } from '../webSqliteAdapter';

function makeAnimal(id: string, name: string): Animal {
  const now = '2026-04-01T12:00:00.000Z';
  return {
    id,
    tattoo: id.toUpperCase(),
    name,
    species: 'Rabbit',
    breed: 'Rex',
    variety: 'Castor',
    sex: 'Male',
    status: 'Active',
    archived: false,
    needsAttention: false,
    ignoredConflicts: [],
    birthDateIso: '2025-05-01',
    weightGrams: 3400,
    genotype: [],
    genotypeRaw: '',
    rufusLevel: '',
    suspectedCarrierOf: [],
    confirmedCarrierOf: [],
    clearedCarrierOf: [],
    registrationNumber: '',
    grandChampionNumber: '',
    legsCount: 0,
    cageLocation: 'R-1',
    breederName: 'Copper Creek',
    ownerName: 'Copper Creek',
    ownershipType: 'Owned',
    culled: false,
    cullDateIso: '',
    cullReason: '',
    deceasedDateIso: '',
    deathCause: '',
    soldDateIso: '',
    salePriceCents: 0,
    purchaseCostCents: 0,
    buyerName: '',
    sireId: '',
    damId: '',
    notes: '',
    createdAt: now,
    updatedAt: now,
  };
}

beforeEach(() => {
  // jsdom exposes no IndexedDB, which is exactly the Private Browsing / Lockdown Mode shape.
  vi.stubGlobal('indexedDB', undefined);
});

afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

describe('ephemeral SQLite mode (no IndexedDB)', () => {
  it('boots an empty workspace in memory and says the session is ephemeral', async () => {
    const adapter = new WebSqliteAdapter('ephemeral-tab');
    const snapshot = await adapter.initialize({ lightweightPhotos: true });

    expect(adapter.isEphemeralMode()).toBe(true);
    // No automatic path may seed sample data: the shell holds the preset species and no records.
    expect(snapshot.animals).toEqual([]);
    expect(snapshot.speciesProfiles.length).toBeGreaterThan(0);
    // The empty shell is itself the first write, so the epoch starts at 1 and never persists.
    expect(adapter.getLoadedEpoch()).toBe(1);
    expect(adapter.getWipedRecoveryContext()).toBeNull();
    expect(adapter.getCorruptionRecoveryNotice()).toBeNull();
  });

  it('keeps writes for the session without attempting to reach a disk', async () => {
    const adapter = new WebSqliteAdapter('ephemeral-writes');
    await adapter.initialize({ lightweightPhotos: true });

    await adapter.saveAnimal(makeAnimal('eph-1', 'Ephemeral Doe'));
    const loaded = await adapter.loadSnapshot({ lightweightPhotos: true });

    expect(loaded.animals.some((animal) => animal.id === 'eph-1')).toBe(true);
    // Nothing to sync from: there is no persisted epoch to be stale against.
    await expect(adapter.syncFromPersistedStorageIfStale()).resolves.toBe(false);
  });

  it('deletes for the session and leaves the rest of the herd alone', async () => {
    const adapter = new WebSqliteAdapter('ephemeral-deletes');
    await adapter.initialize({ lightweightPhotos: true });
    await adapter.saveAnimal(makeAnimal('eph-keep-1', 'Kept Doe'));
    await adapter.saveAnimal(makeAnimal('eph-keep-2', 'Kept Buck'));

    await adapter.saveAnimal(makeAnimal('eph-delete', 'Temporary'));
    await adapter.deleteAnimal('eph-delete');

    const loaded = await adapter.loadSnapshot({ lightweightPhotos: true });
    expect(loaded.animals.some((animal) => animal.id === 'eph-delete')).toBe(false);
    expect(loaded.animals.some((animal) => animal.id === 'eph-keep-1')).toBe(true);
    expect(loaded.animals.some((animal) => animal.id === 'eph-keep-2')).toBe(true);
  });

  it('still exports a real SQLite file from memory', async () => {
    const adapter = new WebSqliteAdapter('ephemeral-export');
    await adapter.initialize({ lightweightPhotos: true });
    await adapter.saveAnimal(makeAnimal('eph-export', 'Exported Doe'));

    const bytes = await adapter.exportRawSqliteBytes();

    expect(bytes).toBeInstanceOf(Uint8Array);
    expect(String.fromCharCode(...bytes!.slice(0, 5))).toBe('SQLit');
    const inspected = await adapter.inspectRawSqliteBytes(bytes!, { lightweightPhotos: true });
    expect(inspected.animals.some((animal) => animal.id === 'eph-export')).toBe(true);
  });

  it('replaces the whole in-memory snapshot in one write', async () => {
    const adapter = new WebSqliteAdapter('ephemeral-replace');
    const initial = await adapter.initialize({ lightweightPhotos: true });
    await adapter.saveAnimal(makeAnimal('eph-replace', 'Original Doe'));
    const kept = (await adapter.loadSnapshot({ lightweightPhotos: true })).animals[0];

    await adapter.replaceSnapshot({
      ...initial,
      animals: [{ ...kept, name: 'Replaced Doe' }],
      animalPhotos: [],
    });
    const loaded = await adapter.loadSnapshot({ lightweightPhotos: true });

    expect(loaded.animals).toHaveLength(1);
    expect(loaded.animals[0].id).toBe(kept.id);
    expect(loaded.animals[0].name).toBe('Replaced Doe');
  });

  it('imports raw SQLite bytes into a second ephemeral tab', async () => {
    const source = new WebSqliteAdapter('ephemeral-source');
    await source.initialize({ lightweightPhotos: true });
    await source.saveAnimal(makeAnimal('eph-copied', 'Copied Doe'));
    const bytes = await source.exportRawSqliteBytes();

    const target = new WebSqliteAdapter('ephemeral-target');
    await target.initialize({ lightweightPhotos: true });
    const imported = await target.importRawSqliteBytes(bytes!, { lightweightPhotos: true });

    expect(target.isEphemeralMode()).toBe(true);
    expect(imported.animals.some((animal) => animal.id === 'eph-copied')).toBe(true);
  });

  it('answers empty and missing lookups without a disk behind them', async () => {
    const adapter = new WebSqliteAdapter('ephemeral-lookups');
    await adapter.initialize({ lightweightPhotos: true });

    await expect(adapter.loadAnimalPhotoDataUrlsBatch([])).resolves.toEqual({});
    await expect(adapter.loadAnimalPhotoDataUrl('no-such-photo')).resolves.toBeNull();
    await expect(adapter.loadFeedBatchTagPhotoDataUrl('')).resolves.toBeNull();
    await expect(adapter.loadFeedBatchTagPhotoDataUrl('no-such-batch')).resolves.toBeNull();
    await expect(adapter.loadLedgerEntryReceiptPhotoDataUrl('no-such-entry')).resolves.toBeNull();
  });

  it('keeps two ephemeral adapters completely independent', async () => {
    const tabA = new WebSqliteAdapter('ephemeral-a');
    const tabB = new WebSqliteAdapter('ephemeral-b');
    await tabA.initialize({ lightweightPhotos: true });
    await tabB.initialize({ lightweightPhotos: true });

    await tabA.saveAnimal(makeAnimal('eph-only-a', 'Only In A'));

    const bSnapshot = await tabB.loadSnapshot({ lightweightPhotos: true });
    expect(bSnapshot.animals.some((animal) => animal.id === 'eph-only-a')).toBe(false);
  });
});
