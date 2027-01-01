// @vitest-environment jsdom
/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: what a keeper reads after an import. IMP-619: a successful import said
 * nothing, and a red `"file.csv" could not be read as a backup` sentence left over from the picker
 * beside it stayed on the screen through later imports that did work. IMP-620: four failure lines in
 * the external importer printed the browser's or the worker's own error text.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Three checks, one per claim:
 * 1. `describeImportApplied` is the one sentence, and it carries the counts the herd gained.
 * 2. A file picked for the external importer clears the restore door's refusal, and a finished
 *    external import replaces it with the green sentence above.
 * 3. `describeExternalImportFailure` answers every failure stage with the app's own words, while
 *    keeping the reader's quoted-field sentence because it names the row.
 */

import 'fake-indexeddb/auto';
import { act, cleanup, fireEvent, renderHook, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { PlatformImportPreview } from '../../domain/importers/importerTypes';
import { buildFullPredefinedSampleSnapshot } from '../../domain/sampleData';
import {
  describeExternalImportFailure,
  useExternalImporterBindings,
} from '../external-importer/useExternalImporterBindings';
import { describeImportApplied } from '../hub/HubImportsPanel';
import { renderHub } from './support/hubFixture';

const parseExternalImportMock = vi.fn();

vi.mock('../../app/ports/offThreadWorkerClient', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../../app/ports/offThreadWorkerClient')>();
  return {
    ...actual,
    parseExternalImportOffThread: (
      ...args: Parameters<typeof actual.parseExternalImportOffThread>
    ) => parseExternalImportMock(...args),
  };
});

beforeEach(() => {
  parseExternalImportMock.mockResolvedValue(buildPreview());
});

afterEach(() => {
  cleanup();
  parseExternalImportMock.mockReset();
  vi.restoreAllMocks();
});

function buildPreview(): PlatformImportPreview {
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
  };
}

const hookSnapshot = buildFullPredefinedSampleSnapshot();

function fileListOf(file: File): FileList {
  return { 0: file, length: 1, item: () => file } as unknown as FileList;
}

describe('the sentence a keeper reads after an external import', () => {
  it('names the animals and records the herd gained', () => {
    expect(
      describeImportApplied({
        platformName: 'Universal Pedigree / Spreadsheet',
        animalCount: 5,
        weightCount: 0,
        recordCount: 9,
      })
    ).toBe('Import worked: 5 animals and 9 records added from Universal Pedigree / Spreadsheet.');
    expect(
      describeImportApplied({
        platformName: 'Spreadsheet',
        animalCount: 1,
        weightCount: 0,
        recordCount: 1,
      })
    ).toBe('Import worked: 1 animal and 1 record added from Spreadsheet.');
  });

  // F10-7. The weights that land on the animals are neither records nor nothing: they are the one
  // thing the keeper brought, so the sentence names them instead of printing `0 records`.
  it('names the weights a spreadsheet brought instead of a zero', () => {
    expect(
      describeImportApplied({
        platformName: 'Spreadsheet or backup file',
        animalCount: 5,
        weightCount: 5,
        recordCount: 0,
      })
    ).toBe('Import worked: 5 animals and 5 weights added from Spreadsheet or backup file.');
    expect(
      describeImportApplied({ platformName: 'Spreadsheet', animalCount: 0, weightCount: 2, recordCount: 0 })
    ).toBe('Import worked: 2 weights added from Spreadsheet.');
  });

  it('says a file whose rows are already here added nothing, not "0 animals"', () => {
    expect(
      describeImportApplied({
        platformName: 'Spreadsheet',
        animalCount: 0,
        weightCount: 0,
        recordCount: 0,
      })
    ).toBe('Import worked. Every row in this file already exists in your herd.');
  });

  it('still says the import worked when the store reports no counts', () => {
    expect(describeImportApplied(null)).toBe('Import worked. The spreadsheet is in your herd now.');
  });

  it('clears the restore door’s refusal when a file is picked for the external importer', async () => {
    const onImportAttempted = vi.fn();
    const { result } = renderHook(() =>
      useExternalImporterBindings({
        snapshot: hookSnapshot,
        activeSpeciesName: 'Rabbit',
        onCommitImport: vi.fn(async () => undefined),
        onImportAttempted,
      })
    );

    await act(async () => {
      await result.current.handleStageFiles(
        fileListOf(new File(['Name,Ear Tag\nBramble,BR-1\n'], 'herd.csv', { type: 'text/csv' }))
      );
    });

    expect(onImportAttempted).toHaveBeenCalledTimes(1);
    onImportAttempted.mockClear();

    // Picking the same file for the restore door must not fire the external importer's attempt.
    await act(async () => {
      await result.current.handleStageFiles(null);
    });
    expect(onImportAttempted).not.toHaveBeenCalled();
  });

  it('hands the counts to the hub when the merge finishes', async () => {
    const onImportCommitted = vi.fn();
    const onCommitImport = vi.fn(async () => ({
      platformName: 'Universal Pedigree / Spreadsheet',
      animalCount: 3,
      weightCount: 3,
      recordCount: 4,
    }));

    const { result } = renderHook(() =>
      useExternalImporterBindings({
        snapshot: hookSnapshot,
        activeSpeciesName: 'Rabbit',
        onCommitImport,
        onImportCommitted,
      })
    );

    await act(async () => {
      await result.current.handleStageFiles(
        fileListOf(new File(['Name,Ear Tag\nBramble,BR-1\n'], 'herd.csv', { type: 'text/csv' }))
      );
    });
    await waitFor(() => expect(result.current.preview).not.toBeNull());

    await act(async () => {
      await result.current.commitImportPreview();
    });

    expect(onImportCommitted).toHaveBeenCalledWith({
      platformName: 'Universal Pedigree / Spreadsheet',
      animalCount: 3,
      weightCount: 3,
      recordCount: 4,
    });
  });
});

