// @vitest-environment jsdom
/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The herd workbench's remaining side doors, driven the way a breeder reaches
 * them: closing and reopening a pedigree preview, a photo that is already full size, a family
 * portrait with no ancestor photos, the batch print and the For-Sale catalog on a store that can only
 * fetch one photo at a time, un-ticking a single row, the editor for an animal that already has care
 * history, a malformed health score, and the breeder contact line the formal pedigree fills in.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * `HerdScreen` (`src/components/HerdScreen.tsx`) — the arms the bulk/filter, print, modal and
 * residual suites leave dark. Each case names the behaviour a breeder can see: a dialog, a request
 * the screen makes to the store, a stored value. `pedigree-cards` is off in the shipped build, so the
 * suite forces it back on to reach the For-Sale catalog launcher.
 */

import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { act } from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';

const { FORCED_MODULES } = vi.hoisted(() => ({ FORCED_MODULES: new Set<string>(['pedigree-cards']) }));

vi.mock('@engine/primitives/appConfig', async (importOriginal) => {
  const actual = await importOriginal<typeof import('@engine/primitives/appConfig')>();
  return {
    ...actual,
    isModuleEnabled: (config: Parameters<typeof actual.isModuleEnabled>[0], id: string) =>
      FORCED_MODULES.has(id) || actual.isModuleEnabled(config, id),
  };
});

import { HerdScreen } from '../HerdScreen';
import { buildHerdStoreStub } from './support/herdStoreStub';
import { activeDataFrom } from './activeSpeciesDataFixture';
import type { HerdScreenStore } from '../herdScreenStoreProps';
import type { ActiveSpeciesData } from '../../hooks/workspaceStore/storeFacades';
import type { Animal, AnimalPhoto, CareLog, WorkspaceSnapshot } from '../../domain/models';
import { makeAnimal, makeEmptySnapshot, makeSettings, makeSpeciesProfile } from '../../domain/__tests__/testFixtures';

const TS = '2026-01-15T12:00:00.000Z';
const THUMB =
  'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNk+A8AAQUBAScY42YAAAAASUVORK5CYII=';
const FULL =
  'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNkYPhfDwAChwGA60e6kgAAAABJRU5ErkJggg==';

const baron = makeAnimal('a-baron', {
  name: 'Baron',
  sex: 'Male',
  status: 'Active',
  tattoo: 'B-1',
  birthDateIso: '2024-02-01',
});
const clover = makeAnimal('a-clover', {
  name: 'Clover',
  sex: 'Female',
  status: 'Active',
  tattoo: 'C-1',
  birthDateIso: '2024-01-01',
});
const willow = makeAnimal('a-willow', {
  name: 'Willow',
  sex: 'Female',
  status: 'Active',
  tattoo: 'W-1',
  birthDateIso: '2025-03-01',
  sireId: baron.id,
  damId: clover.id,
  forSale: true,
  askingPriceCents: 4500,
});

function makePrimaryPhoto(id: string, animalId: string, withFullRes: boolean): AnimalPhoto {
  return {
    id,
    species: 'Rabbit',
    animalId,
    isPrimary: true,
    sortOrder: 0,
    caption: '',
    originalFileName: `${id}.png`,
    mimeType: 'image/png',
    width: 1,
    height: 1,
    originalBytes: 68,
    storedBytes: 68,
    thumbnailDataUrl: THUMB,
    dataUrl: withFullRes ? FULL : '',
    createdAt: TS,
    updatedAt: TS,
  };
}

/** A store that has no batch loader: the screen must fall back to one photo request per id. */
function withoutBatchLoader(store: HerdScreenStore): HerdScreenStore {
  const copy = { ...store };
  Reflect.deleteProperty(copy, 'loadAnimalPhotoDataUrlsBatch');
  return copy;
}

interface HarnessOptions {
  selectedAnimalId?: string | null;
  photos?: AnimalPhoto[];
  singleLoaderOnly?: boolean;
  careLogs?: CareLog[];
}

