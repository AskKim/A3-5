// @vitest-environment jsdom
/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Three promises about the page that fills a phone on purpose. A run that the
 * device cannot hold is refused in one sentence and writes nothing. Clear frees the space it reports.
 * Two Detonate presses in a row never leave the page stuck with greyed buttons and no message.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * `StorageStressPage` against a fake adapter and a fake storage port, with the real page state
 * machine, the real refusal sentence and the real Clear report. The Detonate dataset is real: this
 * is the sizing that wedged Kim's phone, so the test presses the button she pressed.
 */

import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { makeAnimal, makeEmptySnapshot, makeSpeciesProfile } from '../../domain/__tests__/testFixtures';
import { STRESS_TAG } from '../../domain/storageStress';
import type { WorkspaceSnapshot } from '../../domain/models';
import { buildAdminStorageStressServices } from '../../app/adminViewHost';
import { StorageStressPage, type StorageStressStorePort } from '../StorageStressPage';

const deps = vi.hoisted(() => ({
  writes: [] as string[],
  deletedAnimals: [] as string[],
  deletedBreedings: [] as string[],
  deletedPhotos: [] as string[],
  deletedProfiles: [] as string[],
  released: 0,
  usageBefore: 100 * 1024 * 1024,
  usageAfter: 40 * 1024 * 1024,
  usageCalls: 0,
  estimate: null as { usageBytes: number; quotaBytes: number } | null,
  bytesWritten: 0,
}));

vi.mock('../../app/ports/storageStress', () => {
  const adapter = {
    saveSpeciesProfile: async () => {
      deps.writes.push('species');
    },
    deleteSpeciesProfile: async (id: string) => {
      deps.deletedProfiles.push(id);
    },
    saveAnimalsBatch: async (rows: unknown[]) => {
      deps.writes.push(`animals:${rows.length}`);
    },
    saveBreedingsBatch: async (rows: unknown[]) => {
      deps.writes.push(`breedings:${rows.length}`);
    },
    saveBreeding: async () => {
      deps.writes.push('breeding');
    },
    saveAnimalPhotosBatch: async (rows: unknown[]) => {
      deps.writes.push(`photos:${rows.length}`);
    },
    deleteAnimalsBatch: async (ids: string[]) => {
      deps.deletedAnimals.push(...ids);
    },
    deleteBreedingsBatch: async (ids: string[]) => {
      deps.deletedBreedings.push(...ids);
    },
    deleteBreeding: async (id: string) => {
      deps.deletedBreedings.push(id);
    },
    deleteAnimalPhoto: async (id: string) => {
      deps.deletedPhotos.push(id);
    },
    deleteAnimalPhotosBatch: async (ids: string[]) => {
      deps.deletedPhotos.push(...ids);
    },
  };
  return {
    STORAGE_STRESS_STORAGE_PORT: {
      hasLocalBackupStore: () => true,
      saveRollingBackup: async () => {},
      readUsageBytes: async () =>
        deps.usageCalls++ === 0 ? deps.usageBefore : deps.usageAfter,
      readStorageEstimate: async () => deps.estimate,
      resetRunBytesWritten: () => {
        deps.bytesWritten = 0;
      },
      readRunBytesWritten: () => deps.bytesWritten,
      releaseStressCopies: async () => {
        deps.released += 1;
      },
      describeDevice: () => 'Tier 3 · Phone · ~4 GB browser RAM',
    },
    getStorageStressAdapter: () => adapter,
  };
});

function snapshotWithStressRows(): WorkspaceSnapshot {
  const base = makeEmptySnapshot();
  return {
    ...base,
    animals: [
      {
        ...(makeEmptySnapshot().animals[0] ?? {}),
        id: 'stress-a-1',
        species: 'Storage Stress',
        name: 'Stress row',
        notes: STRESS_TAG,
      } as WorkspaceSnapshot['animals'][number],
    ],
  };
}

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
  deps.writes.length = 0;
  deps.deletedAnimals.length = 0;
  deps.deletedBreedings.length = 0;
  deps.deletedPhotos.length = 0;
  deps.deletedProfiles.length = 0;
  deps.released = 0;
  deps.usageBefore = 100 * 1024 * 1024;
  deps.usageAfter = 40 * 1024 * 1024;
  deps.usageCalls = 0;
  deps.bytesWritten = 0;
  deps.estimate = null;
});

