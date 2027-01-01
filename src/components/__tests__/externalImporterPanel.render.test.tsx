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

import { act, cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import type { PlatformImportPreview } from '../../domain/importers/importerTypes';
import { HERD_ROSTER_CSV_HEADERS } from '../../domain/csvExport';
import type { ConflictSelectionMap } from '../../domain/importers/conflictResolver';
import { UniversalPedigreeImporter } from '../../domain/importers/universalPedigreeImporter';
import { buildFullPredefinedSampleSnapshot } from '../../domain/sampleData';
import { CURRENT_BACKUP_SCHEMA_VERSION, type Animal, type AnimalPhoto } from '../../domain/models';
import { ExternalImporterPanel } from '../ExternalImporterPanel';
import { strToU8, zipSync } from 'fflate';

// Build the sample workspace once and hand each test its own copy; the full sample builder is the
// expensive part, and no test may see another test's mutations.
const sampleSnapshot = buildFullPredefinedSampleSnapshot();
const cloneSampleSnapshot = () => structuredClone(sampleSnapshot);

const routeState = vi.hoisted(() => ({ ocrScannerEnabled: false }));

vi.mock('../../app/ModuleHider', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../../app/ModuleHider')>();
  return {
    ...actual,
    isAppRouteEnabled: (id: string) =>
      id === 'ocr-parser' ? routeState.ocrScannerEnabled : actual.isAppRouteEnabled(id),
  };
});

const downloadTextFileMock = vi.fn(
  async (_fileName: string, _content: string, _mimeType?: string) => undefined
);

