// @vitest-environment jsdom
/**
 * @license
 * SPDX-FileCopyrightText: 2024-2026 AskKim
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */
import 'fake-indexeddb/auto';
import {
  setupBindingResidualsHooks,
  ports,
  sanitize,
  feedOcrPorts,
  importPreview,
} from './componentsBindingResiduals.helper';
import type { ChangeEvent, FormEvent } from 'react';
import { act, waitFor } from '@testing-library/react';
import { renderHook } from './support/hostUiRender';
import { describe, expect, it, vi } from 'vitest';
import { makeAnimal, makeCompactSampleSnapshot, makeEmptySnapshot } from '../../domain/__tests__/testFixtures';
import { activeDataFrom, makeImporterProps, makePedigreeProps } from './activeSpeciesDataFixture';
import type { FeedBatch } from '../../domain/models';
import { useFeedLedgerBindings } from '../feed-ledger/useFeedLedgerBindings';
import type { FeedLedgerScreenProps } from '../feed-ledger/feedLedgerTypes';
import { useExternalImporterBindings } from '../external-importer/useExternalImporterBindings';
import type { ExternalImporterPanelProps } from '../external-importer/externalImporterTypes';
import { usePedigreeScreenBindings } from '../pedigree/usePedigreeScreenBindings';
import type { PedigreeScreenProps } from '../pedigree/pedigreeTypes';

setupBindingResidualsHooks();

function makeFeedBatch(over: Partial<FeedBatch> = {}): FeedBatch {
  return {
    id: 'feed-1',
    species: 'Rabbit',
    brand: 'Copper Mill',
    productName: 'Grower Pellets',
    lotNumber: 'LOT-1',
    millCode: 'M-1',
    manufactureDateIso: '2026-01-01',
    purchaseDateIso: '2026-01-02',
    bagCount: 2,
    bagWeightValue: 50,
    bagWeightUnit: 'lbs',
    totalQuantity: 100,
    remainingQuantity: 80,
    lowStockThreshold: 10,
    supplierName: 'Feed Store',
    notes: '',
    createdAt: '2026-01-02T10:00:00.000Z',
    updatedAt: '2026-01-02T10:00:00.000Z',
    ...over,
  } as FeedBatch;
}

function makeFeedProps(over: Partial<FeedLedgerScreenProps> = {}): FeedLedgerScreenProps {
  const batch = makeFeedBatch();
  const snapshot = makeEmptySnapshot({
    animals: [makeAnimal('a1', { name: 'Amber', tattoo: 'A1' })],
    feedBatches: [batch],
    cages: [{ id: 'cage-1', label: 'Pen 1', section: 'Barn', species: 'Rabbit' } as never],
    breedings: [
      {
        id: 'br-1',
        species: 'Rabbit',
        sireId: 'a1',
        damId: 'a1',
        status: 'Bred',
        bredDateIso: '2026-01-01',
      } as never,
    ],
  });
  return {
    snapshot,
    activeData: activeDataFrom(snapshot, 'Rabbit', {
      feedBatches: [batch],
      cages: [{ id: 'cage-1', label: 'Pen 1', section: 'Barn', species: 'Rabbit' } as never],
      breedings: [
        {
          id: 'br-1',
          species: 'Rabbit',
          sireId: 'a1',
          damId: 'a1',
          status: 'Bred',
          bredDateIso: '2026-01-01',
        } as never,
      ],
    }),
    settings: snapshot.settings,
    onBackToHub: vi.fn(),
    onOpenAnimal: vi.fn(),
    onSaveFeedBatch: vi.fn(async () => true),
    onDeleteFeedBatch: vi.fn(),
    onLogFeedAllocation: vi.fn(async () => true),
    onDeleteFeedAllocation: vi.fn(),
    onRunBiosecurityPurge: vi.fn(async () => ({ purgedCount: 0, reclaimedBytes: 0 })),
    onUpdateSettings: vi.fn(),
    captureFeedTagWithPreCompressionOcr: feedOcrPorts.captureFeedTagWithPreCompressionOcr,
    ...over,
  };
}

function mountFeed(over: Partial<FeedLedgerScreenProps> = {}) {
  const props = makeFeedProps(over);
  return { props, ...renderHook(() => useFeedLedgerBindings(props)) };
}