afterEach(() => {
  cleanup();
  window.localStorage.clear();
});

describe('a run refused for space', () => {
  it('writes nothing and says one sentence with the free space and the space needed', async () => {
    // 100 MiB free against a Detonate set that needs about twice that.
    deps.estimate = {
      usageBytes: 70 * 1024 ** 3 - 100 * 1024 * 1024,
      quotaBytes: 70 * 1024 ** 3,
    };
    renderPage();

    fireEvent.click(screen.getByRole('button', { name: /Detonate/ }));
    fireEvent.click(await screen.findByRole('button', { name: /Yes, write Detonate/ }));

    await waitFor(() => expect(screen.getByRole('alert')).toBeTruthy());
    const refusal = screen.getByRole('alert').textContent ?? '';
    expect(refusal).toContain('This device has 100 MiB free and this set needs about');
    expect(refusal).toContain('clear the marked rows or run a smaller set');
    expect(refusal).toContain('Not started.');
    // Nothing was written, not one row and not the run record.
    expect(deps.writes).toEqual([]);
    expect(window.localStorage.getItem('pedigree.storageStress.lastRun.v1')).toBeNull();
    // The buttons are usable again straight away.
    expect((screen.getByRole('button', { name: /^Small/ }) as HTMLButtonElement).disabled).toBe(
      false
    );
    expect(screen.queryByText(/^Writing the rows$/)).toBeNull();
  });
});

describe('Clear', () => {
  it('reports the whole-site estimate change and says it is not space the rows returned', async () => {
    renderPage(snapshotWithStressRows());

    fireEvent.click(screen.getByRole('button', { name: /Clear the marked rows/ }));
    // Deleting is a destructive press, so it asks first.
    fireEvent.click(screen.getByRole('button', { name: /Yes, remove 1 rows/ }));

    await waitFor(() => expect(screen.getByText(/^Cleared$/)).toBeTruthy());
    // 100 MiB before, 40 MiB after: the page names the 60 MiB as a whole-site estimate change,
    // not as space the deleted rows returned.
    const panel = screen.getByText(/^Cleared$/).closest('section')?.textContent ?? '';
    expect(panel).toContain('Removed 1 rows in ');
    expect(panel).toContain('60 MiB down in the browser estimate');
    expect(panel).toContain('not the space the rows returned');
    expect(deps.released).toBe(1);
  });
});

