SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# Rule details fresh-eyes read — 2026-12-17

**Last-Edited Timestamp:** 2026-12-17

## PART 1 — FOR HUMANS

This is a read-only check of [`docs/agent/rules/RULE_DETAILS.md`](../rules/RULE_DETAILS.md) on fresh
`origin/main` `9d267422d` (`9d267422d07d5cc219b0a82a67de6993dfb71e78`). All 68 lines (52 non-blank)
were read word for word. Every claim, path, command, quote, count and named commit was checked
against the tree, `AGENTS.md` and the pages it points to or overlaps, `package.json`,
`vitest.config.ts`, the scripts it names and the tests it cites. The source page was not edited; no
code or copy changed.

**Result: 5 breaks.**

**Fix status:** fixed on 2026-12-17 in `91dda4180` — all 5 breaks applied in the proposed wording.

| Lines | What the page says | What the tree shows | Fix in one sentence |
| --- | --- | --- | --- |
| 18 | "`npm run test:changed` (`vitest related --run`) covers the files a slice touched" | `package.json:24` maps `test:changed` to `vitest related --run`, but Vitest 5.1.2 `related [...filters]` takes the source files as filters. A probe appended a line to `src/domain/__tests__/modelsDateParsing.test.ts` and ran `npm run test:changed`: it printed "No changed files found, exiting with code 0" and ran no tests; the file was restored. The script covers only the files passed to it (`npm run test:changed -- <files>`). | Say to name the files a slice touched: `npm run test:changed -- <files>` (`vitest related --run <files>`) covers the tests related to them; the bare script runs nothing. |
| 25 | "the shard fallback (`coverage:domain\|components\|storage\|hooks\|engine\|native`) is a report, never the floor." | `package.json:118-124` has seven shard scripts, including `coverage:scripts` (added in `e0054213e`, 2026-12-05); `vitest.config.ts:25-33` lists `'scripts'` in `COVERAGE_AREAS`. Unlike the six `src/` shards, `vitest.config.ts:198-210` gives the `scripts` shard its own `scripts/**` floors (17/16/18/17), so `coverage:scripts` enforces a floor and is not just a report. | Keep the six `src/` shards as reports with no floor, and add that `coverage:scripts` runs the script tests under its own `scripts/**` floors. |
| 27 | "`developmentScreen.deep` opens one workspace per test instead of `Open All Sections`" | `src/components/__tests__/developmentScreen.deep.render.test.tsx` has an `openWorkspace()` helper (lines 280-293) used by most tests, but `openEverything()` (line 295, clicking `/Open All Sections/i`) is still called by three tests (lines 594, 639, 683: destructive resets, sample-herd seed and wipe/factory-reset). The file holds 16 tests. | Say `developmentScreen.deep` opens only the workspace a test drives with its new `openWorkspace` helper, and that three reset and seed tests still open every section. |
| 37-39 | "`verify:chunks` fails when merged work grew a chunk or the precache — prompt data is the usual cause." | `scripts/verify-chunk-graph.ts:52-67` declares `dataChunks`: the prompt corpus (`prompts-prose`, listed in `scripts/chunk-budget.json:58-59`) is a derived data chunk excluded from `largestChunkKiB` and `precacheKiB`, and its ceiling comes from its own source (`efc131182` and `a38d29180` moved prose to data chunks). The `--write-budget` message says "each ceiling is derived from its own source, so a prompt addition edits nothing here" (line 448-449). Prompt data no longer raises the record. | Drop "prompt data is the usual cause": say a code chunk or the precache growth is what raises the record, because prompt prose is a derived data chunk with its own source-derived ceiling. |
| 8-10 | "they bite late in a run (coverage timing, baseline builds, budget re-records, skill publishing, post-landing cleanup), so they live here behind one pointer each." | The page also holds the preflight launcher flags section (lines 65-67), which `AGENTS.md:42` points here for as "generator and reset flags", and the incremental-doc/generator commands (lines 43-46), which `AGENTS.md:131` calls "generator commands". Neither is named in the Part 1 list. | Add "generator commands" and "preflight reset flags" to the Part 1 list. |

**What matched.**

- The 24,000 B budget: `AGENTS.md` is 22,987 B today, and `scripts/verify-agent-config.ts:400-408,857-870`
  enforces `AGENTS_BUDGET_BYTES = 24_000` with a 1,000 B headroom check; `verify:agent-config` is in
  `scripts/gates.json:36`. The page says "under 24,000 B", which is true (the gate warns inside the last
  1,000 B).
- The section sources: `AGENTS.md` headings match "(from §5.3)", "(from §6)", "(from §8)" and
  "(from §1)" — §5.3 Strict TypeScript Verification and Drift Invariants, §6 Token-Sparing Edit
  Discipline, §8 Turn-End Handoff Line, §1 System Rules Directive. All four `RULE_DETAILS.md` pointers
  in `AGENTS.md` (lines 42, 108, 131, 182) resolve to the page.
