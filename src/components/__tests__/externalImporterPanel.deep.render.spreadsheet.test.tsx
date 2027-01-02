// @vitest-environment jsdom
/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * External importer panel deep render: spreadsheet column review, own-export review and schema controls.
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

    const region = await screen.findByRole('region', { name: 'Spreadsheet Column Mapping' });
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

    const region = await screen.findByRole('region', { name: 'Spreadsheet Column Mapping' });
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

    const region = await screen.findByRole('region', { name: 'Spreadsheet Column Mapping' });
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
