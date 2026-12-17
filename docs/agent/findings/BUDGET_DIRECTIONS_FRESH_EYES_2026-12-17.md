SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# Bundle-direction state page fresh-eyes read — 2026-12-17

**Last-Edited Timestamp:** 2026-12-17

## PART 1 — FOR HUMANS

This is a read-only check of
[`docs/agent/state/BUDGET_DIRECTIONS.md`](../state/BUDGET_DIRECTIONS.md)
on fresh `origin/main` `e28e22591` (`e28e225917c2bebd9b30f32a9cc77f46106e69c5`), fetched on
2026-12-17. All 49 lines (39 non-blank) were read in one pass; no part was skipped. Every path, file
name, count, command, gate, quoted word, state and pointer was checked against the current tree,
the bundle-budget scripts and config, the Merge Train and CI workflows, the moved import-counting
code and its chunk group, the state pages and live keeper and dev-preview builds. The reusable
fresh-eyes read shape in `AskKim/buffy` `agent/IDLE_WORK_SHAPES.md` was read through GitHub raw
(HTTP 200, 11,422 bytes). The page has no reference to the bridge repository, so the name change to
`AskKim/staging` (old `AskKim/Misc`) changes nothing here. The source page was not edited; docs
only. No code, copy, gate, script, test or workflow file changed.

**Result: 2 breaks.**

| Lines | What the page says | What the tree shows | Fix in one sentence |
| --- | --- | --- | --- |
| 10, 41-47 | "2026-12-14 — both entry ceilings were lowered, and the table below is the current reading." The three rows give 110 / 117 / 110 chunks and 380,777 B = 371.85 KiB / 381,574 B = 372.63 KiB / 380,777 B = 371.85 KiB; line 46 calls the keeper row the 2026-12-14 reading. | On fresh `origin/main` `e28e22591`, `npm run build` then `npm run verify:chunks` exits 0 and reports **108 chunks**, 630 static edges, largest code chunk 370 KiB (`index-DYd3KVTE.js`, **378,628 B = 369.75 KiB**), precache 128 entries / 4411 KiB, boot 25 chunks / 1213 KiB. The dev-preview build with `GITHUB_REPOSITORY` and `DEV_PAGES_REPO` set at base `/A3-5/` makes **115 chunks**, 673 static edges, largest code chunk 371 KiB (`index-Cx0VRQ9E.js`, **379,674 B = 370.78 KiB**), precache 130 entries / 4414 KiB, boot 25 chunks / 1216 KiB. `npm run verify:bundle-budget` exits 0 and measures both directions again: dev preview 115 chunks / 673 edges, keeper 108 chunks / 630 edges, under the unchanged 372/373 ceilings. The 380,777/381,574 figures are the 2026-12-14 history from `entry-chunk-room-2026-12-14.md` and `chunk-budget.json`, not the current reading. | Update the three table rows to 108 / 115 / 108 chunks and 378,628 B = 369.75 KiB / 379,674 B = 370.78 KiB / 378,628 B = 369.75 KiB, and change line 10 and line 46 wording to the 2026-12-17 reading or explicitly label the whole table as 2026-12-14 history. |
| 37 | "`scripts/chunk-budget.json` holds two blocks and they carry different numbers." | The file has **three** nested object blocks — `boot`, `devPreview` and `auditBuild` — plus top-level keeper numbers (`chunkCount`, `staticEdges`, `largestChunkKiB`, `precacheEntries`, `precacheKiB`). `MEASURING.md:74-75` names the three sets: top-level keys are the keeper's, `devPreview.*` is the dev preview's, `auditBuild.*` is the all-modules build's. | Say "holds two direction sets of numbers" or name the top-level keeper keys, the `devPreview` block and the `boot`/`auditBuild` blocks. |

### Fix status (2026-12-17)

Both breaks were fixed in `docs/agent/state/BUDGET_DIRECTIONS.md` in commit `87f7ba4e3`; no app
code, copy, gate, script, `scripts/chunk-budget.json` or other page changed. Before the edit, both
required commands were re-run on fresh `origin/main` `f3c96f2d4`: `npm run verify:chunks` and
`npm run verify:bundle-budget` exited 0 with keeper 108 chunks / 378,628 B = 369.75 KiB and dev
preview 115 chunks / 379,674 B = 370.78 KiB against the unchanged 372/373 ceilings. The older
`BUDGET_DIRECTIONS` index rows noted below were left unchanged as the brief asked.

| Break | Status | Fix commit and result |
| --- | --- | --- |
| Table readings (10, 41-47) | Fixed | `87f7ba4e3` — removes the table claim from the 2026-12-14 history paragraph, adds a dated 2026-12-17 current-reading sentence, updates all three rows to 108 / 115 / 108 chunks and 378,628 B = 369.75 KiB / 379,674 B = 370.78 KiB / 378,628 B = 369.75 KiB, and updates the closing wording to the 2026-12-17 reading. |
| `chunk-budget.json` blocks (37) | Fixed | `87f7ba4e3` — replaces "two blocks" with the two direction sets (top-level keeper keys and `devPreview` block), plus separate `boot` and `auditBuild` blocks. |

