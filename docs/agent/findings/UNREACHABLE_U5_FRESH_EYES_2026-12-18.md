SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# Unreachable U5 state page fresh-eyes read — 2026-12-18

**Last-Edited Timestamp:** 2026-12-18

## PART 1 — FOR HUMANS

This is a read-only check of
[`docs/agent/state/unreachable-u5-2026-12-15.md`](../state/unreachable-u5-2026-12-15.md) on fresh
`origin/main` `3176d9195` (`3176d91953003656f2ba7e54323cf9be8ef4eaae`). All 91 lines (80 non-blank,
6,804 bytes) were read word for word. The door code, `judge` module status, decision, named
commits, test pins, build and test commands, screenshot files and plan were checked against the
tree. The source page was not edited; no code or copy changed.

**Result: 6 breaks; all 6 fixed, docs only — `439fb8741`.**

**Fix status (2026-12-18, source-page commit `439fb8741`; findings status in the separate job commit).** All six breaks are fixed in `439fb8741` on [`docs/agent/state/unreachable-u5-2026-12-15.md`](../state/unreachable-u5-2026-12-15.md); the read above is kept as written. Fresh main `4a2ef90e7` at fix time re-ran the numbers: focused tests 2 files / 71 tests; keeper build 108 chunks, 630 static edges, largest chunk 371 KiB (`index-M6VTedxf.js`), precache 129 entries / 4584 KiB, boot 25 chunks / 1213 KiB; hidden omission 16 hidden screens, 129/133 precache entries, 108/112 chunks; audit build 158 entries (6382.14 KiB). The two other records (`docs/README.md` row and plan row U5) were not changed and still quote old counts.

| Lines | What the page says | What the tree says now | Fix in one sentence | Fix status |
| --- | --- | --- | --- | --- |
| 64-65 | The hub buttons are at `src/components/SpeciesDashboardScreen.tsx:840` and `src/components/speciesDashboard/SpeciesPulseStrip.tsx:297,534`. | On current main `isAppRouteEnabled('judge')` is at `SpeciesDashboardScreen.tsx:845` and `SpeciesPulseStrip.tsx:300,537`. The lines still blame to `970517f42`; later commits moved them down. At `4bd14acba` they were 840 and 297, 534. | Change the refs to `SpeciesDashboardScreen.tsx:845` and `SpeciesPulseStrip.tsx:300,537`. | Fixed, docs only — `439fb8741` (source page); findings marked in the separate job commit. |
| 35, 73 | The focused tests passed with `2 files, 70 tests`. | `npx vitest run src/components/__tests__/componentsScreenPanelsResiduals.test.tsx src/components/__tests__/speciesPulseStrip.render.test.tsx` on current main passes **2 files, 71 tests**. A test was added after `4bd14acba` (for example `asks which species to load when the workspace is empty`). | Say 71 tests, or say "70 at `4bd14acba`; 71 on 2026-12-18 main". | Fixed, docs only — `439fb8741` (source page); findings marked in the separate job commit. |
| 36-37, 77-79 | Keeper build: `108 chunks, 620 static edges`, largest `372 KiB` (`index-CfCwkBf9.js`), `128 precache entries / 4412 KiB`, `boot 25 chunks / 1203 KiB`. | `npm run build` then `npm run verify:chunks` on current main: `108 chunks, 630 static edges, 0 cycles, largest code chunk 371 KiB (index-BXaUv3-U.js), precache 129 entries / 4574 KiB, boot 25 chunks / 1213 KiB`. | Update the keeper build numbers to the current figures, or keep the `4bd14acba` line dated and add today's line. | Fixed, docs only — `439fb8741` (source page); findings marked in the separate job commit. |
| 37-38, 79-80 | `verify:hidden-omission` PASS: `15 hidden screens`, `128/132 precache entries, 108/112 chunks`. | On current main: `PASS — 16 hidden screen(s) absent from dist and the precache (4573 KiB precached, budget 4639); 129/133 precache entries, 108/112 chunks.` `cages` is the 16th hidden module. | Change 15 to 16 and `128/132` to `129/133`. | Fixed, docs only — `439fb8741` (source page); findings marked in the separate job commit. |
| 81 | The audit build's PWA precache is `152 entries (5744.13 KiB)`. | `npm run build:audit` on current main logs `precache 158 entries (6372.12 KiB)`. The rest of the proof shape still holds: `dist/hidden-omitted.json` reads `{"omitted":[],"auditBuild":true,"stubs":[]}`. | Change to `158 entries (6372.12 KiB)`, or date it as the `4bd14acba` figure. | Fixed, docs only — `439fb8741` (source page); findings marked in the separate job commit. |
| 17, 66-67 | "**Shape (a) is kept; shape (b) was rejected on evidence.**" and "Shape (b) was not needed". | Neither this page, its sibling `judge-notebook-default-door-2026-12-15.md`, plan row U5 nor the `AskKim/buffy` audit page defines shape (a) or shape (b); a search of `docs/` finds only these mentions. A reader cannot tell what was kept or rejected. | Name both shapes in one clause, so the reader sees what (a) keeps and what (b) would have changed. | Fixed, docs only — `439fb8741` (source page); findings marked in the separate job commit. |

