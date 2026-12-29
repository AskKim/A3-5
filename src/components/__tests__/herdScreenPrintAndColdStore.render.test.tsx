// @vitest-environment jsdom
/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The herd screen's print buttons, archive panel and For-Sale catalog, proven
 * through the rendered screen — including the photo hydration each preview asks for.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * `HerdScreen`'s preview assembly (`src/components/HerdScreen.tsx` lines that build `previewDoc`), the
 * three hydration effects, `HerdBatchPrintPreview` and the cold-store stub. `PrintPreviewModal`
 * itself is mocked to a labelled dialog so these cases assert what the screen hands it (title, HTML)
 * without re-testing the modal's own suite. The registry list, care log and sample-ask flows stay in
 * `herdRegistry.render.test.tsx`.
 */

import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';

// `pedigree-cards` (share card & breeder showcase) and `cage-cards` (the animal page's Cage Card) are
// off in the shipped build, so this suite forces both back on to drive their herd launchers; the gate
// case below hides cage-cards again to prove the button goes with it.
const { FORCED_MODULES, HIDDEN_MODULES } = vi.hoisted(() => ({
  FORCED_MODULES: new Set<string>(['pedigree-cards', 'cage-cards']),
  HIDDEN_MODULES: new Set<string>(),
}));

vi.mock('@engine/primitives/appConfig', async (importOriginal) => {
  const actual = await importOriginal<typeof import('@engine/primitives/appConfig')>();
  return {
    ...actual,
    isModuleEnabled: (config: Parameters<typeof actual.isModuleEnabled>[0], id: string) =>
      HIDDEN_MODULES.has(id) ? false : FORCED_MODULES.has(id) || actual.isModuleEnabled(config, id),
  };
});

vi.mock('../PrintPreviewModal', () => ({
  PrintPreviewModal: (props: {
    title: string;
    htmlContent: string;
    onClose: () => void;
    batchPrintOptions?: { layout: string };
    onChangeBatchPrintOptions?: (options: { layout: string }) => void;
  }) => (
    <div role="dialog" aria-label={props.title}>
      <button type="button" onClick={props.onClose}>
        Close preview
      </button>
      <output data-testid="preview-html">{props.htmlContent.slice(0, 120)}</output>
      {props.batchPrintOptions && props.onChangeBatchPrintOptions && (
        <button
          type="button"
          onClick={() =>
            props.onChangeBatchPrintOptions?.({ ...props.batchPrintOptions, layout: 'photo_cards_4x6' })
          }
        >
          Use photo cards layout
        </button>
      )}
    </div>
  ),
}));

import { HerdScreen } from '../HerdScreen';
import { buildHerdStoreStub } from './support/herdStoreStub';
import type { ActiveSpeciesData } from '../../hooks/workspaceStore/storeFacades';
import type { AnimalPhoto, WorkspaceSnapshot } from '../../domain/models';
import { makeAnimal, makeEmptySnapshot, makeSettings, makeSpeciesProfile } from '../../domain/__tests__/testFixtures';

const TS = '2026-01-15T12:00:00.000Z';
const THUMB =
  'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNk+A8AAQUBAScY42YAAAAASUVORK5CYII=';
const FULL =
  'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNkYPhfDwAChwGA60e6kgAAAABJRU5ErkJggg==';

