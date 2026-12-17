SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# Deploy chunks budget state page fresh-eyes read — 2026-12-17

**Last-Edited Timestamp:** 2026-12-17

## PART 1 — FOR HUMANS

This is a read-only check of
[`docs/agent/state/deploy-chunks-budget-1-2026-12-17.md`](../state/deploy-chunks-budget-1-2026-12-17.md)
on fresh `origin/main` `2223375b0` (`2223375b0a61c15cea473ca940c39dbe75adc81c`), fetched on
2026-12-17. All 117 lines (99 non-blank), 7,626 bytes, were read in one pass; no part was skipped.
Every path, file name, count, command, gate, quoted word, state and pointer was checked against
the current tree, the fix and merge commits (`1f08a38a7`, `607b76869`, `55d0b5f6e`), the chunk
budget and block scripts, the Deploy workflow and its GitHub API run/job records, local builds of
the base, fix and merged trees, the focused tests and both bundle-budget directions. The reusable
fresh-eyes read shape in `AskKim/buffy` `agent/IDLE_WORK_SHAPES.md` was read through GitHub raw
(HTTP 200, 11,422 bytes). The page has no reference to the bridge repository under either name
(`AskKim/Misc` or `AskKim/staging`); it names only `AskKim/A3-5` in its reproduction commands. The
source page was not edited; docs only. No code, copy, gate, script, test or workflow file changed.

**Result: 2 breaks; both fixed in `34523f33c`.**

