/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Runs upkeep on the local database, such as compacting it, from outside the screens.
 * PART 2 — FOR AI / DEVELOPERS:
 * Web SQLite maintenance capability port.
 *
 * The browser implementation is the small standalone cache helper in
 * `src/storage/browserCachePurge.ts`, so the app layer owns that edge without pulling the whole
 * SQLite adapter into boot. A host shell or a test can substitute its own implementation at the
 * composition layer without touching the components.
 */
export { purgeStaleBrowserCaches } from '../../storage/browserCachePurge';