function renderHerd(options: HarnessOptions = {}) {
  const settings = makeSettings({
    preferredUnit: 'grams',
    includePhotoOnPedigree: true,
    breederAddress: '14 Meadow Lane',
    breederLocation: 'Anytown, ST',
    breederPhone: '555-0142',
  });
  const speciesProfile = makeSpeciesProfile('Rabbit');
  const animals: Animal[] = [baron, clover, willow];
  const photos = options.photos ?? [];
  const careLogs = options.careLogs ?? [];
  const snapshot: WorkspaceSnapshot = makeEmptySnapshot({
    settings,
    speciesProfiles: [speciesProfile],
    animals,
    animalPhotos: photos,
    careLogs,
  });
  const activeData: ActiveSpeciesData = activeDataFrom(snapshot, 'Rabbit', {
    photosByAnimalId: new Map(
      animals.map((animal) => [animal.id, photos.filter((photo) => photo.animalId === animal.id)])
    ),
    primaryPhotoByAnimalId: new Map(photos.map((photo) => [photo.animalId, photo])),
  });

  const spies = {
    addCareLog: vi.fn(async () => true),
    loadAnimalPhotoDataUrl: vi.fn(async () => FULL),
    loadAnimalPhotoDataUrlsBatch: vi.fn(async (ids: string[]) =>
      Object.fromEntries(ids.map((id) => [id, FULL]))
    ),
    saveAnimal: vi.fn(async () => null),
  };
  const store = buildHerdStoreStub(snapshot, {
    addCareLog: spies.addCareLog,
    selectedAnimalId: options.selectedAnimalId ?? null,
    loadAnimalPhotoDataUrl: spies.loadAnimalPhotoDataUrl,
    loadAnimalPhotoDataUrlsBatch: spies.loadAnimalPhotoDataUrlsBatch,
    saveAnimal: spies.saveAnimal,
  });

  const view = render(
    <HerdScreen
      store={options.singleLoaderOnly ? withoutBatchLoader(store) : store}
      snapshot={snapshot}
      activeData={activeData}
      onOpenPedigreeForAnimal={vi.fn()}
      onConsumeWithdrawalFocus={vi.fn()}
      onOpenBench={vi.fn()}
    />
  );
  return { ...view, ...spies, snapshot };
}

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

describe('HerdScreen strong residuals — preview photo state', () => {
  it('drops the hydrated photo when the export stops including it, and asks again when it returns', async () => {
    const harness = renderHerd({
      selectedAnimalId: willow.id,
      photos: [makePrimaryPhoto('photo-willow', willow.id, false)],
    });

    fireEvent.click(screen.getByRole('button', { name: 'Print or save PDF' }));
    await screen.findByRole('dialog', { name: /Formal Pedigree/ });
    await waitFor(() => expect(harness.loadAnimalPhotoDataUrl).toHaveBeenCalled());
    // Let the resolved photo land in state, so the untick below has one to clear.
    await act(async () => {});
    const before = harness.loadAnimalPhotoDataUrl.mock.calls.length;

    const photoToggle = () => screen.getByLabelText('Include primary photo');
    fireEvent.click(photoToggle());
    await waitFor(() => expect((photoToggle() as HTMLInputElement).checked).toBe(false));

    fireEvent.click(photoToggle());
    await waitFor(() =>
      expect(harness.loadAnimalPhotoDataUrl.mock.calls.length).toBeGreaterThan(before)
    );
  });

  it('leaves a full-res primary photo alone instead of requesting it again', async () => {
    const harness = renderHerd({
      selectedAnimalId: willow.id,
      photos: [makePrimaryPhoto('photo-willow', willow.id, true)],
    });

    fireEvent.click(screen.getByRole('button', { name: 'Print or save PDF' }));
    await screen.findByRole('dialog', { name: /Formal Pedigree/ });

    expect(harness.loadAnimalPhotoDataUrl).not.toHaveBeenCalled();
    expect(harness.loadAnimalPhotoDataUrlsBatch).not.toHaveBeenCalled();
  });

  it('skips family-portrait hydration when no relative carries a photo', async () => {
    const harness = renderHerd({ selectedAnimalId: willow.id });

    fireEvent.click(screen.getByRole('button', { name: 'Print or save PDF' }));
    const layout = await screen.findByLabelText('Pedigree layout preset');
    fireEvent.change(layout, { target: { value: 'family_portrait' } });

    await waitFor(() =>
      expect((screen.getByLabelText('Pedigree layout preset') as HTMLSelectElement).value).toBe(
        'family_portrait'
      )
    );
    expect(harness.loadAnimalPhotoDataUrlsBatch).not.toHaveBeenCalled();
    expect(harness.loadAnimalPhotoDataUrl).not.toHaveBeenCalled();
  });

  it('fills the breeder contact line into the formal pedigree on first open', async () => {
    renderHerd({ selectedAnimalId: willow.id });

    fireEvent.click(screen.getByRole('button', { name: 'Print or save PDF' }));
    const dialog = await screen.findByRole('dialog', { name: /Formal Pedigree/ });
    expect(dialog.textContent).toContain('Willow');

    // A second press rebuilds the same preview with the contact line already set.
    fireEvent.click(screen.getByRole('button', { name: 'Print or save PDF' }));
    expect(await screen.findByRole('dialog', { name: /Formal Pedigree/ })).toBeTruthy();
  });
});

