/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Keeps only small previews in memory, and loads a full photo only when it is actually opened.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Bounded LRU Full-Resolution Photo Cache & On-Demand Snapshot Hydration Helpers.
 *
 * Keeps only lightweight `thumbnailDataUrl` previews inside the long-lived React
 * snapshot state while fetching full-resolution base64 `dataUrl` payloads from SQLite
 * on demand for galleries, lightboxes, formal pedigree prints, binders, and backups.
 *
 * INVARIANT (iOS WebKit Anti-Eviction Boundary):
 * `BoundedPhotoDataCache` is strictly a transient, reconstructible in-memory LRU cache.
 * Zero exclusive user photo data is stored outside the primary SQLite database (which
 * routes through `NativeBridgeStorageAdapter` on iOS `WKWebView`).
 */

import { BoundedStringLruCache, revokeBlobUrlSafe } from '@engine/primitives/boundedCache';
import { getGenericTierStoragePolicy } from '@engine/primitives/deviceCapabilityProfile';
import { WorkspaceSnapshot, isSameSpecies } from '../domain/models';

export const BoundedPhotoDataCache = BoundedStringLruCache;
export type BoundedPhotoDataCache = BoundedStringLruCache;

/**
 * Ceiling for a preview held in the long-lived snapshot, in base64 characters (~36 KB of bytes).
 *
 * A photo without a generated thumbnail must not promote its full-resolution payload into the
 * thumbnail slot: that turns a per-photo preview into a full image retained for the whole session.
 * Anything above this cap is dropped and the existing on-demand loaders fill it from SQLite.
 */
export const MAX_SNAPSHOT_THUMBNAIL_DATA_URL_CHARS = 48 * 1024;

/** Keeps a real preview, and refuses any payload — stored preview or full-resolution image — over the cap. */
export function compactSnapshotThumbnail(
  preferred: string | undefined,
  fallback: string | undefined
): string {
  if (preferred) {
    return preferred.length <= MAX_SNAPSHOT_THUMBNAIL_DATA_URL_CHARS ? preferred : '';
  }
  if (!fallback) return '';
  return fallback.length <= MAX_SNAPSHOT_THUMBNAIL_DATA_URL_CHARS ? fallback : '';
}

/**
 * Total preview budget used when a caller cannot name a device tier: the strictest tier's policy.
 *
 * A per-photo cap is not a memory bound on its own — 400 animals × 48 KiB of previews is still
 * ~19 MB of base64 held for the whole session on a phone whose heap is a few hundred MB. Callers
 * that know the tier (the SQLite load path, the rolling mirror) pass it and get the real budget;
 * the rest get the smallest one, so forgetting to pass a tier can only under-retain, never leak.
 */
export const DEFAULT_SNAPSHOT_THUMBNAIL_BUDGET_CHARS =
  getGenericTierStoragePolicy(1).snapshotThumbnailBudgetChars;

function normalizeThumbnailBudgetChars(budgetChars: number | undefined): number {
  // A caller may legitimately ask for zero previews; only an absent or nonsense number is a typo
  // that should fall back to the policy default rather than silently emptying every gallery.
  if (budgetChars === undefined || !Number.isFinite(budgetChars) || budgetChars < 0) {
    return DEFAULT_SNAPSHOT_THUMBNAIL_BUDGET_CHARS;
  }
  return Math.floor(budgetChars);
}

/**
 * Splits a total preview budget across the media lists that have previews, water-filling from an
 * even share so a list that needs less than its share leaves the surplus to the others.
 *
 * Without this a large herd's animal photos would consume the whole budget and leave the ledger's
 * receipt previews permanently empty on a device that also has receipts to show.
 */
function allocateThumbnailBudgetChars(totals: number[], budgetChars: number): number[] {
  const shares = totals.map(() => 0);
  let active = totals.map((total, index) => index).filter((index) => totals[index] > 0);
  let remaining = budgetChars;
  while (active.length > 0) {
    const even = Math.floor(remaining / active.length);
    const satisfied = active.filter((index) => totals[index] <= even);
    if (satisfied.length === 0) {
      let leftover = remaining - even * active.length;
      for (const index of active) {
        shares[index] = even + (leftover > 0 ? 1 : 0);
        if (leftover > 0) leftover -= 1;
      }
      return shares;
    }
    for (const index of satisfied) {
      shares[index] = totals[index];
      remaining -= totals[index];
    }
    active = active.filter((index) => !satisfied.includes(index));
  }
  return shares;
}

/** Base64 characters of previews a snapshot currently holds, across all three media lists. */
export function measureSnapshotThumbnailChars(snapshot: WorkspaceSnapshot): number {
  let total = 0;
  for (const photo of snapshot.animalPhotos ?? []) total += photo.thumbnailDataUrl?.length ?? 0;
  for (const feed of snapshot.feedBatches ?? []) total += feed.tagPhotoThumbnailDataUrl?.length ?? 0;
  for (const entry of snapshot.ledgerEntries ?? []) {
    total += entry.receiptPhotoThumbnailDataUrl?.length ?? 0;
  }
  return total;
}

