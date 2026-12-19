SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# S7c cloudAppFolderSync refusals state page fresh-eyes read — 2026-12-18

**Last-Edited Timestamp:** 2026-12-19

## PART 1 — FOR HUMANS

This is a read-only fresh-eyes check of
[`docs/agent/state/s7c-cloud-app-folder-sync-refusals-2026-12-18.md`](../state/s7c-cloud-app-folder-sync-refusals-2026-12-18.md)
on fresh `origin/main` `47b1bf3a1` (`47b1bf3a1aeffce96a9c5ee1352239b44956f65a`), fetched on
2026-12-19. All 71 lines (58 non-blank, 4,497 bytes) were read. The page was added in `4ad6cc117`
(parent `148712d5c`) and has only that one commit. The target page, code, workflows, plans and old
wire entries were not edited; only this findings page, one row in each README and one wire entry
are added. The target state page already has rows in `docs/README.md:153` and
`docs/agent/README.md:132`, so no state row was added.

**Result: 6 breaks.**

**Fix status (2026-12-19, fix round on fresh `origin/main` `7d317bd02`).** All 6 breaks are fixed
in [`docs/agent/state/s7c-cloud-app-folder-sync-refusals-2026-12-18.md`](../state/s7c-cloud-app-folder-sync-refusals-2026-12-18.md)
and the cited `docs/agent/rules/COVERAGE.md:297` row in `5e8ab5a7e` (break count stays 6): break 1
names `2a86cd1f9` as the 20-test commit; break 2 adds the generated bookkeeping files
(`KNOWLEDGE_BASE.md`, `docs/agent/state/REMAINING_WORK.md`, `src/app/adminPlanRunSummary.ts`) and
qualifies the Changed/No-other-changes lines as no hand-authored source change; break 3 says the
`storageBacklogResiduals.test.ts` failure came from the branch base before `ca4598242` and passes
82 tests at the tip; break 4 uses the current lines (621 inside the function at 620, caller
656-658, entry guard 753-758, duplicate guard 768-771), cites
`docs/agent/rules/COVERAGE.md:297`, and that row is updated to the same lines; break 5 rewrites the
Row bullet as history (S7b/S8b `[TODO]` at `4ad6cc117`, closed in `8ce2b5d09`/`9b3fb3294`, plan
removed in `42b1ee991`); break 6 records the landing in merge `1602b1016` (queue branch
`queue-1797588228632-a262787`) and keeps the CI failure as dated history. Both README state rows
(`docs/README.md`, `docs/agent/README.md`) are moved with the page. The old wire entry is left as
written history; a new chats wire entry records this fix. The read below is kept as written.

**Breaks.**

