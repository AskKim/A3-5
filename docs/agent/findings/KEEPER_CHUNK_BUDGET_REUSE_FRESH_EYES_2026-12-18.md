SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# Keeper chunk budget reuse state page fresh-eyes read — 2026-12-18

**Last-Edited Timestamp:** 2026-12-18

## PART 1 — FOR HUMANS

This is a read-only fresh-eyes check of
[`docs/agent/state/keeper-chunk-budget-reuse-2026-12-18.md`](../state/keeper-chunk-budget-reuse-2026-12-18.md)
on fresh `origin/main` `0e2ae3f61` (`0e2ae3f6164e4b90abb5a8826e1755ada78f4db1`), fetched on
2026-12-18. All 75 lines (63 non-blank, 5,030 bytes) were read. The page blob is
`b479b990819cd68cd1ad142904d228b765db41d5`, created and last changed in `2a9aa60dc`
(2026-12-18T17:30:08Z, parent `f250d58f8`), merged by `5e3ff6424` (2026-12-18T18:03:05Z).
The source page was not edited; no script, workflow, budget file or existing README text changed.

**Result: 4 breaks.**

**Fix status (2026-12-18, commit `a6cc5d612`).** All 4 breaks are fixed in [`docs/agent/state/keeper-chunk-budget-reuse-2026-12-18.md`](../state/keeper-chunk-budget-reuse-2026-12-18.md): line 36 now says `largestChunkKiB` is 372 for both keeper and dev preview; lines 18-19, 30-31, 52 and 55-57 now use the fresh-tip totals (keeper 127 entries / 4,587 KiB, largest 371 KiB; release 3,601 KiB, audit ceiling 5,713 KiB; dev preview 134 entries / 4,953 KiB); line 71 now says one new test with five manifest-reuse assertions; and **Files changed** now names generated `KNOWLEDGE_BASE.md` and `docs/agent/team/wire/INDEX.md`. The state-page README rows repeat no corrected number, so they are unchanged; old wire entries are left as written history. The read below is kept as written and the break count stays 4.

| # | Lines | What the page says | What is true now | Proof |
| --- | --- | --- | --- | --- |
| 1 | 36 | "`largestChunkKiB` stays 372 / 373" for keeper / dev preview. | Both ceilings are 372: top-level `largestChunkKiB` is 372 and `devPreview.largestChunkKiB` is 372. | `jq '{largestChunkKiB, dev:.devPreview.largestChunkKiB}' scripts/chunk-budget.json` -> `{"largestChunkKiB":372,"dev":372}`; lines 53 and 44 of `scripts/chunk-budget.json`; same at `f250d58f8`, `2a9aa60dc` and `0e2ae3f61`. |
| 2 | 18-19, 30-31, 52, 55-57 | Keeper build is 127 entries / 4,582 KiB with largest 370 KiB; release total 3,596 KiB against audit ceiling 5,708 KiB; dev preview is 134 entries / 4,947 KiB. | The quotes match `f250d58f8` and fix commit `2a9aa60dc` exactly, but not fresh tip `0e2ae3f61`: keeper is 107 chunks, 626 edges, 127 entries / 4,587 KiB, largest 371 KiB; release total 3,601 KiB against audit ceiling 5,713 KiB (3,601 + 2,112); dev preview is 114 chunks, 670 edges, 134 entries / 4,953 KiB, largest 372 KiB. Chunks, edges, entry counts and PASS/PASS still match. | Current `npm run build` + `npm run verify:chunks` -> `107 chunks, 626 static edges`, `largest code chunk 371 KiB (index-CswMLEWh.js)`, `precache 127 entries / 4587 KiB`; asset JS total 3,687,235 B = 3,601 KiB; current `verify:audit-budget -- --build` -> PASS, release 3601 KiB, derived ceiling 5713 KiB; current `npm run verify:bundle-budget -- --reuse-keeper-dist` -> PASS, dev preview `114 chunks, 670 static edges`, `precache 134 entries / 4953 KiB`. Fix-tree runs on `2a9aa60dc` reproduce the page's 4,582 / 370 / 3,596 / 5,708 / 4,947 numbers and PASS. |
| 3 | 71 | The test change is "3 new manifest-reuse assertions". | `bundleBudgetGate.test.ts` gained one test with five `expect(...)` assertions: keeper release true; dev preview false; audit build false; old manifest false; `null` false. The file now has 4 tests, and 4/4 pass. | `git show 2a9aa60dc -- src/domain/__tests__/bundleBudgetGate.test.ts` adds five `+    expect(isReusableKeeperManifest(...))` lines inside one `it(...)`; `npx vitest run src/domain/__tests__/bundleBudgetGate.test.ts` -> 4 passed (4). |
| 4 | 62-72 | A "**Files changed.**" list naming the five scripts/test files, the state page, README rows and the `bo` wire entry. | Commit `2a9aa60dc` changed 11 files. The list omits two changed files: `KNOWLEDGE_BASE.md` and `docs/agent/team/wire/INDEX.md`. | `git show --name-status --format= 2a9aa60dc` lists `KNOWLEDGE_BASE.md` and `docs/agent/team/wire/INDEX.md` beside the nine named files/areas; `git show --stat 2a9aa60dc` -> 11 files changed. |

