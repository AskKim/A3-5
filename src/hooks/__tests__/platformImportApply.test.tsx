// @vitest-environment jsdom
/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Importing from another breeder app ends with one write that has to land the
 * animals, the litters, the care history and any brand-new species all at once — and has to say
 * exactly what it took in, because that sentence is the only receipt the breeder gets.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * `applyPlatformImportPreview` in `useWorkspaceStore` (this file).
 *
 * The preview has already been resolved against the current barn by the importer, so the store's job
 * is the write: merge the incoming snapshot with the live one, flag conflicted animals for attention,
 * re-order the species list so imported species sit in front, pick the species to open, and report
 * counts for animals, parent links, breedings, care logs, optimized photos and new species. A silent
 * partial write here leaves animals without their litters or a species list with duplicate sort
 * orders, so the whole path is exercised through the mounted store on the memory adapter.
 */

import 'fake-indexeddb/auto';
import fs from 'node:fs';
import path from 'node:path';
import { act, renderHook, waitFor } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import type { AnimalPhoto, BreedingRecord, CareLog, SpeciesProfile } from '../../domain/models';
import type { PlatformImportPreview } from '../../domain/importers/importerTypes';
import { UniversalPedigreeImporter } from '../../domain/importers/csvPedigreeImporter';
import { makeAnimal, makeEmptySnapshot, makeSpeciesProfile } from '../../domain/__tests__/testFixtures';
import { useWorkspaceStore } from '../useWorkspaceStore';
import { createMemoryStorageAdapter } from './support/memoryStorageAdapter';

const TS = '2026-01-15T12:00:00.000Z';

function makePreview(overrides: Partial<PlatformImportPreview> = {}): PlatformImportPreview {
  return {
    platformId: 'herdboss',
    platformName: 'HerdBoss',
    archiveNames: ['herdboss-export.json'],
    diagnostics: [],
    stagedPhotos: [],
    stagedPhotosRawBytes: 0,
    missingPhotoZipRefsCount: 0,
    deferredMediaCount: 0,
    deferredMediaBytes: 0,
    deferredMediaSampleNames: [],
    deferredManifestRowCount: 0,
    animalsWithMultipleImagesCount: 0,
    warnings: [],
    speciesDetected: ['Rabbit'],
    newSpeciesProfiles: [],
    animals: [],
    matchedExistingAnimalsCount: 0,
    conflicts: [],
    parentLinksResolved: 0,
    placeholderAncestorsCreated: 0,
    cages: [],
    breedings: [],
    tasks: [],
    careLogs: [],
    shows: [],
    schemaDiagnosticReport: '',
    ...overrides,
  };
}

function makeBreeding(id: string): BreedingRecord {
  return {
    id,
    species: 'Rabbit',
    sireId: 'sire',
    damId: 'dam',
    sireName: 'Sire',
    damName: 'Dam',
    bredDateIso: '2026-02-01',
    expectedDueDateIso: '2026-03-04',
    actualBirthDateIso: '',
    projectedCoiPercent: 0,
    liveCount: 0,
    stillbornCount: 0,
    fosteredCount: 0,
    weanedCount: 0,
    offspringCreated: false,
    status: 'Bred',
    notes: '',
    createdAt: TS,
    updatedAt: TS,
  };
}

function makeCareLog(id: string): CareLog {
  return {
    id,
    species: 'Rabbit',
    animalId: 'a',
    dateIso: '2026-02-02',
    type: 'Weight Check',
    title: 'Weight check',
    weightGrams: 4000,
    showLegEarned: false,
    notes: '',
    createdAt: TS,
    updatedAt: TS,
  };
}

function makePhoto(id: string, animalId: string, originalBytes: number, storedBytes: number): AnimalPhoto {
  return {
    id,
    species: 'Rabbit',
    animalId,
    isPrimary: true,
    sortOrder: 0,
    caption: '',
    originalFileName: `${id}.jpg`,
    mimeType: 'image/jpeg',
    width: 800,
    height: 600,
    originalBytes,
    storedBytes,
    thumbnailDataUrl: 'data:image/jpeg;base64,thumb',
    dataUrl: 'data:image/jpeg;base64,full',
    createdAt: TS,
    updatedAt: TS,
  };
}

const mountedViews: Array<{ unmount: () => void }> = [];

