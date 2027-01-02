SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# Rule details moved out of AGENTS.md

## PART 1 — FOR HUMANS

`AGENTS.md` is loaded on every task and must stay under 24,000 B. The rules below are real and
binding, but they bite late in a run (coverage timing, baseline builds, budget re-records, generator
commands, skill publishing, preflight reset flags, post-landing cleanup), so they live here behind
one pointer each.

## PART 2 — FOR AI / DEVELOPERS

Moved verbatim from `AGENTS.md`. Where this page and `AGENTS.md` disagree, `AGENTS.md` wins.

### Verification: per-slice landings versus closeouts (from §5.3)

- **Which slice needs the full pass:** `npm run test:changed -- <files>` (`vitest related --run
  <files>`) covers the tests related to the files a slice touched; the bare script runs nothing.
  Full `npm run verify` (both halves) stays mandatory for coverage or Vitest-config edits,
  milestone and release closeouts, and any change to the suite partition in `vitest.config.ts`. A
  green `verify:gates` is never reported as the full pass.

### Verification: coverage fits a five-minute shell (from §5.3)

- **Coverage fits a five-minute shell — measure before skipping it:** measured on the Freebuff cloud runner (Node 24.22.1, default two-to-four forks), `verify:coverage` took 138-265 s wall across runs on 2026-12-02 — 265 s on the 282-file merged tree, still inside a five-minute cap; on 2026-12-08 the 496-file / 4,719-test tree finished in **109 s** wall (108.7 s inside Vitest, coverage 88.75 statements / 77.41 branches / 83.87 functions / 90.64 lines), against the 275.0 s baseline recorded before the 2026-12-08 coverage speed-up work (`275 s → 109 s` on Freebuff). Post-R4 (2026-12-08, after `handoff-render-mount-cost` R5 cut diagnostic keystrokes by 76% and `BreedingScreen` moved Growth Lab to its own route and Calendar to a modal), the 503-file / 4,764-test tree passed all untouched floors (88.55 statements / 77.07 branches / 83.50 functions / 90.45 lines) in **365.56 s** inside Vitest on this VM, with `breedingScreen.deep.render.test.tsx` at **4.96 s** (18 tests) and `developmentScreen.deep.render.test.tsx` at **7.86 s** (13 tests). That 365 s reading is superseded: on 2026-12-09, after the pre-V3 Vitest trims (`handoff-vitest-slow-suites-cleanup` — suitemates run in-process, 1,000-iteration test-only KDF fixtures), the 488-file / 4,624-test tree finished in **110.62 s** inside Vitest, all floors green (88.74 statements / 77.28 branches / 83.83 functions / 90.62 lines). A five-minute command cap is therefore not a reason to skip it, and "the suite is too slow" is a guess, not a finding. Skipping is justified only after this runner has actually overrun — a run observed at or near the shell cap on this tree, or a shell cap below the measured wall — and the six `src/` shard commands (`coverage:domain|components|storage|hooks|engine|native`) are reports, never the floor; `coverage:scripts` runs the script tests under its own `scripts/**` floors. When it is genuinely skipped, run `verify:gates`, `build`, `verify:chunks` and `verify:hidden-omission`, run the test file that covers the change, and report coverage as *not run* — CI owns the floor. A timeout is not a pass and a green gates half is never the full verification. Re-measure after a runner or tree change; never re-pin a floor or a shard to dodge a slow run.
- **Worker floor and isolation regex: measured twice, both reverted (2026-12-09):** on a 2-vCPU Freebuff VM (nproc 2, Node 24.22.1, 503 files / 4,766 tests) the two `vitest.config.ts` quick wins in `handoff-v3-coverage-quick-wins` were tried and each measured slower than the current config, so `maxWorkers` keeps its `Math.max(4, …)` floor (now capped at 8) and
`NEEDS_ISOLATION_RE` stays broad (`mock`, `doMock`, `resetModules`, `stubGlobal`, `stubEnv`,
`fake-indexeddb`, `Object.defineProperty` on globals). Evidence, all runs with the same suite and the same untouched floors (green, 88.46 st / 77 br / 83.45 fn / 90.38 ln): the 4-worker floor gave **161 s** (environment 30%) then **200 s** (25%) on repeat; a 2-worker floor gave **331 s** (27%); the stub-narrowed regex — 23 files that only `vi.stubGlobal`/`vi.stubEnv` and restore in `afterEach`, leakage-checked by running `jsdom-shared` + `node-shared` twice (341 files, 2,965 tests, green both passes) — gave **206 s** (26%) and **236 s** (30%). So the variance on one config (161–236 s) dwarfs either change's effect, and neither is a win to keep: environment startup is CPU-bound, not worker-count-bound. Re-measure on a different host before retrying; never re-pin a floor or a regex on a guess.
- **Render-tail trims (2026-12-09):** measured the components directory with coverage off (`npx vitest run src/components/__tests__ --coverage=false`, 129 files): **43 s** wall, and the slowest files were `importExportHubModes` **4.67 s**, `printPreviewModes` **4.51 s**, `developmentScreen.deep` **2.93 s**, `promptsDirectoryScreenFlows` **2.83 s**, `clientCrmWorkflows` **2.68 s** — not the two the plan named. Two trims landed and both keep every assertion: the print-preview expiry test now advances the toolbar's own 1,800 ms `window.setTimeout` with `vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] })` instead of sleeping 1.9 s (**1937 ms → 41 ms**), and `developmentScreen.deep` opens only the workspace a test drives with its new `openWorkspace` helper instead of `Open All Sections` (**2933 ms → 1894-2565 ms** across runs), though three reset and seed tests still open every section. The whole directory then measured **42 s**: the per-file wins are real but the wall clock did not move beyond run-to-run noise, because four forks share the tree. `breedingScreen.deep` (17-205 ms per test) and `importExportHubModes` were left alone: their time is genuine interaction, not a redundant mount. Re-measure per file, never the whole directory, when judging a further trim.
- **happy-dom spike (2026-12-09, not adopted):** measured `happy-dom@21.0.4` (installed with `--no-save`, so no lockfile change) against `jsdom` on this VM (Node 24.22.1, `maxWorkers: 4`, coverage off). Whole components set (123 `*.test.tsx` files): jsdom **51.53 s** wall, tests 52% / environment 30%; happy-dom **52.16 s**, tests 76% / environment 18%, with **44 of 123** suites failing (canvas, iframe/blob module loading, `dialog` and pointer quirks, plus happy-dom's own `fetch` making real socket calls). The 79 suites that passed untouched: jsdom **18 s** (environment 37%), happy-dom **15 s** (environment 30%), but 4 of them failed in that file mix (`adminBuildStamp`, `hubHeader`, `importExportHubBackupRestore`, `schedulerGantt`) that passed in the full run — happy-dom is order-sensitive under `isolate: false`. The environment share drops; the wall clock does not, because happy-dom's DOM work is slower. Not adopted: no dependency, no notice, no second DOM environment to maintain. Re-measure the same 79 suites before revisiting it.
- **Pool benchmark (`forks` vs `--pool=threads`):** measured 2026-12-05 on the 140-file / 1,321-test `src/domain/__tests__` suite (Node 22.23.5, `maxWorkers: 4`, `dateAndAgeHelpers.test.ts` TZ-mutation-free), default `forks` took **20.47s** and `--pool=threads` took **17.61s** (~14% faster); `forks` remains the default in `vitest.config.ts` for process isolation safety.

### Token-sparing details (from §6)

- **Baseline builds go in a worktree:** to measure an older tree — did this change move behavior? —
  run `git worktree add /tmp/baseline-<sha> <sha>` and build there. Never `git stash -u`: it can
  sweep the owner's untracked work out of the tree, and the harness refuses it for exactly that
  reason, so a stash-based comparison is a dead end rather than a plan.
- **The number is the limit, not a target (owner rule, 2027-01-02):** a feature that does not fit the current ceiling or budget number does not land as it is. To make it fit, try in order: load it only when its screen opens, split it into a smaller chunk, move shared code out of the first load, or cut the same number of bytes somewhere else in the same change. Bring a ceiling to Kim only when those steps are done and the overage is measured; the ask names the overage in bytes and KiB, each option tried and its measured saving, and the smallest raise that would work. A raise is its own request, never part of a feature landing.
- **A budget a merge raised is re-recorded, not blamed on the local fix:** `verify:chunks` fails when
  merged work grew a code chunk or the precache; prompt prose is a derived data chunk with its own
  source-derived ceiling and does not raise the record. Re-record with
  `A35_BASELINE_WRITE=1 npx tsx scripts/verify-chunk-graph.ts --write-budget` in the first commit
  after that merge and
  name the merge SHA and the measured delta in its message; a raise inherited from another chat is
  recorded and explained, never hidden by skipping the gate.
- **Scratch space:** Logs, drafts and throwaway scripts live in `/tmp`, never in the repo.
- **Incremental docs:** Insert or replace only the affected section of a Markdown file. Do not
  regenerate whole documents by hand — including `MODULES.md`, `KNOWLEDGE_BASE.md` and this file —
  when a targeted edit is enough; where a generator owns the file, edit the source and regenerate
  once with its documented command: `A35_BASELINE_WRITE=1 npx tsx scripts/list-modules.ts --write`
  for `MODULES.md` (the generator refuses to run without `A35_BASELINE_WRITE=1`).
- **Skill edits:** `cloud_manage_skills` has no patch API: each save rewrites the whole skill and
  needs the owner's approval.
  **Therefore: never re-publish the account skill as part of ordinary repo work.** The canonical
  text lives in `docs/FULL_SWEEP_SKILL.md`; edit that file (and this section) instead, and publish
  only when the owner asks for it ("publish/update the skill") or the portable text changes for
  every project. Read back at most once after publishing, never re-save to check.

### Landing follow-through (from §8)

- **Confirming and cleaning up, with the commands:** `git fetch origin main` and report the run's SHA
  once a commit or a merge containing it is in `origin/main`; a rejected push, a merge left uncommitted
  or a "pushed" branch `main` does not contain is unlanded — merge, re-check, land, or report the
  blocker. A branch pushed only to get landed (a ruleset that refuses a direct push, a pre-landing
  check) is deleted once its commits are in `origin/main`: `git push origin --delete <branch>`, or
  `DELETE /repos/…/git/refs/heads/<branch>`, then confirm the remote no longer lists it — never a
  branch whose commits are not on `main`, one another chat is working on, or a live/release branch;
  when one has to stay, the closing line names it and says why. Your own quarantined `failed-*`
  branch is the exception: compare it with `main`, resubmit any work still needed, then delete it,
  as `docs/user-terms/HOUSEKEEPING.md` says.

### Preflight launcher flags (from §1)

Launcher step lines are generated from `prompts/preflight/uni/manifest/preflight.manifest.json` (regenerate with `node prompts/preflight/uni/scripts/gen-preflight.mjs --write`); `preflight-reset.mjs --full` restores the launcher, deletes `docs/preflight-state.json` and clears everything under `prompts/preflight/uni/reports/` with no backup kept; use `--reopen-phase A|B` to arm one phase again without discarding `history[]`.

