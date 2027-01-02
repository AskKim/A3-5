// @vitest-environment jsdom
/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * External importer panel deep render: staging guards, species/template controls and the conflict resolver.
 */

import { act, cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import type { Animal, AnimalPhoto, SpeciesProfile } from '../../domain/models';
import type { AnimalImportConflict } from '../../domain/importers/conflictResolver';
import type {
  CsvColumnPreviewItem,
  ImporterRunOptions,
  PlatformImportPreview,
  StagedImportedPhoto,
} from '../../domain/importers/importerTypes';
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
import {
  SNAPSHOT,
  buildPreview,
  conflictFor,
  copyTextMock,
  downloadTextFileMock,
  incomingAnimal,
  lastParseOptions,
  optimizeBatchMock,
  optimizedPhoto,
  parseExternalImportMock,
  renderPanel,
  setNextPreview,
  setupExternalImporterTestHooks,
  sizedFile,
  stageAndPreview,
  stageFiles,
  stagedPhoto,
  waitForParseSettled,
} from './externalImporterPanel.deep.render.helper';

// Every icon in this panel is decorative; stubbing the icon components keeps the same labels and
// roles without rebuilding SVG trees on every render. Present in each split file so the runner
// keeps the suite in the isolated jsdom project, as the single original file was.
vi.mock('lucide-react', async () => {
  const { createDecorativeIconMock } = await import('./support/lucideIconMock');
  return createDecorativeIconMock();
});

setupExternalImporterTestHooks();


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
    setNextPreview(buildPreview({ animals: [incomingAnimal()] }));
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
    setNextPreview(preview);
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
    setNextPreview(buildPreview({ animals: [incomingAnimal()] }));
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

    const region = await screen.findByRole('region', { name: 'Spreadsheet Column Mapping' });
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
