# HIDE-CAGES-1 — the Cages module ships hidden for V3

**Last-Edited Timestamp:** 2026-12-15

## PART 1 — FOR HUMANS

Kim's ruling of 2026-12-15 (10:37 and 10:46 CST): the Cages module goes into a module and is hidden
for V3. She found the cage surfaces on her iPhone in Safari on the dev build's Rabbit species hub
and Bench view.

Cages now has its own hideable, route-less module id, `cages`, and it ships `hidden`. It is on the
keep-off list beside wool, reports, feed and the rest.

While `cages` is off, a keeper sees:

- no Rabbit Cages & Pens block on the species hub — its header, board or list, add-location form,
  occupant chips, full-screen facility board, reorder handle and over-capacity alert are gone.
  `Upcoming Kindlings & Active Pairings` stays first and the Master Task List stays in place: the
  default block order in `src/domain/models/primitives.ts` was not changed, only the absent cage
  block is filtered out. The hub `Cages / Shows` pulse tile becomes `Shows` with the show count, and
  the task list subtitle drops `cage-side`;
- no Home over-capacity housing alert or `Inspect Cages` door;
- no stored cage location on the animal profile header or in the herd list rows, no `or cage` in
  the herd search phrase, and no cage-location search matches;
- no `Cage / Pen Location` field, label, suggestion list or capacity reading in the animal editor,
  and no over-capacity save confirmation. Editing a record that already has a stored cage location
  keeps that value unchanged on save;
- no Bench cage walk-through: no `Cage Walkthrough Queue`, `Row / Section` filter, unassigned chip,
  `Cage Move` focus, cage badge, `Cage / Pen Move` block, cage capacity warning or cage copy, and no
  cage select in Quick Add. Bench runs its `Animal Walkthrough Queue` lane over the same animals in
  name/tattoo order, ignores stored cage assignments, and commits `targetCageLocation: undefined`
  so the stored `cageLocation` is untouched;
- no cage words in shared doors and text: the Bench shortcut description, the litter outcome
  sentence, the species migration summary counts, the herd care-journal weight placeholder, and the
  hub task subtitle change or drop their cage wording.

Hiding is not deleting. Stored cage locations and cage records stay in the database, backups,
restores, CSV export/import and data-health repair: no schema change, no migration, no deletion.

The failing-first check is `src/components/__tests__/cagesHiddenModule.render.test.tsx`, beside the
existing module-hidability render checks. On the old tree it failed while `cages` was missing or
hidden: the hub rendered the Cages & Pens block, the profile showed the stored cage location, the
editor showed `Cage / Pen Location`, and Bench rendered its cage lane. It passes now, and also
checks that every surface returns when `cages` is switched on with a sandbox override.

## PART 2 — FOR AI / DEVELOPERS

### Module wiring

- `src/app/moduleHiderIds.ts`: added `'cages'` to `CONTENT_MODULE_IDS`, set
  `MODULE_STATUS.cages = 'hidden'` with Kim's HIDE-CAGES-1 ruling, and declared
  `MODULE_MOUNTED_PANELS.cages` stubbing `SpeciesCagesHeader`, `SpeciesCagesList`,
  `CageOccupantChips`, `CagesNewCageForm`, `FacilityPenBoard` and `AnimalEditorCageField`.
- `src/app/moduleCrosstalk.ts`: added `MODULE_TALKS_TO.cages = ['dashboard', 'herd', 'bench', 'breeding']`.
- `src/app/moduleChangelog.ts`: added the cages label and terms for the changelog note.
- `src/app/adminModuleReference.ts`: added the cages module reference row.
- `docs/agent/state/MODULE_KEEP_OFF.md`: added the `cages` keep-off row.
- `CHANGELOG.md`: regenerated with `npm run changelog:modules -- --write` (`cages` noted as not in
  this build).
- `KNOWLEDGE_BASE.md`: regenerated with `npm run knowledge:write`.
- `MODULES.md`: regenerated with `tsx scripts/list-modules.ts --write`.

### Visibility gates

- `SpeciesDashboardScreen.tsx`: `HUB_BLOCK_MODULE_IDS.cages = 'cages'`, so the hub block is filtered
  out while hidden without touching `DEFAULT_SPECIES_HUB_BLOCK_ORDER`.
- `SpeciesHubBlocks.tsx`: the cages branch guards on `isAppRouteEnabled('cages')`; the task subtitle
  changes its wording while hidden.
- `SpeciesAttentionAlerts.tsx`, `HomeSpeciesScreen.tsx`: the over-capacity alert (and its
  `Review Cages` / `Inspect Cages` doors) is gated on `isAppRouteEnabled('cages')`.
- `SpeciesPulseStrip.tsx`: the `Cages / Shows` tile reads `Shows` with the show count only while
  cages are hidden.
- `SpeciesDashboardOverlays.tsx`: the full-screen `FacilityPenBoard` overlay is gated on
  `isAppRouteEnabled('cages')`.