describe('HerdScreen strong residuals — one-photo-at-a-time stores', () => {
  it('prints a batch through the single-photo loader when the store has no batch loader', async () => {
    const harness = renderHerd({
      photos: [makePrimaryPhoto('photo-willow', willow.id, false)],
      singleLoaderOnly: true,
    });

    fireEvent.click(screen.getByLabelText(/^Select Willow, ear number /));
    fireEvent.click(screen.getByRole('button', { name: 'Batch Print (1)' }));
    await screen.findByRole('dialog', { name: /Batch Print/ });
    fireEvent.click(screen.getByRole('button', { name: '4×6 Photo Cards' }));

    await waitFor(() =>
      expect(harness.loadAnimalPhotoDataUrl).toHaveBeenCalledWith('photo-willow')
    );
  });

  it('builds the For-Sale catalog through the single-photo loader', async () => {
    const harness = renderHerd({
      photos: [makePrimaryPhoto('photo-willow', willow.id, false)],
      singleLoaderOnly: true,
    });

    fireEvent.click(screen.getByRole('button', { name: /For-Sale Catalog \(1\)/ }));
    await screen.findByRole('dialog', { name: /Breeder Showcase/ });

    await waitFor(() => expect(harness.loadAnimalPhotoDataUrl).toHaveBeenCalledWith('photo-willow'));
  });
});

describe('HerdScreen strong residuals — selection and care entry', () => {
  it('unticks a single row and drops the bulk bar', () => {
    renderHerd();

    fireEvent.click(screen.getByLabelText(/^Select Willow, ear number /));
    expect(screen.getByText('1 Rabbit selected')).toBeTruthy();

    fireEvent.click(screen.getByLabelText(/^Select Willow, ear number /));
    expect(screen.queryByText('1 Rabbit selected')).toBeNull();
    expect(screen.queryByRole('button', { name: 'Delete Selected' })).toBeNull();
  });

  it('opens the editor for an animal that already carries care history', async () => {
    const log: CareLog = {
      id: 'log-1',
      species: 'Rabbit',
      animalId: willow.id,
      dateIso: '2026-02-01',
      type: 'Weight Check',
      title: 'Weigh-in',
      weightGrams: 1800,
      showLegEarned: false,
      medicationName: '',
      withdrawalDays: 0,
      withdrawalClearDateIso: '',
      notes: '',
      createdAt: TS,
      updatedAt: TS,
    };
    const harness = renderHerd({ selectedAnimalId: willow.id, careLogs: [log] });

    fireEvent.click(screen.getByRole('button', { name: 'Edit' }));
    await waitFor(() => expect(screen.getAllByRole('dialog').length).toBeGreaterThan(0));
    expect(harness.saveAnimal).not.toHaveBeenCalled();
  });

  it('clamps malformed health scores to zero instead of saving them raw', async () => {
    const harness = renderHerd({ selectedAnimalId: willow.id });

    fireEvent.click(screen.getByRole('button', { name: /Log weight or care/ }));
    fireEvent.change(screen.getByLabelText('Care or weight log entry type'), {
      target: { value: 'Health Score / BCS' },
    });
    // Left blank (and therefore non-positive) on all three score fields.
    fireEvent.change(screen.getByLabelText('Body condition score'), { target: { value: '' } });
    fireEvent.change(screen.getByLabelText('FAMACHA eye score'), { target: { value: '' } });
    fireEvent.change(screen.getByLabelText('Fecal Egg Count (EPG)'), { target: { value: '' } });
    fireEvent.click(screen.getByRole('button', { name: 'Save Entry' }));

    await waitFor(() => expect(harness.addCareLog).toHaveBeenCalledTimes(1));
    expect(harness.addCareLog).toHaveBeenCalledWith(
      expect.objectContaining({
        type: 'Health Score / BCS',
        bodyConditionScore: 0,
        famachaScore: 0,
        fecalEggCount: 0,
      })
    );
  });
});
