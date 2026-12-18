/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Finds, validates and caches the small photo pool for Admin Quick Add, so a
 * pack downloaded once from Admin → Installer builds still works offline.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Pack file lives under `public/admin-quick-add-pack.json` (JSON is copied by Vite but not in the
 * PWA precache glob, so it is download-on-demand). The cache key is fixed and independent of the
 * host/base path, so a pack saved on staging or Pages is still read after the host changes.
 */

import type { AdminQuickAddPhoto } from '../domain/adminQuickAdd';

export const ADMIN_QUICK_ADD_PACK_FILENAME = 'admin-quick-add-pack.json';
export const ADMIN_QUICK_ADD_PACK_CACHE_NAME = 'pedigree-admin-quick-add-pack-v1';
export const ADMIN_QUICK_ADD_PACK_CACHE_KEY =
  'https://pedigree.local/admin-quick-add-pack.v1.json';

export interface QuickAddPackCache {
  match(key: string): Promise<Response | undefined>;
  put(key: string, response: Response): Promise<void>;
}

export interface AdminQuickAddPack {
  readonly version: 1;
  readonly photos: AdminQuickAddPhoto[];
}

export interface AdminQuickAddPackLoad {
  readonly photos: AdminQuickAddPhoto[];
  readonly source: 'cache' | 'none';
}

const IMAGE_DATA_URL = /^data:image\/[a-z0-9.+-]+;base64,/i;

export function adminQuickAddPackUrl(baseUrl = '/'): string {
  return (baseUrl.endsWith('/') ? baseUrl : `${baseUrl}/`) + ADMIN_QUICK_ADD_PACK_FILENAME;
}

function isPositive(value: unknown): value is number {
  return typeof value === 'number' && Number.isFinite(value) && value > 0;
}

function parsePhoto(raw: unknown): AdminQuickAddPhoto | null {
  if (!raw || typeof raw !== 'object') return null;
  const row = raw as Record<string, unknown>;
  if (
    typeof row.id !== 'string' ||
    !row.id.trim() ||
    typeof row.fileName !== 'string' ||
    !row.fileName.trim() ||
    typeof row.mimeType !== 'string' ||
    !row.mimeType.startsWith('image/') ||
    !isPositive(row.width) ||
    !isPositive(row.height) ||
    typeof row.dataUrl !== 'string' ||
    !IMAGE_DATA_URL.test(row.dataUrl)
  ) {
    return null;
  }
  return {
    id: row.id.trim(),
    fileName: row.fileName.trim(),
    mimeType: row.mimeType,
    width: row.width,
    height: row.height,
    thumbnailDataUrl:
      typeof row.thumbnailDataUrl === 'string' && IMAGE_DATA_URL.test(row.thumbnailDataUrl)
        ? row.thumbnailDataUrl
        : row.dataUrl,
    dataUrl: row.dataUrl,
  };
}

/** Parses the public JSON pack; returns null for anything malformed or empty. */
export function parseAdminQuickAddPack(raw: unknown): AdminQuickAddPack | null {
  if (!raw || typeof raw !== 'object') return null;
  const source = raw as { version?: unknown; photos?: unknown };
  if (source.version !== 1 || !Array.isArray(source.photos)) return null;
  const photos: AdminQuickAddPhoto[] = [];
  for (const entry of source.photos) {
    const photo = parsePhoto(entry);
    if (!photo) return null;
    photos.push(photo);
  }
  return photos.length > 0 ? { version: 1, photos } : null;
}

async function resolveCache(cache?: QuickAddPackCache | null): Promise<QuickAddPackCache | null> {
  if (cache !== undefined) return cache;
  if (typeof caches === 'undefined' || typeof caches.open !== 'function') return null;
  try {
    return (await caches.open(ADMIN_QUICK_ADD_PACK_CACHE_NAME)) as unknown as QuickAddPackCache;
  } catch {
    // Cache API may be blocked in private WebViews; absence is the answer.
    return null;
  }
}

/** Reads the cached pack from this device, or returns an empty text-only result. */
export async function readCachedAdminQuickAddPack(
  cache?: QuickAddPackCache | null
): Promise<AdminQuickAddPack | null> {
  const resolved = await resolveCache(cache);
  if (!resolved) return null;
  try {
    const response = await resolved.match(ADMIN_QUICK_ADD_PACK_CACHE_KEY);
    return response ? parseAdminQuickAddPack(await response.json()) : null;
  } catch {
    // Missing or unreadable cache means text-only generation until a pack is downloaded.
    return null;
  }
}

/** Validates pack text and stores it under the fixed cache key. */
export async function cacheAdminQuickAddPackText(
  rawText: string,
  cache?: QuickAddPackCache | null
): Promise<AdminQuickAddPack | null> {
  let parsed: AdminQuickAddPack | null = null;
  try {
    parsed = parseAdminQuickAddPack(JSON.parse(rawText));
  } catch {
    // Malformed pack text is rejected and the caller falls back to text-only generation.
    return null;
  }
  if (!parsed) return null;
  const resolved = await resolveCache(cache);
  if (!resolved) return null;
  try {
    await resolved.put(
      ADMIN_QUICK_ADD_PACK_CACHE_KEY,
      new Response(JSON.stringify(parsed), {
        status: 200,
        headers: { 'Content-Type': 'application/json' },
      })
    );
    return parsed;
  } catch {
    // Quota or a read-only cache means the pack is not cached; generation still works text-only.
    return null;
  }
}

/** Default loader for the panel: device cache only, never a hidden network call. */
export async function loadCachedAdminQuickAddPack(): Promise<AdminQuickAddPackLoad> {
  const pack = await readCachedAdminQuickAddPack();
  return pack && pack.photos.length > 0
    ? { photos: pack.photos, source: 'cache' }
    : { photos: [], source: 'none' };
}

/** Fetches the public pack once, validates it, caches it, and returns its text for download. */
export async function fetchAndCacheAdminQuickAddPack(options?: {
  readonly url?: string;
  readonly cache?: QuickAddPackCache | null;
  readonly fetchImpl?: typeof fetch;
}): Promise<{ photos: AdminQuickAddPhoto[]; text: string } | null> {
  const url = options?.url ?? adminQuickAddPackUrl(import.meta.env.BASE_URL);
  const fetchImpl = options?.fetchImpl ?? fetch;
  let text: string;
  try {
    const response = await fetchImpl(url, { cache: 'no-store' });
    if (!response.ok) return null;
    text = await response.text();
  } catch {
    // Offline or refused fetch leaves the pack uncached; text-only generation still works.
    return null;
  }
  const cached = await cacheAdminQuickAddPackText(text, options?.cache);
  return cached && cached.photos.length > 0 ? { photos: cached.photos, text } : null;
}
