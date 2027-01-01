// @vitest-environment jsdom
/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * External importer panel, review-queue depth. The shallow render suite covers mount, the starter
 * template download and the happy-path merge; this one drives the guards that keep a bad archive out
 * of the workspace (count/size caps, duplicate names, unreadable files), the species combobox, spreadsheet
 * column remapping, unresolved-parent handling, conflict bulk rules, lifecycle archive overrides and
 * the photo-optimise hand-off.
 */

import { act, cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { Animal, AnimalPhoto, SpeciesProfile } from '../../domain/models';
import type { AnimalImportConflict } from '../../domain/importers/conflictResolver';
import type {
  CsvColumnPreviewItem,
  ImporterRunOptions,
  PlatformImportPreview,
  StagedImportedPhoto,
} from '../../domain/importers/importerTypes';
import { buildFullPredefinedSampleSnapshot } from '../../domain/sampleData';
import { HERD_ROSTER_CSV_HEADERS } from '../../domain/csvExport';
import { CSV_REBUILT_COLUMN_REASONS } from '../../domain/importers/csvColumnMapper';
import { STARTER_CSV_REAL_ANIMALS_SENTENCE } from '../../domain/importers/csvStarterTemplate';
import {
  DEVICE_CAPABILITY_TIERS,
  type DeviceCapabilityAssessment,
} from '../../domain/deviceCapability';
import {
  MAX_CSV_TEXT_BYTES,
  MAX_EXTERNAL_IMPORT_FILES,
  MAX_EXTERNAL_IMPORT_TOTAL_BYTES,
} from '../../domain/inputSanitization';
import {
  resetImageOptimizerPort,
  setImageOptimizerPort,
  type ImageOptimizerPort,
} from '../../app/ports/imageOptimizer';
import type { BatchImportPhotoResult } from '../../storage/webImageOptimizer';
import { ExternalImporterPanel } from '../ExternalImporterPanel';

const downloadTextFileMock = vi.fn(
  async (_fileName: string, _content: string, _mimeType?: string) => undefined
);
const copyTextMock = vi.fn(async (_text: string): Promise<'clipboard' | 'execCommand' | 'unsupported'> => 'clipboard');

vi.mock('@utils/webFileActions', async (importOriginal) => {
  const actual = await importOriginal<typeof import('@utils/webFileActions')>();
  return {
    ...actual,
    downloadTextFile: (...args: Parameters<typeof actual.downloadTextFile>) =>
      downloadTextFileMock(...args),
    copyTextWithFallback: (...args: Parameters<typeof actual.copyTextWithFallback>) =>
      copyTextMock(...args),
  };
});

let nextPreview: PlatformImportPreview;
let parseFailure: Error | null = null;

const parseExternalImportMock = vi.fn(
  async (
    ..._args: Parameters<
      typeof import('../../storage/offThreadWorkerClient').parseExternalImportOffThread
    >
  ): Promise<PlatformImportPreview> => {
    if (parseFailure) throw parseFailure;
    return nextPreview;
  }
);

vi.mock('../../storage/offThreadWorkerClient', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../../storage/offThreadWorkerClient')>();
  return {
    ...actual,
    parseExternalImportOffThread: (
      ...args: Parameters<typeof actual.parseExternalImportOffThread>
    ) => parseExternalImportMock(...args),
  };
});

const SNAPSHOT = buildFullPredefinedSampleSnapshot();

function incomingAnimal(overrides: Partial<Animal> = {}): Animal {
  const base = SNAPSHOT.animals[0];
  return { ...base, id: 'import-1', name: 'Imported Bramble', tattoo: 'IMP1', ...overrides };
}

function buildPreview(overrides: Partial<PlatformImportPreview> = {}): PlatformImportPreview {
  return {
    platformId: 'universal-pedigree',
    platformName: 'Universal Pedigree / Spreadsheet',
    archiveNames: ['herd.csv'],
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
    schemaDiagnosticReport: 'herd.csv · 1 row · headers: Name, Species',
    ...overrides,
  };
}

function stagedPhoto(overrides: Partial<StagedImportedPhoto> = {}): StagedImportedPhoto {
  return {
    id: 'photo-1',
    species: 'Rabbit',
    animalId: 'import-1',
    animalName: 'Imported Bramble',
    isPrimary: true,
    sortOrder: 0,
    caption: '',
    originalFileName: 'bramble.jpg',
    entryPath: 'photos/bramble.jpg',
    mimeHint: 'image/jpeg',
    bytes: new Uint8Array([1, 2, 3]),
    ...overrides,
  };
}

function optimizedPhoto(): AnimalPhoto {
  return {
    id: 'photo-1',
    species: 'Rabbit',
    animalId: 'import-1',
    isPrimary: true,
    sortOrder: 0,
    caption: '',
    originalFileName: 'bramble.jpg',
    mimeType: 'image/webp',
    width: 960,
    height: 960,
    originalBytes: 3,
    storedBytes: 2,
    thumbnailDataUrl: 'data:image/webp;base64,AA',
    dataUrl: 'data:image/webp;base64,AA',
    createdAt: '2026-01-01T00:00:00.000Z',
    updatedAt: '2026-01-01T00:00:00.000Z',
  };
}

function conflictFor(animal: Animal): AnimalImportConflict {
  return {
    animalId: animal.id,
    species: animal.species,
    displayName: animal.name,
    displayTag: animal.tattoo,
    matchedBy: 'Tag / Tattoo',
    existingAnimal: animal,
    incomingAnimal: animal,
    contradictions: [
      {
        field: 'name',
        label: 'Name',
        existingDisplay: 'Bramble',
        incomingDisplay: animal.name,
        supportsCombine: false,
        defaultChoice: 'existing',
      },
      {
        field: 'notes',
        label: 'Notes',
        existingDisplay: 'Old note',
        incomingDisplay: 'New note',
        supportsCombine: true,
        defaultChoice: 'combine',
      },
    ],
  };
}

const optimizeBatchMock = vi.fn(
  async (
    staged: StagedImportedPhoto[],
    _presetId?: Parameters<ImageOptimizerPort['optimizeStagedImporterPhotos']>[1],
    onProgress?: Parameters<ImageOptimizerPort['optimizeStagedImporterPhotos']>[2]
  ): Promise<BatchImportPhotoResult> => {
    onProgress?.({ completed: staged.length, total: staged.length, savedBytesSoFar: 1 });
    return {
      photos: [optimizedPhoto()],
      totalOriginalBytes: 3,
      totalStoredBytes: 2,
      failedFiles: [],
    };
  }
);

const optimizerPort: ImageOptimizerPort = {
  optimizeImageFile: async () => {
    throw new Error('optimizeImageFile is not part of the importer contract');
  },
  optimizeStagedImporterPhotos: optimizeBatchMock,
};

beforeEach(() => {
  nextPreview = buildPreview();
  parseFailure = null;
  setImageOptimizerPort(optimizerPort);
});