/**
 * Blanks every preview the shared budget no longer covers, keeping the ones a
 * keeper is likeliest to see: primary photos first, then the most recently
 * updated, then stored order (batch 11 — stored order alone stripped the
 * herd list's avatars at scale while old gallery previews survived). The
 * list's own order never changes; only which previews survive does.
 */
function trimThumbnailsToBudget<T>(
  items: T[],
  read: (item: T) => string | undefined,
  write: (item: T, next: string) => T,
  priority: (item: T) => readonly [number, string],
  budgetChars: number
): T[] {
  const ranked = items
    .map((item, index) => ({ item, index, value: read(item) }))
    .filter((entry) => !!entry.value)
    .sort((a, b) => {
      const [aTier, aStamp] = priority(a.item);
      const [bTier, bStamp] = priority(b.item);
      return aTier - bTier || bStamp.localeCompare(aStamp) || a.index - b.index;
    });
  const keep = new Set<number>();
  let usedChars = 0;
  for (const entry of ranked) {
    const length = entry.value!.length;
    if (usedChars + length <= budgetChars) {
      usedChars += length;
      keep.add(entry.index);
    }
  }
  if (keep.size === ranked.length) return items;
  return items.map((item, index) =>
    read(item) && !keep.has(index) ? write(item, '') : item
  );
}

/**
 * Caps the total preview memory a snapshot retains, dropping the previews that do not fit.
 *
 * The budget is split fairly across the lists that hold previews (water-filled, so an absent list
 * cannot starve a present one) and each list keeps its most visible previews — primary photos,
 * then recent updates. A dropped preview is not a lost photo: the gallery loads
 * the full payload on demand, and the list avatar falls back to the record's initials.
 */
export function capSnapshotThumbnails(
  snapshot: WorkspaceSnapshot,
  budgetChars: number = DEFAULT_SNAPSHOT_THUMBNAIL_BUDGET_CHARS
): WorkspaceSnapshot {
  const budget = normalizeThumbnailBudgetChars(budgetChars);
  if (measureSnapshotThumbnailChars(snapshot) <= budget) return snapshot;

  const photos = snapshot.animalPhotos ?? [];
  const feedBatches = snapshot.feedBatches ?? [];
  const ledgerEntries = snapshot.ledgerEntries ?? [];
  const totals = [
    photos.reduce((sum, photo) => sum + (photo.thumbnailDataUrl?.length ?? 0), 0),
    feedBatches.reduce((sum, feed) => sum + (feed.tagPhotoThumbnailDataUrl?.length ?? 0), 0),
    ledgerEntries.reduce((sum, entry) => sum + (entry.receiptPhotoThumbnailDataUrl?.length ?? 0), 0),
  ];
  const shares = allocateThumbnailBudgetChars(totals, budget);
  const nextPhotos = trimThumbnailsToBudget(
    photos,
    (photo) => photo.thumbnailDataUrl,
    (photo, next) => ({ ...photo, thumbnailDataUrl: next }),
    (photo) => [photo.isPrimary ? 0 : 1, photo.updatedAt || photo.createdAt || ''],
    shares[0]
  );
  const nextFeedBatches = trimThumbnailsToBudget(
    feedBatches,
    (feed) => feed.tagPhotoThumbnailDataUrl,
    (feed, next) => ({ ...feed, tagPhotoThumbnailDataUrl: next }),
    (feed) => [0, feed.updatedAt || feed.createdAt || ''],
    shares[1]
  );
  const nextLedgerEntries = trimThumbnailsToBudget(
    ledgerEntries,
    (entry) => entry.receiptPhotoThumbnailDataUrl,
    (entry, next) => ({ ...entry, receiptPhotoThumbnailDataUrl: next }),
    (entry) => [0, entry.updatedAt || entry.createdAt || ''],
    shares[2]
  );

  return {
    ...snapshot,
    ...(nextPhotos !== photos ? { animalPhotos: nextPhotos } : {}),
    ...(nextFeedBatches !== feedBatches ? { feedBatches: nextFeedBatches } : {}),
    ...(nextLedgerEntries !== ledgerEntries ? { ledgerEntries: nextLedgerEntries } : {}),
  };
}

