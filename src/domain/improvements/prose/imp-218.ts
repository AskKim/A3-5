/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The written explanation for IMP-218, kept out of the boot payload.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Lazily resolved prose for one frozen-part entry: `loadImprovementsProse()` dynamic-imports the
 * generated `./index.ts` beside this file, so the ledger renders the same words without them
 * riding in the data chunk.
 */
import type { ImprovementProse } from '../types';

export const PROSE_IMP_218: ImprovementProse = {
  summary: 'Renames the persisted storage and export contracts the old brand was still written into, with compatibility at every read path. The five IndexedDB databases (herd data, sync outbox, captured ideas, diagnostics, rolling backups) open under `pedigree_*` names after a one-shot copy in `src/storage/indexedDbMigration.ts` (both that helper and the legacy names were deleted again in IMP-257): every store is recreated with the same key path, `autoIncrement` and indexes, records move in a single all-or-nothing transaction, the legacy database stays on disk for one release as a rescue copy, a failed copy deletes the half-created target and keeps reading the legacy name for that session, and the `pedigree_idb_migration_v1` Web Lock stops two tabs copying at once. Web Locks, the cross-tab `BroadcastChannel` name and the WebRTC data-channel label are renamed outright because they are session-scoped and hold no data. Fifteen file format tags move to `pedigree-*`, and `src/domain/formatTags.ts` plus per-constant legacy aliases keep accepting the pre-rename spelling on import, so older backups, vaults, delta files, photo archives, support bundles and passphrase-encrypted envelopes still open. The iCalendar UID domain and the Google Calendar event-id salt were left alone here because they are identity keys; IMP-219 renames them in one deliberate step, which is only safe while no install has synced a calendar.',
  userIntent: 'The rename deliberately stopped at the display layer, so the app still opened databases under the old brand and wrote backups headed with the old tag prefix. The owner asked for those to carry the new name too, without an existing herd ever looking empty and without an old backup or sync file failing to import.',
  restorePlaybook: [
    'Never rename a `pedigree_*` database or `pedigree-*` format tag by editing its literal alone while installs exist that wrote the old spelling; IMP-257 removed the legacy constants because nothing ever shipped under the pre-rename names, and reintroducing them needs real user data behind the rename.',
    'There is no IndexedDB rename migration in the tree any more: IMP-257 deleted `src/storage/indexedDbMigration.ts` and its test together with the copy path. A genuine future rename reintroduces that helper alongside the migration, not before it.',
    'The iCalendar UID domain and the Google event-id salt are frozen at `@pedigree.local` / `pedigree-task:`: they key events, so a later rename duplicates every synced event instead of moving it.',
  ],
};
