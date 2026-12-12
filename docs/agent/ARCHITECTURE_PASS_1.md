<!--
SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later
-->

# Architecture pass 1 — seams, extraction, plugins, drift

## PART 1 — FOR HUMANS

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

## PART 2 — FOR AI / DEVELOPERS

Method: `rg` over the tree at the tip this document lands on, read of each cited site, no build and no
browser. Counts are file counts outside `__tests__/`. Size context: `src/domain` 318 files / 110,165
lines, `src/components` 445 / 151,351, `src/hooks` 167 / 46,430, `src/storage` 129 / 46,810,
`src/engine` 65 / 21,171, `src/features` 29 / 3,275, `src/app` 72 / 9,128, `src/native` 6 / 3,094.

Ruled out before writing: `SWEEP_ALREADY_RULED_OUT.md` names no entry for any finding below, and the
decision row at `docs/decisions/decisions.json` line 81 ("only `@app` wires layers") is the rule these
findings measure the tree against, not a rule they break.

### Findings, worst first

#### 1. "How many chores are open" has five answers, and they already disagree — cost: large

The rule appears as a filter over `snapshot.tasks` in five places, and four of them differ:

- `src/app/pedigreeAppWiring.ts:461` — open **and** a real `YYYY-MM-DD` due date (`/^\d{4}-\d{2}-\d{2}$/`).
- `src/hooks/workspaceStore/useSettingsSyncBindings.tsx:346` — open and `Boolean(t.dueDateIso)`, which accepts `2026-13-01`.
- `src/domain/exporters/registry.ts:461` — open and same species; **no date test**.
- `src/domain/syncAndExports/thermalCageCard.ts:230` — open, no date test, no species test.
- `src/components/SpeciesDashboardScreen.tsx:490` — open, no date test, **computed inside the screen** (`const openTasksCount = tasks.filter((t) => !t.completed).length`).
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

#### 2. Pound and gram conversion is rewritten in six modules, with three rounding rules — cost: large

The canonical pair lives in `src/domain/models/helpers.ts` (`parseWeightInputToGrams:678`,
`formatWeight:624`, `formatWeightArbaLbsOzDot:649`, `formatWeightInputValue:542`). Beside it:

- `src/domain/importers/pedigreeOcrParser.ts:329` and `:340` — `Math.round((lbs + oz / 16) * 453.59237)`.
- `src/domain/models/helpers.ts:688` — the same line again inside its own parser.
- `src/domain/growthAnalytics.ts:1025` (3 dp), `:1036` (2 dp), `:1046` (1 dp).
- `src/domain/reportGenerators/reportHelpers.ts:86` (3 dp).
- `src/engine/codecs/archiveAndCsvUtils.ts:681` and `:710` — the constant lives in the engine too, because the engine cannot import the app's helper.

**Cost:** large. One animal is `10.00`, `10.0` and `10.000` pounds depending on the screen; a change to
the constant, or to when "unweighed" replaces a zero, is a six-file edit nobody will remember.

**How I would check:** one 4,535 g animal read on the herd row, the growth chart tooltip, a printed
report and a CSV round trip. The engine copy needs a decision row (either the engine owns the constant
and the domain imports it, or the engine takes a converter), not a silent third copy.

**Fixed 2026-12-12, and here is what was picked.** One module, `src/engine/primitives/weightUnits.ts`,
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
`src/domain/importers/pedigreeOcrParser.ts:329` and `:340`, `src/domain/growthAnalytics.ts:1025`,
`:1036` and `:1046`, `src/domain/reportGenerators/reportHelpers.ts:86`, and
`src/engine/codecs/archiveAndCsvUtils.ts:681`, `:709` and `:710`, plus two sites that arrived on main
in the same window: the ounce-only branch of `parseWeightInputToGrams` and the gram-to-pound hint in
`src/components/herd/HerdCareJournal.tsx`. **No stored value changes meaning:**
every copy already used 453.59237, so this is the same arithmetic from one place. A 10 lb animal still
reads `10.0 lbs` on the herd row, `10.00` in the ARBA dot form, `10.0lb` on the growth axis and
`4,536 g` in storage. Checked on screen: a rabbit entered as 10 lb read `10 lb 0 oz` on the herd row,
`Wt: 10 lb 0 oz` on its printed cage card and `weightFormatted: "10 lb 0 oz"` in the exported report,
while a sample rabbit stored at 4,790 g read `10 lb 9 oz` in both the CSV file and that report.
`src/domain/__tests__/weightUnitSingleSource.test.ts` holds those readings and
fails if a conversion constant appears outside the engine module.

#### 3. Adding one screen means editing about ten fixed lists — cost: large

A route id has to be added to, at minimum:

