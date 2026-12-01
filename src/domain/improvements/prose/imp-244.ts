/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The written explanation for IMP-244, kept out of the boot payload.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Lazily resolved prose for one frozen-part entry: `loadImprovementsProse()` dynamic-imports the
 * generated `./index.ts` beside this file, so the ledger renders the same words without them
 * riding in the data chunk.
 */
import type { ImprovementProse } from '../types';

export const PROSE_IMP_244: ImprovementProse = {
  summary: 'Adds `backupSyncFolderActions.test.tsx` (8 cases) against the mounted store, with the folder channel in `localSyncChannels` and the OPFS flush mocked through `importOriginal`. Connecting reports the folder name and appends the `Synced N current vault backup(s) into "<folder>/pedigree-vault-archive"` sentence only when the flush actually pushed backups; a failed connect returns null and sets an error instead of throwing at the caller. Re-authorizing splits on the permission result: granted with copies pushed names the count, granted with nothing pushed falls back to the pre-prune wording, and a refused permission says so and never calls the flush. Disconnecting keeps the stored status and says it is disconnected. Sync-now is asserted across all four flush outcomes — pushed, `permission_required`, `not_configured` and nothing to do — plus a thrown flush that resolves to `{ pushed: 0, failed: 0 }` with a `Could not sync vault backups` error rather than an exception. `useWorkspaceStore.ts` goes 33.57% to 35.56% statements (1,656 dark), 24.93% to 26.33% branches, 29.13% to 30.26% functions, 34.36% to 36.47% lines, and hooks rise to 52.24/40.87/47.88/53.09, so the hooks floors move to 51/39/46/52. Totals are 71.00/60.88/61.12/72.75 over 1,644 tests. Two wiring facts the suite pins: the three folder functions come from `localSyncChannels`, not `opfsStorage`, and the store exposes them as `connectBackupSyncFolder` / `reauthorizeBackupSyncFolder` / `disconnectBackupSyncFolder` while the internal callbacks carry the `...Action` suffix — mocking or calling the wrong module silently exercises the real OPFS channel instead.',
  userIntent: 'The Backup Sync folder is where a copy of each expiring vault backup lands before the local one is pruned, so its four actions decide whether an off-device copy exists. Every outcome has a different message and a different consequence — connected with nothing to copy yet, re-authorized and copied, permission refused, folder never configured, or a flush that threw — and none of them had a test.',
  restorePlaybook: [
    'The folder actions live in `src/storage/localSyncChannels.ts`; only `flushOpfsBackupsToSyncFolder` comes from `opfsStorage`. Mocking the wrong module leaves the real channel running and the test passes on a no-OPFS environment for the wrong reason.',
    'The store exposes `reauthorizeBackupSyncFolder` and `disconnectBackupSyncFolder`, not the internal `...Action` names; calling a non-existent key throws a TypeError that looks like a store bug.',
    'Sync-now forks on `skippedReason`: `permission_required`, `not_configured`, otherwise "already empty or up to date"; a thrown flush is caught and returned as `{ pushed: 0, failed: 0 }`.',
  ],
};
