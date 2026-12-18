/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Gets the Admin Quick Add photo pack from the same-origin file and keeps a
 * copy in this browser, so photo generation still works offline after one download.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * App port for the Admin Quick Add photo pack (`@app/ports/adminQuickAdd`). The pack is a plain
 * JSON file at `quick-add/quick-add-photo-pack.json`, served same-origin so the CSP `connect-src
 * 'self'` rule allows the fetch. `localStorage` holds the cached JSON for later offline batches.
 */

import {
  QUICK_ADD_PHOTO_PACK_LOCAL_KEY,
  QUICK_ADD_PHOTO_PACK_URL,
  type QuickAddPhotoAsset,
  type QuickAddPhotoPack,
} from '../../domain/adminQuickAdd';

export type QuickAddPackLoadResult =
  | { ok: true; pack: QuickAddPhotoPack; source: 'cache' | 'download' | 'file' }
  | { ok: false; message: string };

/** Same-origin URL of the downloadable photo pack, respecting Vite's base path. */
export function quickAddPhotoPackUrl(): string {
  const base = import.meta.env.BASE_URL || '/';
  const prefix = base.endsWith('/') ? base : `${base}/`;
  return `${prefix}${QUICK_ADD_PHOTO_PACK_URL}`;
}

function asRecord(value: unknown): Record<string, unknown> | null {
  return value && typeof value === 'object' && !Array.isArray(value)
    ? (value as Record<string, unknown>)
    : null;
}

function readPhoto(raw: unknown): QuickAddPhotoAsset | null {
  const row = asRecord(raw);
  if (!row) return null;
  if (typeof row.id !== 'string' || !row.id.trim()) return null;
  if (typeof row.fileName !== 'string' || !row.fileName.trim()) return null;
  if (typeof row.mimeType !== 'string' || !row.mimeType.startsWith('image/')) return null;
  if (typeof row.dataUrl !== 'string' || !row.dataUrl.startsWith('data:image/')) return null;
  const width = Number(row.width);
  const height = Number(row.height);
  const originalBytes = Number(row.originalBytes);
  const storedBytes = Number(row.storedBytes);
  if (![width, height, originalBytes, storedBytes].every((n) => Number.isFinite(n) && n > 0)) {
    return null;
  }
  return {
    id: row.id.trim(),
    fileName: row.fileName.trim(),
    mimeType: row.mimeType,
    width: Math.round(width),
    height: Math.round(height),
    originalBytes: Math.round(originalBytes),
    storedBytes: Math.round(storedBytes),
    dataUrl: row.dataUrl,
    ...(typeof row.thumbnailDataUrl === 'string' &&
    row.thumbnailDataUrl.startsWith('data:image/')
      ? { thumbnailDataUrl: row.thumbnailDataUrl }
      : {}),
  };
}

/** Parses a photo-pack payload; returns `null` when it is not a usable pack. */
export function parseQuickAddPhotoPack(raw: unknown): QuickAddPhotoPack | null {
  const body = asRecord(raw);
  if (!body || body.schema !== 1 || !Array.isArray(body.photos)) return null;
  const photos: QuickAddPhotoAsset[] = [];
  for (const entry of body.photos) {
    const photo = readPhoto(entry);
    if (photo) photos.push(photo);
  }
  if (photos.length === 0) return null;
  return {
    schema: 1,
    name: typeof body.name === 'string' ? body.name : 'admin-quick-add-photo-pack',
    version: typeof body.version === 'string' ? body.version : 'unknown',
    source: typeof body.source === 'string' ? body.source : '',
    photos,
  };
}

/** Reads the locally cached pack, or `null` when none is stored or it is unreadable. */
export function readCachedQuickAddPhotoPack(): QuickAddPhotoPack | null {
  try {
    if (typeof window === 'undefined' || !window.localStorage) return null;
    const raw = window.localStorage.getItem(QUICK_ADD_PHOTO_PACK_LOCAL_KEY);
    if (!raw) return null;
    return parseQuickAddPhotoPack(JSON.parse(raw) as unknown);
  } catch {
    // Cache read: a missing or unreadable pack means no cached pack yet.
    return null;
  }
}

/** Caches the pack for offline use. Returns false when storage is full or blocked. */
export function cacheQuickAddPhotoPack(pack: QuickAddPhotoPack): boolean {
  try {
    if (typeof window === 'undefined' || !window.localStorage) return false;
    window.localStorage.setItem(QUICK_ADD_PHOTO_PACK_LOCAL_KEY, JSON.stringify(pack));
    return true;
  } catch {
    // Cache write: full or blocked storage returns false so the panel still reports the pack.
    return false;
  }
}

/** Clears the cached pack (used when an admin wants a fresh download). */
export function clearCachedQuickAddPhotoPack(): void {
  try {
    if (typeof window !== 'undefined' && window.localStorage) {
      window.localStorage.removeItem(QUICK_ADD_PHOTO_PACK_LOCAL_KEY);
    }
  } catch {
    // A blocked storage has nothing to clear.
  }
}

/** Loads the pack from the local cache, or downloads it once from the same origin and caches it. */
export async function loadQuickAddPhotoPack(options?: {
  signal?: AbortSignal;
}): Promise<QuickAddPackLoadResult> {
  const cached = readCachedQuickAddPhotoPack();
  if (cached) return { ok: true, pack: cached, source: 'cache' };
  if (typeof fetch !== 'function') {
    return { ok: false, message: 'This browser cannot download the photo pack.' };
  }
  if (typeof navigator !== 'undefined' && navigator.onLine === false) {
    return { ok: false, message: 'Offline and no photo pack is cached yet.' };
  }
  try {
    const response = await fetch(quickAddPhotoPackUrl(), {
      signal: options?.signal,
      cache: 'no-store',
    });
    if (!response.ok) {
      return { ok: false, message: `The photo pack download failed (HTTP ${response.status}).` };
    }
    const pack = parseQuickAddPhotoPack((await response.json()) as unknown);
    if (!pack) return { ok: false, message: 'The photo pack file could not be read.' };
    cacheQuickAddPhotoPack(pack);
    return { ok: true, pack, source: 'download' };
  } catch (error) {
    // Download failure is returned as a plain message to the panel.
    if (error instanceof DOMException && error.name === 'AbortError') {
      return { ok: false, message: 'The photo pack download was cancelled.' };
    }
    return { ok: false, message: 'Could not download the photo pack.' };
  }
}

/** Reads a pack the admin downloaded from the Installer builds page and caches it locally. */
export async function loadQuickAddPhotoPackFromFile(
  file: File
): Promise<QuickAddPackLoadResult> {
  try {
    const pack = parseQuickAddPhotoPack(JSON.parse(await file.text()) as unknown);
    if (!pack) return { ok: false, message: 'That file is not a quick-add photo pack.' };
    cacheQuickAddPhotoPack(pack);
    return { ok: true, pack, source: 'file' };
  } catch {
    // File read/parse failure is returned as a plain message to the panel.
    return { ok: false, message: 'That file could not be read as a photo pack.' };
  }
}
