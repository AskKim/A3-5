/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The one line a keeper sees when the old build's saved photos and logs could
 * not be moved into the cold store. It says the cold store by name and says nothing was deleted.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * The cold-store move failure line (`src/domain/coldStoreNotice.ts`).
 *
 * Two doors show this line, so the text lives once:
 * 1. the move ran and failed part-way — `runStartupColdStoreMigration()` returns it (lazy chunk);
 * 2. the migrator's own chunk could not be loaded — `loadStartupWorkspace` returns it from the
 *    rejected-import branch, because that is the one case where a keeper's old bundles stay
 *    unreachable and nothing else would say so.
 *
 * It is in `src/domain/` so the boot chunk can carry it without importing the storage migrator: a
 * static import of `coldStoreMigration` would pull the migrator's copy loop into boot.
 */
/** The one place the old storage folder is named. Every other file says the cold store. */
export const LEGACY_COLD_DIR = 'archives';

export const COLD_STORE_MIGRATION_FAILED_NOTICE =
  'Old photos and logs could not be offloaded. Nothing was deleted; the app will try again.';
