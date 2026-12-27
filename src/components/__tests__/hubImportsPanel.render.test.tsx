// @vitest-environment jsdom
/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * HubImportsPanel: the imports section keeps the native merge / replace / SQLite entries, the
 * external importer picker, the paper OCR scanner entry and the dry-run inspector that a picked
 * archive opens.
 */
import { fireEvent, screen, waitFor, within } from '@testing-library/react';
import { vi } from 'vitest';
import { describe, expect, it } from 'vitest';
import { button, fileInputs, renderHub } from './support/hubFixture';
import type { PreRestoreArchiveInspection } from '../../domain/archiveInspector';
import { HERD_ROSTER_CSV_HEADERS } from '../../domain/csvExport';
import { MAX_CSV_TEXT_BYTES, sanitizeFileName } from '../../domain/inputSanitization';
import { buildStarterCsvTemplate } from '../../domain/importers/csvStarterTemplate';
import { makeCompactSampleSnapshot } from '../../domain/__tests__/testFixtures';
import type { PlatformImportPreview } from '../../domain/importers/importerTypes';

const downloadTextFileMock = vi.hoisted(() =>
  vi.fn(async (_fileName: string, _content: string, _mimeType?: string) => undefined)
);

vi.mock('@utils/webFileActions', async (importOriginal) => {
  const actual = await importOriginal<typeof import('@utils/webFileActions')>();
  return {
    ...actual,
    downloadTextFile: (...args: Parameters<typeof actual.downloadTextFile>) =>
      downloadTextFileMock(...args),
  };
});

const inspection: PreRestoreArchiveInspection = {
  fileName: 'pedigree-full-backup-2026-11-28.json',
  sourceFormat: 'json',
  isPhotosOnly: false,
  encrypted: false,
  schemaVersion: 3,
  workspaceName: 'Willow Creek Rabbitry',
  updatedAtIso: '2026-11-28T10:00:00.000Z',
  animalCount: 12,
  activeAnimalCount: 10,
  archivedAnimalCount: 2,
  breedingCount: 3,
  taskCount: 4,
  cageCount: 2,
  careLogCount: 30,
  showCount: 1,
  feedBatchCount: 0,
  feedAllocationCount: 0,
  ledgerEntryCount: 0,
  processingLogCount: 0,
  youthProjectBookCount: 0,
  photoCount: 5,
  photoBytes: 250000,
  speciesBreakdown: [{ species: 'Rabbit', animalCount: 12, photoCount: 5, photoBytes: 250000 }],
  duplicateTattooCount: 0,
  parentSexMismatchCount: 0,
  healthIssueCount: 1,
  preBirthDateWarnings: [],
  replaceImpact: { currentAnimalCount: 12, currentActiveAnimalCount: 10, currentArchivedAnimalCount: 2, currentPhotoCount: 5, netAnimalDelta: 0, currentAnimalsNotInIncoming: 0, droppedAnimals: [] },
  mergeImpact: { newAnimalsToAdd: 2, existingAnimalsMatched: 10, newPhotosToAdd: 1, existingPhotosMatched: 4 },
};

// `herdboss` is switched off in the shipped build; these cases exercise the picker entry it adds,
// so it is forced back on here.
vi.mock('@engine/primitives/appConfig', async (importOriginal) => {
  const actual = await importOriginal<typeof import('@engine/primitives/appConfig')>();
  const forced = new Set(['herdboss']);
  return {
    ...actual,
    isModuleEnabled: (config: Parameters<typeof actual.isModuleEnabled>[0], id: string) =>
      forced.has(id) || actual.isModuleEnabled(config, id),
  };
});

// Held outside the mock factory so a test can wait on the inspection itself rather than on the
// workspace name it prints.
const inspectMock = vi.hoisted(() => ({ fn: vi.fn() }));
const parseExternalImportMock = vi.hoisted(() => ({ fn: vi.fn() }));

