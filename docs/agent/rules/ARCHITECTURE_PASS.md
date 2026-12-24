SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# Architecture pass

## PART 1 — FOR HUMANS

A pass looks for three things: something broken, something built but never connected, and something
connected but not working as it should.

It runs in rounds, one layer at a time.

Part 1 below is the routine: where to look, what counts as a finding, how to write one down, how to
prove a fix, and how to close a round.

Part 2 is the first round, pass 1, measured on 2026-12-12. It changed nothing in `src/` when written.

Pass 1 found ten things. Findings 1 and 2 were fixed the same day, each with its check named.

The other eight were still open when pass 1 closed.

Read the findings worst first. Each carries the file and line, the cost, and how to check it.

## PART 2 — FOR AI / DEVELOPERS

### Where this page came from

| Part | Source page | What it holds |
| --- | --- | --- |
| Part 1 | `ARCHITECTURE_PASS_TEMPLATE.md` | The routine: layer order, finding bar, record shape, proof shape, round close, and what the pass must not become. Standing text with no date of its own. |
| Part 2 | `ARCHITECTURE_PASS_1.md` | Pass 1, measured on the tip it landed on: ten findings with file and line, the seams table, the rules a component holds, what blocks React-free extraction, what blocks a plugin system, how the round was measured, and the next round's five lines. |

Part 2 is kept verbatim below after its heading levels are demoted two levels. Part 1 is kept verbatim
after the same heading demotion, with its link destinations rewritten to resolve from this page's
folder. No sentence, number, `file:line` reference, command, check or date was summarised away. Date of each source: the routine is undated standing text; pass 1 is dated
2026-12-12 in its fixed findings and its ruled-out check.

The archived source pages live in `AskKim/buffy` under `archive/agent/`:
`archive/agent/ARCHITECTURE_PASS_TEMPLATE.md` and `archive/agent/ARCHITECTURE_PASS_1.md`.

Where the two disagree: they do not contradict each other today. Part 1 is the standing routine and
Part 2 is a dated record, so when a later round reads them differently, Part 2's dated measurements win
for the state of the tree, and Part 1's rules win for how a pass runs.

### Contents

