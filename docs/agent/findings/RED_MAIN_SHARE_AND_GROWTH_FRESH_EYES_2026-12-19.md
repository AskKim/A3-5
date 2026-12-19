SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# Red main share and growth state page fresh-eyes read — 2026-12-19

**Last-Edited Timestamp:** 2026-12-19

## PART 1 — FOR HUMANS

This is a read-only fresh-eyes check of
[`docs/agent/state/red-main-share-and-growth-2026-12-15.md`](https://github.com/AskKim/buffy/blob/main/agent/archive/state/red-main-share-and-growth-2026-12-15.md)
on fresh `origin/main` `967c4fdb2400c9e29dc3a256eed2fcc22778b66c`, fetched on 2026-12-19 (the
read started at `052781baf`; the target page did not change between the two). All 77 lines (66
non-blank, 5,395 bytes) were read. The page was added in `17a28ae1a` (2026-12-15 15:42:10 UTC,
parent `d6f6a2c5d`) and has no other commit; blob
`b1cfcc54b312b35988b762b4804eec2433ff0dc3`. The target state page, code, tests, plans, workflows
and old wire entries were not edited; only this findings page, one row in each README and one
`chats` wire entry are added. The target state page already has rows in `docs/README.md:370` and
`docs/agent/README.md:412`, so no state row was added.

**Result: 4 breaks.**

**Fix status (2026-12-19, fix round on fresh `origin/main` `e3ab73a14`, commit `294aeedf3`).** All 4
breaks are fixed in [`docs/agent/state/red-main-share-and-growth-2026-12-15.md`](https://github.com/AskKim/buffy/blob/main/agent/archive/state/red-main-share-and-growth-2026-12-15.md)
and its `docs/README.md` row in `294aeedf3` (break count stays 4): break 1 replaces `56b6e153e`
with `3a68d7bd5` in both Test 2 statements and in the README row; break 2 replaces the no-count
claim with the generated `KNOWLEDGE_BASE.md` test-line counts (205,436 to 205,442 in `54d473ffb`,
to 205,449 in `d6f6a2c5d`, and 205,578 to 205,591 in landing merge `16b14adab`) and corrects the
README row; break 3 points to `AskKim/buffy` `agent/team/LANDED.md` (moved there in Batch 4
`a1dc8c987`); break 4 replaces "lands through `npm run land`" with landing merge `16b14adab` and
queue branch `queue-1797349852197-5990e3e` (branch head `5990e3e40`). The read below is kept as
written and the break count stays 4. Old wire entries are left as written history; a new `chats`
wire entry records the fix.

**Breaks.**

1. **Lines 26-28 and 59-61 name the wrong commit for the animal-page gating test fix.** The page
   says "Commit `56b6e153e` (landed on `main` in `a7a5843b1`) keeps `breeding` on while checking
   that hiding `healthReference` leaves the Growth Chart neighbour visible, with the assertion
   unchanged." and "Main commit `56b6e153e` already deletes `HIDDEN_MODULE_ID` (`breeding`) for
   that case and restores it after, keeping every assertion". `git show 56b6e153e --
   src/components/__tests__/moduleGating.render.test.tsx` has one hunk only: it removes
   `'leg-entry',` from `NON_ROUTE_MODULE_IDS` (line 440 at that tree). The
   `HIDDEN_MODULES.delete(HIDDEN_MODULE_ID)` before and `HIDDEN_MODULES.add(HIDDEN_MODULE_ID)`
   after were added in `3a68d7bd5` (2026-12-15 14:58:07 UTC, parent `1e6d51fb2`, commit
   "docs(shows): record red-first proofs, bo wire entry and LANDED line before merging main"),
   which is an ancestor of `a7a5843b1`; its diff adds the comment, the delete at a7a line 404 and
   the restore at line 417. Smallest fix: replace `56b6e153e` with `3a68d7bd5` on both lines 26
   and 60 (both landed in `a7a5843b1`). `docs/README.md:370` repeats "already cleared on main by
   `56b6e153e` with `breeding` kept on while `healthReference` hides" and needs the same
   correction.
2. **Line 39 says no count moved, but generated `KNOWLEDGE_BASE.md` moved the test-line count.**
   The page says "No gate, ceiling, budget or count moved." `git show 54d473ffb -- KNOWLEDGE_BASE.md`
   changes `**Tests:** 743 test files, 205,436 lines, run by Vitest.` to `205,442 lines`, and
   `git show d6f6a2c5d -- KNOWLEDGE_BASE.md` changes it to `205,449 lines`. The landing merge
   `16b14adab` then changes its Tests line against its first parent from `744 test files, 205,578
   lines` to `744 test files, 205,591 lines` (same at branch head `5990e3e40`). No gate, ceiling
   or budget changed, but the generated test-line count moved. Smallest fix: replace the sentence
   with "No gate, ceiling or budget moved; generated `KNOWLEDGE_BASE.md` refreshed its test-line
   count (205,436 to 205,442 in `54d473ffb`, to 205,449 in `d6f6a2c5d`, and 205,578 to 205,591 in
   the landing merge `16b14adab`)." `docs/README.md:370` repeats "no moved gate, ceiling, budget
   or count"; the old `bo` wire entry (`docs/agent/team/wire/bo.md:800`) repeats it as history.
3. **Lines 38-39 and 76-77 cite `docs/agent/team/LANDED.md`, which is no longer in this repo.**
   The page says the checks are recorded in the "`docs/agent/team/LANDED.md` line for this
   landing" and repeats "`docs/agent/team/LANDED.md`" in **Checks and landing**. Batch 4
   (`a1dc8c987`, 2026-12-18) moved that file out of A3-5 to `AskKim/buffy`
   `agent/team/LANDED.md`; the A3-5 path is absent at the tip (`docs/README.md` Batch 4 pointer
   row). The old file did hold the landing bullet at line 94 before the move (`git show
   a1dc8c987^:docs/agent/team/LANDED.md`), and its checks match the `bo` wire entry. Smallest
   fix: point to `AskKim/buffy` `agent/team/LANDED.md` or name only the `bo` wire entry, and
   drop the dead A3-5 path.
4. **Line 77 says the change still "lands through `npm run land`", but the landing is done.**
   The page says "the change lands through `npm run land`." The first main merge containing
   `54d473ffb`, `d6f6a2c5d` and `17a28ae1a` is
   `16b14adabf2fc3e96fc5ae997663889c94fe4a30` (2026-12-15 15:51:42 UTC, "Merge remote-tracking
   branch 'origin/queue-1797349852197-5990e3e'"), whose second parent is branch head `5990e3e40`
   (queue branch `queue-1797349852197-5990e3e`); `5990e3e40` merges `bafa7ada0` and carries
   `54d473ffb`, `d6f6a2c5d` and `17a28ae1a`. Smallest fix: record the landing merge `16b14adab`
   and queue branch `queue-1797349852197-5990e3e` instead of the future-tense sentence.

**What matched.**

- **Page history and base.** The target page has one commit, `17a28ae1a` (2026-12-15 15:42:10
  UTC, parent `d6f6a2c5d`), which adds the 77-line page and one `docs/README.md` row; the page's
  `Last-Edited Timestamp` is 2026-12-15. `docs/agent/README.md`'s state row came later in
  `9edfad5b7`.
- **Commits and ancestry.** `ad351e1b`, `05014aa6`, `54d473ffb`, `56b6e153e`, `a7a5843b1`,
  `d6f6a2c5d`, `3a68d7bd5`, `17a28ae1a`, `16b14adab` and `5990e3e40` all exist and are
  ancestors of `origin/main`. `05014aa6` is in `ad351e1b`; `56b6e153e` and `3a68d7bd5` are in
  `a7a5843b1`; `54d473ffb`, `d6f6a2c5d` and `17a28ae1a` are in landing merge `16b14adab`.
- **Test 1 code and tests.** `tryShareFileViaWebShare` in `src/utils/webFileActions.ts` checks
  that `navigator.share`, `navigator.canShare` and `File` exist (lines 256-260 at the tip), then
  calls `navigator.share({ files: [file] })` without calling `canShare` (line 276); `AbortError`
  returns `cancelled` and a real error returns `status: 'error'`, which throws the iOS Home
  Screen error on iOS standalone (lines 611-616) and saves elsewhere. `05014aa6` removed the
  `navigator.canShare` probe and made `canShareHtmlDocument` ignore the probe result, matching
  the page. At `ad351e1b`, `photoHydrationAndWorker.test.ts:1033` is
  `expect(canShareCalls).toHaveLength(1);`; at `54d473ffb` and the tip it is
  `toHaveLength(0)`, the mock `canShare` answers false, the first share payload is files-only
  with no anchor click, the `AbortError` case returns `cancelled`, and the refusal case makes
  `navigator.share` throw `Files are not supported` and rejects with `/iOS Home Screen/i` while
  checking the files-only payload. The exact test name "still calls navigator.share when
  canShare answers false" is at `src/utils/__tests__/webFileActionsBranches.test.ts:455`; the
  `SHARE-ANDROID-1` case is at `src/components/__tests__/printPreviewModes.render.test.tsx:494`.
- **Test 2 code and test.** `MODULE_OWNERS` has `growth: 'breeding'`
  (`src/app/moduleHiderIds.ts:524`), `isRouteVisibleWithHidden` follows the owner (line 615),
  and `HerdCareJournal.tsx:201` renders the Growth Chart button only under
  `isAppRouteEnabled('growth')`. The test's hoisted `HIDDEN_MODULES` starts with `'breeding'`
  (line 42 at the tip and `a7a5843b1`), and `moduleGating.render.test.tsx:407` is the Growth
  Chart assertion at `ad351e1b`. At `a7a5843b1`, the test's setup keeps `breeding` on and passes
  39/39, matching the page. At the tip, after `246bd3f0f` (HIDE-GROWTH-1) shipped `growth`
  hidden, the test also calls `FORCED_ENABLED.add('growth')` (line 524) and deletes it after;
  the file now has 43 tests. The page anchors 39/39 to `a7a5843b1`, where it matches.
- **Extra shows pin.** `56b6e153e` changes `SpeciesShowsList` to refuse a delete that would lose
  typed results. At `ad351e1b`, `componentsRoutesAndPanelsTailResiduals.test.tsx:124` is
  `expect(props.onDeleteShow).toHaveBeenCalledWith('s1');`; `d6f6a2c5d` replaces it with the
  refusal alert assertion, no delete call, and a separate empty-show delete check, matching the
  page; no shows source changed in `d6f6a2c5d`.
- **Replays and counts.** A detached worktree at `ad351e1b` running the two named files gave
  `Test Files 2 failed (2)` and `Tests 2 failed | 56 passed (58)`, with failures at
  `photoHydrationAndWorker.test.ts:1033` (`expected [] to have a length of 1 but got +0`) and
  `moduleGating.render.test.tsx:407` (`Unable to find an element with the text /growth
  chart/i`). At `a7a5843b1`, the same two files gave `Tests 1 failed | 57 passed (58)`, and
  `moduleGating.render.test.tsx` alone passed 39/39. At `54d473ffb`, the five named files gave
  `Test Files 5 passed (5)` and `Tests 253 passed (253)`. At the fresh tip `967c4fdb2`, the same
  five files pass 284 tests (photo 19, moduleGating 43, webFileActionsBranches 52,
  printPreviewModes 55, utilsFeaturesAppResiduals 115).
- **Wire entry and old LANDED line.** `docs/agent/team/wire/bo.md:799-802` records the same
  red-first counts, 253 focused tests, `tsc`, build, `verify:chunks`, `verify:gates`, full
  `bun run test` 8025 passed across 744 files on merged base `bafa7ada0`, and the merge of
  `bafa7ada0`. The old `docs/agent/team/LANDED.md` line 94 (`a1dc8c987^`) holds the same
  content; only its path is now stale (break 3).
- **README rows and links.** Both state rows exist at `docs/README.md:370` and
  `docs/agent/README.md:412` and their relative links resolve to the target state page.
  `docs/README.md` row repeats breaks 1 and 2; `docs/agent/README.md` row is a neutral summary
  that matches the page's opening (run, job, step, base). The target page has no Markdown links.
  The only other reference is the dated `bo` wire entry. No readme row for this findings page
  existed before this commit; one row per README is added here.

### What could not be checked

- GitHub Actions run `49569063235` on `origin/main` at `ad351e1b`: the run id, its job and step
  result, and that it failed on these two tests are not in the tree. The workflow at
  `ad351e1b` (`.github/workflows/deploy-pages.yml`) does name workflow `Deploy to GitHub Pages`
  (line 37), job `build` (line 131) and step `Run domain unit tests` (line 154, `bun run test`),
  matching the page's run description.
- The historical full `bun run test` (8025 passed across 744 files), `npx tsc --noEmit`,
  `npm run build`, `npm run verify:chunks` and `npm run verify:gates` runs at the landing tree
  were not replayed; they are recorded in the `bo` wire entry and the old LANDED line.

## PART 2 — FOR AI / DEVELOPERS

**Basis.** Fresh `origin/main` `967c4fdb2400c9e29dc3a256eed2fcc22778b66c`, fetched 2026-12-19
(read started at `052781baf`, then fast-forwarded to `967c4fdb2`; target page blob
`b1cfcc54b312b35988b762b4804eec2433ff0dc3` unchanged). Target page 77 lines, 66 non-blank,
5,395 bytes; commit `17a28ae1a` (parent `d6f6a2c5d`); landing merge `16b14adab`, second parent
`5990e3e40`, queue branch `queue-1797349852197-5990e3e`.

**Checks run.** Read all 77 target lines; `git show --stat --numstat`, diffs, `git log`,
`git merge-base --is-ancestor` and `git rev-list` on `ad351e1b`, `05014aa6`, `54d473ffb`,
`56b6e153e`, `3a68d7bd5`, `a7a5843b1`, `d6f6a2c5d`, `17a28ae1a`, `5990e3e40`, `16b14adab`,
`246bd3f0f` and `a1dc8c987`; detached worktrees at `ad351e1b` (two files: 2 failed | 56 passed),
`a7a5843b1` (two files: 1 failed | 57 passed; moduleGating 39/39) and `54d473ffb` (five files:
253 passed); tip `967c4fdb2` running the same five files (5 files, 284 passed); source reads in
`src/utils/webFileActions.ts`, `src/storage/__tests__/photoHydrationAndWorker.test.ts`,
`src/components/__tests__/moduleGating.render.test.tsx`,
`src/components/__tests__/componentsRoutesAndPanelsTailResiduals.test.tsx`,
`src/app/moduleHiderIds.ts`, `src/components/herd/HerdCareJournal.tsx`, `.github/workflows/deploy-pages.yml`
at `ad351e1b`, both README rows and `docs/agent/team/wire/bo.md`. No target page, code, test,
workflow, plan or old wire entry changed.

**Break count.** 4: wrong commit `56b6e153e` for the gating test setup (actual `3a68d7bd5`;
`docs/README.md:370` repeats it); false "No gate, ceiling, budget or count moved" because
`KNOWLEDGE_BASE.md` test lines moved 205,436 → 205,442 → 205,449 and 205,578 → 205,591 in
`54d473ffb`, `d6f6a2c5d` and landing merge `16b14adab` (`docs/README.md:370` repeats it); stale
`docs/agent/team/LANDED.md` path after Batch 4 `a1dc8c987` moved the file to `AskKim/buffy`;
stale "lands through `npm run land`" (landed in merge `16b14adab` via queue
`queue-1797349852197-5990e3e`).

**Checks on this docs commit.** `npm run audit:docs -- --check`, `npm run verify:agent-doc-links`,
`npm run verify:wire`, `npm run verify:wire-index`, `npm run verify:gates`, `git diff --check`;
focused five files 5 passed / 284 tests passed at the read tip.
