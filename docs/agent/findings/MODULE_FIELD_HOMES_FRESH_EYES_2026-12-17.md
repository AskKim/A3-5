SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# Module field homes fresh-eyes read — 2026-12-17

**Last-Edited Timestamp:** 2026-12-17

## PART 1 — FOR HUMANS

This is a read-only check of [`docs/agent/rules/MODULE_FIELD_HOMES.md`](../rules/MODULE_FIELD_HOMES.md)
on fresh `origin/main` `66056d1d8` (`66056d1d81420186f277761848eb07c9c794c796`). All 77 lines (60
non-blank) were read word for word. Every named path, module id, field home, commit, gate and claim was
checked against the tree and the pages it points to or overlaps: `HIDE_MODULE.md`,
`MODULES_AND_OVERLAPS.md`, `RULINGS_2026-12-13.md`, `docs/decisions/decisions.json`,
`DATA_DICTIONARY_2026-12-16.md`, and the source and tests named below. The read did not edit the source
page; no code or copy changed. The follow-up fix is recorded under **Fix status** below.

**Result: 11 breaks.**

**Fix status:** all 11 breaks fixed in commit `d7b466500` (2026-12-17); none left open.

| Line | What the page says | What the tree shows | Fix in one sentence |
| --- | --- | --- | --- |
| 5, 13 | "The rule, in Kim's words this morning" and "The four cases Kim ruled on today". | `RULINGS_2026-12-13.md:25-26` records the rule; `moduleHiderIds.ts:191-196` dates the rulings `Kim, 2026-12-13`; commit `18e46672d` is dated 2026-12-13; the page has no Last-Edited timestamp. On 2026-12-17, "this morning" and "today" are undated. | Date the ruling 2026-12-13 and add a Last-Edited line. |
| 16-18 | "Shows gets its own module — past shows, upcoming shows, and the link that puts show work into the task list." | `ShowsScreen.tsx` renders one `SpeciesShowsList` of all shows; there is no past/upcoming split and no task-list link or button in `ShowsScreen.tsx`, `SpeciesShowsList.tsx`, `SpeciesShowsHeader.tsx` or the hub shows block (`SpeciesHubBlocks.tsx:1184-1225`); the hub only counts upcoming shows (`SpeciesPulseStrip.tsx:128-138`). `ShowsScreen` has no `task` reference. | Name the actual Shows screen content (show list, entry form, remark cards, results) and drop the task-link and past/upcoming-split claims or mark them not built. |
| 17-18, 64-65 | "Hiding it must not remove the legs field from the animal." and "The gap is only entering and reading it on the animal, which is a screen job and not done here." | `AnimalEditorModal.tsx:325` sets `showsEnabled = isAppRouteEnabled('shows')`; lines 1419-1444 wrap `Show Legs Won` in `{showsEnabled && ...}` and line 1537 wraps `Grand Champion #`; with `shows` hidden (`moduleHiderIds.ts:191`) the editor field is absent (`animalEditor.deep.render.test.tsx:254-273` asserts it hides). `AnimalProfileView.tsx:823-825` still shows read-only `Show Legs / GC` (`animalProfileView.render.test.tsx:1025`). Entering and reading exist, but the editor field is gated on `shows`. | Say the profile readout stays and the editor field exists but is gated on `shows`; ungate the editor field so hiding `shows` does not remove the legs field. |
| 21-24 | "The button that goes nowhere becomes a stub module that owns that button." and "Done: ... owned by the hidden module `e-legs`, the same switch that owns the E-Legs screen". | `e-legs` is a real hidden module with its own `/e-legs/` route (`ELegsScreen.tsx`, `deepLinkRoutes.ts:24`, `moduleHiderIds.ts:196`); the old `leg-entry` stub was retired in `56b6e153e`; `MODULE_MOUNTED_PANELS['e-legs']` stubs only the `LegEntryButton` panel in the keeper build (`moduleHiderIds.ts:442-446`), and `HerdScreen.tsx:1583` wraps the button in `ModuleOwned moduleId="e-legs"`. | Say the button is owned by the hidden `e-legs` module (a stub module only when no real module exists), not that it becomes a stub module. |
| 30-32, 63-64 | "the legs count is already stored, once per show per animal, so no new field is needed" and "the total and the distinct judges are derived from those results. No new column..." | Three stored fields exist: `Animal.legsCount` (`animals.legs_count`, `sqliteSchema.ts:82`, `herdRecords.ts:64`), `ShowAnimalResult.legsEarned` (`shows.results_json`, `herdRecords.ts:347`), and `CareLog.showLegEarned` (`care_logs.show_leg_earned`, `sqliteSchema.ts:206`, `herdRecords.ts:289`). `computeAnimalShowSummary` uses `effectiveLegs = Math.max(finiteNonNegInt(animal.legsCount, 10_000), totalShowEventLegs, totalCareLogLegs)` (`showResults.ts:408-417`); decision `2026-12-16-seam-11-1-legs-owner-herd` (`decisions.json:1524`) makes `herd` the owner of the displayed count through `Animal.legsCount`, with the other two as source records. | Say the displayed count is stored in `Animal.legsCount`, sourced from show results and care logs, and `effectiveLegs` is the max; no new column is needed. |
| 60-62 | "A `ShowResult` carries `legsEarned: number` (0–20, `finiteNonNegInt` in `src/domain/showResults.ts`) and it belongs to one show, with a judge name and an optional certificate number." | No `ShowResult` type exists in `src`; the type is `ShowAnimalResult` (`herdRecords.ts:341-349`), where `judgeName?: string` (line 345) and `legCertificateNumber?: string` (line 349) are both optional; `legsEarned` is normalized 0-20 by `finiteNonNegInt(obj.legsEarned, 20)` (`showResults.ts:92,201`). | Name `ShowAnimalResult` and say the judge name and certificate number are optional. |
| 66 | "the E-Legs screen (`e-legs`, still active)". | `MODULE_STATUS['e-legs'] = 'hidden'` (`moduleHiderIds.ts:196`); the page's own table line 56 says hidden; `hiddenModuleFieldHomes.render.test.tsx:96` asserts hidden; `e-legs` has its own `/e-legs/` route since `56b6e153e` (`deepLinkRoutes.ts:24`). | Say `e-legs` is hidden (and has its own `/e-legs/` route), not active. |
| 53 | "Pedigree card print \| `AnimalEditorModal` \| `pedigree-cards` (hidden) \| homed \| already `isAppRouteEnabled('pedigree-cards')`". | `AnimalEditorModal.tsx:1236-1254` gates `AnimalEditorShowcasePanel` (`AnimalEditorSections.tsx:703`), the For-Sale Showcase panel with `Mark Available For Sale (Include in Breeder Showcase Catalog)` (`:741`), not a pedigree card print. `decisions.json:953` gives `pedigree-cards` the shareable card, breeder showcase/for-sale catalog and For Sale listing editor; standard pedigree print is `pedigree-print`, active (`moduleHiderIds.ts:144`). | Rename the row to the For-Sale Showcase panel (`AnimalEditorShowcasePanel`) or say `pedigree-cards` gates the for-sale showcase, not pedigree print. |
| 38-40 | "`ModuleOwned` ... renders `null` when the owning module is hidden". | `ModuleOwned.tsx:43,49` returns null only when `!isModulePanelOn(moduleId) && !previewHidden`; with `previewHiddenPanels` on (`ModuleBadgeInspector.tsx:123-174`), it renders children and tags the DOM while the module is hidden; `moduleOwned.render.test.tsx:43-62` asserts that exception. | Say it renders null when hidden unless the badge inspector's Preview hidden panels switch is on. |
| 41-42 | "`isAppRouteEnabled(id)` gates a door to a route." | It also gates route-less modules, panels and buttons: `AnimalEditorModal.tsx:1236` (`pedigree-cards`), `HerdScreen.tsx:1546` (`pedigree-cards`), `HerdScreen.tsx:1316` (`cages`), `SpeciesHubBlocks.tsx:501,1070` (`cages`), `SpeciesDashboardScreen.tsx:257,461,805` (`binder`, `qr-codes`, `genetics`), and `ImportExportHubScreen.tsx:364-576` (framework modules). `isModulePanelOn` is the panel helper (`moduleHiderIds.ts:728-733`). | Say it gates any module's doors and panels, not only routes. |
| 72-75 | "`hiddenModuleFieldHomes.render.test.tsx` — ... `shows` is hidden with its hub card". | The test only asserts `MODULE_STATUS.shows === 'hidden'` and `isAppRouteEnabled('shows') === false` (`hiddenModuleFieldHomes.render.test.tsx:86-91`); it does not render or assert the hub card. The hub card gate is `SpeciesHubBlocks.tsx:1184` (`if (!isAppRouteEnabled('shows')) return null;`); the separate `speciesDashboardShowsBlockModule.render.test.tsx:41-60` only tests the card when `shows` is on. | Say the test checks the switch and route, and point to `SpeciesHubBlocks.tsx:1184` for the card gate (or add a hub-off test). |

