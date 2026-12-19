SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# Red main seven tests state page fresh-eyes read — 2026-12-19

**Last-Edited Timestamp:** 2026-12-19

## PART 1 — FOR HUMANS

This is a read-only fresh-eyes check of
[`docs/agent/state/red-main-seven-tests.md`](https://github.com/AskKim/buffy/blob/main/agent/archive/state/red-main-seven-tests.md)
on fresh `origin/main` `1f146f031a6bac3a36983634e7695b24da2beb94`, fetched on 2026-12-19. All 65
lines (55 non-blank, 4,084 bytes) were read. The page was added in `d9b3fd983` (2026-12-14
22:13:46 UTC, parent `ce2468e05`) and last changed in `e82fe258d` (2026-12-17 09:55:11 UTC, which
rewired the empty-state audit pointer to `AskKim/buffy`); blob
`70f076c5e6067a2e23ca270c2fdc2d10c2df6651`. The target state page, code, tests, plans and old wire
entries were not edited; only this findings page, one row in each README and one `chats` wire entry
are added. The target state page already has rows in `docs/README.md:446` and
`docs/agent/README.md:407`, so no state row was added.

**Result: 4 breaks.**

**Fix status (2026-12-19, fix round on fresh `origin/main` `7410aa499`, commit `93bcf52c9`).** All 4
breaks are fixed in [`docs/agent/state/red-main-seven-tests.md`](https://github.com/AskKim/buffy/blob/main/agent/archive/state/red-main-seven-tests.md)
in `93bcf52c9` (break count stays 4): break 1 records the landing merge `10ef1185f` and queue branch
`queue-1797286728813-8579059`; break 2 changes "four test files" to "three test files"; break 3
names the two extra test files and adds the state page, its `docs/README.md` row and the generated
`KNOWLEDGE_BASE.md` refresh; break 4 replaces the rule-duplication counts with fresh tip output (54
sources, 1,376 blocks, 78 in the pinned carriers). Both state README rows were already present and
accurate, so no state row moved. The read below is kept as written; a new `chats` wire entry records
this fix.

**Breaks.**

1. **Lines 17, 18 and 22 say the fix is in flight and the next step is still to land, but it
   landed on 2026-12-14.** The page says "What is in flight: the check run and the landing through
   the Merge Train", "the Merge Train lands the commit" and "The next exact step: run
   `npm run verify:fast`, then `npm run land`". `git merge-base --is-ancestor d9b3fd983 origin/main`
   returns yes. The first main merge containing `d9b3fd983` is
   `10ef1185f1cb2bed4ff9ac956a8c57ab194fbf62` (2026-12-14 22:19:11 UTC, `Merge remote-tracking
   branch 'origin/queue-1797286728813-8579059'`); its second parent
   `857905917cfad157985c9ec6e731bbbdeb32b0c9` (22:17:23 UTC, `Merge remote-tracking branch
   'origin/main' into land/red-main-seven`) contains `d9b3fd983`. Smallest fix: record the landing
   merge `10ef1185f` and queue branch `queue-1797286728813-8579059`, and keep the verify/land
   line only as dated history.
2. **Lines 19-21 say the job changed "the four test files and one source file below", but only
   three of the four named test files changed.** `git show --numstat --format= d9b3fd983` lists no
   change to `src/components/__tests__/componentsBindingResiduals.test.tsx`; its test passed from
   the `src/components/external-importer/useExternalImporterBindings.tsx` fix alone. The changed
   named test files are `externalImporterPanel.deep.render.test.tsx`,
   `adminScreen.render.test.tsx` and `homeSpeciesScreenFlows.render.test.tsx`, plus the two extra
   files `src/app/__tests__/offlineDeepLinks.test.ts` and
   `src/domain/__tests__/sweepParity.test.ts`. Smallest fix: change "four test files" to "three
   test files".
3. **Lines 19-21 also omit the new state page, `docs/README.md` and the generated
   `KNOWLEDGE_BASE.md` changed by the fix commit.** The same numstat lists
   `docs/agent/state/red-main-seven-tests.md` (65 added lines), `docs/README.md` (1 added row) and
   `KNOWLEDGE_BASE.md` (3 changed lines each way: source lines 241,002 to 241,008, test lines
   194,265 to 194,281, `src/components/` 99,658 to 99,664). The page's file list names none of
   them. Smallest fix: add the state page and the `docs/README.md` row, and name the generated
   `KNOWLEDGE_BASE.md` refresh.
4. **Lines 60-62 quote stale rule-duplication scan counts.** The page says the scan finds no
   duplicate block "(57 sources, 1365 blocks)". At the current tip,
   `npx tsx scripts/verify-rule-duplication.ts` prints `[verify:rule-duplication] PASS — 54 rule
   source(s), 1376 block(s) (78 in the pinned carriers), no block repeated across files.` At
   `d9b3fd983` the same script printed 55 sources and 1,278 blocks;
   `docs/agent/state/red-main-rule-duplication-sweep-parity.md` records 58 sources and 1,379
   blocks at `656fba085`. The "finds no duplicate block" claim still holds. Smallest fix: replace
   the counts with the current output (54 sources, 1,376 blocks, 78 pinned) or drop the fixed
   numbers.

**What matched.**

- **Page history and base.** The target page's only commits are `d9b3fd983` (adds the 65-line
  page with the fixes) and `e82fe258d` (changes line 49 from `docs/agent/EMPTY_STATES_2026-12-14.md`
  to `AskKim/buffy` `audits/EMPTY_STATES_2026-12-14.md`, after the audit moved). `ce2468e05` is the
  parent of `d9b3fd983` and an ancestor of `origin/main`. No plan file for this job exists at
  `d9b3fd983` or at the tip.
- **Reproduction and focused tests.** A detached worktree at `ce2468e05` ran the seven cited test
  files and reported 22 failed | 137 passed: exactly the seven named tests in their four files
  (four in `externalImporterPanel.deep.render.test.tsx`, one in
  `componentsBindingResiduals.test.tsx`, one in `adminScreen.render.test.tsx`, one in
  `homeSpeciesScreenFlows.render.test.tsx`) plus the three extra red files (one in
  `offlineDeepLinks.test.ts`, one in `ruleDuplication.test.ts`, 13 in `sweepParity.test.ts`). At
  the current tip the same seven files pass 186 of 186 tests. `npx vitest run --changed` on the
  clean tree prints `No changed files found, exiting with code 0`, as line 27 says.
- **Test names and test-side/code-side causes.** All seven test names exist at the tip (lines 429,
  513, 1077 and 1111, 1824, 44 and 440). Items 1-4 match `describeExternalImportFailure` and
  `READER_OWNED_REFUSALS` (`useExternalImporterBindings.tsx:90-131`): stage, template and commit
  failures return the app's sentences, and the tests assert those sentences at lines 440, 520,
  1104 and 1123. Item 5 matches the source fix: the parse failure at lines 549-556 now names
  `stagedArchives[stagedArchives.length - 1]`, and the test at line 1824 expects `"other.csv"`.
  Item 6 matches: `docs/agent/rules/LANDING_WINDOW.md` is gone, `docs/agent/rules/LANDING.md`
  carries the merged page, `src/app/adminDocs/PROJECT_RULES.md:5` links `LANDING.md`, and the test
  at line 56 expects that link. Item 7 matches: `src/components/HomeSpeciesScreen.tsx:732-733`
  names the next step (now with Task wording), and row 7 of the moved audit
  (`043ca745b:docs/agent/EMPTY_STATES_2026-12-14.md:24`) is the Home agenda empty state.
- **Extra reds 8-10.** Item 8 matches: `scripts/lib/offline-deep-links.ts:121-130` names
  `docs/agent/rules/BROWSER_EVIDENCE.md`, the test at line 124 asks for it, and
  `docs/agent/rules/BROWSER_EVIDENCE.md:6` names `BROWSER_GATES_ROOTLESS.md` as a merged source.
  Item 9 matches: `ruleDuplication.test.ts:113` expects `docs/agent/rules/WORK_ORDER_PROTOCOL.md`,
  and `scripts/verify-rule-duplication.ts` adds `RULES_DIR` at line 39 and scans it at line 124.
  Item 10 matches: the fixture creates `docs/agent/rules` at `sweepParity.test.ts:163`, and the
  file holds 13 tests that pass.
- **Fix commit and README rows.** `d9b3fd983` changes the four fixed test files, the one source
  file, `scripts/verify-rule-duplication.ts`, `docs/README.md`, `KNOWLEDGE_BASE.md` and the new
  state page, and its message matches the classifications above. Both state rows exist at the tip;
  `docs/README.md:446` came in `d9b3fd983` and `docs/agent/README.md:407` in `9edfad5b7`.

### What could not be checked

- The chat ID and branch name `freebuff/b72191dc34b422c78c668003`. Neither is in the repository's
  refs or logs (the branch is not local or on `origin`); the landing merge names
  `land/red-main-seven`, and `d9b3fd983` carries a Codebuff trailer.
- The full-suite `npx vitest run` run at `ce2468e05` and the original Merge Train check run. Only
  the seven cited test files were replayed at `ce2468e05` and at the tip.

## PART 2 — FOR AI / DEVELOPERS

**Basis.** Fresh `origin/main` `1f146f031a6bac3a36983634e7695b24da2beb94`, fetched 2026-12-19.
Target page 65 lines, 55 non-blank, 4,084 bytes, blob
`70f076c5e6067a2e23ca270c2fdc2d10c2df6651`; commits `d9b3fd983` (parent `ce2468e05`) and
`e82fe258d`.

**Checks run.** Read all 65 target lines; `git show --stat --numstat`, `git log`, diffs and
`git merge-base --is-ancestor` on `d9b3fd983`, `857905917`, `10ef1185f`, `e82fe258d`, `ce2468e05`,
`9f4861165` and `656fba085`; detached worktree at `ce2468e05` running the seven cited test files
(22 failed | 137 passed); detached worktree at `d9b3fd983` running
`scripts/verify-rule-duplication.ts` (55 sources, 1,278 blocks); current tip running the same
script (54 sources, 1,376 blocks, 78 pinned); focused seven files at the tip (186 passed);
`npx vitest run --changed` (exit 0); source reads in `useExternalImporterBindings.tsx`,
`scripts/lib/offline-deep-links.ts`, `HomeSpeciesScreen.tsx`, `PROJECT_RULES.md`,
`verify-rule-duplication.ts` and the four test files; both README tables and state rows. No target
page, code, test, workflow, plan or old wire entry changed.

**Break count.** 4: stale in-flight/next-step status (landed in merge `10ef1185f` via queue
`queue-1797286728813-8579059`); wrong "four test files" count (`componentsBindingResiduals.test.tsx`
unchanged); Files touched omits `docs/agent/state/red-main-seven-tests.md`, `docs/README.md` and
generated `KNOWLEDGE_BASE.md`; stale rule-duplication counts (said 57 sources, 1,365 blocks; tip
prints 54 sources, 1,376 blocks, 78 pinned).

**Checks on this docs commit.** `npm run audit:docs -- --check`, `npm run verify:agent-doc-links`,
`npm run verify:wire`, `npm run verify:wire-index`, `git diff --check`.

**Fix round (2026-12-19).** State page fix `93bcf52c9` on top of `origin/main` `7410aa499` fixes
breaks 1-4 as recorded in PART 1. Both state README rows were already present and accurate, so no
state row changed. This fix-status block, this note and one new `chats` wire entry are added in the
follow-up docs commit. Checks re-run on the fix tree: `npm run audit:docs -- --check`,
`npm run verify:agent-doc-links`, `npm run verify:wire`, `npm run verify:wire-index`,
`npm run verify:gates`, `git diff --check`; focused seven test files 186 passed; rule-duplication
PASS (54 sources, 1,376 blocks, 78 pinned).
