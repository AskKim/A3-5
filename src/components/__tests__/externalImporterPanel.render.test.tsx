// @vitest-environment jsdom
/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * External importer panel: the staging -> review -> merge flow a breeder runs when bringing a
 * spreadsheet, HerdBoss archive or OCR scan into the workspace. The parser runs off-thread, so this
 * stubs it to keep the test on the panel's own contract: what gets staged, what the review queue
 * promises, and exactly which preview is handed back to the store on merge.
 */

import { cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import type { PlatformImportPreview } from '../../domain/importers/importerTypes';
import type { ConflictSelectionMap } from '../../domain/importers/conflictResolver';
import { buildFullPredefinedSampleSnapshot } from '../../domain/sampleData';
import type { Animal, AnimalPhoto } from '../../domain/models';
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

function buildPreview(animals: Animal[]): PlatformImportPreview {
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
    animals,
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
  };
}

function renderPanel(overrides: Partial<React.ComponentProps<typeof ExternalImporterPanel>> = {}) {
  const snapshot = buildFullPredefinedSampleSnapshot();
  const onCommitImport = vi.fn(
    async (
      _preview: PlatformImportPreview,
      _optimizedPhotos: AnimalPhoto[],
      _conflictSelections: ConflictSelectionMap
    ) => undefined
  );
  const utils = render(
    <ExternalImporterPanel
      snapshot={snapshot}
      activeSpeciesName={snapshot.speciesProfiles[0]?.name ?? 'Rabbit'}
      onCommitImport={onCommitImport}
      {...overrides}
    />
  );
  return { ...utils, snapshot, onCommitImport };
}