describe('keeper rows that use stress- ids', () => {
  it('does not mark a restored Rabbit animal with a stress- id and refuses a run', () => {
    const keeper = makeAnimal('stress-a-000001', {
      species: 'Rabbit',
      name: 'Walk Sire',
      notes: 'Keeper notes',
    });
    renderPage(makeEmptySnapshot({ animals: [keeper] }));

    expect((screen.getByRole('button', { name: /^Small/ }) as HTMLButtonElement).disabled).toBe(
      true
    );
    expect(
      (screen.getByRole('button', { name: /Clear the marked rows/ }) as HTMLButtonElement).disabled
    ).toBe(true);
    const refusal = screen.getByText(/Refused:/).closest('p')?.textContent ?? '';
    expect(refusal).toContain('your own records');
    expect(refusal).toContain('an id like stress-a-1');
    expect(refusal).not.toContain('keeper row');
    expect(refusal).not.toContain('an id shape it reserves');
    expect(deps.deletedAnimals).toEqual([]);
  });

  it('clears generated rows only and leaves stress-prefixed keeper rows untouched', async () => {
    const keeperAnimal = makeAnimal('stress-a-999999', {
      species: 'Rabbit',
      name: 'Walk Sire',
      notes: 'Keeper notes',
    });
    const keeperBreeding = {
      id: 'stress-b-99999',
      species: 'Rabbit',
      notes: 'Keeper notes',
    } as unknown as WorkspaceSnapshot['breedings'][number];
    const keeperPhoto = {
      id: 'stress-p-99999',
      species: 'Rabbit',
      caption: 'Keeper photo',
    } as unknown as NonNullable<WorkspaceSnapshot['animalPhotos']>[number];
    const keeperProfile = { ...makeSpeciesProfile('Rabbit'), id: 'stress-species-keeper' };
    const generatedAnimal = makeAnimal('stress-a-000001', {
      species: 'Storage Stress',
      name: 'Stress row',
      notes: STRESS_TAG,
    });
    const generatedBreeding = {
      id: 'stress-b-00001',
      species: 'Storage Stress',
      notes: STRESS_TAG,
    } as unknown as WorkspaceSnapshot['breedings'][number];
    const generatedPhoto = {
      id: 'stress-p-00001',
      species: 'Storage Stress',
      caption: `${STRESS_TAG} photo 1`,
    } as unknown as NonNullable<WorkspaceSnapshot['animalPhotos']>[number];
    const generatedProfile = {
      ...makeSpeciesProfile('Storage Stress'),
      id: 'stress-species',
      memoText: STRESS_TAG,
    };
    renderPage(
      makeEmptySnapshot({
        animals: [keeperAnimal, generatedAnimal],
        breedings: [keeperBreeding, generatedBreeding],
        animalPhotos: [keeperPhoto, generatedPhoto],
        speciesProfiles: [keeperProfile, generatedProfile],
      })
    );

    fireEvent.click(screen.getByRole('button', { name: /Clear the marked rows/ }));
    expect(screen.getByRole('button', { name: /Yes, remove 4 rows/ })).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: /Yes, remove 4 rows/ }));

    await waitFor(() => expect(screen.getByText(/^Cleared$/)).toBeTruthy());
    expect(deps.deletedAnimals).toEqual([generatedAnimal.id]);
    expect(deps.deletedBreedings).toEqual([generatedBreeding.id]);
    expect(deps.deletedPhotos).toEqual([generatedPhoto.id]);
    expect(deps.deletedProfiles).toEqual([generatedProfile.id]);
  });
});

describe('two Detonate presses in a row', () => {
  it('never leave a stuck bar, a frozen counter or a greyed button', async () => {
    renderPage();
    const detonate = screen.getByRole('button', { name: /Detonate/ });

    fireEvent.click(detonate);
    fireEvent.click(await screen.findByRole('button', { name: /Yes, write Detonate/ }));
    await waitFor(() => expect(screen.getByText(/^Finished: Detonate$/)).toBeTruthy(), {
      timeout: 120_000,
    });
    expect(deps.writes.filter((write) => write.startsWith('animals:'))).toHaveLength(1);

    // The second press starts a second run, because the first one settled.
    fireEvent.click(screen.getByRole('button', { name: /Detonate/ }));
    fireEvent.click(await screen.findByRole('button', { name: /Yes, write Detonate/ }));
    await waitFor(
      () => expect(deps.writes.filter((write) => write.startsWith('animals:'))).toHaveLength(2),
      { timeout: 120_000 }
    );
    await waitFor(() => expect(screen.getByText(/^Finished: Detonate$/)).toBeTruthy(), {
      timeout: 120_000,
    });

    // No progress panel left behind, and both kinds of press are usable.
    expect(screen.queryByText(/^Writing the rows$/)).toBeNull();
    expect((screen.getByRole('button', { name: /Detonate/ }) as HTMLButtonElement).disabled).toBe(
      false
    );
    expect(
      (screen.getByRole('button', { name: /Clear the marked rows/ }) as HTMLButtonElement).disabled
    ).toBe(false);
  }, 180_000);
});
