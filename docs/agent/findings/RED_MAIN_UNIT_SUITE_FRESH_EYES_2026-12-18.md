SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# Red main unit suite state page fresh-eyes read — 2026-12-19

**Last-Edited Timestamp:** 2026-12-19

## PART 1 — FOR HUMANS

This is a read-only fresh-eyes check of
[`docs/agent/state/red-main-unit-suite-2026-12-18.md`](../state/red-main-unit-suite-2026-12-18.md)
on fresh `origin/main` `cb8253e9b7ac0842b1e5852baf204c19c41503f3`, fetched on 2026-12-19 (the
read started at `1f146f031a6bac3a36983634e7695b24da2beb94`; no relevant code or test changed
between the two). All 66 lines (57 non-blank, 5,645 bytes) were read. The page was added in
`ca4598242` (2026-12-18 07:58:23 UTC, parent `c71eb2497`) and last changed in `c9a75c6d4`
(2026-12-18 08:10:15 UTC, parent `23bd74b21`); blob
`8405a169336c8fa581f0270c041c284a2a805ca1`. The target state page, code, tests, plans and old wire
entries were not edited; only this findings page, one row in each README and one `chats` wire entry
are added. The target state page already has rows in `docs/README.md:592` and
`docs/agent/README.md:116`, so no state row was added.

**Result: 4 breaks.**

**Fix status (2026-12-19, fix round on fresh `origin/main` `2b4a66046`, commit `31ad15795`).** All 4
breaks are fixed in [`docs/agent/state/red-main-unit-suite-2026-12-18.md`](../state/red-main-unit-suite-2026-12-18.md)
in `31ad15795` (break count stays 4): break 1 replaces `getByText(/./)` with `queryByText(/./)`;
break 2 date-stamps the Proof and Checks as measured at `c9a75c6d4`, adds the current-tip
what-is-still-open line naming the stale `index.html` lock after `184ffd89a` (focused five files
185/186; `relock:boot` exit 1), and marks the `824b7d36…` App pin historical beside the current
`145a044b…` value; break 3 is confirmed correct: the quoted old Reports regex is one backslash,
`/28 reports · Unit: lbs \/ oz/`, matching the `c71eb2497` test (the page already carried one
backslash, so no text change was needed); break 4 quotes the crash fixture as
`2026-12-11T00:00:00.000Z`. Both state README rows are moved with the page. Old wire entries are
left as written history; a new `chats` wire entry records the fix. The read below is kept as
written and the break count stays 4.

**Breaks.**

1. **Lines 35-36 name the wrong Testing Library query.** The page says
   `herdLightboxes.render.test.tsx` asked for `getByText(/./)`. The test at
   `src/components/__tests__/herdLightboxes.render.test.tsx:73` calls
   `expect(screen.queryByText(/./)).toBeTruthy();`; `getByText(/./)` appears nowhere in the tree
   at `c71eb2497`, `ca4598242`, `c9a75c6d4` or the tip. Smallest fix: replace `getByText(/./)`
   with `queryByText(/./)`.
2. **Lines 39-40 and 66 report green checks that no longer reproduce at current `origin/main`.**
   At `cb8253e9b`, rerunning the cited five focused files prints `Test Files 1 failed | 4 passed
   (5)` and `Tests 1 failed | 185 passed (186)`, exit 1; `modularLayerArchitecture.test.ts:199`
   expects `index.html` `e16ac3f57b66042e8f1ff5d718a4869020d8049e4f8305970f462b2db9d8ffd1` and
   receives `a05edcb972da94c16bd7fcf19fb46777ed28b37df269d22486e252f771dc351c`.
   `npm run relock:boot` exits 1: `src/main.tsx ok`, `src/App.tsx ok`, `index.html CHANGED`, and
   `EXTRACTION_INVENTORY.md §0.2 is stale for: index.html`. `184ffd89a` (2026-12-19 07:11:09 UTC,
   "Use Task wording instead of Chore across keeper copy") changed `index.html` after `93aac205a`
   pinned it to `e16ac3f5…`, without relocking. The page's `186/186`, `0 failed` and
   `relock:boot PASS` are therefore fix-tree results only. Line 23's App pin `824b7d36…` was true
   at `ca4598242`; after `9eeb5ad8e` changed `src/App.tsx`, `src/domain/bootEntryLocks.ts:25` and
   `EXTRACTION_INVENTORY.md:17` hold
   `145a044b48c313c58cab6e5d728e6695db3a387fe316d470da7d007766fe387d`, so App now passes and
   `index.html` is the stale lock. Smallest fix: date-stamp the Proof and Checks lines as measured
   at `c9a75c6d4`, add a current-tip what-is-still-open line naming the stale `index.html` lock
   after `184ffd89a` (focused five files 185/186; `relock:boot` exit 1), and mark the 824b… App pin
   as historical beside the current 145a044b… value.
