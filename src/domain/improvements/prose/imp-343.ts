/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The written explanation for IMP-343, kept out of the boot payload.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Lazily resolved prose for one entry: `loadImprovementsProse()` dynamic-imports the generated
 * `./index.ts` beside this file, so the ledger renders exactly what this module holds without
 * these strings riding in the data chunk. Moved here by S2 of `handoff-registry-prose-split`.
 */
import type { ImprovementProse } from '../types';

export const PROSE_IMP_343: ImprovementProse = {
  summary: 'The three batch photo readers (`loadAnimalPhotoDataUrlsBatch`, `loadFeedBatchTagPhotoDataUrlsBatch`, `loadLedgerEntryReceiptPhotoDataUrlsBatch`) no longer fall back to `SELECT … FROM <table>` with no ids, so a call cannot hydrate a whole photo table into one map. On the backup side, `createVaultBackupJsonStream` hashes the snapshot with `sha256HexTextStream` and then emits the envelope as `iterateJsonTextChunks` chunks, written by the new `writeChunksToOpfsDir` (quota purge-and-retry included) instead of one pretty-printed string. The archived-cohort bundle splices its checksum into the already-serialized payload rather than stringifying the cohort twice.',
  userIntent: 'The memory audit\'s last snapshot WARNs: an id-less photo hydration read every full-resolution data URL in one map, and the vault path held two or three serialized copies of a photo-bearing snapshot (stringify, then hash over a fresh UTF-8 copy, sometimes plus a pretty-printed envelope). Both peak at the whole payload rather than one batch.',
  restorePlaybook: [
    'Never re-add a no-id branch to the batch photo readers: page ids in from the screen and let each read take chunks of 200.',
    'Keep the streaming vault write on `writeChunksToOpfsDir`; it re-runs the chunk producer on a QuotaExceededError retry, so the producer must stay re-callable.',
    'Validate `iterateJsonTextChunks` against `JSON.stringify` (including `undefined` members and Dates) before trusting a new streamed payload with a checksum.',
  ],
};
