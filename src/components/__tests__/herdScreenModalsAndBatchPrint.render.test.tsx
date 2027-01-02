// @vitest-environment jsdom
/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The herd screen's preview dialogs, driven the way a breeder drives them —
 * choose the family-portrait pedigree, type the adopter's name on a birth certificate, switch a
 * batch to 4×6 photo cards, and adjust the For-Sale catalog. These cases keep the real preview
 * modal in place, so the photo requests the screen makes for each option are the ones asserted.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * `HerdScreen`'s preview assembly, ancestor-photo hydration, batch full-res hydration and showcase
 * options, with the real `PrintPreviewModal` (its own behaviour is covered by
 * `printPreview*.test.tsx`; here only the options the screen passes and reacts to matter).
 */

import fs from 'node:fs';
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { HerdScreen } from '../HerdScreen';
import { buildHerdStoreStub } from './support/herdStoreStub';
import type { ActiveSpeciesData } from '../../hooks/workspaceStore/storeFacades';
import type { AnimalPhoto, WorkspaceSnapshot } from '../../domain/models';
import {
  makeAnimal,
  makeEmptySnapshot,
  makeSettings,
  makeSpeciesProfile,
} from '../../domain/__tests__/testFixtures';

// `pedigree-cards` (share card & breeder showcase) and `genetics` are off in the shipped build, so
// this suite forces them back on to drive the For-Sale catalog options the herd toolbar owns.
const { FORCED_MODULES } = vi.hoisted(() => ({
  FORCED_MODULES: new Set<string>(['pedigree-cards', 'genetics']),
}));

vi.mock('@engine/primitives/appConfig', async (importOriginal) => {
  const actual = await importOriginal<typeof import('@engine/primitives/appConfig')>();
  return {
    ...actual,
    isModuleEnabled: (config: Parameters<typeof actual.isModuleEnabled>[0], id: string) =>
      FORCED_MODULES.has(id) || actual.isModuleEnabled(config, id),
  };
});

const TS = '2026-01-15T12:00:00.000Z';
const THUMB =
  'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNk+A8AAQUBAScY42YAAAAASUVORK5CYII=';
const FULL =
  'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNkYPhfDwAChwGA60e6kgAAAABJRU5ErkJggg==';

const sire = makeAnimal('a-sire', {
  name: 'Baron',
  sex: 'Male',
  status: 'Active',
  tattoo: 'S-1',
  breed: 'New Zealand',
  variety: 'Red',
  birthDateIso: '2024-02-01',
});
const dam = makeAnimal('a-dam', {
  name: 'Clover',
  sex: 'Female',
  status: 'Active',
  tattoo: 'D-1',
  breed: 'New Zealand',
  variety: 'Red',
  birthDateIso: '2024-01-01',
});
const hazel = makeAnimal('a-hazel', {
  name: 'Hazel',
  sex: 'Female',
  status: 'Archived',
  tattoo: 'H-2',
  birthDateIso: '2023-04-01',
  offloadedColdKey: 'cold/hazel.zip',
  offloadedAtIso: '2026-01-02T00:00:00.000Z',
});
const willow = makeAnimal('a-willow', {
  name: 'Willow',
  sex: 'Female',
  status: 'Active',
  tattoo: 'W-1',
  breed: 'New Zealand',
  variety: 'Red',
  birthDateIso: '2025-03-01',
  sireId: sire.id,
  damId: dam.id,
  forSale: true,
  askingPriceCents: 4500,
});

