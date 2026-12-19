SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# Storage Stress marked-count mixup 1 state page fresh-eyes read — 2026-12-18

**Last-Edited Timestamp:** 2026-12-19

## PART 1 — FOR HUMANS

This is a read-only fresh-eyes check of
[`docs/agent/state/stress-marked-count-mixup-1-2026-12-18.md`](../state/stress-marked-count-mixup-1-2026-12-18.md)
on fresh `origin/main` `6fb237e5e` (`6fb237e5ec00bed355d6093df5a11b4ccf97e8bf`), fetched on
2026-12-19. All 33 lines (1,998 bytes) were read. The page was added in `ce5299ab7` (parent
`e41316a4c`) and line 10 was changed in `ea885b4aa`; no later commit touched it. The target page,
code, plans and old wire entries were not edited; only this findings page, one row in each README
and one new `chats` wire entry are added. Both state rows already exist (`docs/README.md:145`,
`docs/agent/README.md:125`), so no state row was added.

**Result: 1 break — a cold reader is sent to a retired findings page for the defect row and failing
check.**

**Fix status (2026-12-19, fix round on fresh `origin/main` `7d317bd02`).** Break 1 is fixed in [`docs/agent/state/stress-marked-count-mixup-1-2026-12-18.md`](../state/stress-marked-count-mixup-1-2026-12-18.md): line 25 now names the defect row in git at `ea885b4aa^:docs/agent/findings/STRESS_MARKED_COUNT_MIXUP_1_2026-12-18.md:40-42` and the live failing-check file, and line 10 names the removed findings file, `ea885b4aa`, the retirement list line 96 and the old git path instead of pointing to itself. The page also now records the fix commit `ce5299ab7` and base `e41316a4c`, the other test paths (`storageStressPage.edge.test.tsx`, `storageStressRun.test.ts`, `storageStressWriteCost.test.ts`), the `PHONE_TEST_LIST.md` update, and the phone-recheck limit. Both state README rows did not repeat the wrong claim and are unchanged. The old wire entry is left as written history and a new `chats` wire entry records this fix. The break count stays 1 and the read below is kept as written.

**Breaks.**

1. **Line 25 sends the reader to a retired findings page for the defect row and failing check.**
   **Defect** says `STRESS-MARKED-COUNT-MIXUP-1` has its `row and failing check in the findings
   page`. That page, `docs/agent/findings/STRESS_MARKED_COUNT_MIXUP_1_2026-12-18.md`, is absent at
   the tip: `ea885b4aa` (2026-12-18T21:21:57Z) retired and removed it, and
   `docs/agent/state/findings-retirement-landed-2026-12-18.md:96` lists it among the deleted files.
   The defect row and failing check now exist only in git at
   `ea885b4aa^:docs/agent/findings/STRESS_MARKED_COUNT_MIXUP_1_2026-12-18.md:40-42`; the test file
   it names is live at `src/components/__tests__/storageStressPage.markedCount.test.tsx` (3 tests).
   Line 10 does mark the findings page retired, but its `see` target is this state page itself, so
   it gives no route to the retirement list or the old text. Smallest fix: in **Defect**, name the
   failing check path and result, and say the defect row is in git at
   `ea885b4aa^:docs/agent/findings/STRESS_MARKED_COUNT_MIXUP_1_2026-12-18.md:40-42`; in line 10,
   add that the file was removed in `ea885b4aa` and is listed at
   `docs/agent/state/findings-retirement-landed-2026-12-18.md:96`.

**What matched.**

- **Page history and dates.** `ce5299ab7` (`fix(stress): count only written generated rows for
  Clear`, 2026-12-18T01:14:14Z, parent `e41316a4c`) added the state page and findings page and
  changed 13 paths; `ea885b4aa` (2026-12-18T21:21:57Z) changed only line 10 on this page. Both are
  ancestors of `origin/main`. The target page is 33 lines, 1,998 bytes, blob
  `d1ba4742931bf80767aa7a5af11db350c4f08c5c`; the retired findings page at `ea885b4aa^` is 79 lines,
  5,881 bytes, blob `325ac81228cb40095873c00b5b4dae4e07435035`.
