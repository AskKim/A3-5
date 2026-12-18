// @vitest-environment jsdom
/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Checks that Admin Quick Add appears on Add Rabbit Record only while the admin
 * module is on, and that Clear removes only the qadd rows it made.
 * PART 2 — FOR AI / DEVELOPERS: Renders the real modal plus the panel with a fake storage adapter
 * and an in-memory module override; no network, browser cache or real database is touched.
 */

import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { AnimalEditorModal } from '../AnimalEditorModal';
import { AdminQuickAddPanel } from '../AdminQuickAddPanel';
import {
  clearSandboxModuleOverrides,
  setSandboxModuleOverride,
} from '../../app/moduleHiderIds';
import { ADMIN_QUICK_ADD_TAG } from '../../domain/adminQuickAdd';
import { STRESS_SPECIES, STRESS_TAG } from '../../domain/storageStress';
import { makeAnimal, makeEmptySnapshot, makeSpeciesProfile } from '../../domain/__tests__/testFixtures';
import type { Animal, AnimalPhoto, WorkspaceSnapshot } from '../../domain/models';

afterEach(() => {
  cleanup();
  clearSandboxModuleOverrides();
  vi.restoreAllMocks();
});

function makePhoto(id: string, animalId: string, caption: string): AnimalPhoto {
  return {
    id,
    species: 'Rabbit',
    animalId,
    isPrimary: true,
    sortOrder: 0,
    caption,
    originalFileName: `${id}.jpg`,
    mimeType: 'image/jpeg',
    width: 320,
    height: 240,
    originalBytes: 100,
    storedBytes: 100,
    thumbnailDataUrl: 'data:image/jpeg;base64,thumb',
    dataUrl: 'data:image/jpeg;base64,full',
    createdAt: '2026-01-01T00:00:00.000Z',
    updatedAt: '2026-01-01T00:00:00.000Z',
  };
}

function makeSnapshot(): WorkspaceSnapshot {
  const keeper = makeAnimal('keeper-1', { name: 'Keeper Rabbit' });
  const sample = makeAnimal('seed-sample-1', {
    name: 'Sample Rabbit',
    notes: ADMIN_QUICK_ADD_TAG,
  });
  const stress = makeAnimal('stress-a-000001', {
    name: 'Stress Rabbit',
    species: STRESS_SPECIES,
    notes: STRESS_TAG,
  });
  const qadd = makeAnimal('qadd-a-old-1', {
    name: 'Old Quick Add',
    notes: `${ADMIN_QUICK_ADD_TAG} | existing`,
  });
  return makeEmptySnapshot({
    animals: [keeper, sample, stress, qadd],
    animalPhotos: [
      makePhoto('qadd-p-old-1', qadd.id, `${ADMIN_QUICK_ADD_TAG} | old.jpg`),
      makePhoto('keeper-photo', keeper.id, 'keeper photo'),
    ],
  });
}

function renderModal(snapshot: WorkspaceSnapshot) {
  return render(
    <AnimalEditorModal
      initialAnimal={null}
      speciesProfile={makeSpeciesProfile('Rabbit')}
      speciesAnimals={snapshot.animals}
      speciesCages={[]}
      preferredUnit="lbs_oz"
      currencyCode="USD"
      defaultBreederName="Breeder"
      defaultOwnerName="Owner"
      onSave={vi.fn(async () => 'new-animal')}
      onClose={vi.fn()}
      quickAddSnapshot={snapshot}
      onQuickAddRefresh={vi.fn(async () => undefined)}
    />
  );
}

describe('Admin Quick Add visibility', () => {
  it('shows the Admin Quick Add button on Add Rabbit Record while admin is on', () => {
    setSandboxModuleOverride('admin', 'active');
    renderModal(makeSnapshot());

    expect(screen.getByRole('button', { name: /^Admin Quick Add$/i })).toBeTruthy();
  });

  it('hides the Admin Quick Add button in a keeper build where admin is hidden', () => {
    clearSandboxModuleOverrides();
    renderModal(makeSnapshot());

    expect(screen.queryByRole('button', { name: /Admin Quick Add/i })).toBeNull();
  });
});

describe('Admin Quick Add panel', () => {
  it('adds qadd-tagged rabbits and Clear deletes only qadd rows', async () => {
    const snapshot = makeSnapshot();
    const adapter = {
      saveAnimalsBatch: vi.fn(async (_rows: Animal[]) => undefined),
      saveAnimalPhotosBatch: vi.fn(async (_rows: AnimalPhoto[]) => undefined),
      deleteAnimalsBatch: vi.fn(async (_ids: string[]) => undefined),
      deleteAnimalPhotosBatch: vi.fn(async (_ids: string[]) => undefined),
    };
    const onRefreshWorkspace = vi.fn(async () => undefined);
    render(
      <AdminQuickAddPanel
        speciesProfile={makeSpeciesProfile('Rabbit')}
        snapshot={snapshot}
        adapter={adapter}
        onRefreshWorkspace={onRefreshWorkspace}
        loadPack={async () => ({ photos: [], source: 'none' })}
      />
    );

    fireEvent.click(screen.getByRole('button', { name: /^Admin Quick Add$/i }));
    fireEvent.click(screen.getByRole('button', { name: /^5$/ }));
    fireEvent.click(screen.getByRole('button', { name: /Add 5 quick-add rabbits/i }));

    await waitFor(() => expect(adapter.saveAnimalsBatch).toHaveBeenCalledTimes(1));
    const savedAnimals = adapter.saveAnimalsBatch.mock.calls[0]?.[0] ?? [];
    expect(savedAnimals).toHaveLength(5);
    for (const animal of savedAnimals) {
      expect(animal.id).toMatch(/^qadd-a-/);
      expect(animal.notes.startsWith(ADMIN_QUICK_ADD_TAG)).toBe(true);
    }
    await waitFor(() => expect(onRefreshWorkspace).toHaveBeenCalledTimes(1));

    fireEvent.click(screen.getByRole('button', { name: /Clear quick-add rabbits/i }));
    await waitFor(() => expect(adapter.deleteAnimalsBatch).toHaveBeenCalledTimes(1));
    const deletedAnimals = adapter.deleteAnimalsBatch.mock.calls[0]?.[0] ?? [];
    expect(deletedAnimals).toContain('qadd-a-old-1');
    for (const animal of savedAnimals) expect(deletedAnimals).toContain(animal.id);
    expect(deletedAnimals).not.toContain('keeper-1');
    expect(deletedAnimals).not.toContain('seed-sample-1');
    expect(deletedAnimals).not.toContain('stress-a-000001');

    expect(adapter.deleteAnimalPhotosBatch).toHaveBeenCalledWith(['qadd-p-old-1']);
  });
});