- [Part 1 — the routine (from `ARCHITECTURE_PASS_TEMPLATE.md`)](#part-1-the-routine)
- [Part 2 — pass 1, dated record (from `ARCHITECTURE_PASS_1.md`)](#part-2-pass-1-dated-record)

<a id="part-1-the-routine"></a>

## Part 1 — the routine (from `ARCHITECTURE_PASS_TEMPLATE.md`)

SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

### Architecture pass template

#### PART 1 — FOR HUMANS

A pass looks for three things: something broken, something built but never connected, and something
connected but not working as it should. It runs in rounds over one layer at a time, and each round hands
the next one a short list. This page is the whole routine: where to look, what counts as a finding, how
to write it down, how to prove a fix, and how to close.

It adds those four things and nothing else. The gates, the guardrails, the browser look and the plan
schema already exist; the page points at them.

#### PART 2 — FOR AI / DEVELOPERS

##### What this page adds, and what to read instead

- Gates, guardrails, launcher steps and the report contract: [`FULL_SWEEP_RUNBOOK.md`](../../user-terms/FULL_SWEEP_RUNBOOK.md). Run them; do not restate them.
- Read order for any coding task: [`AGENT_READING_MAP.md`](./AGENT_READING_MAP.md). The layers: [`../../../ARCHITECTURE.md`](../../../ARCHITECTURE.md) and [`../../knowledge/05-engine-features-app.md`](../../knowledge/05-engine-features-app.md).
- What past sweeps already ruled out: [`SWEEP_RULED_OUT_AND_PHASES.md`](SWEEP_RULED_OUT_AND_PHASES.md). Read it before reporting, so a round does not re-solve a settled one.
- Settled choices: [`../../decisions/decisions.json`](../../decisions/decisions.json). A finding that contradicts a live row is a finding against the row, and the row wins until the owner changes it.
- What each screen reads and writes: [`SITE_FIELD_GUIDE.md`](../state/SITE_FIELD_GUIDE.md), a dated snapshot — re-check it.
- Plan file, claim and row schema: [`WORK_ORDER_PROTOCOL.md`](../../user-terms/WORK_ORDER_PROTOCOL.md), [`PLAN_LIFECYCLE.md`](./PLAN_LIFECYCLE.md).

This page adds the layer order, the finding bar, the record shape, the proof and the round close.

##### 1. The order a pass takes the layers

One layer per round, in this order. Stop a round when the layer is done; never carry a half-layer into
the next.

1. **Boot and entry** — `src/main.tsx`, `src/App.tsx`, `index.html`, `src/domain/bootEntryLocks.ts`. Does it boot cold, from a deep link, and with storage empty? The files are lock-guarded: a finding here is reported, never edited.
2. **Composition root** — `src/app/`: `moduleHiderIds.ts`, ports and store wiring, with the route table in `src/hooks/workspaceStore/workspaceRoutes.ts` and `src/components/routes/index.tsx`. Is every route reachable, registered once, and tied to a module id?
3. **Domain** — `src/domain/`: pure logic, zero DOM. Is each calculator reachable from a screen, and are its inputs written by something?
4. **Storage and bridge** — `src/storage/`, `src/native/`, `@engine/bridge/*`: one adapter contract, migrations, quota, and the fallback path.
5. **Engine and features** — `packages/engine/src/engine/`, `packages/engine/src/features/`: no domain term in engine, no sibling import in features. Check the seam, not the internals.
6. **Screens** — `src/components/`: each screen's reads and writes against [`../contracts/store-contract.md`](../../contracts/store-contract.md), plus its empty, loading and error states.
7. **Build output** — `npm run build`, then `verify:chunks` and `verify:hidden-omission`: hidden modules, chunk weights, precache, prerendered pages.

A first pass starts at 1. A later round starts where the last one ended unless a fix touched boot.

##### 2. What counts as a finding

A finding is a fact about this tree that costs a keeper something now or will, and that a named file can
fix. Four tests: it is true here; a person or a gate can reach it; the fix is code, a test or a doc
line; and no decision row or ruled-out entry already settles it.

**Counts:**

- A screen reads `settings.foo` that no action ever writes, so the control shows a default and saves nothing. Seen on the screen and in its store slice.
- A domain module imports `window` or a React hook, so it cannot be tested alone or moved to `@engine/*`.

**Does not count:**

- A style or naming preference with no behaviour behind it.
- A feature the roadmap or a decision row defers on purpose ([`../../../ROADMAP.md`](../../../ROADMAP.md)).
- A console error already named as tunnel or CSP noise in [`../platforms/freebuff.md`](../platforms/freebuff.md) §3.1.
- Anything listed in [`SWEEP_RULED_OUT_AND_PHASES.md`](SWEEP_RULED_OUT_AND_PHASES.md) or closed in [`COVERAGE.md`](COVERAGE.md): link the entry, do not re-litigate it.

##### 3. How to record a finding

One block per finding, in the plan file that fixes it — one row per finding, schema in
[`WORK_ORDER_PROTOCOL.md`](../../user-terms/WORK_ORDER_PROTOCOL.md). Four lines, in this order:

```
Symptom:  what a person sees, or what a gate reports.
Where:    file:line, route, and the width it was seen at.
Fix:      the smallest change that removes the symptom.
Simple:   the obvious small fix, and why it is not enough (only when a bigger fix is proposed).
```

- The symptom is observable, not a theory: "the ADG dash is green on a no-gain row", not "the tone logic feels off".
- "Smallest fix" is the fewest files that remove the cause, not the smallest diff that hides it.
- A fix bigger than the obvious one must carry the `Simple:` line. Without it, the finding is sent back, not reviewed.
- One finding, one row, one commit. Group a round's findings by layer, not by file.

##### 4. How to prove a fix

A fix is proved when all four hold, and the report says them in one sentence:

- **The check** — the narrowest command that fails without the fix: a test file by name, a gate, a typecheck. Never "the full suite is green".
- **The screen** — the route the fix changed, opened in a browser.
- **The width** — phone and desktop (390 and 1280 unless the order names others), console open, no new error.
- **The sentence** — one line that says what was seen. Rule: `AGENTS.md` §5.4. Shape: "Opened `/growth/` at 390 and 1280: the axis ends at 98 days under the newest point, and a single-weigh row shows a grey dash."

A green gate alone is not the proof, and a screenshot with no console check is half a look.

##### 5. How to close a round

1. Land the round's fixes in one landing (`AGENTS.md` §8, [`LANDING.md`](../../user-terms/LANDING.md)). Unlanded findings are invisible to the next chat.
2. Delete every plan file the round finished and release its claim ([`PLAN_LIFECYCLE.md`](./PLAN_LIFECYCLE.md)).
3. Write the next round's start as at most five lines: `layer — symptom — file — next check`. Anything not taken moves to [`../../plans/suggestions-backlog.md`](../../plans/suggestions-backlog.md) or is dropped.
4. Close with: the layer covered, findings in and out (counts only), what was fixed and proved, and those five lines.

##### What this must not become

No score, dashboard, new gate, schema, severity scale or tool. `verify:gates` and `npm run verify`
already decide pass or fail; a pass decides what to fix next, and the plan files are its only record.
If a round needs something that is not here, say so in its closing report instead of adding it.

<a id="part-2-pass-1-dated-record"></a>

## Part 2 — pass 1, dated record (from `ARCHITECTURE_PASS_1.md`)

<!--
SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later
-->

### Architecture pass 1 — seams, extraction, plugins, drift

#### PART 1 — FOR HUMANS

This is the first read-only round of the architecture pass. Nothing was fixed and nothing changed in
`src/`. It answers one question: what in this tree will cost us later, and where exactly does it sit?

The short answer: the layers are already in the right order (screens on top, rules below, storage
underneath, engine at the bottom, and no screen logic reaches down into engine internals). What is
missing is a single owner for four everyday rules — how many chores are open, how a weight is shown,
what an animal is called, and which species day-counts a new species starts with — so each rule is
written several times and the copies already disagree. Adding one screen or one module is also a fixed
list edit in about ten places, which is the part a plugin system cannot reach today.

Read the findings worst first. Each carries the file and line, the cost in rough terms (small, medium,
large) and how I would check it. The last section answers the three questions the owner asked: where
the seams are, what blocks extraction, what blocks plugins.

#### PART 2 — FOR AI / DEVELOPERS

Method: `rg` over the tree at the tip this document lands on, read of each cited site, no build and no
browser. Counts are file counts outside `__tests__/`; measured on 2026-12-17: `src/domain` 177 files
/ 76,009 lines, `src/components` 308 / 106,811, `src/hooks` 71 / 18,906, `src/storage` 49 / 22,539,
`src/engine` 45 / 12,861, `src/features` 23 / 2,708, `src/app` 64 / 7,381, `src/native` 5 / 2,506.

Ruled out before writing: `docs/agent/rules/SWEEP_RULED_OUT_AND_PHASES.md` (it now names IMP-588 and
IMP-591, which findings 1 and 8 meet) is the ruled-out list; the decision row at
`docs/decisions/decisions.json` line 83 ("only `@app` wires layers") is the rule these findings measure
the tree against, not a rule they break.

##### Findings, worst first

###### 1. "How many chores are open" has five answers, and they already disagree — cost: large

The rule appears as a filter over `snapshot.tasks` in five places, and four of them differ:

- `src/app/pedigreeAppWiring.ts:461` — open **and** a real `YYYY-MM-DD` due date (`/^\d{4}-\d{2}-\d{2}$/`).
- `src/components/settings-sync/useSettingsSyncBindings.tsx:370` — now calls `selectOpenTasks(snapshot.tasks, { requireRealDueDate: true })`; before the fix this line was open and `Boolean(t.dueDateIso)`, which accepted `2026-13-01`.
- `src/domain/exporters/registry.ts:461` — open and same species; **no date test**.
- `src/domain/syncAndExports/thermalCageCard.ts:230` — open, no date test, no species test.
- `src/components/SpeciesDashboardScreen.tsx:430` — now calls `countOpenTasks(tasks)`; before the fix it was open, no date test, **computed inside the screen** (`const openTasksCount = tasks.filter((t) => !t.completed).length`).
- `src/domain/scheduler.ts:385` already holds the honest version (`includeCompleted` flag), so a sixth copy is a choice, not a need.

**Cost:** large. The chore count on the hub tile, the `.ICS` export, the thermal cage card and the
calendar can say four different numbers for one workspace, and a task with a broken due date is
counted by some and dropped by others.

**How I would check:** one fixture with four tasks — one dated today, one with no date, one dated
`2026-13-01`, one for another species — then compare the hub tile, the `.ICS` file, the thermal card
header and the agenda. A grep gate ("`!.*completed` outside `src/domain/scheduler.ts`") would stop the
next copy.

**Fixed 2026-12-12.** The hand-count found **eleven** copies, not five: the five above plus
`src/domain/alerts.ts:99`, `src/domain/supportBundle.ts:133`, `src/domain/facilityBoard.ts:401`,
`src/components/HomeSpeciesScreen.tsx:158`, `src/components/TasksScreen.tsx:81` and `:83`, and
`src/components/SpeciesDashboardScreen.tsx:603`. One rule now lives in `src/domain/models/helpers.ts` —
the shared model helpers every site already imports, so the fix adds no chunk and no boot weight:
`isTaskOpen` (the yes/no), `selectOpenTasks(tasks, { speciesName?, requireRealDueDate? })` and
`countOpenTasks`. `src/domain/scheduler.ts` imports and re-exports all four, so the rule keeps the
address pass 1 gave it. All eleven sites call it; the dashboard tile, the "Open (n)" tab on the species hub,
the task screen, the PDF-ready report DTO (`buildPdfReadyWorkspaceSnapshot`, in the same file as the
cage card but a separate document — the cage card itself prints no chore count), the ICS feed, the
due-task alert and the support bundle all ask the same function. Checked on screen with the sample
herd: the dashboard tile read `Open Chores 5`, the hub tab read `Open (5)`, and the exported Rabbit
report DTO carried `openTasksCount: 5`. Two
behaviours became stricter on purpose: the ICS feed and the due-task alert now ignore `2026-13-01`
(a string that is not a day), which is what the ruled-out entry IMP-591 asked for.
`src/domain/__tests__/openTaskRule.test.ts` holds the fixture and reads the source tree, so a twelfth
hand-written filter fails the suite.

###### 2. Pound and gram conversion is rewritten in six modules, with three rounding rules — cost: large

The canonical pair lives in `src/domain/models/helpers.ts` (`parseWeightInputToGrams:756`,
`formatWeight:702`, `formatWeightArbaLbsOzDot:727`, `formatWeightInputValue:620`). Beside it:

- `src/domain/importers/pedigreeOcrParser.ts:330` and `:341` — now calls `gramsFromPoundsOunces(lbs, oz)`.
- `src/domain/models/helpers.ts:756` — the parser now uses the engine module; the old in-file conversion at `:688` is gone.
- `src/domain/growthAnalytics.ts:1024`–`:1028` (3 dp and 2 dp) and `:1046`–`:1047` (1 dp).
- `src/domain/reportGenerators/reportHelpers.ts:86` (3 dp).
- `packages/engine/src/engine/codecs/archiveAndCsvUtils.ts:28` — imports the engine weight units; the old constants at `:681` and `:710` are gone.

**Cost:** large. One animal is `10.00`, `10.0` and `10.000` pounds depending on the screen; a change to
the constant, or to when "unweighed" replaces a zero, is a six-file edit nobody will remember.

**How I would check:** one 4,535 g animal read on the herd row, the growth chart tooltip, a printed
report and a CSV round trip. The engine copy needs a decision row (either the engine owns the constant
and the domain imports it, or the engine takes a converter), not a silent third copy.

**Fixed 2026-12-12, and here is what was picked.** One module, `packages/engine/src/engine/primitives/weightUnits.ts`,
holds `GRAMS_PER_POUND = 453.59237` and `GRAMS_PER_OUNCE = 28.349523125` plus the conversions. It sits
in the engine because the engine's own codec needs it and the engine may not import the app's domain;
the domain imports it, so the app and the engine share one constant.

- **Rounding rule: a stored weight is whole grams (`Math.round`).** 10 lb stores 4,536 g and 10 lb 4 oz
  stores 4,649 g. Every pound figure is computed back from those grams, so a round trip returns the
  number it started with.
- **Pounds show one decimal place** (`10.0 lbs`), the form the app already used for decimal pounds. The
  ARBA `lbs.oz` dot form is not a decimal — its digits are ounces — so it keeps its own shape, and
  pound-per-day rates keep three decimals, because 0.1 lb/day is not a weight.
- The engine's stray `28.3495231` (seven decimals, beside the app's nine) is gone; ounce maths agrees.

Routed through it: `src/domain/models/helpers.ts` (all five formatters and the parser),
`src/domain/importers/pedigreeOcrParser.ts:330` and `:341`, `src/domain/growthAnalytics.ts:1024`–`:1028`
and `:1046`–`:1047`, `src/domain/reportGenerators/reportHelpers.ts:86`, and
`packages/engine/src/engine/codecs/archiveAndCsvUtils.ts:28`. **No stored value changes meaning:**
every copy already used 453.59237, so this is the same arithmetic from one place. A 10 lb animal still
reads `10.0 lbs` on the herd row, `10.00` in the ARBA dot form, `10.0lb` on the growth axis and
`4,536 g` in storage. Checked on screen: a rabbit entered as 10 lb read `10 lb 0 oz` on the herd row,
`Wt: 10 lb 0 oz` on its printed cage card and `weightFormatted: "10 lb 0 oz"` in the exported report,
while a sample rabbit stored at 4,790 g read `10 lb 9 oz` in both the CSV file and that report.
`src/domain/__tests__/weightUnitSingleSource.test.ts` holds those readings and
fails if a conversion constant appears outside the engine module.

###### 3. Adding one screen means editing about ten fixed lists — cost: large

A route id has to be added to, at minimum:

- `src/hooks/workspaceStore/workspaceRoutes.ts:16` (the `WorkspaceRoute` union) and `:62` (`ROUTE_TITLES`).
- `src/components/routes/index.tsx:74` (`ROUTES`), `:105` (`ROUTE_VIEWS`), `:136` (`ROUTE_LABELS`), plus a new file in `src/components/routes/` (29 there today).
- `src/app/moduleHiderIds.ts:143` (`MODULE_STATUS`), `:82` (`CONTENT_MODULE_IDS` when it is a content screen), `:519` (`MODULE_OWNERS` when it belongs to another module).
- `src/domain/deepLinkRoutes.ts:16` when a `?route=` link may open it; `scripts/reflow-app-routes.ts:110` (`APP_ROUTE_PLANS`) when no link may.
- `src/app/routeHeadMetadata.ts:44` (`ROUTE_DESCRIPTIONS`), `src/app/moduleCrosstalk.ts:45` (`MODULE_TALKS_TO`), `src/app/moduleSharedCode.ts:49` (`MODULE_SHARED_CODE`, gate-enforced), `src/app/moduleChangelog.ts:45` (`MODULE_CHANGELOG_COPY`).

**Cost:** large. Every one of those lists is a `Record<WorkspaceRoute, …>`, so a missed entry is a
type error, not a quiet bug — but the work is ten coordinated edits before a screen can be switched,
hidden or measured, and a package outside the app has no way to contribute any of them.

**How I would check:** on a scratch branch, add one throwaway route and run `npx tsc --noEmit` and
`npm run verify:module-hidability`; count the files the compiler and the gate name.

**Master (E7):** the `WorkspaceRoute` union in `src/hooks/workspaceStore/workspaceRoutes.ts:16`.
Every other list above is a `Record<WorkspaceRoute, ...>` keyed by it, so a missed entry is a type
error. Start every new screen there. None of the 15 lists is reachable from a package outside the
app: all live in `src/hooks`, `src/components`, `src/app`, `src/domain` or `scripts`. The four a
plugin could never reach at all are the route table, `MODULE_STATUS`, the deep-link allowlist and the
crosstalk map. Full file:line table: `docs/app/admin/V4_ENGINE_SHAPE_SURVEY.md` §2.5.

###### 4. The storage package cannot load without React, though most of it is pure — cost: medium

- `src/storage/deviceCapabilityDetector.ts:16`, `src/storage/storageProtection.ts:11`, `src/storage/pwaUpdateManager.ts:15` import `useState`/`useEffect`/`useCallback` at module top.
- Five `use*` hooks are exported from top-level `src/storage/*.ts` files (e.g. `useDeviceCapability` at `deviceCapabilityDetector.ts:384`).
- Two `import type` edges point at these hook types from the screen layer: `src/components/routes/types.ts:22`, `src/components/developmentScreenStoreProps.ts:28` — type-only, both can be cut.

**Cost:** medium. `detectCurrentDeviceCapability()` (`:329`) and `probeWebpEncodeSupport()` (`:102`)
are pure, but any React-free package or Node test that imports them drags React in. The two component
imports cost nothing at runtime and are a rewrite of one type.

**How I would check:** `rg "from 'react'" src/storage` answers three; a Node script that imports
`src/storage/deviceCapabilityDetector.ts` and calls `detectCurrentDeviceCapability()` fails or needs a
React stub today.

###### 5. Species day-counts are defaulted inside the species editor — cost: medium

`src/components/SpeciesEditorModal.tsx:146`, `:149` and `:152` fall back to **114** gestation days,
**56** wean days and **45** rebreed days when the profile has none. Those are cattle-ish numbers
written in a React component; the real per-species numbers are the preset atoms the app already ships
(`SPECIES_SEED_SPECS` at `src/domain/sampleData.ts:118`, and the species preset list the editor's own
"preset" buttons read). `src/components/external-importer/ImportReviewSection.tsx:207`, `:228` and
`:249` clamp the same three fields with `Math.max(1, Number(input) || 1)` in the panel.

**Cost:** medium. A keeper who creates a rabbit profile with the days left blank gets a 114-day
gestation, and every due date after that is wrong by three months, with no rule to point at because
the rule sat in a component.

**How I would check:** create a species from the editor with the day fields cleared and compare the
stored profile with the preset the app shows for the same species name.

###### 6. Sixty-two files gate on `isAppRouteEnabled` and forty-five name module ids as bare strings — cost: medium

`src/app/moduleHiderIds.ts:140` holds `MODULE_STATUS`, `:214` `HIDDEN_MODULE_IDS`, `:510`
`MODULE_OWNERS` (five entries: `prompts`, `suggestions`, `hider-helper`, `workflows`, `growth`).
`isAppRouteEnabled(` is called from **62** files outside tests, and the literals `'feed'`, `'genetics'`
and `'judge'` alone appear in **45** files outside tests.

**Cost:** medium. Switching a module off is one edit; understanding what a module touches is 45
files, and `MODULE_OWNERS` means a parked parent only carries the four children someone typed in.

**How I would check:** `rg -l "isAppRouteEnabled\(" src` and `rg -l "'(feed|genetics|judge)'" src`.
`src/app/moduleCrosstalk.ts:45` is the hand-kept answer to "what does this module talk to" — a map that
has to be re-read and re-typed whenever an import moves.

###### 7. An animal's display name has two orders — cost: medium

- `src/domain/csvExport.ts:64`–`:67`: name first, then tattoo, `Name (Tattoo)`, falling back to whichever exists.
- `src/domain/showDocuments.ts:114`: `(a.tattoo || a.name)` — **tattoo first** for sorting; `:164` prints `tattoo || 'UNMARKED'` and never the name.

**Cost:** medium. The same animal is "Copper Creek Ruby Rose (NZR-301)" in an export and "NZR-301" on
a show entry form, so a judge and the keeper's spreadsheet do not match names.

**How I would check:** export a CSV and print an entry form for one animal, then compare the name cells.

###### 8. `addDaysIso` exists twice — cost: small

`src/domain/models/helpers.ts:195` is the canonical one (it answers `''` for a non-finite offset, per
the ruled-out entry IMP-588). `src/domain/calendarImportSample.ts:85` carries a private copy. Tests
import the canonical helper (for example `src/domain/__tests__/addDaysIsoNonFiniteOffset.test.ts:11`).

**Cost:** small today, medium the day one copy learns a new guard.

**How I would check:** `rg -n "function addDaysIso"`.

###### 9. COI is rounded in six components, at two precisions — cost: small

`toFixed(2)` at `src/components/herd/AnimalProfileView.tsx:801`,
`src/components/pedigree/PedigreeControlsPanel.tsx:164`,
`src/components/breeding/GeneticsBreakdownSection.tsx:63`,
`src/components/PairingComparisonMatrix.tsx:711`,
`src/components/herd/AnimalEditorSections.tsx:1002`; `toFixed(1)` at
`src/components/herd/HerdListCard.tsx:393`.

**Cost:** small. One animal reads `12.5%` on its herd row and `12.50%` on its own page, and the rounding
choice lives in six screens instead of one formatter.

**How I would check:** open a herd row and the same animal's profile; compare the two COI labels.

###### 10. Sample rules and sample rows share one 1,604-line file — cost: medium

`src/domain/sampleData.ts` holds both the rule set (`SPECIES_SEED_SPECS:118`, the age ladder, the
per-species memo text) and every seeded record, and its builder is the one place every sample question
lands. `src/domain/sampleDataPurge.ts` and `src/domain/sampleDataNudges.ts` sit beside it, so the rules
are spread over three files that must agree.

**Cost:** medium. Any new sample family — a plugin's, or a new species' — edits `sampleData.ts` itself,
and three files have to stay in step about what "sample" means.

**How I would check:** read the three files' exported surface; every consumer of the "is this sample
data" answer is `isSampleTestingId` (`src/domain/models/helpers.ts:1140`, one definition — this part is
already right) plus `countSpeciesTestingRecords` (`:1191`), used by `src/domain/onboarding.ts:78,81,222`.

