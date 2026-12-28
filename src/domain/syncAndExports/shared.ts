/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Shared record-merge helpers for snapshot merges and backup parsing.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Shared merge types and helpers moved verbatim out of `src/domain/syncAndExports.ts` (R10(a));
 * submodules import from here, never from the barrel.
 */

import { AnimalPhoto, WorkspaceSnapshot } from '../models';
import { canonicalJsonValue } from '../inputSanitization';

/**
 * Deterministic UUID + ISO-8601 `updatedAt` record merge helper.
 * When two devices edit records offline (e.g. via Google Drive, OneDrive, or SyncThing),
 * unique UUID records union cleanly and matching UUIDs keep whichever copy has the newer `updatedAt`.
 */
export type MergeableRecord = { id: string; updatedAt: string; _rev?: number };

/**
 * Direction-independent record winner: higher `_rev` first (a skewed clock must not
 * beat a causally later edit), then newer `updatedAt`, then canonical content, so
 * A-merge-B and B-merge-A pick the same copy instead of each keeping its own.
 */
export function compareMergeRecords(a: MergeableRecord, b: MergeableRecord): number {
  const revA = typeof a._rev === 'number' && Number.isFinite(a._rev) ? a._rev : 0;
  const revB = typeof b._rev === 'number' && Number.isFinite(b._rev) ? b._rev : 0;
  if (revA !== revB) return revA - revB;
  const timeA = a.updatedAt || '';
  const timeB = b.updatedAt || '';
  if (timeA !== timeB) return timeA < timeB ? -1 : 1;
  const jsonA = canonicalJsonValue(a);
  const jsonB = canonicalJsonValue(b);
  return jsonA === jsonB ? 0 : jsonA < jsonB ? -1 : 1;
}

export function mergeByIdAndTimestamp<T extends MergeableRecord>(
  localList: T[],
  incomingList: T[]
): { merged: T[]; added: number; updated: number; kept: number } {
  const map = new Map<string, T>();
  for (const item of localList) {
    map.set(item.id, item);
  }

  let added = 0;
  let updated = 0;
  let kept = 0;

  for (const inc of incomingList) {
    if (!inc.id) continue;
    const existing = map.get(inc.id);
    if (!existing) {
      map.set(inc.id, inc);
      added++;
    } else if (compareMergeRecords(inc, existing) > 0) {
      map.set(inc.id, inc);
      updated++;
    } else {
      // The local copy won, so the file's copy was dropped. Saying nothing
      // here made an older import look like a no-op instead of a decision the keeper should see.
      kept++;
    }
  }

  // Sorted by id so collection order converges too, not just content.
  const merged = Array.from(map.values()).sort((a, b) => (a.id < b.id ? -1 : a.id > b.id ? 1 : 0));
  return { merged, added, updated, kept };
}

/** Names unknown fields in backup records that have fixed columns and cannot keep them. */
export function describeUnknownBackupFields(
  raw: Record<string, unknown>,
  snapshot: WorkspaceSnapshot
): string | null {
  const known = new Set(['_rev']);
  const parsed = snapshot as unknown as Record<string, unknown>;
  const found: string[] = [];
  for (const key in raw) {
    if (key === 'settings' || key === 'animals') continue;
    const rows = raw[key];
    const shape = parsed[key];
    if (!Array.isArray(rows) || !Array.isArray(shape)) continue;
    for (const row of shape) if (row && typeof row === 'object') for (const k in row) known.add(k);
    for (const row of rows) {
      if (!row || typeof row !== 'object') continue;
      for (const k in row) if (!known.has(k)) found.push(`${key}.${k}`);
    }
  }
  return found.length
    ? `Some fields in the backup are not known to this version and were not kept: ${[...new Set(found)].sort().join(', ')}.`
    : null;
}

export function countOrphanPhotos(
  animals: WorkspaceSnapshot['animals'],
  photos: AnimalPhoto[]
): number {
  const ids = new Set(animals.map((a) => a.id));
  return photos.filter((photo) => !photo.animalId || !ids.has(photo.animalId)).length;
}

export function mergeAnimalPhotosWithBlobPreservation(
  localPhotos: AnimalPhoto[],
  incomingPhotos: AnimalPhoto[]
): { merged: AnimalPhoto[]; added: number; updated: number } {
  const map = new Map<string, AnimalPhoto>();
  for (const item of localPhotos) {
    map.set(item.id, item);
  }

  let added = 0;
  let updated = 0;

  for (const inc of incomingPhotos) {
    if (!inc.id) continue;
    const existing = map.get(inc.id);
    if (!existing) {
      map.set(inc.id, inc);
      added++;
      continue;
    }
    const existingHasBlob = Boolean(existing.dataUrl || existing.thumbnailDataUrl);
    const incHasBlob = Boolean(inc.dataUrl || inc.thumbnailDataUrl);
    const incIsNewer = compareMergeRecords(inc, existing) > 0;

    if (!existingHasBlob && incHasBlob) {
      map.set(inc.id, {
        ...(incIsNewer ? inc : existing),
        dataUrl: inc.dataUrl,
        thumbnailDataUrl: inc.thumbnailDataUrl,
        mimeType: inc.mimeType || existing.mimeType,
        width: inc.width || existing.width,
        height: inc.height || existing.height,
        originalBytes: inc.originalBytes || existing.originalBytes,
        storedBytes: inc.storedBytes || existing.storedBytes,
      });
      updated++;
    } else if (incIsNewer) {
      map.set(
        inc.id,
        !incHasBlob && existingHasBlob
          ? {
              ...inc,
              dataUrl: existing.dataUrl,
              thumbnailDataUrl: existing.thumbnailDataUrl,
            }
          : inc
      );
      updated++;
    }
  }

  return { merged: Array.from(map.values()).sort((a, b) => (a.id < b.id ? -1 : a.id > b.id ? 1 : 0)), added, updated };
}
