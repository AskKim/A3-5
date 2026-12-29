// @vitest-environment jsdom
import { cleanup, renderHook } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import type { WorkspaceSnapshot } from '../../domain/models';
import { BoundedPhotoDataCache } from '../../storage/photoHydration';
import type { StorageAdapter } from '../../storage/storageAdapter';
import {
  loadAnimalPhotoDataUrlsBatchWith,
  loadFeedBatchTagPhotoDataUrlWith,
  loadLedgerEntryReceiptPhotoDataUrlWith,
  usePhotoCache,
} from '../workspaceStore/usePhotoCache';

afterEach(cleanup);

const snapshot = {
  animalPhotos: [
    { id: 'p1', dataUrl: 'data:inline-1' },
    { id: 'p2', thumbnailDataUrl: 'data:thumb-2' },
  ],
  feedBatches: [{ id: 'b1', tagPhotoDataUrl: 'data:tag-1' }],
  ledgerEntries: [{ id: 'l1', receiptPhotoDataUrl: 'data:receipt-1' }],
} as unknown as WorkspaceSnapshot;

describe('usePhotoCache paths', () => {
  it('reads inline batch photos, then falls back to thumbnails, with or without a cache', async () => {
    const cache = new BoundedPhotoDataCache(8, 1 << 20);
    const adapterRef = { current: null };
    const snapshotRef = { current: snapshot };

    const cached = await loadAnimalPhotoDataUrlsBatchWith(cache, adapterRef, snapshotRef, ['p1']);
    expect(cached).toEqual({ p1: 'data:inline-1' });
    expect(cache.get('p1')).toBe('data:inline-1');

    const thumb = await loadAnimalPhotoDataUrlsBatchWith(cache, adapterRef, snapshotRef, ['p2', 'p1']);
    expect(thumb).toEqual({ p1: 'data:inline-1', p2: 'data:thumb-2' });

    const noCache = await loadAnimalPhotoDataUrlsBatchWith(
      null,
      { current: { loadAnimalPhotoDataUrlsBatch: vi.fn(async () => ({})) } as unknown as StorageAdapter },
      snapshotRef,
      ['p1', 'p9']
    );
    expect(noCache).toEqual({ p1: 'data:inline-1' });

    const noAdapter = await loadAnimalPhotoDataUrlsBatchWith(null, adapterRef, snapshotRef, ['p2']);
    expect(noAdapter).toEqual({ p2: 'data:thumb-2' });
  });

  it('reads feed and ledger inline photos through the cache', async () => {
    const cache = new BoundedPhotoDataCache(8, 1 << 20);
    const snapshotRef = { current: snapshot };

    expect(
      await loadFeedBatchTagPhotoDataUrlWith(cache, { current: null }, snapshotRef, 'b1')
    ).toBe('data:tag-1');
    expect(cache.get('feed-tag:b1')).toBe('data:tag-1');

    expect(
      await loadLedgerEntryReceiptPhotoDataUrlWith(cache, { current: null }, snapshotRef, 'l1')
    ).toBe('data:receipt-1');
    expect(cache.get('ledger-receipt:l1')).toBe('data:receipt-1');
  });

  it('returns null for empty ids and missing snapshot entries', async () => {
    expect(
      await loadFeedBatchTagPhotoDataUrlWith(null, { current: null }, { current: snapshot }, '')
    ).toBeNull();
    expect(
      await loadFeedBatchTagPhotoDataUrlWith(null, { current: null }, { current: snapshot }, 'nope')
    ).toBeNull();
    expect(
      await loadLedgerEntryReceiptPhotoDataUrlWith(
        null,
        { current: null },
        { current: snapshot },
        ''
      )
    ).toBeNull();
    expect(
      await loadLedgerEntryReceiptPhotoDataUrlWith(
        null,
        { current: null },
        { current: snapshot },
        'nope'
      )
    ).toBeNull();
  });

  it('creates a budgeted cache and exposes all loaders from the hook', async () => {
    const adapterRef = {
      current: {
        loadAnimalPhotoDataUrl: vi.fn(async () => null),
        loadAnimalPhotoDataUrlsBatch: vi.fn(async () => ({})),
        loadFeedBatchTagPhotoDataUrl: vi.fn(async () => 'data:adapter-tag'),
        loadLedgerEntryReceiptPhotoDataUrl: vi.fn(async () => 'data:adapter-receipt'),
      } as unknown as StorageAdapter,
    };
    const snapshotRef = { current: snapshot };
    const { result } = renderHook(() =>
      usePhotoCache({ adapterRef, snapshotRef, snapshot })
    );

    expect(result.current.photoCacheRef.current.get('p1')).toBeUndefined();
    expect(await result.current.loadAnimalPhotoDataUrl('p1')).toBe('data:inline-1');
    expect(await result.current.loadAnimalPhotoDataUrlsBatch(['p2', 'p3'])).toEqual({
      p2: 'data:thumb-2',
    });
    expect(await result.current.loadFeedBatchTagPhotoDataUrl('b1')).toBe('data:tag-1');
    expect(await result.current.loadLedgerEntryReceiptPhotoDataUrl('l1')).toBe('data:receipt-1');
    expect(await result.current.loadFeedBatchTagPhotoDataUrl('b2')).toBe('data:adapter-tag');
    expect(await result.current.loadLedgerEntryReceiptPhotoDataUrl('l2')).toBe(
      'data:adapter-receipt'
    );
  });
});
