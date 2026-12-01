/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The written explanation for IMP-237, kept out of the boot payload.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Lazily resolved prose for one frozen-part entry: `loadImprovementsProse()` dynamic-imports the
 * generated `./index.ts` beside this file, so the ledger renders the same words without them
 * riding in the data chunk.
 */
import type { ImprovementProse } from '../types';

export const PROSE_IMP_237: ImprovementProse = {
  summary: '`ARCHITECTURE.md` and `EXTRACTION_INVENTORY.md` were the last live documents carrying the old vocabulary. Both described `models.ts` with `BarnSettings`, the SQLite snapshot reader with `BarnDatabaseSnapshot` and the calendar client with `BarnTask`; they now say `WorkspaceSettings`, `WorkspaceSnapshot` and `WorkspaceTask`. Both also credited `storageAdapter.ts` with a `BarnStorageAdapter` contract, which has never existed - the exported interface is `StorageAdapter` - so that invented name is gone from both. Documentation only: no code, schema, persisted key or test changed, and the archived AI Studio exports keep their original wording because they are a record of what was written at the time.',
  userIntent: 'The rename is only finished if the documents a new contributor reads first describe the code that exists now; two of them still named types that no longer exist and one named an interface that never did.',
  restorePlaybook: [
    'Describe the interface that exists: `StorageAdapter` in `src/storage/storageAdapter.ts`. Never reintroduce `BarnStorageAdapter`; it was never a symbol in this tree.',
    'Keep the live docs on the current vocabulary (`WorkspaceSettings`, `WorkspaceSnapshot`, `WorkspaceTask`); `docs/archive/aistudio-exports/` is a historical record and stays as written.',
  ],
};
