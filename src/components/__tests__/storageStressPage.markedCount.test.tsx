// @vitest-environment jsdom
/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: A refused Find the edge run leaves a partial batch on disk. The rows that
 * card says are marked, the rows Clear asks to remove, and the rows Clear really deletes must be
 * the same set: only generated stress rows that were written. Keeper rows are never marked or
 * deleted, and a Clear that fails names only the Clear, not an earlier run.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Regression guard for STRESS-MARKED-COUNT-MIXUP-1. Two growing batches carry animals, breedings
 * and photos. Batch 2's photo write fails with RangeError after its profile, animals and breedings
 * were saved. The page is tested after a Clear (empty snapshot, refs reset) and then a second edge
 * run, which is the sequence Kim ran after Detonate and Erase All.
 */

import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { makeAnimal, makeEmptySnapshot, makeSpeciesProfile } from '../../domain/__tests__/testFixtures';
import { STRESS_SPECIES, STRESS_TAG } from '../../domain/storageStress';
import type { WorkspaceSnapshot } from '../../domain/models';
import { buildAdminStorageStressServices } from '../../app/adminViewHost';
import { StorageStressPage, type StorageStressStorePort } from '../StorageStressPage';

const deps = vi.hoisted(() => ({
  refuseSecondPhoto: false,
  deleteError: null as Error | null,
  savedAnimals: [] as string[],
  savedBreedings: [] as string[],
  savedPhotos: [] as string[],
  deletedAnimals: [] as string[],
  deletedBreedings: [] as string[],
  deletedPhotos: [] as string[],
  deletedProfiles: [] as string[],
  released: 0,
}));

vi.mock('../../domain/storageStress', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../../domain/storageStress')>();
  const built = actual.buildStorageStressDataset('small')!;
  const templateAnimal = built.animals[0]!;
  const templateBreeding = built.breedings[0]!;
  const templatePhoto = built.photos[0]!;
  type Batch = { round: number; animals: number; animalsBefore: number; rows: number };
  const rowsFor = (batch: Batch) => ({
    speciesProfile: actual.buildStorageStressSpeciesProfile(),
    animals: Array.from({ length: batch.animals }, (_, index) => ({
      ...templateAnimal,
      id: `stress-a-${String(batch.animalsBefore + index + 1).padStart(6, '0')}`,
    })),
    breedings: [
      {
        ...templateBreeding,
        id: `stress-b-${String(batch.round).padStart(5, '0')}`,
      },
    ],
    photos: [
      {
        ...templatePhoto,
        id: `stress-p-${String(batch.round).padStart(5, '0')}`,
        animalId: `stress-a-${String(batch.animalsBefore + 1).padStart(6, '0')}`,
      },
    ],
  });
  return {
    ...actual,
    storageStressGrowthBatches: (): readonly Batch[] => [
      { round: 1, animals: 2, animalsBefore: 0, rows: 5 },
      { round: 2, animals: 3, animalsBefore: 2, rows: 6 },
    ],
    storageStressGrowthTotalRows: () => 11,
    buildStorageStressGrowthDataset: (batch: Batch) => rowsFor(batch),
  };
});

