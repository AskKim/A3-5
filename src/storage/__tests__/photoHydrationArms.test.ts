/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * Coverage arms for `src/storage/photoHydration.ts`. The module under test is never mocked: the
 * stand-ins are the snapshot fixtures and the fetch callbacks at its edges.
 */
import { describe, expect, it, vi } from 'vitest';
import {
  buildEmptyShellSnapshot,
  type AnimalPhoto,
  type FeedBatch,
  type LedgerEntry,
  type WorkspaceSnapshot,
} from '../../domain/models';
import {
  BoundedPhotoDataCache,
  capSnapshotThumbnails,
  compactSnapshotThumbnail,
  DEFAULT_SNAPSHOT_THUMBNAIL_BUDGET_CHARS,
  hydrateSnapshotWithPhotoDataUrls,
  measureSnapshotThumbnailChars,
  stripPhotoDataUrlsFromSnapshot,
} from '../photoHydration';

function makePhoto(overrides: Partial<AnimalPhoto> = {}): AnimalPhoto {
  return {
    id: 'photo-1',
    species: 'Rabbit',
    animalId: 'animal-1',
    isPrimary: true,
    sortOrder: 0,
    caption: '',
    originalFileName: 'photo.webp',
    mimeType: 'image/webp',
    width: 64,
    height: 64,
    originalBytes: 100,
    storedBytes: 50,
    thumbnailDataUrl: 't'.repeat(10),
    dataUrl: '',
    createdAt: '2026-12-02T00:00:00.000Z',
    updatedAt: '2026-12-02T00:00:00.000Z',
    ...overrides,
  };
}

function makeFeedBatch(overrides: Partial<FeedBatch> = {}): FeedBatch {
  return {
    id: 'feed-1',
    species: 'Rabbit',
    brand: 'Brand',
    productName: 'Product',
    lotNumber: 'LOT',
    millCode: 'M1',
    manufactureDateIso: '',
    purchaseDateIso: '2026-01-01',
    bagCount: 1,
    bagWeightValue: 50,
    bagWeightUnit: 'lbs',
    totalQuantity: 50,
    remainingQuantity: 40,
    lowStockThreshold: 10,
    supplierName: 'Co-op',
    notes: '',
    tagPhotoThumbnailDataUrl: 'f'.repeat(10),
    createdAt: '2026-01-01T00:00:00.000Z',
    updatedAt: '2026-01-01T00:00:00.000Z',
    ...overrides,
  };
}

function makeLedgerEntry(overrides: Partial<LedgerEntry> = {}): LedgerEntry {
  return {
    id: 'ledger-1',
    species: 'Rabbit',
    dateIso: '2026-01-01',
    entryType: 'expense',
    category: 'feed',
    amountCents: 100,
    title: 'Feed',
    vendorOrParty: 'Co-op',
    receiptPhotoThumbnailDataUrl: 'l'.repeat(10),
    notes: '',
    createdAt: '2026-01-01T00:00:00.000Z',
    updatedAt: '2026-01-01T00:00:00.000Z',
    ...overrides,
  };
}

function makeSnapshot(overrides: Partial<WorkspaceSnapshot> = {}): WorkspaceSnapshot {
  return {
    ...buildEmptyShellSnapshot(),
    animalPhotos: [],
    feedBatches: [],
    ledgerEntries: [],
    ...overrides,
  };
}

function withoutField<T extends object>(value: T, field: keyof T): T {
  const copy = { ...value };
  delete copy[field];
  return copy;
}

describe('compactSnapshotThumbnail fallback and cap arms', () => {
  it('keeps a preferred preview under the cap and rejects one over the cap', () => {
    expect(compactSnapshotThumbnail('small', 'fallback')).toBe('small');
    expect(compactSnapshotThumbnail('x'.repeat(48 * 1024 + 1), 'fallback')).toBe('');
  });

  it('uses the fallback when the preferred preview is absent and refuses a missing or over-cap fallback', () => {
    expect(compactSnapshotThumbnail(undefined, undefined)).toBe('');
    expect(compactSnapshotThumbnail('', '')).toBe('');
    expect(compactSnapshotThumbnail(undefined, 'fallback')).toBe('fallback');
    expect(compactSnapshotThumbnail(undefined, 'x'.repeat(48 * 1024 + 1))).toBe('');
  });
});

