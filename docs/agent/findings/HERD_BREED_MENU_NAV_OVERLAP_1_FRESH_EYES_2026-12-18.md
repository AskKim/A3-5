SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# HERD-BREED-MENU-NAV-OVERLAP-1 — herd breed menu navigation overlap state page fresh-eyes read — 2026-12-18

**Last-Edited Timestamp:** 2026-12-19

## PART 1 — FOR HUMANS

This is a read-only fresh-eyes check of
[`docs/agent/state/herd-breed-menu-nav-overlap-1-2026-12-18.md`](../state/herd-breed-menu-nav-overlap-1-2026-12-18.md)
on fresh `origin/main` `706e2db3f07c369eb82b78deb098db49ed3abb0b`, fetched 2026-12-19. All 68
lines (48 non-blank, 7,221 bytes) were read. The page blob is
`44662657b9b909f676d12336d226ab8da3f93591`; it was added in `af348a12e` (2026-12-19
04:44:41Z) and last changed in `162dfccb2` (2026-12-19 04:49:35Z), and is unchanged since.
The source page, code, tests, plans and old wire entries were not edited; only this findings
page, one row in each README and one `chats` wire entry are added. The target state page already
has rows at `docs/README.md:41` and `docs/agent/README.md:128`, so no state row was added.

**Result: 2 breaks.**

The state page's fix and landing are right. **Files changed** omits the generated wire index, and
the full test-file count (49 passed) was correct at landing but the file now has 50 tests and
passes 50 on fresh main after a later commit added a test to the same file.

**Breaks.**

1. **Line 9 — Files changed omits `docs/agent/team/wire/INDEX.md`.** The page says
   **Files changed** is `src/components/HerdScreen.tsx`, `src/components/__tests__/herdRegistry.render.test.tsx`,
   this state page, README rows, wire entry and generated `KNOWLEDGE_BASE.md`. Commit
   `af348a12e` changed eight files, including `M docs/agent/team/wire/INDEX.md`; the page names
   the wire entry but not the rebuilt generated index. Proof:
   `git show --name-status --format= af348a12e` lists `M docs/agent/team/wire/INDEX.md` beside
   `M docs/agent/team/wire/chats.md`; `git show --stat 162dfccb2` changes only the state page.
   Smallest fix: add `docs/agent/team/wire/INDEX.md` (rebuilt) to **Files changed**.
2. **Lines 47 and 67 — the full test-file count is now 50, not 49.** The page says
   `Full src/components/__tests__/herdRegistry.render.test.tsx: 49 passed` and Part 2 repeats
   `(49 passed)`. At the fresh tip the file has 50 tests and
   `npx vitest run src/components/__tests__/herdRegistry.render.test.tsx` gives 1 file / 50
   passed. 49 was true at landing (`git show af348a12e:src/components/__tests__/herdRegistry.render.test.tsx | grep -c "  it("`
   -> 49); later commit `dde8b9d4d` (2026-12-19 07:19:18Z) added
   `BREED-VARIETY-DASH-1: drops the breed segment cleanly when breed and variety are blank` at
   `src/components/__tests__/herdRegistry.render.test.tsx:662`. Proof: current test file line
   662 and `git show dde8b9d4d -- src/components/__tests__/herdRegistry.render.test.tsx`.
   Smallest fix: say "49 passed at landing; the file now has 50 tests and passes 50 on current
   main after `dde8b9d4d` added the `BREED-VARIETY-DASH-1` test", or update the count and note
   the later test.

Smallest fixes:

1. Add generated `docs/agent/team/wire/INDEX.md` to **Files changed** on line 9.
2. Update lines 47 and 67 to record 49 passed at landing and 50 tests passing on fresh main
   after `dde8b9d4d`.

### What matched

- **Page size and history.** 68 lines (48 non-blank, 7,221 bytes); state page log is
  `af348a12e` -> `162dfccb2`, unchanged since; page blob `44662657b9b909f676d12336d226ab8da3f93591`.
- **Base, merge and landing.** Base `9a98b9505a00cfc446fcd3b3083bf51909ccecf2` is the parent of
  code/test commit `af348a12e`; `165096d1e` is a docs-only commit (6 docs files changed from
  `9a98b9505`); merge `57e7eb4e9` has parents `af348a12e` and `165096d1e`; final checks note
  `162dfccb2` has parent `57e7eb4e9`; branch head `b492e747a` (merge main into the chat branch)
  landed in Merge Train merge `27082c5c3` (2026-12-19 04:55:03Z, queue
  `queue-1797655838303-b492e747a`), and current main `706e2db3f` contains it.
