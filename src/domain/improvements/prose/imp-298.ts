/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The written explanation for IMP-298, kept out of the boot payload.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Lazily resolved prose for one frozen-part entry: `loadImprovementsProse()` dynamic-imports the
 * generated `./index.ts` beside this file, so the ledger renders the same words without them
 * riding in the data chunk.
 */
import type { ImprovementProse } from '../types';

export const PROSE_IMP_298: ImprovementProse = {
  summary: '`safeAwaitOpfsClose`, `safeAwaitOpfsFlush` and `isOpfsSupported` are exported by `@engine/storage/opfsStream` already; `opfsTempStream.ts` only re-exported them while also importing `generateUuid` from `@domain/models` for its temp-file names. `localSyncChannels`, `storageProtection`, `capturedIdeasStore`, `offThreadWorkerClient` and `archiveAndImport.worker` now import those three helpers from the engine leaf and keep `getOpfsRoot` / `purgeOpfsTmp` / `writeFileToOpfsDir` / `markTempOpfsFileActive` / `writeTempOpfsFileStreamed` on the facade, so the facade no longer stands between storage and the entry chunk. This is the first slice of `docs/plans/handoff-structural-debt.yaml` row 2: 24 -> 22 allowlisted cycles, 644 -> 642 static edges, same 113 chunks and same boot 31 chunks / 1,216 KiB. The two rows that lost their cycle (`storage-sqlite <-> storage-sync`, `storage-sqlite <-> storage-sync <-> storageProtection`) are deleted from the ratchet rather than kept as accepted debt.',
  userIntent: 'The structural-debt handoff names `opfsTempStream` as the single module behind most of the circular chunk edges, because every storage consumer that only wanted `isOpfsSupported` or the safe close/flush helpers imported the Pedigree facade, which imports `@domain/models`. Consumers should reach the engine leaf directly and keep only the temp-file API on the facade.',
  restorePlaybook: [
    'Leaf helpers live in `@engine/storage/opfsStream`; the app facade `src/storage/opfsTempStream.ts` is for the temp-file API that needs pedigree UUIDs, so a consumer that needs only capability or handle hygiene imports the engine directly.',
    'A ratchet row is deleted in the same change that removes its cycle; never re-add one because a later edit made the facade look convenient again.',
    'Boot is untouched by this slice: re-run `npm run build && npm run verify:chunks` after a repoint and compare 31 chunks / 1,216 KiB before touching `scripts/chunk-budget.json`.',
  ],
};