const willow = makeAnimal('a-willow', {
  name: 'Willow',
  sex: 'Female',
  status: 'Active',
  tattoo: 'W-1',
  breed: 'New Zealand',
  variety: 'Red',
  birthDateIso: '2025-03-01',
  forSale: true,
  askingPriceCents: 4500,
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

function makePrimaryPhoto(id: string, animalId: string): AnimalPhoto {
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
    dataUrl: '',
    createdAt: TS,
    updatedAt: TS,
  };
}

function renderHerd(selectedAnimalId: string | null) {
  const settings = makeSettings({ preferredUnit: 'grams', includePhotoOnPedigree: true });
  const speciesProfile = makeSpeciesProfile('Rabbit');
  const animals = [willow, hazel];
  const photo = makePrimaryPhoto('photo-willow', willow.id);
  const snapshot: WorkspaceSnapshot = makeEmptySnapshot({
    settings,
    speciesProfiles: [speciesProfile],
    animals,
    animalPhotos: [photo],
  });
  const activeData: ActiveSpeciesData = {
    speciesProfile,
    animals,
    activeAnimals: [willow],
    archivedAnimals: [hazel],
    animalPhotos: [photo],
    photosByAnimalId: new Map([[willow.id, [photo]]]),
    primaryPhotoByAnimalId: new Map([[willow.id, photo]]),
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
    loadAnimalPhotoDataUrlsBatch: vi.fn(async () => ({ 'photo-willow': FULL })),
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
  return { ...view, ...spies, snapshot, settings, speciesProfile };
}

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

describe('HerdScreen print previews', () => {
  it('opens a cage card preview with generated thermal-card HTML and closes it', async () => {
    renderHerd(willow.id);
    fireEvent.click(screen.getByRole('button', { name: 'Cage Card' }));

    const dialog = await screen.findByRole('dialog', { name: /Cage Card — Willow/ });
    expect(dialog).toBeTruthy();
    expect(screen.getByTestId('preview-html').textContent).toMatch(/<|Willow/);

    fireEvent.click(screen.getByRole('button', { name: 'Close preview' }));
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
  });

  it('opens a formal pedigree preview, hydrates the primary photo and closes it', async () => {
    const harness = renderHerd(willow.id);
    fireEvent.click(screen.getByRole('button', { name: 'Print or save PDF' }));

    await screen.findByRole('dialog', { name: /Formal Pedigree/ });
    // The primary photo exists only as a thumbnail, so the preview asks the store for full res.
    await waitFor(() =>
      expect(harness.loadAnimalPhotoDataUrl).toHaveBeenCalledWith('photo-willow')
    );
    fireEvent.click(screen.getByRole('button', { name: 'Close preview' }));
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
  });

  it('opens a birth certificate preview and clears it on close', async () => {
    renderHerd(willow.id);
    fireEvent.click(screen.getByRole('button', { name: 'Birth Certificate' }));

    await screen.findByRole('dialog', { name: /Pet Birth Certificate — Willow/ });
    fireEvent.click(screen.getByRole('button', { name: 'Close preview' }));
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
  });

  it('opens the For-Sale breeder showcase from the herd toolbar', async () => {
    const harness = renderHerd(null);
    fireEvent.click(screen.getByRole('button', { name: /For-Sale Catalog \(1\)/ }));

    await screen.findByRole('dialog', { name: /Breeder Showcase/ });
    await waitFor(() => expect(harness.loadAnimalPhotoDataUrlsBatch).toHaveBeenCalled());
  });

  it('batch-prints a checked animal through the extracted batch preview', async () => {
    const harness = renderHerd(null);
    fireEvent.click(screen.getByLabelText(/^Select Willow, ear number /));
    fireEvent.click(screen.getByRole('button', { name: 'Batch Print (1)' }));

    await screen.findByRole('dialog', { name: /Batch Print/ });
    // The default cage-card layout uses thumbnails; the 4x6 photo card asks for full res.
    fireEvent.click(screen.getByRole('button', { name: 'Use photo cards layout' }));
    await waitFor(() =>
      expect(harness.loadAnimalPhotoDataUrlsBatch).toHaveBeenCalledWith(['photo-willow'])
    );
  });
});

describe('HerdScreen cold-store bundle stub', () => {
  it('shows the offload panel, opens /cold and restores the bundle', async () => {
    const harness = renderHerd(hazel.id);

    expect(screen.getByText(/Offloaded animal/)).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: /Restore Full Photos & Logs/ }));
    await waitFor(() =>
      expect(harness.restoreColdStoreBundle).toHaveBeenCalledWith('cold/hazel.zip', {
        restoreToActiveStatus: false,
        deleteColdBundleAfterRestore: true,
      })
    );

    fireEvent.click(screen.getByRole('button', { name: 'Open offloaded animals' }));
    expect(await screen.findByRole('dialog', { name: /Offloaded animals/ })).toBeTruthy();
  });
});

describe('HerdScreen cage-cards gate', () => {
  it('takes the animal page Cage Card button away with the module', () => {
    HIDDEN_MODULES.add('cage-cards');
    try {
      renderHerd(willow.id);
      expect(screen.queryByRole('button', { name: 'Cage Card' })).toBeNull();
      expect(screen.getByRole('button', { name: 'Print or save PDF' })).toBeTruthy();
    } finally {
      HIDDEN_MODULES.delete('cage-cards');
    }
  });
});