- `AnimalProfileView.tsx`, `HerdListCard.tsx`, `herdSelectors.ts`, `HerdScreen.tsx`: the stored cage
  location text, its list-card field and its search term/phrase are gated on
  `isAppRouteEnabled('cages')`.
- `AnimalEditorSpeciesFields.tsx` mounts the extracted `animalEditor/AnimalEditorCageField.tsx` only
  while `cages` is on (and changes its grid from four to three columns while hidden);
  `AnimalEditorModal.tsx` suppresses the live capacity warning and the over-capacity save
  confirmation while hidden. The save draft still writes the form's `cageLocation`, which starts
  from the stored record and is never changed while the field is hidden.
- `BenchScreen.tsx`: reads `isAppRouteEnabled('cages')`; hides `cage_move`, the section filter,
  unassigned chip, cage badges/labels, `Cage / Pen Move` block, capacity warning and cage copy;
  passes `ignoreCages: !cagesEnabled` to `buildBenchQueue`, `cages: []` to `BenchQuickAddModal`, and
  commits `targetCageLocation: undefined`.
- `src/domain/bench.ts`: `BenchFilterOptions.ignoreCages` ignores stored cage labels for section
  filtering, searching, sorting (name/tattoo order) and row cage fields while keeping the animals
  and their stored records.
- Shared words gated: `ShortcutsHelpDialog.tsx` (Bench description),
  `LitterOutcomeModal.tsx` (dam's cage clause), `SpeciesMigrationModal.tsx` (cage counts in the
  summary), `HerdCareJournal.tsx` (neutral weight placeholder).
- Untouched data paths: models, SQLite schema, CSV export/import (`src/domain/csvExport.ts`,
  `src/app/animalCsvConfig.ts`), backup/restore (`backupVault.ts`, parsing), `dataHealthCheck.ts`.

### Failing-first check

`src/components/__tests__/cagesHiddenModule.render.test.tsx` (12 tests, jsdom) renders the real
`SpeciesDashboardScreen`, `HerdScreen`, `AnimalEditorSpeciesFields` and `BenchScreen` with stored
cage assignments and a cage record in the snapshot, plus CSV export/import, the compressed vault
backup, data health/repair and the shortcuts dialog:

- hidden hub keeps Upcoming Kindlings & Active Pairings first and tasks in place with no cage block,
  reorder handle or over-capacity alert; active hub brings them back;
- hidden profile header and editor field drop the stored cage location; active brings them back;
- hidden herd list hides the stored cage label and cage search; active restores;
- hidden Bench shows `Animal Walkthrough Queue` with all animals, no cage words, commits weight with
  `targetCageLocation: undefined` and leaves the snapshot unchanged; active brings back the cage
  walkthrough, `Row / Section`, `Cage Move` and cage copy;
- CSV round trip keeps `Cage_Location` and `Hutch R-07`; vault backup restores `cages` and
  `cageLocation`; data-health check/repair leaves stored cages untouched;
- Bench shortcut wording drops cage words while hidden and returns when on.

Red first: on the ungated tree the new suite failed 7 of 11 tests (module status, hidden hub,
hidden profile, hidden editor field, hidden list/search, hidden Bench, active Bench restoration);
the 3 stored-data tests and the active restore test passed. Green after the gates, with a 12th
shortcut-wording test added.

Existing tests updated for the new hidden module: `benchScreenFlows.render.test.tsx`,
`speciesDashboardHub.render.test.tsx`, `speciesDashboardScreenFlows.render.test.tsx`,
`speciesDashboardCageAndShow.render.test.tsx`, `homeSpeciesScreenFlows.render.test.tsx`,
`componentsBindingBacklogResiduals.test.tsx`, `componentsScreenResiduals.test.tsx`,
`speciesPulseStrip.render.test.tsx`, `herdRegistry.render.test.tsx`,
`herdScreenBulkAndFilters.render.test.tsx`, `reportsJournalBench.render.test.tsx`,
`animalEditor.deep.render.test.tsx`, `moduleGating.render.test.tsx` and
`src/app/__tests__/hiddenOmissionPlan.test.ts`.

### Checks run

- Red first: `src/components/__tests__/cagesHiddenModule.render.test.tsx` failed 7 of 11 tests on
  the ungated tree; green after the gates, 12 of 12 passed.
- New suite plus touched suites after merging `origin/main` `859caf0e3`: 17 files, 421 tests
  passed (the 15 HIDE-CAGES files plus the new growth and crossbreed hidden suites).
- `npx tsc --noEmit`: exit 0.
- `npm run verify:gates`: PASS (all 56 gates).
- `npm run build`: exit 0; PWA precache 127 entries / 4302.75 KiB; the six Cages panels are stubbed
  in `dist/hidden-omitted.json`.
