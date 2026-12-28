// @vitest-environment jsdom
/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Offloaded herds live in OPFS cold store as bundles, and a breeder restores,
 * downloads or deletes them from the Recovery panel. Each action either brings animals back or
 * removes their only copy, so every outcome has to be exercised and its message pinned.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Archived herd bundle actions in `useWorkspaceStore` (this file).
 *
 * `restoreColdStoreBundle` reloads a fresh base before merging, so a restore never writes over a
 * newer snapshot; the merge itself lives in `domain/backupVault` and is left real here. The store
 * then deletes the archive unless asked to keep it, clears the wiped-recovery banner, and reports the
 * restored counts. `downloadColdStoreBundle` and `deleteColdStoreBundle` cover the other two
 * fates of that file, including the stub animals whose `offloadedColdKey` has to be cleared so the
 * app stops offering a restore that no longer exists. Only the OPFS cold store functions and the direct
 * blob download are mocked, because jsdom has no OPFS and no download.
 */

import 'fake-indexeddb/auto';
import { act, renderHook, waitFor } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import type { UnpackedColdStoreBundle } from '../../domain/backupVault';
import { makeAnimal, makeEmptySnapshot } from '../../domain/__tests__/testFixtures';
import { useWorkspaceStore } from '../useWorkspaceStore';
import { createMemoryStorageAdapter } from './support/memoryStorageAdapter';

const TS = '2026-01-15T12:00:00.000Z';

/** Controllable OPFS cold store layer; the rest of `opfsStorage` stays real. */
const archives = vi.hoisted(() => ({
  load: vi.fn(),
  remove: vi.fn(),
  readBlob: vi.fn(),
}));

vi.mock('../../storage/opfsStorage', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../../storage/opfsStorage')>();
  return {
    ...actual,
    loadOpfsColdBundle: (...args: unknown[]) => archives.load(...args),
    deleteOpfsColdBundle: (...args: unknown[]) => archives.remove(...args),
    readOpfsColdBundleBlob: (...args: unknown[]) => archives.readBlob(...args),
  };
});

const files = vi.hoisted(() => ({ downloadBlob: vi.fn() }));

vi.mock('@utils/webFileActions', async (importOriginal) => {
  const actual = await importOriginal<typeof import('@utils/webFileActions')>();
  return {
    ...actual,
    downloadBlobDirect: (...args: unknown[]) => files.downloadBlob(...args),
  };
});

function makeBundle(overrides: Partial<UnpackedColdStoreBundle> = {}): UnpackedColdStoreBundle {
  return {
    coldKey: 'archive-1',
    createdAtIso: TS,
    schemaVersion: 1,
    checksumSha256: 'checksum',
    animals: [],
    animalPhotos: [],
    careLogs: [],
    ...overrides,
  };
}

function loadedBundle(bundle: UnpackedColdStoreBundle) {
  return {
    indexEntry: null,
    unpacked: bundle,
    zipBytes: new Uint8Array([1, 2, 3]),
  };
}

const photo = {
  id: 'photo-1',
  species: 'Rabbit',
  animalId: 'stub-1',
  isPrimary: true,
  sortOrder: 0,
  caption: '',
  originalFileName: 'front.jpg',
  mimeType: 'image/jpeg',
  width: 800,
  height: 600,
  originalBytes: 1000,
  storedBytes: 500,
  thumbnailDataUrl: 'data:image/jpeg;base64,thumb',
  dataUrl: 'data:image/jpeg;base64,full',
  createdAt: TS,
  updatedAt: TS,
};

const careLog = {
  id: 'log-1',
  species: 'Rabbit',
  animalId: 'stub-1',
  dateIso: '2026-02-02',
  type: 'Weight Check' as const,
  title: 'Weight check',
  weightGrams: 4000,
  showLegEarned: false,
  notes: '',
  createdAt: TS,
  updatedAt: TS,
};

const mountedViews: Array<{ unmount: () => void }> = [];

afterEach(async () => {
  archives.load.mockReset();
  archives.remove.mockReset();
  archives.readBlob.mockReset();
  files.downloadBlob.mockReset();
  await act(async () => {
    for (const view of mountedViews.splice(0)) view.unmount();
  });
});

async function bootStore(snapshotOverrides = {}) {
  const adapter = createMemoryStorageAdapter(makeEmptySnapshot(snapshotOverrides));
  const view = renderHook(() => useWorkspaceStore({ storageAdapter: adapter }));
  mountedViews.push(view);
  await waitFor(() => expect(view.result.current.isLoading).toBe(false), { timeout: 10_000 });
  await waitFor(() => expect(view.result.current.snapshot).not.toBeNull(), { timeout: 10_000 });
  return { view, adapter };
}

const offloadedStub = () =>
  makeAnimal('stub-1', {
    offloadedColdKey: 'archive-1',
    offloadedAtIso: '2026-01-10T00:00:00.000Z',
  });

