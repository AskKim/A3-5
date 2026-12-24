// @vitest-environment jsdom
/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: When the database looks wrong, the breeder has three blunt tools — repair the
 * structure, reconnect to the database, or wipe the browser caches and rebuild. Each one is offered
 * with a safety backup and each one has to say exactly what it did, because the alternative is a
 * breeder who believes their records are gone (or safe) when neither is true. The same care goes for
 * loading sample herds, deleting testing data, clearing records and restoring factory defaults.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Diagnostics and species cleanup actions in `useWorkspaceStore` (this file):
 * `runHealthCheckAndRepair`, `resetDatabaseConnection`, `purgeCorruptedCachesAndRecover`,
 * `seedSpeciesSampleData`, `deleteSpeciesTestingData`, `clearAllRecordsKeepSpecies` and
 * `restoreFactoryDefaults`.
 *
 * The health repair runs against a snapshot damaged *after* boot so the deferred startup auto-repair
 * cannot swallow the fixture first: the damaged snapshot is seeded into the adapter and pulled back in
 * through `resetDatabaseConnection`. The pre-recovery ZIP build is mocked because jsdom has no OPFS
 * worker, and the download is mocked because jsdom has no file sink.
 */

import 'fake-indexeddb/auto';
import { act, renderHook, waitFor } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { PREDEFINED_SPECIES_PRESETS, type WorkspaceSnapshot } from '../../domain/models';
import { makeAnimal, makeEmptySnapshot } from '../../domain/__tests__/testFixtures';
import { useWorkspaceStore } from '../useWorkspaceStore';
import {
  createMemoryStorageAdapter,
  type MemoryStorageAdapter,
} from './support/memoryStorageAdapter';

/** The off-thread ZIP builder needs OPFS and a Worker, neither of which jsdom has. */
const worker = vi.hoisted(() => ({ buildZip: vi.fn() }));

vi.mock('../../storage/offThreadWorkerClient', () => ({
  buildCompleteBackupZipToOpfsTmpOffThread: (...args: unknown[]) => worker.buildZip(...args),
}));

/** The download sink, which jsdom cannot perform. */
const files = vi.hoisted(() => ({ downloadTemp: vi.fn() }));

vi.mock('@utils/webFileActions', async (importOriginal) => {
  const actual = await importOriginal<typeof import('@utils/webFileActions')>();
  return {
    ...actual,
    downloadTempOpfsExport: (...args: unknown[]) => files.downloadTemp(...args),
  };
});

const mountedViews: Array<{ unmount: () => void }> = [];

afterEach(async () => {
  worker.buildZip.mockReset();
  files.downloadTemp.mockReset();
  // Several actions fire `refreshVaultAndColdStore()` without awaiting it. Let those chains settle
  // while the jsdom environment is still alive, otherwise a late setState reaches React after the
  // file's teardown and fails with `ReferenceError: window is not defined` in CI (the suite still
  // reports every test passed, but vitest exits 1 on the unhandled error).
  for (let tick = 0; tick < 4; tick += 1) {
    await act(async () => {
      await new Promise((resolve) => setTimeout(resolve, 0));
    });
  }
  await act(async () => {
    for (const view of mountedViews.splice(0)) view.unmount();
  });
});

async function bootStore(snapshot: WorkspaceSnapshot = makeEmptySnapshot()) {
  const adapter = createMemoryStorageAdapter(snapshot);
  const view = renderHook(() => useWorkspaceStore({ storageAdapter: adapter }));
  mountedViews.push(view);
  await waitFor(() => expect(view.result.current.isLoading).toBe(false), { timeout: 10_000 });
  await waitFor(() => expect(view.result.current.snapshot).not.toBeNull(), { timeout: 10_000 });
  // Let the deferred startup probes (health auto-repair included) run and settle before a test
  // deliberately damages the snapshot.
  await act(async () => {
    await new Promise((resolve) => setTimeout(resolve, 10));
  });
  return { view, adapter };
}

function snapshotWithAnimal(animalOverrides: Parameters<typeof makeAnimal>[1] = {}) {
  return makeEmptySnapshot({ animals: [makeAnimal('animal-1', animalOverrides)] });
}