- `npm run verify:chunks`: PASS — 107 chunks, 616 static edges, 0 cycles, largest code chunk
  368 KiB, boot 25 chunks / 1201 KiB; non-failing notices only for the boot allowlist and hidden
  set changing with 29 hidden modules. No budget or allowlist was touched.
- `npm run verify:hidden-omission`: PASS — 16 hidden screens absent (127/132 precache entries,
  107/112 chunks); route-less `cages` is named in the generic hidden-content-module notice and its
  panels are in `dist/hidden-omitted.json`.
- `npm run verify:hidden-boot`: PASS — boot 25 chunks / 1201 KiB, 33 hidden.
- Hidden-doors gate: no gate with that name exists in the repo; the module-owned doors and words are
  covered by the new render suite and `verify:module-hidability` inside `verify:gates`.
- Browser look: hidden on the keeper build at 390 × 844 and 1280 × 900 with the sample Rabbit herd:
  the hub showed `Upcoming Kindlings & Active Pairings` first and `Rabbit Master Task List` second,
  no Cages & Pens block or cage word, and Bench showed `Bench Queue: 11 animals` with the
  `Animal Walkthrough Queue (11)`, no cage filter or cage walkthrough words, and no console errors.
  The animal profile and editor at 390 × 844 showed no stored cage location or
  `Cage / Pen Location` field. With the sandbox override `cages: active` on the dev server (which
  ships all panels), at 390 × 844 and 1280 × 900 the hub restored `Rabbit Cages & Pens` as block 3
  while pairings stayed first, Bench restored `Cage Walkthrough Queue`, `Row / Section` and
  `Cage Move`, and the profile header and editor restored the stored `Hutch R-04` value.

### Files touched

- `src/app/moduleHiderIds.ts`, `src/app/moduleChangelog.ts`, `src/app/moduleCrosstalk.ts`,
  `src/app/adminModuleReference.ts`
- `src/components/SpeciesDashboardScreen.tsx`, `src/components/SpeciesHubBlocks.tsx`,
  `src/components/speciesDashboard/SpeciesAttentionAlerts.tsx`,
  `src/components/speciesDashboard/SpeciesDashboardOverlays.tsx`,
  `src/components/speciesDashboard/SpeciesPulseStrip.tsx`, `src/components/HomeSpeciesScreen.tsx`,
  `src/components/herd/AnimalProfileView.tsx`, `src/components/herd/HerdListCard.tsx`,
  `src/components/herd/herdSelectors.ts`, `src/components/herd/HerdCareJournal.tsx`,
  `src/components/HerdScreen.tsx`, `src/components/animalEditor/AnimalEditorSpeciesFields.tsx`,
  `src/components/animalEditor/AnimalEditorCageField.tsx` (new),
  `src/components/AnimalEditorModal.tsx`, `src/components/BenchScreen.tsx`,
  `src/components/ShortcutsHelpDialog.tsx`, `src/components/breeding/LitterOutcomeModal.tsx`,
  `src/components/SpeciesMigrationModal.tsx`, `src/domain/bench.ts`
- Tests: `src/components/__tests__/cagesHiddenModule.render.test.tsx` (new),
  `src/components/__tests__/benchScreenFlows.render.test.tsx`,
  `src/components/__tests__/speciesDashboardHub.render.test.tsx`,
  `src/components/__tests__/speciesDashboardScreenFlows.render.test.tsx`,
  `src/components/__tests__/speciesDashboardCageAndShow.render.test.tsx`,
  `src/components/__tests__/homeSpeciesScreenFlows.render.test.tsx`,
  `src/components/__tests__/componentsBindingBacklogResiduals.test.tsx`,
  `src/components/__tests__/componentsScreenResiduals.test.tsx`,
  `src/components/__tests__/speciesPulseStrip.render.test.tsx`,
  `src/components/__tests__/herdRegistry.render.test.tsx`,
  `src/components/__tests__/herdScreenBulkAndFilters.render.test.tsx`,
  `src/components/__tests__/reportsJournalBench.render.test.tsx`,
  `src/components/__tests__/animalEditor.deep.render.test.tsx`,
  `src/components/__tests__/moduleGating.render.test.tsx`,
  `src/app/__tests__/hiddenOmissionPlan.test.ts`
- Docs/generated: `docs/agent/state/MODULE_KEEP_OFF.md`, `docs/agent/state/hide-cages-1.md`,
  `docs/README.md`, `src/components/README.md`, `MODULES.md`, `CHANGELOG.md`,
  `KNOWLEDGE_BASE.md`, `docs/agent/rules/AGENT_READING_MAP.md`

### Left alone

`DEFAULT_SPECIES_HUB_BLOCK_ORDER`, the data models and SQLite schema, CSV export/import
(`src/domain/csvExport.ts`, `src/app/animalCsvConfig.ts`), backup/restore, `dataHealthCheck.ts`,
other modules, gates and budgets.

### Next exact step

Commit this tree, land it through `npm run land`, confirm the merge commit on `origin/main`, then
remove the scratch logs and clear the browser test workspace.