3. **Line 54 quotes the old Reports regex with an extra backslash.** The page writes the expected
   regex as `/28 reports · Unit: lbs \\/ oz/`. The test at
   `c71eb2497:src/components/__tests__/reportsJournalBench.render.test.tsx:64` writes
   `/28 reports · Unit: lbs \/ oz/` (one backslash escaping the slash), and the old-tree failure
   prints the same one-backslash regex. The extra backslash changes the quoted regex. Smallest fix:
   replace `\\/` with `\/`.
4. **Line 31's quoted crash-fixture timestamp misses milliseconds.** The page says the fixture
   entry is dated `2026-12-11T00:00:00Z`. The helper at
   `src/storage/__tests__/storageBacklogResiduals.test.ts:190-191` uses the literal
   `'2026-12-11T00:00:00.000Z'` (also at lines 774 and 1103). It is the same instant, but not the
   quoted literal. Smallest fix: quote `2026-12-11T00:00:00.000Z`, or say "dated 2026-12-11".

**What matched.**

- **Old-tree reproduction and focused counts.** A detached worktree at `c71eb2497` running the five
  cited files prints `Test Files 5 failed (5)` / `Tests 6 failed | 180 passed (186)`, exit 1: the two
  hidden-omission failures (shipped list wants 24 names and gets 25 with `AdminQuickAddPanel`; first
  test expects `AdminHeaderButton` only and gets that plus `AdminQuickAddPanel`), the App lock
  mismatch (expected `fdfb05ed7cbc87358c0dafcbb6e1ef27baaec6e2fee8defce283024d8472562a`, received
  `824b7d36754b59ba38493905c721432c31bc7c4928076442dc7f3273a3cd3327`), lazy-route expected
  `Reloading app once` and received `Reloading for outdated chunk "Herd".`, Reports expected
  `/28 reports · Unit: lbs \/ oz/` and received `ReportsRabbit Only · 28 reports · Unit: Pounds &
  Oz…`, and crash-log `expected false to be true` at line 1003. The 6-in-5 counts, test names,
  reported hashes, line 1003 and the other quoted output match.
- **Page history and landing.** The target page has only `ca4598242` and `c9a75c6d4`, with parents
  `c71eb2497` and `23bd74b21`; both are ancestors of `origin/main` through landing merge
  `b787a5ab0` (`queue-1797582008544-c9a75c6`). `c9a75c6d4` adds the print-script bullet and the two
  print-test cleanups; `ca4598242` changes 12 files covering the fixes, README rows, wire entry,
  `KNOWLEDGE_BASE.md`, `EXTRACTION_INVENTORY.md` and the state page.
- **Causes and fixes.** `ADMIN-QUICK-ADD-1` added `AdminQuickAddPanel` to the admin mounted panels;
  the fixed hidden-omission test has both expected lists and the comment, and all 35 tests pass at
  the tip. `84b683d3d` changed `src/App.tsx` for `pwaUpdate.applyError` without relocking, and
  `ca4598242` pinned App `824b7d36…` at that time. `aca0f01e4` changed the lazy-route diagnostic;
  `src/utils/lazyRoute.tsx:294` carries `Reloading for outdated chunk "${routeLabel}".`, and
  `utilsFeaturesAppResiduals.test.tsx:728` expects the full message. The Reports header uses
  `Pounds & Oz` (`src/domain/models/primitives.ts:141`, `src/components/ReportsScreen.tsx:314-317,
  343`); the current test expects `/28 reports · Unit: Pounds & Oz/` and still rejects `lbs_oz`.
  The crash-log retention window defaults to 7 days (`src/storage/crashLogStore.ts:111,503-504`);
  the fixed test stamps the entry at `Date.now()` (lines 999-1006), and the focused test passes at
  the tip. Both `desktopPrintScript` test files clear `document.body` and `document.head` in
  `afterEach`; the component test leaves `<h1>Pedigree</h1>` and the target test checks the dialog
  with `queryByText(/./)` (line 73). The three print/dialog files pass 11 of 11 tests at the tip.
