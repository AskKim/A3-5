// @vitest-environment jsdom
/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * Extra Storage Stress run paths: a missing adapter, failing storage-estimate reads, a refused
 * release of stress copies, an unmount during a run, a refused edge-run record, and export when only
 * the snapshot carries the stress profile.
 */

import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { STRESS_SPECIES, buildStorageStressDataset } from '../../domain/storageStress';
import { makeEmptySnapshot } from '../../domain/__tests__/testFixtures';
import type { WorkspaceSnapshot } from '../../domain/models';
import { buildAdminStorageStressServices } from '../../app/adminViewHost';
import { StorageStressPage, type StorageStressStorePort } from '../StorageStressPage';

const LAST_RUN_KEY = 'pedigree.storageStress.lastRun.v1';

const deps = vi.hoisted(() => ({
  adapterPresent: true,
  estimateReject: false,
  estimateCalls: 0,
  usageReject: false,
  releaseReject: false,
  gate: null as Promise<void> | null,
  gateStarted: false,
  downloads: [] as Array<{ filename: string; content: string }>,
}));

vi.mock('@utils/webFileActions', async (importOriginal) => {
  const actual = await importOriginal<typeof import('@utils/webFileActions')>();
  return {
    ...actual,
    downloadTextFile: async (filename: string, content: string) => {
      deps.downloads.push({ filename, content });
    },
  };
});

vi.mock('../../app/ports/storageStress', () => {
  const adapter = {
    saveSpeciesProfile: async () => {},
    deleteSpeciesProfile: async () => {},
    saveAnimalsBatch: async () => {},
    saveBreedingsBatch: async () => {},
    saveBreeding: async () => {},
    saveAnimalPhotosBatch: async () => {},
    deleteAnimalsBatch: async () => {},
    deleteBreedingsBatch: async () => {},
    deleteBreeding: async () => {},
    deleteAnimalPhoto: async () => {},
    deleteAnimalPhotosBatch: async () => {},
  };
  return {
    STORAGE_STRESS_STORAGE_PORT: {
      hasLocalBackupStore: () => true,
      saveRollingBackup: async () => {
        if (deps.gate) {
          deps.gateStarted = true;
          await deps.gate;
        }
      },
      readUsageBytes: async () => {
        if (deps.usageReject) throw new Error('usage unavailable');
        return 12 * 1024 * 1024;
      },
      readStorageEstimate: async () => {
        if (deps.estimateReject && deps.estimateCalls++ === 0) throw new Error('estimate unavailable');
        return null;
      },
      resetRunBytesWritten: () => {},
      readRunBytesWritten: () => 0,
      releaseStressCopies: async () => {
        if (deps.releaseReject) throw new Error('release refused');
      },
      describeDevice: () => 'Tier 3 · Phone · ~4 GB browser RAM',
    },
    getStorageStressAdapter: () => (deps.adapterPresent ? adapter : null),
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
  deps.adapterPresent = true;
  deps.estimateReject = false;
  deps.estimateCalls = 0;
  deps.usageReject = false;
  deps.releaseReject = false;
  deps.gate = null;
  deps.gateStarted = false;
  deps.downloads.length = 0;
});

afterEach(() => {
  cleanup();
  window.localStorage.clear();
  vi.restoreAllMocks();
});

describe('Storage Stress run floor paths', () => {
  it('names the failure when the local database adapter is not open', async () => {
    deps.adapterPresent = false;
    renderPage();

    fireEvent.click(screen.getByRole('button', { name: /^Small/ }));

    const failure = await screen.findByRole('region', { name: /Failed: The write was refused/ });
    expect(failure.textContent).toContain('The local database is not open.');
  });

  it(
    'finishes and clears when estimate, usage and release calls fail',
    async () => {
    deps.estimateReject = true;
    renderPage();

    fireEvent.click(screen.getByRole('button', { name: /^Small/ }));
    await waitFor(() => expect(screen.getByText(/^Finished: Small$/)).toBeTruthy(), {
      timeout: 30_000,
    });

    deps.usageReject = true;
    deps.releaseReject = true;
    fireEvent.click(screen.getByRole('button', { name: /Clear the marked rows/ }));
    fireEvent.click(await screen.findByRole('button', { name: /Yes, remove/ }));

    await waitFor(() => expect(screen.getByText(/^Cleared$/)).toBeTruthy(), { timeout: 30_000 });
    expect(screen.getByText(/not reported by this browser before and after/)).toBeTruthy();
    },
    60_000
  );

  it('cancels its timer when the page unmounts mid-run', async () => {
    let release!: () => void;
    deps.gate = new Promise<void>((resolve) => {
      release = resolve;
    });
    const view = renderPage();

    fireEvent.click(screen.getByRole('button', { name: /^Small/ }));
    await waitFor(() => expect(deps.gateStarted).toBe(true));

    view.unmount();
    release();
    await Promise.resolve();
    expect(document.body.textContent).not.toContain('Finished: Small');
  });

  it('refuses the edge run when localStorage will not take the run record', async () => {
    vi.spyOn(Storage.prototype, 'setItem').mockImplementation((key: string) => {
      if (key === LAST_RUN_KEY) throw new DOMException('full', 'QuotaExceededError');
    });
    renderPage();

    fireEvent.click(screen.getByRole('button', { name: /Find the edge/ }));
    fireEvent.click(await screen.findByRole('button', { name: /Yes, find the edge/ }));

    expect(await screen.findByText('No room for the run record.')).toBeTruthy();
  });

  it('exports using the snapshot stress profile when no run dataset is in memory', async () => {
    const dataset = buildStorageStressDataset('small');
    expect(dataset).not.toBeNull();
    const base = makeEmptySnapshot();
    const snapshot = makeEmptySnapshot({
      speciesProfiles: [...base.speciesProfiles, dataset!.speciesProfile],
      animals: [...dataset!.animals],
      breedings: [...dataset!.breedings],
      animalPhotos: [...dataset!.photos],
    });
    renderPage(snapshot);

    fireEvent.click(screen.getByRole('button', { name: 'Export the bloat workspace' }));
    await waitFor(() => expect(deps.downloads).toHaveLength(1));

    const parsed = JSON.parse(deps.downloads[0].content) as {
      animals: Array<{ species: string }>;
      speciesProfiles: Array<{ name: string }>;
    };
    expect(parsed.animals.every((animal) => animal.species === STRESS_SPECIES)).toBe(true);
    expect(parsed.speciesProfiles.map((profile) => profile.name)).toEqual([STRESS_SPECIES]);
  });
});
