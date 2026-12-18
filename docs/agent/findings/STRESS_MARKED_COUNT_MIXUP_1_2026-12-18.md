SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# Storage Stress marked-count mixup — 2026-12-18

**Last-Edited Timestamp:** 2026-12-18

## PART 1 — FOR HUMANS

### The short answer

Kim saw **39,919 rows now marked** after an Edge run that reported **27,231 rows** in the 10 completed
batches. That gap was not leftover Detonate rows, not Erase All leaving marks, and not the app's
duplicate copy counted twice. Erase All wipes the origin and reloads, and the duplicate mirror is
not in the marked count.

The real cause was two counts built from different sources:

1. **The refused 11th batch had already written rows.** The Edge write saves a batch in table order:
   species profile, animals, breedings, photos. The 11,543-animal batch wrote its profile, 11,543
   animals and 1,154 breedings before the photo write threw `Array buffer allocation failed`. Those
   12,697 rows were on disk. The Edge panel reports only completed batches (`27,231`). The live
   progress counter during the refused batch reached `39,929` writes, and the card used the larger
   of that counter and the snapshot count, so it was not tied to the real Clear set.
2. **Clear rebuilt its own larger list.** The page added each batch to its marked list before the
   write finished, so the refused batch's **unwritten** photos were included too. Clear could count
   and name rows it never wrote, and the Clear question did not match the card.
3. **A failed Clear was labelled as a Small run.** The Clear error path hardcoded `presetId: 'small'`
   and `rows: 0`, so the failed notice said a Small run failed with numbers that did not match the
   Edge test.

With the fix, the card, the Clear question and Clear use one set: distinct generated rows in the
snapshot plus only the tables this page really finished writing, filtered by the strict per-table
generated predicates (`Storage Stress` species, generated id shape and the `storage-stress-generated`
tag). The refused batch's unwritten photo is neither counted nor named. A failed Clear now says only
that Clear stopped, how long it took, how many rows it removed and its own message.

### Defect row

| Defect | Failing check | Root cause | Fix |
| --- | --- | --- | --- |
| `STRESS-MARKED-COUNT-MIXUP-1` | `npx vitest run src/components/__tests__/storageStressPage.markedCount.test.tsx` failed 3 of 3 on the pre-fix tree: (1) after Clear then Edge, the Clear button asked for 11 rows on the full run and the refused batch could not match the card; (2) the refused batch's unwritten photo could be named for deletion; (3) the Clear failure notice said `Small` and `rows written before the failure`. | Marked count used `countClearableRows` over the live progress counter and snapshot instead of the real Clear set; `handleFindEdge` stored the whole batch before writing it; `handleClear` catch used `presetId: 'small'` and `rows: 0`. | `stressRowSetWritten` trims a refused batch to its completed tables; the page stores a batch only after it finishes or stores its written part on refusal; marked count and Clear both come from the merged strict-filtered set; Clear failure carries its own label and captured elapsed time. |

### Limits

- Proven by deterministic jsdom page tests and the domain/store tests; the changed page was not
  reopened on a physical phone in this run.
- The Edge panel still reports completed-batch rows in its first line (`Refused at N rows`); the
  `Rows marked for Clear` line and the Clear card now report the distinct rows on disk, including
  the refused batch's already-written tables and counting the shared species profile once.

## PART 2 — FOR AI / DEVELOPERS

- **Base:** fresh `origin/main` `e41316a4c` on branch `freebuff/05ba347a4f4da626c836aab9`.
- **Code changes:**
  - `src/app/storageStressRun.ts`: new `stressRowSetWritten(dataset, rowsDone)` returns the row set
    of the tables whose write completed, or `null` when the profile write did not finish.
  - `src/components/StorageStressPage.tsx`: `lastDatasetRef` holds the rows really written; a fixed
    run stores the full dataset only after success and the written part on failure; `handleFindEdge`
    stores each batch after success and only its written part on the refusal; marked count is
    `useMemo` over the same `gatherStressRows` + `gatherStressProfileIds` set Clear uses (0 after a
    Clear); `FailureReport` carries `elapsedMs` and `presetId: RunLabel | 'clear'`; Clear reports its
    own stopped notice and rows removed so far.
  - `src/domain/storageStress.ts`: unchanged; strict ownership predicates and `countClearableRows`
    remain. The page no longer uses `countClearableRows`' max heuristic.
- **Tests:**
  - New `src/components/__tests__/storageStressPage.markedCount.test.tsx` (3 tests): Clear then
    refused Edge run (batch 1 = 5 rows, refused batch 2 wrote 3 animals + 1 breeding = 4 new rows,
    unwritten photo excluded → 9 marked and 9 removed, question and card agree); keeper rows with
    normal and arbitrary `stress-` ids plus one older generated row survive and only generated rows
    are deleted; a failed Clear names Clear only.
  - `src/components/__tests__/storageStressPage.edge.test.tsx`: existing refusal test now expects
    6 distinct marked rows (1 profile + 5 animals) instead of 7 write counts.
  - `src/app/__tests__/storageStressRun.test.ts`: new `stressRowSetWritten` boundary tests.
- **Red-first:** the new page suite failed all 3 tests before the fix (first failure: the Clear
  confirm expected `Yes, remove 10 rows` and got the pre-fix count). After the fix the focused set
  (11 files / 80 tests) passed, `npx tsc --noEmit` exited 0, and the gates passed.
- **Housekeeping:** no temp branch or claim file from this chat remains; the pre-existing ignored
  `scratch/` CSVs were left untouched because they are not part of this change.
