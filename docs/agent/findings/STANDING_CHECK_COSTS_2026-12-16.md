SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# Standing check costs, 2026-12-16 (idle job 15)

**Last-Edited Timestamp:** 2026-12-16

## PART 1 — FOR HUMANS

Idle job 15 of `IDLE_WORK.md` (now `AskKim/buffy` `agent/IDLE_WORK_SHAPES.md`): the three most expensive standing checks,
what each protects, and which protects nothing. **Tier A, look-and-record: no check, code, budget or
ceiling was changed, weakened or removed.** This page is the proposal.

**Machine and base.** Branch `job-15-check-cost` cut from fresh `origin/main` `ed12a6ca1`
(2026-12-16, all its GitHub checks concluded success). 4 vCPU, 8 GB RAM, Node v24.22.1 and npm
11.19.1; the repo's `.nvmrc` is 22, so this Node major is not the CI runtime (the sweep runbook says
another Node major is unsupported). Dependencies came from `npm ci` on the committed lockfile.
Chromium for the browser check was installed with `npx playwright install chromium` and
`sh scripts/setup-browser-libs.sh` (about 126 MB plus rootless libraries under the home folder).
Every time below is wall time from one run on this machine with `date +%s%3N` before and after the
command; output bytes are the captured log size.

### What was timed

| Command | Wall time | Exit | Output | What it guards |
| --- | ---: | ---: | ---: | --- |
| `npm run verify:coverage` | **223.47 s** | 1 | 7,256 B | The whole Vitest suite (8,248 tests, all passed) plus the per-area coverage floors and the JSON report `verify:test-baseline` reads |
| `npm run verify:gates` | **127.76 s** | 0 | 292 B | The 56-gate parallel runner from `scripts/gates.json`; Merge Train step 1, also `release.yml` and `build-android-apk.yml` |
| `npm run verify:merge-integrity` | **90.06 s** | 0 | 235 B | Landing merges since cutoff `8956134b`: files dropped, stale copies kept, `mustExist` paths present (inside `verify:gates` and its own CI step) |
| `npm run verify:reflow-browser` | **56.22 s** | 0 | 2,750 B | Rendered WCAG 1.4.10 reflow: 10 link-openable routes × 3 widths (320, 360, 640 CSS) with a blank-render floor and no horizontal scroll or clipped content; CI step |
| `npm run verify:extraction` | 6.38 s | 0 | 9,128 B | Engine extraction rehearsal: engine `tsc` plus engine Vitest suite in an isolated copy |
| `npm run verify:audit-budget -- --build` | 5.51 s | 0 | 740 B | All-modules (audit) build size against the derived ceiling; builds audit then release |
| `npm run verify:bundle-budget` | 4.30 s | 0 | 5,755 B | Both bundle directions (dev preview and keeper) against their ceilings; Merge Train step 4 |
| `npm run lint` | 4.02 s | 0 | 47 B | `tsc --noEmit` typecheck |
| `npm run build` | 2.45 s | 0 | 13,473 B | Production build (release, base `/`) |
| `npm run verify:knowledge-base` | 1.25 s | 0 | 193 B | `KNOWLEDGE_BASE.md` matches the code |
| `npm run lint:code` | 0.82 s | 0 | 566,864 B | Oxlint on `src` and `scripts`; 844 warnings, 0 errors |
| `npm run verify:layers` | 0.42 s | 0 | 218 B | Three-layer import boundaries |
| `npm run audit:docs -- --check` | 0.42 s | 0 | 525 B | Doc drift |
| `npm run verify:engine` | 0.38 s | 0 | 80 B | Engine typecheck |
| `npm run verify:hidden-boot` | 0.34 s | 0 | 220 B | No hidden module in the boot closure |
| `npm run verify:hidden-omission` | 0.30 s | 0 | 1,888 B | Hidden modules absent from the release build |
| `npm run verify:indexability` | 0.28 s | 0 | 305 B | Crawl surface and emitted pages in `dist/` |
| `npm run verify:chunks` | 0.26 s | 0 | 1,115 B | Chunk graph and size ceilings on `dist/` |
| `npm run preflight:lint` | 0.17 s | 0 | — | Preflight manifest and prompt files; Merge Train step 2 |
| `node prompts/preflight/uni/scripts/gen-preflight.mjs` | 0.03 s | 0 | 80 B | Generated preflight files in sync; Merge Train step 3 |
| `npx vitest run` (comparison, no coverage) | 128.39 s | 0 | — | The same suite without coverage collection or floors |

