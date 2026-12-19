SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# S8b vetDocsFolder internals state page fresh-eyes read — 2026-12-18

**Last-Edited Timestamp:** 2026-12-19

## PART 1 — FOR HUMANS

This is a read-only fresh-eyes check of
[`docs/agent/state/s8b-vet-docs-folder-internals-2026-12-18.md`](../state/s8b-vet-docs-folder-internals-2026-12-18.md)
on fresh `origin/main` `b4ff5f9da` (`b4ff5f9da0cb1665e6ef28bc828d49717d09de78`), fetched on
2026-12-19. All 73 lines (59 non-blank, 4,708 bytes) were read. The page was added in `9b3fb3294`
(parent `fb83c41cf`) and has only that one commit. The target page, code, plans and old wire
entries were not edited; only this findings page, one row in each README and one wire entry are
added. The target state page already has rows in `docs/README.md:157` and
`docs/agent/README.md:136`, so no state row was added.

**Result: 5 breaks.**

**Fix status (2026-12-19, fix round on fresh `origin/main` `d4e362948`, commit `4d0badddd`).** All 5 breaks are fixed in [`docs/agent/state/s8b-vet-docs-folder-internals-2026-12-18.md`](../state/s8b-vet-docs-folder-internals-2026-12-18.md):

- **Break 1 fixed** in `4d0badddd`: the 6 new Arms tests bullet now says "the restricted and preferred wiki-source writes and a language change".
- **Break 2 fixed** in `4d0badddd`: the heading now qualifies tests, docs and generated bookkeeping only with no hand-authored source change; a new bullet names `KNOWLEDGE_BASE.md`, `docs/agent/state/REMAINING_WORK.md` and `src/app/adminPlanRunSummary.ts` as generated summaries; and the No other changes line says no hand-authored source.
- **Break 3 fixed** in `4d0badddd`: the measured pair is date-stamped at `9b3fb3294`; the caveat is dated history from the branch base before `ca4598242`; and the fresh-tip run at `b4ff5f9da` (124 files, 1,325 tests, 0 failed, no flag, 82 tests for `storageBacklogResiduals.test.ts`) is stated. Both state README rows drop the stale caveat and repeat the accurate tests/bookkeeping and measured-at facts.
- **Break 4 fixed** in `4d0badddd`: the Row bullet now records S8b `[DONE]` at `9b3fb3294`, S7c closed `4ad6cc117`, S7b closed `8ce2b5d09`, and the plan removed in `42b1ee991`, with no live row or plan file.
- **Break 5 fixed** in `4d0badddd`: the COVERAGE bullet now cites `docs/agent/rules/COVERAGE.md:282` instead of bare `COVERAGE.md`.

Both README rows for this findings page now note this fix round. The old wire entry is left as written history; a new `chats` wire entry records the fix. The read below is kept as written and the break count stays 5.

**Breaks.**

1. **Line 31 overstates the wiki-source writes in the no-`localStorage` test.** The page says the
   6 new Arms tests cover "the three wiki-source writes and a language change when there is no
   `localStorage` at all". The test at `src/storage/__tests__/vetDocsFolderArms.test.ts:142-157`
   makes two wiki-source writes, `addCustomRestrictedWikiSource` at line 145 and
   `addCustomPreferredWikiSource` at line 149, and then one language change,
   `setAllowedWikiLanguages(['fr'])` at line 156. That is two wiki-source writes and one language
   change, not three writes. Smallest fix: replace "the three wiki-source writes" with "the
   restricted and preferred wiki-source writes" (or "the two wiki-source writes").
2. **Lines 21 and 72-73 say tests and docs only and no source changed, but the two commits also
   changed generated bookkeeping files, including a source file.** `git show --numstat --format=
   fb83c41cf 9b3fb3294` lists `KNOWLEDGE_BASE.md` (1/1), `docs/agent/state/REMAINING_WORK.md`
   (4/4), `src/app/adminPlanRunSummary.ts` (4/4) and the Arms test (151/4) in `fb83c41cf`, and
   `docs/README.md` (1/0), `docs/agent/README.md` (1/0), `docs/agent/rules/COVERAGE.md` (1/0),
   `docs/agent/state/REMAINING_WORK.md` (4/4), the new state page (73/0), wire `INDEX.md` (1/1),
   wire `bo.md` (6/0), the plan YAML (3/3) and `src/app/adminPlanRunSummary.ts` (5/5) in
   `9b3fb3294`. The page's "Changed (tests and docs only, no source change)" and "No other
   changes: no source ... file changed" omit all three generated bookkeeping files;
   `src/app/adminPlanRunSummary.ts` is a generated plan-summary source file, not a hand edit (its
   `claimedNow`, `freePlans`, `claimedBy`, `claimState` and `openSteps` values changed). Smallest
   fix: add a bullet naming `KNOWLEDGE_BASE.md`, `docs/agent/state/REMAINING_WORK.md` and
   `src/app/adminPlanRunSummary.ts` as generated bookkeeping changes, and qualify the line as "no
   hand-authored source change".