Breaks 2 to 5 were true of the commit the page names (`4bd14acba`); they no longer match commands
run on fresh `origin/main`. Breaks 1 and 6 are not dated facts: the line refs and the undefined
shape names sit in the page as current description.

### What matched

- All three named commits exist and are ancestors of `origin/main`: `970517f42`
  (`fix(hub): show the Judge's Notebook door when judge is on`), `999ec33c3`
  (`docs(plans): close U5 and record the default Judge's Notebook door`) and `4bd14acba`. The
  state page itself landed in `d64616f07`, which changed docs only and no file under `src/`.
- `judge` is `hidden`: `src/app/moduleHiderIds.ts:189` reads `judge: HIDDEN`. Decision
  `2026-12-14-five-hidden-modules-are-not-a-bundle` is `active` at
  `docs/decisions/decisions.json:1404`; `docs/agent/state/MODULE_KEEP_OFF.md:28` names `judge` and
  that decision.
- Both hub doors gate only on `isAppRouteEnabled('judge')`: the empty-species card at
  `SpeciesDashboardScreen.tsx:845` and the two pulse-strip tiles at `SpeciesPulseStrip.tsx:300` and
  `SpeciesPulseStrip.tsx:537`. `enableJudgeNotebook` no longer appears in either guard.
  `isAppRouteEnabled` in `src/app/ModuleHider.ts:187` reads the browser override and `MODULE_STATUS`,
  so it is false in a keeper build where `judge` is hidden. `JudgeNotebookScreen.tsx:229` reads
  `settings.enableJudgeNotebook`, line 644 shows the activation page, and line 710 is the
  `Enable The Judge's Notebook` button.
- The test pins still guard the default-settings door: `offers the judge launcher under default
  settings when judge is on`, `offers the judge launcher from the empty-herd card under default
  settings` in `src/components/__tests__/componentsScreenPanelsResiduals.test.tsx`, and `shows the
  judge tile under default settings when its route is on` in
  `src/components/__tests__/speciesPulseStrip.render.test.tsx`. All set the switch off and expect
  the button, so putting the door back behind `settings.enableJudgeNotebook` would fail them.
- The 390 × 844 and 1280 × 900 walk claims agree with the six screenshots and with the code that
  draws the screen: `u5-390-hub-empty.png` (390 px wide) and `u5-1280-hub-empty.png` (1280 px wide)
  both show `Judge's Notebook (0)`; `u5-390-activation.png` and `u5-1280-activation.png` show `The
  Judge's Notebook` with `Enable The Judge's Notebook`; `u5-390-hub-seeded.png` and
  `u5-1280-hub-seeded.png` show the tile with `Judge's Notebook` and `0 shows · 0 clubs`. The
  taller images are full-page captures at those widths. No screenshot shows sideways overflow.
- `docs/agent/state/unreachable-u5-2026-12-15/` holds exactly the six named PNGs; all six links in
  the page resolve. `scripts/browser-harness.ts` exists and its flow includes choosing the
  `empty` workspace on Getting Started, matching the walk description.
- `scripts/fixtures/reflow-seed.json:88` sets `"enableJudgeNotebook": true`. The `AskKim/buffy`
  `audits/AUDIT_BUILD_SCREENS.md` item 3 (read on GitHub) says the sweep's reach into the Notebook
  is written down by U6 and quotes that seed switch, matching the page's report-correction line.
- `TODO` row V1 is the only open row on `docs/plans/workorder-unreachable-screens.yaml`; U1 to U8
  are `[DONE]`, matching "No other row on this plan is open."
- `npm run build:audit`, `npx tsc --noEmit`, `npm run build` and `npm run verify:gates` pass on
  current main; `dist/build.json` carries `appVersion=0.1.0-alpha.3` and `dev=false`.

### Notes (not counted as breaks)

- The source page was left unchanged as required; the fix round comes after if it has breaks.
- I did not re-run the browser walk at 390 × 844 and 1280 × 900 and did not serve the audit build
  through the named preview command. The walk is checked against the six screenshots, the door code
  and the activation gate; the scroll and console claims are not re-measured here.
- I did not check out `4bd14acba` to rebuild it, so the historical truth of the quoted `4bd14acba`
  numbers is taken from the page and the plan's `verified:` line, not re-run. Current main gives the
  figures listed above.
- Two other records repeat the old counts and were left alone because this read covers the state
  page only: the `docs/README.md` row for `unreachable-u5-2026-12-15.md` says "focused 70 tests",
  and plan row U5 says "Focused 70 tests; ... 108 chunks / 620 edges / 372 KiB / 128 precache
  entries / 4412 KiB / boot 25 chunks / 1203 KiB".

## PART 2 — FOR AI / DEVELOPERS

