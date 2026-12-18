/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The one-word marker the app puts on a reload that must not come back from the
 * old stored copy, plus the two message names the page and the offline worker use to clear it.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Defect IMP-618, part A. A route chunk the deploy removed leaves the page unable to open that
 * screen. The page marks the shell stale, asks the worker for a fresh precache, and reloads once with
 * `?fresh=<ms>` on the address. The worker sees that marker on the navigation and answers it from the
 * network only, never from the precache that names the missing file. The marker is written to
 * sessionStorage too, so a second failure on the reloaded copy is recognised as a loop and shown as
 * a notice instead of reloading again.
 *
 * Pure helpers only: this module is imported by the page loader, the worker and the update manager,
 * so it must stay free of `window`, `caches` and `import.meta.env`.
 */

/** The query parameter a recovery reload carries. */
export const FRESH_RELOAD_PARAM = 'fresh';

/** Session key that says this page already spent its one recovery reload. */
export const FRESH_RELOAD_STORAGE_KEY = 'pedigree_fresh_reload_ts';

/** How long a spent recovery reload stays spent. After this, a later deploy can recover again. */
export const FRESH_RELOAD_MAX_AGE_MS = 5 * 60 * 1000;

/** Page → worker: drop the precache this shell would answer from. */
export const FRESH_PRECACHE_REQUEST = 'PEDIGREE_REFRESH_PRECACHE';

/** Worker → page: the precache has been dropped; `cleared` names how many caches went. */
export const FRESH_PRECACHE_DONE = 'PEDIGREE_REFRESH_PRECACHE_DONE';

/** True when a navigation address carries the recovery marker. */
export function isFreshReloadSearch(search: string): boolean {
  return new URLSearchParams(search).has(FRESH_RELOAD_PARAM);
}

/** The same address with the recovery marker set. Keeps the path and every other parameter. */
export function withFreshReloadMarker(href: string, stampMs: number): string {
  const url = new URL(href);
  url.searchParams.set(FRESH_RELOAD_PARAM, String(stampMs));
  return url.toString();
}

/** The same address with the recovery marker removed; `null` when there was nothing to remove. */
export function withoutFreshReloadMarker(href: string): string | null {
  try {
    const url = new URL(href);
    if (!url.searchParams.has(FRESH_RELOAD_PARAM)) return null;
    url.searchParams.delete(FRESH_RELOAD_PARAM);
    return url.toString();
  } catch {
    // A relative or malformed address has no marker to strip; the caller keeps its own URL.
    return null;
  }
}

/**
 * One clock base for the marker: the page's monotonic clock anchored to wall time at load, so a
 * device clock jump cannot shorten or stretch the five-minute window. Falls back to `Date.now()`
 * on a host without the performance clock.
 */
export function freshReloadNowMs(): number {
  if (
    typeof performance !== 'undefined' &&
    typeof performance.now === 'function' &&
    typeof performance.timeOrigin === 'number' &&
    Number.isFinite(performance.timeOrigin)
  ) {
    return Math.round(performance.timeOrigin + performance.now());
  }
  return Date.now();
}

/**
 * True when a stored marker is recent enough to mean this page already reloaded once.
 * A stamp ahead of `nowMs` (a backward clock jump) is treated as expired so recovery is not blocked.
 */
export function isFreshReloadMarkerRecent(raw: string | null, nowMs: number): boolean {
  if (!raw) return false;
  const stamp = Number(raw);
  if (!Number.isFinite(stamp) || stamp <= 0) return false;
  const ageMs = nowMs - stamp;
  return ageMs >= 0 && ageMs < FRESH_RELOAD_MAX_AGE_MS;
}