function makePhoto(id: string, animalId: string) {
  return {
    id,
    species: 'Rabbit',
    animalId,
    isPrimary: true,
    sortOrder: 0,
    caption: '',
    originalFileName: `${id}.jpg`,
    mimeType: 'image/jpeg',
    width: 8,
    height: 8,
    originalBytes: 4,
    storedBytes: 4,
    thumbnailDataUrl: 'data:image/jpeg;base64,AAAA',
    dataUrl: 'data:image/jpeg;base64,AAAA',
    createdAt: '2026-01-01T00:00:00.000Z',
    updatedAt: '2026-01-01T00:00:00.000Z',
  };
}

type PurgeResult = {
  cachesCleared: number;
  serviceWorkersUnregistered: number;
  backupFilename: string | null;
  backupFailed: boolean;
};

/** Records replace-snapshot calls so a test can prove an action wrote nothing. */
function trackReplace(adapter: MemoryStorageAdapter) {
  const original = adapter.replaceSnapshot;
  const spy = vi.fn(async (snapshot: WorkspaceSnapshot) => {
    await original(snapshot);
  });
  adapter.replaceSnapshot = spy;
  return spy;
}

async function failNextReplace(adapter: MemoryStorageAdapter): Promise<() => void> {
  const original = adapter.replaceSnapshot;
  adapter.replaceSnapshot = async () => {
    throw new Error('disk full');
  };
  return () => {
    adapter.replaceSnapshot = original;
  };
}

describe('Database health repair', () => {
  it('reports a clean scan without writing anything', async () => {
    const { view, adapter } = await bootStore(snapshotWithAnimal());
    const replace = trackReplace(adapter);

    let applied = -1;
    await act(async () => {
      const result = await view.result.current.runHealthCheckAndRepair();
      applied = result?.repairsApplied.length ?? -1;
    });

    expect(applied).toBe(0);
    expect(view.result.current.statusMessage).toBe(
      'Database health scan finished — no structural issues needed repair.'
    );
    expect(replace).not.toHaveBeenCalled();
  });

  it('repairs a damaged record through a safety snapshot and reloads', async () => {
    const { view, adapter } = await bootStore(snapshotWithAnimal());
    const damaged = snapshotWithAnimal({ weightGrams: -4, sireId: 'missing-sire' });
    await adapter.replaceSnapshot(damaged);
    await act(async () => {
      await view.result.current.resetDatabaseConnection();
    });
    expect(view.result.current.snapshot?.animals[0].weightGrams).toBe(-4);

    let repairs: string[] = [];
    await act(async () => {
      const result = await view.result.current.runHealthCheckAndRepair();
      repairs = result?.repairsApplied ?? [];
    });

    expect(repairs).toHaveLength(2);
    expect(view.result.current.snapshot?.animals[0].weightGrams).toBe(0);
    expect(view.result.current.snapshot?.animals[0].sireId).toBe('');
    expect(view.result.current.statusMessage).toBe(
      'Database health repair complete (2 fix(es) applied safely with zero data loss).'
    );
  });

  it('surfaces a failed repair and rethrows so the caller sees it', async () => {
    const { view, adapter } = await bootStore(snapshotWithAnimal());
    await adapter.replaceSnapshot(snapshotWithAnimal({ weightGrams: -4 }));
    await act(async () => {
      await view.result.current.resetDatabaseConnection();
    });
    const restore = await failNextReplace(adapter);

    let thrown: unknown = null;
    await act(async () => {
      try {
        await view.result.current.runHealthCheckAndRepair();
      } catch (err) {
        thrown = err;
      }
    });
    restore();

    expect(thrown).toBeInstanceOf(Error);
    expect(view.result.current.errorMessage).toBe(
      'Could not repair database health. Nothing was saved; try again.'
    );
  });
});

describe('Database connection reset', () => {
  it('reloads through initialize when the adapter exposes no reset hook', async () => {
    const { view } = await bootStore(snapshotWithAnimal());

    await act(async () => {
      await view.result.current.resetDatabaseConnection();
    });

    expect(view.result.current.snapshot?.animals).toHaveLength(1);
    expect(view.result.current.statusMessage).toBe(
      'Database connection reset. Your 1 animals and 0 photos are safe.'
    );
  });

  it('prefers the adapter reset hook when there is one', async () => {
    const { view, adapter } = await bootStore(snapshotWithAnimal());
    const reset = vi.fn(async () => makeEmptySnapshot());
    adapter.resetConnection = reset;

    await act(async () => {
      await view.result.current.resetDatabaseConnection();
    });

    expect(reset).toHaveBeenCalledWith({ lightweightPhotos: true });
    expect(view.result.current.snapshot?.animals).toHaveLength(0);
    expect(view.result.current.statusMessage).toBe(
      'Database connection reset. Your 0 animals and 0 photos are safe.'
    );
  });

  it('reports a failed reset and rejects so the card cannot show success', async () => {
    const { view, adapter } = await bootStore(snapshotWithAnimal());
    adapter.initialize = async () => {
      throw new Error('connection closed');
    };

    let thrown: unknown = null;
    await act(async () => {
      try {
        await view.result.current.resetDatabaseConnection();
      } catch (err) {
        thrown = err;
      }
    });

    expect(thrown).toBeInstanceOf(Error);
    expect(view.result.current.errorMessage).toBe(
      'Could not reset database connection. Nothing was saved; try again.'
    );
    expect(view.result.current.snapshot?.animals).toHaveLength(1);
  });
});