vi.mock('../../app/ports/offThreadWorkerClient', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../../app/ports/offThreadWorkerClient')>();
  return {
    ...actual,
    inspectBackupArchiveOffThread: inspectMock.fn,
    parseExternalImportOffThread: parseExternalImportMock.fn,
  };
});

inspectMock.fn.mockResolvedValue({ inspection });

function ownRosterPreview(): PlatformImportPreview {
  return {
    platformId: 'universal-pedigree',
    platformName: 'Spreadsheet or backup file',
    archiveNames: ['herd-roster.csv'],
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
    csvTables: [
      {
        archiveName: 'herd-roster.csv',
        entryPath: 'herd-roster.csv',
        rowCount: 1,
        columns: HERD_ROSTER_CSV_HEADERS.map((header, index) => ({
          header,
          normalizedKey: header.toLowerCase().replace(/[^a-z0-9]/g, ''),
          assignedField: index < 38 ? 'name' : '',
          autoMatchedField: index < 38 ? 'name' : '',
          isUserOverride: false,
          sampleValues: ['Bramble'],
          ...(index >= 38 ? { rebuiltByApp: 'Rebuilt by the app from the rest of the row.' } : {}),
        })),
      },
    ],
    schemaDiagnosticReport: 'herd-roster.csv · 1 row · headers: Name, Species',
  };
}

function otherProgramPreview(): PlatformImportPreview {
  return {
    ...ownRosterPreview(),
    archiveNames: ['other-program.csv'],
    csvTables: [
      {
        archiveName: 'other-program.csv',
        entryPath: 'other-program.csv',
        rowCount: 1,
        columns: [
          {
            header: 'Name',
            normalizedKey: 'name',
            assignedField: 'name',
            autoMatchedField: 'name',
            isUserOverride: false,
            sampleValues: ['Clover'],
          },
          {
            header: 'Species',
            normalizedKey: 'species',
            assignedField: 'species',
            autoMatchedField: 'species',
            isUserOverride: false,
            sampleValues: ['Rabbit'],
          },
        ],
      },
    ],
    schemaDiagnosticReport: 'other-program.csv · 1 row · headers: Name, Species',
  };
}