- **Shape 22 defect geometry.** `docs/agent/state/one-record-among-thousands-2026-12-18.md:61,91`
  has options `All breeds (3000)` 723–759, `Californian (1500)` 759–795, `New Zealand (1500)`
  795–831; fixed nav `nav[aria-label="Mobile Bottom Navigation"]` 788–844; New Zealand centre
  hit `Dashboard`; page lines 15–19 match, including the 3,000 animals and 1,500/1,500 counts.
- **Fix class and one-line diff.** `src/components/HerdScreen.tsx:1515` has
  `className="absolute left-0 z-30 max-sm:bottom-full max-sm:mb-1 min-w-full max-w-[min(18rem,calc(100vw-2rem))] max-h-56 overflow-y-auto rounded-xl border border-[var(--workspace-border)] bg-[var(--workspace-surface)] shadow-lg py-1 scrollbar-themed sm:mt-1"`;
  at `9a98b9505:src/components/HerdScreen.tsx:1515` the class has `mt-1` instead of the
  `max-sm`/`sm` classes; `git show af348a12e -- src/components/HerdScreen.tsx` changes only
  that line. `max-h-56 overflow-y-auto` is still present; option labels at lines 1532 and 1551
  are `All breeds ({statusScopedAnimals.length})` and `{group.breed} ({group.count})`; option
  order and filter meaning are unchanged by the single-class diff.
- **Bottom navigation.** `src/components/MobileBottomNav.tsx:39` has
  `aria-label="Mobile Bottom Navigation"`; its `md:hidden` class is at line 43 and is unchanged
  by this fix; button label `Dashboard` is at line 19. The 1280 × 900 desktop row's nav is
  hidden (`md:hidden`).
- **Regression test.** `src/components/__tests__/herdRegistry.render.test.tsx:392` has
  `HERD-BREED-MENU-NAV-OVERLAP-1: opens the breed menu upward on phones and keeps desktop below the control`;
  it renders on `by-breed` (`settings: { speciesHerdView: { Rabbit: 'by-breed' } }`, lines
  401–404) and asserts the listbox has `max-sm:bottom-full`, `max-sm:mb-1` and `sm:mt-1`
  (lines 406–409); the old class lacks `max-sm:bottom-full`, so the red/green claim matches
  the code; the red run was not replayed. The current full file passes 50 tests (the count
  break above).
- **Viewport table.** The five named viewports are 390 × 844, 390 × 667, 360 × 640, 320 × 568
  and 1280 × 900; the table at lines 36–40 and the Part 2 geometry at line 66 are identical;
  320, 360 and 390 are below `sm` (640 px) and 1280 is above it. The browser geometry, hit-test
  clicks, screenshots and console note were not replayed.
- **Fixture and quoted strings.** `scripts/fixtures/reflow-seed.json` exists (12,058 bytes);
  `Reflow Buck` is at line 128 and its breed `New Zealand` at line 130; `New Zealand (1)` and
  `All breeds (2)` follow the option label format; `Herd view: One breed at a time` is at
  `HerdScreen.tsx:1489`; `dashboard`/`Dashboard` is the mobile nav label; the seed path
  `pedigree_local_db → sqlite_files → pedigree_fallback_json` matches the source walk page line
  88 and the storage tests that name `sqlite_files` / `pedigree_fallback_json`; the old-class
  failure quote at line 23 is the old class prefix truncated with `…` and the test assertion
  names `max-sm:bottom-full`.
- **Checks and counts.** `scripts/gates.json` has 58 entries, matching the page's 58 gates;
  `npx tsc --noEmit`, build, `knowledge:write`, gates, audit and landing-tree passes are
  dated records and were not re-run. `dist/build.json` is an ignored build artifact (absent at
  the fresh tip); its quoted `commit: 57e7eb4e` matches merge `57e7eb4e9` and its entry hash /
  `dev: false` were not rebuilt. `verify:coverage` was skipped locally (CI-owned) and
  `verify:reflow-browser` was not run locally, as the page says.
- **Protected files and app meaning.** `af348a12e` changed only 8 files and `162dfccb2` only
  the state page; no gate, ceiling, budget, `release.yml`, live deploy, master prompt,
  `AskKim/Pedigree` or option-name/count code changed; the single code line is a class change.
- **README rows and wire entry.** State rows exist at `docs/README.md:41` and
  `docs/agent/README.md:128` and do not repeat the 49 count; the `chats` entry is at
  `docs/agent/team/wire/chats.md:259-264` and matches the page; generated `INDEX.md` was rebuilt.