- **Counts and arithmetic.** `buildGrowthCounts` gives batch 11 (`11,543` animals) `1,154`
  breedings and `1,154` photos (`src/domain/storageStress.ts:514-517`), so batch 11 is 13,852 rows
  (`docs/agent/state/storage-stress-edge-cap.md:28`). The ten completed batches are 27,231 write
  counts, or 27,222 distinct rows after the shared profile is counted once (`Cleared removing 27,222
  rows`, `AskKim/buffy agent/PHONE_TEST_LIST.md:898`). The refused batch wrote its profile (shared), 11,543
  animals and 1,154 breedings, which is 12,697 new distinct rows; 27,222 + 12,697 = 39,919 distinct
  rows on disk. Each stated number matches the source and the page.
- **Pre-fix behavior.** At `ce5299ab7^`, the card count was
  `countClearableRows({ snapshotMarkedCount, rowsWrittenByThisPage: rowsWritten, cleared })`
  (`StorageStressPage.tsx:1108-1112`), which returns `Math.max(snapshotCount, writtenCount)`
  (`src/domain/storageStress.ts:701-712`), so it mixed the snapshot with the live progress counter.
  `handleFindEdge` put each batch into `edgeDatasetsRef` before writing it
  (`StorageStressPage.tsx:930`), so the refused batch's unwritten photos entered Clear's list. The
  Clear error path set `rows: 0, presetId: 'small'` (`StorageStressPage.tsx:1068`), and the failure
  sentence rendered `${RUN_LABELS[presetId]} run` with `small: 'Small'` (`PRESET_LABELS`,
  `StorageStressPage.tsx:126-140`), showing `Small run`.
- **Fix code.** `stressRowSetWritten` is at `src/app/storageStressRun.ts:111-127`; the marked-count
  memo is at `src/components/StorageStressPage.tsx:1142-1154` (line 1148); the fixed-run failure
  stores `stressRowSetWritten(dataset, lastProgress)` at line 818; the edge refusal stores
  `stressRowSetWritten(dataset, batchDone)` at line 960; `FailureReport` carries `elapsedMs` and
  `presetId: RunLabel | 'clear'` at lines 162-170, and the Clear failure sentence at lines 1675-1682
  reads `Clear stopped after <time> with <rows> rows removed. Message: <message>`. All match.
- **Tests and checks.** `storageStressPage.markedCount.test.tsx` has 3 tests; the edge refusal test
  expects 6 distinct rows (`storageStressPage.edge.test.tsx:157`); `stressRowSetWritten` boundary
  tests are in `src/app/__tests__/storageStressRun.test.ts:113-142`. A focused run at the tip on the
  same 11 files (`storageStressPage.*.test.tsx` x8, `storageStressRun.test.ts`,
  `storageStress.test.ts`, `storageStressWriteCost.test.ts`) gave 11 files / 80 tests pass; none of
  those 11 files or the changed source files differ from `ce5299ab7`. `npx tsc --noEmit` and
  `npm run verify:gates` were not replayed.
- **README rows and wire entry.** Both state rows exist (`docs/README.md:145`,
  `docs/agent/README.md:125`), links resolve and summaries match the page. The old wire entry at
  `docs/agent/team/wire/chats.md:1153-1158` has the same defect, fix, red-first 3/3, 11 files / 80
  tests, tsc and gates. It predates the retirement and is left as written history.
- **No-change list.** `ce5299ab7` did not touch `src/domain/storageStress.ts`,
  `scripts/chunk-budget.json`, `prompts/**`, `.github/**`, gates or boot-locked files, and the
  Clear success path still calls `releaseStressCopies`; the Edge report's `rows` is still the
  completed-batch total (`StorageStressPage.tsx:986-997`, shown at lines 1511-1516). The page's
  no-change list is true.

**Notes (not counted as breaks).**

- **Retired line 10 is the sweep's standard self-carrier line.** It matches the line on
  `admin-quick-add-1-2026-12-18.md`, `herd-nobreed-filter-1-2026-12-18.md`,
  `new-user-onboarding-tidy-1-2026-12-18.md` and other state pages; "retired 2026-12-18" is true
  and the retirement record lists the file at
  `docs/agent/state/findings-retirement-landed-2026-12-18.md:96`. Its self-reference is covered in
  break 1 only as the missing route to the old defect row.
