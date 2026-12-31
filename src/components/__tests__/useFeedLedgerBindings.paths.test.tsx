// @vitest-environment jsdom
/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * Feed ledger bindings paths: dialog close handlers, animal allocation target effect, the OCR
 * progress callback, and every allocation validation branch (missing batch, cage, litter and
 * animal) plus the animal target label.
 */

import { act, cleanup, fireEvent, render, renderHook, screen, waitFor } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import type { ChangeEvent, FormEvent } from 'react';
import { useFeedLedgerBindings } from '../feed-ledger/useFeedLedgerBindings';
import { PedigreeHostUiBridge } from '../PedigreeHostUiBridge';
import {
  makeAnimal,
  makeEmptySnapshot,
  makeSettings,
  makeSpeciesProfile,
} from '../../domain/__tests__/testFixtures';
import type { FeedBatch } from '../../domain/models';
import type { ActiveSpeciesData } from '../../hooks/workspaceStore/storeFacades';
import { activeDataFrom } from './activeSpeciesDataFixture';
import {
  captureFeedTagWithPreCompressionOcr,
  type FeedTagCaptureResult,
} from '../../app/ports/feedTagOcr';

vi.mock('../../app/ports/feedTagOcr', () => ({
  captureFeedTagWithPreCompressionOcr: vi.fn(),
}));

const TS = '2026-01-15T12:00:00.000Z';

function makeBatch(): FeedBatch {
  return {
    id: 'b1',
    species: 'Rabbit',
    brand: 'Purina',
    productName: 'Show Hutch',
    lotNumber: 'L1',
    millCode: 'P1',
    manufactureDateIso: '2026-01-01',
    purchaseDateIso: '2026-01-02',
    bagCount: 2,
    bagWeightValue: 25,
    bagWeightUnit: 'lbs',
    totalQuantity: 50,
    remainingQuantity: 40,
    lowStockThreshold: 5,
    totalCostCents: 2000,
    supplierName: '',
    notes: '',
    createdAt: TS,
    updatedAt: TS,
  };
}

function makeData(animals = [makeAnimal('a1', { name: 'Willow', species: 'Rabbit', tattoo: '' })]) {
  const settings = makeSettings();
  const speciesProfile = makeSpeciesProfile('Rabbit');
  const snapshot = makeEmptySnapshot({ settings, speciesProfiles: [speciesProfile], animals });
  const activeData: ActiveSpeciesData = activeDataFrom(snapshot, speciesProfile.name);
  return { settings, speciesProfile, activeData, snapshot };
}

function makeProps(overrides: { batch?: FeedBatch | null; animals?: ReturnType<typeof makeAnimal>[] } = {}) {
  const { settings, activeData, snapshot } = makeData(overrides.animals);
  const batch = overrides.batch === undefined ? makeBatch() : overrides.batch;
  const data: ActiveSpeciesData = {
    ...activeData,
    feedBatches: batch ? [batch] : [],
    feedAllocations: [],
  };
  const onSaveFeedBatch = vi.fn(async () => true);
  const onLogFeedAllocation = vi.fn(async () => true);
  return {
    snapshot,
    activeData: data,
    settings,
    onBackToHub: vi.fn(),
    onOpenAnimal: vi.fn(),
    onSaveFeedBatch,
    onDeleteFeedBatch: vi.fn(),
    onLogFeedAllocation,
    onDeleteFeedAllocation: vi.fn(),
    onRunBiosecurityPurge: vi.fn(async () => ({ purgedCount: 0, reclaimedBytes: 0 })),
    onUpdateSettings: vi.fn(),
    onLoadFullTagPhoto: vi.fn(async () => null),
    captureFeedTagWithPreCompressionOcr: captureFeedTagWithPreCompressionOcr as any,
  };
}

const capture: FeedTagCaptureResult = {
  status: 'detected',
  engine: 'native-text-detector',
  rawText: 'LOT-123',
  confidence: 80,
  parsed: {
    lotCandidates: ['LOT-123'],
    bestLotNumber: 'LOT-123',
    millCode: 'M9',
    manufactureDateIso: '',
    detectedBrand: 'Brand X',
    sanitizedRawText: 'LOT-123',
  },
  optimizedImage: {
    originalFileName: 'tag.png',
    mimeType: 'image/png',
    width: 10,
    height: 10,
    originalBytes: 100,
    storedBytes: 50,
    savingsPercent: 50,
    thumbnailDataUrl: 'data:image/png;base64,AAA',
    dataUrl: 'data:image/png;base64,BBB',
  },
  capturedDateIso: '2026-02-01',
};

afterEach(() => {
  cleanup();
  vi.mocked(captureFeedTagWithPreCompressionOcr).mockReset();
  vi.restoreAllMocks();
});