### What matched

- Page shape and base: 49 lines, 39 non-blank, 3,996 bytes; title, `PART 1 — FOR HUMANS` at line 3
  and `PART 2 — FOR AI / DEVELOPERS` at line 33. Last content commit is `4bf9dd359` (2026-12-15
  00:17 UTC, "perf(chunks): find 1,251 B for the entry chunk and put both ceilings back"). No
  `AskKim/Misc`, `AskKim/staging` or other bridge-repo reference appears; no Markdown links in the
  page; every code path it names exists.
- Caps and history: `scripts/chunk-budget.json` has top-level `largestChunkKiB` **372** and
  `devPreview.largestChunkKiB` **373**; its `largestChunkKiBReason` and `devPreview.reason` record
  374 → 372 and 374 → 373 on 2026-12-14. The keeper and dev-preview entry readings 380,777 B =
  371.85 KiB and 381,574 B = 372.63 KiB are the 2026-12-14 history, matching
  `entry-chunk-room-2026-12-14.md` and the reason fields; their arithmetic is correct.
- Moved code and freed bytes: `countPlatformImportGained`, `countPlatformImportAddedRecords` and
  `describePlatformImportComplete` are exported from `src/domain/syncAndExports.ts:392,416,439`
  and called from `src/hooks/workspaceStore/useBackupFileTransfers.ts:279-281,338-354`;
  `describeImportConflictCard` is exported from `src/domain/animalConflicts.ts:817` and used by
  both import doors (`useBackupFileTransfers.ts:305`, `backupImportController.ts:110`). The import
  awaits `loadSyncAndExports()` just above `mergeWorkspaceSnapshots` (`:278-283`), and
  `vite.config.ts:1011-1012` puts `syncAndExports` in `domain-backups`. The reason fields and
  `entry-chunk-room-2026-12-14.md` record 849 B and 402 B (1,251 B total).
- Train and CI wiring: `scripts/merge-train.ts:450` has the exact step
  `{ label: 'verify:bundle-budget', cmd: 'npm', args: ['run', 'verify:bundle-budget'] }`, run before
  the `git push origin main`; `scripts/verify-bundle-budget.ts` defines `budgetDirections()` with the
  dev-preview direction first (base `/<repo>/`, `DEV_PAGES_REPO` set) and the keeper second (base
  `/`, `DEV_PAGES_REPO` deleted), builds with `npx vite build --base …`, and runs `verify:chunks`.
  `.github/workflows/land-queue.yml:134` passes `DEV_PAGES_REPO: ${{ vars.DEV_PAGES_REPO }}`. The
  `build-size` CI job has no `needs:` and runs beside `verify`; `.github/workflows/ci.yml:264-318`
  runs `verify:chunks`, hidden checks, audit budget and `verify:bundle-budget`. Failure lines from
  `verify-bundle-budget` carry the direction label, and `summariseBudgetFailure` keeps that first
  line for the Merge Train quarantine reason.
- Commands and outputs: `npm run verify:chunks` exists (`package.json:63`) and prints whole KiB;
  `npm run verify:bundle-budget` exists (`package.json:64`) and exits 0 on fresh main with
  `PASS — the dev preview (base /A3-5/) tree is under every bundle ceiling`,
  `PASS — the keeper (base /) tree is under every bundle ceiling`, and the combined PASS line.
  The ceilings 372 (keeper) and 373 (dev preview) did not move; the "same 381 KiB" example remains
  true because 381 is under 373 and above 372.
- Index and pointers: the source page has no outbound links; its two index rows are
  `docs/README.md:310,539` and `docs/agent/README.md:134`. They still summarize older readings
  (118 chunks / 372 / 112 chunks / 371 / 372 KiB and 117 chunks / 373 / 110 chunks / 372 / 381 KiB);
  those rows are outside the source page and were not edited.

### Notes

- `npm run verify:chunks` prints the largest chunk rounded up to whole KiB (370 KiB keeper, 371 KiB
  dev preview); the exact byte figures in this read come from `dist/assets/index-*.js` after each
  build, as `keeper-build-2026-12-14.md` describes. The table's `Largest` bytes have the same
  provenance; this is noted, not counted as a separate break.
- The 2026-12-14 measurement landed in commit `4bf9dd359` on 2026-12-15 00:17 UTC; the page's
  2026-12-14 date matches the measurement record in `chunk-budget.json`, so this is not counted.
- `docs/agent/README.md:134` was updated by the earlier state-pages read to the 2026-12-14 values;
  both README index rows are now stale again against the 2026-12-17 build, but the brief asked for a
  read of the source page and one findings row in each README, so they were left unchanged.

## PART 2 — FOR AI / DEVELOPERS