3. **Lines 38-49: the failing-test caveat and measured-pair counts are stale at the current tip.**
   At `b4ff5f9da`, `npx vitest run src/storage/__tests__ --coverage
   --coverage.include=src/storage/vetDocsFolder.ts` (the exact command without
   `--coverage.reportOnFailure`) exits 0, passes 124 files and 1,325 tests, and prints the
   coverage table: statements 99.02 (306/309), branches 94.54 (208/220), functions 100.00
   (54/54), lines 99.31 (288/290).
   `npx vitest run src/storage/__tests__/storageBacklogResiduals.test.ts` passes 1 file and 82
   tests. `ca4598242` (2026-12-18 07:58:23Z, `fix(test): repair the red main unit suite`) repaired
   that test on main, and it is not an ancestor of `9b3fb3294` (`git merge-base --is-ancestor
   ca4598242 9b3fb3294` returned no), so the failure the measurement saw came from the un-rebased
   branch base, not from current main or this environment. The page's 121 files, 1,213 tests
   before and 1,219 tests after with 1 failed no longer match the current tip (124 files, 1,325
   tests, 0 failed), although the after percentages still match the run above. Smallest fix:
   reword the caveat as dated history from the branch base before `ca4598242` (or drop it and the
   flag), and date-stamp the before/after pair at `9b3fb3294` or add the current tip counts; keep
   the percentage pair. Both README state rows repeat the `--coverage.reportOnFailure` failure
   caveat, and wire `docs/agent/team/wire/bo.md:136-138` repeats the counts, the failing test and
   the S7b/S7c `[TODO]` claim; the fix round should move those with the page.
4. **Lines 63-65 describe the plan file and the S7b/S7c statuses as current, but the plan was
   removed and both sibling rows closed.** `docs/plans/workorder-coverage-repo-sweep-3.yaml` does
   not exist at the tip (`test -e` failed). `42b1ee991` (2026-12-18 22:02:09Z, `chore(plans):
   remove finished coverage sweep plan`) deleted it. At `9b3fb3294`, S8b was `[DONE]` and S7b and
   S7c were `[TODO]` as the page says; after that, S7c closed in `4ad6cc117` (2026-12-18
   08:14:10Z, `docs(coverage): mark M2 S7c done and record the unreachable arms (S7c)`), S7b
   closed in `8ce2b5d09` (2026-12-18 22:01:48Z, `docs(plans): close M2 S7b row with coverage
   pair`), and the finished plan was removed in `42b1ee991`. Smallest fix: rewrite the Row bullet
   as history: S8b was marked `[DONE]` in `9b3fb3294` while S7b/S7c stayed `[TODO]`; all three are
   now closed and the plan file is gone, so no live row remains.
5. **Line 71 names a bare `COVERAGE.md` path that does not exist at the repository root.** `test
   -e COVERAGE.md` failed; the only file is `docs/agent/rules/COVERAGE.md`, and the
   unreachable-arm row is at line 282. Line numbers 502 and 524-525 still match
   `src/storage/vetDocsFolder.ts` and the row text. Smallest fix: cite
   `docs/agent/rules/COVERAGE.md:282` instead of bare `COVERAGE.md`.

**What matched.**

- **Base and page history.** The target page is 73 lines, 59 non-blank, 4,708 bytes; it has one
  commit, `9b3fb3294` (parent `fb83c41cf`, 2026-12-18 08:14:08Z), with no later edits.