##### The seams, as they stand (question 1)

| Area | Owner | Does anything outside reach in? |
| --- | --- | --- |
| Storage | `src/storage/` (49 files) with `src/native/` and `@engine/bridge/*` | **Yes**, widely: 39 files under `src/hooks/` import it, and 2 components import it type-only (`src/components/routes/types.ts:22`, `src/components/developmentScreenStoreProps.ts:28`). `src/domain` touches it only in tests. |
| Domain rules | `src/domain/` (177 files) | **No** — nothing in `src/domain` imports a component or a hook except seven tests (`breedSpelling`, `cullCounts`, `gateScriptsFailClosed`, `importMessyFiles`, `keeperSettingsSectionNames`, `legacyV4FixtureRestore`, `syncConflictExpiry`, all in `src/domain/__tests__/`), and DOM use is confined to generated HTML strings (see the note at the end of the extraction list). |
| Importers and exporters | `src/domain/importers/registry.ts:22` (`PLATFORM_IMPORTERS`), `src/domain/exporters/registry.ts`, `packages/engine/src/features/{csv-importer,csv-exporter,ics-calendar,ocr-parser,backup-vault,document-export,reminders,viewport}` | Screens mount them through `src/components/ImportExportHubScreen.tsx` and the feature panels; the registries are hand-kept arrays. |
| PDF output | `src/domain/pdfExporter.ts` (56 lines) with `src/domain/pdf/*` (8 files), no outside library; app-side wiring in `src/app/pedigreePdfActions.ts`; print HTML in `packages/engine/src/features/document-export/htmlPrintPackage.ts` | Components call it through the store slice; two component tests import `domain/pdf/pedigreePdf` directly (`crossbreedHidden.render.test.tsx:33`, `woolHiddenModule.render.test.tsx:42`). |
| Scheduling and chores | `src/domain/scheduler.ts`, `src/domain/taskMaster.ts`, `src/domain/calendarExport.ts`, `src/domain/facilityBoard.ts` | **No** — every site calls the shared open-task rule in `src/domain/models/helpers.ts:1571`–`:1597`, proved by `openTaskRule.test.ts`. |
| React components | `src/components/` (308 files) with the store in `src/hooks/` (71 files, 66 under `workspaceStore/`) | No hook imports a component (`rg` answers 0). |