### Fix status — applied 2026-12-17

All 11 breaks are fixed in commit `d7b466500` (follow-up WO on fresh `origin/main` `224dd78e8`). Only
`docs/agent/rules/MODULE_FIELD_HOMES.md` and this findings page changed; no code, tests or other pages
changed.

| Break | Lines | Status | Fix commit and change |
| --- | --- | --- | --- |
| 1 | 5, 13 | Fixed | `d7b466500` — dated the ruling 2026-12-13 and added Last-Edited 2026-12-17. |
| 2 | 16-18 | Fixed | `d7b466500` — Shows now names the show list, entry form, remark cards and results; the past/upcoming split and task link are marked not built. |
| 3 | 17-18, 64-65 | Fixed | `d7b466500` — says the profile `Show Legs / GC` readout stays and the editor `Show Legs Won` field is still gated on `shows`. |
| 4 | 21-24 | Fixed | `d7b466500` — says a button is owned by a module, a stub module only when no real module exists; `e-legs` owns the button and its `/e-legs/` route. |
| 5 | 30-32, 63-64 | Fixed | `d7b466500` — says the displayed count is in `Animal.legsCount`, sourced from `ShowAnimalResult.legsEarned` and `CareLog.showLegEarned`; `effectiveLegs` is the max. |
| 6 | 60-62 | Fixed | `d7b466500` — names `ShowAnimalResult`; judge name and certificate number are optional; `legsEarned` is 0-20 via `finiteNonNegInt`. |
| 7 | 66 | Fixed | `d7b466500` — says `e-legs` is hidden and has its own `/e-legs/` route, not active. |
| 8 | 53 | Fixed | `d7b466500` — table row renamed to For-Sale Showcase panel (`AnimalEditorShowcasePanel`); notes standard pedigree print uses active `pedigree-print`. |
| 9 | 38-40 | Fixed | `d7b466500` — says `ModuleOwned` renders null when hidden unless Preview hidden panels is on; tags `data-module-owner` and `data-module-label` when it renders. |
| 10 | 41-42 | Fixed | `d7b466500` — says `isAppRouteEnabled` gates any module's doors and panels, not only routes. |
| 11 | 72-75 | Fixed | `d7b466500` — says the test checks hidden status and route; hub card gate is `SpeciesHubBlocks.tsx:1184`, not asserted by this test. |