- **Files, Known-red list and untouched items.** The Files changed paragraph matches the two fix
  commits, including `modularLayerArchitecture.test.ts` untouched and `KNOWLEDGE_BASE.md`
  regenerated. `docs/agent/known-red-tests.json` still has an empty `tests` list; neither fix
  commit touches it or the listed never-touched files. The CI job/step names and script match
  `.github/workflows/ci.yml:122,176-177` ("Test, Typecheck & Build", "Verify no unit test fails
  that is not on the known-red list", `npm run verify:test-baseline -- --results
  coverage/vitest-report.json`). Both state README rows exist at the tip.

### What could not be checked

- The GitHub Actions run `50243758033` and job `154962307508` ids and original CI result: only the
  workflow job/step names and command in the repository were checked.
- The full-suite runs (`8811` tests, 6 failed; then `8811` tests, 0 failed), the historical
  `verify:test-baseline` pass (`coverage/vitest-report.json` is absent), and historical `tsc` and
  `verify:gates` passes were not replayed. Only the five cited files at `c71eb2497` and at the tip,
  plus the three print/dialog files at the tip, were run.
- The pre-`c9a75c6d4` print DOM leak failure on merged main was not reproduced; the cleanup code,
  the `<h1>Pedigree</h1>` fixture and the current passing trio were checked.

## PART 2 — FOR AI / DEVELOPERS

**Basis.** Fresh `origin/main` `cb8253e9b7ac0842b1e5852baf204c19c41503f3`, fetched 2026-12-19
(read started at `1f146f031a6bac3a36983634e7695b24da2beb94`; relevant files unchanged). Target page
66 lines, 57 non-blank, 5,645 bytes, blob
`8405a169336c8fa581f0270c041c284a2a805ca1`; commits `ca4598242` (parent `c71eb2497`) and
`c9a75c6d4` (parent `23bd74b21`).

**Checks run.** Read all 66 target lines; `git log`, `git show --stat`, diffs and
`git merge-base --is-ancestor` on `ca4598242`, `c9a75c6d4`, `c71eb2497`, `23bd74b21`, `b787a5ab0`,
`184ffd89a`, `93aac205a` and `9eeb5ad8e`; detached worktree at `c71eb2497` running the five cited
files (6 failed, 180 passed of 186, exit 1); current tip running the same five (1 failed, 185
passed of 186, exit 1); `npm run relock:boot` (exit 1, `index.html CHANGED`, registered
`e16ac3f5…`, actual `a05edcb9…`, `EXTRACTION_INVENTORY.md §0.2` stale); current tip running the two
`desktopPrintScript` files and `herdLightboxes.render.test.tsx` (3 files, 11 passed); source reads
in `herdLightboxes.render.test.tsx`, both `desktopPrintScript` tests, `storageBacklogResiduals.test.ts`,
`bootEntryLocks.ts`, `EXTRACTION_INVENTORY.md`, `lazyRoute.tsx`, `ReportsScreen.tsx`,
`primitives.ts`, `crashLogStore.ts`, `known-red-tests.json`, both README tables and the wire entry.
No target page, code, test, workflow, plan or old wire entry changed.

**Break count.** 4: wrong query method (`getByText(/./)` vs actual `queryByText(/./)`); current-tip
focused five files 185/186 and `relock:boot` exit 1 on the stale `index.html` lock after `184ffd89a`
(page's green checks hold only at `c9a75c6d4`; App pin moved to 145a044b after `9eeb5ad8e`); extra
backslash in the quoted Reports regex; crash-fixture timestamp quote misses `.000`.

**Checks on this docs commit.** `npm run audit:docs -- --check`, `npm run verify:agent-doc-links`,
`npm run verify:wire`, `npm run verify:wire-index`, `git diff --check`.

**Fix round (2026-12-19).** State page fix `31ad15795` on top of fresh `origin/main` `2b4a66046`
addresses breaks 1-4 as recorded in PART 1 and moves both state README rows (`docs/README.md`,
`docs/agent/README.md`). This fix-status block, this note and one new `chats` wire entry are added
in the follow-up docs commit. Checks re-run on the fix tree: `npm run audit:docs -- --check`,
`npm run verify:agent-doc-links`, `npm run verify:wire`, `npm run verify:wire-index`,
`npm run verify:gates`, `git diff --check`; focused five files 185/186 (exit 1 on the stale
`index.html` lock after `184ffd89a`), `npm run relock:boot` exit 1 (`index.html CHANGED`),
print/dialog trio 11/11.
