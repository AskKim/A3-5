SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# State — idle job 15 (standing check costs), 2026-12-16

**Last-Edited Timestamp:** 2026-12-16

## PART 1 — FOR HUMANS

The job is done. It measured the standing checks on this machine, found the three most expensive,
and wrote the proposal page. Nothing was removed or weakened: this is a look-and-record job.

**Branch:** `job-15-check-cost`, cut from fresh `origin/main` `ed12a6ca1` (2026-12-16). Main was
green on that tip (all GitHub check runs concluded success). The branch carries the findings page,
this state page, the README rows and the wire entry.

**The three most expensive standing checks, measured on 4 vCPU / 8 GB / Node 24.22.1:**

| Check | Wall time | Exit | Guards |
| --- | ---: | ---: | --- |
| `npm run verify:coverage` | 223.47 s | 1 | 8,248 Vitest tests (all passed) plus the coverage floors; CI runs it report-only (`continue-on-error: true`) |
| `npm run verify:merge-integrity` | 90.06 s | 0 | Landing merges since `8956134b` (2,683 merges): dropped files, stale copies, `mustExist` paths |
| `npm run verify:reflow-browser` | 56.22 s | 0 | Rendered reflow at 320/360/640 CSS across 10 link-openable routes, blank-render floor and title check |

The aggregate `npm run verify:gates` took **127.76 s** (merge-integrity's 90.06 s plus 37.70 s of
the other 55 gates on four workers). `preflight:lint` 0.17 s and `gen-preflight` 0.03 s are free.
`verify:bundle-budget` 4.30 s, `verify:audit-budget -- --build` 5.51 s, `verify:extraction` 6.38 s,
`lint` 4.02 s, `build` 2.45 s. The token outlier is `npm run lint:code`: 844 warnings, 566,864 B
in 0.82 s.

**Which protects nothing:** none of the three whole checks. Each has a dated catch on record (the
suite caught red tests on 2026-12-13, 2026-12-15 and 2026-12-16; merge-integrity guards the
2026-12-02 dropped-file merges and the 2026-12-03 repair ledger including `31282980`; the reflow
gate caught the 2026-12-01 three overflowing toolbars and the 2026-12-12 24 px pulse tiles). The one
piece nobody can point to a catch for is the **coverage floor** inside `verify:coverage`: CI never
blocks on it, no record names a defect it caught, and on fresh main on 2026-12-16 it exited 1 with
five threshold errors while all 8,248 tests passed.

**Proposed removal/cheapening:**
1. `verify:coverage` — drop `--coverage` from the standing check; keep the suite and its JSON report
   for `verify:test-baseline` (`npx vitest run` measured 128.39 s vs 223.47 s, about 95 s saved).
2. `verify:merge-integrity` — keep it, audit merges incrementally instead of re-auditing 2,683
   merges every full-history run.
3. `verify:reflow-browser` — keep the 30 link-openable measurements every push; move the in-app half
   (0 measured in this run; `development` timed out, 9 hidden modules) to the audit/scheduled run.

**Needs a decision from Bo or Kim:** whether to make any of the three changes. This page proposes
them only.

## PART 2 — FOR AI / DEVELOPERS

- **Job:** `docs/agent/state/IDLE_WORK.md` (now `AskKim/buffy` `agent/IDLE_WORK_SHAPES.md`) item 15.
- **Findings page:** [`docs/agent/findings/STANDING_CHECK_COSTS_2026-12-16.md`](https://github.com/AskKim/buffy/blob/main/agent/archive/findings/STANDING_CHECK_COSTS_2026-12-16.md)
  (both halves, SPDX, stamp, full measured table, evidence with dates, one proposal paragraph per
  check, repeat recipe).
- **Base and branch:** `origin/main` `ed12a6ca1`, branch `job-15-check-cost`. Main checks on that
  SHA: deploy, build, guard, schema-guard, `Test, Typecheck & Build`, preflight, `Build & Size
  Checks`, CodeQL actions/java-kotlin/javascript-typescript and the workflow/architecture guards all
  success.
- **Environment:** `npm ci` from the lockfile; Node v24.22.1 vs `.nvmrc` 22; Chromium installed for
  this run with `npx playwright install chromium` and `sh scripts/setup-browser-libs.sh`; `verify:reflow-browser`
  run on the release `dist/` that `verify:gates` left in place.
- **Raw numbers:** `verify:coverage` 223,473 ms exit 1, JSON report 8,248 passed / 0 failed / 5
  per-area threshold errors; `verify:gates` 127,764 ms exit 0; `verify:merge-integrity` 90,060 ms
  exit 0 (2,683 merges since `8956134b`); `verify:reflow-browser` 56,216 ms exit 0 (30 rendered
  measurements, 10 in-app screens NOT measured); `npx vitest run` 128,394 ms exit 0; `verify:bundle-budget`
  4,300 ms; `verify:extraction` 6,378 ms; `verify:audit-budget -- --build` 5,505 ms; `lint` 4,021 ms;
  `lint:code` 816 ms (566,864 B, 844 warnings); `build` 2,451 ms; `verify:knowledge-base` 1,247 ms;
  `verify:layers` 424 ms; `audit:docs -- --check` 415 ms; `verify:engine` 375 ms; `verify:hidden-boot`
  344 ms; `verify:hidden-omission` 295 ms; `verify:indexability` 282 ms; `verify:chunks` 262 ms;
  `preflight:lint` 172 ms; `gen-preflight` 29 ms.
- **Files changed:** `docs/agent/findings/STANDING_CHECK_COSTS_2026-12-16.md`,
  `docs/agent/state/standing-check-costs-2026-12-16.md`, `docs/README.md` (two rows),
  `docs/agent/README.md` (one state row), `docs/agent/team/wire/bo.md` and `INDEX.md` through
  `npm run wire:append -- --author bo` and `npm run wire:index`.
- **Unchanged:** no check, gate script, workflow, test, budget, ceiling, `prompts/`, decision row or
  source file. The checks were run to measure them only.
- **Next exact step:** if Bo or Kim approves a cheapening, write it as a separate job with its own
  branch, measurements before/after and the same gates; do not edit a check from this page.
