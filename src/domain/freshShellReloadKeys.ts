/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The app's own key and message names for the stale-shell recovery reload.
 * They keep the exact strings live browsers already store, and live in the app layer so the shared
 * utility under `src/utils/` carries no app name.
 * PART 2 — FOR AI / DEVELOPERS: Do not rename these values. Existing tabs store the session marker
 * under `pedigree_fresh_reload_ts`, and the page and service worker exchange the two message names.
 */

/** Session key that says this page already spent its one recovery reload. */
export const FRESH_RELOAD_STORAGE_KEY = 'pedigree_fresh_reload_ts';

/** Page → worker: drop the precache this shell would answer from. */
export const FRESH_PRECACHE_REQUEST = 'PEDIGREE_REFRESH_PRECACHE';

/** Worker → page: the precache has been dropped; `cleared` names how many caches went. */
export const FRESH_PRECACHE_DONE = 'PEDIGREE_REFRESH_PRECACHE_DONE';

/** Cache shared by the service worker (offline flag) and the page (offline helper marker). */
export const MANUAL_OFFLINE_CACHE_NAME = 'pedigree-manual-offline';

/** Worker → page: a cache write result; failed writes show the full sentence, ok clears the marker. */
export const STORAGE_WRITE_MESSAGE = 'PEDIGREE_SW';