export function stripPhotoDataUrlsFromSnapshot(
  snapshot: WorkspaceSnapshot,
  budgetChars: number = DEFAULT_SNAPSHOT_THUMBNAIL_BUDGET_CHARS
): WorkspaceSnapshot {
  const photos = snapshot.animalPhotos ?? [];
  const feedBatches = snapshot.feedBatches ?? [];
  const ledgerEntries = snapshot.ledgerEntries ?? [];

  const needsPhotoStrip = photos.some((p) => Boolean(p.dataUrl));
  const needsFeedStrip = feedBatches.some((f) => Boolean(f.tagPhotoDataUrl));
  const needsLedgerStrip = ledgerEntries.some((le) => Boolean(le.receiptPhotoDataUrl));

  if (!needsPhotoStrip && !needsFeedStrip && !needsLedgerStrip) {
    return capSnapshotThumbnails(snapshot, budgetChars);
  }
  return capSnapshotThumbnails(
    {
      ...snapshot,
      ...(needsPhotoStrip
        ? {
            animalPhotos: photos.map((p) => ({
              ...p,
              thumbnailDataUrl: compactSnapshotThumbnail(p.thumbnailDataUrl, p.dataUrl),
              dataUrl: '',
            })),
          }
        : {}),
      ...(needsFeedStrip
        ? {
            feedBatches: feedBatches.map((f) =>
              f.tagPhotoDataUrl
                ? {
                    ...f,
                    tagPhotoThumbnailDataUrl: compactSnapshotThumbnail(
                      f.tagPhotoThumbnailDataUrl,
                      f.tagPhotoDataUrl
                    ),
                    tagPhotoDataUrl: undefined,
                  }
                : f
            ),
          }
        : {}),
      ...(needsLedgerStrip
        ? {
            ledgerEntries: ledgerEntries.map((le) =>
              le.receiptPhotoDataUrl
                ? {
                    ...le,
                    receiptPhotoThumbnailDataUrl: compactSnapshotThumbnail(
                      le.receiptPhotoThumbnailDataUrl,
                      le.receiptPhotoDataUrl
                    ),
                    receiptPhotoDataUrl: undefined,
                  }
                : le
            ),
          }
        : {}),
    },
    budgetChars
  );
}

const DEFAULT_PHOTO_HYDRATION_BATCH_SIZE = 12;
const CONSTRAINED_PHOTO_HYDRATION_BATCH_SIZE = 4;

/**
 * Safely revokes a `blob:` object URL when it is no longer needed. Ignores `data:`/`https:` strings.
 */
export function revokeBlobUrlIfNeeded(url: string | null | undefined): void {
  revokeBlobUrlSafe(url);
}

