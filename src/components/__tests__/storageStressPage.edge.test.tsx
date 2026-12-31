// @vitest-environment jsdom
/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The "Find the edge" button. It writes growing batches until the browser
 * refuses, then says the row count and the bytes at that point, and Clear removes everything it
 * wrote. It asks before it writes, like Detonate.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * `StorageStressPage` against a fake adapter and a fake storage port, with the real page state
 * machine, the real refusal naming and the real Clear path. The growth plan is mocked small and
 * fixed (three batches of 2, 3 and 4 animals) so the test runs in milliseconds; the real plan, its
 * sizes and its unique ids are pinned in `src/domain/__tests__/storageStress.test.ts`.
 *
 * The question the run answers: Detonate is one fixed size, so a phone that refuses at 9,000 never
 * shows its edge. This run stops at the refusal and keeps every row it managed to write.
 */

import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { makeEmptySnapshot } from '../../domain/__tests__/testFixtures';
import type { WorkspaceSnapshot } from '../../domain/models';
import { buildAdminStorageStressServices } from '../../app/adminViewHost';
import { StorageStressPage, type StorageStressStorePort } from '../StorageStressPage';

const deps = vi.hoisted(() => ({
  animalBatches: [] as number[],
  /** The animal count of the first batch the fake adapter refuses; 0 means it never refuses. */
  refusesAtAnimals: 0,
  bytesWritten: 50 * 1024 * 1024,
  bytesReads: 0,
  released: 0,
}));

/** Three batches of 2, 3 and 4 animals: enough to prove the loop grows and stops. */
vi.mock('../../domain/storageStress', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../../domain/storageStress')>();
  type Batch = { round: number; animals: number; animalsBefore: number; rows: number };
  const template = actual.buildStorageStressDataset('small')?.animals[0];
  const rowsFor = (batch: Batch) => ({
    speciesProfile: actual.buildStorageStressSpeciesProfile(),
    animals: Array.from({ length: batch.animals }, (_, index) => ({
      ...template!,
      id: `stress-a-${String(batch.animalsBefore + index + 1).padStart(6, '0')}`,
      name: `Stress ${batch.round}-${index + 1}`,
    })),
    breedings: [],
    photos: [],
  });
  return {
    ...actual,
    storageStressGrowthBatches: (): readonly Batch[] => [
      { round: 1, animals: 2, animalsBefore: 0, rows: 3 },
      { round: 2, animals: 3, animalsBefore: 2, rows: 4 },
      { round: 3, animals: 4, animalsBefore: 5, rows: 5 },
    ],
    storageStressGrowthTotalRows: () => 12,
    buildStorageStressGrowthDataset: (batch: Batch) => rowsFor(batch),
  };
});