describe('capSnapshotThumbnails budget normalization and water-filling arms', () => {
  it('falls back to the default budget for a nonsense budget and floors a fractional one', () => {
    const snapshot = makeSnapshot({ animalPhotos: [makePhoto()] });
    expect(capSnapshotThumbnails(snapshot, Number.NaN)).toBe(snapshot);
    expect(capSnapshotThumbnails(snapshot, Number.POSITIVE_INFINITY)).toBe(snapshot);
    expect(capSnapshotThumbnails(snapshot, -1)).toBe(snapshot);
    expect(capSnapshotThumbnails(snapshot, 10.9)).toBe(snapshot);
    expect(capSnapshotThumbnails(snapshot)).toBe(snapshot);
    expect(DEFAULT_SNAPSHOT_THUMBNAIL_BUDGET_CHARS).toBeGreaterThan(0);
  });

  it('splits a remainder unevenly across active lists and trims each list', () => {
    const snapshot = makeSnapshot({
      animalPhotos: [makePhoto({ thumbnailDataUrl: 'p'.repeat(20) })],
      feedBatches: [makeFeedBatch({ tagPhotoThumbnailDataUrl: 'f'.repeat(20) })],
    });
    const capped = capSnapshotThumbnails(snapshot, 21);
    expect(capped.animalPhotos?.[0].thumbnailDataUrl).toBe('');
    expect(capped.feedBatches?.[0].tagPhotoThumbnailDataUrl).toBe('');
  });

  it('drops only feed previews while the photo preview stays and keeps feed entries with no preview untouched', () => {
    const snapshot = makeSnapshot({
      animalPhotos: [makePhoto({ thumbnailDataUrl: 'p'.repeat(5) })],
      feedBatches: [
        makeFeedBatch({ id: 'feed-blank', tagPhotoThumbnailDataUrl: undefined }),
        makeFeedBatch({ id: 'feed-heavy', tagPhotoThumbnailDataUrl: 'f'.repeat(100) }),
      ],
    });
    const capped = capSnapshotThumbnails(snapshot, 10);
    expect(capped.animalPhotos?.[0].thumbnailDataUrl).toBe('p'.repeat(5));
    expect(capped.feedBatches?.[0].tagPhotoThumbnailDataUrl).toBeUndefined();
    expect(capped.feedBatches?.[1].tagPhotoThumbnailDataUrl).toBe('');
  });

  it('drops only ledger previews when the feed list fits its share', () => {
    const snapshot = makeSnapshot({
      feedBatches: [makeFeedBatch({ tagPhotoThumbnailDataUrl: 'f'.repeat(5) })],
      ledgerEntries: [
        makeLedgerEntry({ id: 'ledger-blank', receiptPhotoThumbnailDataUrl: undefined }),
        makeLedgerEntry({ id: 'ledger-heavy', receiptPhotoThumbnailDataUrl: 'l'.repeat(100) }),
      ],
    });
    const capped = capSnapshotThumbnails(snapshot, 10);
    expect(capped.feedBatches?.[0].tagPhotoThumbnailDataUrl).toBe('f'.repeat(5));
    expect(capped.ledgerEntries?.[0].receiptPhotoThumbnailDataUrl).toBeUndefined();
    expect(capped.ledgerEntries?.[1].receiptPhotoThumbnailDataUrl).toBe('');
  });

  it('caps a snapshot whose photo and feed lists are absent, and one whose ledger list is absent', () => {
    const ledgerOnly = makeSnapshot({
      ledgerEntries: [
        makeLedgerEntry({ receiptPhotoThumbnailDataUrl: 'l'.repeat(20) }),
      ],
    });
    const noPhotoOrFeed = withoutField(withoutField(ledgerOnly, 'animalPhotos'), 'feedBatches');
    const cappedLedger = capSnapshotThumbnails(noPhotoOrFeed, 10);
    expect(cappedLedger.ledgerEntries?.[0].receiptPhotoThumbnailDataUrl).toBe('');

    const photoOnly = makeSnapshot({
      animalPhotos: [makePhoto({ thumbnailDataUrl: 'p'.repeat(20) })],
    });
    delete photoOnly.ledgerEntries;
    const cappedPhoto = capSnapshotThumbnails(photoOnly, 10);
    expect(cappedPhoto.animalPhotos?.[0].thumbnailDataUrl).toBe('');
  });

  it('counts rows with no preview as zero when a snapshot is over budget', () => {
    const snapshot = makeSnapshot({
      animalPhotos: [
        makePhoto({ thumbnailDataUrl: undefined as unknown as string }),
        makePhoto({ id: 'photo-heavy', thumbnailDataUrl: 'p'.repeat(20) }),
      ],
      feedBatches: [
        makeFeedBatch({ id: 'feed-blank', tagPhotoThumbnailDataUrl: undefined }),
        makeFeedBatch({ id: 'feed-heavy', tagPhotoThumbnailDataUrl: 'f'.repeat(20) }),
      ],
      ledgerEntries: [
        makeLedgerEntry({ id: 'ledger-blank', receiptPhotoThumbnailDataUrl: undefined }),
        makeLedgerEntry({ id: 'ledger-heavy', receiptPhotoThumbnailDataUrl: 'l'.repeat(20) }),
      ],
    });
    const capped = capSnapshotThumbnails(snapshot, 10);
    expect(capped.animalPhotos?.[1].thumbnailDataUrl).toBe('');
    expect(capped.feedBatches?.[1].tagPhotoThumbnailDataUrl).toBe('');
    expect(capped.ledgerEntries?.[1].receiptPhotoThumbnailDataUrl).toBe('');
  });
});

