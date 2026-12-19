SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# State page — help doc 3: Weights and Weigh-ins (2026-12-19)

**Last-Edited Timestamp:** 2026-12-19

## PART 1 — FOR HUMANS

This is the third drafted keeper help doc, **Weights and Weigh-ins**, requested by Bea on
2026-12-19 06:39 CST. It follows `Active, Archived, and Retired` and `Backups, Restore and
Snapshots` in the helper order a real keeper meets the app: after learning the animal states and
how to keep a copy, the next thing a keeper does is weigh an animal. This one is picked next
because:

- weighing is a frequent task and it is easy to enter the wrong unit or misread a dot;
- the app has more than one weight door (Add/Edit, `Log Weight / Care`, Bench, spreadsheet import)
  and the doc can say where each weight lands;
- the unit entry rules changed on 2026-12-18 with `WEIGHT-UNITS-ENTRY-1`, so the help text should
  match the current boxes.

The doc lives in the same place as docs 1 and 2: the documentation module data
(`KEEPER_HELP_DOCS` in `src/components/HelpDocumentationModal.tsx`). The documentation module still
ships hidden, the modal still shows its honest "still being written" notice and no guide content,
and there is still no doc list. No app screen changed.

The doc covers:

- **Where a weight lives** — one current weight on the animal (shown on the herd row and the animal
  page, or `Unweighed` when empty) and dated `Weights & Care Journal` entries; Add/Edit weight sets
  the current weight only; `Log Weight / Care` adds a journal entry and also sets the current
  weight; a spreadsheet weight lands as the current weight and adds no journal entry.
- **Pick the unit** — Settings → `2. Species & Pedigree Standards` → `Default Weight Display Unit. A
  species can set its own unit.` with `Pounds & Oz`, `Pounds # Oz (7#6)`, `Decimal Pounds`,
  `Kilograms (Metric)` and `Grams (Metric)`; the species editor's `Species Weight Unit Override`
  with `Use main setting`; the unit list on Add/Edit and its species-default remember; changing the
  unit re-displays the weight without changing the stored weight.
- **Type a weight** — one example row per unit; named unit words are read as written; `10#5` means
  10 lb 5 oz; a bare number uses the chosen unit; a dot in the pound-ounce units is pounds.ounces
  (`10.5` is 10 lb 5 oz, not 10.5 pounds) and a dot in Decimal Pounds is decimal pounds; ounces 16
  or more show `Ounces must be 15 or less. Use 11.0.` (or `Use 11#0.` for `10#20`).
- **Log a weigh-in** — open Herd → animal → `Weights & Care Journal (<n> entries)` → `Log Weight /
  Care`; keep `Weight Check`; date starts today and the date box offers no date before birth or
  after today; `Short summary` and `Optional notes` are optional; `Save Entry` shows `Weight Check
  logged.` and the new number becomes the current weight.
- **Refusals and delete** — a weigh-in with no readable weight shows `Type a weight in ... (for
  example ...). Nothing saved.` and keeps every typed entry (the default-unit sentence is quoted in
  the doc); deleting an entry asks first and does not change the current weight.
- **The weight chart** — appears with two or more journal entries that carry a weight, reads them
  in date order, and shows `Start: <weight> (<date>)` and `Latest: <weight> (<date>)`; Add/Edit and
  spreadsheet weights do not add a point.
- **Bench** — `Bench` from Herd, `Current: <weight>`, `Same Wt`, the `Will save: ... (<n> g)` line,
  `Save & Next Cage` / `Save & Next Animal` / `Save Entry`, and a `Weight Check` entry named
  `Bench Weight Check`.

### Where each claim comes from