- Creation and edits: `3b91cb937` (2026-12-04) created `docs/agent/RULE_DETAILS.md` while trimming
  `AGENTS.md`; the page moved to `docs/agent/rules/RULE_DETAILS.md` in `ad82a13d3` (2026-12-14, last
  change). Later commits updated the measurements and preflight filenames.
- Verification commands: `npm run verify` exists as `verify:gates && verify:coverage &&
  verify:test-baseline` (`package.json:55`); `verify:gates`, `verify:coverage`, `build`, `verify:chunks`
  and `verify:hidden-omission` all exist. `A green verify:gates is never reported as the full pass`
  matches `AGENTS.md` §5.3's "each half names the half it did not run".
- Coverage measurements and named records: `51ca28e7e` records the 496-file / 4,719-test 109 s run;
  `fff17de58` records the post-R4 503-file / 4,764-test 365.56 s run; `11869808a` records the
  superseding 488-file / 4,624-test 110.62 s run; `b3fbefb18` records the reverted worker-floor and
  isolation-regex quick wins; `ecd79ecca` records the render-tail trims; `df62a93aa` records the
  happy-dom spike; `b9ffb25ac` records the pool benchmark. `handoff-v3-coverage-quick-wins` is in
  `docs/decisions/decisions.json:1098`; `handoff-vitest-slow-suites-cleanup` is named in
  `docs/plans/handoff-v4-engine-extraction.yaml:11`; `handoff-render-mount-cost` was closed in
  `fff17de58` (its finished plan file was deleted, as the plan rules require).
- Test files named exist: `importExportHubModes`, `printPreviewModes`, `developmentScreen.deep`,
  `promptsDirectoryScreenFlows`, `clientCrmWorkflows`, `breedingScreen.deep`, `adminBuildStamp`,
  `hubHeader`, `importExportHubBackupRestore` and `schedulerGantt`. `printPreviewModes` advances the
  1,800 ms timer with `vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] })` and
  `vi.advanceTimersByTimeAsync(1800)` (`printPreviewModes.render.test.tsx:1167-1188`).
  `modelsDateParsing.test.ts` has no TZ mutation.
- `vitest.config.ts` matches the worker/isolation claims: `maxWorkers` keeps
  `Math.min(8, Math.max(4, availableParallelism()))`, `NEEDS_ISOLATION_RE` keeps `stubGlobal` and
  `stubEnv`, and the default forks pool is left in place. The 1,000-iteration KDF test fixtures exist
  in `importExportHubBackupRestore` and `importExportHubModes`.
- `happy-dom` is not installed: `package.json` has no entry, and `package-lock.json` mentions
  `happy-dom` only as an optional peer of `vitest` (lines 8488, 8520), not as a package.
- `npx tsx scripts/list-modules.ts --write` exists and writes `MODULES.md`
  (`scripts/list-modules.ts:16,59`); `docs/FULL_SWEEP_SKILL.md` exists (10,541 B).
- Budget re-record details still match the rest of the tree: `verify-chunk-graph.ts:33-35,434-449`
  has `--write-budget`; `scripts/merge-chunk-budget.mjs` keeps the larger inherited number on a
  conflict and says "an inherited raise is recorded and explained, never hidden"; `MEASURING.md:111`
  names the same re-record command.
- Landing follow-through matches `AGENTS.md` §8 and the live commands: `git fetch origin main`,
  `git push origin --delete <branch>` and `DELETE /repos/…/git/refs/heads/<branch>`, with the
  live/release and another-chat protections.
- Preflight launcher flags all match: `prompts/preflight/uni/manifest/preflight.manifest.json` exists;
  `gen-preflight.mjs --write` regenerates from it; `preflight-reset.mjs --full` copies
  `docs/preflight-state.json` to `/tmp/pf-preflight-state.<ts>.json` before unlinking it;
  `--reopen-phase A|B` re-arms one phase and keeps `history[]` (lines 137-175).
- The page has no Markdown links, URLs or anchors; `verify:agent-doc-links` has no link from this
  page to resolve. Every named path exists.

**Notes and what could not be verified.**

- "Moved verbatim from `AGENTS.md`" records the file's origin (`3b91cb937`); the page has been
  edited several times since, and `AGENTS.md` now keeps short pointers in §1, §5.3, §6 and §8. Not
  counted as a break.
- "the harness refuses it for exactly that reason" (line 35, about `git stash -u`) is not visible in
  this tree: no script or hook here refuses `git stash -u`; the only `git stash` use is
  `preflight-rollback.mjs` creating a stash object. This looks like agent-harness behavior and could
  not be verified from the repo; not counted as a break.