**Left open: none.** The noted observations below stay notes, not breaks. Fix job checks on fresh
`origin/main` `224dd78e8`: `npm run audit:docs -- --check` exit 0 (4627 files scanned, 70 README(s), 0
finding(s)); `npm run verify:agent-doc-links` PASS (3391 Markdown links across 496 files and 216
fragments); `git diff --check` exit 0.

### What matched

- All named paths exist: `src/components/ModuleOwned.tsx`, `src/components/routes/index.tsx`,
  `src/domain/showResults.ts`, `src/components/__tests__/hiddenModuleFieldHomes.render.test.tsx` and
  `src/components/__tests__/moduleGating.render.test.tsx`.
- `ModuleOwned` tags `data-module-owner` and `data-module-label`; `summarizeDomOwnership` exists in
  `ModuleOwnershipInventory.tsx:40`; `withModuleBadge` tags the route DOM (`routes/index.tsx:55-66`);
  `isModulePanelOn` exists (`moduleHiderIds.ts:728-733`).
- Statuses match the page's table: `economics`, `genetics`, `pedigree-cards`, `shows` and `e-legs` are
  hidden; `tasks` is active (`moduleHiderIds.ts:179-196`); `pedigree-print` is active (`:144`).
- Acquisition cost: `AnimalEditorOwnershipFields` wraps the input in `ModuleOwned moduleId="economics"`
  (`AnimalEditorSections.tsx:467`); it sits in the "More details (optional) — ownership, cost, sale and
  cull" fold (`AnimalEditorModal.tsx:1191`); `verify-field-owners.ts:83-86` confirms no reachable screen
  reads it while economics is hidden.