| Doc part | Comes from code and state pages |
| --- | --- |
| Current weight shows on the herd row and animal page; `Unweighed` when 0 | `src/components/herd/HerdListCard.tsx` (row `formatWeight(a.weightGrams, effectiveWeightUnit)`); `src/components/herd/AnimalProfileView.tsx` (Weight fact); `src/domain/models/helpers.ts` `formatWeight` returns `Unweighed` for 0 or less. |
| Add/Edit sets current weight only, no journal entry | `src/components/AnimalEditorModal.tsx` `executeSave` sends `weightGrams: parseWeightInputToGrams(weightInput, weightUnit)` through `onSave`; no care-log write happens there. `src/components/animalEditor/useAnimalEditorForm.ts` starts the box from `initialAnimal?.weightGrams`. |
| `Log Weight / Care` adds a journal entry and sets current weight | `src/components/herd/HerdCareJournal.tsx` (heading, form, save, refusal); `src/components/HerdScreen.tsx` `submitCareLog`; `src/hooks/workspaceStore/useCareLogActions.ts` `addCareLogAction` writes the log, sets `animal.weightGrams` when `draft.weightGrams > 0`, and notifies `${draft.type} logged.`. |
| Spreadsheet weight lands on the animal only | `src/domain/importers/importerTypes.ts` `ImportCommitSummary.weightCount` comment ("A spreadsheet's Weight column becomes animal.weightGrams and adds no care entry"); `src/domain/importers/csvPedigreeImporter.ts`; `docs/agent/findings/NEW_KEEPER_FIRST_TEN_MINUTES_2026-12-17.md` findings 4 and 12. |
| Unit settings, species override and Add/Edit unit list | `src/components/settings-sync/SpeciesStandardsSection.tsx` (`Default Weight Display Unit. A species can set its own unit.`, Imperial and Metric groups); `src/components/SpeciesEditorModal.tsx` (`Species Weight Unit Override`, `Use main setting`); `src/domain/models/primitives.ts` `WEIGHT_UNIT_OPTIONS`; `src/domain/models/helpers.ts` `resolveSpeciesWeightUnit`; `src/components/AnimalEditorModal.tsx` unit list, conversion on change, and `onRememberWeightUnit` after save; `src/components/herd/HerdOverlays.tsx` passes `saveSpeciesProfile` with the chosen `preferredUnit`. |
| Typed weight rules and ounces-16 sentence | `src/domain/models/weightInput.ts` `parseWeightInputToGrams`, `getWeightInputMeta`, `getWeightInputError`; `src/engine/primitives/weightUnits.ts` (whole grams, one conversion source); `src/components/__tests__/animalEditorModal.render.test.tsx` and `src/components/__tests__/herdScreenResiduals.render.test.tsx` (`WEIGHT-UNITS-ENTRY-1` and care-journal cases); `docs/agent/state/weight-units-entry-1-2026-12-18.md`. |
| Weigh-in form labels, date box and refusal sentence | `src/components/herd/HerdCareJournal.tsx` (entry type select, `Entry date` with `min={birthDateIso}` and `max={todayDateIso()}`, `Weight` box, placeholder, preview line, `Type a weight in ... Nothing saved.`, `Save Entry`); `src/components/__tests__/herdScreenResiduals.render.test.tsx` pins the grams refusal sentence and the `#` entry. |
| Delete entry asks first, keeps current weight | `src/components/herd/HerdCareJournal.tsx` pending-delete row (`Yes, delete`, `Keep`); `src/hooks/workspaceStore/useCareLogActions.ts` `deleteCareLogAction` deletes only the care log and does not change the animal. |
| Weight chart | `src/components/HerdScreen.tsx` `weightPoints` (journal logs with `weightGrams > 0`, sorted by `dateIso`); `src/components/herd/HerdCareJournal.tsx` renders it at two or more points; `src/components/herd/WeightTrendSvg.tsx` (`Start:` and `Latest:` text and SVG label). |
| Bench weight entry and sentences | `src/components/BenchScreen.tsx` Weight block (`Current:`, `Same Wt`, `Will save:`, buttons, save notices); `src/domain/bench.ts` `buildBenchCommitPlan` creates a `Weight Check` titled `Bench Weight Check` and updates the animal weight; `src/hooks/workspaceStore/useCareLogActions.ts` `commitBenchEntryAction`. |