describe('measureSnapshotThumbnailChars optional collection and preview arms', () => {
  it('reads absent media lists and missing previews as zero', () => {
    const sparse = makeSnapshot({
      animalPhotos: [makePhoto({ thumbnailDataUrl: undefined as unknown as string })],
      feedBatches: [makeFeedBatch({ tagPhotoThumbnailDataUrl: undefined })],
      ledgerEntries: [makeLedgerEntry({ receiptPhotoThumbnailDataUrl: undefined })],
    });
    expect(measureSnapshotThumbnailChars(sparse)).toBe(0);

    const noLists = withoutField(withoutField(sparse, 'animalPhotos'), 'feedBatches');
    delete noLists.ledgerEntries;
    expect(measureSnapshotThumbnailChars(noLists)).toBe(0);
  });
});

describe('stripPhotoDataUrlsFromSnapshot optional list and mixed-row arms', () => {
  it('strips a ledger receipt when animalPhotos and feedBatches are absent, leaving rows without a receipt alone', () => {
    const base = makeSnapshot({
      ledgerEntries: [
        makeLedgerEntry({ id: 'ledger-full', receiptPhotoDataUrl: 'full', receiptPhotoThumbnailDataUrl: '' }),
        makeLedgerEntry({ id: 'ledger-empty', receiptPhotoDataUrl: undefined }),
      ],
    });
    const sparse = withoutField(withoutField(base, 'animalPhotos'), 'feedBatches');
    const stripped = stripPhotoDataUrlsFromSnapshot(sparse);
    expect(stripped.ledgerEntries?.[0].receiptPhotoDataUrl).toBeUndefined();
    expect(stripped.ledgerEntries?.[0].receiptPhotoThumbnailDataUrl).toBe('full');
    expect(stripped.ledgerEntries?.[1].receiptPhotoDataUrl).toBeUndefined();
  });

  it('leaves feed and ledger rows without a full-resolution payload unchanged beside a stripped row', () => {
    const snapshot = makeSnapshot({
      feedBatches: [
        makeFeedBatch({ id: 'feed-none', tagPhotoDataUrl: undefined }),
        makeFeedBatch({ id: 'feed-full', tagPhotoDataUrl: 'feed-full', tagPhotoThumbnailDataUrl: '' }),
      ],
      ledgerEntries: [
        makeLedgerEntry({ id: 'ledger-none', receiptPhotoDataUrl: undefined }),
        makeLedgerEntry({ id: 'ledger-full', receiptPhotoDataUrl: 'ledger-full', receiptPhotoThumbnailDataUrl: '' }),
      ],
    });
    const stripped = stripPhotoDataUrlsFromSnapshot(snapshot);
    expect(stripped.feedBatches?.[0].tagPhotoDataUrl).toBeUndefined();
    expect(stripped.feedBatches?.[1].tagPhotoDataUrl).toBeUndefined();
    expect(stripped.feedBatches?.[1].tagPhotoThumbnailDataUrl).toBe('feed-full');
    expect(stripped.ledgerEntries?.[0].receiptPhotoDataUrl).toBeUndefined();
    expect(stripped.ledgerEntries?.[1].receiptPhotoDataUrl).toBeUndefined();
    expect(stripped.ledgerEntries?.[1].receiptPhotoThumbnailDataUrl).toBe('ledger-full');
  });
});