vi.mock('@utils/webFileActions', async (importOriginal) => {
  const actual = await importOriginal<typeof import('@utils/webFileActions')>();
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
  routeState.ocrScannerEnabled = false;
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

async function waitForParseSettled(
  callsBefore: number,
  expected: PlatformImportPreview
): Promise<void> {
  await waitFor(() =>
    expect(parseExternalImportMock.mock.calls.length).toBeGreaterThan(callsBefore)
  );
  const result = parseExternalImportMock.mock.results.at(-1);
  expect(result?.type).toBe('return');
  await act(async () => {
    await expect(result?.value).resolves.toBe(expected);
  });
}

// The preview review sections load in their own chunk, so their text appears one tick after the
// parse settles. Wait for the sentence instead of reading the body once and hoping the chunk landed.
async function waitForReviewText(expected: string): Promise<string> {
  let text = '';
  await waitFor(() => {
    text = document.body.textContent?.replace(/\s+/g, ' ') ?? '';
    expect(text).toContain(expected);
  });
  return text;
}

async function waitForParseFailed(callsBefore: number): Promise<void> {
  await waitFor(() =>
    expect(parseExternalImportMock.mock.calls.length).toBeGreaterThan(callsBefore)
  );
  const result = parseExternalImportMock.mock.results.at(-1);
  expect(result?.type).toBe('return');
  await act(async () => {
    await expect(result?.value).rejects.toThrow('Unreadable spreadsheet table');
  });
}

function renderPanel(overrides: Partial<React.ComponentProps<typeof ExternalImporterPanel>> = {}) {
  const snapshot = cloneSampleSnapshot();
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
    await waitFor(() => {
      const notice = screen.getByRole('status').textContent ?? '';
      expect(notice).toContain('with all 15 columns and 3 example animals.');
      expect(notice).toContain('The example animals are real records; delete them before you import.');
      expect(notice).toContain('upload it from this screen.');
      expect(notice).not.toMatch(/Universal Pedigree|standard columns|Ear_ID/i);
    });
  });

  it('stages an uploaded file, shows the parsed preview, then merges it into the workspace', async () => {
    const snapshot = cloneSampleSnapshot();
    const incoming: Animal = {
      ...snapshot.animals[0],
      id: 'incoming-import-1',
      name: 'Imported Bramble',
      tattoo: 'IMP1',
    };
    const parsedPreview = buildPreview([incoming]);
    parseExternalImportMock.mockResolvedValue(parsedPreview);

    const { onCommitImport, container } = renderPanel({ snapshot });
    const callsBefore = parseExternalImportMock.mock.calls.length;
    const fileInput = container.querySelector('input[type="file"]') as HTMLInputElement;
    const file = new File(['Name,Species\nImported Bramble,Rabbit\n'], 'herd.csv', {
      type: 'text/csv',
    });

    fireEvent.change(fileInput, { target: { files: [file] } });

    // The parse is the write that produces the preview; wait on it, then read the counts.
    await waitForParseSettled(callsBefore, parsedPreview);
    expect(parseExternalImportMock).toHaveBeenCalledTimes(1);
    expect(screen.getByText(/Staged Export Archives \(1\)/i)).toBeTruthy();

    const mergeButton = screen.getByRole('button', { name: /Merge 1 Animal/i });
    // The file brings no breedings and no care rows, so there is no records clause to print.
    expect(mergeButton.textContent).toBe('Merge 1 Animal Into This App');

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
    const receiptText = receipt.textContent?.replace(/\s+/g, ' ') ?? '';
    expect(receiptText).toContain('Import receipt — Universal Pedigree / Spreadsheet');
    expect(receiptText).toContain('Came in: 1 animal row from a 1-row file.');
    expect(receiptText).toContain('Already in your herd: 0 matched existing animals.');
    expect(receiptText).toContain('New animal added: 1.');
    expect(receiptText).toContain('Left out: 0 rows — every row had an animal name or ear tag.');
    expect(receiptText).not.toContain('A CSV file does not carry photos, breedings, the care journal or tasks');
    fireEvent.click(screen.getByRole('button', { name: /Close receipt/i }));
    expect(screen.queryByRole('status', { name: /Import receipt/i })).toBeNull();
  });

  it('names the repeat row that joined an earlier row, so the receipt counts add up', async () => {
    const snapshot = cloneSampleSnapshot();
    const duplicateBody = [
      'Name,Tattoo,Sex,Notes',
      'Mixed Bramble,MB-1,Doe,first copy',
      'Mixed Bramble,MB-1,Doe,repeat row',
    ].join('\n');
    const preview = UniversalPedigreeImporter.parse(
      [{ fileName: 'repeat.csv', bytes: new TextEncoder().encode(duplicateBody) }],
      snapshot,
      { fallbackSpeciesName: 'Rabbit' }
    );
    expect(preview.animals).toHaveLength(1);
    parseExternalImportMock.mockResolvedValue(preview);
    const { container, onCommitImport } = renderPanel({ snapshot });
    const callsBefore = parseExternalImportMock.mock.calls.length;

    fireEvent.change(container.querySelector('input[type="file"]') as HTMLInputElement, {
      target: {
        files: [new File([duplicateBody], 'repeat.csv', { type: 'text/csv' })],
      },
    });
    await waitForParseSettled(callsBefore, preview);
    fireEvent.click(screen.getByRole('button', { name: /Merge 1 Animal/i }));
    await waitFor(() => expect(onCommitImport).toHaveBeenCalledTimes(1));
    await waitFor(() => screen.getByRole('status', { name: /Import receipt/i }));

    const receipt = screen.getByRole('status', { name: /Import receipt/i });
    const text = receipt.textContent?.replace(/\s+/g, ' ') ?? '';
    expect(text).toContain('Came in: 1 animal row from a 2-row file.');
    expect(text).toContain('Repeat row joined to an animal: 1.');
    expect(text).toContain('Left out: 0 rows — every row had an animal name or ear tag.');
  });

  it('reads in keeper order: came in, matched, new, left out, then starter records removed', async () => {
    const snapshot = cloneSampleSnapshot();
    const incomingA: Animal = {
      ...snapshot.animals[0],
      id: 'matched-a',
      name: 'Matched A',
      tattoo: 'MA1',
    };
    const incomingB: Animal = {
      ...snapshot.animals[0],
      id: 'matched-b',
      name: 'Matched B',
      tattoo: 'MB1',
    };
    const preview = {
      ...buildPreview([incomingA, incomingB]),
      matchedExistingAnimalsCount: 2,
      diagnostics: [
        {
          archiveName: 'herd.csv',
          entryPath: 'herd.csv',
          classification: 'animals' as const,
          rowCount: 3,
          animalsRead: 2,
          headers: ['Name', 'Species'],
          matchedColumns: ['Name', 'Species'],
          unmappedColumns: [],
        },
      ],
    };
    parseExternalImportMock.mockResolvedValue(preview);
    const callsBefore = parseExternalImportMock.mock.calls.length;
    const onCommitImport = vi.fn(async () => ({
      platformName: 'Universal Pedigree / Spreadsheet',
      animalCount: 0,
      weightCount: 0,
      recordCount: 0,
      sampleRemovedNote:
        " Removed 34 of the app's own starter Rabbit records (sample data the app added, not your records).",
    }));
    const { container } = renderPanel({ snapshot, onCommitImport });

    fireEvent.change(container.querySelector('input[type="file"]') as HTMLInputElement, {
      target: {
        files: [new File(['Name,Species\nMatched A,Rabbit\nMatched B,Rabbit\nRabbit,\n'], 'herd.csv', { type: 'text/csv' })],
      },
    });
    await waitForParseSettled(callsBefore, preview);
    fireEvent.click(screen.getByRole('button', { name: /Merge 2 Animals/i }));
    await waitFor(() => expect(onCommitImport).toHaveBeenCalledTimes(1));
    await waitFor(() => screen.getByRole('status', { name: /Import receipt/i }));

    const receipt = screen.getByRole('status', { name: /Import receipt/i });
    const text = receipt.textContent?.replace(/\s+/g, ' ') ?? '';
    const lines = [
      'Came in: 2 animal rows from a 3-row file.',
      'Already in your herd: 2 matched existing animals.',
      'New animals added: 0.',
      'Left out: 1 row — no animal name or ear tag, so it was skipped.',
      "Removed 34 of the app's own starter Rabbit records (sample data the app added, not your records).",
    ];
    for (const line of lines) expect(text).toContain(line);
    const positions = lines.map((line) => text.indexOf(line));
    expect(positions.every((pos) => pos >= 0)).toBe(true);
    expect(positions).toEqual([...positions].sort((a, b) => a - b));
  });

  it('says plainly that a refused row is not in the receipt file-row total', async () => {
    const snapshot = cloneSampleSnapshot();
    const mixedBody = [
      'Name,Tattoo,Sex,Breed,DOB,Notes',
      'Mixed Maple,MM-1,Doe,New Zealand Red,2024-01-01,ok',
      'Mixed Juniper,MJ-2,Buck,New Zealand Red,2024-01-02,ok',
      'Mixed Clover,MC-3,Doe,New Zealand Red,2024-01-03,ok',
      'Mixed Birch,MB-4,Buck,New Zealand Red,2024-01-04,ok',
      'Mixed Willow,MW-5,Doe,New Zealand Red,2024-01-05,ok',
      'Mixed Broken, MX-6, Doe, New Zealand Red, 2024-01-06, note, extra',
      ',,Doe,New Zealand Red,2024-01-07,',
    ].join('\n');
    const preview = UniversalPedigreeImporter.parse(
      [{ fileName: 'mixed-messy.csv', bytes: new TextEncoder().encode(mixedBody) }],
      snapshot,
      { fallbackSpeciesName: 'Rabbit' }
    );
    expect(preview.diagnostics[0]?.rowCount).toBe(6);
    expect(preview.warnings[0]).toContain('row 7 has 7 cells but the header has 6');
    parseExternalImportMock.mockResolvedValue(preview);
    const { container, onCommitImport } = renderPanel({ snapshot });
    const callsBefore = parseExternalImportMock.mock.calls.length;

    fireEvent.change(container.querySelector('input[type="file"]') as HTMLInputElement, {
      target: {
        files: [new File([mixedBody], 'mixed-messy.csv', { type: 'text/csv' })],
      },
    });
    await waitForParseSettled(callsBefore, preview);
    fireEvent.click(screen.getByRole('button', { name: /Merge 5 Animals/i }));
    await waitFor(() => expect(onCommitImport).toHaveBeenCalledTimes(1));
    await waitFor(() => screen.getByRole('status', { name: /Import receipt/i }));

    const receipt = screen.getByRole('status', { name: /Import receipt/i });
    const text = receipt.textContent?.replace(/\s+/g, ' ') ?? '';
    expect(text).toContain('Came in: 5 animal rows from a 6-row file.');
    expect(text).toContain('Left out: 1 row — no animal name or ear tag, so it was skipped.');
    expect(text).toContain(
      'Not imported: 1 row — not in the 6-row file total above (named in the preview warning).'
    );
  });

  it('K3: shows a same-name likely match on Skip and imports only the row the keeper picks', async () => {
    const snapshot = cloneSampleSnapshot();
    const incoming = {
      ...snapshot.animals[0],
      id: 'new-b478',
      name: 'B478',
      tattoo: '',
      birthDateIso: '',
    };
    const preview: PlatformImportPreview = {
      ...buildPreview([incoming]),
      likelyMatches: [
        {
          animalId: 'new-b478',
          reason: 'B478 matches B478. Same name · 2 share this name.',
        },
      ],
    };
    parseExternalImportMock.mockResolvedValue(preview);
    const { container, onCommitImport } = renderPanel({ snapshot });
    const callsBefore = parseExternalImportMock.mock.calls.length;
    fireEvent.change(container.querySelector('input[type="file"]') as HTMLInputElement, {
      target: { files: [new File(['B478'], 'herd.csv', { type: 'text/csv' })] },
    });
    await waitForParseSettled(callsBefore, preview);
    const text = await waitForReviewText('Likely matches already in your herd (1 row)');
    expect(text).toContain('Same name · 2 share this name');
    expect(screen.getByRole('button', { name: /Merge 0 Animals/i }).hasAttribute('disabled')).toBe(true);

    const importRadio = screen.getByRole('radio', { name: 'Import as a new animal' });
    expect((screen.getByRole('radio', { name: 'Skip' }) as HTMLInputElement).checked).toBe(true);
    for (const name of ['Skip', 'Import as a new animal']) {
      const label = screen.getByRole('radio', { name }).closest('label');
      expect(label?.className).toContain('min-h-[44px]');
      expect(label?.className).toContain('px-2');
    }
    fireEvent.click(importRadio);
    const merge = screen.getByRole('button', { name: /Merge 1 Animal/i });
    expect(merge.hasAttribute('disabled')).toBe(false);
    fireEvent.click(merge);
    await waitFor(() => expect(onCommitImport).toHaveBeenCalledTimes(1));
    const committed = onCommitImport.mock.calls[0]?.[0] as PlatformImportPreview;
    expect(committed.animals.map((a) => a.id)).toEqual(['new-b478']);
  });

  it('names an app .SQLITE backup at the CSV reader and points to the Replace Workspace door', async () => {
    const snapshot = cloneSampleSnapshot();
    const sqliteBytes = new Uint8Array(4096);
    sqliteBytes.set(new TextEncoder().encode('SQLite format 3\0'), 0);
    const preview = UniversalPedigreeImporter.parse(
      [{ fileName: 'pedigree-backup.sqlite', bytes: sqliteBytes }],
      snapshot,
      { fallbackSpeciesName: 'Rabbit' }
    );
    expect(preview.animals).toEqual([]);
    parseExternalImportMock.mockResolvedValue(preview);
    const { container } = renderPanel({ snapshot, availablePlatformIds: ['universal-pedigree'] });
    const callsBefore = parseExternalImportMock.mock.calls.length;

    fireEvent.change(container.querySelector('input[type="file"]') as HTMLInputElement, {
      target: {
        files: [new File([sqliteBytes], 'pedigree-backup.sqlite', { type: 'application/x-sqlite3' })],
      },
    });

    await waitForParseSettled(callsBefore, preview);
    const text = await waitForReviewText('Skipped "pedigree-backup.sqlite": it is an app .SQLITE backup');
    expect(text).toContain(
      'it is an app .SQLITE backup; restore it with Replace Workspace (.SQLITE) in section 2A above.'
    );
    expect(text).not.toContain('Save Excel sheets as CSV');
  });

  it('names PDF and Excel files at the CSV reader and points each to its real door', async () => {
    const snapshot = cloneSampleSnapshot();
    const pdfBytes = new TextEncoder().encode('%PDF-1.4');
    const xlsxBytes = new Uint8Array([0x50, 0x4b, 0x03, 0x04, 0x14, 0x00, 0x00, 0x00]);
    const unknownBytes = new Uint8Array([0x01, 0x02, 0x03, 0x04]);
    const preview = UniversalPedigreeImporter.parse(
      [
        { fileName: 'pedigree.pdf', bytes: pdfBytes },
        { fileName: 'herd.xlsx', bytes: xlsxBytes },
        { fileName: 'payload.bin', bytes: unknownBytes },
      ],
      snapshot,
      { fallbackSpeciesName: 'Rabbit', ocrScannerEnabled: true }
    );
    expect(preview.animals).toEqual([]);
    parseExternalImportMock.mockResolvedValue(preview);
    const { container } = renderPanel({ snapshot, availablePlatformIds: ['universal-pedigree'] });
    const callsBefore = parseExternalImportMock.mock.calls.length;

    fireEvent.change(container.querySelector('input[type="file"]') as HTMLInputElement, {
      target: {
        files: [
          new File([pdfBytes], 'pedigree.pdf', { type: 'application/pdf' }),
          new File([xlsxBytes], 'herd.xlsx', { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' }),
          new File([unknownBytes], 'payload.bin', { type: 'application/octet-stream' }),
        ],
      },
    });

    await waitForParseSettled(callsBefore, preview);
    const text = await waitForReviewText(
      'Skipped "pedigree.pdf": PDF file; use the Paper & PDF Pedigree Scanner in section 2B below.'
    );
    expect(text).toContain(
      'Skipped "herd.xlsx": Excel workbook; save it as CSV, then pick it here.'
    );
    expect(text).toContain(
      'Skipped unsupported file(s) (payload.bin). Export other programs\' pedigrees as CSV.'
    );
  });

  it('keeps the scanner sentence when the scanner is enabled', async () => {
    routeState.ocrScannerEnabled = true;
    const snapshot = cloneSampleSnapshot();
    const pdfBytes = new TextEncoder().encode('%PDF-1.4');
    parseExternalImportMock.mockImplementation(async (_id, inputs, existing, options) =>
      UniversalPedigreeImporter.parse(inputs, existing, options)
    );
    const { container } = renderPanel({ snapshot, availablePlatformIds: ['universal-pedigree'] });
    const callsBefore = parseExternalImportMock.mock.calls.length;

    fireEvent.change(container.querySelector('input[type="file"]') as HTMLInputElement, {
      target: {
        files: [new File([pdfBytes], 'doc.pdf', { type: 'application/pdf' })],
      },
    });

    await waitFor(() =>
      expect(parseExternalImportMock.mock.calls.length).toBeGreaterThan(callsBefore)
    );
    await waitForReviewText(
      'Skipped "doc.pdf": PDF file; use the Paper & PDF Pedigree Scanner in section 2B below.'
    );
  });

  it('gives a CSV way out when the scanner is hidden', async () => {
    routeState.ocrScannerEnabled = false;
    const snapshot = cloneSampleSnapshot();
    const pdfBytes = new TextEncoder().encode('%PDF-1.4');
    parseExternalImportMock.mockImplementation(async (_id, inputs, existing, options) =>
      UniversalPedigreeImporter.parse(inputs, existing, options)
    );
    const { container } = renderPanel({ snapshot, availablePlatformIds: ['universal-pedigree'] });
    const callsBefore = parseExternalImportMock.mock.calls.length;

    fireEvent.change(container.querySelector('input[type="file"]') as HTMLInputElement, {
      target: {
        files: [new File([pdfBytes], 'doc.pdf', { type: 'application/pdf' })],
      },
    });

    await waitFor(() =>
      expect(parseExternalImportMock.mock.calls.length).toBeGreaterThan(callsBefore)
    );
    await waitFor(() =>
      expect(document.body.textContent ?? '').toContain('Skipped "doc.pdf"')
    );
    const text = document.body.textContent ?? '';
    expect(text).toContain(
      'Skipped "doc.pdf": PDF file; copy or export the pedigree rows as CSV, then import that CSV here.'
    );
    expect(text).not.toContain('Paper & PDF Pedigree Scanner');
  });

  it('opens the app’s own roster CSV under the spreadsheet reader from the 2A door', async () => {
    const snapshot = cloneSampleSnapshot();
    const incoming: Animal = {
      ...snapshot.animals[0],
      id: 'native-csv-import-1',
      name: 'Roster Clover',
      tattoo: 'RC1',
    };
    const preview = buildPreview([incoming]);
    parseExternalImportMock.mockResolvedValue(preview);

    renderPanel({
      snapshot,
      nativeCsvSeed: {
        key: 'native-seed-1',
        file: new File(['Name,Species\nRoster Clover,Rabbit\n'], 'herd-roster.csv', {
          type: 'text/csv',
        }),
      },
    });

    await waitForParseSettled(0, preview);
    expect(parseExternalImportMock).toHaveBeenCalledTimes(1);
    expect(parseExternalImportMock.mock.calls[0][0]).toBe('universal-pedigree');
    expect(screen.getByRole('button', { name: /Merge 1 Animal/i })).toBeTruthy();
  });

  it('W2: names the app’s own roster CSV Herd (.CSV) in the commit and receipt', async () => {
    const snapshot = cloneSampleSnapshot();
    const incoming: Animal = {
      ...snapshot.animals[0],
      id: 'own-csv-import-1',
      name: 'Roster Clover',
      tattoo: 'RC1',
    };
    const preview: PlatformImportPreview = {
      ...buildPreview([incoming]),
      platformName: 'Spreadsheet or backup file',
      archiveNames: ['herd-roster.csv'],
      csvTables: [
        {
          archiveName: 'herd-roster.csv',
          entryPath: 'herd-roster.csv',
          rowCount: 1,
          columns: HERD_ROSTER_CSV_HEADERS.map((header, index) => ({
            header,
            normalizedKey: header.toLowerCase().replace(/[^a-z0-9]/g, ''),
            assignedField: index < 38 ? ('name' as const) : ('' as const),
            autoMatchedField: index < 38 ? ('name' as const) : ('' as const),
            isUserOverride: false,
            sampleValues: ['Roster Clover'],
            ...(index >= 38 ? { rebuiltByApp: 'Rebuilt by the app from the rest of the row.' } : {}),
          })),
        },
      ],
    };
    parseExternalImportMock.mockResolvedValue(preview);
    const onCommitImport = vi.fn(async (committed: PlatformImportPreview) => ({
      platformName: committed.platformName,
      animalCount: 1,
      weightCount: 0,
      recordCount: 0,
    }));
    const { container } = renderPanel({ snapshot, onCommitImport });
    const callsBefore = parseExternalImportMock.mock.calls.length;

    fireEvent.change(container.querySelector('input[type="file"]') as HTMLInputElement, {
      target: {
        files: [new File(['Name,Species\nRoster Clover,Rabbit\n'], 'herd-roster.csv', { type: 'text/csv' })],
      },
    });
    await waitForParseSettled(callsBefore, preview);
    expect(await screen.findByRole('heading', { name: 'Herd Review' })).toBeTruthy();
    expect(await screen.findByText("This app's own CSV")).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: /Merge 1 Animal/i }));
    await waitFor(() => expect(onCommitImport).toHaveBeenCalledTimes(1));

    const committed = onCommitImport.mock.calls[0]?.[0] as PlatformImportPreview;
    expect(committed.platformName).toBe('Herd (.CSV)');
    expect(preview.platformName).toBe('Spreadsheet or backup file');
    const receipt = await screen.findByRole('status', { name: /Import receipt/i });
    expect(receipt.textContent).toContain('Import receipt — Herd (.CSV)');
    expect(receipt.textContent).toContain(
      'A CSV file does not carry photos, breedings, the care journal or tasks — use a .JSON or .ZIP backup to bring those too.'
    );
  });

  it('counts the weights the preview carries under Weights and care, not a care-log zero', async () => {
    const snapshot = cloneSampleSnapshot();
    const base = snapshot.animals[0];
    const weighted: Animal[] = [
      { ...base, id: 'incoming-weight-1', name: 'Maple', weightGrams: 3742 },
      { ...base, id: 'incoming-weight-2', name: 'Juniper', weightGrams: 4111 },
    ];
    const preview = buildPreview(weighted);
    parseExternalImportMock.mockResolvedValue(preview);

    const { container } = renderPanel({ snapshot });
    const callsBefore = parseExternalImportMock.mock.calls.length;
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

    await waitForParseSettled(callsBefore, preview);

    // The card counted `preview.careLogs.length`, which a spreadsheet with weights leaves at 0, so a
    // file bringing two weights read as `Weights and care 0`.
    const card = screen.getByText('Weights and care').parentElement as HTMLElement;
    expect(within(card).getByText('2')).toBeTruthy();
    expect(within(card).getByText(/0 care logs/)).toBeTruthy();
  });

  it('SHAPE-24-PNG-2B-NO-SENTENCE-1: a PNG given to the 2B preview refuses with a plain sentence and leaves the herd unchanged', async () => {
    const snapshot = cloneSampleSnapshot();
    const herdCountBefore = snapshot.animals.length;
    const pngBytes = new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0, 0, 0, 0]);
    parseExternalImportMock.mockImplementation(async (_id, inputs, existing, options) =>
      UniversalPedigreeImporter.parse(inputs, existing, options)
    );
    const { container, onCommitImport } = renderPanel({ snapshot });
    const callsBefore = parseExternalImportMock.mock.calls.length;

    fireEvent.change(container.querySelector('input[type="file"]') as HTMLInputElement, {
      target: {
        files: [new File([pngBytes], 'shape24-not-a-backup.png', { type: 'image/png' })],
      },
    });

    await waitFor(() =>
      expect(parseExternalImportMock.mock.calls.length).toBeGreaterThan(callsBefore)
    );
    const result = parseExternalImportMock.mock.results.at(-1);
    expect(result?.type).toBe('return');
    await act(async () => {
      await expect(result?.value).rejects.toThrow(/Not a table, JSON pedigree or CSV/);
    });
    const alert = await screen.findByRole('alert');
    expect(alert.textContent).toBe(
      `"shape24-not-a-backup.png" is not a table, JSON pedigree or CSV, so Import from a file cannot import it. Nothing in your records were changed. Pick a CSV, TSV, JSON or ZIP file instead.`
    );
    expect(screen.queryByRole('button', { name: /Merge/i })).toBeNull();
    expect(onCommitImport).not.toHaveBeenCalled();
    expect(snapshot.animals.length).toBe(herdCountBefore);
  });

  it('SHAPE-24-NEWER-BACKUP-2B-UNREFUSED-1: a newer-schema backup ZIP refuses in the 2B preview and leaves the herd unchanged', async () => {
    const snapshot = cloneSampleSnapshot();
    const herdCountBefore = snapshot.animals.length;
    const newerVersion = CURRENT_BACKUP_SCHEMA_VERSION + 1;
    const backupJson = JSON.stringify({
      format: 'pedigree-backup',
      package: 'Pedigree',
      version: 5,
      _schemaVersion: newerVersion,
      animals: [],
      speciesProfiles: [],
      settings: {},
    });
    const zipBytes = zipSync({
      'pedigree-backup.json': strToU8(backupJson),
      'records/animals.csv': strToU8('Name,Ear Tag\nNewer Doe,N7\n'),
    });
    parseExternalImportMock.mockImplementation(async (_id, inputs, existing, options) =>
      UniversalPedigreeImporter.parse(inputs, existing, options)
    );
    const { container, onCommitImport } = renderPanel({ snapshot });
    const callsBefore = parseExternalImportMock.mock.calls.length;

    fireEvent.change(container.querySelector('input[type="file"]') as HTMLInputElement, {
      target: {
        files: [new File([zipBytes], 'shape24-newer-schema.zip', { type: 'application/zip' })],
      },
    });

    await waitFor(() =>
      expect(parseExternalImportMock.mock.calls.length).toBeGreaterThan(callsBefore)
    );
    const result = parseExternalImportMock.mock.results.at(-1);
    expect(result?.type).toBe('return');
    await act(async () => {
      await expect(result?.value).rejects.toThrow(/newer version of the app/);
    });
    const alert = await screen.findByRole('alert');
    expect(alert.textContent).toBe(
      `"shape24-newer-schema.zip" was written by a newer version of the app (schema v${newerVersion}; this build reads up to v${CURRENT_BACKUP_SCHEMA_VERSION}). Update the app, then open the file again. Nothing in your records were changed.`
    );
    expect(screen.queryByRole('button', { name: /Merge 1 Animal/i })).toBeNull();
    expect(onCommitImport).not.toHaveBeenCalled();
    expect(snapshot.animals.length).toBe(herdCountBefore);
  });

  it('SHAPE-24-RENAMED-JSON-2B-UNREFUSED-1: a PNG renamed .json refuses in the 2B preview and leaves the herd unchanged', async () => {
    const snapshot = cloneSampleSnapshot();
    const herdCountBefore = snapshot.animals.length;
    const pngBytes = new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0, 0, 0, 0]);
    parseExternalImportMock.mockImplementation(async (_id, inputs, existing, options) =>
      UniversalPedigreeImporter.parse(inputs, existing, options)
    );
    const { container, onCommitImport } = renderPanel({ snapshot });
    const callsBefore = parseExternalImportMock.mock.calls.length;

    fireEvent.change(container.querySelector('input[type="file"]') as HTMLInputElement, {
      target: {
        files: [new File([pngBytes], 'photo-renamed.json', { type: 'application/json' })],
      },
    });

    await waitFor(() =>
      expect(parseExternalImportMock.mock.calls.length).toBeGreaterThan(callsBefore)
    );
    const result = parseExternalImportMock.mock.results.at(-1);
    expect(result?.type).toBe('return');
    await act(async () => {
      await expect(result?.value).rejects.toThrow(/Unsupported binary file renamed/);
    });
    const alert = await screen.findByRole('alert');
    expect(alert.textContent).toBe(
      `"photo-renamed.json" is not a JSON file: it is another type. Nothing changed. Pick CSV, JSON, ZIP.`
    );
    expect(screen.queryByRole('button', { name: /Merge/i })).toBeNull();
    expect(screen.queryByText(/Skipped unsupported file/i)).toBeNull();
    expect(onCommitImport).not.toHaveBeenCalled();
    expect(snapshot.animals.length).toBe(herdCountBefore);
  });

  it('SHAPE-24-RENAMED-ZIP-2B-UNCLEAR-1: a text file renamed .zip refuses with a plain ZIP sentence and leaves the herd unchanged', async () => {
    const snapshot = cloneSampleSnapshot();
    const herdCountBefore = snapshot.animals.length;
    parseExternalImportMock.mockImplementation(async (_id, inputs, existing, options) =>
      UniversalPedigreeImporter.parse(inputs, existing, options)
    );
    const { container, onCommitImport } = renderPanel({ snapshot });
    const callsBefore = parseExternalImportMock.mock.calls.length;

    fireEvent.change(container.querySelector('input[type="file"]') as HTMLInputElement, {
      target: {
        files: [
          new File(['This is a plain text note, not a ZIP archive.\n'], 'notes-renamed.zip', {
            type: 'application/zip',
          }),
        ],
      },
    });

    await waitFor(() =>
      expect(parseExternalImportMock.mock.calls.length).toBeGreaterThan(callsBefore)
    );
    const result = parseExternalImportMock.mock.results.at(-1);
    expect(result?.type).toBe('return');
    await act(async () => {
      await expect(result?.value).rejects.toThrow(/Could not open ZIP archive/);
    });
    const alert = await screen.findByRole('alert');
    expect(alert.textContent).toBe(
      `"notes-renamed.zip" is not a ZIP file: it does not open as ZIP. Nothing changed. Pick CSV, JSON, ZIP.`
    );
    expect(screen.queryByRole('button', { name: /Merge/i })).toBeNull();
    expect(onCommitImport).not.toHaveBeenCalled();
    expect(snapshot.animals.length).toBe(herdCountBefore);
  });

  it('SHAPE-24-PARTIAL-ZIP-2B-SOURCE-1: a partial backup ZIP names the file read before the merge button and still imports', async () => {
    const snapshot = cloneSampleSnapshot();
    const zipBytes = zipSync({
      'records/animals.csv': strToU8('Tattoo,Name,Species,Sex\nM-1,Partial Rabbit,Rabbit,Doe\n'),
      'README.txt': strToU8('This ZIP is a part of a backup.\n'),
    });
    parseExternalImportMock.mockImplementation(async (_id, inputs, existing, options) =>
      UniversalPedigreeImporter.parse(inputs, existing, options)
    );
    const { container, onCommitImport } = renderPanel({ snapshot });

    fireEvent.change(container.querySelector('input[type="file"]') as HTMLInputElement, {
      target: {
        files: [
          new File([zipBytes], 'missing-backup-part.zip', { type: 'application/zip' }),
        ],
      },
    });

    const warning = await screen.findByText(
      `"missing-backup-part.zip" is a part of a backup: the app read only "records/animals.csv". A full backup carries more.`
    );
    const merge = await screen.findByRole('button', { name: 'Merge 1 Animal Into This App' });
    expect(warning.compareDocumentPosition(merge) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    fireEvent.click(merge);
    await waitFor(() => expect(onCommitImport).toHaveBeenCalledTimes(1));
    const committed = onCommitImport.mock.calls[0]?.[0] as PlatformImportPreview;
    expect(committed.animals).toHaveLength(1);
    expect(committed.animals[0].name).toBe('Partial Rabbit');
    expect(committed.animals[0].tattoo).toBe('M-1');
  });

  it('SHAPE-24-FOREIGN-JSON-2B-SOURCE-1: another app JSON names its origin before the merge button and still imports', async () => {
    const snapshot = cloneSampleSnapshot();
    const payload = JSON.stringify({
      format: 'herdtrack-backup',
      product: 'HerdTrack Pro',
      herd: { name: 'Other Farm' },
      animals: [{ name: 'Foreign Rabbit', earTag: 'F-1', species: 'Rabbit', sex: 'Doe' }],
    });
    parseExternalImportMock.mockImplementation(async (_id, inputs, existing, options) =>
      UniversalPedigreeImporter.parse(inputs, existing, options)
    );
    const { container, onCommitImport } = renderPanel({ snapshot });

    fireEvent.change(container.querySelector('input[type="file"]') as HTMLInputElement, {
      target: {
        files: [
          new File([payload], 'other-product-backup.json', { type: 'application/json' }),
        ],
      },
    });

    const warning = await screen.findByText(
      `"other-product-backup.json" comes from another app: only the animal rows were read.`
    );
    const merge = await screen.findByRole('button', { name: 'Merge 1 Animal Into This App' });
    expect(warning.compareDocumentPosition(merge) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    fireEvent.click(merge);
    await waitFor(() => expect(onCommitImport).toHaveBeenCalledTimes(1));
    const committed = onCommitImport.mock.calls[0]?.[0] as PlatformImportPreview;
    expect(committed.animals).toHaveLength(1);
    expect(committed.animals[0].name).toBe('Foreign Rabbit');
    expect(committed.animals[0].tattoo).toBe('F-1');
  });

  it('surfaces an off-thread parse failure instead of offering a merge', async () => {
    parseExternalImportMock.mockRejectedValue(new Error('Unreadable spreadsheet table'));
    const { container } = renderPanel();
    const fileInput = container.querySelector('input[type="file"]') as HTMLInputElement;
    const callsBefore = parseExternalImportMock.mock.calls.length;

    fireEvent.change(fileInput, {
      target: { files: [new File(['not,a,table'], 'broken.csv', { type: 'text/csv' })] },
    });

    await waitForParseFailed(callsBefore);
    expect(screen.getByRole('alert').textContent).toContain(
      'Could not read "broken.csv" as a spreadsheet: no readable table or JSON pedigree was found.'
    );
    expect(screen.getByRole('alert').textContent).not.toContain('Unreadable spreadsheet table');
    expect(screen.queryByRole('button', { name: /Merge 1 Animal/i })).toBeNull();
  });
});