- **Commit and test counts.** `56376e501` (2026-12-13 15:20:31Z, `test(storage): cover the rest of
  the vet PDF folder (S8b)`) added `src/storage/__tests__/vetDocsFolderInternals.test.ts` with 18
  tests; `9139299ff` (2026-12-13 15:24:42Z) is a merge commit with `56376e501` as first parent.
  The four target test files have 18, 19, 5 and 11 tests (`vetDocsFolderInternals.test.ts`,
  `vetDocsFolderBranches.test.ts`, `vetDocsFolder.test.ts`, `vetDocsFolderArms.test.ts`).
  `fb83c41cf` (2026-12-18 08:11:48Z) extended `vetDocsFolderArms.test.ts` from 5 to 11 tests; its
  six added test names at lines 142, 161, 174, 202, 219 and 232 match the six items listed on the
  page (except the wiki-write count in break 1). No mock or spy on `vetDocsFolder.ts` itself was
  found in the four test files; the switches are at `window.showDirectoryPicker`, `localStorage`
  and `setVetDocsHandleForTest`.
- **Harness coverage claims.** The 18 Internals tests cover the listed picker throw, no window,
  no picker, refused read permission, cancelled picker, blank picked name, reauthorize with
  nothing saved, refresh after lost permission, disconnect with no note, unlistable root, corrupt
  or empty wiki lists, built-in entries, the domain-suffix merge, blocked `localStorage` writes
  and the blocked change event. The stated keeper-facing assertions match the test expectations,
  and the 6 new Arms tests cover the picker with no `requestPermission` and blank default name
  `Veterinary PDFs`, the saved handle with no `requestPermission`, domain/suffix names, the
  legacy-id preferred update and zero PDF metadata fallbacks as listed.
- **Dark lines and reasons.** `src/storage/vetDocsFolder.ts:502` is
  `if (entry.kind !== 'directory') return null;`; the only caller is at line 540 inside
  `if (handle.kind === 'directory')` at line 538. Lines 523-525 are the `entries.length >=
  maxEntries` guard at the top of `visit` (the page and COVERAGE row cite the unreachable body at
  524-525); the loop-head cap is at lines 530-533, and the initial call starts at 0 against
  `Math.max(1, ...)` at line 513. `docs/agent/rules/COVERAGE.md:282` has the matching row.
- **Measured coverage after the run.** The after percentages and counts on lines 48-49 match the
  current run: statements 99.02 (306/309), branches 94.54 (208/220), functions 100.00 (54/54),
  lines 99.31 (288/290). The before percentages were not replayed on the old tree; their
  arithmetic adds 6 tests and 13 branches to the after pair.
- **State rows and wire.** Both state rows already exist at `docs/README.md:157` and
  `docs/agent/README.md:136`; no state row was added. Wire `bo.md:136-138` matches the date and
  landing record, but repeats the stale caveat and counts noted in breaks 3 and 4.
- **What could not be checked.** The before half of the measured pair was not replayed at
  `9b3fb3294`; the full suite at the current tip was replayed. No browser or UI check applies to
  this docs-only read.

## PART 2 — FOR AI / DEVELOPERS

**Basis.** Fresh `origin/main` `b4ff5f9da0cb1665e6ef28bc828d49717d09de78`, fetched 2026-12-19.
Target page 73 lines, 59 non-blank, 4,708 bytes; one commit `9b3fb3294`, no edits after it. State
rows at `docs/README.md:157` and `docs/agent/README.md:136` (base tree).

**Checks run.** Read all 73 target lines; `git show --numstat`, `--stat` and diffs on `fb83c41cf`,
`9b3fb3294`, `42b1ee991`, `56376e501`, `9139299ff`, `4ad6cc117`, `8ce2b5d09` and `ca4598242`;
`git merge-base --is-ancestor ca4598242 9b3fb3294`; source reads of `src/storage/vetDocsFolder.ts`
lines 498-545; `docs/agent/rules/COVERAGE.md:282`; test names and assertions in the four test
files, including `vetDocsFolderArms.test.ts:142-157`; both README state rows and wire `bo.md`;
ran `npx vitest run src/storage/__tests__ --coverage
--coverage.include=src/storage/vetDocsFolder.ts` (124 files / 1,325 tests passed, exit 0, coverage
table printed) and `npx vitest run src/storage/__tests__/storageBacklogResiduals.test.ts` (1 file /
82 tests passed). The before half of the measured pair was not replayed. No target page, code,
plan or old wire entry changed.

**Break count.** 5: wrong "three wiki-source writes" count in the no-localStorage test;
generated bookkeeping files omitted from Changed/no-source claim; stale
`storageBacklogResiduals.test.ts` failing/`--coverage.reportOnFailure` caveat and stale
measured-pair counts; removed `workorder-coverage-repo-sweep-3.yaml` with stale S7b/S7c statuses;
bare `COVERAGE.md` path (row at `docs/agent/rules/COVERAGE.md:282`).
