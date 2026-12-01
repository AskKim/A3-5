/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The written explanation for IMP-219, kept out of the boot payload.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Lazily resolved prose for one frozen-part entry: `loadImprovementsProse()` dynamic-imports the
 * generated `./index.ts` beside this file, so the ledger renders the same words without them
 * riding in the data chunk.
 */
import type { ImprovementProse } from '../types';

export const PROSE_IMP_219: ImprovementProse = {
  summary: 'Replaces the interim `free_*` / `free-*` spelling from IMP-217 and IMP-218 with the content-neutral `pedigree` token everywhere the value is internal. The five IndexedDB databases (`pedigree_local_db`, `pedigree_sync_v1`, `pedigree_ideas_v1`, `pedigree_diagnostics_v1`, `pedigree_rolling_backups`), the `pedigree_idb_migration_v1` migration lock, the `pedigree_db_write_v1` / `pedigree_sync_outbox_v1` / `pedigree_logical_counter_v1` / `pedigree_cloud_appfolder_sync_v1` Web Locks, the `pedigree_tab_sync_v1` BroadcastChannel, the `pedigree-sync` WebRTC data-channel label, the fifteen format tags, the `pedigree` app slug and the `pedigree-vet-pdfs` / `pedigree-backup-sync` picker ids all move together. The old-brand database constants and tag prefix are untouched, so the copy migration and old-backup import still work; nothing ever shipped under the interim `free_*` spelling, so it needs no alias of its own. Download names stay branded (`free-pedigree-starter-template.csv`, `free-pedigree-<species>-template.csv`). The iCalendar UID domain and the Google event-id salt are renamed in the same step — `@pedigree.local` and `pedigree-task:` — which is only safe now because no install has synced a calendar yet.',
  userIntent: 'The owner drew the line at anything a user sees: a download name keeps the full brand, but every identifier only the app or the browser reads — databases, locks, channels, format tags, the app slug, folder-picker ids, calendar identity keys — takes the short `pedigree` token instead of a product name, so the framework can later be published without content references in it.',
  restorePlaybook: [
    'Draw the line at the user: a string that appears in a download name, a screen or a file the user opens keeps the product name, while an id only code or the browser reads takes the `pedigree` token.',
    'The five IndexedDB names and the fifteen format tags each have one canonical declaration and no legacy constant since IMP-257; a rename edits that declaration and its consumers in the same change.',
    'Do not put a brand prefix back into the calendar UID domain or event-id salt: they key events, so a second rename duplicates every one already synced.',
  ],
};
