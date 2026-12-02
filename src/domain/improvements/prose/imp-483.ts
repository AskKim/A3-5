/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The written explanation for IMP-483, kept out of the boot payload.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Lazily resolved prose for one entry: `loadImprovementsProse()` dynamic-imports the generated
 * `./index.ts` beside this file, so the ledger renders exactly what this module holds without these
 * strings riding in the data chunk.
 */
import type { ImprovementProse } from '../types';

export const PROSE_IMP_483: ImprovementProse = {
  summary:
    '`useCollectionActions` held 28 returned actions in one body — a dozen save/delete pairs for money, processing batches, youth project books, clients, the waitlist, reservations, wool, mileage, journal entries and the judge notebook, plus the CRM reminder task and the two backup import installers — so a reader after the reservation cascade scrolled past the wool save to find it. It is now a 70-line composer: six new hooks in `src/hooks/workspaceStore/` (`collectionFinanceActions.ts`, `collectionClientRegisterActions.ts`, `collectionLogActions.ts`, `collectionJudgeNotebookActions.ts`, `collectionCrmReminderActions.ts`, `collectionBackupImportActions.ts`) take the same `CollectionActionsDeps` bundle, moved into `collectionActionDeps.ts` and re-exported from the old path, and the composer spreads their returns into the unchanged key set with the same order. Every callback body, dependency array and the `useReservationSale` call position are untouched. Equivalence was compared, not asserted: a harness rendered the hook at the merge base and on this tree and hashed the returned key list, every callback source and the transcript of all twelve deletes plus their notifications — the same SHA-256 over 25,394 bytes on both, and the 22 unchanged tests in `collectionActions.test.tsx` still pin the normalisation, tombstones, cascade and refusal paths.',
  userIntent:
    'These are the actions a screen calls to write one row, and they all look alike in a diff — which is exactly why one 991-line body was risky: a change to the waitlist save sat forty lines from the judge expense delete, and nothing but a reviewer\'s memory separated them. Per-family hooks give each pair its own file with the composer as the only place that knows the whole set, and the transcript comparison is the evidence that moving them changed no behaviour.',
  restorePlaybook: [
    'Keep `useCollectionActions` and `CollectionActionsDeps` exported from `src/hooks/workspaceStore/useCollectionActions.ts`: the store wiring and `collectionActions.test.tsx` import them from there, and the deps type now lives in `collectionActionDeps.ts` with a re-export.',
    'Keep the return flat and in the same order — the store spreads it into the frozen 200-key return, so a renamed key is a broken screen, not a compile error.',
    'Put a new action in the family hook it belongs to, then add it to that hook\'s `return` and to the composer\'s spread order; never re-inline a family into the composer.',
    'Keep every `useCallback` dependency array exactly as it was: the hooks are called unconditionally in the same order, so moving a body must not move a dependency.',
    'Re-run the equivalence harness after a move — the key list, callback sources and delete transcript must hash identically to the merge-base worktree, and `collectionActions.test.tsx` must pass unchanged.',
  ],
};
