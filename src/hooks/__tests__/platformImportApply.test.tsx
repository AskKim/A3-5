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
import { HERD_ROSTER_CSV_HEADERS, exportAnimalsCsv } from '../../domain/csvExport';
import { resolveCsvColumnAssignments } from '../../domain/importers/csvColumnMapper';
import { UniversalPedigreeImporter } from '../../domain/importers/csvPedigreeImporter';
import { parseDelimitedTable } from '@engine/codecs/archiveAndCsvUtils';
import { makeAnimal, makeEmptySnapshot, makeSpeciesProfile } from '../../domain/__tests__/testFixtures';
import { useWorkspaceStore } from '../useWorkspaceStore';
import { PENDING_KEEPER_ACTION_STORAGE_KEY } from '../workspaceStore/pendingKeeperAction';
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
  window.localStorage.clear();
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
      'Spreadsheet or backup file import complete: 5 new animals (6 parent links), 5 weights saved on the animals, 0 breedings, 0 care journal entries.'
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
      'Spreadsheet or backup file import complete: 0 new animals (0 parent links), 0 weights saved on the animals, 0 breedings, 0 care journal entries.'
    );
  });

  it('W2: names the own-roster CSV import as Herd (.CSV) in the toast', async () => {
    const { view } = await bootStore();

    await act(async () => {
      await view.result.current.applyPlatformImportPreview(
        makePreview({
          platformName: 'Herd (.CSV)',
          animals: [makeAnimal('own-csv-1', { weightGrams: 0, sex: 'Male' })],
        })
      );
    });

    expect(view.result.current.statusMessage).toBe(
      'Herd (.CSV) import complete: 1 new animal (0 parent links), 0 weights saved on the animals, 0 breedings, 0 care journal entries.'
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
    expect(view.result.current.errorMessage).toBe('Could not import HerdBoss data. Nothing was saved; try again.');
    expect(view.result.current.statusMessage).toBeNull();
    expect(view.result.current.snapshot?.animals.map((a) => a.id)).toEqual(['existing-1']);
  });

  it('HALF-WRITE-NOTICE-1: marks the import before replaceSnapshot and clears it after success', async () => {
    window.localStorage.clear();
    const { view, adapter } = await bootStore({ animals: [makeAnimal('existing-1')] });
    let release!: () => void;
    const gate = new Promise<void>((resolve) => {
      release = resolve;
    });
    const original = adapter.replaceSnapshot.bind(adapter);
    const spy = vi.spyOn(adapter, 'replaceSnapshot').mockImplementation(async (snapshot) => {
      await gate;
      await original(snapshot);
    });

    let run!: Promise<unknown>;
    act(() => {
      run = view.result.current.applyPlatformImportPreview(
        makePreview({ animals: [makeAnimal('import-1')] })
      );
    });
    await waitFor(() => expect(spy).toHaveBeenCalledTimes(1));
    const raw = window.localStorage.getItem(PENDING_KEEPER_ACTION_STORAGE_KEY) ?? '';
    expect(JSON.parse(raw)).toMatchObject({ v: 1, action: 'import' });

    await act(async () => {
      release();
      await run;
    });
    expect(window.localStorage.getItem(PENDING_KEEPER_ACTION_STORAGE_KEY)).toBeNull();
  });

  it('HALF-WRITE-NOTICE-1: writes the import mark and clears it when replaceSnapshot rejects', async () => {
    window.localStorage.clear();
    const { view, adapter } = await bootStore({ animals: [makeAnimal('existing-1')] });
    let reject!: (err: Error) => void;
    const gate = new Promise<void>((_resolve, rej) => {
      reject = rej;
    });
    const spy = vi.spyOn(adapter, 'replaceSnapshot').mockImplementation(async () => {
      await gate;
    });

    let run!: Promise<unknown>;
    act(() => {
      run = view.result.current
        .applyPlatformImportPreview(makePreview({ animals: [makeAnimal('import-1')] }))
        .catch(() => undefined);
    });
    await waitFor(() => expect(spy).toHaveBeenCalledTimes(1));
    expect(window.localStorage.getItem(PENDING_KEEPER_ACTION_STORAGE_KEY)).toContain('"action":"import"');

    await act(async () => {
      reject(new Error('disk full'));
      await run;
    });
    expect(window.localStorage.getItem(PENDING_KEEPER_ACTION_STORAGE_KEY)).toBeNull();
    expect(view.result.current.errorMessage).toBe(
      'Could not import HerdBoss data. Nothing was saved; try again.'
    );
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

describe('CSV-ROUNDTRIP-1: the app’s own roster export imported back whole', () => {
  it('matches every column animal by animal after a real 293-animal export merges into an empty workspace', async () => {
    const text = fs.readFileSync(path.join(process.cwd(), 'proof/herd-roster-export.csv'), 'utf8');
    const source = parseDelimitedTable(text);
    // The proof file was exported before the 247 columns were appended; its 41 columns stay valid.
    expect(source.headers).toEqual([...HERD_ROSTER_CSV_HEADERS.slice(0, 41)]);
    expect(source.rows).toHaveLength(293);

    const resolution = resolveCsvColumnAssignments(source.headers, source.rows);
    expect(resolution.unmappedColumns).toEqual([]);
    expect(resolution.rebuiltColumns).toEqual(['Lineage_Potential_Carriers']);

    const preview = UniversalPedigreeImporter.parse(
      [{ fileName: 'herd-roster-export.csv', bytes: new TextEncoder().encode(text) }],
      makeEmptySnapshot(),
      { fallbackSpeciesName: 'Rabbit' }
    );
    expect(preview.animals).toHaveLength(293);
    expect(preview.parentLinksResolved).toBe(298);

    const { view } = await bootStore();
    await act(async () => {
      await view.result.current.applyPlatformImportPreview(preview);
    });
    const stored = view.result.current.snapshot;
    expect(stored?.animals).toHaveLength(293);
    expect(stored?.animals.filter((animal) => animal.archived)).toHaveLength(282);

    // Re-export the stored herd with the app's own writer and compare every column of every animal
    // against the file that came in. The rebuilt lineage is recomputed from the same pedigree,
    // and the photo count/file come from the photo records, which do not travel in a CSV (the
    // source file had one photo: NZR-301 / 1 / rabbit-sample-photo.png, so those two cells are the
    // only expected differences among the original 41 columns).
    const reexported = exportAnimalsCsv(
      stored!.animals,
      stored!.speciesProfiles,
      stored!.settings,
      undefined,
      stored!.animalPhotos ?? []
    );
    const out = parseDelimitedTable(reexported);
    expect(out.headers).toEqual([...HERD_ROSTER_CSV_HEADERS]);
    const rowKey = (row: Record<string, string>) =>
      `${row.Species}|${row.Tattoo_ID}|${row.Name}`;
    const outByKey = new Map(out.rows.map((row) => [rowKey(row), row]));
    const mismatches: string[] = [];
    for (const sourceRow of source.rows) {
      const outRow = outByKey.get(rowKey(sourceRow));
      if (!outRow) {
        mismatches.push(`${rowKey(sourceRow)}: missing after merge`);
        continue;
      }
      for (const header of source.headers) {
        const expected =
          header === 'Photo_Count'
            ? '0'
            : header === 'Primary_Photo_File'
              ? ''
              : sourceRow[header];
        if (outRow[header] !== expected) {
          mismatches.push(
            `${rowKey(sourceRow)} ${header}: expected ${JSON.stringify(expected)}, got ${JSON.stringify(outRow[header])}`
          );
        }
      }
    }
    expect(mismatches).toEqual([]);
  }, 30_000);
});