- The 2026-12-02 "default two-to-four forks" wording predates the current `maxWorkers` floor of 4
  (`Math.min(8, Math.max(4, availableParallelism()))` in `vitest.config.ts`); the later 2026-12-09
  runs match the current floor. The dated readings are historical and were not re-run.
- The Post-R4 test counts (18 `breedingScreen.deep` tests, 13 `developmentScreen.deep` tests) are
  dated records; the current files hold 43 and 16 tests. Not counted as a break.
- `docs/agent/README.md:166` and `docs/README.md:547` describe `RULE_DETAILS.md` with the same
  five-topic summary as Part 1, so the omission in break 5 also appears there; outside this page.
- The six-shard list is also repeated in `docs/knowledge/07-engineering-system.md:48` and
  `docs/agent/rules/FULL_SWEEP_RUNBOOK.md:70`; both also omit `coverage:scripts`, outside this page.
- `RULE_DETAILS.md` has no Last-Edited timestamp; `audit:docs` passes. Not counted as a break.
- The page's line 14 says "`AGENTS.md` wins" on disagreement; no disagreement with `AGENTS.md` was
  found in the rule statements checked here.

## PART 2 — FOR AI / DEVELOPERS

**Basis.** Fresh `origin/main` `9d267422d07d5cc219b0a82a67de6993dfb71e78` (`9d267422d`), fetched at the
start of the read. `docs/agent/rules/RULE_DETAILS.md` is 68 lines (52 non-blank), last changed in
`ad82a13d3` (2026-12-14 16:24:22 UTC, the move to `rules/`); created in `3b91cb937` (2026-12-04).
Source page not edited; only this findings page and the two README rows were added.

**Commands and probes.**

| Check | Result |
| --- | --- |
| `npm run rules:load` | PASS; loaded `AGENTS.md`, `GEMINI.md`, `prompts/master_system_prompt.md` |
| `git fetch origin main`, `git rev-parse FETCH_HEAD` | `9d267422d07d5cc219b0a82a67de6993dfb71e78` at read start |
| `wc -l -c`, non-blank count and last commit on target | 68 lines, 10,076 B, 52 non-blank; `ad82a13d3` (2026-12-14 16:24:22 UTC); created `3b91cb937` (2026-12-04) |
| `git log --follow -- docs/agent/rules/RULE_DETAILS.md` | 17 commits in all: creation `3b91cb937`, then `51ca28e7e`, `fff17de58`, `ecd79ecca`, `df62a93aa`, `86121ae35`, `b9ffb25ac`, `b3fbefb18`, `11869808a`, `801477817`, `37ea2cd1e`, `ac2ced48c`, `ad82a13d3` and others |
| `npm run test:changed` probe | Appended `// probe` to `src/domain/__tests__/modelsDateParsing.test.ts`; ran `npm run test:changed`; printed "No changed files found, exiting with code 0"; restored the file with a clean status |
| `grep` for `test:changed`, `vitest related` | `package.json:24` `vitest related --run`; Vitest 5.1.2 CLI `related [...filters]`; `runRelated` sets `related = filters` |
| `grep`/read `package.json`, `vitest.config.ts` | Seven coverage shard scripts (`coverage:domain|components|storage|hooks|engine|native|scripts`); `COVERAGE_AREAS` includes `scripts`; scripts thresholds 17/16/18/17; `maxWorkers` floor 4; `NEEDS_ISOLATION_RE` keeps `stubGlobal|stubEnv`; default forks |
| Read `scripts/verify-chunk-graph.ts` and `scripts/chunk-budget.json` | `dataChunks: ["prompts-prose"]`; `dataChunks` excluded from `largestChunkKiB` and `precacheKiB`; derived ceilings; `--write-budget` at lines 434-449 |
| Read `scripts/list-modules.ts`, `docs/FULL_SWEEP_SKILL.md`, `scripts/merge-chunk-budget.mjs`, `docs/agent/rules/MEASURING.md` | `--write` valid; skill file exists; merge driver keeps the larger budget and says inherited raises are explained; `MEASURING.md:111` names the re-record command |
| Read preflight files | `prompts/preflight/uni/manifest/preflight.manifest.json` exists; `gen-preflight.mjs --write` exists; `preflight-reset.mjs` full backup path `/tmp/pf-preflight-state.<ts>.json`, delete, `--reopen-phase A|B`, `history[]` kept |
| Read `AGENTS.md` and `scripts/verify-agent-config.ts` | 22,987 B; pointers at lines 42, 108, 131, 182; budget 24,000 B with 1,000 B headroom; `verify:agent-config` in `gates.json:36` |
| Read tests for named checks | `printPreviewModes` fake timers + 1800 ms; `developmentScreen.deep` `openWorkspace()` plus `openEverything()` in 3 tests; named test files exist; `modelsDateParsing.test.ts` no TZ; 1,000-iteration KDF fixtures in two import/export tests |
| `grep` happy-dom in `package.json` and `package-lock.json` | No package entry; only optional peer notes at lockfile lines 8488, 8520 |
| Named commits and plans | `51ca28e7e`, `fff17de58`, `11869808a`, `b3fbefb18`, `ecd79ecca`, `df62a93aa`, `b9ffb25ac`, `86121ae35`, `e0054213e`, `efc131182`, `a38d29180` checked; `handoff-v3-coverage-quick-wins` at `decisions.json:1098`; `handoff-vitest-slow-suites-cleanup` at `handoff-v4-engine-extraction.yaml:11`; `handoff-render-mount-cost` closed by `fff17de58` |
| `npm run audit:docs -- --check` | PASS: 4,631 files scanned, 70 READMEs, 0 findings (on this branch with this page and index rows) |
| `npm run verify:agent-doc-links` | PASS: 3,247 Markdown links across 498 files and 140 fragments (on this branch with this page indexed) |
| `git diff --check` | PASS |

