// @vitest-environment jsdom
/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * Shared fixture, mock and render setup for the external importer panel deep-render suites. The shallow render suite covers mount, the starter
 * template download and the happy-path merge; this one drives the guards that keep a bad archive out
 * of the workspace (count/size caps, duplicate names, unreadable files), the species combobox, spreadsheet
 * column remapping, unresolved-parent handling, conflict bulk rules, lifecycle archive overrides and
 * the photo-optimise hand-off.
 */

import { act, cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, expect, vi } from 'vitest';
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

// Every icon in this panel is decorative; stubbing the icon components keeps the same labels and
// roles without rebuilding SVG trees on every render.
vi.mock('lucide-react', async () => {
  const { createDecorativeIconMock } = await import('./support/lucideIconMock');
  return createDecorativeIconMock();
});

export const downloadTextFileMock = vi.fn(
  async (_fileName: string, _content: string, _mimeType?: string) => undefined
);
export const copyTextMock = vi.fn(async (_text: string): Promise<'clipboard' | 'execCommand' | 'unsupported'> => 'clipboard');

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

export function setNextPreview(preview: PlatformImportPreview): void {
  nextPreview = preview;
}

export const parseExternalImportMock = vi.fn(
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

export const SNAPSHOT = buildFullPredefinedSampleSnapshot();

export function incomingAnimal(overrides: Partial<Animal> = {}): Animal {
  const base = SNAPSHOT.animals[0];
  return { ...base, id: 'import-1', name: 'Imported Bramble', tattoo: 'IMP1', ...overrides };
}

export function buildPreview(overrides: Partial<PlatformImportPreview> = {}): PlatformImportPreview {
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

export function stagedPhoto(overrides: Partial<StagedImportedPhoto> = {}): StagedImportedPhoto {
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

export function optimizedPhoto(): AnimalPhoto {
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

export function conflictFor(animal: Animal): AnimalImportConflict {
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

export const optimizeBatchMock = vi.fn(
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

export function setupExternalImporterTestHooks(): void {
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
}

export function renderPanel(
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

export function fileInputOf(container: HTMLElement): HTMLInputElement {
  const input = container.querySelector('input[type="file"]');
  if (!(input instanceof HTMLInputElement)) throw new Error('file input was not rendered');
  return input;
}

export function stageFiles(container: HTMLElement, files: File[]) {
  fireEvent.change(fileInputOf(container), { target: { files } });
}

export function sizedFile(name: string, size: number): File {
  const file = new File(['x'], name, { type: 'text/csv' });
  Object.defineProperty(file, 'size', { value: size });
  return file;
}

export function lastParseOptions(): ImporterRunOptions | undefined {
  const call = parseExternalImportMock.mock.calls.at(-1);
  return call?.[3];
}

export async function waitForParseSettled(callsBefore: number): Promise<void> {
  await waitFor(() =>
    expect(parseExternalImportMock.mock.calls.length).toBeGreaterThan(callsBefore)
  );
  const result = parseExternalImportMock.mock.results.at(-1);
  expect(result?.type).toBe('return');
  await act(async () => {
    await expect(result?.value).resolves.toBe(nextPreview);
  });
}

export async function stageAndPreview(container: HTMLElement, preview: PlatformImportPreview) {
  const callsBefore = parseExternalImportMock.mock.calls.length;
  nextPreview = preview;
  stageFiles(container, [new File(['Name,Species\nBramble,Rabbit\n'], 'herd.csv', { type: 'text/csv' })]);
  await waitForParseSettled(callsBefore);
  if (preview.animals.length > 0) {
    // The review section loads in a lazy chunk on first use; wait for it to mount so callers read
    // a complete review even when no earlier test in the file has warmed that chunk.
    await waitFor(() => expect(screen.getByText(/Active and archived animals:/i)).toBeTruthy());
  }
}