describe('Archived herd bundles', () => {
  it('restores the bundle, clears the stub link and deletes the archive', async () => {
    archives.load.mockResolvedValue(
      loadedBundle(
        makeBundle({
          animals: [makeAnimal('restored-1'), makeAnimal('restored-2')],
          animalPhotos: [photo],
          careLogs: [careLog],
        })
      )
    );
    archives.remove.mockResolvedValue(undefined);
    const { view } = await bootStore({ animals: [offloadedStub()] });

    await act(async () => {
      await view.result.current.restoreColdStoreBundle('archive-1');
    });

    const snapshot = view.result.current.snapshot;
    expect(snapshot?.animals.map((a) => a.id).sort()).toEqual(['restored-1', 'restored-2', 'stub-1']);
    expect(snapshot?.animalPhotos.map((p) => p.id)).toEqual(['photo-1']);
    expect(snapshot?.careLogs.map((l) => l.id)).toEqual(['log-1']);
    expect(archives.remove).toHaveBeenCalledWith('archive-1');
    expect(view.result.current.statusMessage).toBe(
      'Restored 2 animal(s), 1 photo(s), and 1 care log(s).'
    );
  });

  it('keeps the archive when the caller asked for a copy rather than a move', async () => {
    archives.load.mockResolvedValue(loadedBundle(makeBundle({ animals: [makeAnimal('restored-1')] })));
    const { view } = await bootStore();

    await act(async () => {
      await view.result.current.restoreColdStoreBundle('archive-1', {
        deleteColdBundleAfterRestore: false,
      });
    });

    expect(archives.remove).not.toHaveBeenCalled();
    expect(view.result.current.snapshot?.animals.map((a) => a.id)).toEqual(['restored-1']);
  });

  it('restores archived animals as active when the breeder asked for that', async () => {
    const archivedAnimal = makeAnimal('restored-1', { status: 'Archived', archived: true });
    archives.load.mockResolvedValue(loadedBundle(makeBundle({ animals: [archivedAnimal] })));
    const { view } = await bootStore();

    await act(async () => {
      await view.result.current.restoreColdStoreBundle('archive-1', {
        restoreToActiveStatus: true,
      });
    });

    const restored = view.result.current.snapshot?.animals.find((a) => a.id === 'restored-1');
    expect(restored?.status).toBe('Active');
    expect(restored?.archived).toBe(false);
    expect(restored?.offloadedColdKey).toBeUndefined();
  });

  it('reports a bundle that could not be read without touching the barn', async () => {
    archives.load.mockResolvedValue(null);
    const { view, adapter } = await bootStore({ animals: [offloadedStub()] });
    const before = await adapter.loadSnapshot();

    await act(async () => {
      await view.result.current.restoreColdStoreBundle('archive-1');
    });

    expect(await adapter.loadSnapshot()).toEqual(before);
    expect(archives.remove).not.toHaveBeenCalled();
    expect(view.result.current.statusMessage).toBe(
      'The offloaded animals could not be loaded or verified.'
    );
  });

  it('reports a corrupt bundle and rethrows so the caller can stay on the panel', async () => {
    archives.load.mockRejectedValue(new Error('corrupt zip'));
    const { view } = await bootStore();

    await act(async () => {
      await expect(view.result.current.restoreColdStoreBundle('archive-1')).rejects.toThrow(
        'corrupt zip'
      );
    });

    expect(view.result.current.errorMessage).toBe(
      'Could not restore offloaded animals. Nothing was saved; try again.'
    );
  });

  it('downloads the bundle under the name stored with it', async () => {
    const blob = new Blob(['zip'], { type: 'application/zip' });
    archives.readBlob.mockResolvedValue({ fileName: 'meadowbrook-herd.zip', blob });
    files.downloadBlob.mockResolvedValue(undefined);
    const { view } = await bootStore();

    await act(async () => {
      await view.result.current.downloadColdStoreBundle('archive-1');
    });

    expect(archives.readBlob).toHaveBeenCalledWith('archive-1');
    expect(files.downloadBlob).toHaveBeenCalledWith('meadowbrook-herd.zip', blob);
    expect(view.result.current.statusMessage).toBe('Downloaded meadowbrook-herd.zip.');
  });

  it('says so when the archive file is gone', async () => {
    archives.readBlob.mockResolvedValue(null);
    const { view } = await bootStore();

    await act(async () => {
      await expect(view.result.current.downloadColdStoreBundle('archive-1')).rejects.toThrow(
        'Could not find the saved offload file. Reload and try again.'
      );
    });

    expect(files.downloadBlob).not.toHaveBeenCalled();
    expect(view.result.current.statusMessage).toBe(
      'Could not find the saved offload file. Reload and try again.'
    );
  });

  it('deletes the archive and releases the stub animals that pointed at it', async () => {
    archives.remove.mockResolvedValue(undefined);
    const { view } = await bootStore({ animals: [offloadedStub(), makeAnimal('live-1')] });

    await act(async () => {
      await view.result.current.deleteColdStoreBundle('archive-1');
    });

    const snapshot = view.result.current.snapshot;
    const stub = snapshot?.animals.find((a) => a.id === 'stub-1');
    expect(stub?.offloadedColdKey).toBe('');
    expect(stub?.offloadedAtIso).toBe('');
    expect(snapshot?.animals.find((a) => a.id === 'live-1')?.offloadedColdKey).toBeUndefined();
    expect(archives.remove).toHaveBeenCalledWith('archive-1');
    expect(view.result.current.statusMessage).toBe('Deleted the offloaded animals from this browser.');
  });

  it('reports a failed archive delete and keeps the stub link', async () => {
    archives.remove.mockRejectedValue(new Error('archive is read-only'));
    const { view } = await bootStore({ animals: [offloadedStub()] });

    await act(async () => {
      await expect(view.result.current.deleteColdStoreBundle('archive-1')).rejects.toThrow(
        'archive is read-only'
      );
    });

    expect(view.result.current.errorMessage).toBe(
      'Could not delete offloaded animals. Nothing was saved; try again.'
    );
    expect(view.result.current.snapshot?.animals[0].offloadedColdKey).toBe('archive-1');
  });
});
