// @vitest-environment jsdom
/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * External importer panel date window: the CSV reader can be limited to a past-to-future date
 * window, passes the window to the parser, and the review says what the window left out.
 */

import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import type { PlatformImportPreview } from '../../domain/importers/importerTypes';
import type { ConflictSelectionMap } from '../../domain/importers/conflictResolver';
import { buildFullPredefinedSampleSnapshot } from '../../domain/sampleData';
import { calendarImportDateWindowPreset } from '../../domain/calendarImportMatching';
import { todayDateIso, type Animal, type AnimalPhoto } from '../../domain/models';
import { ExternalImporterPanel } from '../ExternalImporterPanel';

const downloadTextFileMock = vi.fn(
  async (_fileName: string, _content: string, _mimeType?: string) => undefined
);

vi.mock('../../utils/webFileActions', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../../utils/webFileActions')>();
  return {
    ...actual,
    downloadTextFile: (...args: Parameters<typeof actual.downloadTextFile>) =>
      downloadTextFileMock(...args),
  };
});

const parseExternalImportMock = vi.fn(
  async (..._args: Parameters<typeof import('../../storage/offThreadWorkerClient').parseExternalImportOffThread>): Promise<PlatformImportPreview> => {
    throw new Error('parseExternalImportOffThread mock was not given a preview');
  }
);

vi.mock('../../storage/offThreadWorkerClient', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../../storage/offThreadWorkerClient')>();
  return {
    ...actual,
    parseExternalImportOffThread: (...args: Parameters<typeof actual.parseExternalImportOffThread>) =>
      parseExternalImportMock(...args),
  };
});

afterEach(() => {
  cleanup();
  downloadTextFileMock.mockClear();
  parseExternalImportMock.mockClear();
  vi.restoreAllMocks();
});

function incomingAnimal(): Animal {
  return {
    id: 'animal-date-1',
    species: 'Rabbit',
    name: 'August',
    tattoo: 'A-1',
    breed: 'New Zealand',
    variety: 'Red',
    sex: 'Male',
    status: 'Active',
    birthDateIso: '2026-11-15',
    weightGrams: 0,
    genotype: [],
    genotypeRaw: '',
    registrationNumber: '',
    grandChampionNumber: '',
    legsCount: 0,
    cageLocation: '',
    breederName: '',
    ownerName: '',
    sireId: '',
    damId: '',
    notes: '',
    createdAt: '2026-01-15T12:00:00.000Z',
    updatedAt: '2026-01-15T12:00:00.000Z',
  };
}

function buildPreview(overrides: Partial<PlatformImportPreview> = {}): PlatformImportPreview {
  return {
    platformId: 'universal-pedigree',
    platformName: 'Universal Pedigree / Spreadsheet',
    archiveNames: ['herd.csv'],
    diagnostics: [
      {
        archiveName: 'herd.csv',
        entryPath: 'herd.csv',
        classification: 'animals',
        rowCount: 4,
        animalsRead: 1,
        headers: ['Name', 'Tattoo', 'Birth Date'],
        matchedColumns: ['Name', 'Tattoo', 'Birth Date'],
        unmappedColumns: [],
      },
    ],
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
    animals: [incomingAnimal()],
    matchedExistingAnimalsCount: 0,
    conflicts: [],
    parentLinksResolved: 0,
    placeholderAncestorsCreated: 0,
    cages: [],
    breedings: [],
    tasks: [],
    careLogs: [],
    shows: [],
    csvDateWindowLeftOutCount: 0,
    csvTables: [
      {
        archiveName: 'herd.csv',
        entryPath: 'herd.csv',
        rowCount: 4,
        columns: [
          {
            header: 'Name',
            normalizedKey: 'name',
            assignedField: 'name',
            autoMatchedField: 'name',
            isUserOverride: false,
            sampleValues: ['August'],
          },
        ],
      },
    ],
    schemaDiagnosticReport: 'herd.csv · 4 rows · headers: Name, Tattoo, Birth Date',
    ...overrides,
  };
}

function renderPanel() {
  const snapshot = buildFullPredefinedSampleSnapshot();
  const onCommitImport = vi.fn(
    async (
      _preview: PlatformImportPreview,
      _optimizedPhotos: AnimalPhoto[],
      _conflictSelections: ConflictSelectionMap
    ) => ({ platformName: 'Spreadsheet & JSON Pedigree Importer', animalCount: 1, weightCount: 0, recordCount: 0 })
  );
  return {
    ...render(
      <ExternalImporterPanel
        snapshot={snapshot}
        activeSpeciesName={snapshot.speciesProfiles[0]?.name ?? 'Rabbit'}
        onCommitImport={onCommitImport}
      />
    ),
    onCommitImport,
  };
}

function fileInputOf(container: HTMLElement): HTMLInputElement {
  const input = container.querySelector('input[type="file"]');
  if (!(input instanceof HTMLInputElement)) throw new Error('file input was not rendered');
  return input;
}

function chooseSpreadsheetImporter() {
  fireEvent.change(screen.getByLabelText('Source Platform'), {
    target: { value: 'universal-pedigree' },
  });
}