- `src/hooks/workspaceStore/workspaceRoutes.ts:16` (the `WorkspaceRoute` union) and `:62` (`ROUTE_TITLES`).
- `src/components/routes/index.tsx:74` (`ROUTES`), `:105` (`ROUTE_VIEWS`), `:136` (`ROUTE_LABELS`), plus a new file in `src/components/routes/` (28 there today).
- `src/app/moduleHiderIds.ts:122` (`MODULE_STATUS`), `:77` (`CONTENT_MODULE_IDS` when it is a content screen), `:362` (`MODULE_OWNERS` when it belongs to another module).
- `src/domain/deepLinkRoutes.ts:16` when a `?route=` link may open it; `scripts/reflow-app-routes.ts:74` when no link may.
- `src/app/routeHeadMetadata.ts`, `src/app/moduleCrosstalk.ts:45`, `src/app/moduleSharedCode.ts:49` (gate-enforced), `src/app/moduleChangelog.ts`.

**Cost:** large. Every one of those lists is a `Record<WorkspaceRoute, …>`, so a missed entry is a
type error, not a quiet bug — but the work is ten coordinated edits before a screen can be switched,
hidden or measured, and a package outside the app has no way to contribute any of them.

**How I would check:** on a scratch branch, add one throwaway route and run `npx tsc --noEmit` and
`npm run verify:module-hidability`; count the files the compiler and the gate name.

#### 4. The storage package cannot load without React, though most of it is pure — cost: medium

- `src/storage/deviceCapabilityDetector.ts:16`, `src/storage/storageProtection.ts:11`, `src/storage/pwaUpdateManager.ts:15` import `useState`/`useEffect`/`useCallback` at module top.
- Five `use*` hooks are exported from top-level `src/storage/*.ts` files (e.g. `useDeviceCapability` at `deviceCapabilityDetector.ts:384`).
- Two `import type` edges point at these hook types from the screen layer: `src/components/routes/types.ts:23`, `src/components/developmentScreenStoreProps.ts:28` — type-only, both can be cut.

**Cost:** medium. `detectCurrentDeviceCapability()` (`:329`) and `probeWebpEncodeSupport()` (`:102`)
are pure, but any React-free package or Node test that imports them drags React in. The two component
imports cost nothing at runtime and are a rewrite of one type.

**How I would check:** `rg "from 'react'" src/storage` answers three; a Node script that imports
`src/storage/deviceCapabilityDetector.ts` and calls `detectCurrentDeviceCapability()` fails or needs a
React stub today.

#### 5. Species day-counts are defaulted inside the species editor — cost: medium

`src/components/SpeciesEditorModal.tsx:148`, `:151` and `:154` fall back to **114** gestation days,
**56** wean days and **45** rebreed days when the profile has none. Those are cattle-ish numbers
written in a React component; the real per-species numbers are the preset atoms the app already ships
(`SPECIES_SEED_SPECS` at `src/domain/sampleData.ts:115`, and the species preset list the editor's own
"preset" buttons read). `src/components/external-importer/ImportReviewSection.tsx:210`, `:231` and
`:252` clamp the same three fields with `Math.max(1, Number(input) || 1)` in the panel.

**Cost:** medium. A keeper who creates a rabbit profile with the days left blank gets a 114-day
gestation, and every due date after that is wrong by three months, with no rule to point at because
the rule sat in a component.

**How I would check:** create a species from the editor with the day fields cleared and compare the
stored profile with the preset the app shows for the same species name.

#### 6. Fifty files gate on `isAppRouteEnabled` and thirty name module ids as bare strings — cost: medium

`src/app/moduleHiderIds.ts:122` holds `MODULE_STATUS`, `:170` `HIDDEN_MODULE_IDS`, `:362`
`MODULE_OWNERS` (five entries: `prompts`, `suggestions`, `hider-helper`, `workflows`, `growth`).
`isAppRouteEnabled(` is called from **50** files outside tests, and the literals `'feed'`, `'genetics'`
and `'judge'` alone appear in **30** files outside tests.

**Cost:** medium. Switching a module off is one edit; understanding what a module touches is thirty
files, and `MODULE_OWNERS` means a parked parent only carries the four children someone typed in.

**How I would check:** `rg -l "isAppRouteEnabled\(" src` and `rg -l "'(feed|genetics|judge)'" src`.
`src/app/moduleCrosstalk.ts:45` is the hand-kept answer to "what does this module talk to" — a map that
has to be re-read and re-typed whenever an import moves.

#### 7. An animal's display name has two orders — cost: medium

- `src/domain/csvExport.ts:62`–`:64`: name first, then tattoo, `Name (Tattoo)`, falling back to whichever exists.
- `src/domain/showDocuments.ts:110`: `(a.tattoo || a.name)` — **tattoo first** for sorting; `:158` prints `tattoo || 'UNMARKED'` and never the name.