- Genetics: `AnimalEditorModal.tsx:1488` wraps `AnimalEditorGeneticsSection` in
  `ModuleOwned moduleId="genetics"`.
- Shows hub card: `SpeciesHubBlocks.tsx:1184` returns null when `shows` is hidden; the counts are inside
  that block (`:1186-1225`); the route screen is stubbed by the build (`scripts/hidden-omission-plan.ts`).
- E-Legs: `HerdScreen.tsx:1583-1585` wraps `LegEntryButton` in `ModuleOwned moduleId="e-legs"`;
  `MODULE_MOUNTED_PANELS['e-legs']` stubs `LegEntryButton` (`moduleHiderIds.ts:442-446`); `ELegsScreen`
  owns route `e-legs`; `leg-entry` was retired in `56b6e153e` (the table's past-tense claim matches
  `05e4a3b15`).
- Tests: `hiddenModuleFieldHomes.render.test.tsx` covers the acquisition cost input, the shows status
  and route, the herd leg button and tasks; `moduleGating.render.test.tsx` checks the route-less
  `NON_ROUTE_MODULE_IDS` declaration; `moduleOwned.render.test.tsx` covers the preview-hidden exception;
  `animalEditor.deep.render.test.tsx` covers the Show Legs Won and Grand Champion # gating;
  `animalProfileView.render.test.tsx` keeps the legs readout; `herdRegistry.render.test.tsx` covers the
  E-Legs button.
- `RULINGS_2026-12-13.md:25-26` records the rule; `DATA_DICTIONARY_2026-12-16.md:55-64` records the
  three legs fields and SEAM-11-1; `decisions.json:1524` matches the owner decision.
- `npm run audit:docs -- --check`, `npm run verify:agent-doc-links` and `git diff --check` pass.

### Notes, not breaks

- `leg-entry` is retired in `56b6e153e`; `e-legs` owns the button now. `humanAttentionRegister.ts:472`
  still mentions the old `leg-entry` stub, outside this page.
- `RULINGS_2026-12-13.md` still says "Legs gets its own module" and names the `leg-entry` stub; the page
  and decision `2026-12-16-seam-11-1-legs-owner-herd` say legs stay a field and `e-legs` owns the
  button. The page follows the later decision; the older ruling is stale.
- `AnimalEditorModal.tsx:1537` also gates `Grand Champion #` on `showsEnabled`; the page mentions only
  the legs field.
- The test file header says "The first test failed before the fix" while commit `18e46672d` says "The
  first two fail on the old code"; the page's "two money cases" matches the commit message.
- The `NON_ROUTE_MODULE_IDS` comment in `moduleGating.render.test.tsx` says `healthReference` owns the
  E-Legs button; the assertion still matches the page's claim, but the comment is stale.
- The page has no SPDX header or Last-Edited timestamp; `audit:docs` passes.
- The audit heading says 2026-12-13 (this tree) though the page was edited 2026-12-15 and the tree has
  the 2026-12-16 legs-owner decision; the table statuses are current apart from the breaks above.

### Could not verify

- Whether the hub card printed show counts with `shows` off before `18e46672d`; the current tree gates
  it, and the old build was not re-run.
- Whether both money tests failed before the fix; the commit message says the first two failed, but the
  old code was not re-run here.

## PART 2 — FOR AI / DEVELOPERS