- **No fix commit or base named.** The page names no fix commit (`ce5299ab7`), no base
  (`e41316a4c`) and no merge hash; the two README rows name base `e41316a4c`. This is missing
  traceability, not a wrong claim.
- **Missing limits.** The retired findings page said the changed page was not reopened on a
  physical phone in that run, and the wire entry says Kim's Cricket Icon 5 build still needs a
  recheck of Clear counts after a refused Edge run. The state page does not record that limit.
- **Missing test paths and docs list.** Only the marked-count test path is named; the edge
  expectation is in `storageStressPage.edge.test.tsx`, the `stressRowSetWritten` tests are in
  `src/app/__tests__/storageStressRun.test.ts`, and the focused 11-file set also includes
  `src/storage/__tests__/storageStressWriteCost.test.ts`. `ce5299ab7` also changed
  `AskKim/buffy` `agent/PHONE_TEST_LIST.md`, `KNOWLEDGE_BASE.md` and both READMEs; the page does not name
  them.
- **Singular photo.** The refused batch had 1,154 unwritten photos; "the photo that was never
  written" is the row/table shorthand the old findings page also used (line 35), not a count error.
- **UTC date.** The title date 2026-12-18 is the UTC commit date (`ce5299ab7` 01:14Z =
  2026-12-17 19:14 CST); the wire entry is 2026-12-17 19:02 CST. Both are correct in their zones.

**What could not be checked.**

- The red-first failing run on `ce5299ab7^` (3/3), the old-tree `npx tsc --noEmit` and
  `npm run verify:gates` runs were not replayed. Kim's phone observation of 27,231 reported rows and
  39,919 rows now marked was taken from the retired findings page and the wire entry; the arithmetic
  was cross-checked against source, but no phone run was repeated.

## PART 2 — FOR AI / DEVELOPERS

**Basis.** Fresh `origin/main` `6fb237e5ec00bed355d6093df5a11b4ccf97e8bf` (`6fb237e5e`), fetched
2026-12-19. Target page `docs/agent/state/stress-marked-count-mixup-1-2026-12-18.md`: 33 lines,
1,998 bytes, blob `d1ba4742931bf80767aa7a5af11db350c4f08c5c`; added in `ce5299ab7`
(2026-12-18T01:14:14Z, parent `e41316a4cb1c965b891a69f40ad99053527460ef`), line 10 changed in
`ea885b4aac41c35afe5ec2b42279ec1a25f6f9ee` (2026-12-18T21:21:57Z). Old findings page at
`ea885b4aa^`: 79 lines, 5,881 bytes. Read-only on the target page; docs only.

**Break count.** 1.

**Break 1 — dead pointer to the retired defect row and failing check (line 25, with line 10).**
`docs/agent/findings/STRESS_MARKED_COUNT_MIXUP_1_2026-12-18.md` is absent
(`test -e ...` -> absent); `ea885b4aa` deleted it; the retirement list names it
(`docs/agent/state/findings-retirement-landed-2026-12-18.md:96`). The old page's defect row and
failing check are at `ea885b4aa^:docs/agent/findings/STRESS_MARKED_COUNT_MIXUP_1_2026-12-18.md:40-42`
and the failing test file is live at `src/components/__tests__/storageStressPage.markedCount.test.tsx`.
Line 10's `see` path resolves to the state page itself. Smallest fix: name the live test path and
the git path of the defect row in **Defect**, and add the retirement record line and commit to line
10.

**Commands run.** `git log --all --format='%h %cI %s' -- <page>`; `git show ce5299ab7 --stat`;
`git show ce5299ab7 -- src/components/StorageStressPage.tsx`; `git show ce5299ab7^:<files>`;
`git merge-base --is-ancestor`; `nl -ba`; `wc -l -c`; source reads of `StorageStressPage.tsx`,
`src/app/storageStressRun.ts`, `src/domain/storageStress.ts`, the three test files and
`AskKim/buffy` `agent/PHONE_TEST_LIST.md`; focused Vitest run of the 11 stress files (11 files / 80 tests
pass); `npm run audit:docs -- --check`, `npm run verify:agent-doc-links`, `npm run verify:wire`,
`npm run verify:wire-index` and `git diff --check` after this docs-only change.