| Lines | What the page says | What the tree shows | Fix in one sentence | Fix status |
| --- | --- | --- | --- | --- |
| 23, 26, 32-38 | "the entry chunk fell 1 B"; the Before/After table gives the entry chunk as 379,436 B → 379,435 B while the boot-closure row's After cell is explicitly the merged tree with `55d0b5f6e` (1,243,385 B). | Building the dev preview with the 72-character OAuth ID gives: base `49afd1f08` entry `index-DplfaKbR.js` **379,436 B**; pre-merge fix `1f08a38a7` entry `index-BJ42OPBv.js` **379,435 B**; merged tree `607b76869` (the parents are `ac92b2db6` + `55d0b5f6e`, same code as final state-page commit `d426fdb9b`) entry `index-DRMucVA3.js` **379,443 B**, boot 1,243,385 B. The +8 B from main's `useKeyboardInset` fix (the only code change between `49afd1f08` and `55d0b5f6e`) landed in the entry chunk, so on the merged tree the entry chunk is **+7 B**, not −1 B. | Keep the −1 B and 379,435 B as the pre-merge fix result, and put 379,443 B in the merged-tree After entry cell (or label each After cell's tree). | Fixed in `34523f33c` — source page now labels the −1 B as pre-merge, adds the merged-tree entry 379,443 B (+7 B), and puts 379,443 B in the table's merged-tree After cell. |
| 61-71 | "From a clean `origin/main` `49afd1f08` tree" the reproduction commands return exit 1 with `FAIL — boot closure size: 1218KiB exceeds the 1217KiB budget — biggest file: index-C9DWO8w-.js (371 KiB)`. | Running the stated build command on `49afd1f08` with the stated 72-character test ID (Node `npx vite build` and Bun `bun run build` both) writes `index-DplfaKbR.js`, not `index-C9DWO8w-.js`, and `scripts/verify-chunk-graph.ts` prints two lines: `[verify:chunks] FAIL — 1 bundle budget failure(s):` then `  - boot closure size: 1218KiB exceeds the 1217KiB budget — biggest file: index-DplfaKbR.js (371 KiB)`. The combined `FAIL — boot closure size:` string never prints, and `index-C9DWO8w-.js` is not produced by the stated commands (the Deploy run's own head `ce58a285` gives `index-DVo3AvNX.js` with the test ID; its live OAuth value is the likely source of a different hash). | Quote the actual two lines and `index-DplfaKbR.js` from the reproduced base build, or label the hash as the Deploy run's own client-ID build. | Fixed in `34523f33c` — source page now quotes both printed lines and `index-DplfaKbR.js` from the reproduced base build. |

### What matched

- Page shape and base: 117 lines, 99 non-blank, 7,626 bytes; Part 1 at line 3, Part 2 at line 59;
  last content commit `d426fdb9b` (2026-12-17 06:53 UTC, "docs(chunks): record merged-tree boot
  measurement"). No Markdown links and no bridge-repo name; every backticked path exists.
- Deploy record: GitHub API run `49982255876` is "Deploy to GitHub Pages", conclusion `failure`,
  event `workflow_dispatch`, created 2026-12-17T05:15:55Z, head `ce58a285`; job `154066030206` is
  named `build`, conclusion `failure`, started 05:16:22Z and completed 05:18:50Z. Its failed step
  11 is `Build subpath-safe production bundle (Bun CLI --base)`, which runs
  `bun run build --base="$BASE_PATH"` and `bun run verify:chunks`
  (`.github/workflows/deploy-pages.yml:176,201-202`). The run's head `ce58a285` (05:13:30 UTC) is
  an ancestor of the page's base `49afd1f08` (06:16:55 UTC); the code differences
  (`AnimalEditorModal.tsx`, `BreedPicker.tsx`, `adminPlanRunSummary.ts`, rehearsal/tests) do not
  change the deploy-like boot size: both builds measure boot 1,246,261 B and entry 379,436 B.
- Base measurements: the deploy-like build of `49afd1f08` measures boot **1,246,261 B =
  1217.052 KiB** (reported 1218 KiB) against the **1,246,208 B** (1217 KiB) ceiling, 53 B over;
  `vendor-icons` is 43,873 B and the entry chunk is 379,436 B. Without the OAuth env it measures
  boot **1,246,189 B = 1216.981 KiB** (reported 1217 KiB), 19 B under. The OAuth value appears in
  the built `pedigreeAppWiring-*.js`; the 72 B difference matches the 72-character test ID. All
  arithmetic (19, 53, 72, 2,831, 2,823, 2,883, 8) is correct. The old `devPreview.margin` in
  `1f08a38a7^` says "The next Admin change must find its own room … rather than raise
  bootAllowanceKiB", matching lines 14-16.
- Fix commit `1f08a38a7`: the base tree has exactly the ten named Admin-only lucide icons (guard
  simulation over `49afd1f08`: `CircleDot, ClipboardCopy, Flame, FolderTree, Gauge, LifeBuoy, Play,
  ScanEye, ScrollText, Workflow`); all nine component diffs match the listed replacements, the
  breadcrumb uses `FileCode2`/`Lightbulb`, and the guard exists and is described correctly. The
  build gives **115 chunks, 673 static edges, 0 cycles**, entry `index-BJ42OPBv.js` **379,435 B**,
  `vendor-icons` **40,990 B**, precache 130 entries / 4401 KiB, boot **1,243,377 B = 1214.235 KiB**
  (reported 1215 KiB), **2,831 B under** the unchanged ceiling, exit 0 and PASS. `chunk-budget.json`
  changed only `devPreview.reason` and `devPreview.margin`; no numeric field moved.
- Merged tree `607b76869` with `55d0b5f6e`: the only code change between `49afd1f08` and
  `55d0b5f6e` is `src/hooks/useKeyboardInset.ts` plus its test; the merged deploy-like build gives
  boot **1,243,385 B = 1214.243 KiB** (reported 1215 KiB), **2,823 B under**, and entry 379,443 B
  (see break 1). The normal env build moved 1217 KiB → 1215 KiB; the keeper build measures boot
  25 chunks / **1212 KiB** under its unchanged **1213 KiB** ceiling and omits the Admin chunks;
  `devPreview.bootAllowanceKiB` remains 4.
- Guard and checks: `adminClusterIcons.test.ts` walks non-test `src/` files, parses named
  `lucide-react` imports and fails when an Admin-cluster icon has no non-cluster owner; it passes on
  the current and fix trees. At `1f08a38a7` the listed 13 test files pass **94 tests** (current
  main has 95 because later commit `a3e84d487` added one `adminScreen` test). `npm run
  verify:bundle-budget` at `607b76869` exits 0 and prints dev preview 115 chunks / 673 edges /
  largest 371 KiB / 130 precache entries / **4400 KiB** / boot 25 chunks / **1215 KiB**, and keeper
  108 chunks / 630 edges / 370 KiB / 128 precache entries / **4397 KiB** / boot 25 chunks / **1212
  KiB**. All named check scripts exist in `package.json`; `LANDED.md`, the `chats` wire entry and
  the `chunk-budget.json` reason/margin corroborate the fix and landing.
- Other changed files: `1f08a38a7` changed `KNOWLEDGE_BASE.md`, both READMEs, the state page,
  `chunk-budget.json`, the nine components and the guard; `ac92b2db6` added `LANDED.md`, the
  `chats` wire entry and the regenerated `wire/INDEX.md` row; `d426fdb9b` refreshed the merged-tree
  figures in the page, both README rows, `LANDED.md` and the budget margin. The page's statement
  that no gate, allowance, ceiling, deploy workflow, release branch or live repo was touched holds.
- Index rows: `docs/README.md:338` and `docs/agent/README.md:140` both exist and link to the source
  page; their main figures match the page's merged-tree record (the agent row's "freed 2,884 B"
  arithmetic is noted below, outside the source page).

### Notes

- `docs/agent/README.md:140` says "freed 2,884 B" while quoting boot 1,246,261 B → 1,243,385 B on
  the merged tree; that net drop is **2,876 B** (2,884 B is the pre-merge base-to-fix drop, 53 +
  2,831 B). It is an existing index row outside the source page, so it is noted, not counted and
  not edited.
- The landing commit `ac92b2db6` also regenerated `docs/agent/team/wire/INDEX.md` (one summary
  row updated from `chats.md`); the page mentions one `chats` wire entry but not the regenerated
  index. Not counted as a break.
- The Deploy run ran on `ce58a285`, an ancestor of the page's base `49afd1f08`; the stated
  reproduction works on `49afd1f08` and gives the same 1,246,261 B / 1218 KiB failure, while the
  chunk filename differs (see break 2).
- Current fresh `origin/main` `2223375b0` has moved past the fix-time readings: a deploy-like
  build now reports 115 chunks, 673 edges, largest 371 KiB (`index-CPcuI1Ok.js`, 379,794 B),
  precache 130 entries / 4422 KiB, boot 25 chunks / 1216 KiB; `vendor-icons` remains 40,990 B. The
  page's 1215 KiB / 4401 KiB after figures are the fix-time measurement at `55d0b5f6e`, so this
  drift is noted, not counted.
- The browser observations in lines 50-57 were not re-run in this read; the named screens and
  routes exist, but the visual overflow, icon-render and console claims remain recorded state and
  were not independently verified here.

## PART 2 — FOR AI / DEVELOPERS

**Base.** Fresh `origin/main` `2223375b0a61c15cea473ca940c39dbe75adc81c` (`2223375b0`), fetched
2026-12-17. `docs/agent/state/deploy-chunks-budget-1-2026-12-17.md` is 117 lines (99 non-blank),
7,626 bytes, blob `0702a40251d68f2b110c1eb4ae7a7020468a3946`; last content commit `d426fdb9b`
(2026-12-17 06:53 UTC). Read-only on the source page; docs only.

**Evidence read.**
- `docs/agent/state/deploy-chunks-budget-1-2026-12-17.md` (117 lines),
  `docs/agent/state/BUDGET_DIRECTIONS.md`, `docs/agent/team/LANDED.md`,
  `docs/agent/team/wire/chats.md`, `docs/agent/team/wire/INDEX.md`, `docs/README.md`,
  `docs/agent/README.md`.
- `scripts/chunk-budget.json`, `scripts/verify-chunk-graph.ts`, `scripts/verify-bundle-budget.ts`,
  `scripts/lib/chunk-budget-dev-preview.ts`, `package.json`, `.github/workflows/deploy-pages.yml`.
- `src/components/__tests__/adminClusterIcons.test.ts`, the nine changed component files and their
  focused test files; commits `49afd1f08`, `1f08a38a7`, `ac92b2db6`, `55d0b5f6e`, `607b76869`,
  `d426fdb9b`, `a3e84d487`; GitHub API run `49982255876` and job `154066030206`.

**Probes run.**
- `npm run rules:load` PASS; receipt `/tmp/pf-rules-receipt.bb26a9e0ec59.json`.
- `git fetch origin main`; base `2223375b0a61c15cea473ca940c39dbe75adc81c`; page 117 lines, 99
  non-blank, 7,626 bytes; `git log -1 --format='%h %ci %s' -- docs/agent/state/deploy-chunks-budget-1-2026-12-17.md`
  gave `d426fdb9b 2026-12-17 06:53:37 +0000`.
- Work-shape fetch: `https://raw.githubusercontent.com/AskKim/buffy/main/agent/IDLE_WORK_SHAPES.md`
  HTTP 200, 11,422 bytes.
- GitHub API: run `49982255876` failure, head `ce58a285`; job `154066030206` name `build`, failure,
  failed step `Build subpath-safe production bundle (Bun CLI --base)`; `git merge-base --is-ancestor
  ce58a285 49afd1f08` exit 0; `git diff --stat 49afd1f08 55d0b5f6e -- src scripts vite.config.ts
  package.json index.html` lists only `src/hooks/useKeyboardInset.ts` and its test.
- Worktree builds (detached `/tmp` worktrees with shared `node_modules`):
  - `49afd1f08` deploy-like (`GITHUB_REPOSITORY=AskKim/A3-5 DEV_PAGES_REPO=AskKim/A3-5
    VITE_GOOGLE_CALENDAR_OAUTH_CLIENT_ID=123456789012-abcdefghijklmnopqrstuvwxyz123456.apps.googleusercontent.com
    npx vite build --base /A3-5/`): exit 0, entry `index-DplfaKbR.js` 379,436 B, vendor-icons
    43,873 B, boot 1,246,261 B / 1218 KiB, verify exit 1 with `index-DplfaKbR.js`; without OAuth:
    boot 1,246,189 B / 1217 KiB. Rebuilt with `bun run build --base=/A3-5/` also gives
    `index-DplfaKbR.js`. `ce58a285` deploy-like gives entry `index-DVo3AvNX.js`, boot 1,246,261 B.
  - `1f08a38a7` deploy-like: exit 0, entry `index-BJ42OPBv.js` 379,435 B, vendor-icons 40,990 B,
    boot 1,243,377 B / 1215 KiB, precache 130 / 4401 KiB, 115 chunks / 673 edges / 0 cycles, PASS.
  - `607b76869` deploy-like: exit 0, entry `index-DRMucVA3.js` **379,443 B**, boot 1,243,385 B /
    1215 KiB, precache 130 / 4401 KiB, PASS. `npm run verify:bundle-budget` exit 0: dev preview
    `115 chunks / 673 edges / 371 KiB / 130 entries / 4400 KiB / boot 25 / 1215`; keeper
    `108 chunks / 630 edges / 370 KiB / 128 entries / 4397 KiB / boot 25 / 1212`.
  - Current `2223375b0` deploy-like: entry `index-CPcuI1Ok.js` 379,794 B, vendor-icons 40,990 B,
    boot 1,244,838 B / 1216 KiB, precache 130 / 4422 KiB, PASS.
- `npx vitest run` on the listed 13 files at `1f08a38a7`: 13 passed, **94 tests**; on current
  `2223375b0`: 13 passed, 95 tests.
- Node simulation of the guard over `49afd1f08`: 10 Admin-only icons, matching the page's list;
  `npx vitest run src/components/__tests__/adminClusterIcons.test.ts` passes on the current tree.
- `rg` on the source page: no `AskKim/Misc`, `AskKim/staging`, `buffy` or `bridge`; no Markdown
  links. `rg` on `scripts/chunk-budget.json`, `LANDED.md` and the README rows corroborated the
  recorded figures; the agent README row arithmetic is noted above.
- Standing checks on this findings branch: `npm run audit:docs -- --check`,
  `npm run verify:agent-doc-links`, `git diff --check`; results are in the landing report.

**Coverage.**

| Lines | Checked | Result |
| --- | --- | --- |
| 1-16 | Title, base, Deploy failure, local vs Deploy boot cause, old margin quote | run/job/step and base commit match; boot 1,246,189 and 1,246,261 B, OAuth placement and arithmetic match; old margin quote matches |
| 18-27 | Ten icons, replacements, unchanged budget, vendor/icons/boot before/after, merged +8 B | icon lists and mappings match; vendor-icons and boot numbers match; entry-chunk −1 B wording is only true pre-merge → break 1 |
| 29-43 | Before/after table, normal env, keeper, allowance | boot/ceiling/headroom/vendor rows match; entry After cell 379,435 B mixes pre-merge tree with merged-tree boot row → break 1; normal env 1217→1215, keeper 1212/1213, allowance 4 match |
| 45-57 | Regression guard and browser observations | guard path, scan behavior, red-first ten-icon behavior and pass match; browser claims not re-run |
| 59-74 | Reproduction commands, before failure quote, after output | commands work and after values match; failure quote combines header/bullet and names `index-C9DWO8w-.js` instead of reproduced `index-DplfaKbR.js` → break 2 |
| 76-99 | Nine file mappings, guard description, other changed files, untouched scope | all mappings/paths/guard description match; commits and budget diff confirm no numeric/gate/workflow change; wire INDEX omission noted |
| 101-117 | tsc, 13-file test count, bundle-budget values, all named check scripts | 94 tests at `1f08a38a7`, 4400/4397 KiB and 1215/1212 boot match at `607b76869`; all scripts exist; LANDED reports PASS |

**Checks for this findings page.** `npm run audit:docs -- --check`,
`npm run verify:agent-doc-links` and `git diff --check` run on this branch before landing; results
are in the landing report. The read changed no source page, code, copy, gate, script, test or
workflow. The next job this reveals is the fix round for these two source-page breaks.