describe('useFeedLedgerBindings — batch, allocation and recall writes', () => {
  it('opens a blank batch and an edit draft from an existing batch', () => {
    const { result } = mountFeed();

    act(() => result.current.openNewBatchModal());
    expect(result.current.batchModalOpen).toBe(true);
    expect(result.current.batchDraft.brand).toBe('');

    act(() => result.current.openEditBatchModal(makeFeedBatch({ id: 'feed-9', brand: 'Mill Co' })));
    expect(result.current.batchDraft.id).toBe('feed-9');
    expect(result.current.batchDraft.brand).toBe('Mill Co');
  });

  it('recomputes the bag total unless the keeper edited it by hand', () => {
    const { result } = mountFeed();

    act(() => result.current.updateBagMath({ bagCount: '3', bagWeightValue: '40' }));
    expect(result.current.batchDraft.totalQuantity).toBe('120');

    act(() =>
      result.current.setBatchDraft((prev) => ({ ...prev, totalManuallyEdited: true }))
    );
    act(() => result.current.updateBagMath({ bagCount: '4' }));
    expect(result.current.batchDraft.totalQuantity).toBe('120');
  });

  it('refuses a batch with no brand or product and closes on a saved one', async () => {
    const props = makeFeedProps();
    const { result } = renderHook(() => useFeedLedgerBindings(props));

    await act(async () => {
      await result.current.handleSubmitBatch({ preventDefault: vi.fn() } as unknown as FormEvent);
    });
    expect(result.current.modalError).toContain('brand or product');
    expect(props.onSaveFeedBatch).not.toHaveBeenCalled();

    act(() => result.current.setBatchDraft((prev) => ({ ...prev, brand: 'Mill Co' })));
    await act(async () => {
      await result.current.handleSubmitBatch({ preventDefault: vi.fn() } as unknown as FormEvent);
    });
    expect(props.onSaveFeedBatch).toHaveBeenCalled();
    expect(result.current.batchModalOpen).toBe(false);
  });

  it('refuses an allocation whose cage is gone', async () => {
    const props = makeFeedProps();
    props.activeData = { ...props.activeData, cages: [] };
    const { result } = renderHook(() => useFeedLedgerBindings(props));

    act(() => {
      result.current.setAllocBatchId('feed-1');
      result.current.setAllocQty('5');
      result.current.setAllocTargetType('cage');
    });
    await act(async () => {
      await result.current.handleSubmitAllocation({ preventDefault: vi.fn() } as unknown as FormEvent);
    });
    expect(result.current.allocFeedback).toContain('Choose a target or switch target type to Whole Facility.');
    expect(props.onLogFeedAllocation).not.toHaveBeenCalled();
  });

  it('refuses an allocation with no batch to draw from', async () => {
    const emptySnapshot = makeEmptySnapshot();
    const props = makeFeedProps({
      snapshot: emptySnapshot,
      activeData: activeDataFrom(emptySnapshot, 'Rabbit', { feedBatches: [] }),
    });
    const { result } = renderHook(() => useFeedLedgerBindings(props));

    await act(async () => {
      await result.current.handleSubmitAllocation({ preventDefault: vi.fn() } as unknown as FormEvent);
    });
    expect(result.current.allocFeedback).toContain('Select a feed batch');
    expect(props.onLogFeedAllocation).not.toHaveBeenCalled();
  });

  it('guards the allocation form and resolves each target label', async () => {
    const props = makeFeedProps();
    const { result } = renderHook(() => useFeedLedgerBindings(props));

    act(() => {
      result.current.setAllocBatchId('feed-1');
      result.current.setAllocQty('0');
    });
    await act(async () => {
      await result.current.handleSubmitAllocation({ preventDefault: vi.fn() } as unknown as FormEvent);
    });
    expect(result.current.allocFeedback).toContain('greater than 0');

    act(() => {
      result.current.setAllocQty('5');
      result.current.setAllocTargetType('cage');
      result.current.setAllocTargetId('cage-1');
    });
    await act(async () => {
      await result.current.handleSubmitAllocation({ preventDefault: vi.fn() } as unknown as FormEvent);
    });
    expect(props.onLogFeedAllocation).toHaveBeenLastCalledWith(
      expect.objectContaining({ targetLabel: 'Pen 1 (Barn)' }),
      { syncLinkedCageFeed: true }
    );

    expect(result.current.allocQty).toBe('');
  });

  it('names a litter allocation after both parents', async () => {
    const { props, result } = mountFeed();

    act(() => {
      result.current.setAllocBatchId('feed-1');
      result.current.setAllocQty('5');
      result.current.setAllocTargetType('litter');
    });
    act(() => result.current.setAllocTargetId('br-1'));
    await act(async () => {
      await result.current.handleSubmitAllocation({ preventDefault: vi.fn() } as unknown as FormEvent);
    });

    expect(props.onLogFeedAllocation).toHaveBeenCalledWith(
      expect.objectContaining({
        targetType: 'litter',
        targetLabel: expect.stringContaining('×'),
      }),
      { syncLinkedCageFeed: false }
    );
  });

  it('names an animal allocation after its tattoo', async () => {
    const { props, result } = mountFeed();

    act(() => {
      result.current.setAllocBatchId('feed-1');
      result.current.setAllocQty('5');
      result.current.setAllocTargetType('animal');
    });
    act(() => result.current.setAllocTargetId('a1'));
    await act(async () => {
      await result.current.handleSubmitAllocation({ preventDefault: vi.fn() } as unknown as FormEvent);
    });

    expect(props.onLogFeedAllocation).toHaveBeenCalledWith(
      expect.objectContaining({ targetType: 'animal', targetLabel: 'Amber (A1)' }),
      { syncLinkedCageFeed: false }
    );
  });

  it('clears the recall editor only when the save succeeded', async () => {
    const props = makeFeedProps();
    const { result } = renderHook(() => useFeedLedgerBindings(props));

    act(() => {
      result.current.setRecallEditBatchId('feed-1');
      result.current.setRecallNoteDraft('check lot');
    });
    await act(async () => {
      await result.current.handleSaveRecallFlag(makeFeedBatch(), true, 'check lot');
    });
    expect(props.onSaveFeedBatch).toHaveBeenCalledWith(
      expect.objectContaining({ recallFlagged: true, recallNote: 'check lot' })
    );
    expect(result.current.recallEditBatchId).toBeNull();

    (props.onSaveFeedBatch as ReturnType<typeof vi.fn>).mockResolvedValueOnce(false);
    act(() => result.current.setRecallEditBatchId('feed-1'));
    await act(async () => {
      await result.current.handleSaveRecallFlag(makeFeedBatch(), false, '');
    });
    expect(result.current.recallEditBatchId).toBe('feed-1');
  });

  it('exports the ledger CSV under the species slug', async () => {
    const { result } = mountFeed();

    await act(async () => {
      await result.current.downloadFeedLedgerCsv();
    });

    const [fileName, , mimeType] = ports.downloadTextFile.mock.calls.at(-1) as unknown as [
      string,
      string,
      string,
    ];
    expect(fileName).toMatch(/^rabbit-feed-ledger-.*\.csv$/);
    expect(mimeType).toBe('text/csv');
  });

  it('copies a directory phone number and clears the tick after the window', async () => {
    vi.useFakeTimers();
    const { result } = mountFeed();

    await act(async () => {
      await result.current.handleCopyPhone('entry-1', '555-0100');
    });
    expect(ports.copyTextWithFallback).toHaveBeenCalledWith('555-0100');
    expect(result.current.copiedPhoneId).toBe('entry-1');

    act(() => {
      vi.advanceTimersByTime(2200);
    });
    expect(result.current.copiedPhoneId).toBeNull();
  });

  it('reports a failed tag scan and fills the draft from a good one', async () => {
    const { result } = mountFeed();

    await act(async () => {
      await result.current.handleTagPhotoSelected({
        target: { files: [], value: '' },
      } as unknown as ChangeEvent<HTMLInputElement>);
    });
    expect(feedOcrPorts.captureFeedTagWithPreCompressionOcr).not.toHaveBeenCalled();

    feedOcrPorts.captureFeedTagWithPreCompressionOcr.mockRejectedValueOnce(new Error('blurry tag'));
    await act(async () => {
      await result.current.handleTagPhotoSelected({
        target: { files: [new File(['x'], 'tag.png')], value: '' },
      } as unknown as ChangeEvent<HTMLInputElement>);
    });
    expect(result.current.modalError).toBe('blurry tag');

    feedOcrPorts.captureFeedTagWithPreCompressionOcr.mockResolvedValueOnce({
      parsed: { bestLotNumber: 'LOT-9', millCode: 'M-9', detectedBrand: 'Mill Co' },
      optimizedImage: {
        dataUrl: 'data:image/png;base64,AAAA',
        thumbnailDataUrl: 'data:image/png;base64,BBBB',
        mimeType: 'image/png',
        storedBytes: 10,
      },
      capturedDateIso: '2026-01-03',
      rawText: 'LOT-9',
      confidence: 0.9,
    });
    await act(async () => {
      await result.current.handleTagPhotoSelected({
        target: { files: [new File(['x'], 'tag.png')], value: '' },
      } as unknown as ChangeEvent<HTMLInputElement>);
    });
    expect(result.current.batchDraft.lotNumber).toBe('LOT-9');
    expect(result.current.batchDraft.brand).toBe('Mill Co');
  });

  it('re-seeds the allocation target when the target type changes', () => {
    const { result } = mountFeed();

    act(() => result.current.setAllocTargetType('animal'));
    expect(result.current.allocTargetId).toBe('a1');

    act(() => result.current.setAllocTargetType('general'));
    expect(result.current.allocTargetId).toBe('');
  });
});