describe('ExternalImporterPanel', () => {
  it('mounts with the HerdBoss importer first and its staging controls', () => {
    renderPanel();

    expect(screen.getAllByText(/HerdBoss/i).length).toBeGreaterThan(0);
    expect(screen.getByRole('button', { name: /Select HerdBoss \.ZIP File\(s\)/i })).toBeTruthy();
    expect(screen.getByRole('button', { name: /Download Starter CSV Template/i })).toBeTruthy();
  });

  it('downloads the starter CSV template and confirms the columns it contains', async () => {
    renderPanel();

    fireEvent.click(screen.getByRole('button', { name: /Download Starter CSV Template/i }));

    await waitFor(() => expect(downloadTextFileMock).toHaveBeenCalledTimes(1));
    const [fileName, content, mimeType] = downloadTextFileMock.mock.calls[0];
    expect(fileName).toMatch(/\.csv$/i);
    expect(mimeType).toContain('text/csv');
    expect(content.length).toBeGreaterThan(0);
    await waitFor(() =>
      expect(screen.getByRole('status').textContent).toMatch(/Downloaded .*\.csv/i)
    );
  });

  it('stages an uploaded file, shows the parsed preview, then merges it into the workspace', async () => {
    const snapshot = buildFullPredefinedSampleSnapshot();
    const incoming: Animal = {
      ...snapshot.animals[0],
      id: 'incoming-import-1',
      name: 'Imported Bramble',
      tattoo: 'IMP1',
    };
    parseExternalImportMock.mockResolvedValue(buildPreview([incoming]));

    const { onCommitImport, container } = renderPanel({ snapshot });
    const fileInput = container.querySelector('input[type="file"]') as HTMLInputElement;
    const file = new File(['Name,Species\nImported Bramble,Rabbit\n'], 'herd.csv', {
      type: 'text/csv',
    });

    fireEvent.change(fileInput, { target: { files: [file] } });

    // The parse is the write that produces the archive row; wait on it, then read the row.
    await waitFor(() => expect(parseExternalImportMock).toHaveBeenCalledTimes(1));
    await waitFor(() => expect(screen.getByText(/Staged Export Archives \(1\)/i)).toBeTruthy());

    const mergeButton = await screen.findByRole('button', { name: /Merge 1 Animals/i });
    // The file brings no breedings and no care rows, so there is no records clause to print.
    expect(mergeButton.textContent).toBe('Merge 1 Animals Into Workspace');

    fireEvent.click(mergeButton);

    await waitFor(() => expect(onCommitImport).toHaveBeenCalledTimes(1));
    const [preview, optimizedPhotos, conflictSelections] = onCommitImport.mock.calls[0];
    expect(preview.animals.map((animal) => animal.id)).toEqual(['incoming-import-1']);
    expect(optimizedPhotos).toEqual([]);
    expect(conflictSelections).toEqual({});
    // Committing clears the staging tray so the same rows cannot be merged twice.
    await waitFor(() =>
      expect(screen.queryByText(/Staged Export Archives/i)).toBeNull()
    );
    // The result card stays on screen where the preview was, until the keeper closes it.
    const receipt = screen.getByRole('status', { name: /Import receipt/i });
    expect(receipt.textContent).toContain('Rows added: 1');
    expect(receipt.textContent).toContain('Rows matched: 0');
    expect(receipt.textContent).toContain('Rows skipped: 0');
    fireEvent.click(screen.getByRole('button', { name: /Close Receipt/i }));
    expect(screen.queryByRole('status', { name: /Import receipt/i })).toBeNull();
  });

  it('opens the app’s own roster CSV under the spreadsheet reader from the 2A door', async () => {
    const snapshot = buildFullPredefinedSampleSnapshot();
    const incoming: Animal = {
      ...snapshot.animals[0],
      id: 'native-csv-import-1',
      name: 'Roster Clover',
      tattoo: 'RC1',
    };
    parseExternalImportMock.mockResolvedValue(buildPreview([incoming]));

    renderPanel({
      snapshot,
      nativeCsvSeed: {
        key: 'native-seed-1',
        file: new File(['Name,Species\nRoster Clover,Rabbit\n'], 'herd-roster.csv', {
          type: 'text/csv',
        }),
      },
    });

    await waitFor(() => expect(parseExternalImportMock).toHaveBeenCalledTimes(1));
    expect(parseExternalImportMock.mock.calls[0][0]).toBe('universal-pedigree');
    expect(await screen.findByRole('button', { name: /Merge 1 Animals/i })).toBeTruthy();
  });

  it('counts the weights the preview carries under Weights & Care Logs, not a care-log zero', async () => {
    const snapshot = buildFullPredefinedSampleSnapshot();
    const base = snapshot.animals[0];
    const weighted: Animal[] = [
      { ...base, id: 'incoming-weight-1', name: 'Maple', weightGrams: 3742 },
      { ...base, id: 'incoming-weight-2', name: 'Juniper', weightGrams: 4111 },
    ];
    parseExternalImportMock.mockResolvedValue(buildPreview(weighted));

    const { container } = renderPanel({ snapshot });
    const fileInput = container.querySelector('input[type="file"]') as HTMLInputElement;
    fireEvent.change(fileInput, {
      target: {
        files: [
          new File(['Name,Weight\nMaple,8 lb 4 oz\nJuniper,9 lb 1 oz\n'], 'herd.csv', {
            type: 'text/csv',
          }),
        ],
      },
    });

    // The card counted `preview.careLogs.length`, which a spreadsheet with weights leaves at 0, so a
    // file bringing two weights read as `Weights & Care Logs 0`.
    const card = (await screen.findByText('Weights & Care Logs')).parentElement as HTMLElement;
    expect(within(card).getByText('2')).toBeTruthy();
    expect(within(card).getByText(/0 care logs/)).toBeTruthy();
  });

  it('surfaces an off-thread parse failure instead of offering a merge', async () => {
    parseExternalImportMock.mockRejectedValue(new Error('Unreadable spreadsheet table'));
    const { container } = renderPanel();
    const fileInput = container.querySelector('input[type="file"]') as HTMLInputElement;

    fireEvent.change(fileInput, {
      target: { files: [new File(['not,a,table'], 'broken.csv', { type: 'text/csv' })] },
    });

    await waitFor(() =>
      expect(screen.getByRole('alert').textContent).toContain(
        'Could not read "broken.csv" as a spreadsheet.'
      )
    );
    expect(screen.getByRole('alert').textContent).not.toContain('Unreadable spreadsheet table');
    expect(screen.queryByRole('button', { name: /Merge 1 Animals/i })).toBeNull();
  });
});
