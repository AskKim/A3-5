/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The written explanation for IMP-128, kept out of the boot payload.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Lazily resolved prose for one frozen-part entry: `loadImprovementsProse()` dynamic-imports the
 * generated `./index.ts` beside this file, so the ledger renders the same words without them
 * riding in the data chunk.
 */
import type { ImprovementProse } from '../types';

export const PROSE_IMP_128: ImprovementProse = {
  summary: 'Adds `domain/snapshotChecksum.ts`: a canonical SHA-256 over the snapshot (sorted keys, collections sorted by id, photo and receipt payloads and backup bookkeeping excluded) built on the engine\'s `sha256HexPure`. `runDestructiveRestore` now takes `verifyChecksum` and, after re-reading what the adapter committed, compares the checksum as well as the counts; a mismatch rolls the previous barn back exactly like a count mismatch and throws `Restore checksum verification failed`. Both restore callers (OPFS vault and rolling) enable it. Canonicalisation is required because a committed read is a lightweight-photo read: hashing raw bytes would false-fail every successful restore. The same lesson applied to settings: a backup carries the settings object of the build that wrote it, while the committed read carries every writer column default, so `settingsAsStorageReadsThem()` fills those defaults on both sides before hashing (`currencyCode`, `customColors`, `calendarSync`, `weatherForecast`, `feedTagPurgeWindowDays`, `enableJudgeNotebook`, …). Without it, restoring any backup older than the current settings shape rolled back with its records intact.',
  userIntent: 'Restores verified only row counts, so a backup that landed the right number of animals with the wrong field values passed verification and silently overwrote the barn.',
  restorePlaybook: [
    'Never hash photo dataUrl payloads: the committed read is lightweight, so compare records, not bytes.',
    'A checksum mismatch must roll back exactly like a count mismatch, using the pre-restore safety snapshot.',
    'Add new volatile fields to `VOLATILE_KEYS` when a read path changes their presence.',
    'A new settings field with a writer or mapper default belongs in `settingsAsStorageReadsThem()` too, or every older backup stops restoring.',
  ],
};