**Basis:** branch `work/module-field-homes-fresh-eyes-2026-12-17` from fresh `origin/main`
`66056d1d81420186f277761848eb07c9c794c796` (`66056d1d8`), clean tree. Subject:
`docs/agent/rules/MODULE_FIELD_HOMES.md`, 77 lines, 60 non-blank. Subject not edited by the read; only
this findings page and two README rows were added. The follow-up fix job on fresh `origin/main`
`224dd78e8` (`224dd78e83c6dbb75dfc5335a576efbdaa4d187e`) edited the source page in `d7b466500` and
recorded the fix status above; no code, tests or other pages changed.

### Commands run

| Command | Result |
| --- | --- |
| `npm run rules:load` | Exit 0; loaded `AGENTS.md`, `GEMINI.md`, `prompts/master_system_prompt.md` in that order and wrote the receipt. |
| `npm run plans:sync` | PASS at `66056d1d8`; one warning for the stale claim `workorder-android-sign-in-return`. |
| `npm run audit:docs -- --check` | Exit 0; 4627 files scanned, 70 README(s), 0 finding(s). |
| `npm run verify:agent-doc-links` | PASS; 3388 Markdown links across 496 files and 216 fragments. |
| `git diff --check` | Exit 0. |

### Line coverage

| Lines | Checked against | Outcome |
| --- | --- | --- |
| 1-4 | Title, PART 1 heading, other rule pages | Title fine; no SPDX header or Last-Edited timestamp (note). |
| 5-11 | `RULINGS_2026-12-13.md:25-26`, `moduleHiderIds.ts:191-196`, commit `18e46672d` | Rule and three homes match; "this morning" is undated (break 1). |
| 13-24 | `RULINGS_2026-12-13.md`, `ShowsScreen.tsx`, `SpeciesShowsList.tsx`, `SpeciesShowsHeader.tsx`, `SpeciesHubBlocks.tsx:1184-1225`, `AnimalEditorModal.tsx:325,1419-1444,1537`, `AnimalProfileView.tsx:823-825`, `ELegsScreen.tsx`, `deepLinkRoutes.ts:24`, `moduleHiderIds.ts:196,442-446`, `HerdScreen.tsx:1583` | Tasks and E-Legs ownership match; Shows content, legs-field gating and "stub module" wording are breaks 2-4. |
| 26-28 | `AnimalEditorSections.tsx:467`, `AnimalEditorModal.tsx:1191`, `verify-field-owners.ts:83-86` | Money example matches. |
| 30-32 | `sqliteSchema.ts:82,206`, `herdRecords.ts:64,289,347`, `showResults.ts:408-417`, `decisions.json:1524` | Three stored fields and `effectiveLegs` max; break 5. |
| 34-45 | `ModuleOwned.tsx:43,49`, `ModuleBadgeInspector.tsx:123-174`, `ModuleOwnershipInventory.tsx:40`, `routes/index.tsx:55-66`, `moduleHiderIds.ts:728-733`, `moduleOwned.render.test.tsx:43-62`, `isAppRouteEnabled` call sites | Mechanism mostly matches; preview-hidden exception and `isAppRouteEnabled` scope are breaks 9-10. |
| 47-56 | `moduleHiderIds.ts:144,179-196,442-446`, `AnimalEditorSections.tsx:467,703,741`, `AnimalEditorModal.tsx:1236-1254,1488`, `SpeciesHubBlocks.tsx:1184-1225`, `HerdScreen.tsx:1583`, `ELegsScreen.tsx`, `decisions.json:953` | Acquisition cost, genetics, shows hub card and E-Legs rows match; pedigree card print label is break 8. |
| 58-68 | `herdRecords.ts:341-349`, `showResults.ts:92,201,408-417`, `moduleHiderIds.ts:196`, `deepLinkRoutes.ts:24`, `AnimalEditorModal.tsx:1419-1444`, `AnimalProfileView.tsx:823-825` | `ShowResult` name, optional fields, stored count and `e-legs` status are breaks 3, 5, 6 and 7. |
| 70-77 | `hiddenModuleFieldHomes.render.test.tsx:86-91`, `SpeciesHubBlocks.tsx:1184`, `speciesDashboardShowsBlockModule.render.test.tsx:41-60`, `moduleGating.render.test.tsx` | Route-less check matches; hub-card test claim is break 11. |
