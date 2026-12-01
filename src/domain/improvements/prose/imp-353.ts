/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The written explanation for IMP-353, kept out of the boot payload.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Lazily resolved prose for one entry: `loadImprovementsProse()` dynamic-imports the generated
 * `./index.ts` beside this file, so the ledger renders exactly what this module holds without
 * these strings riding in the data chunk. Moved here by S2 of `handoff-registry-prose-split`.
 */
import type { ImprovementProse } from '../types';

export const PROSE_IMP_353: ImprovementProse = {
  summary: 'Adds `localSyncChannelsFolderSync.test.ts` (13 cases) around the real channel with `fake-indexeddb` behind it and `setBackupSyncHandleForTest` for the handle-carrying paths. A sync reads only peer `delta_*.json` files (own delta, corrupt JSON, a handle with no `getFile`, a directory named like a delta and a plain text file are each skipped), writes its own delta plus the master snapshot and clears the checkpoint; the peer scan stops at the 50-file batch limit; an encrypted peer is counted as skipped without a passphrase and decrypted with one, with both written files encrypted. A sync with no picker refuses with the message the screen shows, and a pause after the first peer queues that peer with phase, count and queued operations in the checkpoint. Configure stores the folder and its name, re-authorize asks the handle for `readwrite`, disconnect clears the record and the metadata, a refused permission aborts before anything is stored, and status reports the unsupported, not-configured and granted states. Push covers the `pedigree-vault-archive` subfolder, a flat handle written in place, a handle without `createWritable()` recorded as `write_failed` with its message kept, and the unsupported / not-configured / permission-required skips with the re-authorization error saved. Resume returns `no_handle`, `permission_required` and a granted run that writes the master snapshot; named handles round-trip through storage. `src/storage/localSyncChannels.ts` goes 460/730 to 611/758 statements on the merged tree (branch 291/409, functions 115/153). Storage sits at 71.77/62.72/72.85/73.71 over 30 files, so its floors stay at 70/61/71/72; the merge also lifted the other areas, and their floors moved to domain 87/72/86/89, components 62/54/53/64, hooks 80/65/74/82, engine 75/65/81/77 with global 75/64/67/77. Totals are 76.53/65.62/68.88/78.44 over 2,240 tests in 250 files. The merged main tree rewrote these sync reads as cursor walks, so the suite runs against that shape, not the one it was written on. One finding worth keeping: `disconnectBackupSyncFolder` recomputes and returns the status, so a live test handle still in place at that moment makes it report configured; production has no such override, which is why the case drops it before asserting.',
  userIntent: 'The Backup Sync folder is the one place the app writes outside its own sandbox, and the status around it is easy to get wrong: a folder that was never picked, a permission the browser took back after a restart, and a write that failed all read as a sync that simply did nothing. Only the background-pause paths had ever been driven, because the handle they need cannot be stored in fake IndexedDB.',
  restorePlaybook: [
    'Reach the handle paths through `setBackupSyncHandleForTest`: fake IndexedDB refuses to clone a handle that carries functions, so a stored one silently falls back to no record.',
    'Assert the user-visible outcome (files written, status fields, skip reasons) rather than internal flags, and drop the test override before checking what disconnect left behind.',
    'Build directory handles from plain objects with `kind`, `entries()` and `getFileHandle()`; that is the whole File System Access surface these paths touch.',
    'Keep the archive push and the flat-handle push as separate cases: a handle without `getDirectoryHandle` writes in place, which is a different file path from the archive subfolder.',
  ],
};