describe('Cache purge and recovery', () => {
  it('purges caches without a backup and keeps the herd', async () => {
    const { view } = await bootStore(snapshotWithAnimal());

    const results: PurgeResult[] = [];
    await act(async () => {
      results.push(
        await view.result.current.purgeCorruptedCachesAndRecover({
          downloadBackupFirst: false,
          rebuildLocalDb: false,
        })
      );
    });

    expect(results).toHaveLength(1);
    expect(results[0]).toEqual({
      cachesCleared: 0,
      serviceWorkersUnregistered: 0,
      backupFilename: null,
      backupFailed: false,
    });
    expect(worker.buildZip).not.toHaveBeenCalled();
    expect(view.result.current.snapshot?.animals).toHaveLength(1);
    expect(view.result.current.statusMessage).toBe(
      'Purged 0 browser cache(s) & 0 service worker(s) and reset DB connection (1 animals intact).'
    );
  });

  it('downloads a recovery backup and rebuilds a clean database when asked', async () => {
    const { view, adapter } = await bootStore(snapshotWithAnimal());
    worker.buildZip.mockResolvedValue({ path: 'opfs-export.zip' });
    files.downloadTemp.mockResolvedValue(undefined);
    adapter.rebuildCleanDatabase = async () => makeEmptySnapshot();

    const results: PurgeResult[] = [];
    await act(async () => {
      results.push(
        await view.result.current.purgeCorruptedCachesAndRecover({
          downloadBackupFirst: true,
          rebuildLocalDb: true,
        })
      );
    });

    expect(results).toHaveLength(1);
    const filename = results[0].backupFilename ?? '';
    expect(filename.startsWith('pedigree-recovery-backup-')).toBe(true);
    expect(filename.endsWith('.zip')).toBe(true);
    expect(files.downloadTemp).toHaveBeenCalledWith(filename, { path: 'opfs-export.zip' }, 'application/zip');
    expect(view.result.current.snapshot?.animals).toHaveLength(0);
    expect(view.result.current.statusMessage).toBe(
      `Purged caches (0) and rebuilt local DB cleanly. Retained backup: ${filename}. You can re-import your backup anytime via Restore (.ZIP).`
    );
  });

  it('keeps going when the pre-recovery backup cannot be built', async () => {
    const { view } = await bootStore(snapshotWithAnimal());
    worker.buildZip.mockRejectedValue(new Error('worker unavailable'));

    const results: PurgeResult[] = [];
    await act(async () => {
      results.push(
        await view.result.current.purgeCorruptedCachesAndRecover({
          downloadBackupFirst: true,
          rebuildLocalDb: false,
        })
      );
    });

    expect(results).toHaveLength(1);
    expect(results[0].backupFilename).toBeNull();
    expect(results[0].backupFailed).toBe(true);
    expect(files.downloadTemp).not.toHaveBeenCalled();
    expect(view.result.current.statusMessage).toBe(
      'Purged 0 browser cache(s) & 0 service worker(s) and reset DB connection (1 animals intact). The backup before purge could not be made; check your other backups.'
    );
  });
});