### What matched

- **Base, fix commit and merge.** `f250d58f8` is a commit (2026-12-18T16:42:47Z); `2a9aa60dc`
  (`fix(merge-train): stop keeper budget reusing the dev-preview dist`) has parent `f250d58f8`
  and was merged as `5e3ff6424` (parents `e9802fd35`, `2a9aa60dc`, 18:03:05Z). The page names
  no fix commit or merge hash; git history supplies them.
- **Cause and scripts.** `scripts/verify-audit-budget.ts` now sets `PEDIGREE_HIDDEN_AUDIT: ''`
  and `DEV_PAGES_REPO: ''` in the release-build env and passes it through `runBuild`, whose env
  spreads `process.env` under `extraEnv`. `scripts/vite-plugin-omit-hidden-screens.ts` writes
  `devPreview` into `hidden-omitted.json`. `OmittedManifest` in
  `scripts/verify-hidden-omission.ts` has optional `devPreview`. `isReusableKeeperManifest()`
  in `scripts/verify-bundle-budget.ts` requires `auditBuild === false && devPreview === false`
  and `hasReusableKeeperDist()` uses it.
- **Red reproduced on `f250d58f8`.** With `GITHUB_REPOSITORY=AskKim/A3-5` and
  `DEV_PAGES_REPO=AskKim/A3-5`, old `verify:audit-budget -- --build` exits 0 and leaves the
  dev-preview release dist with 114 chunks, 670 edges, 134 precache entries / 4,947 KiB and
  `hidden-omitted.json` `{ "auditBuild": false }`; old `verify:bundle-budget --
  --reuse-keeper-dist` exits 1 with `reusing existing keeper (base /) dist/.` and
  `keeper (base /): chunk count: 114 exceeds the 112 budget — biggest file: ... (372 KiB)`.
- **Green verified on `2a9aa60dc`.** In the train env, `verify:audit-budget -- --build` exits 0:
  107-chunk keeper release, 3,596 KiB release total, derived ceiling 5,708 KiB (3,596 + 2,112),
  all-modules 5,398 KiB, manifest `{ auditBuild: false, devPreview: false }`.
  `verify:bundle-budget -- --reuse-keeper-dist` exits 0 and reports keeper 107 chunks, 626
  edges, 127 entries / 4,582 KiB, largest 370 KiB, and dev preview 114 chunks, 670 edges,
  134 entries / 4,947 KiB, largest 372 KiB. `bundleBudgetGate.test.ts` passes 4/4.
- **Budget file shape.** `scripts/chunk-budget.json` was untouched by the fix (`git diff
  f250d58f8..2a9aa60dc -- scripts/chunk-budget.json` is empty); `chunkCount` is 112 keeper / 115
  dev preview, `precacheKiB` is 4,639 keeper / 4,955 dev preview, and `auditBuild` is 138 chunks /
  385 KiB. The false pair is only `largestChunkKiB` 372 / 373.
- **Paths, commands and README rows.** All cited scripts, `scripts/chunk-budget.json`,
  `dist/hidden-omitted.json` and the package commands exist. The state README rows at
  `docs/README.md:542` and `docs/agent/README.md:96` match the page and do not repeat the wrong
  ceiling pair or assertion count. "Never touched" matches the commit: no
  `prompts/master_system_prompt.md`, scorecard, deploy files, keep-off list or `AskKim/Pedigree`
  change.

### Notes (not counted as breaks)

- **Line 48 filename hash.** Rebuilding `f250d58f8` in the same train env gives
  `index-CIoEL_ie.js (372 KiB)` rather than the quoted `index-CNR5Zqju.js (372 KiB)`; a direct
  dev-preview build gives `index-D2l36ffi.js (372 KiB)`. Counts and size match, and chunk hashes
  can vary with build environment, so this is not counted as a break.
- **Quarantine branch names.** The exact Merge Train quarantine history is not stored in the
  repository; the old command reproduces the exact `keeper (base /): chunk count: 114 exceeds the
  112 budget` failure on `f250d58f8`.

## PART 2 — FOR AI / DEVELOPERS