describe('hydrateSnapshotWithPhotoDataUrls edge arms', () => {
  it('uses the constrained batch size when asked and falls back to the default batch size without one', async () => {
    const photos = Array.from({ length: 5 }, (_, index) =>
      makePhoto({ id: `p-${index}`, animalId: `a-${index}` })
    );
    const chunks: string[][] = [];
    const constrained = await hydrateSnapshotWithPhotoDataUrls(
      makeSnapshot({ animalPhotos: photos }),
      async (ids) => {
        chunks.push(ids);
        return Object.fromEntries(ids.map((id) => [id, `data:${id}`]));
      },
      undefined,
      undefined,
      { isConstrained: true }
    );
    expect(chunks.map((chunk) => chunk.length)).toEqual([4, 1]);
    expect(constrained.animalPhotos?.every((photo) => photo.dataUrl.startsWith('data:p-'))).toBe(true);

    const defaultChunks: string[][] = [];
    await hydrateSnapshotWithPhotoDataUrls(
      makeSnapshot({ animalPhotos: photos }),
      async (ids) => {
        defaultChunks.push(ids);
        return {};
      }
    );
    expect(defaultChunks.map((chunk) => chunk.length)).toEqual([5]);
  });

  it('returns the snapshot unchanged when there are no photos and no media work', async () => {
    const snapshot = makeSnapshot();
    const fetchBatch = vi.fn(async () => ({}));
    expect(await hydrateSnapshotWithPhotoDataUrls(snapshot, fetchBatch)).toBe(snapshot);

    const missingPhotos = withoutField(snapshot, 'animalPhotos');
    expect(await hydrateSnapshotWithPhotoDataUrls(missingPhotos, fetchBatch)).toBe(missingPhotos);
    expect(fetchBatch).not.toHaveBeenCalled();
  });

  it('skips the photo fetch when every photo is filtered out or already hydrated', async () => {
    const fetchBatch = vi.fn(async () => ({}));
    const filtered = await hydrateSnapshotWithPhotoDataUrls(
      makeSnapshot({ animalPhotos: [makePhoto({ species: 'Rabbit', animalId: 'a-1' })] }),
      fetchBatch,
      'Goat',
      new BoundedPhotoDataCache(4)
    );
    expect(filtered.animalPhotos?.[0].dataUrl).toBe('');
    expect(fetchBatch).not.toHaveBeenCalled();

    const hydratedSnapshot = makeSnapshot({
      animalPhotos: [makePhoto({ dataUrl: 'already-there' })],
    });
    expect(await hydrateSnapshotWithPhotoDataUrls(hydratedSnapshot, fetchBatch)).toBe(
      hydratedSnapshot
    );
    expect(fetchBatch).not.toHaveBeenCalled();
  });

  it('runs feed tag hydration arms: absent callback, empty list, absent list, species skip and skip rules', async () => {
    const fetchBatch = vi.fn(async () => ({}));
    const withFeed = makeSnapshot({
      feedBatches: [makeFeedBatch({ tagPhotoThumbnailDataUrl: 'thumb' })],
    });
    expect(await hydrateSnapshotWithPhotoDataUrls(withFeed, fetchBatch)).toBe(withFeed);

    const emptyFeed = makeSnapshot({ feedBatches: [] });
    const fetchFeedEmpty = vi.fn(async () => ({}));
    expect(
      await hydrateSnapshotWithPhotoDataUrls(emptyFeed, fetchBatch, undefined, undefined, {
        fetchFeedTagBatch: fetchFeedEmpty,
      })
    ).toBe(emptyFeed);
    expect(fetchFeedEmpty).not.toHaveBeenCalled();

    const noFeedList = withoutField(makeSnapshot(), 'feedBatches');
    const fetchFeedAbsent = vi.fn(async () => ({}));
    expect(
      await hydrateSnapshotWithPhotoDataUrls(noFeedList, fetchBatch, undefined, undefined, {
        fetchFeedTagBatch: fetchFeedAbsent,
      })
    ).toBe(noFeedList);
    expect(fetchFeedAbsent).not.toHaveBeenCalled();

    const otherSpecies = makeSnapshot({
      feedBatches: [makeFeedBatch({ species: 'Rabbit', tagPhotoThumbnailDataUrl: 'thumb' })],
    });
    const fetchFeedFiltered = vi.fn(async () => ({}));
    expect(
      await hydrateSnapshotWithPhotoDataUrls(otherSpecies, fetchBatch, 'Goat', undefined, {
        fetchFeedTagBatch: fetchFeedFiltered,
      })
    ).toBe(otherSpecies);
    expect(fetchFeedFiltered).not.toHaveBeenCalled();

    const skipped = makeSnapshot({
      feedBatches: [
        makeFeedBatch({ id: 'full', tagPhotoDataUrl: 'full', tagPhotoThumbnailDataUrl: 'thumb' }),
        makeFeedBatch({ id: 'no-thumb', tagPhotoThumbnailDataUrl: undefined }),
        makeFeedBatch({
          id: 'purged',
          tagPhotoThumbnailDataUrl: 'thumb',
          tagPhotoPurgedAtIso: '2026-01-02T00:00:00.000Z',
        }),
      ],
    });
    const fetchFeedSkipped = vi.fn(async () => ({}));
    expect(
      await hydrateSnapshotWithPhotoDataUrls(skipped, fetchBatch, undefined, undefined, {
        fetchFeedTagBatch: fetchFeedSkipped,
      })
    ).toBe(skipped);
    expect(fetchFeedSkipped).not.toHaveBeenCalled();
  });

  it('keeps feed rows unresolved when the fetch omits ids, and leaves an already-full feed row alone', async () => {
    const snapshot = makeSnapshot({
      feedBatches: [
        makeFeedBatch({ id: 'full', tagPhotoDataUrl: 'full', tagPhotoThumbnailDataUrl: 'thumb' }),
        makeFeedBatch({ id: 'missing', tagPhotoThumbnailDataUrl: 'thumb' }),
      ],
    });
    const fetchFeed = vi.fn(async () => ({}));
    const hydrated = await hydrateSnapshotWithPhotoDataUrls(
      snapshot,
      async () => ({}),
      undefined,
      undefined,
      { fetchFeedTagBatch: fetchFeed }
    );
    expect(fetchFeed).toHaveBeenCalledWith(['missing']);
    expect(hydrated).toBe(snapshot);
    expect(hydrated.feedBatches?.[1].tagPhotoDataUrl).toBeUndefined();
  });

  it('runs ledger receipt hydration arms: absent callback, absent list, species skip, skip rules and unresolved rows', async () => {
    const fetchBatch = vi.fn(async () => ({}));
    const withLedger = makeSnapshot({
      ledgerEntries: [makeLedgerEntry({ receiptPhotoThumbnailDataUrl: 'thumb' })],
    });
    expect(await hydrateSnapshotWithPhotoDataUrls(withLedger, fetchBatch)).toBe(withLedger);

    const noLedgerList = makeSnapshot();
    delete noLedgerList.ledgerEntries;
    const fetchLedgerAbsent = vi.fn(async () => ({}));
    expect(
      await hydrateSnapshotWithPhotoDataUrls(noLedgerList, fetchBatch, undefined, undefined, {
        fetchLedgerReceiptBatch: fetchLedgerAbsent,
      })
    ).toBe(noLedgerList);
    expect(fetchLedgerAbsent).not.toHaveBeenCalled();

    const otherSpecies = makeSnapshot({
      ledgerEntries: [
        makeLedgerEntry({ species: 'Rabbit', receiptPhotoThumbnailDataUrl: 'thumb' }),
      ],
    });
    const fetchLedgerFiltered = vi.fn(async () => ({}));
    expect(
      await hydrateSnapshotWithPhotoDataUrls(otherSpecies, fetchBatch, 'Goat', undefined, {
        fetchLedgerReceiptBatch: fetchLedgerFiltered,
      })
    ).toBe(otherSpecies);
    expect(fetchLedgerFiltered).not.toHaveBeenCalled();

    const skipped = makeSnapshot({
      ledgerEntries: [
        makeLedgerEntry({
          id: 'full',
          receiptPhotoDataUrl: 'full',
          receiptPhotoThumbnailDataUrl: 'thumb',
        }),
        makeLedgerEntry({ id: 'no-thumb', receiptPhotoThumbnailDataUrl: undefined }),
      ],
    });
    const fetchLedgerSkipped = vi.fn(async () => ({}));
    expect(
      await hydrateSnapshotWithPhotoDataUrls(skipped, fetchBatch, undefined, undefined, {
        fetchLedgerReceiptBatch: fetchLedgerSkipped,
      })
    ).toBe(skipped);
    expect(fetchLedgerSkipped).not.toHaveBeenCalled();

    const unresolved = makeSnapshot({
      ledgerEntries: [
        makeLedgerEntry({
          id: 'full',
          receiptPhotoDataUrl: 'full',
          receiptPhotoThumbnailDataUrl: 'thumb',
        }),
        makeLedgerEntry({ id: 'missing', receiptPhotoThumbnailDataUrl: 'thumb' }),
      ],
    });
    const fetchLedger = vi.fn(async () => ({}));
    const hydrated = await hydrateSnapshotWithPhotoDataUrls(
      unresolved,
      fetchBatch,
      undefined,
      undefined,
      { fetchLedgerReceiptBatch: fetchLedger }
    );
    expect(fetchLedger).toHaveBeenCalledWith(['missing']);
    expect(hydrated).toBe(unresolved);
    expect(hydrated.ledgerEntries?.[1].receiptPhotoDataUrl).toBeUndefined();
  });
});