afterEach(async () => {
  await act(async () => {
    for (const view of mountedViews.splice(0)) view.unmount();
  });
});

async function bootStore(snapshotOverrides = {}) {
  const adapter = createMemoryStorageAdapter(makeEmptySnapshot(snapshotOverrides));
  const view = renderHook(() => useWorkspaceStore({ storageAdapter: adapter }));
  mountedViews.push(view);
  await waitFor(() => expect(view.result.current.isLoading).toBe(false), { timeout: 10_000 });
  await waitFor(() => expect(view.result.current.snapshot).not.toBeNull(), { timeout: 10_000 });
  return { view, adapter };
}

/** The keeper's own file from the walk: five rabbits, a `Weight` on every row, no care entries. */
function parseWillowLanePreview(): PlatformImportPreview {
  const text = fs.readFileSync(
    path.join(process.cwd(), 'docs/fixtures/import-samples/willow-lane-rabbits.csv'),
    'utf8'
  );
  return UniversalPedigreeImporter.parse(
    [{ fileName: 'willow-lane-rabbits.csv', bytes: new TextEncoder().encode(text) }],
    makeEmptySnapshot(),
    { fallbackSpeciesName: 'Rabbit' }
  );
}

describe('Applying a platform import preview', () => {
  // F10-7. The weights landed on the animals and the toast said `0 logs`, so the keeper could not
  // tell whether the weight was a record or a one-off value. Every number in the toast is now the
  // number of things the write added, the weights that arrived have their own number, and a zero
  // names what it is zero of, in the keeper's words.
  it('counts the weights that landed on the animals, not the care entries the file did not bring', async () => {
    const { view } = await bootStore();

    await act(async () => {
      await view.result.current.applyPlatformImportPreview(parseWillowLanePreview());
    });

    const animals = view.result.current.snapshot?.animals ?? [];
    expect(animals).toHaveLength(5);
    expect(animals.filter((a) => a.weightGrams > 0)).toHaveLength(5);
    expect(view.result.current.statusMessage).toBe(
      'Spreadsheet & JSON Pedigree Importer import complete: 5 new animals (6 parent links), 5 weights saved on the animals, 0 breedings, 0 care journal entries.'
    );
  });

  it('reports what the second import of one file actually added: nothing', async () => {
    const { view } = await bootStore();
    const preview = parseWillowLanePreview();

    await act(async () => {
      await view.result.current.applyPlatformImportPreview(preview);
    });
    await act(async () => {
      await view.result.current.applyPlatformImportPreview(preview);
    });

    expect(view.result.current.snapshot?.animals).toHaveLength(5);
    expect(view.result.current.statusMessage).toBe(
      'Spreadsheet & JSON Pedigree Importer import complete: 0 new animals (0 parent links), 0 weights saved on the animals, 0 breedings, 0 care journal entries.'
    );
  });

  it('writes the animals, litters and care history and reports every count', async () => {
    const { view } = await bootStore();

    await act(async () => {
      await view.result.current.applyPlatformImportPreview(
        makePreview({
          animals: [
            makeAnimal('import-1', { weightGrams: 0, sex: 'Male' }),
            makeAnimal('import-2', { weightGrams: 0, sex: 'Female', sireId: 'import-1' }),
            makeAnimal('import-3', {
              weightGrams: 0,
              sex: 'Female',
              sireId: 'import-1',
              damId: 'import-2',
            }),
          ],
          parentLinksResolved: 3,
          breedings: [makeBreeding('litter-1')],
          careLogs: [makeCareLog('log-1')],
        })
      );
    });

    const snapshot = view.result.current.snapshot;
    expect(snapshot?.animals.map((a) => a.id).sort()).toEqual(['import-1', 'import-2', 'import-3']);
    expect(snapshot?.breedings.map((b) => b.id)).toEqual(['litter-1']);
    expect(snapshot?.careLogs.map((l) => l.id)).toEqual(['log-1']);
    expect(view.result.current.statusMessage).toBe(
      'HerdBoss import complete: 3 new animals (3 parent links), 0 weights saved on the animals, 1 breeding, 1 care journal entry.'
    );
  });

  it('keeps the current barn data alongside the imported records', async () => {
    const { view } = await bootStore({
      animals: [makeAnimal('existing-1')],
      careLogs: [makeCareLog('existing-log')],
    });

    await act(async () => {
      await view.result.current.applyPlatformImportPreview(
        makePreview({ animals: [makeAnimal('import-1')] })
      );
    });

    const snapshot = view.result.current.snapshot;
    expect(snapshot?.animals.map((a) => a.id).sort()).toEqual(['existing-1', 'import-1']);
    expect(snapshot?.careLogs.map((l) => l.id)).toEqual(['existing-log']);
  });

  it('puts imported species ahead of the existing ones and opens the first', async () => {
    const { view } = await bootStore();
    const goat = makeSpeciesProfile('Goat');

    await act(async () => {
      await view.result.current.applyPlatformImportPreview(
        makePreview({
          animals: [makeAnimal('import-1', { species: 'Goat', weightGrams: 0 })],
          speciesDetected: ['Goat'],
          newSpeciesProfiles: [goat],
        })
      );
    });

    const species = view.result.current.snapshot?.speciesProfiles ?? [];
    expect(species.map((s) => s.name).slice(0, 3)).toEqual(['Goat', 'Rabbit', 'Sheep']);
    expect(species.map((s) => s.sortOrder)).toEqual([0, 1, 2]);
    expect(view.result.current.activeSpeciesName).toBe('Goat');
    expect(view.result.current.statusMessage).toBe(
      'HerdBoss import complete: 1 new animal (0 parent links), 0 weights saved on the animals, 0 breedings, 0 care journal entries, +1 custom species (Goat).'
    );
  });

  it('opens the only detected species when the import brought nothing new', async () => {
    const { view } = await bootStore();

    await act(async () => {
      await view.result.current.applyPlatformImportPreview(
        makePreview({ animals: [makeAnimal('import-1')], speciesDetected: ['Sheep'] })
      );
    });

    expect(view.result.current.activeSpeciesName).toBe('Sheep');
  });

  it('summarises the photo optimisation and leaves several detected species on the current one', async () => {
    const { view } = await bootStore();
    const before = view.result.current.activeSpeciesName;

    await act(async () => {
      await view.result.current.applyPlatformImportPreview(
        makePreview({
          animals: [makeAnimal('import-1', { weightGrams: 0 })],
          speciesDetected: ['Rabbit', 'Sheep'],
        }),
        [
          makePhoto('photo-1', 'import-1', 4_000_000, 1_000_000),
          makePhoto('photo-2', 'import-1', 2_000_000, 500_000),
        ]
      );
    });

    expect(view.result.current.activeSpeciesName).toBe(before);
    expect(view.result.current.snapshot?.animalPhotos.map((p) => p.id)).toEqual([
      'photo-1',
      'photo-2',
    ]);
    expect(view.result.current.statusMessage).toMatch(
      /^HerdBoss import complete: 1 new animal \(0 parent links\), 0 weights saved on the animals, 0 breedings, 0 care journal entries, 2 optimized photos \(.* → .*\)\.$/
    );
  });

  it('reports a refused write and leaves the barn as it was', async () => {
    const { view, adapter } = await bootStore({ animals: [makeAnimal('existing-1')] });
    const failure = vi.spyOn(adapter, 'replaceSnapshot').mockRejectedValue(new Error('disk full'));

    await act(async () => {
      await expect(
        view.result.current.applyPlatformImportPreview(
          makePreview({ animals: [makeAnimal('import-1')] })
        )
      ).rejects.toThrow('disk full');
    });

    failure.mockRestore();
    expect(view.result.current.errorMessage).toBe('Could not import HerdBoss data: disk full');
    expect(view.result.current.statusMessage).toBeNull();
    expect(view.result.current.snapshot?.animals.map((a) => a.id)).toEqual(['existing-1']);
  });

  it('opens the imported species profile when it is the only one the import created', async () => {
    const { view } = await bootStore();
    const goat: SpeciesProfile = { ...makeSpeciesProfile('Goat'), sortOrder: 99 };

    await act(async () => {
      await view.result.current.applyPlatformImportPreview(
        makePreview({ newSpeciesProfiles: [goat], speciesDetected: [] })
      );
    });

    expect(view.result.current.activeSpeciesName).toBe('Goat');
    expect(view.result.current.snapshot?.speciesProfiles[0].sortOrder).toBe(0);
  });
});