vi.mock('../../app/ports/storageStress', () => {
  const adapter = {
    saveSpeciesProfile: async () => {},
    deleteSpeciesProfile: async () => {},
    saveAnimalsBatch: async (rows: unknown[]) => {
      deps.animalBatches.push(rows.length);
      if (deps.refusesAtAnimals > 0 && rows.length >= deps.refusesAtAnimals) {
        const error = new Error('The quota has been exceeded.');
        error.name = 'QuotaExceededError';
        throw error;
      }
    },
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
      readUsageBytes: async () => 12 * 1024 * 1024,
      readStorageEstimate: async () => null,
      resetRunBytesWritten: () => {
        deps.bytesReads = 0;
      },
      // The first read is the pre-batch check (0 after a reset); later reads report the run total.
      readRunBytesWritten: () => (deps.bytesReads++ === 0 ? 0 : deps.bytesWritten),
      releaseStressCopies: async () => {
        deps.released += 1;
      },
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
  deps.animalBatches.length = 0;
  deps.refusesAtAnimals = 0;
  deps.bytesWritten = 50 * 1024 * 1024;
  deps.bytesReads = 0;
  deps.released = 0;
});

afterEach(() => {
  cleanup();
  window.localStorage.clear();
});

describe('Find the edge asks before it writes', () => {
  it('Find the edge writes nothing until the keeper confirms, and does nothing when they cancel', async () => {
    renderPage();

    fireEvent.click(screen.getByRole('button', { name: /Find the edge/ }));
    const question = await screen.findByRole('alertdialog');
    expect(question.textContent).toContain('Find where this phone stops?');
    expect(question.textContent).toContain('12 rows in 3 growing batches');
    expect(deps.animalBatches).toEqual([]);

    fireEvent.click(screen.getByRole('button', { name: /No, keep it clean/ }));
    expect(screen.queryByRole('alertdialog')).toBeNull();
    expect(deps.animalBatches).toEqual([]);
    expect(screen.queryByText(/Where this phone stopped/)).toBeNull();
  });
});

describe('Find the edge stops at the refusal', () => {
  it('names the rows and the bytes at the refusal, keeps the rows, and Clear names them', async () => {
    // The third batch (4 animals) is refused; the first two (2 and 3 animals) are on disk.
    deps.refusesAtAnimals = 4;
    renderPage();

    fireEvent.click(screen.getByRole('button', { name: /Find the edge/ }));
    fireEvent.click(await screen.findByRole('button', { name: /Yes, find the edge/ }));

    await waitFor(() => expect(screen.getByText(/Where this phone stopped/)).toBeTruthy());
    expect(deps.animalBatches).toEqual([2, 3, 4]);
    // Batch 1 wrote the species row and 2 animals; batch 2 rewrote the same species row and wrote
    // 3 animals, so 6 distinct rows are on disk.
    expect(
      screen.getByText(/Refused at 6 rows, in the 4-animal batch\./)
    ).toBeTruthy();
    expect(screen.getByText(/2 of 3 batches written in/)).toBeTruthy();
    expect(screen.getByText(/Bytes written by this run \(includes rewrites\): 50 MiB\./)).toBeTruthy();
    // The refusal is named, never swallowed.
    expect(screen.getByText(/The refusal: The quota has been exceeded\./)).toBeTruthy();
    // Those rows are marked, and Clear offers to take them. The species profile is one row across
    // both batches, so the distinct rows Clear removes are 6: 1 profile and the 5 animals.
    expect(screen.getByText(/Rows marked for Clear: 6\./)).toBeTruthy();

    fireEvent.click(screen.getByRole('button', { name: /Clear the marked rows/ }));
    const question = await screen.findByRole('alertdialog');
    expect(question.textContent).toContain('Remove 6 marked rows?');
    fireEvent.click(screen.getByRole('button', { name: /Yes, remove 6 rows/ }));
    await waitFor(() => expect(screen.getByText(/^Cleared$/)).toBeTruthy());
    expect(deps.released).toBe(1);
  });
});

describe('Find the edge on a device that holds every batch', () => {
  it('says so instead of inventing a refusal', async () => {
    renderPage();

    fireEvent.click(screen.getByRole('button', { name: /Find the edge/ }));
    fireEvent.click(await screen.findByRole('button', { name: /Yes, find the edge/ }));

    await waitFor(() => expect(screen.getByText(/This phone held every batch/)).toBeTruthy());
    expect(deps.animalBatches).toEqual([2, 3, 4]);
    expect(screen.getByText(/No refusal: every batch fitted, 12 rows in all\./)).toBeTruthy();
    expect(screen.getByText(/3 of 3 batches written in/)).toBeTruthy();
    expect(screen.queryByText(/The refusal:/)).toBeNull();
  });
});

describe('Find the edge stops at the tool cap', () => {
  it('says the cap, not the phone, ended the run', async () => {
    // The first batch succeeds, then the run's written bytes reach the 2 GiB cap.
    deps.bytesWritten = 2 * 1024 ** 3;
    renderPage();

    fireEvent.click(screen.getByRole('button', { name: /Find the edge/ }));
    fireEvent.click(await screen.findByRole('button', { name: /Yes, find the edge/ }));

    await waitFor(() =>
      expect(screen.getByText(/Stopped at the tool's cap; this phone did not refuse\./)).toBeTruthy()
    );
    expect(deps.animalBatches).toEqual([2]);
    expect(screen.getByText(/1 of 3 batches written in/)).toBeTruthy();
    expect(screen.getByText(/Bytes written by this run \(includes rewrites\): 2\.0 GiB\./)).toBeTruthy();
    expect(screen.queryByText(/Where this phone stopped/)).toBeNull();
    expect(screen.queryByText(/This phone held every batch/)).toBeNull();
    expect(screen.queryByText(/The refusal:/)).toBeNull();
  });
});