describe('Species sample seeding and cleanup', () => {
  it('seeds a predefined species herd into the workspace', async () => {
    const { view } = await bootStore();

    await act(async () => {
      await view.result.current.seedSpeciesSampleData('Rabbit');
    });

    expect(view.result.current.snapshot?.animals.length).toBeGreaterThan(0);
    expect(view.result.current.statusMessage).toBe(
      'Loaded 6-generation testing dataset for Rabbit.'
    );
  });

  it('reports a failed sample seed', async () => {
    const { view, adapter } = await bootStore();
    const restore = await failNextReplace(adapter);

    await act(async () => {
      await view.result.current.seedSpeciesSampleData('Rabbit');
    });
    restore();

    expect(view.result.current.errorMessage).toBe(
      'Could not load Rabbit testing dataset. Nothing was saved; try again.'
    );
  });

  it('says so when there is no testing data to delete', async () => {
    const { view } = await bootStore();

    await act(async () => {
      await view.result.current.deleteSpeciesTestingData('Rabbit');
    });

    expect(view.result.current.statusMessage).toBe('No testing records found in Rabbit.');
  });

  it('deletes a species testing herd and clears a selection it removed', async () => {
    const { view } = await bootStore();
    await act(async () => {
      await view.result.current.seedSpeciesSampleData('Rabbit');
    });
    const seededAnimalId = view.result.current.snapshot?.animals[0]?.id ?? '';
    expect(seededAnimalId).not.toBe('');
    await act(async () => {
      view.result.current.setSelectedAnimalId(seededAnimalId);
    });

    const before = view.result.current.snapshot?.animals.length ?? 0;
    await act(async () => {
      await view.result.current.deleteSpeciesTestingData('Rabbit');
    });
    const removed = before - (view.result.current.snapshot?.animals.length ?? 0);

    expect(removed).toBeGreaterThan(0);
    expect(view.result.current.selectedAnimalId).toBeNull();
    expect(view.result.current.snapshot?.animals).toHaveLength(0);
    expect(view.result.current.statusMessage).toContain('Deleted Rabbit testing data (');
  });

  it('reports a failed testing-data delete', async () => {
    const { view, adapter } = await bootStore();
    await act(async () => {
      await view.result.current.seedSpeciesSampleData('Rabbit');
    });
    const restore = await failNextReplace(adapter);

    await act(async () => {
      await view.result.current.deleteSpeciesTestingData('Rabbit');
    });
    restore();

    expect(view.result.current.errorMessage).toBe(
      'Could not delete Rabbit testing data. Nothing was saved; try again.'
    );
  });

  it('clears every record while keeping the configured species', async () => {
    const { view } = await bootStore(
      makeEmptySnapshot({
        animals: [makeAnimal('animal-1')],
        animalPhotos: [makePhoto('photo-1', 'animal-1')],
      })
    );

    await act(async () => {
      await view.result.current.clearAllRecordsKeepSpecies();
    });

    expect(view.result.current.snapshot?.animals).toHaveLength(0);
    expect(view.result.current.snapshot?.animalPhotos).toHaveLength(0);
    expect(view.result.current.snapshot?.speciesProfiles.map((p) => p.name)).toEqual([
      'Rabbit',
      'Sheep',
    ]);
    expect(view.result.current.statusMessage).toBe(
      'Deleted all animal, photo, breeding, and task data across all species.'
    );
  });

  it('reports a failed full clear', async () => {
    const { view, adapter } = await bootStore(snapshotWithAnimal());
    const restore = await failNextReplace(adapter);

    await act(async () => {
      await view.result.current.clearAllRecordsKeepSpecies();
    });
    restore();

    expect(view.result.current.errorMessage).toBe(
      'Could not clear all animal data. Nothing was saved; try again.'
    );
    expect(view.result.current.snapshot?.animals).toHaveLength(1);
  });

  it('restores factory defaults across every predefined species', async () => {
    const { view } = await bootStore(snapshotWithAnimal());
    await act(async () => {
      view.result.current.selectSpeciesWorkspace('Rabbit');
    });
    expect(view.result.current.route).toBe('dashboard');

    await act(async () => {
      await view.result.current.restoreFactoryDefaults();
    });

    expect(view.result.current.snapshot?.speciesProfiles).toHaveLength(
      PREDEFINED_SPECIES_PRESETS.length
    );
    expect(view.result.current.snapshot?.animals.length).toBeGreaterThan(0);
    expect(view.result.current.route).toBe('home');
    expect(view.result.current.statusMessage).toBe(
      'Restored app to factory settings, theme palette, and 9 starter species herds.'
    );
  });

  it('reports a failed factory reset', async () => {
    const { view, adapter } = await bootStore(snapshotWithAnimal());
    const restore = await failNextReplace(adapter);

    await act(async () => {
      await view.result.current.restoreFactoryDefaults();
    });
    restore();

    expect(view.result.current.errorMessage).toBe(
      'Could not restore factory defaults. Nothing was saved; try again.'
    );
  });
});