**Line-by-line coverage.**

| Lines | Checked | Result |
| --- | --- | --- |
| 1-4 | SPDX header, title | match; no Last-Edited timestamp (note) |
| 6-10 | Part 1: AGENTS.md loaded, 24,000 B cap, late-biting topic list | budget and gate match (22,987 B; gate at 24,000 B + 1,000 B reserve); break 5: list omits generator commands and preflight reset flags |
| 12-14 | Part 2 heading; moved verbatim; AGENTS.md wins | origin matches `3b91cb937`; page edited since; no disagreement found |
| 16-21 | Per-slice verification: `test:changed`, full `verify`, suite partition, green `verify:gates` | break 1 at 18: bare `npm run test:changed` runs no tests without files; the rest matches `package.json` and `AGENTS.md` §5.3 |
| 23-25 | Coverage timing and shard fallback | measurements match named commits/state records; break 2 at 25: `coverage:scripts` omitted and scripts shard enforces its own floors |
| 25-29 | Coverage paragraph, worker floor, render-tail trims, happy-dom, pool benchmark | break 3 at 27: 3 `developmentScreen.deep` tests still call `Open All Sections`; worker/isolation config, trim, happy-dom and pool claims match |
| 31-36 | Token-sparing: baseline builds, scratch space | `git worktree add` command valid; "harness refuses `git stash -u`" not found in tree (note); scratch rule statement |
| 37-41 | Budget a merge raised | break 4 at 37-39: "prompt data is the usual cause" stale, prompt prose is a derived data chunk; `--write-budget` and inherited-raise wording match |
| 43-46 | Incremental docs and generator command | `list-modules.ts --write` valid; "this file" and KB/MODULES wording matches |
| 47-52 | Skill edits and `docs/FULL_SWEEP_SKILL.md` | file exists; platform tool behavior matches; no conflicting page found |
| 54-63 | Landing follow-through | commands and protections match `AGENTS.md` §8 and branch cleanup rules; live/release and another-chat guards present |
| 65-67 | Preflight launcher flags | manifest, generator, reset backup path and reopen-phase history rule all match the scripts and readme |
| 68 | Blank line | — |

**Checks for this findings page.** Read phase: `npm run audit:docs -- --check` PASS (4,631 files
scanned, 70 READMEs, 0 findings), `npm run verify:agent-doc-links` PASS (3,247 Markdown links across
498 files and 140 fragments) and `git diff --check` PASS. Fix phase: `npm run audit:docs -- --check`
PASS (4,635 files scanned, 70 READMEs, 0 findings), `npm run verify:agent-doc-links` PASS (3,255
Markdown links across 502 files and 140 fragments) and `git diff --check` PASS; code and tests are
untouched.

### Fix status

Fixed on 2026-12-17 in commit `91dda4180`; all 5 breaks applied in the proposed wording.

- Break 1 (line 18) — fixed: says `npm run test:changed -- <files>` (`vitest related --run <files>`) covers the tests related to the files a slice touched, and the bare script runs nothing.
- Break 2 (line 25) — fixed: says the six `src/` shard commands are reports, never the floor, and `coverage:scripts` runs the script tests under its own `scripts/**` floors.
- Break 3 (line 27) — fixed: says `developmentScreen.deep` opens only the workspace a test drives with its new `openWorkspace` helper, and that three reset and seed tests still open every section.
- Break 4 (lines 37-39) — fixed: says a code chunk or the precache growth raises the record, because prompt prose is a derived data chunk with its own source-derived ceiling and does not raise it.
- Break 5 (lines 8-10) — fixed: adds `generator commands` and `preflight reset flags` to the Part 1 late-biting list.

None left open.