1. **Lines 14-15 credit the 20-test proof file to the wrong commit.** The page says
   `cloudAppFolderSyncRefusals.test.ts` "had already landed with 20 tests in `56376e501` (merged
   `9139299ff`)". `git show --stat 56376e501` shows `56376e501 test(storage): cover the rest of
   the vet PDF folder (S8b)` changed only `src/storage/__tests__/vetDocsFolderInternals.test.ts`
   (+355 lines); it did not touch the proof file. The proof file was added in `2a86cd1f9`
   (2026-12-13 15:20:27Z, parent `c1e9e9ac7`, `test(storage): cover the cloud app-folder sync
   refusals (S7c)`) with 20 tests (`git show 2a86cd1f9:src/storage/__tests__/cloudAppFolderSyncRefusals.test.ts | rg -c '^\s*it\('`
   printed `20`), and `2a86cd1f9` is inside merge `9139299ff` (2026-12-13 15:24:42Z) and
   `origin/main`. Smallest fix: replace `56376e501` with `2a86cd1f9`; the merge hash
   `9139299ff` stays right.
2. **Lines 19 and 70-71 say tests and docs only and no source or other file changed, but the test
   commit also changed three generated bookkeeping files, including a source file.**
   `git show --numstat --format= 148712d5c` lists `KNOWLEDGE_BASE.md` (1 changed line: test lines
   231,332 to 231,632), `docs/agent/state/REMAINING_WORK.md` (2 changed lines: 36 to 35 open rows,
   27 to 28 `[DONE]`), `src/app/adminPlanRunSummary.ts` (1 changed line: `openSteps` 36 to 35) and
   the proof file (300 added lines). The page's "Changed (tests and docs only, no source change)"
   and "No other changes: no source ... changed" omit all three; `src/app/adminPlanRunSummary.ts`
   is a generated plan-summary source file, not a hand edit. Smallest fix: add a bullet naming
   `KNOWLEDGE_BASE.md`, `docs/agent/state/REMAINING_WORK.md` and
   `src/app/adminPlanRunSummary.ts` as generated bookkeeping changes, and qualify the line as "no
   hand-authored source change".
3. **Lines 34-35 call `storageBacklogResiduals.test.ts` a failing test on current `main`, but it
   passes on the current tree.** At `47b1bf3a1`,
   `npx vitest run src/storage/__tests__/storageBacklogResiduals.test.ts` passed 1 file / 82 tests.
   `ca4598242` (2026-12-18 07:58:23Z, `fix(test): repair the red main unit suite`) repaired that
   test on main by stamping its IndexedDB entry with `Date.now()`, and it is not an ancestor of
   `148712d5c` or `4ad6cc117` (`git merge-base --is-ancestor ca4598242 4ad6cc117` returned no).
   The failure the measurement saw was therefore the un-rebased branch base, not "current
   `main`". Smallest fix: say the one unrelated failure came from the branch base before
   `ca4598242` (or drop "on current `main`") and note that the file passes 82 tests on the current
   tip.
4. **Lines 50-53 and 65 cite old dark-statement lines, and the COVERAGE row repeats the old
   lines under a bare filename.** At the tip `nl -ba src/storage/cloudAppFolderSync.ts` shows line
   614 is `function createCloudSyncTransport`, line 650 is a JSDoc comment, line 763 is
   `rawPending = ss.getItem(...)`; `isAndroidWrapperHost` is at 620-624 with the
   `typeof window === 'undefined'` return at 621; its caller `resolveCloudOAuthRedirectUri` starts
   at 656, returns on the missing window at 657 and calls the helper at 658; in
   `consumeCloudOAuthPkceCallback` the entry guard returns `{ handled: false }` at 753-758 and the
   duplicate state-prefix guard is at 768-771. The page was written at `4ad6cc117`, when 614, 650
   and 763 matched the old source; later `6951816db` (2026-12-19 02:44:13Z, `fix(network): record
   clock skew only from accepted responses (NETWORK-GAIN-LOSS-1-N, -X)`) changed the file and
   shifted them. Line 65 says `COVERAGE.md`, with no root file of that name; the row is
   `docs/agent/rules/COVERAGE.md:297`, and it still repeats lines 614 and 763 and the old caller
   lines 651/650. Smallest fix: update the two bullets to the current lines (guard at 621 inside
   the function at 620; caller at 656-658; entry guard at 753-758; duplicate guard at 768-771),
   cite `docs/agent/rules/COVERAGE.md:297`, and plan the same line update for that row. Lines 83
   and 264 still match the current source and their reasons still match.
5. **Lines 59-62 describe the plan file and its S7b/S8b rows as current, but the plan was removed
   and both sibling rows closed.** `docs/plans/workorder-coverage-repo-sweep-3.yaml` does not
   exist at the tip (`test -e` failed). `9b3fb3294` (2026-12-18 08:14:08Z, `docs(coverage): mark M2
   S8b vet folder row done with measured pair`) closed S8b, `8ce2b5d09` (2026-12-18 22:01:48Z,
   `docs(plans): close M2 S7b row with coverage pair`) closed S7b, and `42b1ee991` (2026-12-18
   22:02:09Z, `chore(plans): remove finished coverage sweep plan`) deleted the finished plan
   (`git show --stat 42b1ee991` shows 117 deletions in that file). At `4ad6cc117` the plan had S7c
   `[DONE]`, S7b and S8b `[TODO]` and the other split rows `[DONE]` as the page says; just before
   deletion S7b, S7c and S8b were all `[DONE]`. Smallest fix: rewrite the Row bullet as history:
   at `4ad6cc117` S7c was `[DONE]` with S7b/S8b `[TODO]`; S8b closed in `9b3fb3294`, S7b closed
   in `8ce2b5d09`, and the finished plan was removed in `42b1ee991`, so no live row remains.
6. **Lines 67-69 say the page is NOT landed and the branch was pushed instead of queued, but the
   commit and branch head are in `origin/main`.** `git merge-base --is-ancestor 4ad6cc117
   origin/main` and `git merge-base --is-ancestor 49b9987be origin/main` both returned yes. The
   earliest first-parent main merge containing the page commit is
   `1602b10162aac144f5939b842a3b6cccf93fc39f` (2026-12-18 10:04:34Z, `Merge remote-tracking
   branch 'origin/queue-1797588228632-a262787'`): parent1 `25878640d` does not contain the page
   commit, parent2 `a262787` contains branch head `49b9987be`, and it is the first main merge in
   `git rev-list --reverse --first-parent --merges origin/main` that contains `4ad6cc117`. The CI
   run `50250893332` failure on `6a1b61fef` was true when the page was written; it is not the
   landing state now. Smallest fix: change Landing to landed via `1602b1016` (queue branch
   `queue-1797588228632-a262787`, 2026-12-18 10:04:34Z), keep the CI failure only as dated
   history, and move the two README state rows with the page (both repeat the old dark-line list;
   `docs/README.md:153` also repeats the pushed/CI-red note).

**What matched.**

- **Base and page history.** The target page is 71 lines, 58 non-blank, 4,497 bytes, blob
  `f2cfa277939afbbe072297e56facac042a505b45`; it has one commit, `4ad6cc117` (parent `148712d5c`,
  2026-12-18 08:14:10Z), changing `docs/agent/README.md`, `docs/agent/rules/COVERAGE.md`, the new
  state page and `docs/plans/workorder-coverage-repo-sweep-3.yaml`. At that commit the plan row had
  S7c `[DONE]`, S7b and S8b `[TODO]`, and S1b/S2b/S4b/S5b/S6b `[DONE]` on 2026-12-17, exactly as
  the page says (later status changes are break 5).
- **Proof file and added tests.** `src/storage/__tests__/cloudAppFolderSyncRefusals.test.ts`
  exists with 29 tests at the tip and passes (`npx vitest run
  src/storage/__tests__/cloudAppFolderSyncRefusals.test.ts` passed 1 file / 29 tests). `2a86cd1f9`
  has 20 tests; `148712d5c` has 29. The test mocks only `../crashLogger`, not the module under
  test. The three required shapes are asserted (401 clears the memory token and names the error;
  200 with an empty delta body is skipped and merges nothing; the resumed sync pulls only the
  peer's chunk and leaves its own queued chunk alone). The nine added test names match the page's
  list (ring cap and oldest eviction, Android wrapper plus Tauri loopback and missing window,
  native refusal sentences, browser-URL provider error plus redirect fallback and non-Error
  failure, plain transport failure, stored breaker without status code, omitted host
  clock/visibility defaults, memory-token background run, provider fallback fields).
- **Measured-pair arithmetic.** The page's 120 to 121 files and 1,193 to 1,222 tests add up to
  the +29 tests and +1 file claimed; the full storage suite pair was not replayed. The target
  test file passes 29 tests at the tip (line 40-41 claim).
- **Dark lines 83 and 264.** Both line numbers still match the tip, and the reasons still match
  `src/storage/cloudAppFolderSync.ts` (the download loop checks `seenNames` before remembering a
  name; both `appendUploadedOpIds` callers pass a non-empty list). The no-fake-test statement is
  consistent with the listed unreachable guards.
- **CI, branch and claims at the time.** CI run `50250893332` failed on `6a1b61fef`; the branch
  `freebuff/936944802a14be451558b1c` exists at head `49b9987be`; `docs/plans/claims` at
  `4ad6cc117` held no S7c claim (only its README and the Android sign-in claim). The page's claim
  that no claim was held for this order and none is left matched.
- **State rows.** The target state rows already exist in both READMEs at `docs/README.md:153`
  and `docs/agent/README.md:132`; no state row was added. Both rows repeat the old dark-line list
  (83, 264, 614, 763), and `docs/README.md:153` also says the row is pushed with main CI red; the
  fix round should move them with the page.

## PART 2 — FOR AI / DEVELOPERS

**Basis.** Fresh `origin/main` `47b1bf3a1aeffce96a9c5ee1352239b44956f65a`, fetched 2026-12-19.
Target page 71 lines, 58 non-blank, 4,497 bytes, blob
`f2cfa277939afbbe072297e56facac042a505b45`; one commit `4ad6cc117`, no edits after it.

**Checks run.** Read all 71 target lines; `git show --stat`, `--numstat`, name-status and diffs on
`4ad6cc117`, `148712d5c`, `2a86cd1f9`, `56376e501`, `9139299ff`, `6951816db`, `9b3fb3294`,
`8ce2b5d09`, `42b1ee991`, `1602b1016` and `ca4598242`; `git merge-base --is-ancestor` for the page
commit, branch head, `2a86cd1f9` and `ca4598242`; source reads at the tip and at `4ad6cc117`;
`docs/agent/rules/COVERAGE.md:297`; both README tables and state rows; ran
`npx vitest run src/storage/__tests__/cloudAppFolderSyncRefusals.test.ts` (29 passed) and
`npx vitest run src/storage/__tests__/storageBacklogResiduals.test.ts` (82 passed). The full
storage measurement pair was not replayed. No target page, code, workflow, plan or old wire entry
changed.

**Break count.** 6: wrong 20-test commit (`56376e501` vs `2a86cd1f9`); generated bookkeeping files
omitted from Changed/no-source-changes; stale `storageBacklogResiduals.test.ts` failing-on-main
claim; stale dark line refs 614/650/740/763 and bare `COVERAGE.md` path (with stale COVERAGE row);
removed plan file and stale S7b/S8b statuses; stale NOT-landed/CI-red status (now landed in
`1602b1016`).

**Fix round (2026-12-19).** State page fix `5e8ab5a7e` on top of `origin/main` `7d317bd02` fixes
breaks 1-6 as recorded in PART 1, moves both README state rows and updates
`docs/agent/rules/COVERAGE.md:297`. This fix-status block, this note and one new `chats` wire
entry are added in the follow-up docs commit. Checks re-run on the fix tree:
`npm run audit:docs -- --check`, `npm run verify:agent-doc-links`, `npm run verify:wire`,
`npm run verify:wire-index`, `npm run verify:gates`, `git diff --check`.