**Basis.** `origin/main` at read: `0e2ae3f6164e4b90abb5a8826e1755ada78f4db1` (`0e2ae3f61`).
Target page blob `b479b990819cd68cd1ad142904d228b765db41d5`, 75 lines, created and last changed in
`2a9aa60dc9a609c92157b2faf50e2fc3f5c99fc0` (parent `f250d58f80294e62aeb8d9872b63de0cfe68df17`,
2026-12-18T17:30:08Z), merged by `5e3ff6424` (parents `e9802fd35` and `2a9aa60dc`, 18:03:05Z).
The page does not name either merge or the fix commit; it names only base `f250d58f8`. All 275
commits after `2a9aa60dc` are on the fresh tip; later app changes explain the build-total drift.

**Break 1 proof (line 36).** `scripts/chunk-budget.json` top-level `largestChunkKiB` is 372
(line 53) and `devPreview.largestChunkKiB` is 372 (line 44); the value was 372 / 372 at
`f250d58f8`, `2a9aa60dc`, `5e3ff6424` and `0e2ae3f61`. The page says `372 / 373`.

**Break 2 proof (lines 18-19, 30-31, 52, 55-57).** Fresh-tip commands and outputs:

- `env -u DEV_PAGES_REPO -u PEDIGREE_HIDDEN_AUDIT -u GITHUB_REPOSITORY npm run build` then
  `npm run verify:chunks`: `107 chunks, 626 static edges, 0 distinct cycle(s)`; `largest code
  chunk 371 KiB (index-CswMLEWh.js)`, `precache 127 entries / 4587 KiB`, boot 25 chunks /
  1213 KiB; PASS. `dist/assets/*.js` total is 3,687,235 B -> 3,601 KiB.
- `GITHUB_REPOSITORY=AskKim/A3-5 DEV_PAGES_REPO=AskKim/A3-5 npm run verify:audit-budget --
  --build`: PASS, all-modules 136 chunks / 383 KiB / 5,403 KiB against derived ceiling 5,713 KiB
  (release 3,601 KiB + 2,112 KiB allowance), manifest `{ auditBuild: false, devPreview: false }`.
- `npm run verify:bundle-budget -- --reuse-keeper-dist`: PASS, keeper reuses 107-chunk release
  dist with 127 entries / 4,587 KiB and largest 371 KiB under 112/372; dev preview builds fresh
  with 114 chunks, 670 edges, 134 entries / 4,953 KiB, largest 372 KiB, under 115/372.

The page's 4,582 / 370 / 3,596 / 5,708 / 4,947 numbers are exact at `f250d58f8` and
`2a9aa60dc`: rebuilding `2a9aa60dc` gives release total 3,596 KiB, derived ceiling 5,708 KiB,
keeper 127 entries / 4,582 KiB, largest 370 KiB, dev preview 134 entries / 4,947 KiB, largest
372 KiB. They are stale on fresh tip `0e2ae3f61`.

**Break 3 proof (line 71).** `git show 2a9aa60dc -- src/domain/__tests__/bundleBudgetGate.test.ts`
adds one `it('reuses only a keeper release dist, never the dev preview or an audit build', ...)`
with five `expect(...)` assertions (keeper true; dev preview false; audit build false; old
manifest false; null false). The file now has 4 tests; `npx vitest run
src/domain/__tests__/bundleBudgetGate.test.ts` passes 4/4. The count is five, not three.

**Break 4 proof (lines 62-72).** `git show --name-status --format= 2a9aa60dc` lists 11 files:
the state page, both READMEs, wire `INDEX.md`, `bo.md`, `KNOWLEDGE_BASE.md`, the four scripts
and the test. The page's **Files changed** bullets name nine files/areas and omit
`KNOWLEDGE_BASE.md` and `docs/agent/team/wire/INDEX.md`.

**Source behavior verified (no break).** `scripts/verify-audit-budget.ts` lines around the
release build use `const env: NodeJS.ProcessEnv = { ...process.env, PEDIGREE_HIDDEN_AUDIT: '',
DEV_PAGES_REPO: '' };` and `runBuild` spreads `process.env` before `extraEnv`.
`scripts/vite-plugin-omit-hidden-screens.ts` emits `auditBuild` and `devPreview`;
`scripts/verify-hidden-omission.ts` `OmittedManifest` has optional `devPreview`;
`scripts/verify-bundle-budget.ts` exports `isReusableKeeperManifest` checking both false and
`hasReusableKeeperDist()` uses it. The old `f250d58f8` run reproduces the red failure; the
`2a9aa60dc` run reproduces the green results. State README rows at `docs/README.md:542` and
`docs/agent/README.md:96` resolve and match.

**Checks on this docs commit:** `npm run audit:docs -- --check`, `npm run verify:agent-doc-links`,
`npm run verify:gates`, `git diff --check`.