##### Rules that a React component holds today (question 1, second half)

- `src/components/SpeciesEditorModal.tsx:146`, `:149`, `:152` — species gestation, wean and rebreed defaults.
- `src/components/external-importer/ImportReviewSection.tsx:207`, `:228`, `:249` — the same three fields clamped to at least 1.
- `src/components/herd/HerdListCard.tsx:393` (and the five sites in finding 9) — COI rounding.
- `src/components/HerdScreen.tsx:248` — a local `isSampleAnimal` wrapper; harmless, and it calls the domain helper, but the screen owns the name.
- `src/components/herd/herdSelectors.ts:301` — the "Sample" herd filter calls `isSampleRecordAnimal` in the component layer.

##### What blocks React-free extraction (question 2)

Real coupling, must be cut before `src/storage` can leave:

- `src/storage/deviceCapabilityDetector.ts:16` — `import { useCallback, useEffect, useRef, useState } from 'react'`; the pure functions in the same file (`:102`, `:329`) cannot load without it.
- `src/storage/storageProtection.ts:11` — same pattern; the clock-skew helpers at `:657`, `:662`, `:669` share the file.
- `src/storage/pwaUpdateManager.ts:15` — same pattern; `getPwaUpdateState` (`:131`) is pure policy.
- Five `use*` hook exports from top-level `src/storage/*.ts`.