describe('a failed import step speaks in the app’s words', () => {
  it('replaces a browser read error with what to try next', () => {
    const sentence = describeExternalImportFailure(
      'stage',
      'herd.csv',
      new DOMException('The requested file could not be read', 'NotReadableError')
    );
    expect(sentence).toBe(
      'Could not read "herd.csv" from this device. Pick the file again, or copy it to this device first.'
    );
    expect(sentence).not.toMatch(/NotReadableError|requested file/);
  });

  it('names what it could not find when the reader fails to parse a file', () => {
    const sentence = describeExternalImportFailure('parse', 'herd.zip', new Error('Invalid zip data'));
    expect(sentence).toBe(
      'Could not read "herd.zip" as a spreadsheet: no readable table or JSON pedigree was found. Open it in a spreadsheet app to check it saves as CSV, then try again.'
    );
  });

  it('names a damaged Backup Copy at 2B and keeps the spreadsheet line for a real CSV', () => {
    expect(
      describeExternalImportFailure(
        'parse',
        'shape37-middle-cut.vault.zip',
        new Error('Could not open ZIP archive "shape37-middle-cut.vault.zip". Ensure the file is a valid, uncorrupted .zip archive.')
      )
    ).toBe(
      '"shape37-middle-cut.vault.zip" looks like a Backup Copy from this app, not a table to import. Use Restore Backup in Import / Export to put your records back. Nothing in your records were changed.'
    );
    expect(
      describeExternalImportFailure('parse', 'herd.csv', new Error('No readable table was found'))
    ).toBe(
      'Could not read "herd.csv" as a spreadsheet: no readable table or JSON pedigree was found. Open it in a spreadsheet app to check it saves as CSV, then try again.'
    );
  });

  it('keeps the quoted-field sentence, because it names the row', () => {
    const sentence = describeExternalImportFailure(
      'parse',
      'herd.csv',
      new Error('Spreadsheet table ends inside a quoted field opened on row 3: add the closing quote or remove it.')
    );
    expect(sentence).toContain('opened on row 3');
    expect(sentence).toContain('fix that row, then try again');
  });

  it('tells the keeper to pick a file with data in it for an empty file, not to fix a row', () => {
    const sentence = describeExternalImportFailure(
      'parse',
      'empty.csv',
      new Error('File "empty.csv" is empty (0 bytes) and cannot be imported.')
    );
    expect(sentence).toBe(
      'File "empty.csv" is empty (0 bytes) and cannot be imported. Pick a file that has data in it, then try again.'
    );
    expect(sentence).not.toContain('fix that row');
  });

  it('asks for a smaller file when a text table is over the size limit', () => {
    const sentence = describeExternalImportFailure(
      'parse',
      'big.csv',
      new Error('Text table is over the 12 MB limit and cannot be imported.')
    );
    expect(sentence).toBe(
      'Text table is over the 12 MB limit and cannot be imported. Split it into smaller files, then try again.'
    );
    expect(sentence).not.toMatch(/rational|fix that row/);
  });

  it('says what to try when the starter template cannot be saved', () => {
    expect(
      describeExternalImportFailure('template', '', new Error('NotAllowedError: write denied'))
    ).toBe('Could not save the starter spreadsheet to this device. Try the download again.');
  });

  it('says the merge did not finish without claiming nothing arrived', () => {
    const sentence = describeExternalImportFailure('commit', 'herd.csv', new Error('QuotaExceeded'));
    expect(sentence).toContain('did not finish');
    expect(sentence).toContain('Look at your herd');
    expect(sentence).not.toContain('QuotaExceeded');
  });
});

describe('the hub section owns one status line at a time', () => {
  it('clears a red restore refusal when the keeper picks a file for the spreadsheet importer', async () => {
    renderHub({ section: 'imports' });

    // The merge door refuses a spreadsheet dropped on it: that is the red sentence a keeper saw
    // sitting beside a herd that had in fact imported.
    const mergeInput = document.querySelector(
      'input[accept=".json,.zip,application/json,application/zip"]'
    ) as HTMLInputElement;
    fireEvent.change(mergeInput, {
      target: { files: [new File(['Name,Ear Tag\nBramble,BR-1\n'], 'herd.csv')] },
    });

    await waitFor(() => {
      const alertText = screen.getByRole('alert').textContent ?? '';
      expect(alertText).toContain('"herd.csv" is a spreadsheet, not an app backup.');
      expect(alertText).toContain('section 2B below');
      expect(alertText).toContain("the app's own JSON/ZIP/SQLITE backup");
      expect(alertText).toContain('Nothing in your records was changed.');
      expect(alertText).not.toContain('Try that file again');
    });

    // Picking the same file on the spreadsheet importer is the other action: the refusal goes.
    const spreadsheetInput = document.querySelector(
      'input[accept=".csv,.tsv,.txt,.json,.zip"]'
    ) as HTMLInputElement;
    await act(async () => {
      fireEvent.change(spreadsheetInput, {
        target: { files: [new File(['Name,Ear Tag\nBramble,BR-1\n'], 'herd.csv')] },
      });
    });

    await waitFor(() =>
      expect(screen.queryByRole('alert')).toBeNull()
    );
  });
});