**Cost:** medium. The same animal is "Copper Creek Ruby Rose (NZR-301)" in an export and "NZR-301" on
a show entry form, so a judge and the keeper's spreadsheet do not match names.

**How I would check:** export a CSV and print an entry form for one animal, then compare the name cells.

#### 8. `addDaysIso` exists twice — cost: small

`src/domain/models/helpers.ts:177` is the canonical one (it answers `''` for a non-finite offset, per
the ruled-out entry IMP-588). `src/domain/calendarImportSample.ts:61` carries a private copy. Two test
files carry a third and fourth.

**Cost:** small today, medium the day one copy learns a new guard.

**How I would check:** `rg -n "function addDaysIso"`.

#### 9. COI is rounded in six components, at two precisions — cost: small

`toFixed(2)` at `src/components/herd/AnimalProfileView.tsx:747`,
`src/components/pedigree/PedigreeControlsPanel.tsx:171`,
`src/components/breeding/GeneticsBreakdownSection.tsx:63`,
`src/components/PairingComparisonMatrix.tsx:711`,
`src/components/herd/AnimalEditorSections.tsx:962`; `toFixed(1)` at
`src/components/herd/HerdListCard.tsx:377`.

**Cost:** small. One animal reads `12.5%` on its herd row and `12.50%` on its own page, and the rounding
choice lives in six screens instead of one formatter.

**How I would check:** open a herd row and the same animal's profile; compare the two COI labels.

#### 10. Sample rules and sample rows share one 1,602-line file — cost: medium

`src/domain/sampleData.ts` holds both the rule set (`SPECIES_SEED_SPECS:115`, the age ladder, the
per-species memo text) and every seeded record, and its builder is the one place every sample question
lands. `src/domain/sampleDataPurge.ts` and `src/domain/sampleDataNudges.ts` sit beside it, so the rules
are spread over three files that must agree.

**Cost:** medium. Any new sample family — a plugin's, or a new species' — edits `sampleData.ts` itself,
and three files have to stay in step about what "sample" means.

**How I would check:** read the three files' exported surface; every consumer of the "is this sample
data" answer is `isSampleTestingId` (`src/domain/models/helpers.ts:965`, one definition — this part is
already right) plus `countSpeciesTestingRecords` (`:973`), used by `src/domain/onboarding.ts:69`.

### The seams, as they stand (question 1)

| Area | Owner | Does anything outside reach in? |
| --- | --- | --- |
| Storage | `src/storage/` (129 files) with `src/native/` and `@engine/bridge/*` | **Yes**, widely: 80 files under `src/hooks/` import it, and 2 components import it type-only (`src/components/routes/types.ts:23`, `src/components/developmentScreenStoreProps.ts:28`). `src/domain` touches it only in tests. |
| Domain rules | `src/domain/` (318 files) | **No** — nothing in `src/domain` imports a component or a hook except one test (`src/domain/__tests__/syncConflictExpiry.test.ts:7`), and DOM use is confined to generated HTML strings (see the note at the end of the extraction list). |
| Importers and exporters | `src/domain/importers/registry.ts:23` (`PLATFORM_IMPORTERS`), `src/domain/exporters/registry.ts`, `src/features/{csv-importer,csv-exporter,ics-calendar,ocr-parser,backup-vault,document-export}` | Screens mount them through `src/components/ImportExportHubScreen.tsx` and the feature panels; the registries are hand-kept arrays. |
| PDF output | `src/domain/pdfExporter.ts` (1,853 lines) with `src/domain/pdf/*`, no outside library; app-side wiring in `src/app/pedigreePdfActions.ts`; print HTML in `src/features/document-export/htmlPrintPackage.ts` | Components call it through the store slice; nothing imports `src/domain/pdf/*` from outside `src/domain`. |
| Scheduling and chores | `src/domain/scheduler.ts`, `src/domain/taskMaster.ts`, `src/domain/calendarExport.ts`, `src/domain/facilityBoard.ts` | **Yes** — five screens and hooks re-apply the open-chore filter themselves (finding 1). |
| React components | `src/components/` (445 files) with the store in `src/hooks/` (167 files, 63 under `workspaceStore/`) | No hook imports a component (`rg` answers 0). |

### Rules that a React component holds today (question 1, second half)

- `src/components/SpeciesDashboardScreen.tsx:490` — the open-chore count.
- `src/components/SpeciesEditorModal.tsx:148`, `:151`, `:154` — species gestation, wean and rebreed defaults.
- `src/components/external-importer/ImportReviewSection.tsx:210`, `:231`, `:252` — the same three fields clamped to at least 1.
- `src/components/herd/HerdListCard.tsx:377` (and the five sites in finding 9) — COI rounding.
- `src/components/HerdScreen.tsx:261` — a local `isSampleAnimal` wrapper; harmless, and it calls the domain helper, but the screen owns the name.
- `src/components/herd/herdSelectors.ts:199` — the "Sample" herd filter re-applies `isSampleTestingId` in the component layer.
- `src/hooks/workspaceStore/useSettingsSyncBindings.tsx:346` — its own open-dated-task rule (finding 1).