**Base.** Fresh `origin/main` `e28e225917c2bebd9b30f32a9cc77f46106e69c5` (`e28e22591`), fetched
2026-12-17. `docs/agent/state/BUDGET_DIRECTIONS.md` is 49 lines (39 non-blank), 3,996 bytes; its
last content commit is `4bf9dd3590c99d5f7dbed2eb6e4710c5d8747eb6` (2026-12-15 00:17 UTC). Read-only
on the source page; docs only.

**Evidence read.**
- `docs/agent/state/BUDGET_DIRECTIONS.md` (49 lines), `docs/agent/rules/MEASURING.md`,
  `docs/agent/state/keeper-build-2026-12-14.md`, `docs/agent/state/entry-chunk-room-2026-12-14.md`
  and `docs/agent/state/deploy-chunks-budget-1-2026-12-17.md`.
- `scripts/chunk-budget.json`, `scripts/verify-bundle-budget.ts`, `scripts/merge-train.ts`,
  `scripts/verify-chunk-graph.ts`, `scripts/lib/chunk-budget-dev-preview.ts`, `package.json`,
  `.github/workflows/ci.yml`, `.github/workflows/land-queue.yml`.
- `src/domain/syncAndExports.ts`, `src/domain/animalConflicts.ts`,
  `src/hooks/workspaceStore/useBackupFileTransfers.ts`,
  `src/hooks/workspaceStore/backupImportController.ts`, `vite.config.ts`.

**Probes run.**
- `npm run rules:load` PASS; receipt `/tmp/pf-rules-receipt.bb26a9e0ec59.json`.
- `git fetch origin main`; base `e28e225917c2bebd9b30f32a9cc77f46106e69c5`; page 49 lines, 39
  non-blank, 3,996 bytes; `git log -1 --format='%h %ci %s' -- docs/agent/state/BUDGET_DIRECTIONS.md`
  gave `4bf9dd359 2026-12-15 00:17:09 +0000`.
- `npm run build` exit 0; `npm run verify:chunks` exit 0: `108 chunks, 630 static edges, 0 distinct
  cycle(s)`, largest code chunk `370 KiB (index-DYd3KVTE.js)`, precache `128 entries / 4411 KiB`,
  boot `25 chunks / 1213 KiB`; `ls -l dist/assets/index-DYd3KVTE.js` is 378,628 B (369.75 KiB).
- `GITHUB_REPOSITORY=AskKim/A3-5 DEV_PAGES_REPO=AskKim/A3-5 npx vite build --base /A3-5/` exit 0:
  115 chunks; `dist/assets/index-Cx0VRQ9E.js` is 379,674 B (370.78 KiB); 371 KiB reported by the
  gate. `npm run verify:bundle-budget` exit 0: dev preview 115 chunks / 673 static edges / largest
  371 KiB / precache 130 entries / 4414 KiB / boot 25 chunks / 1216 KiB; keeper 108 chunks / 630
  edges / largest 370 KiB / precache 128 entries / 4411 KiB / boot 25 chunks / 1213 KiB; both PASS.
- Node JSON key scan of `scripts/chunk-budget.json`: object keys `boot`, `devPreview` and
  `auditBuild`; top-level numeric keeper keys `chunkCount`, `staticEdges`, `largestChunkKiB`,
  `precacheEntries`, `precacheKiB`.
- `rg` on the moved symbols found all definitions and both import-door callers; `vite.config.ts`
  groups `syncAndExports.ts` in `domain-backups`.
- Work-shape fetch: `https://raw.githubusercontent.com/AskKim/buffy/main/agent/IDLE_WORK_SHAPES.md`
  HTTP 200, 11,422 bytes.
- Standing checks on this findings branch: `npm run audit:docs -- --check`,
  `npm run verify:agent-doc-links`, `git diff --check`; results are in the landing report.

**Coverage.**

| Lines | Checked | Result |
| --- | --- | --- |
| 1-8 | Title, Part 1, boot/chunk anecdote | title and headings match; the anecdote is the historical lead-in before the 2026-12-14 paragraph; no bridge-repo reference |
| 10-20 | 2026-12-14 ceilings, moved functions, imported chunk, freed bytes, entry sizes | ceilings and history match; material symbols, files, chunk group, 849/402 B and arithmetic match; break at 10/current-reading claim when read against today's table |
| 22-31 | Merge Train step, `budgetDirections()`, `chunk-budget.json` roles, CI `build-size`, failure labels | all quoted code and wiring match; no `needs:` on `build-size` |
| 33-37 | Part 2 quote rule and "two blocks" | direction/base/command rule is valid; break at 37 (three object blocks plus keeper keys) |
| 39-49 | Table rows, ceilings, 381 KiB example | 372/373 ceilings and 381 KiB example match; counts/sizes in all three rows are stale → break at 10, 41-47 |

**Checks for this findings page.** `npm run audit:docs -- --check`,
`npm run verify:agent-doc-links` and `git diff --check` run on this branch before landing; results
are in the landing report. The read changed no source page, code, copy, gate, script, test or
workflow. The next job this reveals is the fix round for these two source-page breaks (and the
stale `BUDGET_DIRECTIONS` rows in `docs/README.md` and `docs/agent/README.md`).