### The three most expensive standing checks

Counting each standing check by its own command (the gates in `scripts/gates.json`, the build-only CI
checks, and the Merge Train steps), the three most expensive on this machine are:

1. **`npm run verify:coverage` — 223.47 s.**
2. **`npm run verify:merge-integrity` — 90.06 s.**
3. **`npm run verify:reflow-browser` — 56.22 s.**

`npm run verify:gates` is the aggregate runner: its 127.76 s wall is the 90.06 s merge-integrity gate
in wave 1 plus 37.70 s for the other 55 gates on four workers. Under a shallow CI checkout (the
`verify` job fetches the default depth 1) merge-integrity prints SKIP for its history leg and runs
only the tree leg; the full 90 s is paid by a full clone locally and by the Merge Train, whose
checkout asks for `fetch-depth: 0`.

**Where the tokens go.** No standing check prints much on a pass: the biggest pass outputs are the
build (13,473 B), `verify:extraction` (9,128 B) and `verify:coverage` (7,256 B). The exception is
`npm run lint:code`, which prints **844 warnings, 566,864 B** (about 142,000 tokens if an agent reads
the log) in 0.82 s. Inside `verify:gates` the runner captures every gate's output and prints none of
it when green, so the standing gates cost about 0 agent tokens at rest; an agent that runs
`lint:code` directly pays the whole 567 KB.

### Case 1 — `npm run verify:coverage` (223.47 s)

**What defect it would catch:** any red test in the 8,248-test suite (logic, storage, import/export,
accessibility helpers, screen renders and component flows) and, in the same command, a per-area
coverage floor miss. The CI `verify` job runs it with `continue-on-error: true`, then runs
`npm run verify:test-baseline -- --results coverage/vitest-report.json`, which blocks a failing test
that is not on `docs/agent/known-red-tests.json` (that list is empty).

**Has this repo had that defect or a near miss?** Yes, repeatedly, and the suite caught each one:
- **2026-12-13** — [`RED_TESTS.md`](../state/RED_TESTS.md) records 12 red tests at `40bbe0915`
  after commits `05e4a3b15`, `cc1c9ad12`, `c5e607e50`, `be32e2690` and `428375c1b` changed what a
  keeper sees without updating tests; CI `Test, Typecheck & Build` was red on that tip.
- **2026-12-15** — the stale newer-version refusal test in
  `importExportHubBackupRestore.render.test.tsx` went red after `25880e461`; fixed in `d542a177e`
  ([state page](../state/ci-unit-test-baseline-backup-refusal-test-2026-12-15.md)).
- **2026-12-15** — four `verifyHiddenBoot.test.ts` tests failed in CI on `35b29e4c6`, `35b5afa0a`
  and `65e35b115` because the fixture's `dist/` folder was gitignored and never committed; fixed in
  `46ae75784` ([state page](../state/ci-unit-test-baseline-hidden-boot-fixture-2026-12-15.md)).
- **2026-12-16** — on fresh `3c367f33b` the full suite failed exactly one test,
  `judgeNotebook.render.test.tsx`'s `upcoming` filter, because its fixture date `2026-12-15` went
  past after UTC midnight; pinned in `6e1876e66`
  ([state page](../state/red-deploy-suite-2026-12-15-b.md)).

**The coverage floor itself has no catch on record.** CI marks the whole step `continue-on-error:
true` (`.github/workflows/ci.yml` lines 64-70; `LANDING.md` says coverage blocks nothing), and no
findings page, wire entry or git commit names a defect the per-area thresholds caught or a landing
they stopped. On this machine on 2026-12-16 the command exited **1** with **five** threshold errors
(`src/components/**` statements 90.66% vs 91%; `src/app/**` lines 86.15% vs 89%, functions 84.26% vs
87%, statements 85.28% vs 89%; `src/utils/**` branches 82.82% vs 83%) while the same run reported
**8,248 passed, 0 failed** and `success: true` in the JSON report. Whether the Node 24 vs `.nvmrc`
22 gap causes those misses is not proved here.

### Case 2 — `npm run verify:merge-integrity` (90.06 s)

**What defect it would catch:** a landing merge that drops a path the other side had, keeps its own
stale copy of a file the merged side changed, overwrites another side's edits in a same-file merge,
leaves a `mustExist` path absent, or loses the merge driver on a generated render, plus a stale
`allowedDrops` entry. `scripts/merge-integrity.json` pins a `cutoff` of `8956134b` (2026-12-02) and
29 `mustExist` paths; on this clone the history leg audits **2,683 merges** since that cutoff.

