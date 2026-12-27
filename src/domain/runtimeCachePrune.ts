/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The three visit caches keep the files a keeper downloaded on first use.
 * A new build lists what it still ships, and this decides which cached entries may stay.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Pure half of the per-entry runtime-cache prune in `src/sw.ts`. No Cache Storage call lives here:
 * the worker reads the build's list (`runtime-cache-names.json`, emitted beside `build.json` and
 * precached) and the cache keys, hashes the stable-named OCR files, then asks this module what to
 * keep. Hashed chunk names carry their own build hash, so an unchanged chunk keeps the same name
 * and survives; a changed name is not in the list and is dropped. OCR files keep stable names, so
 * their list value is the SHA-256 of the shipped file and the worker compares the cached content.
 *
 * A missing or unreadable list returns `null` from the parser and the planner answers `deleteAll`,
 * which keeps the old whole-cache delete as the safe fallback: an unknown entry is never left.
 */

/** Stable name of the build's list; emitted beside `build.json` and precached. */
export const RUNTIME_CACHE_MANIFEST_FILE = 'runtime-cache-names.json';

export const RUNTIME_CACHE_NAMES = [
  'diagnostics-chunks',
  'on-demand-chunks',
  'ocr-engine',
] as const;

export type RuntimeCacheName = (typeof RUNTIME_CACHE_NAMES)[number];

/** `null` means the name itself carries the build hash; a string is the expected SHA-256. */
export type RuntimeCacheShipped = Readonly<Record<string, string | null>>;

export interface RuntimeCacheManifest {
  readonly version: 1;
  readonly caches: Readonly<Record<RuntimeCacheName, RuntimeCacheShipped>>;
}

export interface RuntimeCacheEntry {
  /** Path relative to the worker scope, e.g. `assets/DevelopmentRouteView-a1b2.js`. */
  readonly name: string;
  /** SHA-256 of the cached response body, needed only for content-checked (OCR) entries. */
  readonly contentHash?: string | null;
}

export interface RuntimeCachePrunePlan {
  /** True when the list was unusable: delete the whole cache, as before per-entry pruning. */
  readonly deleteAll: boolean;
  readonly keep: readonly string[];
  readonly remove: readonly string[];
}

const SHA256_HEX = /^[0-9a-f]{64}$/;

/** Parses the build's list. Missing, malformed or incomplete input returns `null`. */
export function parseRuntimeCacheManifest(raw: string | null | undefined): RuntimeCacheManifest | null {
  if (typeof raw !== 'string' || raw.trim() === '') return null;
  let parsed: unknown;
  try {
    parsed = JSON.parse(raw);
  } catch {
    // Unreadable JSON is an unusable list: the caller falls back to a full delete.
    return null;
  }
  if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) return null;
  const record = parsed as Record<string, unknown>;
  if (record.version !== 1) return null;
  const rawCaches = record.caches;
  if (!rawCaches || typeof rawCaches !== 'object' || Array.isArray(rawCaches)) return null;
  const cacheRecord = rawCaches as Record<string, unknown>;
  const caches: Record<RuntimeCacheName, Record<string, string | null>> = {
    'diagnostics-chunks': {},
    'on-demand-chunks': {},
    'ocr-engine': {},
  };
  for (const cacheName of RUNTIME_CACHE_NAMES) {
    const rawEntries = cacheRecord[cacheName];
    if (!rawEntries || typeof rawEntries !== 'object' || Array.isArray(rawEntries)) return null;
    const entries: Record<string, string | null> = {};
    for (const [name, value] of Object.entries(rawEntries as Record<string, unknown>)) {
      if (name === '' || name.startsWith('/')) return null;
      if (value === null) entries[name] = null;
      else if (typeof value === 'string' && SHA256_HEX.test(value)) entries[name] = value;
      else return null;
    }
    caches[cacheName] = entries;
  }
  return { version: 1, caches };
}

/**
 * Turns a cached request URL into the scope-relative name the list uses. Returns `null` for a
 * cross-origin or out-of-scope key, which the planner then removes.
 */
export function runtimeCacheEntryName(requestUrl: string, scopeUrl: string): string | null {
  let url: URL;
  let scope: URL;
  try {
    url = new URL(requestUrl);
    scope = new URL(scopeUrl);
  } catch {
    // An unparseable cached key cannot match any shipped name, so the planner removes it.
    return null;
  }
  if (url.origin !== scope.origin) return null;
  if (!url.pathname.startsWith(scope.pathname)) return null;
  const relative = url.pathname.slice(scope.pathname.length);
  return relative === '' ? null : relative;
}

/** Decides which cached entries stay. An entry keeps only if the current build still ships it. */
export function planRuntimeCachePrune(
  cacheName: RuntimeCacheName,
  entries: readonly RuntimeCacheEntry[],
  manifest: RuntimeCacheManifest | null
): RuntimeCachePrunePlan {
  if (!manifest) {
    return { deleteAll: true, keep: [], remove: entries.map((entry) => entry.name) };
  }
  const shipped = manifest.caches[cacheName] ?? {};
  const keep: string[] = [];
  const remove: string[] = [];
  for (const entry of entries) {
    const expected = Object.prototype.hasOwnProperty.call(shipped, entry.name)
      ? shipped[entry.name]
      : undefined;
    const kept =
      expected === null
        ? true
        : typeof expected === 'string' &&
          typeof entry.contentHash === 'string' &&
          entry.contentHash === expected;
    if (kept) keep.push(entry.name);
    else remove.push(entry.name);
  }
  return { deleteAll: false, keep, remove };
}