export async function hydrateSnapshotWithPhotoDataUrls(
  snapshot: WorkspaceSnapshot,
  fetchBatch: (photoIds: string[]) => Promise<Record<string, string>>,
  filterSpecies?: string,
  cache?: BoundedPhotoDataCache,
  options?: {
    batchSize?: number;
    isConstrained?: boolean;
    fetchFeedTagBatch?: (batchIds: string[]) => Promise<Record<string, string>>;
    fetchLedgerReceiptBatch?: (entryIds: string[]) => Promise<Record<string, string>>;
    /** Total preview budget for the returned snapshot, normally this device tier's policy. */
    snapshotThumbnailBudgetChars?: number;
  }
): Promise<WorkspaceSnapshot> {
  const defaultBatch = options?.isConstrained
    ? CONSTRAINED_PHOTO_HYDRATION_BATCH_SIZE
    : DEFAULT_PHOTO_HYDRATION_BATCH_SIZE;
  const batchSize =
    Number.isFinite(options?.batchSize) && (options?.batchSize as number) > 0
      ? Math.max(1, Math.floor(options?.batchSize as number))
      : defaultBatch;

  const photos = snapshot.animalPhotos ?? [];
  let nextPhotos = photos;
  let photosUpdated = false;

  if (photos.length > 0) {
    const missingIds: string[] = [];
    const cachedById = new Map<string, string>();
    const speciesAnimalIds = filterSpecies
      ? new Set(
          snapshot.animals
            .filter((a) => isSameSpecies(a.species, filterSpecies))
            .map((a) => a.id)
        )
      : null;

    for (const photo of photos) {
      if (filterSpecies) {
        const belongs =
          isSameSpecies(photo.species, filterSpecies) ||
          Boolean(speciesAnimalIds?.has(photo.animalId));
        if (!belongs) continue;
      }
      if (photo.dataUrl) continue;
      const fromCache = cache?.get(photo.id);
      if (fromCache) {
        cachedById.set(photo.id, fromCache);
      } else {
        missingIds.push(photo.id);
      }
    }

    if (missingIds.length > 0 || cachedById.size > 0) {
      const fetched: Record<string, string> = {};
      for (let i = 0; i < missingIds.length; i += batchSize) {
        const chunk = missingIds.slice(i, i + batchSize);
        const chunkResult = await fetchBatch(chunk);
        for (const id of chunk) {
          const val = chunkResult[id];
          if (val) {
            fetched[id] = val;
            cache?.set(id, val);
          }
        }
      }

      nextPhotos = photos.map((p) => {
        if (p.dataUrl) return p;
        const resolved = fetched[p.id] || cachedById.get(p.id);
        if (!resolved) return p;
        photosUpdated = true;
        return {
          ...p,
          dataUrl: resolved,
          thumbnailDataUrl: compactSnapshotThumbnail(p.thumbnailDataUrl, resolved),
        };
      });
    }
  }

  let nextFeedBatches = snapshot.feedBatches;
  let feedUpdated = false;
  if (options?.fetchFeedTagBatch && (snapshot.feedBatches ?? []).length > 0) {
    const feedList = snapshot.feedBatches ?? [];
    const missingFeedIds: string[] = [];
    const cachedFeed = new Map<string, string>();
    for (const f of feedList) {
      if (filterSpecies && !isSameSpecies(f.species, filterSpecies)) continue;
      if (f.tagPhotoDataUrl || !f.tagPhotoThumbnailDataUrl || f.tagPhotoPurgedAtIso) continue;
      const cacheKey = `feed-tag:${f.id}`;
      const hit = cache?.get(cacheKey);
      if (hit) {
        cachedFeed.set(f.id, hit);
      } else {
        missingFeedIds.push(f.id);
      }
    }
    if (missingFeedIds.length > 0 || cachedFeed.size > 0) {
      const fetchedFeed: Record<string, string> = {};
      for (let i = 0; i < missingFeedIds.length; i += batchSize) {
        const chunk = missingFeedIds.slice(i, i + batchSize);
        const chunkResult = await options.fetchFeedTagBatch(chunk);
        for (const id of chunk) {
          const val = chunkResult[id];
          if (val) {
            fetchedFeed[id] = val;
            cache?.set(`feed-tag:${id}`, val);
          }
        }
      }
      nextFeedBatches = feedList.map((f) => {
        if (f.tagPhotoDataUrl) return f;
        const resolved = fetchedFeed[f.id] || cachedFeed.get(f.id);
        if (!resolved) return f;
        feedUpdated = true;
        return {
          ...f,
          tagPhotoDataUrl: resolved,
          tagPhotoThumbnailDataUrl: compactSnapshotThumbnail(
            f.tagPhotoThumbnailDataUrl,
            resolved
          ),
        };
      });
    }
  }

  let nextLedgerEntries = snapshot.ledgerEntries;
  let ledgerUpdated = false;
  if (options?.fetchLedgerReceiptBatch && (snapshot.ledgerEntries ?? []).length > 0) {
    const ledgerList = snapshot.ledgerEntries ?? [];
    const missingLedgerIds: string[] = [];
    const cachedLedger = new Map<string, string>();
    for (const le of ledgerList) {
      if (filterSpecies && !isSameSpecies(le.species, filterSpecies)) continue;
      if (le.receiptPhotoDataUrl || !le.receiptPhotoThumbnailDataUrl) continue;
      const cacheKey = `ledger-receipt:${le.id}`;
      const hit = cache?.get(cacheKey);
      if (hit) {
        cachedLedger.set(le.id, hit);
      } else {
        missingLedgerIds.push(le.id);
      }
    }
    if (missingLedgerIds.length > 0 || cachedLedger.size > 0) {
      const fetchedLedger: Record<string, string> = {};
      for (let i = 0; i < missingLedgerIds.length; i += batchSize) {
        const chunk = missingLedgerIds.slice(i, i + batchSize);
        const chunkResult = await options.fetchLedgerReceiptBatch(chunk);
        for (const id of chunk) {
          const val = chunkResult[id];
          if (val) {
            fetchedLedger[id] = val;
            cache?.set(`ledger-receipt:${id}`, val);
          }
        }
      }
      nextLedgerEntries = ledgerList.map((le) => {
        if (le.receiptPhotoDataUrl) return le;
        const resolved = fetchedLedger[le.id] || cachedLedger.get(le.id);
        if (!resolved) return le;
        ledgerUpdated = true;
        return {
          ...le,
          receiptPhotoDataUrl: resolved,
          receiptPhotoThumbnailDataUrl: compactSnapshotThumbnail(
            le.receiptPhotoThumbnailDataUrl,
            resolved
          ),
        };
      });
    }
  }

  if (!photosUpdated && !feedUpdated && !ledgerUpdated) {
    return snapshot;
  }

  return capSnapshotThumbnails(
    {
      ...snapshot,
      ...(photosUpdated ? { animalPhotos: nextPhotos } : {}),
      ...(feedUpdated ? { feedBatches: nextFeedBatches } : {}),
      ...(ledgerUpdated ? { ledgerEntries: nextLedgerEntries } : {}),
    },
    options?.snapshotThumbnailBudgetChars
  );
}
