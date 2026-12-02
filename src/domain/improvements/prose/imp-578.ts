/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The written explanation for IMP-578, kept out of the boot payload.
 * PART 2 — FOR AI / DEVELOPERS: Lazily resolved prose for one entry.
 */
import type { ImprovementProse } from '../types';

export const PROSE_IMP_578: ImprovementProse = {
  summary:
    'Two leftovers from the persistence sweep, both measured on the fetched tip rather than the worktree. (1) `src/storage/webSqlitePhotoReads.ts` — `loadLedgerEntryReceiptPhotoDataUrlsBatchFromDb` opened with `if (!entryIds || entryIds.length === 0) return out;` and then, forty lines later, carried a second `if (!entryIds) { … }` arm that ran `queryObjectsFromDb` over the whole `ledger_entries` table. The second arm is unreachable by construction (the first guard already returns for exactly its condition), so it could never run: it is dead code that contradicted the file’s own comment, “there is deliberately no full-table receipt-photo hydration mode”, and it kept an import of `queryObjectsFromDb` alive for nothing. The arm and the now-unused import are gone; the id-less call answers from the single guard. Reproduction, run on this tree: re-add the arm and loosen the guard to `if (entryIds && entryIds.length === 0) return out;` and `npx vitest run src/storage/__tests__/webSqlitePhotoReads.test.ts` fails with `AssertionError: expected { Object (le1) } to deeply equal {}` at the new spy assertion; restore the guard and the same file is green (5 tests). (2) `src/storage/__tests__/zzReproPhotoReadSanitize.test.ts` was still tracked on `origin/main` (`git ls-tree -r --name-only origin/main | grep -E "zz|__probe"` listed exactly that one path and nothing else) — a debug probe swept in by an earlier merge, with no `PART 1 / PART 2` header and a name that says it is scratch. It is deleted in this change. The animal-photo readers it probed already sanitise on this tip, so nothing was lost: `loadAnimalPhotoDataUrlFromDb` and `loadAnimalPhotoDataUrlsBatchFromDb` both pass their payload through `sanitizeSafeRasterImageDataUrl`, the same as the feed-tag and receipt readers, and `src/storage/__tests__/webSqlitePhotoReads.test.ts` keeps that covered. No floor, threshold, exclusion or allowlist was touched.',
  userIntent:
    'A reader that claims to be id-only has to be id-only in the code a maintainer reads, and a repository that ships a file called `zzRepro…` is telling every future agent that scratch copies are acceptable there.',
  restorePlaybook: [
    'Reproduce the dead arm: put the `if (!entryIds) { … queryObjectsFromDb … }` block back after the guard and loosen the guard, then run `npx vitest run src/storage/__tests__/webSqlitePhotoReads.test.ts`; the spy assertion fails because the arm now prepares a statement and returns `{ le1: PNG }` for an id-less call.',
    'Keep the spy assertion in the same test as the id-less `toEqual({})` expectation — the shape alone cannot see a full-table sweep on a one-row table, only the prepared-statement count can.',
    'Sweep for scratch before trusting a green tree: `git ls-tree -r --name-only origin/main | grep -E "(^|/)(zz|__probe|probe)[A-Za-z0-9_-]*\\.(ts|tsx|js)$"` must print nothing.',
    'The animal-photo sanitisation this probe was written against now lives in the readers themselves; check `sanitizeSafeRasterImageDataUrl` calls in `src/storage/webSqlitePhotoReads.ts` before assuming a raw payload reaches a caller.',
  ],
};