### What blocks React-free extraction (question 2)

Real coupling, must be cut before `src/storage` can leave:

- `src/storage/deviceCapabilityDetector.ts:16` — `import { useCallback, useEffect, useRef, useState } from 'react'`; the pure functions in the same file (`:102`, `:329`) cannot load without it.
- `src/storage/storageProtection.ts:11` — same pattern; the clock-skew helpers at `:644`, `:649`, `:656` share the file.
- `src/storage/pwaUpdateManager.ts:15` — same pattern; `getPwaUpdateState` (`:118`) is pure policy.
- Five `use*` hook exports from top-level `src/storage/*.ts`.

Type-only, can be cut with no runtime change:

- `src/components/routes/types.ts:23` — `import type { useDeviceCapability } from '../../storage/deviceCapabilityDetector'`.
- `src/components/developmentScreenStoreProps.ts:28` — `import type { DeviceCapabilityController } from '../storage/deviceCapabilityDetector'`.
- `src/features/*/*.ts` — every feature imports only `type { IFeatureModule } from '../featureModule.interface'`, so the feature packages are already type-only against the host.
- `src/domain/backupVault.ts:19`–`:21` imports `@engine/*` — the allowed direction, not a blocker.

Not a blocker, recorded so it is not re-reported: `src/domain/breederShowcase.ts:694`–`:701` uses
`document.getElementById`, but the lines sit inside the `<script>` text of the HTML page the module
generates, not in live code.

### What blocks a plugin system (question 3)

Hand-wired and unreachable from outside the app today:

- **Route lists** — `src/hooks/workspaceStore/workspaceRoutes.ts:16` and `:62`; `src/components/routes/index.tsx:74`, `:105`, `:136`; the 28 files in `src/components/routes/`. All static objects; a package cannot add a row.
- **Module registry** — `src/app/moduleHiderIds.ts:77` (`CONTENT_MODULE_IDS`), `:122` (`MODULE_STATUS`), `:170` (`HIDDEN_MODULE_IDS`), `:362` (`MODULE_OWNERS`). `npm run verify:module-hidability` refuses an id that does not declare one of the four departures, so even a plugin that edited this file would fail the build.
- **Deep links and the sweep** — `src/domain/deepLinkRoutes.ts:16`, `scripts/reflow-app-routes.ts:74`: a new route is invisible to links and to the reflow gate until someone types it in.
- **Gate switches in screens** — `isAppRouteEnabled(...)` in 50 files. A module that exists in a package still needs each screen to test its own id.
- **Crosstalk map** — `src/app/moduleCrosstalk.ts:45`; hand-read from the code, asserted by a render test, not derived.
- **Format registries** — `src/domain/importers/registry.ts:23`, `src/domain/exporters/registry.ts`: fixed arrays of format rows, each with a hand-written `exportPayload`.
- **Direct record reads** — `src/domain/syncAndExports/thermalCageCard.ts:230` and `src/domain/facilityBoard.ts:401` filter `snapshot.tasks` directly instead of asking the scheduler, so a plugin that owns its own task source has no seam to hand rows through.

A plugin could never reach, today: the route table, `MODULE_STATUS`, the deep-link allowlist, the
crosstalk map, or the two registries. It could reach the store only by importing `src/hooks/` — which
is exactly the layer a package must not import.

### How this round was measured, and what it did not cover

Commands: `rg` counts and site reads listed above, `find`/`wc -l` for the size table. Not run: a build,
the browser, the sweeps. Not covered by this round: boot and entry (layer 1 of the pass order), storage
migrations and quota paths, the prerender and chunk graph, and the screens' empty/loading/error states
— those are later rounds.

### Next round, at most five lines

1. Layer 1, boot and entry — cold boot, deep link, empty storage; `src/main.tsx`, `src/App.tsx`, `src/domain/bootEntryLocks.ts` (report only, never edit).
2. Findings 1 and 2 are fixed in this round (see the dated blocks above); nothing else was touched.
3. Finding 3 (ten lists per screen) is parked behind the alpha.3 tag as row `E7` of `docs/plans/handoff-v4-engine-extraction.yaml` — that order file was closed and deleted on main, so the row moved to the successor order instead of a new one.
4. Storage's three React imports (finding 4) stay open; they are the first cut before an engine package can load alone.
5. `isValidYmdIso` is still written twice (`src/domain/scheduler.ts:104`, `src/domain/breedingCalendar.ts:28`) — small, not fixed here.