vi.mock('../../app/ports/storageStress', () => {
  const adapter = {
    saveSpeciesProfile: async () => {},
    saveAnimalsBatch: async (rows: Array<{ id: string }>) => {
      deps.savedAnimals.push(...rows.map((row) => row.id));
    },
    saveBreedingsBatch: async (rows: Array<{ id: string }>) => {
      deps.savedBreedings.push(...rows.map((row) => row.id));
    },
    saveBreeding: async () => {},
    saveAnimalPhotosBatch: async (rows: Array<{ id: string }>) => {
      const ids = rows.map((row) => row.id);
      if (deps.refuseSecondPhoto && ids.includes('stress-p-00002')) {
        throw new RangeError('Array buffer allocation failed');
      }
      deps.savedPhotos.push(...ids);
    },
    deleteAnimalsBatch: async (ids: string[]) => {
      if (deps.deleteError) throw deps.deleteError;
      deps.deletedAnimals.push(...ids);
    },
    deleteBreedingsBatch: async (ids: string[]) => {
      deps.deletedBreedings.push(...ids);
    },
    deleteBreeding: async (id: string) => {
      deps.deletedBreedings.push(id);
    },
    deleteAnimalPhotosBatch: async (ids: string[]) => {
      deps.deletedPhotos.push(...ids);
    },
    deleteAnimalPhoto: async (id: string) => {
      deps.deletedPhotos.push(id);
    },
    deleteSpeciesProfile: async (id: string) => {
      deps.deletedProfiles.push(id);
    },
  };
  return {
    STORAGE_STRESS_STORAGE_PORT: {
      hasLocalBackupStore: () => true,
      saveRollingBackup: async () => {},
      readUsageBytes: async () => 100 * 1024 * 1024,
      readStorageEstimate: async () => null,
      resetRunBytesWritten: () => {},
      readRunBytesWritten: () => 0,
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

async function runEdgeToRefusal() {
  fireEvent.click(screen.getByRole('button', { name: /Find the edge/ }));
  fireEvent.click(await screen.findByRole('button', { name: /Yes, find the edge/ }));
  await waitFor(() => expect(screen.getByText(/Where this phone stopped/)).toBeTruthy());
}

beforeEach(() => {
  window.localStorage.clear();
  deps.refuseSecondPhoto = false;
  deps.deleteError = null;
  deps.savedAnimals.length = 0;
  deps.savedBreedings.length = 0;
  deps.savedPhotos.length = 0;
  deps.deletedAnimals.length = 0;
  deps.deletedBreedings.length = 0;
  deps.deletedPhotos.length = 0;
  deps.deletedProfiles.length = 0;
  deps.released = 0;
});

afterEach(() => {
  cleanup();
  window.localStorage.clear();
});

describe('STRESS-MARKED-COUNT-MIXUP-1 marked and Clear counts after Clear then Edge', () => {
  it('counts and clears only the generated rows that were really written, and the card matches Clear', async () => {
    renderPage();

    // First edge run holds every batch, then Clear removes what it wrote.
    fireEvent.click(screen.getByRole('button', { name: /Find the edge/ }));
    fireEvent.click(await screen.findByRole('button', { name: /Yes, find the edge/ }));
    await waitFor(() => expect(screen.getByText(/This phone held every batch/)).toBeTruthy());
    fireEvent.click(screen.getByRole('button', { name: /Clear the marked rows/ }));
    fireEvent.click(await screen.findByRole('button', { name: /Yes, remove 10 rows/ }));
    await waitFor(() => expect(screen.getByText(/^Cleared$/)).toBeTruthy());

    // Now the second edge run refuses on batch 2's photo write, after batch 2 wrote its profile
    // (same id), 3 animals and 1 breeding. Batch 2's photo stress-p-00002 was never written.
    deps.savedAnimals.length = 0;
    deps.savedBreedings.length = 0;
    deps.savedPhotos.length = 0;
    deps.deletedAnimals.length = 0;
    deps.deletedBreedings.length = 0;
    deps.deletedPhotos.length = 0;
    deps.deletedProfiles.length = 0;
    deps.refuseSecondPhoto = true;
    await runEdgeToRefusal();

    expect(screen.getByText(/Refused at 5 rows, in the 3-animal batch\./)).toBeTruthy();
    // Wrote on disk: batch 1 = 5 distinct rows; batch 2 = 3 animals + 1 breeding = 4 new rows.
    // The species profile is one row, not one per batch, and the unwritten photo is not counted.
    const removeSection = screen.getByRole('region', { name: 'Remove the set' });
    expect(removeSection.textContent).toContain('Rows now marked: 9.');
    expect(deps.savedPhotos).toEqual(['stress-p-00001']);

    fireEvent.click(screen.getByRole('button', { name: /Clear the marked rows/ }));
    const question = await screen.findByRole('alertdialog');
    expect(question.textContent).toContain('Remove 9 marked rows?');
    fireEvent.click(screen.getByRole('button', { name: /Yes, remove 9 rows/ }));
    await waitFor(() => expect(screen.getByText(/^Cleared$/)).toBeTruthy());

    expect(deps.deletedAnimals).toEqual([
      'stress-a-000001',
      'stress-a-000002',
      'stress-a-000003',
      'stress-a-000004',
      'stress-a-000005',
    ]);
    expect(deps.deletedBreedings).toEqual(['stress-b-00001', 'stress-b-00002']);
    // Only the photo that was written; the refused batch's photo is not named or deleted.
    expect(deps.deletedPhotos).toEqual(['stress-p-00001']);
    expect(deps.deletedPhotos).not.toContain('stress-p-00002');
    expect(deps.deletedProfiles).toEqual(['stress-species']);
    const cleared = screen.getByText(/^Cleared$/).closest('section')?.textContent ?? '';
    expect(cleared).toContain('Removed 9 rows');
  });

  it('marks and clears generated rows only and leaves keeper rows untouched', async () => {
    const keeperRabbit = makeAnimal('keeper-rabbit', { notes: 'Keeper notes' });
    const keeperStressPrefixAnimal = makeAnimal('stress-keeper-dam', {
      species: 'Rabbit',
      notes: 'Keeper notes',
    });
    const keeperBreeding = {
      id: 'stress-keeper-breeding',
      species: 'Rabbit',
      notes: 'Keeper notes',
    } as unknown as WorkspaceSnapshot['breedings'][number];
    const keeperPhoto = {
      id: 'stress-keeper-photo',
      species: 'Rabbit',
      caption: 'Keeper photo',
    } as unknown as WorkspaceSnapshot['animalPhotos'][number];
    const keeperProfile = { ...makeSpeciesProfile('Rabbit'), id: 'stress-keeper-profile' };
    const earlierGenerated = makeAnimal('stress-a-000099', {
      species: STRESS_SPECIES,
      notes: STRESS_TAG,
    });
    renderPage(
      makeEmptySnapshot({
        animals: [keeperRabbit, keeperStressPrefixAnimal, earlierGenerated],
        breedings: [keeperBreeding],
        animalPhotos: [keeperPhoto],
        speciesProfiles: [keeperProfile],
      })
    );

    deps.refuseSecondPhoto = true;
    await runEdgeToRefusal();

    const removeSection = screen.getByRole('region', { name: 'Remove the set' });
    // 9 rows the edge run wrote plus the one generated row already in the snapshot.
    expect(removeSection.textContent).toContain('Rows now marked: 10.');
    fireEvent.click(screen.getByRole('button', { name: /Clear the marked rows/ }));
    const question = await screen.findByRole('alertdialog');
    expect(question.textContent).toContain('Remove 10 marked rows?');
    fireEvent.click(screen.getByRole('button', { name: /Yes, remove 10 rows/ }));
    await waitFor(() => expect(screen.getByText(/^Cleared$/)).toBeTruthy());

    expect(deps.deletedAnimals).toContain('stress-a-000099');
    expect(deps.deletedAnimals).not.toContain('keeper-rabbit');
    expect(deps.deletedAnimals).not.toContain('stress-keeper-dam');
    expect(deps.deletedBreedings).not.toContain('stress-keeper-breeding');
    expect(deps.deletedPhotos).not.toContain('stress-keeper-photo');
    expect(deps.deletedPhotos).not.toContain('stress-p-00002');
    expect(deps.deletedProfiles).not.toContain('stress-keeper-profile');
    expect(deps.deletedProfiles).toEqual(['stress-species']);
  });

  it('a failed Clear names only the Clear, never an earlier Small or Edge run', async () => {
    renderPage();

    deps.refuseSecondPhoto = true;
    await runEdgeToRefusal();

    deps.deleteError = new Error('The delete was refused.');
    fireEvent.click(screen.getByRole('button', { name: /Clear the marked rows/ }));
    fireEvent.click(await screen.findByRole('button', { name: /Yes, remove 9 rows/ }));

    const failure = await screen.findByRole('region', { name: /Failed: The write was refused/ });
    expect(failure.textContent).toContain('Clear stopped');
    expect(failure.textContent).toContain('The delete was refused.');
    expect(failure.textContent).not.toContain('Small');
    expect(failure.textContent).not.toContain('Find the edge');
    expect(failure.textContent).not.toContain('rows written before the failure');
    const removeSection = screen.getByRole('region', { name: 'Remove the set' });
    expect(removeSection.textContent).toContain('Rows now marked: 9.');
  });
});