Type-only, can be cut with no runtime change:

- `src/components/routes/types.ts:22` — `import type { useDeviceCapability } from '../../storage/deviceCapabilityDetector'`.
- `src/components/developmentScreenStoreProps.ts:28` — `import type { DeviceCapabilityController } from '../storage/deviceCapabilityDetector'`.
- `packages/engine/src/features/*/*.ts` — every feature imports only `type { IFeatureModule } from '../featureModule.interface'`, so the feature packages are already type-only against the host.
- `src/domain/backupVault.ts:19`–`:21` imports `@engine/*` — the allowed direction, not a blocker.

Not a blocker, recorded so it is not re-reported: `src/domain/breederShowcase.ts:700`–`:708` uses
`document.getElementById`, but the lines sit inside the `<script>` text of the HTML page the module
generates, not in live code.

##### What blocks a plugin system (question 3)

Hand-wired and unreachable from outside the app today:

- **Route lists** — `src/hooks/workspaceStore/workspaceRoutes.ts:16` and `:62`; `src/components/routes/index.tsx:74`, `:105`, `:136`; the 29 files in `src/components/routes/`. All static objects; a package cannot add a row.
- **Module registry** — `src/app/moduleHiderIds.ts:82` (`CONTENT_MODULE_IDS`), `:140` (`MODULE_STATUS`), `:214` (`HIDDEN_MODULE_IDS`), `:510` (`MODULE_OWNERS`). `npm run verify:module-hidability` refuses an id that does not declare one of the four departures, so even a plugin that edited this file would fail the build.
- **Deep links and the sweep** — `src/domain/deepLinkRoutes.ts:16`, `scripts/reflow-app-routes.ts:110` (`APP_ROUTE_PLANS`): a new route is invisible to links and to the reflow gate until someone types it in.
- **Gate switches in screens** — `isAppRouteEnabled(...)` in 62 files. A module that exists in a package still needs each screen to test its own id.
- **Crosstalk map** — `src/app/moduleCrosstalk.ts:45`; hand-read from the code, asserted by a render test, not derived.
- **Format registries** — `src/domain/importers/registry.ts:22`, `src/domain/exporters/registry.ts`: fixed arrays of format rows, each with a hand-written `exportPayload`.
- **Direct record reads** — `src/domain/syncAndExports/thermalCageCard.ts:198` filters `snapshot.tasks` by species before `countOpenTasks` (`:231`); `src/domain/facilityBoard.ts:401` calls `selectOpenTasks`; no direct open-chore filter remains, so a plugin that owns its own task source still has no seam to hand rows through.

