/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: A captured idea is a thought someone typed into the app and expects to find
 * again. Until now only the "save it in localStorage" path was tested, so the IndexedDB copy, the OPFS
 * mirror, the native-bridge copy on a phone and the out-of-space retry could all have broken silently
 * and the original suite would still have passed. Each of those is now exercised — including the one
 * that matters most, a save no store accepted, which must say so instead of pretending it saved.
 * PART 2 — FOR AI / DEVELOPERS: IMP-451, allocated from `claims/IMP-451.json` (claimToken below).
 *
 * `src/storage/capturedIdeasStore.ts` sat at 38.31/32.38/47.62/38.14 on the full run: the two existing
 * cases drove the localStorage fallback only, because the suite never installed an IndexedDB factory,
 * an OPFS root or a backing adapter. Ten cases join `capturedIdeasStore.test.ts` (two before, 12 now),
 * reaching 76.25/68.57/66.67/77.97 on the file and moving the storage area from
 * 76.10/66.33/75.36/78.05 to 77.58/67.04/76.01/79.58 (2,536 -> 2,546 tests, 279 files), so the storage
 * floors rise to 76/66/75/78 — measured with the suite taken out of the same tree.
 *
 * What the cases pin:
 *
 * - IndexedDB is the primary: each save lands a row in `pedigree_ideas_v1`, and a load returns the DB
 *   rows ahead of a divergent localStorage copy, newest first.
 * - A stored list is sanitised on the way in: an invalid row, a duplicate id and a non-object are
 *   dropped, and the survivors come back newest first.
 * - A broken IndexedDB factory falls through to the OPFS mirror, and a blank mirror is not a list — the
 *   localStorage copy is still readable behind it.
 * - Save writes the OPFS mirror as pretty-printed JSON, and that mirror alone feeds a load once the DB
 *   is empty.
 * - The native backing store is read first and receives every mutation: save, delete and clear each
 *   write the new list through it, and clear writes `[]`.
 * - A backing store that throws on read falls through to the browser stores, and one that throws on
 *   write does not fail a save another store accepted.
 * - A save no store accepted rejects with the offline-storage sentence rather than reporting success.
 * - A quota error purges the temp OPFS folder and retries once (two write attempts, one entry); a quota
 *   error that survives the retry is rethrown as itself.
 * - The 500-entry cap refuses the next idea with the limit sentence and leaves the stored list alone.
 *
 * The remaining dark lines are the IndexedDB transaction `onerror`/`onabort` handlers and the
 * per-store quota catches around the IDB and OPFS writes: they need a request object that fails inside
 * a transaction, which `fake-indexeddb` will not produce on demand, so they stay uncovered rather than
 * being faked.
 *
 * Registered through the generated `./index.ts`; do not move it into a `registry-part-0N.ts` file.
 */
import type { ImprovementEntry } from '../types';

export const IMP_451: ImprovementEntry = {
  id: 'IMP-451',
  claimToken: '55205053-b15a-43f7-8550-ae18537c5a4d',
  title: 'The Idea Store Keeps Its IndexedDB Copy, OPFS Mirror And Native Bridge',
  category: 'diagnostics-sync',
  release: 'post-alpha.3',
  source: 'session',
  decidedOn: '2026-12-02',
  status: 'active',
  files: [
    'src/storage/__tests__/capturedIdeasStore.test.ts',
    'src/storage/capturedIdeasStore.ts',
    'vitest.config.ts',
    'src/domain/improvements/claims/IMP-451.json',
    'src/domain/improvements/entries/imp-451.ts',
    'src/domain/improvements/prose/imp-451.ts',
    'IMPROVEMENTS.md',
  ],
  invariants: [
    {
      filePath: 'src/storage/__tests__/capturedIdeasStore.test.ts',
      requiredSubstrings: [
        'fake-indexeddb',
        'configureCapturedIdeasBackingStore',
        'setOpfsRootResolverForTest',
        'Could not persist captured idea to offline browser storage.',
        'Captured ideas limit (500) reached.',
      ],
      rationale:
        'Without a stubbed IndexedDB factory, an OPFS root and a backing adapter the suite can only reach the localStorage fallback — which is exactly the state this file was in at 38% — and the "no store accepted it" and cap refusals are the two messages a user actually sees.',
    },
    {
      filePath: 'src/storage/capturedIdeasStore.ts',
      requiredSubstrings: ['withQuotaRetry', 'purgeOpfsTmp', 'MAX_CAPTURED_IDEAS_COUNT'],
      rationale:
        'The purge-and-retry wrapper, the bounded list and the cap are the three protections that keep a captured idea either saved or honestly refused; dropping one turns a full device into a silent data loss.',
    },
    {
      filePath: 'vitest.config.ts',
      requiredSubstrings: ["'src/storage/**': { statements: 76", 'branches: 66', 'functions: 75'],
      rationale:
        'The newest entry pins the measured storage floor; older entries keep the shape token so the next ratchet edits one place. A floor is raised only in the commit that adds the tests earning it.',
    },
  ],
};