**Has this repo had that defect or a near miss?** Yes — real files were lost:
- **2026-12-02** — three landing merges (`8956134b`, `4e191c53`, `87b67eee`) recorded `origin/main`
  as a second parent while keeping their own tree, dropping `improvements/entries/imp-582.ts`,
  `prose/imp-582.ts`, `imp-581` entries, `scripts/hidden-payload-manifest.{ts,json}` and five test
  files ([`LANDING.md` Part 3](../rules/LANDING.md)).
- **2026-12-03** — the repair campaign landed: five landings had left 20 stale paths (`69b53560`),
  the repaired paths were pinned in `mustExist` (`1f482d76`), six renders without a merge driver fixed
  (`c69173e2`), and the gate named its own loss when `dda8b389` merged away the precision, pins and
  allowlist (`57a96c00`) — the gate caught a real drop on its next run. Ledger rows also name
  `31282980`, a single-parent landing written on a stale tree that deleted
  `entries/imp-612.ts`, its prose and a plan claim while every other gate stayed green
  ([`LANDING.md` Part 3 finding 12](../rules/LANDING.md)).
- **2026-12-13** — one stale `allowedDrops` entry for `d31edabb4` was removed (LANDING.md dated note).

### Case 3 — `npm run verify:reflow-browser` (56.22 s)

**What defect it would catch:** a shipped route that renders blank or throws, that scrolls the
document horizontally or puts content past the viewport at 400% zoom (320 CSS), 200% zoom (640 CSS)
or the 360 px phone band, or answers `?route=` with a different screen. Each measurement uses its
own browser, finishes Getting Started on documented defaults, and asserts the route's own title.

**Has this repo had that defect or a near miss?** Yes for layout, and it also has a record of its
own false reds:
- **2026-12-01** — `dd2ef00da` added the real-browser reflow gate; the same day `e7ead6723` stopped
  **three toolbars overflowing a 320 px screen** (the growth lab two-tab switch, the founder panel
  segmented controls and the pedigree subject picker sat wider than the viewport with no scrollable
  ancestor, so content was unreachable).
- **2026-12-12** — `7e96eb6d6`: with the gate finally mounting the app at its own base, the Tasks
  pulse strip squeezed four tiles to 24 px, so a press in the middle of `Open Chores` landed on the
  next tile; fixed in the strip.
- **2026-12-12** — `4db1a7ee8` added the 360 px phone band to both halves of the sweep after the
  owner's own front-end test named the 360–639 px band.
- False reds it caused itself: from the 2026-12-07 hide of `economics`, `reports` and `journal`
  until `3f03bc5bf` (2026-12-11) it demanded titles from hidden screens and was red on every run
  that reached it; on **2026-12-16** on main `10664298f` it failed with **27 title mismatches**
  (`All Species` instead of each route) because first-run now holds Getting Started and lands on
  Home after setup, fixed in `8548193e9`
  ([state page](../state/reflow-red-2026-12-16.md)).
- Gap on record: the 2026-12-15 Pedigree zoom walk found 32 clipped or colliding controls at a
  390 × 844 window with 200% browser zoom (195 CSS wide) — header `Settings` cut, both selectors
  cut, three bottom-nav labels colliding — which this gate does not see because its narrowest width
  is 320 CSS ([`ZOOM_REFLOW_2026-12-15.md`](./ZOOM_REFLOW_2026-12-15.md)). In this run it measured
  30 link-openable measurements and reported 10 in-app screens **NOT measured**, including
  `development` (15 s `setInputFiles` timeout) and 9 hidden modules.

### Which protects nothing

**None of the three whole checks protects nothing.** All three have at least one dated defect on
record that they caught or guard: the suite caught red tests on 2026-12-13, 2026-12-15 and
2026-12-16; merge-integrity guards real file losses on 2026-12-02 and 2026-12-03; the reflow gate
caught real overflows on 2026-12-01 and 2026-12-12.

The piece inside the three that **nobody here can point to a catch for** is the **coverage floor**
inside `verify:coverage`: CI makes the whole command report-only (`continue-on-error: true`), no
record names a defect the floor caught or a landing it blocked, and on fresh main on 2026-12-16 it
exits 1 with all 8,248 tests green. That is the one removal/cheapening this page proposes with
evidence; the two others are cheapenings that keep the guard.