A plugin could never reach, today: the route table, `MODULE_STATUS`, the deep-link allowlist, the
crosstalk map, or the two registries. It could reach the store only by importing `src/hooks/` — which
is exactly the layer a package must not import.

##### How this round was measured, and what it did not cover

Commands: `rg` counts and site reads listed above, `find`/`wc -l` for the size table. Not run: a build,
the browser, the sweeps. Not covered by this round: boot and entry (layer 1 of the pass order), storage
migrations and quota paths, the prerender and chunk graph, and the screens' empty/loading/error states
— those are later rounds.

##### Next round, at most five lines

1. Layer 1, boot and entry — cold boot, deep link, empty storage; `src/main.tsx`, `src/App.tsx`, `src/domain/bootEntryLocks.ts` (report only, never edit).
2. Findings 1 and 2 are fixed in this round (see the dated blocks above); nothing else was touched.
3. Finding 3 (ten lists per screen) landed as row `E7`: the fixed lists with file:line live in `docs/app/admin/V4_ENGINE_SHAPE_SURVEY.md` §2.5 and in finding 3 above; the master is the `WorkspaceRoute` union.
4. Storage's three React imports (finding 4) stay open; they are the first cut before an engine package can load alone.
5. `isValidYmdIso` is still written twice (`src/domain/models/helpers.ts:1541`, `src/domain/breedingCalendar.ts:28`) — small, not fixed here.
