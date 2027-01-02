// @vitest-environment jsdom
/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * External importer panel deep render: commit and diagnostics flow plus the review draft and leave guard.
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
  const DRAFT_KEY = 'pedigree.formDraft.external-importer:Rabbit:initial|review';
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

    const mapping = await screen.findByRole('region', { name: 'Spreadsheet Column Mapping' });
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