afterEach(() => {
  cleanup();
  downloadTextFileMock.mockReset();
  downloadTextFileMock.mockImplementation(async () => undefined);
  copyTextMock.mockReset();
  copyTextMock.mockImplementation(async () => 'clipboard');
  optimizeBatchMock.mockClear();
  optimizeBatchMock.mockImplementation(async (staged, _preset, onProgress) => {
    onProgress?.({ completed: staged.length, total: staged.length, savedBytesSoFar: 1 });
    return {
      photos: [optimizedPhoto()],
      totalOriginalBytes: 3,
      totalStoredBytes: 2,
      failedFiles: [],
    };
  });
  parseExternalImportMock.mockClear();
  localStorage.clear();
  resetImageOptimizerPort();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

function renderPanel(
  overrides: Partial<React.ComponentProps<typeof ExternalImporterPanel>> = {}
) {
  const onCommitImport = vi.fn(
    async (
      _preview: PlatformImportPreview,
      _optimizedPhotos: AnimalPhoto[],
      _conflictSelections: Record<string, 'existing' | 'incoming' | 'combine'>
    ) => undefined
  );
  const utils = render(
    <ExternalImporterPanel
      snapshot={SNAPSHOT}
      activeSpeciesName={SNAPSHOT.speciesProfiles[0]?.name ?? 'Rabbit'}
      onCommitImport={onCommitImport}
      {...overrides}
    />
  );
  return { ...utils, onCommitImport };
}

function fileInputOf(container: HTMLElement): HTMLInputElement {
  const input = container.querySelector('input[type="file"]');
  if (!(input instanceof HTMLInputElement)) throw new Error('file input was not rendered');
  return input;
}

function stageFiles(container: HTMLElement, files: File[]) {
  fireEvent.change(fileInputOf(container), { target: { files } });
}

function sizedFile(name: string, size: number): File {
  const file = new File(['x'], name, { type: 'text/csv' });
  Object.defineProperty(file, 'size', { value: size });
  return file;
}

function lastParseOptions(): ImporterRunOptions | undefined {
  const call = parseExternalImportMock.mock.calls.at(-1);
  return call?.[3];
}

async function waitForParseSettled(callsBefore: number): Promise<void> {
  await waitFor(
    () => expect(parseExternalImportMock.mock.calls.length).toBeGreaterThan(callsBefore),
    { timeout: 10000 }
  );
  const result = parseExternalImportMock.mock.results.at(-1);
  expect(result?.type).toBe('return');
  await act(async () => {
    await expect(result?.value).resolves.toBe(nextPreview);
  });
  await waitFor(
    () =>
      expect(
        screen.queryByText('Unpacking and scanning archive in background worker...')
      ).toBeNull(),
    { timeout: 10000 }
  );
}

async function stageAndPreview(container: HTMLElement, preview: PlatformImportPreview) {
  const callsBefore = parseExternalImportMock.mock.calls.length;
  nextPreview = preview;
  stageFiles(container, [new File(['Name,Species\nBramble,Rabbit\n'], 'herd.csv', { type: 'text/csv' })]);
  await waitForParseSettled(callsBefore);
}

describe('ExternalImporterPanel staging guards', () => {
  it('refuses a batch past the mobile file-count cap before reading anything', async () => {
    const { container } = renderPanel();
    const files = Array.from(
      { length: MAX_EXTERNAL_IMPORT_FILES + 1 },
      (_, index) => new File(['x'], `table-${index}.csv`, { type: 'text/csv' })
    );

    stageFiles(container, files);

    await waitFor(() =>
      expect(screen.getByRole('alert').textContent).toContain(
        `up to ${MAX_EXTERNAL_IMPORT_FILES} import files`
      )
    );
    expect(screen.queryByText(/Staged Export Archives/)).toBeNull();
    expect(parseExternalImportMock).not.toHaveBeenCalled();
  });

  it('rejects one oversized spreadsheet and one oversized combined batch', async () => {
    const { container } = renderPanel();

    stageFiles(container, [sizedFile('huge.csv', MAX_CSV_TEXT_BYTES + 1)]);
    await waitFor(() =>
      expect(screen.getByRole('alert').textContent).toMatch(/which is over the/i)
    );
    expect(screen.getByRole('alert').textContent).not.toMatch(/rational/i);

    // Seven files that each pass the per-file cap still overflow the shared staging budget.
    const eachAtFileCap = Array.from({ length: 7 }, (_, index) =>
      sizedFile(`part-${index}.csv`, MAX_CSV_TEXT_BYTES)
    );
    expect(eachAtFileCap.length * MAX_CSV_TEXT_BYTES).toBeGreaterThan(
      MAX_EXTERNAL_IMPORT_TOTAL_BYTES
    );
    stageFiles(container, eachAtFileCap);

    await waitFor(() =>
      expect(screen.getByRole('alert').textContent).toMatch(/Combined staged files exceed/i)
    );
    expect(screen.queryByText(/Staged Export Archives/)).toBeNull();
    expect(parseExternalImportMock).not.toHaveBeenCalled();
  });

  it('replaces a same-named file instead of staging it twice, and can remove a staged file', async () => {
    nextPreview = buildPreview({ animals: [incomingAnimal()] });
    const { container } = renderPanel();

    stageFiles(container, [new File(['first'], 'herd.csv', { type: 'text/csv' })]);
    await waitFor(() => expect(screen.getByText(/Staged Export Archives \(1\)/)).toBeTruthy());

    stageFiles(container, [new File(['second'], 'herd.csv', { type: 'text/csv' })]);
    await waitFor(() => {
      const call = parseExternalImportMock.mock.calls.at(-1);
      const archives = call?.[1] ?? [];
      expect(archives).toHaveLength(1);
      expect(new TextDecoder().decode(archives[0].bytes)).toBe('second');
    });
    expect(screen.getAllByText(/Staged Export Archives \(1\)/)).toHaveLength(1);

    fireEvent.click(screen.getByRole('button', { name: 'Remove herd.csv' }));

    await waitFor(() => expect(screen.queryByText(/Staged Export Archives/)).toBeNull());
    fireEvent.click(screen.getByRole('button', { name: /Download Starter CSV Template/i }));
    await waitFor(() => expect(downloadTextFileMock).toHaveBeenCalledTimes(1));
  });

  it('stages the readable file when an empty file is picked beside it and names the empty file plainly', async () => {
    const preview = buildPreview({ animals: [incomingAnimal()] });
    nextPreview = preview;
    const { container } = renderPanel();
    const callsBefore = parseExternalImportMock.mock.calls.length;

    stageFiles(container, [
      new File(['Name,Species\nBramble,Rabbit\n'], 'herd.csv', { type: 'text/csv' }),
      new File([], 'blank.csv', { type: 'text/csv' }),
    ]);

    await waitFor(() => expect(screen.getByText(/Staged Export Archives \(1\)/)).toBeTruthy());
    await waitForParseSettled(callsBefore);
    expect(
      await screen.findByText(
        'Left out "blank.csv" because it is empty. The other file is ready to review.'
      )
    ).toBeTruthy();
    expect(screen.queryByRole('alert')).toBeNull();
    expect(screen.getByRole('button', { name: /Merge 1 Animal/i })).toBeTruthy();
    const call = parseExternalImportMock.mock.calls.at(-1);
    const archives = call?.[1] ?? [];
    expect(archives).toHaveLength(1);
    expect(archives[0].fileName).toBe('herd.csv');
  });

  it('refuses a drop where every picked file is empty and stages nothing', async () => {
    const { container } = renderPanel();

    stageFiles(container, [
      new File([], 'blank.csv', { type: 'text/csv' }),
      new File([], 'also-empty.csv', { type: 'text/csv' }),
    ]);

    await waitFor(() =>
      expect(screen.getByRole('alert').textContent).toBe(
        'The files you picked ("blank.csv" and "also-empty.csv") are empty, so pick a file with data instead.'
      )
    );
    expect(screen.getByRole('alert').textContent).not.toMatch(/Could not read|cannot be imported|crash/i);
    expect(screen.queryByText(/Staged Export Archives/)).toBeNull();
    expect(screen.queryByRole('button', { name: /^Merge / })).toBeNull();
    expect(parseExternalImportMock).not.toHaveBeenCalled();
  });

  it('keeps two similar staged file names readable instead of cutting them short', async () => {
    nextPreview = buildPreview({ animals: [incomingAnimal()] });
    const { container } = renderPanel();
    const first = 'imp622-good-herd-2026-12-15.csv';
    const second = 'imp622-good-herd-2026-12-16.csv';

    stageFiles(container, [
      new File(['first'], first, { type: 'text/csv' }),
      new File(['second'], second, { type: 'text/csv' }),
    ]);

    await waitFor(() => expect(screen.getByText(/Staged Export Archives \(2\)/)).toBeTruthy());
    expect(screen.getByText(first).getAttribute('title')).toBe(first);
    expect(screen.getByText(second).getAttribute('title')).toBe(second);
  });

  it('surfaces an unreadable file instead of staging a partial archive', async () => {
    vi.stubGlobal('FileReader', undefined);
    vi.stubGlobal('Response', undefined);
    const { container } = renderPanel();
    const unreadable = new File(['x'], 'blocked.csv', { type: 'text/csv' });
    unreadable.arrayBuffer = () => Promise.reject(new Error('native reader blocked'));

    stageFiles(container, [unreadable]);

    await waitFor(() =>
      expect(screen.getByRole('alert').textContent).toBe(
        'Could not read "blocked.csv" from this device. Pick the file again, or copy it to this device first.'
      )
    );
    expect(screen.queryByText(/Staged Export Archives/)).toBeNull();
  });

  it('shows the background-worker banner until the parse resolves', async () => {
    const parseDeferred: { resolve: (preview: PlatformImportPreview) => void } = {
      resolve: () => undefined,
    };
    parseExternalImportMock.mockImplementationOnce(
      () => new Promise<PlatformImportPreview>((resolve) => {
        parseDeferred.resolve = resolve;
      })
    );
    const { container } = renderPanel();

    stageFiles(container, [new File(['Name\nBramble\n'], 'herd.csv', { type: 'text/csv' })]);

    await waitFor(() =>
      expect(screen.getByText(/Unpacking and scanning archive in background worker/i)).toBeTruthy()
    );
    await waitFor(() => expect(parseExternalImportMock).toHaveBeenCalledTimes(1));
    const parseResult = parseExternalImportMock.mock.results[0]?.value;
    const preview = buildPreview({ animals: [incomingAnimal()] });
    parseDeferred.resolve(preview);
    await act(async () => {
      await expect(parseResult).resolves.toBe(preview);
    });

    expect(screen.getByRole('button', { name: /Merge 1 Animal/ })).toBeTruthy();
    expect(screen.queryByText(/Unpacking and scanning archive/i)).toBeNull();
  });
});

describe('ExternalImporterPanel species and template controls', () => {
  it('opens the species combobox, arrows into a preset and accepts a typed custom species', () => {
    renderPanel();
    const input = screen.getByRole('combobox', { name: /Default Species/i });

    fireEvent.click(screen.getByRole('button', { name: 'Open species list' }));
    expect(screen.getByRole('listbox', { name: 'Default species options' })).toBeTruthy();

    fireEvent.keyDown(input, { key: 'ArrowDown' });
    fireEvent.keyDown(input, { key: 'Enter' });

    const firstProfileName = SNAPSHOT.speciesProfiles[0]?.name ?? 'Rabbit';
    expect((input as HTMLInputElement).value).toBe(firstProfileName);
    expect(screen.queryByRole('listbox')).toBeNull();

    fireEvent.change(input, { target: { value: 'Kunekune' } });
    const customOption = screen.getByRole('option', { name: /Use Custom Species: .*Kunekune/i });
    fireEvent.click(customOption);

    expect((input as HTMLInputElement).value).toBe('Kunekune');
    expect(screen.queryByRole('listbox')).toBeNull();
  });

  it('pads the species listbox so a focused option ring is not clipped by its scroll box', () => {
    renderPanel();
    fireEvent.click(screen.getByRole('button', { name: 'Open species list' }));
    const listbox = screen.getByRole('listbox', { name: 'Default species options' });
    expect(listbox.className).toMatch(/\bp-1\.5\b/);
  });

  it('closes the species dropdown on Escape and on an outside pointer press', () => {
    renderPanel();
    const input = screen.getByRole('combobox', { name: /Default Species/i });

    fireEvent.click(input);
    expect(screen.getByRole('listbox')).toBeTruthy();
    fireEvent.keyDown(input, { key: 'Escape' });
    expect(screen.queryByRole('listbox')).toBeNull();

    fireEvent.click(input);
    expect(screen.getByRole('listbox')).toBeTruthy();
    fireEvent.pointerDown(document.body);
    expect(screen.queryByRole('listbox')).toBeNull();
  });

  it('shows the example-animal warning on a starter-template preview', async () => {
    const { container } = renderPanel();
    await stageAndPreview(
      container,
      buildPreview({
        archiveNames: ['free-pedigree-starter-template.csv'],
        animals: [incomingAnimal()],
      })
    );

    expect(screen.getByText(STARTER_CSV_REAL_ANIMALS_SENTENCE)).toBeTruthy();
  });

  it('shows keeper field names instead of raw spreadsheet headers in the mapping list', async () => {
    const { container } = renderPanel();
    await stageAndPreview(
      container,
      buildPreview({
        archiveNames: ['free-pedigree-starter-template.csv'],
        animals: [incomingAnimal()],
        csvTables: [
          {
            archiveName: 'free-pedigree-starter-template.csv',
            entryPath: 'free-pedigree-starter-template.csv',
            rowCount: 3,
            columns: [
              {
                header: 'Ear_ID',
                normalizedKey: 'earid',
                assignedField: 'tattoo',
                autoMatchedField: 'tattoo',
                isUserOverride: false,
                sampleValues: ['OR-101'],
              },
              {
                header: 'DOB',
                normalizedKey: 'dob',
                assignedField: 'birthDateIso',
                autoMatchedField: 'birthDateIso',
                isUserOverride: false,
                sampleValues: ['2023-04-12'],
              },
              {
                header: 'GC_No',
                normalizedKey: 'gcno',
                assignedField: 'grandChampionNumber',
                autoMatchedField: 'grandChampionNumber',
                isUserOverride: false,
                sampleValues: ['GC-881'],
              },
            ],
          },
        ],
      })
    );

    const region = screen.getByRole('region', { name: 'Spreadsheet Column Mapping' });
    expect(within(region).getByLabelText('Ear ID / Tattoo / Tag')).toBeTruthy();
    expect(within(region).getByLabelText('Birth Date')).toBeTruthy();
    expect(within(region).getByLabelText('Grand Champion No.')).toBeTruthy();
    expect(within(region).queryByText('Ear_ID')).toBeNull();
    expect(within(region).queryByText('DOB')).toBeNull();
    expect(within(region).queryByText('GC_No')).toBeNull();
    expect(within(region).getAllByText('Matched for you').length).toBeGreaterThan(0);
  });

  it('reports a starter-template download failure and offers the spreadsheet importer after success', async () => {
    renderPanel();

    downloadTextFileMock.mockRejectedValueOnce(new Error('Download blocked'));
    fireEvent.click(screen.getByRole('button', { name: /Download Starter CSV Template/i }));
    await waitFor(() =>
      expect(screen.getByRole('alert').textContent).toBe(
        'Could not save the starter spreadsheet to this device. Try the download again.'
      )
    );

    fireEvent.click(screen.getByRole('button', { name: /Download Starter CSV Template/i }));
    await waitFor(() =>
      expect(screen.getByRole('status').textContent).toMatch(/Downloaded .*\.csv/i)
    );

    const switchButton = screen.getByRole('button', { name: /Switch to Spreadsheet Importer/i });
    fireEvent.click(switchButton);

    expect(
      (screen.getByRole('combobox', { name: /File type/i }) as HTMLSelectElement).value
    ).toBe('universal-pedigree');
    expect(screen.queryByRole('button', { name: /Switch to Spreadsheet Importer/i })).toBeNull();
  });
});

describe('ExternalImporterPanel spreadsheet review', () => {
  function csvPreview(): PlatformImportPreview {
    return buildPreview({
      animals: [incomingAnimal()],
      csvTables: [
        {
          archiveName: 'herd.csv',
          entryPath: 'herd.csv',
          rowCount: 3,
          columns: [
            {
              header: 'Animal Name',
              normalizedKey: 'animalname',
              assignedField: 'name',
              autoMatchedField: 'name',
              isUserOverride: false,
              sampleValues: ['Bramble', 'Clover'],
            },
            {
              header: 'Ear Tag',
              normalizedKey: 'eartag',
              assignedField: '',
              autoMatchedField: '',
              isUserOverride: false,
              sampleValues: ['A1'],
            },
          ],
        },
      ],
    });
  }

  it('counts matched columns, remaps one, ignores another, then resets the auto-mapping', async () => {
    const { container } = renderPanel();
    await stageAndPreview(container, csvPreview());

    const region = screen.getByRole('region', { name: 'Spreadsheet Column Mapping' });
    expect(
      within(region).getByText(/We matched 1 of 2 columns — map the remaining 1/i)
    ).toBeTruthy();
    expect(within(region).getByText(/Samples: Bramble · Clover/i)).toBeTruthy();
    expect(within(region).getByText('Not mapped yet')).toBeTruthy();
    expect(within(region).getByText(/The app matched what it could/i)).toBeTruthy();

    const beforeTag = parseExternalImportMock.mock.calls.length;
    fireEvent.change(within(region).getByLabelText('Ear Tag'), {
      target: { value: 'tattoo' },
    });
    await waitForParseSettled(beforeTag);
    expect(lastParseOptions()?.csvColumnMapping).toEqual({ 'herd.csv::Ear Tag': 'tattoo' });

    const reset = within(region).getByRole('button', { name: /Reset Auto-Mapping/i });
    expect(reset).toBeTruthy();

    const beforeIgnore = parseExternalImportMock.mock.calls.length;
    fireEvent.change(within(region).getByLabelText('Animal Name'), {
      target: { value: '' },
    });
    await waitForParseSettled(beforeIgnore);
    expect(lastParseOptions()?.csvColumnMapping).toEqual({
      'herd.csv::Ear Tag': 'tattoo',
      'herd.csv::Animal Name': '__ignore__',
    });

    const beforeReset = parseExternalImportMock.mock.calls.length;
    fireEvent.click(within(region).getByRole('button', { name: /Reset Auto-Mapping/i }));
    await waitForParseSettled(beforeReset);
    expect(lastParseOptions()?.csvColumnMapping).toBeUndefined();
    expect(screen.queryByRole('button', { name: /Reset Auto-Mapping/i })).toBeNull();
  });

  it('says rebuilt columns are rebuilt by the app instead of listing them as not imported', async () => {
    const { container } = renderPanel();
    await stageAndPreview(
      container,
      buildPreview({
        animals: [incomingAnimal()],
        csvTables: [
          {
            archiveName: 'roster.csv',
            entryPath: 'roster.csv',
            rowCount: 1,
            columns: [
              {
                header: 'Animal Name',
                normalizedKey: 'animalname',
                assignedField: 'name',
                autoMatchedField: 'name',
                isUserOverride: false,
                sampleValues: ['Bramble'],
              },
              {
                header: 'Photo_Count',
                normalizedKey: 'photocount',
                assignedField: '',
                autoMatchedField: '',
                isUserOverride: false,
                sampleValues: ['0'],
                rebuiltByApp:
                  'Not imported by a CSV file — photo records travel in a .ZIP or .JSON backup, so this count is rebuilt from your photos.',
              },
            ],
          },
        ],
      })
    );

    const region = screen.getByRole('region', { name: 'Spreadsheet Column Mapping' });
    expect(
      within(region).getByText(/All 2 columns are accounted for: 1 mapped, 1 rebuilt by the app\./i)
    ).toBeTruthy();
    expect(
      within(region).getByText('1 row · 2 columns: 1 mapped, 1 rebuilt by the app')
    ).toBeTruthy();
    expect(within(region).getByText('Rebuilt by the app')).toBeTruthy();
    expect(
      within(region).getByText(
        'Not imported by a CSV file — photo records travel in a .ZIP or .JSON backup, so this count is rebuilt from your photos.'
      )
    ).toBeTruthy();
    expect(within(region).queryByText(/^Not imported: /)).toBeNull();
    expect(within(region).queryByText('Not mapped yet')).toBeNull();
  });

  it('accounts for all 48 columns in the summary and the table line without a missing-column fraction', async () => {
    const { container } = renderPanel();
    const columns: CsvColumnPreviewItem[] = HERD_ROSTER_CSV_HEADERS.map((header) => {
      const normalizedKey = header.toLowerCase().replace(/[^a-z0-9]/g, '');
      const rebuiltByApp = CSV_REBUILT_COLUMN_REASONS[normalizedKey];
      return {
        header,
        normalizedKey,
        assignedField: rebuiltByApp ? '' : 'name',
        autoMatchedField: rebuiltByApp ? '' : 'name',
        isUserOverride: false,
        sampleValues: ['Bramble'],
        ...(rebuiltByApp ? { rebuiltByApp } : {}),
      };
    });
    await stageAndPreview(
      container,
      buildPreview({
        archiveNames: ['herd.csv', 'herd-2.csv'],
        speciesDetected: [],
        animals: [incomingAnimal()],
        csvTables: [
          { archiveName: 'herd.csv', entryPath: 'herd.csv', rowCount: 293, columns },
        ],
      })
    );

    const region = screen.getByRole('region', { name: 'Spreadsheet Column Mapping' });
    expect(
      within(region).getByText(/All 48 columns are accounted for: 44 mapped, 4 rebuilt by the app\./i)
    ).toBeTruthy();
    expect(
      within(region).getByText('293 rows · 48 columns: 44 mapped, 4 rebuilt by the app')
    ).toBeTruthy();
    expect(within(region).queryByText(/44\/48 mapped/)).toBeNull();
  });

  it('recognises the app\'s own roster export, uses one commit button, and keeps the columns viewable', async () => {
    const { container, onCommitImport } = renderPanel();
    const columns: CsvColumnPreviewItem[] = HERD_ROSTER_CSV_HEADERS.map((header) => {
      const normalizedKey = header.toLowerCase().replace(/[^a-z0-9]/g, '');
      const rebuiltByApp = CSV_REBUILT_COLUMN_REASONS[normalizedKey];
      return {
        header,
        normalizedKey,
        assignedField: rebuiltByApp ? '' : 'name',
        autoMatchedField: rebuiltByApp ? '' : 'name',
        isUserOverride: false,
        sampleValues: ['Bramble'],
        ...(rebuiltByApp ? { rebuiltByApp } : {}),
      };
    });
    await stageAndPreview(
      container,
      buildPreview({
        archiveNames: ['pedigree-rabbit-export-2026-12-15.csv'],
        speciesDetected: [],
        animals: [incomingAnimal()],
        csvTables: [
          {
            archiveName: 'pedigree-rabbit-export-2026-12-15.csv',
            entryPath: 'pedigree-rabbit-export-2026-12-15.csv',
            rowCount: 1,
            columns,
          },
        ],
      })
    );

    expect(screen.getByRole('heading', { name: 'Herd Review' })).toBeTruthy();
    expect(screen.getByText("This app's own CSV")).toBeTruthy();
    expect(screen.queryByText('Import from a file')).toBeNull();
    expect(screen.queryByText(/Other platforms · CSV · JSON/i)).toBeNull();
    expect(screen.queryByText(/Imports other programs’ spreadsheets/i)).toBeNull();
    expect(screen.getByText(/This file is the app's own herd roster export/i)).toBeTruthy();
    expect(screen.getByText(/Use Merge 1 Animal Into This App below/i)).toBeTruthy();
    expect(screen.queryByText(/one press/i)).toBeNull();
    expect(screen.queryByRole('button', { name: /From This Export/i })).toBeNull();
    expect(screen.getAllByRole('button', { name: /Merge 1 Animal/i })).toHaveLength(1);
    expect(screen.queryAllByText('Samples: Bramble')).toHaveLength(0);
    fireEvent.click(screen.getByRole('button', { name: /View 48 columns/i }));
    expect(
      screen.getByText('1 row · 48 columns: 44 mapped, 4 rebuilt by the app')
    ).toBeTruthy();
    expect(screen.getAllByText('Samples: Bramble')).toHaveLength(48);
    fireEvent.click(screen.getByRole('button', { name: /Merge 1 Animal Into This App/i }));

    await waitFor(() => expect(onCommitImport).toHaveBeenCalledTimes(1));
  });

  it('shows the no-new warning and one commit button on an own-export conflict review', async () => {
    const { container } = renderPanel();
    const incoming = incomingAnimal();
    const columns: CsvColumnPreviewItem[] = HERD_ROSTER_CSV_HEADERS.map((header) => {
      const normalizedKey = header.toLowerCase().replace(/[^a-z0-9]/g, '');
      const rebuiltByApp = CSV_REBUILT_COLUMN_REASONS[normalizedKey];
      return {
        header,
        normalizedKey,
        assignedField: rebuiltByApp ? '' : 'name',
        autoMatchedField: rebuiltByApp ? '' : 'name',
        isUserOverride: false,
        sampleValues: ['Bramble'],
        ...(rebuiltByApp ? { rebuiltByApp } : {}),
      };
    });
    const warning =
      'No new animals will be added: all 1 animals in this file already match animals in this workspace.';
    await stageAndPreview(
      container,
      buildPreview({
        archiveNames: ['pedigree-rabbit-export-2026-12-15.csv'],
        speciesDetected: [],
        animals: [incoming],
        matchedExistingAnimalsCount: 1,
        conflicts: [conflictFor(incoming)],
        warnings: [warning],
        csvTables: [
          {
            archiveName: 'pedigree-rabbit-export-2026-12-15.csv',
            entryPath: 'pedigree-rabbit-export-2026-12-15.csv',
            rowCount: 1,
            columns,
          },
        ],
      })
    );

    expect(screen.getByRole('heading', { name: 'Herd Review' })).toBeTruthy();
    expect(screen.getByText(warning)).toBeTruthy();
    expect(screen.queryByText(/Nothing new will be added/i)).toBeNull();
    expect(screen.queryByRole('button', { name: /From This Export/i })).toBeNull();
    expect(screen.queryByText(/one press/i)).toBeNull();
    expect(
      screen.getAllByRole('button', {
        name: /Merge 1 Animal \(1 Conflict Choices Applied\) Into This App/i,
      })
    ).toHaveLength(1);
  });

  it('highlights unresolved sire references and lets the breeder drop placeholder ancestors', async () => {
    const { container } = renderPanel();
    await stageAndPreview(
      container,
      buildPreview({
        animals: [incomingAnimal()],
        unresolvedParentLinks: [
          {
            entryPath: 'herd.csv',
            rowNumber: 4,
            childAnimalId: 'import-1',
            childName: 'Imported Bramble',
            childTattoo: 'IMP1',
            species: 'Rabbit',
            role: 'sire',
            rawReference: 'Thistle',
            placeholderCreated: true,
          },
        ],
      })
    );

    const region = screen.getByRole('region', { name: 'Unresolved Sire and Dam Links' });
    expect(within(region).getByText(/Unresolved Sire \/ Dam Links Highlighted \(1\)/i)).toBeTruthy();
    expect(within(region).getByText('Thistle')).toBeTruthy();
    expect(within(region).getByText('Placeholder Ancestor')).toBeTruthy();

    const callsBefore = parseExternalImportMock.mock.calls.length;
    fireEvent.click(within(region).getByRole('checkbox'));

    await waitForParseSettled(callsBefore);
    expect(lastParseOptions()?.createPlaceholderAncestorsForUnlinked).toBe(false);
  });

  it('shows the deferred-media notice and appends photo filenames when asked', async () => {
    const { container } = renderPanel();
    await stageAndPreview(
      container,
      buildPreview({
        animals: [incomingAnimal()],
        deferredMediaCount: 2,
        deferredMediaBytes: 4096,
        deferredMediaSampleNames: ['a.mov', 'b.heic'],
      })
    );

    expect(screen.getByText(/additional media files/i)).toBeTruthy();
    const callsBefore = parseExternalImportMock.mock.calls.length;
    fireEvent.click(
      screen.getByLabelText(/Append original archive photo filenames to animal text notes/i)
    );

    await waitForParseSettled(callsBefore);
    expect(lastParseOptions()?.appendDeferredImageFilenamesToNotes).toBe(true);
  });

  it('counts active and archived animals and commits a lifecycle override', async () => {
    const archived = incomingAnimal({
      id: 'import-archived',
      name: 'Old Doe',
      archived: true,
      status: 'Retired',
    });
    const active = incomingAnimal({
      id: 'import-active',
      name: 'Young Buck',
      archived: false,
      status: 'Active',
    });
    const { container, onCommitImport } = renderPanel();
    await stageAndPreview(container, buildPreview({ animals: [archived, active] }));

    expect(
      screen.getByText(/Active and archived animals: 2 animals · 1 active · 1 archived/i)
    ).toBeTruthy();
    const review = screen.getByRole('button', {
      name: /Review Active \/ Archived \(2 animals\)/,
    });
    expect(review.getAttribute('aria-expanded')).toBe('false');
    fireEvent.click(review);

    const list = screen.getByText(/Animals marked deceased, sold, retired, or only in the pedigree/i)
      .closest('div.space-y-2\\.5');
    expect(list).toBeTruthy();
    const checkboxes = within(list as HTMLElement).getAllByRole('checkbox');
    expect(checkboxes).toHaveLength(2);
    expect((checkboxes[0] as HTMLInputElement).checked).toBe(true);

    fireEvent.click(checkboxes[0]);

    fireEvent.click(screen.getByRole('button', { name: /Merge 2 Animals/ }));

    await waitFor(() => expect(onCommitImport).toHaveBeenCalledTimes(1));
    const committed = onCommitImport.mock.calls[0][0];
    expect(committed.animals.map((animal) => [animal.id, Boolean(animal.archived)])).toEqual([
      ['import-archived', false],
      ['import-active', false],
    ]);
  });

  it('edits a newly detected species schedule and re-parses with the override', async () => {
    const yak: SpeciesProfile = {
      ...SNAPSHOT.speciesProfiles[0],
      id: 'species-yak',
      name: 'Yak',
      gestationDays: 280,
    };
    const { container } = renderPanel();
    await stageAndPreview(
      container,
      buildPreview({ animals: [incomingAnimal({ species: 'Yak' })], newSpeciesProfiles: [yak] })
    );

    expect(screen.getByText(/New Custom Livestock Species Detected \(1\)/i)).toBeTruthy();

    const beforeGestation = parseExternalImportMock.mock.calls.length;
    fireEvent.change(screen.getByLabelText(/Gestation \(days\)/i), {
      target: { value: '300' },
    });
    await waitForParseSettled(beforeGestation);
    expect(lastParseOptions()?.customSpeciesOverrides?.yak?.gestationDays).toBe(300);

    const beforeMale = parseExternalImportMock.mock.calls.length;
    fireEvent.change(screen.getByLabelText('Male Term'), { target: { value: 'Bull' } });
    await waitForParseSettled(beforeMale);
    expect(lastParseOptions()?.customSpeciesOverrides?.yak?.maleLabel).toBe('Bull');

    // A cleared number field clamps back to one day rather than sending zero.
    const beforeWean = parseExternalImportMock.mock.calls.length;
    fireEvent.change(screen.getByLabelText(/Wean \(\+days\)/i), { target: { value: '0' } });
    await waitForParseSettled(beforeWean);
    expect(lastParseOptions()?.customSpeciesOverrides?.yak?.weanDaysAfterBirth).toBe(1);
  });
});

describe('ExternalImporterPanel conflict resolver', () => {
  it('applies a bulk incoming rule, collapses an animal card, and commits the selections', async () => {
    const incoming = incomingAnimal();
    const { container, onCommitImport } = renderPanel();
    await stageAndPreview(
      container,
      buildPreview({ animals: [incoming], conflicts: [conflictFor(incoming)] })
    );

    expect(screen.getByText(/Preexisting Animal Contradictions Detected \(1 animal · 2 fields\)/i)).toBeTruthy();

    fireEvent.click(screen.getByRole('button', { name: 'Use All Incoming' }));

    const collapseToggle = screen.getByRole('button', { expanded: true });
    fireEvent.click(collapseToggle);
    expect(screen.queryByText('Current in App')).toBeNull();
    fireEvent.click(collapseToggle);
    expect(screen.getAllByText('Current in App').length).toBeGreaterThan(0);

    fireEvent.click(screen.getByRole('button', { name: /Merge 1 Animal/ }));

    await waitFor(() => expect(onCommitImport).toHaveBeenCalledTimes(1));
    expect(onCommitImport.mock.calls[0][2]).toEqual({
      'import-1::name': 'incoming',
      'import-1::notes': 'incoming',
    });
  });

  it('keeps every current value, then lets one field switch to incoming', async () => {
    const incoming = incomingAnimal();
    const { container, onCommitImport } = renderPanel();
    await stageAndPreview(
      container,
      buildPreview({ animals: [incoming], conflicts: [conflictFor(incoming)] })
    );

    fireEvent.click(screen.getByRole('button', { name: 'Keep All Current' }));

    const incomingFieldLabel = screen.getAllByText('Incoming Import')[0];
    fireEvent.click(incomingFieldLabel);

    fireEvent.click(screen.getByRole('button', { name: /Merge 1 Animal/ }));

    await waitFor(() => expect(onCommitImport).toHaveBeenCalledTimes(1));
    expect(onCommitImport.mock.calls[0][2]).toEqual({
      'import-1::name': 'incoming',
      'import-1::notes': 'existing',
    });
  });

  it('shows the enrichment outcome when an import both adds new animals and fills existing ones', async () => {
    const { container } = renderPanel();
    await stageAndPreview(
      container,
      buildPreview({
        speciesDetected: [],
        animals: [
          incomingAnimal(),
          incomingAnimal({ id: 'import-2', name: 'Clover', tattoo: 'IMP2' }),
        ],
        matchedExistingAnimalsCount: 1,
      })
    );

        const notice = screen.getByText(/zero data contradictions/i).closest('span');
    expect(notice?.textContent).toMatch(
      /Matched 1 existing animal already in this workspace with zero data contradictions — importing will add 1 new animal and fill any blank fields, pedigree links, logs, and photos on the matched animal\./i
    );
    expect(screen.queryByText(/No new animals will be added/i)).toBeNull();
  });

  it('shows only the no-new outcome when every animal is already in a non-sample workspace', async () => {
    const { container } = renderPanel();
    await stageAndPreview(
      container,
      buildPreview({
        speciesDetected: [],
        animals: [incomingAnimal()],
        matchedExistingAnimalsCount: 1,
        warnings: [
          'No new animals will be added: all 1 animals in this file already match animals in this workspace.',
        ],
      })
    );

    expect(
      screen.getByText(
        'No new animals will be added: all 1 animals in this file already match animals in this workspace.'
      )
    ).toBeTruthy();
    expect(screen.queryByText(/Nothing new will be added/i)).toBeNull();
    expect(screen.queryByText(/zero data contradictions/i)).toBeNull();
  });

  it('explains the sample replacement by animals and other records and hides the other outcomes', async () => {
    const { container } = renderPanel();
    await stageAndPreview(
      container,
      buildPreview({
        animals: [incomingAnimal({ archived: true })],
        matchedExistingAnimalsCount: 1,
        warnings: [
          'No new animals will be added: all 1 animals in this file already match animals in this workspace.',
        ],
      })
    );

    expect(screen.getByRole('note').textContent).toMatch(
      /Sample data will be replaced: importing Rabbit will replace 327 sample Rabbit records \(293 sample animals plus 34 other sample records\) with the 1 Rabbit animal from this file\./i
    );
    expect(
      screen.getByText(/Active and archived animals: 1 animal · 0 active · 1 archived/i)
    ).toBeTruthy();
    expect(screen.queryByText(/No new animals will be added/i)).toBeNull();
    expect(screen.queryByText(/zero data contradictions/i)).toBeNull();
  });

  it('warns about duplicate tattoos and parent sex mismatches without blocking the merge', async () => {
    const incoming = incomingAnimal();
    const { container } = renderPanel();
    await stageAndPreview(
      container,
      buildPreview({
        animals: [incoming, incomingAnimal({ id: 'import-2', tattoo: 'IMP1', name: 'Twin' })],
      })
    );

    expect(screen.getByText(/Conflict Review Notice \(Import Allowed Without Data Loss\)/i)).toBeTruthy();
    expect(screen.getByText(/record\(s\) with duplicate ID\/tattoo/i)).toBeTruthy();
    expect(screen.getByRole('button', { name: /Merge 2 Animals/ })).toBeTruthy();
  });
});

describe('ExternalImporterPanel commit and diagnostics', () => {
  it('optimises staged photos before the merge and hands them to the store', async () => {
    const { container, onCommitImport } = renderPanel();
    await stageAndPreview(
      container,
      buildPreview({ animals: [incomingAnimal()], stagedPhotos: [stagedPhoto()] })
    );

    expect(screen.getByText(/Incoming Animal Photos Ready to Optimize \(1\)/i)).toBeTruthy();
    fireEvent.change(screen.getByLabelText(/Importer photo compression preset/i), {
      target: { value: 'compact' },
    });
    fireEvent.click(screen.getByRole('button', { name: /Merge 1 Animal/ }));

    await waitFor(() => expect(onCommitImport).toHaveBeenCalledTimes(1));
    expect(optimizeBatchMock).toHaveBeenCalledTimes(1);
    expect(optimizeBatchMock.mock.calls[0][1]).toBe('compact');
    expect(onCommitImport.mock.calls[0][1].map((photo) => photo.id)).toEqual(['photo-1']);
    await waitFor(() => expect(screen.queryByText(/Staged Export Archives/)).toBeNull());
  });

  it('skips the optimiser when photo import is switched off, and reports a failed batch', async () => {
    const { container, onCommitImport } = renderPanel();
    await stageAndPreview(
      container,
      buildPreview({ animals: [incomingAnimal()], stagedPhotos: [stagedPhoto()] })
    );

    fireEvent.click(screen.getByLabelText(/Optimize & import matched animal photos/i));
    expect(screen.queryByLabelText(/Importer photo compression preset/i)).toBeNull();

    fireEvent.click(screen.getByRole('button', { name: /Merge 1 Animal/ }));
    await waitFor(() => expect(onCommitImport).toHaveBeenCalledTimes(1));
    expect(optimizeBatchMock).not.toHaveBeenCalled();
    expect(onCommitImport.mock.calls[0][1]).toEqual([]);

    await stageAndPreview(
      container,
      buildPreview({ animals: [incomingAnimal()], stagedPhotos: [stagedPhoto()] })
    );
    fireEvent.click(screen.getByLabelText(/Optimize & import matched animal photos/i));
    optimizeBatchMock.mockRejectedValueOnce(new Error('Canvas exploded'));
    fireEvent.click(screen.getByRole('button', { name: /Merge 1 Animal/ }));
    // The optimizer is the write that rejected; its recorded call comes before the message.
    await waitFor(() => expect(optimizeBatchMock).toHaveBeenCalledTimes(1));
    await waitFor(() =>
      expect(
        screen.getByText(
          'The import of "herd.csv" did not finish. Look at your herd to see what arrived, then try the file again if anything is missing.'
        )
      ).toBeTruthy()
    );
    expect(screen.getByText(/Staged Export Archives \(1\)/)).toBeTruthy();
  });

  it('keeps the staged files and reports the error when the merge itself fails', async () => {
    const { container, onCommitImport } = renderPanel();
    onCommitImport.mockRejectedValueOnce(new Error('SQLite write failed'));
    await stageAndPreview(container, buildPreview({ animals: [incomingAnimal()] }));

    fireEvent.click(screen.getByRole('button', { name: /Merge 1 Animal/ }));

    // The merge port rejected, so wait on the rejected call itself, then read the alert.
    await waitFor(() => expect(onCommitImport).toHaveBeenCalledTimes(1));
    await waitFor(() =>
      expect(
        screen.getByText(
          'The import of "herd.csv" did not finish. Look at your herd to see what arrived, then try the file again if anything is missing.'
        )
      ).toBeTruthy()
    );
    expect(screen.getByText(/Staged Export Archives \(1\)/)).toBeTruthy();
    expect(screen.getByRole('button', { name: /Merge 1 Animal/ })).toBeTruthy();
  });

  it('copies the QA schema report and falls back to a selectable box when the clipboard is blocked', async () => {
    const { container } = renderPanel();
    await stageAndPreview(
      container,
      buildPreview({
        animals: [incomingAnimal()],
        diagnostics: [
          {
            archiveName: 'herd.csv',
            entryPath: 'herd.csv',
            classification: 'animals',
            rowCount: 1,
            headers: ['Name', 'Species'],
            matchedColumns: ['Name', 'Species'],
            unmappedColumns: [],
          },
        ],
      })
    );

    const inspect = screen.getByRole('button', {
      name: /View file details and column names \(1 table\)/,
    });
    expect(inspect.textContent).toContain('View file details and column names (1 table)');
    expect(inspect.textContent).not.toMatch(/ZIP|tables/);
    fireEvent.click(inspect);
    fireEvent.click(screen.getByRole('button', { name: /Copy file details/ }));

    await waitFor(() =>
      expect(screen.getByRole('button', { name: /Copied/ })).toBeTruthy()
    );
    expect(copyTextMock).toHaveBeenCalledWith(
      'herd.csv · 1 row · headers: Name, Species'
    );

    copyTextMock.mockResolvedValueOnce('unsupported');
    fireEvent.click(screen.getByRole('button', { name: /Copied/ }));

    await waitFor(() =>
      expect(screen.getByText(/Copy is blocked in this browser/i)).toBeTruthy()
    );
    const textarea = screen.getByLabelText(/File details text/i);
    expect((textarea as HTMLTextAreaElement).value).toBe(
      'herd.csv · 1 row · headers: Name, Species'
    );
  });

  it('reviews a staged OCR scan and clears it back to the file picker', async () => {
    const onClearExternalOcrPreview = vi.fn();
    const ocrPreview = { key: 'scan-1', preview: buildPreview({ animals: [incomingAnimal()] }) };

    renderPanel({ externalOcrPreview: ocrPreview, onClearExternalOcrPreview });

    expect(screen.getByText(/Staged from Paper \/ PDF OCR Scanner/i)).toBeTruthy();
    expect(screen.getByText(/1 animal\(s\) ready in review queue below/i)).toBeTruthy();
    expect(screen.getByRole('button', { name: /Merge 1 Animal/ })).toBeTruthy();

    fireEvent.click(screen.getByRole('button', { name: /Clear Staged OCR Scan/ }));

    expect(onClearExternalOcrPreview).toHaveBeenCalledTimes(1);
  });

  it('shows a memory caution for a tier-1 device and offers the compact photo preset', async () => {
    const tierOneAssessment: DeviceCapabilityAssessment = {
      tier: 1,
      definition: DEVICE_CAPABILITY_TIERS[1],
      formFactor: 'phone',
      confidence: 'estimated',
      signalSummary: 'test device',
      signals: {
        deviceMemoryGb: 1,
        hardwareConcurrency: 2,
        jsHeapLimitBytes: null,
        usedHeapBytes: null,
        userAgent: 'test',
        maxTouchPoints: 5,
        coarsePointer: true,
        screenWidthPx: 360,
        screenHeightPx: 640,
        devicePixelRatio: 2,
      },
      shouldApplyLowMemoryHandling: true,
    };
    const { container } = renderPanel({ deviceCapabilityAssessment: tierOneAssessment });
    await stageAndPreview(
      container,
      buildPreview({ animals: [incomingAnimal()], stagedPhotos: [stagedPhoto()] })
    );

    // The panel now carries a sample-data note as well, so pick the caution by its own words.
    const caution = screen
      .getAllByRole('note')
      .find((el) => /Memory Caution/i.test(el.textContent ?? ''));
    expect(caution?.textContent).toMatch(/Memory Caution/i);

    fireEvent.click(screen.getByRole('button', { name: /Switch Import Photos to Compact \(960px\)/i }));

    expect(
      (screen.getByLabelText(/Importer photo compression preset/i) as HTMLSelectElement).value
    ).toBe('compact');
  });
});

describe('ExternalImporterPanel review draft and leave guard', () => {
  const DRAFT_KEY = 'pedigree.formDraft.external-importer:initial|review';
  const fileBody = 'Name,Species\nBramble,Rabbit\n';
  const fileSize = new TextEncoder().encode(fileBody).length;

  function reviewPreview(): PlatformImportPreview {
    const incoming = incomingAnimal();
    return buildPreview({
      animals: [incoming],
      conflicts: [conflictFor(incoming)],
      csvTables: [
        {
          archiveName: 'herd.csv',
          entryPath: 'herd.csv',
          rowCount: 1,
          columns: [
            {
              header: 'Ear Tag',
              normalizedKey: 'eartag',
              assignedField: '',
              autoMatchedField: '',
              isUserOverride: false,
              sampleValues: ['A1'],
            },
          ],
        },
      ],
    });
  }

  it('restores staged names, sizes, mapping and conflict choices, then clears the draft on commit', async () => {
    const first = renderPanel();
    await stageAndPreview(first.container, reviewPreview());

    const mapping = screen.getByRole('region', { name: 'Spreadsheet Column Mapping' });
    const beforeMap = parseExternalImportMock.mock.calls.length;
    fireEvent.change(within(mapping).getByLabelText('Ear Tag'), {
      target: { value: 'tattoo' },
    });
    await waitForParseSettled(beforeMap);
    fireEvent.click(screen.getByRole('button', { name: 'Use All Incoming' }));

    const rawDraft = localStorage.getItem(DRAFT_KEY);
    expect(rawDraft).toBeTruthy();
    const stored = JSON.parse(rawDraft ?? '{}') as {
      data: { stagedFiles: Array<{ fileName: string; byteLength: number }>; bytes?: unknown };
    };
    expect(stored.data.stagedFiles).toEqual([{ fileName: 'herd.csv', byteLength: fileSize }]);
    expect(JSON.stringify(stored.data)).not.toContain('bytes');

    parseExternalImportMock.mockClear();
    first.unmount();
    const second = renderPanel();
    expect(screen.getByText(/Draft restored/i)).toBeTruthy();
    expect(screen.getByText('herd.csv')).toBeTruthy();
    expect(screen.getByText(`(${fileSize} B)`)).toBeTruthy();
    expect(parseExternalImportMock).not.toHaveBeenCalled();

    await stageAndPreview(second.container, reviewPreview());
    expect(lastParseOptions()?.csvColumnMapping).toEqual({ 'herd.csv::Ear Tag': 'tattoo' });
    fireEvent.click(screen.getByRole('button', { name: /Merge 1 Animal/ }));
    await waitFor(() => expect(second.onCommitImport).toHaveBeenCalledTimes(1));
    expect(second.onCommitImport.mock.calls[0][2]).toEqual({
      'import-1::name': 'incoming',
      'import-1::notes': 'incoming',
    });
    await waitFor(() => expect(localStorage.getItem(DRAFT_KEY)).toBeNull());
  });

  it('ignores a review draft saved before a workspace restore', async () => {
    const first = renderPanel();
    await stageAndPreview(first.container, reviewPreview());
    expect(localStorage.getItem(DRAFT_KEY)).toBeTruthy();
    first.unmount();

    renderPanel({
      snapshot: {
        ...SNAPSHOT,
        settings: {
          ...SNAPSHOT.settings,
          lastRestoreMeta: { restoredAtIso: '2026-12-01T10:00:00.000Z' },
        },
      },
    });
    expect(screen.queryByText(/Draft restored/i)).toBeNull();
  });

  it('clears the draft when the keeper cancels staged files', async () => {
    const { container } = renderPanel();
    await stageAndPreview(container, reviewPreview());
    expect(localStorage.getItem(DRAFT_KEY)).toBeTruthy();

    fireEvent.click(screen.getByRole('button', { name: 'Remove all files' }));

    expect(localStorage.getItem(DRAFT_KEY)).toBeNull();
    expect(screen.queryByText(/Staged Export Archives|Files to import/i)).toBeNull();
  });

  it('asks before Back drops staged work and keeps editing when asked', async () => {
    const { container } = renderPanel();
    await stageAndPreview(container, reviewPreview());

    await act(async () => {
      window.dispatchEvent(new PopStateEvent('popstate', { state: { pedigreeRoute: 'home' } }));
    });
    expect(screen.getByRole('alert').textContent).toContain('Leave without finishing?');
    expect(screen.getByRole('button', { name: 'Discard changes' })).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Keep editing' })).toBeTruthy();

    fireEvent.click(screen.getByRole('button', { name: 'Keep editing' }));
    expect(screen.queryByText(/Leave without finishing/i)).toBeNull();
    expect(screen.getAllByText('herd.csv').length).toBeGreaterThan(0);

    await act(async () => {
      window.dispatchEvent(new PopStateEvent('popstate', { state: { pedigreeRoute: 'home' } }));
    });
    fireEvent.click(screen.getByRole('button', { name: 'Discard changes' }));
    expect(screen.queryByText(/Leave without finishing/i)).toBeNull();
    expect(screen.queryByText('herd.csv')).toBeNull();
    expect(localStorage.getItem(DRAFT_KEY)).toBeNull();
  });
});
