// @vitest-environment jsdom
/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Checks that Admin Quick Add appears on Add Rabbit only while the admin
 * module is on, and that Clear removes only the qadd rows it made.
 * PART 2 — FOR AI / DEVELOPERS: Renders the real modal plus the panel with a fake storage adapter
 * and an in-memory module override; no network, browser cache or real database is touched.
 */

import { act, cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { AnimalEditorModal } from '../AnimalEditorModal';
import { AdminQuickAddPanel } from '../AdminQuickAddPanel';
import { buildAdminQuickAddServices } from '../../app/adminViewHost';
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

function panelServices(
  adapter: {
    saveAnimalsBatch: (rows: Animal[]) => Promise<void>;
    saveAnimalPhotosBatch: (rows: AnimalPhoto[]) => Promise<void>;
    deleteAnimalsBatch: (ids: string[]) => Promise<void>;
    deleteAnimalPhotosBatch?: (ids: string[]) => Promise<void>;
  } | null
) {
  return buildAdminQuickAddServices({
    getAdapter: () => adapter,
    loadPack: async () => ({ photos: [], source: 'none' }),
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
  it('shows the Admin Quick Add button on Add Rabbit while admin is on', () => {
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

describe('Add Rabbit header layout at phone and desktop widths', () => {
  for (const width of [390, 1280]) {
    it(`keeps title, Admin Quick Add and Close on one row at ${width}px (QADD-HEADER-1)`, () => {
      const originalWidth = window.innerWidth;
      Object.defineProperty(window, 'innerWidth', { configurable: true, value: width });
      try {
        setSandboxModuleOverride('admin', 'active');
        renderModal(makeSnapshot());
        const title = screen.getByRole('heading', { name: 'Add Rabbit' });
        const titleBlock = title.parentElement as HTMLElement;
        const header = titleBlock.parentElement as HTMLElement;
        const quickAdd = screen.getByRole('button', { name: /^Admin Quick Add$/i });
        const close = screen.getByRole('button', { name: 'Close modal' });

        // jsdom has no layout: the title block must use flex: 1 with min-width 0 (inline, so the
        // shared .flex-wrap > div.flex-1.min-w-0 rule does not give it a 15rem basis) so the two
        // controls share row 1 instead of the title forcing a wrap, while the open panel keeps
        // basis-full and order-last so it wraps to row 2. Measured browser geometry at
        // 390 x 844 and 1280 x 900 is in docs/agent/findings/ADMIN_QUICK_ADD_1_WALK_2026-12-18.md.
        expect(header.className).toContain('flex-wrap');
        expect(titleBlock.className).not.toContain('mr-auto');
        expect(titleBlock.style.flex).not.toBe('');
        expect(titleBlock.style.minWidth).toBe('0px');

        fireEvent.click(quickAdd);
        const panel = screen.getByRole('region', { name: 'Admin Quick Add panel' });
        expect(panel.className).toContain('basis-full');
        expect(panel.className).toContain('order-last');
      } finally {
        Object.defineProperty(window, 'innerWidth', { configurable: true, value: originalWidth });
        cleanup();
      }
    });
  }

  it('keeps the keeper header on one row with Close at the right column', () => {
    clearSandboxModuleOverrides();
    renderModal(makeSnapshot());
    const title = screen.getByRole('heading', { name: 'Add Rabbit' });
    const titleBlock = title.parentElement as HTMLElement;
    const header = titleBlock.parentElement as HTMLElement;
    const close = screen.getByRole('button', { name: 'Close modal' });

    expect(screen.queryByRole('button', { name: /Admin Quick Add/i })).toBeNull();
    expect(header.className).toContain('flex-wrap');
    expect(titleBlock.className).not.toContain('mr-auto');
    expect(titleBlock.style.flex).not.toBe('');
    expect(titleBlock.style.minWidth).toBe('0px');
    expect(close.className).toContain('min-w-11');
  });
});

describe('Admin Quick Add panel', () => {
  it('shows Enter 1–200. in the alert and keeps Add disabled for every invalid custom count (QADD-CUSTOM-1)', () => {
    render(
      <AdminQuickAddPanel
        speciesProfile={makeSpeciesProfile('Rabbit')}
        snapshot={makeSnapshot()}
        services={panelServices(null)}
      />
    );
    fireEvent.click(screen.getByRole('button', { name: /^Admin Quick Add$/i }));
    const input = screen.getByLabelText('Custom rabbit count');
    fireEvent.change(input, { target: { value: '5' } });

    for (const value of ['', '0', '-1', '201', '1.5']) {
      fireEvent.change(input, { target: { value } });
      expect(screen.getByRole('alert').textContent).toBe('Enter 1–200.');
      const add = screen.getByRole('button', { name: /^Add .*quick-add rabbit/i }) as HTMLButtonElement;
      expect(add.disabled).toBe(true);
    }
  });

  it('uses the singular Add label for 1 and the plural label for more, and enables 1 (QADD-CUSTOM-1)', async () => {
    const snapshot = makeSnapshot();
    const adapter = {
      saveAnimalsBatch: vi.fn(async (_rows: Animal[]) => undefined),
      saveAnimalPhotosBatch: vi.fn(async (_rows: AnimalPhoto[]) => undefined),
      deleteAnimalsBatch: vi.fn(async (_ids: string[]) => undefined),
      deleteAnimalPhotosBatch: vi.fn(async (_ids: string[]) => undefined),
    };
    render(
      <AdminQuickAddPanel
        speciesProfile={makeSpeciesProfile('Rabbit')}
        snapshot={snapshot}
        services={panelServices(adapter)}
      />
    );
    fireEvent.click(screen.getByRole('button', { name: /^Admin Quick Add$/i }));
    const input = screen.getByLabelText('Custom rabbit count');

    fireEvent.change(input, { target: { value: '1' } });
    expect(screen.queryByRole('alert')).toBeNull();
    const one = screen.getByRole('button', { name: /^Add 1 quick-add rabbit$/i }) as HTMLButtonElement;
    expect(one.disabled).toBe(false);

    fireEvent.change(input, { target: { value: '2' } });
    expect(screen.getByRole('button', { name: /^Add 2 quick-add rabbits$/i })).toBeTruthy();

    fireEvent.change(input, { target: { value: '1' } });
    fireEvent.click(screen.getByRole('button', { name: /^Add 1 quick-add rabbit$/i }));
    await waitFor(() => expect(adapter.saveAnimalsBatch).toHaveBeenCalledTimes(1));
    expect(adapter.saveAnimalsBatch.mock.calls[0]?.[0]).toHaveLength(1);
  });

  it('adds one batch when Add is double-tapped as a fast save settles', async () => {
    const snapshot = makeSnapshot();
    const adapter = {
      saveAnimalsBatch: vi.fn(async (_rows: Animal[]) => undefined),
      saveAnimalPhotosBatch: vi.fn(async (_rows: AnimalPhoto[]) => undefined),
      deleteAnimalsBatch: vi.fn(async (_ids: string[]) => undefined),
      deleteAnimalPhotosBatch: vi.fn(async (_ids: string[]) => undefined),
    };
    render(
      <AdminQuickAddPanel
        speciesProfile={makeSpeciesProfile('Rabbit')}
        snapshot={snapshot}
        services={panelServices(adapter)}
      />
    );
    fireEvent.click(screen.getByRole('button', { name: /^Admin Quick Add$/i }));
    fireEvent.click(screen.getByRole('button', { name: /^5$/ }));
    const add = screen.getByRole('button', { name: /Add 5 quick-add rabbits/i });
    fireEvent.click(add);
    await waitFor(() => expect(adapter.saveAnimalsBatch).toHaveBeenCalledTimes(1));
    fireEvent.click(add);
    await act(async () => {
      await Promise.resolve();
    });

    expect(adapter.saveAnimalsBatch).toHaveBeenCalledTimes(1);
  });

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
        services={panelServices(adapter)}
        onRefreshWorkspace={onRefreshWorkspace}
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