- **Housekeeping footprint.** `/tmp/herd-menu-*` is absent at the tip and `git worktree list`
  shows no herd temp worktree; cleanup history itself was not replayed.

### Notes (not counted as breaks)

- **Breakpoint note.** The listbox switches at `sm` (640 px) while the mobile bottom nav hides
  at `md` (768 px, `MobileBottomNav.tsx:43`). At 640–767 px wide the bottom nav is still shown
  while the menu opens downward; none of the page's five named viewports falls in that range,
  and the page only claims the tested below-`sm` phone widths and the 1280 desktop. This is
  noted, not counted as a break.

### What was not re-run

- The old-class red-first run and the old-build Playwright geometry/click check were not
  replayed; the current focused test file was re-run and passes 50 tests.
- The five-viewport browser look, screenshots, hit-tests and console checks were not repeated;
  geometry values are internally consistent and match the Shape 22 source for the old walk.
- `npx tsc --noEmit`, `npm run build`, `dist/build.json`, `npm run knowledge:write`,
  `npm run verify:gates`, audit/landing-tree checks and the CI-owned `verify:coverage` were not
  replayed; the page's 58-gate count and protected-file claim were checked in the tree.

## PART 2 — FOR AI / DEVELOPERS

**Basis.** Read on fresh `origin/main` `706e2db3f07c369eb82b78deb098db49ed3abb0b` (2026-12-19),
fetched and `--ff-only` merged. Target page is 68 lines (48 non-blank, 7,221 bytes), blob
`44662657b9b909f676d12336d226ab8da3f93591`, added in `af348a12e` and last changed in
`162dfccb2`, unchanged since. Method: `git log`, `git show`, `git diff`,
`git merge-base --is-ancestor`, `git hash-object`, source reads of `HerdScreen.tsx`,
`MobileBottomNav.tsx`, the regression test, the Shape 22 state page and
`scripts/fixtures/reflow-seed.json`, a node count of `scripts/gates.json`, and
`npx vitest run src/components/__tests__/herdRegistry.render.test.tsx`.

**Counts.** 2 breaks.

**Break 1 proof (line 9).** `git show --name-status --format= af348a12e` lists eight paths:
`KNOWLEDGE_BASE.md`, `docs/README.md`, `docs/agent/README.md`, the state page,
`docs/agent/team/wire/INDEX.md`, `docs/agent/team/wire/chats.md`, `HerdScreen.tsx` and the
test file. The page names all of these areas except `docs/agent/team/wire/INDEX.md`.
`162dfccb2` changes only the state page.

**Break 2 proof (lines 47, 67).** At the tip, `grep -c "  it(" src/components/__tests__/herdRegistry.render.test.tsx`
is 50 and `npx vitest run src/components/__tests__/herdRegistry.render.test.tsx` prints
`Tests 50 passed (50)`. At `af348a12e` the same grep gives 49; `dde8b9d4d`
(`fix(labels): one breed-variety dash, real ARBA sample varieties, blank-breed save guide`)
adds one `it(...)` for `BREED-VARIETY-DASH-1` at line 662, bringing the file to 50 tests.
The page's 49-passed record was true at landing; it is stale against fresh main.

**Matched evidence (one line per claim).** 68/48/7,221 and blob `44662657b9b909f676d12336d226ab8da3f93591`;
`af348a12e` parent `9a98b9505`, `57e7eb4e9` parents `af348a12e`/`165096d1e`, `162dfccb2` parent
`57e7eb4e9`, landing merge `27082c5c3` parents `bc3c4c787`/`b492e747a`; `9a98b9505..165096d1e`
is docs-only 6 files; Shape 22 lines 61/91 geometry and 15–19 match; `HerdScreen.tsx:1515`
class and one-line diff match; `MobileBottomNav.tsx:19,39,43` labels/aria/md:hidden match;
test line 392, settings 401–404 and assertions 406–409 match; table lines 36–40 equal Part 2
line 66; fixture `scripts/fixtures/reflow-seed.json` exists with `Reflow Buck` line 128 and
`New Zealand` line 130; `HerdScreen.tsx:1489` label and `:1532,1551` option format match;
`scripts/gates.json` length 58; README rows `docs/README.md:41`, `docs/agent/README.md:128`;
wire `docs/agent/team/wire/chats.md:259-264`; no protected file in `af348a12e`/`162dfccb2`;
`/tmp/herd-menu-*` absent.

**Not replayed.** Old red-first test/Playwright run, five-viewport walk/screenshots/console,
tsc, build/dist hash, knowledge write, gates, audit/landing-tree and CI-owned coverage.