### Fresh main and checks

The branch started on fresh `origin/main` `4db37b0f5` (fetched and fast-forwarded from the doc 2
branch before edits). Focused tests: `npx vitest run
src/components/__tests__/HelpDocumentationModal.test.tsx
src/components/__tests__/shellModals.render.test.tsx
src/app/__tests__/hiddenOmissionPlan.test.ts` → 3 files / 51 tests passed. `npx tsc --noEmit` exit 0.
`npm run verify:gates`, `npm run audit:docs -- --check`, `npm run verify:readmes`,
`npm run verify:wire`, `npm run verify:wire-index`, `npm run verify:landing-tree` and
`git diff --check` — results are in the landing hand-off and the wire entry. No gate, ceiling,
budget, `release.yml`, live deploy, master prompt or app screen changed.

### Open cases noted

- **Hidden growth and reports.** `growth` and `reports` are `HIDDEN` in
  `src/app/moduleHiderIds.ts`; the doc does not mention the `Growth Chart` button, the Growth &
  Survival screen or the weight reports. The `Show / Leg` care type is hidden with `shows`; the doc
  says to keep `Weight Check` and does not list every care type.
- **No unit picker inside `Log Weight / Care`.** The form uses the species unit and has no unit
  list of its own; the doc says the box uses the species unit and tells the keeper where the unit
  is changed instead of claiming a picker exists there.
- **Pre-birth weigh-in is a browser date-box limit, not a store check.** `Entry date` has
  `min={activeAnimal.birthDateIso}` and `max={todayDateIso()}`; `addCareLogAction` does not add its
  own date check. Imported files with a weigh-in before birth (fixtures `05` and `15`) are reported
  by the data health check (`CARE_LOG_BEFORE_BIRTH`), not refused by the import. The doc says only
  what the date box offers and does not claim the app refuses a pre-birth date.
- **Guides screen and doc display** — still not built; the modal keeps its notice and never renders
  `KEEPER_HELP_DOCS`; `documentation` is still `HIDDEN` in `src/app/moduleHiderIds.ts` and stubbed
  out in the keeper build.
- **Doc 2 snapshot wording** — still recorded as open on its own state page; this job did not touch
  it.

## PART 2 — FOR AI / DEVELOPERS

- **Code:** `src/components/HelpDocumentationModal.tsx` adds a third frozen entry to
  `KEEPER_HELP_DOCS`: `id: 'weights-and-weigh-ins'`, `title: 'Weights and Weigh-ins'`, Markdown body
  starting `# Weights and Weigh-ins`. The modal component, `DOCS_SECTION_NOTICE` and the hidden
  module switches are unchanged.
- **Tests:** `src/components/__tests__/HelpDocumentationModal.test.tsx` adds
  `keeps the weights and weigh-ins doc in the module data`, pins the three doc ids in order, the
  title, first heading line, the current-weight and journal split, unit settings and override,
  dot-form rule, ounces-16 message, refusal sentence, delete rule, chart rule and Bench entry name.
  The backups test's id list now expects all three ids.
- **README rows:** `src/components/README.md` row for `HelpDocumentationModal.tsx`; new state page
  rows in `docs/README.md` and `docs/agent/README.md`.
- **Wire:** one `chats` entry via `npm run wire:append` with `docs/agent/team/wire/INDEX.md`
  regenerated.
- **Not changed:** app screens, modal copy, module hider switches, gates, ceilings, bundle budget,
  `release.yml`, live deploy, master prompt, boot-locked files (`src/main.tsx`, `src/App.tsx`,
  `index.html`) and `AskKim/Pedigree`. `KNOWLEDGE_BASE.md` refreshed by the repo hook and
  `knowledge:write`.