function stageCsv(container: HTMLElement) {
  fireEvent.change(fileInputOf(container), {
    target: {
      files: [new File(['Name,Tattoo,Birth Date\nAugust,A-1,2026-11-15\n'], 'herd.csv', { type: 'text/csv' })],
    },
  });
}

function lastParseOptions() {
  return parseExternalImportMock.mock.calls.at(-1)?.[3];
}

describe('ExternalImporterPanel CSV date window', () => {
  it('starts on All dates and passes no date limit to the parser', async () => {
    parseExternalImportMock.mockResolvedValue(buildPreview());
    const { container } = renderPanel();
    chooseSpreadsheetImporter();

    const select = screen.getByLabelText('Date window') as HTMLSelectElement;
    expect(select.value).toBe('all');
    expect(screen.getByText(/No date range is set\. Every row in the spreadsheet comes into the review\./)).toBeTruthy();

    stageCsv(container);
    await waitFor(() => expect(parseExternalImportMock).toHaveBeenCalled());
    expect(lastParseOptions()?.csvDateWindow).toBeUndefined();
  });

  it('passes the recent past-to-future window to the parser and says which dates apply', async () => {
    const expected = calendarImportDateWindowPreset('recent', todayDateIso());
    parseExternalImportMock.mockResolvedValue(buildPreview());
    const { container } = renderPanel();
    chooseSpreadsheetImporter();
    stageCsv(container);
    await waitFor(() => expect(parseExternalImportMock).toHaveBeenCalled());

    fireEvent.change(screen.getByLabelText('Date window'), { target: { value: 'recent' } });

    await waitFor(() => expect(lastParseOptions()?.csvDateWindow).toEqual(expected));
    expect(
      screen.getByText(
        `Only rows with a birth date from ${expected.fromIso} to ${expected.toIso} come into the review. Rows outside the window, and rows with no birth date, are left out.`
      )
    ).toBeTruthy();
  });

  it('shows what the date window left out, in the same words as the calendar dialog', async () => {
    parseExternalImportMock.mockResolvedValue(
      buildPreview({ csvDateWindowLeftOutCount: 2, animals: [incomingAnimal()] })
    );
    const { container } = renderPanel();
    chooseSpreadsheetImporter();
    stageCsv(container);

    expect(await screen.findByText('The date window left out 2 rows.')).toBeTruthy();

    parseExternalImportMock.mockResolvedValue(
      buildPreview({ csvDateWindowLeftOutCount: 1, animals: [incomingAnimal()] })
    );
    fireEvent.change(screen.getByLabelText('Date window'), { target: { value: 'wider' } });
    expect(await screen.findByText('The date window left out 1 row.')).toBeTruthy();

    parseExternalImportMock.mockResolvedValue(
      buildPreview({ csvDateWindowLeftOutCount: 0, animals: [incomingAnimal()] })
    );
    fireEvent.change(screen.getByLabelText('Date window'), { target: { value: 'recent' } });
    expect(await screen.findByText('The date window left out no rows.')).toBeTruthy();
  });

  it('shows the custom From and To dates and sends that range to the parser', async () => {
    parseExternalImportMock.mockResolvedValue(buildPreview({ csvDateWindowLeftOutCount: 0 }));
    const { container } = renderPanel();
    chooseSpreadsheetImporter();
    stageCsv(container);
    await waitFor(() => expect(parseExternalImportMock).toHaveBeenCalled());

    fireEvent.change(screen.getByLabelText('Date window'), { target: { value: 'custom' } });
    fireEvent.change(screen.getByLabelText('From date'), { target: { value: '2026-01-01' } });
    fireEvent.change(screen.getByLabelText('To date'), { target: { value: '2026-12-31' } });

    await waitFor(() =>
      expect(lastParseOptions()?.csvDateWindow).toEqual({
        fromIso: '2026-01-01',
        toIso: '2026-12-31',
      })
    );
  });

  it('says when no row in the file is inside the date window', async () => {
    parseExternalImportMock.mockResolvedValue(
      buildPreview({ csvDateWindowLeftOutCount: 4, animals: [] })
    );
    const { container } = renderPanel();
    chooseSpreadsheetImporter();
    fireEvent.change(screen.getByLabelText('Date window'), { target: { value: 'recent' } });
    stageCsv(container);

    expect(await screen.findByText('The date window left out 4 rows.')).toBeTruthy();
    expect(
      screen.getByText(
        'No rows in this file are inside the date window. Widen the dates to review them.'
      )
    ).toBeTruthy();
  });

  it('names date-window rows as left out by the window in the receipt, not as rows with no name', async () => {
    const preview = buildPreview({ csvDateWindowLeftOutCount: 3, animals: [incomingAnimal()] });
    parseExternalImportMock.mockResolvedValue(preview);
    const { container } = renderPanel();
    chooseSpreadsheetImporter();
    fireEvent.change(screen.getByLabelText('Date window'), { target: { value: 'recent' } });
    stageCsv(container);
    const merge = await screen.findByRole('button', { name: /^Merge 1 Animals/ });
    fireEvent.click(merge);

    expect(
      await screen.findByText('Left out: 3 rows — outside the date window, so they were left out.')
    ).toBeTruthy();
  });
});