describe('HubImportsPanel', () => {
  it('keeps the native import entries, including the app’s own roster CSV door', () => {
    renderHub({ section: 'imports' });
    expect(button(/Merge \(\.JSON \/ \.ZIP\)/)).toBeTruthy();
    expect(button(/Restore \/ Replace/)).toBeTruthy();
    expect(button(/Replace Workspace \(\.SQLITE\)/)).toBeTruthy();
    expect(button(/Import Herd \(\.CSV\)/)).toBeTruthy();
    expect(screen.getByText(/Kintracs, ZooEasy, Hutch, Everbreed, CattleMax and other/i)).toBeTruthy();
  });

  it('keeps the external importer picker and the HerdBoss entry', () => {
    const { container } = renderHub({ section: 'imports' });
    expect(container.querySelector('[id$="-platform"]')).toBeTruthy();
    expect(button(/Select HerdBoss \.ZIP File/)).toBeTruthy();
    const importer = document.getElementById('external-platform-importer') as HTMLElement;
    expect(within(importer).getByRole('button', { name: /Download Starter CSV Template/i })).toBeTruthy();
  });

  it('offers the starter template download only in 2B and downloads the same CSV', async () => {
    renderHub({ section: 'imports' });
    downloadTextFileMock.mockClear();
    const heading = screen.getByRole('heading', { name: /2A · Native Restore & Herd CSV/i });
    const block = heading.closest('div.space-y-4') as HTMLElement;
    expect(block).toBeTruthy();
    expect(block.textContent).toContain('Kintracs, ZooEasy, Hutch');
    expect(block.textContent).toContain(
      '15-column starter template downloads in 2B below.'
    );
    expect(
      within(block).queryByRole('button', { name: /Download Starter CSV Template/i })
    ).toBeNull();
    const templateButtons = screen.getAllByRole('button', {
      name: /Download Starter CSV Template/i,
    });
    expect(templateButtons).toHaveLength(1);
    const importer = document.getElementById('external-platform-importer') as HTMLElement;
    expect(importer.contains(templateButtons[0])).toBe(true);

    fireEvent.click(templateButtons[0]);

    await waitFor(() => expect(downloadTextFileMock).toHaveBeenCalledTimes(1));
    const snapshot = makeCompactSampleSnapshot();
    const expected = buildStarterCsvTemplate('Rabbit', snapshot.speciesProfiles);
    expect(downloadTextFileMock.mock.calls[0]).toEqual([
      expected.filename,
      expected.content,
      'text/csv;charset=utf-8',
    ]);
    await waitFor(() => {
      const notice = importer.textContent ?? '';
      expect(notice).toContain('with all 15 columns and 3 example animals.');
      expect(notice).toContain('The example animals are real records; delete them before you import.');
      expect(notice).not.toMatch(/Universal Pedigree|standard columns|Ear_ID/i);
    });
  });

  it('gives Merge and Restore one plain sentence each', () => {
    renderHub({ section: 'imports' });
    const text = document.body.textContent ?? '';
    expect(text).toContain('Merge adds new records and keeps what you already have');
    expect(text).toContain('Restore replaces all records on this device with the backup');
    expect(text).not.toMatch(/hydrate cleanly|Full Replaces/i);
  });

  it('opens the dry-run inspector for a picked archive', async () => {
    renderHub({ section: 'imports' });
    inspectMock.fn.mockClear();
    fireEvent.change(fileInputs()[0], {
      target: { files: [new File(['{"schemaVersion":3}'], 'pedigree-full-backup-2026-11-28.json', { type: 'application/json' })] },
    });
    // The off-thread inspection is the read that produces the summary; the name is read after it.
    await waitFor(() => expect(inspectMock.fn).toHaveBeenCalledTimes(1));
    await waitFor(() => expect(screen.getAllByText(/Willow Creek Rabbitry/).length).toBeGreaterThan(0));
    expect(screen.getAllByText(/What adding will change|What replacing will change/i).length).toBeGreaterThan(0);
  });

  it('lists Shows with its count in the dry-run inspector', async () => {
    renderHub({ section: 'imports' });
    inspectMock.fn.mockClear();
    fireEvent.change(fileInputs()[0], {
      target: { files: [new File(['{"schemaVersion":3}'], 'pedigree-full-backup-2026-11-28.json', { type: 'application/json' })] },
    });
    const region = await screen.findByRole('region', { name: /Backup check/i });
    const showsTile = Array.from(region.querySelectorAll('div')).find(
      (el) => el.textContent?.trim() === 'Shows'
    )?.parentElement;
    expect(showsTile?.textContent).toMatch(/Shows\s*1\b/);
  });

  it('says No shows in the dry-run inspector when the file holds none', async () => {
    inspectMock.fn.mockResolvedValueOnce({ inspection: { ...inspection, showCount: 0 } });
    renderHub({ section: 'imports' });
    fireEvent.change(fileInputs()[0], {
      target: { files: [new File(['{"schemaVersion":3}'], 'pedigree-full-backup-2026-11-28.json', { type: 'application/json' })] },
    });
    const region = await screen.findByRole('region', { name: /Backup check/i });
    const showsTile = Array.from(region.querySelectorAll('div')).find(
      (el) => el.textContent?.trim() === 'Shows'
    )?.parentElement;
    expect(showsTile?.textContent).toMatch(/Shows\s*No shows/);
  });

  it('PRE-BIRTH-DATE-RESTORE-1 names pre-birth dates in the Backup check', async () => {
    inspectMock.fn.mockResolvedValueOnce({
      inspection: {
        ...inspection,
        preBirthDateWarnings: [
          'Care log "Weigh-in before the animal was born" dated 2026-05-01 is before the birth date 2026-06-01 of "Edge Early Kit".',
        ],
      },
    });
    renderHub({ section: 'imports' });
    fireEvent.change(fileInputs()[0], {
      target: { files: [new File(['{"schemaVersion":3}'], 'early-birth.json', { type: 'application/json' })] },
    });
    const region = await screen.findByRole('region', { name: /Backup check/i });
    expect(region.textContent).toContain('2026-05-01');
    expect(region.textContent).toContain('2026-06-01');
    expect(region.textContent).toMatch(/before the birth date/i);
    expect(region.textContent).toMatch(/Edge Early Kit/);
  });

  it('opens the calendar review beside the native imports, writing nothing', () => {
    renderHub({ section: 'imports' });
    fireEvent.click(button(/Review a Calendar \(\.ICS\) File/));
    expect(screen.getByRole('dialog')).toBeTruthy();
    expect(screen.getByText(/Import from a calendar file/)).toBeTruthy();
    // No writer was injected, so the dialog offers no apply button at all.
    expect(screen.queryByText(/^Create \d+ pairing/)).toBeNull();
  });

  it('refuses an empty or oversized herd CSV before reading it', async () => {
    parseExternalImportMock.fn.mockClear();
    renderHub({ section: 'imports' });
    const nativeCsvInput = fileInputs().find((input) => input.accept === '.csv,text/csv');
    expect(nativeCsvInput).toBeTruthy();
    const text = vi.fn(async () => 'Name,Species\nBramble,Rabbit\n');
    const huge = new File(['x'], 'huge-roster.csv', { type: 'text/csv' });
    Object.defineProperty(huge, 'size', { value: MAX_CSV_TEXT_BYTES + 1 });
    Object.defineProperty(huge, 'text', { value: text });

    fireEvent.change(nativeCsvInput as HTMLInputElement, {
      target: { files: [huge] },
    });
    const hugeAlert = await screen.findByRole('alert');
    expect(hugeAlert.textContent).toContain('File "huge-roster.csv" is');
    expect(hugeAlert.textContent).toContain(
      'over the 50 MB limit for an import table / pedigree file'
    );
    expect(text).not.toHaveBeenCalled();
    expect(parseExternalImportMock.fn).not.toHaveBeenCalled();

    fireEvent.change(nativeCsvInput as HTMLInputElement, {
      target: {
        files: [new File([], 'empty-roster.csv', { type: 'text/csv' })],
      },
    });
    await waitFor(() =>
      expect(screen.getByRole('alert').textContent).toContain(
        'File "empty-roster.csv" is empty (0 bytes). Pick another file.'
      )
    );
    expect(text).not.toHaveBeenCalled();
  });

  it('sanitizes and caps the picked herd CSV name in the 2B refusal', async () => {
    renderHub({ section: 'imports' });
    const nativeCsvInput = fileInputs().find((input) => input.accept === '.csv,text/csv');
    expect(nativeCsvInput).toBeTruthy();
    const rawName = `folder/sub/${'x'.repeat(220)}.csv`;
    fireEvent.change(nativeCsvInput as HTMLInputElement, {
      target: {
        files: [new File(['Name,Species\nBramble,Rabbit\n'], rawName, { type: 'text/csv' })],
      },
    });
    const alert = await screen.findByRole('alert');
    expect(alert.textContent).toContain(`"${sanitizeFileName(rawName)}" belongs in section 2B below`);
    expect(alert.textContent).not.toContain('folder/sub/');
  });

  it('hides the 2B lines when the staged file is the app’s own roster CSV', async () => {
    parseExternalImportMock.fn.mockClear();
    parseExternalImportMock.fn.mockResolvedValue(ownRosterPreview());
    renderHub({ section: 'imports' });
    expect(screen.getByText(/2B · Other Platform Spreadsheets/i)).toBeTruthy();
    const nativeCsvInput = fileInputs().find((input) => input.accept === '.csv,text/csv');
    expect(nativeCsvInput).toBeTruthy();
    const ownRosterCsv = `${HERD_ROSTER_CSV_HEADERS.join(',')}\n${HERD_ROSTER_CSV_HEADERS.map((header) => (header === 'Species' ? 'Rabbit' : header === 'Name' ? 'Bramble' : '')).join(',')}\n`;
    fireEvent.change(nativeCsvInput as HTMLInputElement, {
      target: {
        files: [new File([ownRosterCsv], 'herd-roster.csv', { type: 'text/csv' })],
      },
    });
    await waitFor(() =>
      expect(screen.getByRole('heading', { name: 'Herd Review' })).toBeTruthy()
    );
    await waitFor(() =>
      expect(screen.queryByText(/2B · Other Platform Spreadsheets/i)).toBeNull()
    );
    await waitFor(() =>
      expect(screen.queryByText(/Other programs’ spreadsheets and JSON pedigrees/i)).toBeNull()
    );
    expect(screen.getByText("This app's own CSV")).toBeTruthy();
    expect(screen.queryByText('Import from a file')).toBeNull();
    expect(screen.queryByText(/Imports other programs’ spreadsheets/i)).toBeNull();
    expect(screen.queryByText(/one press/i)).toBeNull();
  });

  it('refuses another program’s CSV at the 2A native roster door and leaves the 2B review closed', async () => {
    parseExternalImportMock.fn.mockClear();
    renderHub({ section: 'imports' });
    const nativeCsvInput = fileInputs().find((input) => input.accept === '.csv,text/csv');
    expect(nativeCsvInput).toBeTruthy();
    fireEvent.change(nativeCsvInput as HTMLInputElement, {
      target: {
        files: [
          new File(
            ['Animal ID,Name,Gender,Breed,Date of Birth,Sire,Dam,Color,Weight\nEB-1,Juniper,Doe,Rabbit,2024-01-01,EB-2,EB-3,Black,2.1\n'],
            'everbreed-invented.csv',
            { type: 'text/csv' }
          ),
        ],
      },
    });

    const alert = await screen.findByRole('alert');
    expect(alert.textContent).toContain(
      '"everbreed-invented.csv" belongs in section 2B below'
    );
    expect(alert.textContent).toContain('15-column starter template');
    expect(alert.textContent).toContain(
      '41-column Herd export this app writes in 01 · System Backup'
    );
    expect(alert.textContent).toContain('Nothing in your records was changed.');
    expect(parseExternalImportMock.fn).not.toHaveBeenCalled();
    expect(screen.queryByRole('button', { name: /Merge \d+ Animals/i })).toBeNull();
  });

  it('names an Evans .XPEDX file at the native backup door instead of saying to try it again', async () => {
    renderHub({ section: 'imports' });
    const mergeInput = fileInputs().find(
      (input) => input.accept === '.json,.zip,application/json,application/zip'
    );
    expect(mergeInput).toBeTruthy();
    fireEvent.change(mergeInput as HTMLInputElement, {
      target: {
        files: [
          new File(['Evans Export\nAnimals\n'], 'evans-shaped-invented.XPEDX', {
            type: 'application/octet-stream',
          }),
        ],
      },
    });

    const alert = await screen.findByRole('alert');
    expect(alert.textContent).toContain(
      '"evans-shaped-invented.XPEDX" is an Evans .XPEDX pedigree file, not an app backup.'
    );
    expect(alert.textContent).toContain('Pick an app backup instead; nothing was changed.');
    expect(alert.textContent).not.toContain('Try that file again');
  });

  it('scrolls the staged 2B preview into view and puts focus on it', async () => {
    parseExternalImportMock.fn.mockClear();
    parseExternalImportMock.fn.mockResolvedValue(otherProgramPreview());
    const scrollIntoView = vi.fn();
    const original = Element.prototype.scrollIntoView;
    Element.prototype.scrollIntoView = scrollIntoView;
    try {
      renderHub({ section: 'imports' });
      const importer = document.getElementById('external-platform-importer') as HTMLElement;
      const externalCsvInput = importer.querySelector(
        'input[type="file"]'
      ) as HTMLInputElement;
      expect(externalCsvInput).toBeTruthy();
      fireEvent.change(externalCsvInput, {
        target: {
          files: [new File(['Name,Species\nClover,Rabbit\n'], 'other-program.csv', { type: 'text/csv' })],
        },
      });
      const summary = await screen.findByText('Animals & Ancestors');
      const previewRegion = summary.closest('[tabindex="-1"]') as HTMLElement;
      expect(previewRegion).toBeTruthy();
      await waitFor(() =>
        expect(scrollIntoView.mock.instances).toContain(previewRegion)
      );
      expect(scrollIntoView).toHaveBeenCalledWith({ block: 'start' });
      expect(document.activeElement).toBe(previewRegion);
    } finally {
      Element.prototype.scrollIntoView = original;
    }
  });

  it('shows the 2B lines when the staged file is another program’s CSV', async () => {
    parseExternalImportMock.fn.mockClear();
    parseExternalImportMock.fn.mockResolvedValue(otherProgramPreview());
    renderHub({ section: 'imports' });
    const externalCsvInput = fileInputs().find(
      (input) => input.accept === '.zip,.csv,.tsv,.json'
    );
    expect(externalCsvInput).toBeTruthy();
    fireEvent.change(externalCsvInput as HTMLInputElement, {
      target: {
        files: [
          new File(['Name,Species\nClover,Rabbit\n'], 'other-program.csv', { type: 'text/csv' }),
        ],
      },
    });
    await waitFor(() =>
      expect(screen.getByRole('button', { name: 'Remove other-program.csv' })).toBeTruthy()
    );
    expect(screen.getByRole('heading', { name: 'Import from a file' })).toBeTruthy();
    expect(screen.getByText(/2B · Other Platform Spreadsheets/i)).toBeTruthy();
    expect(screen.getByText(/Other programs’ spreadsheets and JSON pedigrees/i)).toBeTruthy();
    expect(screen.queryByText("This app's own CSV")).toBeNull();
  });

  it('shows the refusal and moves focus to it when a chosen file fails validation', async () => {
    renderHub({ section: 'imports' });
    const mergeInput = fileInputs().find(
      (input) => input.accept === '.json,.zip,application/json,application/zip'
    );
    expect(mergeInput).toBeTruthy();
    inspectMock.fn.mockRejectedValueOnce(new Error('Unexpected token in JSON'));
    fireEvent.change(mergeInput as HTMLInputElement, {
      target: {
        files: [new File(['{"hello":"world"}'], 'not-a-backup.json', { type: 'application/json' })],
      },
    });
    const alert = await screen.findByRole('alert');
    expect(alert.textContent ?? '').toMatch(/could not be read as a backup/);
    await waitFor(() => expect(document.activeElement).toBe(alert));
  });

  it('PRE-BIRTH-DATE-RESTORE-1: names each bad date before confirm and still lets the keeper restore', async () => {
    const warnings = [
      'Weigh-in 2026-05-01 for Edge Early Kit (Rabbit born 2026-06-01).',
      'Kindling 2026-04-20 for dam Daisy (born 2026-06-01).',
      'Kit Early Kit born 2026-05-01 before its Dam Daisy born 2026-06-01.',
    ];
    inspectMock.fn.mockResolvedValueOnce({
      inspection: { ...inspection, healthIssueCount: 3, preBirthDateWarnings: warnings },
    });
    renderHub({ section: 'imports' });
    fireEvent.change(fileInputs()[0], {
      target: {
        files: [
          new File(['{"schemaVersion":3}'], 'pre-birth-dates.json', { type: 'application/json' }),
        ],
      },
    });

    const region = await screen.findByRole('region', { name: /Backup check/i });
    for (const warning of warnings) {
      expect(region.textContent).toContain(warning);
    }
    const confirm = within(region).getByRole('button', { name: /Confirm & Merge Into App Data/i });
    expect((confirm as HTMLButtonElement).disabled).toBe(false);
    const firstWarning = within(region).getByText(warnings[0]);
    expect(firstWarning.compareDocumentPosition(confirm) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
  });

  it('HubImportsPanel stays out of the way when another section is active', () => {
    const { container } = renderHub({ section: 'backup' });
    expect(container.querySelector('#hub-section-imports')).toBeNull();
  });
});