const fileOf = (name: string, size: number): File => {
  const file = new File(['abc'], name);
  Object.defineProperty(file, 'size', { value: size });
  return file;
};

function mountImporter(over: Partial<ExternalImporterPanelProps> = {}) {
  const props = makeImporterProps(over);
  return { props, ...renderHook(() => useExternalImporterBindings(props)) };
}

describe('useExternalImporterBindings — staging, diagnostics and commit', () => {
  it('ignores an empty pick and refuses too many or oversized files', async () => {
    const { result } = mountImporter();

    await act(async () => {
      await result.current.handleStageFiles(null);
    });
    expect(result.current.stagedArchives).toEqual([]);

    const many = Array.from({ length: 30 }, (_, i) => fileOf(`f${i}.csv`, 10));
    await act(async () => {
      await result.current.handleStageFiles(many as unknown as FileList);
    });
    expect(result.current.parseError).toContain('up to');

    sanitize.validateUploadFileSize.mockReturnValueOnce({ ok: false, error: 'too large' });
    await act(async () => {
      await result.current.handleStageFiles([fileOf('big.zip', 10)] as unknown as FileList);
    });
    expect(result.current.parseError).toBe('too large');
  });

  it('stages a file, replaces a duplicate name and clears the OCR preview', async () => {
    const onClearExternalOcrPreview = vi.fn();
    const { result } = mountImporter({ onClearExternalOcrPreview });
    await act(async () => {
      await result.current.handleStageFiles([fileOf('herd.csv', 10)] as unknown as FileList);
    });
    expect(result.current.stagedArchives).toHaveLength(1);
    expect(onClearExternalOcrPreview).toHaveBeenCalled();

    await act(async () => {
      await result.current.handleStageFiles([fileOf('herd.csv', 20)] as unknown as FileList);
    });
    expect(result.current.stagedArchives).toHaveLength(1);
    expect(result.current.stagedArchives[0].bytes.byteLength).toBe(3);
  });

  it('shows the parser answer and its failure', async () => {
    ports.parseExternalImportOffThread.mockResolvedValueOnce(importPreview);
    const { result } = mountImporter();

    await act(async () => {
      await result.current.handleStageFiles([fileOf('herd.csv', 10)] as unknown as FileList);
    });
    await waitFor(() => expect(result.current.archivePreview).toBe(importPreview));

    ports.parseExternalImportOffThread.mockRejectedValueOnce(new Error('unreadable archive'));
    await act(async () => {
      await result.current.handleStageFiles([fileOf('other.csv', 10)] as unknown as FileList);
    });
    // IMP-620: the worker's own words are replaced by the app's sentence, file named.
    await waitFor(() =>
      expect(result.current.previewParseError).toBe(
        'Could not read "other.csv" as a spreadsheet: no readable table or JSON pedigree was found. Open it in a spreadsheet app to check it saves as CSV, then try again.'
      )
    );
    expect(result.current.previewParseError).not.toContain('unreadable archive');
  });

  it('copies the diagnostic report and falls back to manual copy', async () => {
    const { result } = mountImporter({
      externalOcrPreview: { key: 'k', preview: importPreview },
    });

    ports.copyTextWithFallback.mockResolvedValueOnce('unsupported' as never);
    await act(async () => {
      await result.current.handleCopyDiagnostic();
    });
    expect(result.current.manualCopyDiagnostic).toBe(true);

    ports.copyTextWithFallback.mockResolvedValueOnce('clipboard' as never);
    await act(async () => {
      await result.current.handleCopyDiagnostic();
    });
    expect(result.current.copiedReport).toBe(true);
  });

  it('downloads the starter template and reports a failed download', async () => {
    const { result } = mountImporter();

    await act(async () => {
      await result.current.handleDownloadStarterCsvTemplate();
    });
    expect(result.current.templateNotice).toContain('Downloaded');

    ports.downloadTextFile.mockRejectedValueOnce(new Error('no disk'));
    await act(async () => {
      await result.current.handleDownloadStarterCsvTemplate();
    });
    expect(result.current.parseError).toBe(
      'Could not save the starter spreadsheet to this device. Try the download again.'
    );
    expect(result.current.parseError).not.toContain('no disk');
  });

  it('records a column override, an ignore and a reset to the auto match', () => {
    const { result } = mountImporter();

    act(() => result.current.handleCsvColumnSelectionChange('herd.csv', 'Tag', 'tattoo', 'name'));
    expect(Object.values(result.current.csvColumnMapping)).toContain('name');

    act(() => result.current.handleCsvColumnSelectionChange('herd.csv', 'Tag', 'tattoo', ''));
    expect(Object.values(result.current.csvColumnMapping)).toContain('__ignore__');

    act(() => result.current.handleCsvColumnSelectionChange('herd.csv', 'Tag', 'tattoo', 'tattoo'));
    expect(result.current.csvColumnMapping).toEqual({});
  });

  it('commits a preview through the importer port', async () => {
    const onCommitImport = vi.fn(async () => undefined);
    const { result } = mountImporter({
      onCommitImport,
      externalOcrPreview: { key: 'k', preview: importPreview },
    });

    await act(async () => {
      await result.current.commitImportPreview();
    });

    expect(onCommitImport).toHaveBeenCalledWith(importPreview, [], {});
    expect(result.current.isImporting).toBe(false);
  });
});