describe('useFeedLedgerBindings paths', () => {
  it('closes the batch and lightbox dialogs from Escape', () => {
    const props = makeProps();
    const { result } = renderHook(() => useFeedLedgerBindings(props), { wrapper: ({ children }: any) => <PedigreeHostUiBridge>{children}</PedigreeHostUiBridge> });
    const batchProbe = render(
      <div ref={result.current.batchDialogRef} role="dialog" aria-modal="true" />
    );
    act(() => result.current.openNewBatchModal());
    expect(result.current.batchModalOpen).toBe(true);
    fireEvent.keyDown(document, { key: 'Escape' });
    expect(result.current.batchModalOpen).toBe(false);
    batchProbe.unmount();

    const lightboxProbe = render(
      <div ref={result.current.lightboxDialogRef} role="dialog" aria-modal="true" />
    );
    act(() => result.current.setLightboxBatch(props.activeData.feedBatches[0]));
    expect(result.current.lightboxBatch).not.toBeNull();
    fireEvent.keyDown(document, { key: 'Escape' });
    expect(result.current.lightboxBatch).toBeNull();
    lightboxProbe.unmount();
  });

  it('defaults the allocation target for an animal and submits an animal allocation', async () => {
    const props = makeProps();
    const { result } = renderHook(() => useFeedLedgerBindings(props), { wrapper: ({ children }: any) => <PedigreeHostUiBridge>{children}</PedigreeHostUiBridge> });
    act(() => result.current.setAllocTargetType('animal'));
    expect(result.current.allocTargetId).toBe('a1');

    act(() => result.current.setAllocQty('5'));
    await act(async () => {
      await result.current.handleSubmitAllocation({ preventDefault: vi.fn() } as unknown as FormEvent);
    });
    await waitFor(() => expect(props.onLogFeedAllocation).toHaveBeenCalledTimes(1));
    expect(props.onLogFeedAllocation).toHaveBeenCalledWith(
      expect.objectContaining({ targetType: 'animal', targetId: 'a1', targetLabel: 'Willow' }),
      { syncLinkedCageFeed: false }
    );
  });

  it('explains each missing allocation target and missing batch', async () => {
    const props = makeProps();
    const { result } = renderHook(() => useFeedLedgerBindings(props), { wrapper: ({ children }: any) => <PedigreeHostUiBridge>{children}</PedigreeHostUiBridge> });
    const submit = (handler: typeof result.current.handleSubmitAllocation) =>
      handler({ preventDefault: vi.fn() } as unknown as FormEvent);
    act(() => result.current.setAllocQty('5'));

    act(() => result.current.setAllocTargetType('cage'));
    await act(async () => {
      await submit(result.current.handleSubmitAllocation);
    });
    await waitFor(() =>
      expect(result.current.allocFeedback).toBe('Choose a target or switch target type to Whole Facility.')
    );

    act(() => result.current.setAllocTargetType('litter'));
    await act(async () => {
      await submit(result.current.handleSubmitAllocation);
    });
    await waitFor(() => expect(result.current.allocFeedback).toBe('Choose an active breeding / litter record.'));

    const noAnimalProps = makeProps({ animals: [] });
    const noAnimal = renderHook(() => useFeedLedgerBindings(noAnimalProps), { wrapper: ({ children }: any) => <PedigreeHostUiBridge>{children}</PedigreeHostUiBridge> });
    act(() => noAnimal.result.current.setAllocTargetType('animal'));
    act(() => noAnimal.result.current.setAllocQty('5'));
    await act(async () => {
      await noAnimal.result.current.handleSubmitAllocation({ preventDefault: vi.fn() } as unknown as FormEvent);
    });
    await waitFor(() =>
      expect(noAnimal.result.current.allocFeedback).toBe('Choose an animal record.')
    );

    const noBatchProps = makeProps({ batch: null });
    const noBatch = renderHook(() => useFeedLedgerBindings(noBatchProps), { wrapper: ({ children }: any) => <PedigreeHostUiBridge>{children}</PedigreeHostUiBridge> });
    act(() => noBatch.result.current.setAllocQty('5'));
    await act(async () => {
      await noBatch.result.current.handleSubmitAllocation({ preventDefault: vi.fn() } as unknown as FormEvent);
    });
    await waitFor(() =>
      expect(noBatch.result.current.allocFeedback).toBe('Select a feed batch first.')
    );
  });

  it('applies OCR progress and the parsed capture through a tag photo event', async () => {
    const onProgressSeen: Array<string | undefined> = [];
    vi.mocked(captureFeedTagWithPreCompressionOcr).mockImplementation(async (_file, onProgress) => {
      onProgress?.('Scanning tag', 20);
      onProgress?.('Reading text', 0);
      onProgressSeen.push('done');
      return capture;
    });
    const props = makeProps();
    const { result } = renderHook(() => useFeedLedgerBindings(props), { wrapper: ({ children }: any) => <PedigreeHostUiBridge>{children}</PedigreeHostUiBridge> });
    act(() => result.current.openNewBatchModal());
    const file = new File(['tag'], 'tag.png', { type: 'image/png' });
    const input = document.createElement('input');
    input.type = 'file';
    Object.defineProperty(input, 'files', { configurable: true, value: [file] });
    const event = {
      target: input,
    } as unknown as ChangeEvent<HTMLInputElement>;

    await act(async () => {
      await result.current.handleTagPhotoSelected(event);
    });

    expect(onProgressSeen).toEqual(['done']);
    expect(result.current.ocrResult?.rawText).toBe('LOT-123');
    expect(result.current.batchDraft.lotNumber).toBe('LOT-123');
    expect(result.current.ocrProgress.busy).toBe(false);
    expect(screen.queryByRole('alert')).toBeNull();
  });

  it('guards an empty tag photo event', async () => {
    const props = makeProps();
    const { result } = renderHook(() => useFeedLedgerBindings(props), { wrapper: ({ children }: any) => <PedigreeHostUiBridge>{children}</PedigreeHostUiBridge> });
    const input = document.createElement('input');
    const event = { target: input } as unknown as ChangeEvent<HTMLInputElement>;
    await act(async () => {
      await result.current.handleTagPhotoSelected(event);
    });
    expect(result.current.ocrResult).toBeNull();
  });
});
