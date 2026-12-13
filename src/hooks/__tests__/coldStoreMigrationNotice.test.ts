// @vitest-environment jsdom
/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: If the code that moves an old build's saved photos and logs cannot even load,
 * the keeper still gets one plain line saying the cold store was not reached and nothing was deleted.
 * The old files stay where they are, so the next start can try again.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * The rejected-import door of the cold-store move (`src/domain/coldStoreNotice.ts`).
 *
 * `loadStartupWorkspace` loads the migrator with `await import()`. When that import rejects, the move
 * never ran, and that is the one case where a keeper's old bundles stay unreachable with nothing else
 * on screen to say so — so the branch returns the same line a failed move returns. This file proves
 * three things: the line reaches the screen through `useStartupHydration`, the old files are untouched,
 * and no cold index is written (the next boot must still see the move as unfinished).
 */

import { renderHook, waitFor } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';

// A rejected import is the case under test: the factory throws, so `await import()` rejects.
vi.mock('../../storage/coldStoreMigration', () => {
  throw new Error('simulated cold-store migrator chunk failure');
});

import { writeFileToOpfsDir } from '@engine/storage/opfsStream';
import { COLD_STORE_MIGRATION_FAILED_NOTICE } from '../../domain/coldStoreNotice';
import { makeEmptySnapshot } from '../../domain/__tests__/testFixtures';
import { createInMemoryOpfsMock } from '../../storage/__tests__/support/inMemoryOpfs';
import { setOpfsRootResolverForTest } from '../../storage/opfsStorage';
import type { StorageAdapter } from '../../storage/storageAdapter';
import { loadStartupWorkspace, useStartupHydration } from '../workspaceStore/useStartupHydration';

type OpfsMock = ReturnType<typeof createInMemoryOpfsMock>;

/**
 * The old folder name, read from the migrator's one constant through `importActual` — that bypasses
 * this file's throwing mock, so the retired word is not spelled a second time here.
 */
async function oldFolderName(): Promise<string> {
  const actual = await vi.importActual<typeof import('../../storage/coldStoreMigration')>(
    '../../storage/coldStoreMigration'
  );
  return actual.LEGACY_COLD_DIR;
}

async function seedOldFolder(mock: OpfsMock): Promise<void> {
  const folder = await oldFolderName();
  const legacyDir = await mock.rootHandle.getDirectoryHandle(folder, { create: true });
  // Plain text payloads: this test never unpacks the bundle, only that the move left it alone.
  await writeFileToOpfsDir(legacyDir, 'bundle.legacy.zip', 'legacy bundle bytes');
  await writeFileToOpfsDir(
    legacyDir,
    `${folder}-index.json`,
    JSON.stringify([{ coldKey: 'bundle', fileName: 'bundle.legacy.zip', animals: [] }])
  );
}

function makeAdapter(): StorageAdapter {
  return {
    initialize: async () => makeEmptySnapshot(),
    getWipedRecoveryContext: () => null,
    getCorruptionRecoveryNotice: () => null,
    getNewerSchemaNotice: () => null,
  } as unknown as StorageAdapter;
}

function makeHydrationDeps(adapter: StorageAdapter) {
  const setters = {
    setSnapshot: vi.fn(),
    setIsLoading: vi.fn(),
    setWipedRecoveryContext: vi.fn(),
    setErrorMessage: vi.fn(),
    setStartupSchemaNotice: vi.fn(),
    setStatusMessage: vi.fn(),
    setPedigreeGenerations: vi.fn(),
    setActiveSpeciesName: vi.fn(),
    setSelectedAnimalId: vi.fn(),
    setHighlightedCageId: vi.fn(),
    setHighlightedTaskId: vi.fn(),
    setRoute: vi.fn(),
    setStorageStatus: vi.fn(),
    setSyncConflicts: vi.fn(),
  };
  return {
    setters,
    deps: {
      adapterRef: { current: adapter },
      snapshotRef: { current: null },
      syncConflictsRef: { current: [] },
      refreshVaultAndColdStore: async () => {},
      ensureMaxRevIndexInitialized: async () => {},
      enqueueStoreMutation: <T>(task: () => Promise<T>) => task(),
      ...setters,
    },
  };
}

afterEach(() => {
  setOpfsRootResolverForTest(null);
});

describe('cold-store migrator — rejected import', () => {
  it('carries the move-failed line on the loaded result and leaves the old files alone', async () => {
    const mock = createInMemoryOpfsMock();
    setOpfsRootResolverForTest(async () => mock.rootHandle);
    await seedOldFolder(mock);

    const result = await loadStartupWorkspace(makeAdapter(), {
      refreshVaultAndColdStore: async () => {},
    });

    expect(result.kind).toBe('loaded');
    if (result.kind !== 'loaded') return;
    // The failed move travels on the corruption channel: one plain line, the same one a failed move shows.
    expect(result.corruptionNotice).toBe(COLD_STORE_MIGRATION_FAILED_NOTICE);

    // Nothing moved: the bundle and index are still there, and no cold index claims the move finished.
    expect(mock.rootNode.dirs.get(await oldFolderName())?.files.size).toBe(2);
    expect(mock.rootNode.dirs.get('cold')?.files.has('cold-index.json')).not.toBe(true);
  });

  it('shows that line on screen through useStartupHydration', async () => {
    const mock = createInMemoryOpfsMock();
    setOpfsRootResolverForTest(async () => mock.rootHandle);
    await seedOldFolder(mock);

    const { deps, setters } = makeHydrationDeps(makeAdapter());
    const view = renderHook(() =>
      useStartupHydration(deps as unknown as Parameters<typeof useStartupHydration>[0])
    );

    await waitFor(() =>
      expect(setters.setErrorMessage).toHaveBeenCalledWith(COLD_STORE_MIGRATION_FAILED_NOTICE)
    );
    expect(mock.rootNode.dirs.get(await oldFolderName())?.files.size).toBe(2);

    view.unmount();
  });
});
