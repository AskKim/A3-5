// @vitest-environment jsdom
/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The Storage Stress page's Export button. Before any run there is nothing to
 * export; after a run it saves the marked workspace as a timestamped JSON file with only the tool's
 * own species.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * `StorageStressPage` against a fake adapter and storage port, with `downloadTextFile` recorded
 * instead of writing a browser download. The run is the real Small preset and the real export
 * envelope, so the assertion checks the file a keeper would open.
 */

import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { STRESS_SPECIES } from '../../domain/storageStress';
import { makeEmptySnapshot } from '../../domain/__tests__/testFixtures';
import type { WorkspaceSnapshot } from '../../domain/models';
import { buildAdminStorageStressServices } from '../../app/adminViewHost';
import { StorageStressPage, type StorageStressStorePort } from '../StorageStressPage';

const deps = vi.hoisted(() => ({
  downloads: [] as Array<{ filename: string; content: string; mimeType: string }>,
}));

vi.mock('@utils/webFileActions', async (importOriginal) => {
  const actual = await importOriginal<typeof import('@utils/webFileActions')>();
  return {
    ...actual,
    downloadTextFile: async (filename: string, content: string, mimeType: string) => {
      deps.downloads.push({ filename, content, mimeType });
    },
  };
});

vi.mock('../../app/ports/storageStress', () => {
  const adapter = {
    saveSpeciesProfile: async () => {},
    deleteSpeciesProfile: async () => {},
    saveAnimalsBatch: async () => {},
    saveBreeding: async () => {},
    saveAnimalPhotosBatch: async () => {},
    deleteAnimalsBatch: async () => {},
    deleteBreeding: async () => {},
    deleteAnimalPhoto: async () => {},
  };
  return {
    STORAGE_STRESS_STORAGE_PORT: {
      hasLocalBackupStore: () => true,
      saveRollingBackup: async () => {},
      readUsageBytes: async () => 11 * 1024 * 1024,
      readStorageEstimate: async () => null,
      resetRunBytesWritten: () => {},
      readRunBytesWritten: () => 0,
      releaseStressCopies: async () => {},
      describeDevice: () => 'Tier 3 · Phone · ~4 GB browser RAM',
    },
    getStorageStressAdapter: () => adapter,
  };
});

function renderPage(snapshot: WorkspaceSnapshot = makeEmptySnapshot()) {
  const store = { snapshot } as unknown as StorageStressStorePort;
  return render(
    <StorageStressPage
      onBackToAdmin={() => undefined}
      store={store}
      services={buildAdminStorageStressServices()}
    />
  );
}

beforeEach(() => {
  window.localStorage.clear();
  deps.downloads.length = 0;
});

afterEach(() => {
  cleanup();
  window.localStorage.clear();
});

describe('storage stress export', () => {
  it('does nothing before a run when the workspace has no stress rows', async () => {
    renderPage();

    fireEvent.click(screen.getByRole('button', { name: 'Export the bloat workspace' }));
    await Promise.resolve();

    expect(deps.downloads).toEqual([]);
  });

  it('exports the bloat workspace a Small run wrote as a timestamped JSON backup', async () => {
    renderPage();

    fireEvent.click(screen.getByRole('button', { name: /^Small/ }));
    await waitFor(() => expect(screen.getByText(/^Finished: Small$/)).toBeTruthy(), {
      timeout: 20_000,
    });

    fireEvent.click(screen.getByRole('button', { name: 'Export the bloat workspace' }));
    await waitFor(() => expect(deps.downloads).toHaveLength(1));

    const download = deps.downloads[0];
    expect(download.filename).toMatch(
      /^storage-stress-\d{4}-\d{2}-\d{2}T\d{2}-\d{2}-\d{2}\.JSON$/
    );
    expect(download.mimeType).toBe('application/json');

    const parsed = JSON.parse(download.content) as {
      animals: Array<{ species: string; id: string }>;
      speciesProfiles: Array<{ name: string }>;
      animalPhotos: Array<{ id: string }>;
    };
    expect(parsed.animals.length).toBeGreaterThan(0);
    expect(parsed.animals.every((animal) => animal.species === STRESS_SPECIES)).toBe(true);
    expect(parsed.speciesProfiles.map((profile) => profile.name)).toEqual([STRESS_SPECIES]);
    expect(parsed.animalPhotos.length).toBeGreaterThan(0);
  });
});
