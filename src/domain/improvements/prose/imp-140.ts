/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The written explanation for IMP-140, kept out of the boot payload.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Lazily resolved prose for one frozen-part entry: `loadImprovementsProse()` dynamic-imports the
 * generated `./index.ts` beside this file, so the ledger renders the same words without them
 * riding in the data chunk.
 */
import type { ImprovementProse } from '../types';

export const PROSE_IMP_140: ImprovementProse = {
  summary: 'Adds `src/hooks/barnStore/entityCrudController.ts` (`saveEntityRecord` / `deleteEntityRecord` over one `EntityCrudPorts` bundle: serial queue, revision allocation, field-level outbox diff with `ignoreFields` and create-only `outboxRow`, reload, toast, failure report) and `src/hooks/barnStore/backupImportController.ts` (`installImportedSnapshot` owning the shared replace/merge order: safety snapshot, photo-cache purge, conflict attention flags and alert, stripped backup bookkeeping, sync-state and recovery-context reset, reload). Cages, ledger entries, processing logs, youth project books, client contacts, waitlist entries, feed batches, wool harvests, mileage logs, journal entries and judge clubs/assignments/expenses now delegate to the CRUD controller; both imports delegate to the installer. `useBarnStore.ts` drops 7,676 → 6,986 lines with the 200-key contract snapshot unchanged, plus 16 new tests (`entityCrudController.test.ts`, `backupImportController.test.ts`). Collections with cross-entity effects (show legs, feed-batch allocations, reservation occupancy) and the ~40 hand-wired sub-hook ports stay in the store for the next slice.',
  userIntent: '`src/hooks/useBarnStore.ts` was still 7,676 lines because every flat collection repeated the same write by hand: queue the mutation, look up the previous row, allocate a revision, persist, diff it into the outbox, reload, toast. Thirteen save/delete pairs differed only in their builder and copy, and both file imports (JSON backup and archive) carried their own copy of the same destructive install order, so a fix to one import did not reach the other.',
  restorePlaybook: [
    'A new flat collection gets a spec (`readRows`, `build`, `persist`, `describe`, `failureLabel`) and a `useCallback` pair over `entityCrudPorts`; do not copy the old inline body.',
    'Collections whose save touches other rows (show legs, feed-batch allocations, reservation occupancy) keep their own action until they get a controller that also owns the cascade.',
    'A new file format imports through `installImportedSnapshot`; decode it, then pass `mode` and the safety note, and word the toast in the caller.',
  ],
};
