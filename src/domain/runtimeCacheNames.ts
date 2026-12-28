/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Cache names shared by the app, the worker and the storage layer.
 * PART 2 — FOR AI / DEVELOPERS: Keep these strings identical; live browsers and the worker
 * already use them, and the storage layer needs the same names without importing the modules that
 * own the surrounding cache layout.
 */

/** Cache shared by the service worker (offline flag) and the page (offline helper marker). */
export const MANUAL_OFFLINE_CACHE_NAME = 'pedigree-manual-offline';

/** Cache storage holding shared files until the app collects them. */
export const SHARE_INBOX_CACHE = 'pedigree-share-inbox';