describe('usePedigreeScreenBindings — the guards the screen suites cannot reach', () => {
  // Mounted per test through `mountPedigree` below, for the same stable-props reason as the others.

  const snapshot = makeCompactSampleSnapshot();
  const herd = snapshot.animals;
  const subject = herd[0];

  const mountPedigree = (over: Partial<PedigreeScreenProps> = {}) => {
    const props = makePedigreeProps({
      activeData: activeDataFrom(snapshot, 'Rabbit'),
      allAnimals: herd,
      speciesProfiles: snapshot.speciesProfiles,
      settings: snapshot.settings,
      selectedSubjectId: subject?.id ?? null,
      ...over,
    });
    return { props, ...renderHook(() => usePedigreeScreenBindings(props)) };
  };

  it('ignores a keyboard pan with no viewport attached', () => {
    const { result } = mountPedigree();

    expect(() =>
      result.current.handleViewportKeyDown({ key: 'ArrowRight', preventDefault: vi.fn() } as never)
    ).not.toThrow();
  });

  it('ignores a history jump below the first entry', () => {
    const { result, props } = mountPedigree();

    act(() => result.current.handleJumpToHistoryIndex(-1));

    expect(props.onSelectSubject).not.toHaveBeenCalled();
  });

  it('draws no tree and opens no print modal without a subject', async () => {
    const empty = makeEmptySnapshot();
    const { result } = mountPedigree({
      activeData: activeDataFrom(empty, 'Rabbit'),
      allAnimals: [],
      selectedSubjectId: null,
    });

    expect(result.current.nodeCoords.size).toBe(0);
    expect(result.current.connectorPaths).toEqual([]);
    await act(async () => {
      await result.current.handleOpenPrintModal();
    });
    expect(result.current.showPrintModal).toBe(false);
  });

  it('clears a pending wheel settle timer when the hook unmounts', () => {
    vi.useFakeTimers();
    const { result, unmount } = mountPedigree();
    const viewport = document.createElement('div');
    Object.defineProperty(viewport, 'clientWidth', { configurable: true, value: 480 });
    Object.defineProperty(viewport, 'clientHeight', { configurable: true, value: 320 });
    result.current.viewportRef.current = viewport;

    act(() => result.current.applyZoomCentered(1.4, 10, 10, true));
    const clearSpy = vi.spyOn(window, 'clearTimeout');
    unmount();

    expect(clearSpy).toHaveBeenCalled();
  });
});