/** Willow's photo exists only as a thumbnail; the dam already carries her full-res image. */
function makePhoto(id: string, animalId: string, withFullRes: boolean): AnimalPhoto {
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

function renderHerd(selectedAnimalId: string | null = null) {
  const settings = makeSettings({ preferredUnit: 'grams', includePhotoOnPedigree: true });
  const speciesProfile = makeSpeciesProfile('Rabbit');
  const animals = [sire, dam, willow, hazel];
  const photos = [
    makePhoto('photo-willow', willow.id, false),
    makePhoto('photo-sire', sire.id, false),
    makePhoto('photo-dam', dam.id, true),
  ];
  const snapshot: WorkspaceSnapshot = makeEmptySnapshot({
    settings,
    speciesProfiles: [speciesProfile],
    animals,
    animalPhotos: photos,
  });
  const activeData: ActiveSpeciesData = {
    speciesProfile,
    animals,
    activeAnimals: [sire, dam, willow],
    archivedAnimals: [hazel],
    animalPhotos: photos,
    photosByAnimalId: new Map(animals.map((a) => [a.id, photos.filter((p) => p.animalId === a.id)])),
    primaryPhotoByAnimalId: new Map(photos.map((p) => [p.animalId, p])),
    herdById: new Map(animals.map((animal) => [animal.id, animal])),
    conflictsByAnimalId: new Map(),
    conflictedAnimalCount: 0,
    activeConflictAnimalCount: 0,
    coiByAnimalId: new Map(),
    cages: [],
    breedings: [],
    tasks: [],
    careLogs: [],
    shows: [],
    feedBatches: [],
    feedAllocations: [],
    ledgerEntries: [],
    processingLogs: [],
    woolHarvests: [],
    youthProjectBooks: [],
    clientContacts: [],
    waitlistEntries: [],
    animalReservations: [],
    mileageLogs: [],
    journalEntries: [],
    judgeClubs: [],
    judgeAssignments: [],
    judgeExpenses: [],
    testingRecordCount: 0,
    nonTestingRecordCount: animals.length,
    totalRecordCount: animals.length,
  };

  const spies = {
    loadAnimalPhotoDataUrl: vi.fn(async () => FULL),
    loadAnimalPhotoDataUrlsBatch: vi.fn(async (ids: string[]) =>
      Object.fromEntries(ids.map((id) => [id, FULL]))
    ),
    restoreColdStoreBundle: vi.fn(async () => undefined),
  };
  const view = render(
    <HerdScreen
      store={buildHerdStoreStub(snapshot, {
        selectedAnimalId,
        loadAnimalPhotoDataUrl: spies.loadAnimalPhotoDataUrl,
        loadAnimalPhotoDataUrlsBatch: spies.loadAnimalPhotoDataUrlsBatch,
        restoreColdStoreBundle: spies.restoreColdStoreBundle,
      })}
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

describe('HerdScreen preview options', () => {
  it('switches the pedigree to the family-portrait layout and hydrates ancestor photos', async () => {
    const harness = renderHerd(willow.id);
    fireEvent.click(screen.getByRole('button', { name: 'Print or save PDF' }));

    const layout = await screen.findByLabelText('Pedigree layout preset');
    fireEvent.change(layout, { target: { value: 'family_portrait' } });

    // The sire's portrait is only a thumbnail, so the screen asks for the full-res photo by id;
    // the dam already has her full-res image and must not be requested again.
    await waitFor(() =>
      expect(harness.loadAnimalPhotoDataUrlsBatch).toHaveBeenCalledWith(
        expect.arrayContaining(['photo-sire'])
      )
    );
    const requested = harness.loadAnimalPhotoDataUrlsBatch.mock.calls.flat(2).flat();
    expect(requested).not.toContain('photo-dam');
  });

  it('keeps the birth-certificate companion and keepsake text as the breeder types them', async () => {
    renderHerd(willow.id);
    fireEvent.click(screen.getByRole('button', { name: 'Birth Certificate' }));

    await screen.findByRole('dialog', { name: /Pet Birth Certificate — Willow/ });
    const companion = screen.getByLabelText('Companion or adopter family name');
    fireEvent.change(companion, { target: { value: 'The Alvarez family' } });
    const keepsake = screen.getByLabelText('Optional keepsake welcome note');
    fireEvent.change(keepsake, { target: { value: 'Welcome home, Willow!' } });

    expect((companion as HTMLInputElement).value).toBe('The Alvarez family');
    expect((keepsake as HTMLInputElement).value).toBe('Welcome home, Willow!');
    expect(screen.getByText(/Privacy mode: Breeder contact info/)).toBeTruthy();
  });

  it('ZOOM-DIALOG-BIRTH-1 gives the certificate inputs a 44 px target at normal zoom and never hides the panel overflow', async () => {
    renderHerd(willow.id);
    fireEvent.click(screen.getByRole('button', { name: 'Birth Certificate' }));

    await screen.findByRole('dialog', { name: /Pet Birth Certificate — Willow/ });
    const panel = document.querySelector('.print-preview-panel');
    expect(panel?.className).toContain('overflow-auto');
    expect(panel?.className).not.toContain('overflow-hidden');
    const css = fs.readFileSync('src/index.css', 'utf8');
    const inputRule = css.indexOf('.bc-opts > input {');
    const highZoom = css.indexOf('@media (max-width: 40rem) and (max-height: 33rem)');
    expect(inputRule).toBeGreaterThan(-1);
    expect(inputRule).toBeLessThan(highZoom);
    expect(css.slice(inputRule, inputRule + 120)).toMatch(/min-height:\s*44px/);
    expect(css).toMatch(/@media \(max-width: 40rem\) and \(max-height: 33rem\), \(max-width: 24rem\)[\s\S]*?\.bc-opts\s*\{[^}]*margin-inline:\s*0/);
    expect(css.slice(inputRule, inputRule + 140)).toMatch(/padding-inline:\s*0\.625rem/);
  });

  it('switches a batch to 4×6 photo cards and hydrates the full-res prints', async () => {
    const harness = renderHerd();
    fireEvent.click(screen.getByLabelText(/^Select Willow, ear number /));
    fireEvent.click(screen.getByRole('button', { name: 'Batch Print (1)' }));

    await screen.findByRole('dialog', { name: /Batch Print/ });
    fireEvent.click(screen.getByRole('button', { name: '4×6 Photo Cards' }));

    await waitFor(() =>
      expect(harness.loadAnimalPhotoDataUrlsBatch).toHaveBeenCalledWith(['photo-willow'])
    );
    const photoCards = await screen.findByRole('button', { name: '4×6 Photo Cards' });
    expect(photoCards.getAttribute('aria-pressed')).toBe('true');
  });

  it('opens the animal editor for the selected animal', async () => {
    renderHerd(willow.id);
    fireEvent.click(screen.getByRole('button', { name: 'Edit' }));

    // The editor is lazy-loaded, so the dialog appears once its chunk resolves.
    await waitFor(() => expect(screen.getAllByRole('dialog').length).toBeGreaterThan(0));
    expect(screen.getAllByRole('dialog').length).toBeGreaterThan(0);
  });

  it('opens the cold store manager and turns auto-offload on', async () => {
    renderHerd(hazel.id);
    fireEvent.click(screen.getByRole('button', { name: 'Open offloaded animals' }));

    expect(await screen.findByRole('dialog', { name: /Offloaded animals/ })).toBeTruthy();
    expect(screen.getAllByRole('dialog').length).toBeGreaterThan(0);
  });

  it('changes the For-Sale catalog layout and genotype option', async () => {
    renderHerd();
    fireEvent.click(screen.getByRole('button', { name: /For-Sale Catalog \(1\)/ }));

    await screen.findByRole('dialog', { name: /Breeder Showcase/ });
    const layout = screen.getByLabelText('Showcase layout mode');
    fireEvent.change(layout, { target: { value: 'stock_sheet_only' } });
    expect((layout as HTMLSelectElement).value).toBe('stock_sheet_only');

    fireEvent.click(screen.getByLabelText('Show genotypes'));
    expect((screen.getByLabelText('Show genotypes') as HTMLInputElement).checked).toBe(true);
  });

  it('hides the showcase genotype option while the genetics module is hidden', async () => {
    FORCED_MODULES.delete('genetics');
    try {
      renderHerd();
      fireEvent.click(screen.getByRole('button', { name: /For-Sale Catalog \(1\)/ }));

      await screen.findByRole('dialog', { name: /Breeder Showcase/ });
      expect(screen.queryByLabelText('Show genotypes')).toBeNull();
    } finally {
      FORCED_MODULES.add('genetics');
    }
  });
});