## PART 2 — FOR AI / DEVELOPERS

### The proposal, one paragraph per check

**1. `verify:coverage` (223.47 s) — cheapen: take coverage collection out of the standing run,
keep the suite and its JSON report.** No record shows the coverage floor catching or blocking
anything, CI marks it `continue-on-error: true`, and on this machine the command fails (exit 1, five
per-area threshold errors) while every test passes. Measured on the same tree, the suite without
coverage (`npx vitest run`) took **128.39 s** against **223.47 s** with coverage — about **95 s
(43%)** saved per push. Proposed command for the standing check: `vitest run --reporter=json
--outputFile=coverage/vitest-report.json`, read by `verify:test-baseline` exactly as today; keep
`verify:coverage` (or a scheduled CI job) for the measured coverage record. **Risk of removing the
floor:** dark lines and a shrinking component or app percentage go unseen until someone measures.
**One thing that would make you keep it:** a dated defect the floor caught, or a decision that the
floor must gate a landing — and then fix the Node 22 vs 24 difference first.

**2. `verify:merge-integrity` (90.06 s) — cheapen the history leg; do not remove it.** It re-audits
all 2,683 merges since `8956134b` on every full-history run, while CI's shallow checkout skips that
leg and pays almost nothing, and the Merge Train (full history) pays the 90 s on every landing. Its
guards are load-bearing: the 2026-12-02 drops, the 2026-12-03 repair ledger, and finding 12
(`31282980`). Proposed cheapening: keep `mustExist` and the tree, shape and content checks
unconditional on every run, but audit the history incrementally — verify each merge once and cache
or commit the result keyed by merge SHA (or store the last verified `main` tip in
`scripts/merge-integrity.json` and audit only merges not yet verified), so a landing branch pays for
its new merges rather than 2,683 old ones; alternatively batch the per-merge `git` calls in
`scripts/lib/merge-integrity.ts`. **Risk of removing the history leg:** a drop already in the
audited range, or one carried in by an unverified merge, stays invisible; the gate's own `57a96c00`
history shows that risk is real. **One thing that would make you keep it exactly as it is:** a live
drop found in a merge that the incremental scheme skipped, or a decision that every landing must
re-prove the whole interval.

**3. `verify:reflow-browser` (56.22 s) — keep it; cheapen only the in-app half.** The 30 link-openable
measurements (10 routes × 3 widths) are the part that caught the 2026-12-01 overflowing toolbars and
the 2026-12-12 24 px pulse tiles, and they are the part to keep on every push. The in-app half cost
more than half the browsers and in this run measured **0** routes (`development` timed out; 9 of 10
screens are hidden modules, `hider-helper` has no door). Proposed cheapening: run only the
link-openable half in the standing CI check, and move the in-app half to the scheduled/audit run or
to changes that touch `scripts/reflow-app-routes.ts`. **Risk of removing it:** an overflow, blank
screen or wrong-title route regresses unseen; it also does not cover the 195 CSS 200%-zoom phone
width the 2026-12-15 walk recorded, so removing it would leave that gap wider. **One thing that
would make you keep the whole command as it is:** a real layout defect caught by the in-app half
after the 2026-12-12 pulse-tile case.

**What this page did not do.** It changed no check, test, budget, ceiling, workflow, prompt, decision
row or source file. It only reads the existing ones and records the measurements above. A runtime
change to any check needs the owner's decision on the proposal; the state page is
[`standing-check-costs-2026-12-16.md`](../state/standing-check-costs-2026-12-16.md).

### Repeating the measurement

```bash
npm ci
for c in "verify:coverage" "verify:gates" "verify:merge-integrity" \
         "verify:reflow-browser" "verify:extraction" "verify:bundle-budget" \
         "verify:audit-budget -- --build" "lint" "lint:code" "build"; do
  s=$(date +%s%3N); npm run $c >/tmp/t.log 2>&1; e=$?; echo "$c exit=$e ms=$(( $(date +%s%3N)-s )) bytes=$(wc -c </tmp/t.log)"
done
npx vitest run   # the suite without coverage, for the comparison number
```

For `verify:reflow-browser`, run `npm run build` first and install Chromium with
`npx playwright install chromium` plus `sh scripts/setup-browser-libs.sh` on a rootless host
([`BROWSER_EVIDENCE.md`](../rules/BROWSER_EVIDENCE.md)). Note that a shallow clone skips the
merge-integrity history leg, so its 90 s time only appears on a full clone or in the Merge Train.