**Basis.** Fresh `origin/main` `3176d91953003656f2ba7e54323cf9be8ef4eaae` (`3176d9195`), fetched at
the start of the read. Target page: 91 lines, 80 non-blank, 6,804 bytes, last changed in `d64616f07`
(2026-12-15T11:40:57Z). Source page not edited; only this findings page and the two README rows
were added.

**Commands and probes.**

| Check | Result |
| --- | --- |
| `git merge-base --is-ancestor <sha> origin/main` for `970517f42`, `999ec33c3`, `4bd14acba` | all exit 0 |
| Door code probe | `isAppRouteEnabled('judge')` at `SpeciesDashboardScreen.tsx:845` and `SpeciesPulseStrip.tsx:300,537`; `git show 4bd14acba:` gives 840 and 297, 534; `git blame` attributes the lines to `970517f42` |
| Module status and decision probe | `src/app/moduleHiderIds.ts:189` `judge: HIDDEN`; `docs/decisions/decisions.json:1404` decision `active`; `docs/agent/state/MODULE_KEEP_OFF.md:28` |
| `npx vitest run src/components/__tests__/componentsScreenPanelsResiduals.test.tsx src/components/__tests__/speciesPulseStrip.render.test.tsx` | exit 0 — 2 files, 71 tests passed |
| `npx tsc --noEmit` | exit 0 |
| `npm run build` | exit 0; PWA precache 129 entries (4571.23 KiB) |
| `npm run verify:chunks` | PASS — 108 chunks, 630 static edges, 0 cycles, largest code chunk 371 KiB (`index-BXaUv3-U.js`), precache 129 entries / 4574 KiB, boot 25 chunks / 1213 KiB |
| `npm run verify:hidden-omission` | PASS — 16 hidden screen(s) absent, 4573 KiB precached (budget 4639), 129/133 precache entries, 108/112 chunks |
| `npm run build:audit` | exit 0; PWA precache 158 entries (6372.12 KiB); `dist/hidden-omitted.json` `{"omitted":[],"auditBuild":true,"stubs":[]}`; `dist/build.json` `commit=3176d919`, `appVersion=0.1.0-alpha.3`, `dev=false` |
| `npm run verify:gates` | PASS |
| Screenshot probe | 6 PNGs in `docs/agent/state/unreachable-u5-2026-12-15/`; widths 390 (heights 1118, 1036, 3771) and 1280 (heights 900, 900, 2135); all six viewed |
| `grep -rn "shape (a)\|shape (b)" docs/` | only lines 17 and 66-67 of this page, line 21 of the sibling state page, and the wire entry; no definition |
| `AskKim/buffy` `audits/AUDIT_BUILD_SCREENS.md` (GitHub raw) | item 3 matches; `scripts/fixtures/reflow-seed.json:88` `"enableJudgeNotebook": true` |

**Line-by-line coverage.**

| Lines | Checked | Result |
| --- | --- | --- |
| 1-8 | SPDX header, title, Last-Edited timestamp | match; timestamp 2026-12-15 matches last commit date |
| 10-15 | U5 summary, `970517f42`, `999ec33c3`, door gates only `isAppRouteEnabled('judge')` | match; both commits ancestors |
| 17-24 | shape (a)/(b), live decision, keeper build shows no door, default-settings door opens activation page | break 6 at 17; decision, hidden status, keeper gate and activation page match |
| 26-32 | 390 × 844 and 1280 × 900 audit-build look, door labels, activation button, seeded tile, no sideways scroll, no page errors | matches the six screenshots and code; not re-walked |
| 34-39 | `build:audit` result, focused test count, tsc, build, `verify:chunks`, `verify:hidden-omission`, `verify:gates`, no source change in this run | break 2 at 35; break 3 at 36-37; break 4 at 37-38; other claims pass |
| 41-46 | six screenshot paths, plan waits on V1 only | all six files exist; V1 is the only open row |
| 50-51 | source fix commits, no app source edited in this run | match; `d64616f07` docs only |
| 52-62 | walk build hash, `hidden-omitted.json`, `build.json`, preview serve, walk driver, override key, door path | match (preview serve and browser walk not re-run); `scripts/browser-harness.ts` exists; override key matches `SANDBOX_MODULE_OVERRIDES_STORAGE_KEY` |
| 63-70 | `judge` hidden, hub button lines, gate check, shape (b), `enableJudgeNotebook` activation gate | break 1 at 64-65; break 6 at 66-67; status, gate and activation gate match |
| 71-75 | focused test command and count, default-settings pins | break 2 at 73; pins exist and match |
| 76-81 | tsc, build, `verify:chunks`, `verify:hidden-omission`, `verify:gates`, audit precache | break 3 at 77-79; break 4 at 79-80; break 5 at 81; commands pass |
| 82-88 | six screenshot links | all resolve, widths match |
| 89-91 | report correction and seed switch | matches current `AskKim/buffy` page item 3 and `scripts/fixtures/reflow-seed.json:88` |

**Checks for this findings page.** `npm run audit:docs -- --check`,
`npm run verify:agent-doc-links`, `git diff --check` and `npm run verify:gates` on this branch
before landing; results are in the landing report. No source-page, code or copy change.
