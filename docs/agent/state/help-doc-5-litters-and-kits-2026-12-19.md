SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# State page — help doc 5: Litters and Kits (2026-12-19)

**Last-Edited Timestamp:** 2026-12-19

## PART 1 — FOR HUMANS

This is the fifth drafted keeper help doc, **Litters and Kits**, requested by Bea on 2026-12-19
07:31 CST. It follows `Breeding and Kindling`, which already covers logging the kindling and the
first kit records. The code supports this topic next: the species hub now has a weaning tray on
the `Wean Kits` chore, kit records live as herd animals with lineage links, and the Herd `Age`
list separates Adults, Juniors and Kits. No more urgent untaught keeper flow showed up in code.

The doc lives in the same place as docs 1 to 4: the documentation module data
(`KEEPER_HELP_DOCS` in `src/components/HelpDocumentationModal.tsx`). The documentation module still
ships hidden, the modal still shows its honest "still being written" notice and no guide content,
and there is still no doc list. No app screen changed.

The doc covers:

- **Where a litter lives** — a litter is not a separate record; it sits on the pairing in
  `Breeding Record` with the kindling date, counts, weaning date and notes; the ledger row shows
  `Kindled`, the dates, saved counts and `N kits in the herd`; the species hub shows it under
  `Upcoming Kindlings & Active Pairings`; the doe's record has a `Breeding` section; reopen through
  `Log Kindling / Counts`; a second litter of the same pair is told apart by kindling date.
- **Find the kits** — open `Herd`; the `Age` list opens on `Adults (n)` and a new kit is hidden
  until you pick `Kits (n)` or `Juniors (n)`; kit row example `Doe · New Zealand Red · Kit`; the
  kit record shows `Birth Date`, `Kit` in the ID line, `Direct Lineage` with `Sire (Buck)` and
  `Dam (Doe)` links, and `Memo Pad` note `Auto-registered from Atlas × Briar litter.`; the dam and
  sire records list `Recorded Kits (<n>):`; Sire and Dam lists leave out Kits, Juniors, young
  animals and retired animals.
- **Finish a kit record** — a new kit is a quick placeholder with the kindling date as `Birth
  Date`, the dam's breed and variety when set, else the sire's; open the kit and press `Edit`;
  change name, ID, sex, breed, variety or `Herd Status`; `Save Rabbit` checks duplicate IDs for
  the same sex and species; `Herd Status` starts on `Kit`; the app changes `Kit` to `Junior` on
  the next load after the species junior age (Rabbit 6 months, set in the species editor as
  `Junior Age (Months, opt.)`) and adds the `Became Junior automatically` Memo Pad line;
  `Delete Animal` asks first, offers `Archive it (recommended)` before `Delete anyway`, and keeps
  a marker on breeding history.
- **Weaning** — a date and count on the litter, not a separate animal record and not a kit status
  change; two doors: `Log Kindling / Counts` with `Status` `Weaned`, `Weaned (kits)`,
  `Weaning Date` and the before-kindling refusal, or species hub `Tasks` tab (`Rabbit Master Task
  List`) `Wean Kits` chore `Record Weaning` tray with date, count helper, `Save` and
  `Saved N weaned for Briar.`; `Add weaned kits to the herd` when the count is above the kit
  records; lowering a count does not remove kits.

### Where each claim comes from

| Doc part | Comes from code and state pages |
| --- | --- |
| Litter sits on the pairing; counts, dates, notes; ledger row | `src/domain/models/breeding.ts` (`BreedingRecord`: `actualBirthDateIso`, `liveCount`, `stillbornCount`, `fosteredCount`, `weanedCount`, `weaningDateIso`); `src/components/breeding/BreedingLedgerSection.tsx` ledger title and row dates/counts; `src/components/herd/AnimalProfileView.tsx` doe `Breeding` section; `src/components/breeding/PairingLoggerSection.tsx` `Log Kindling / Counts`. |
| Species hub litter line; second litter by date | `src/components/speciesDashboard/SpeciesBreedingsBlock.tsx` `Upcoming Kindlings & Active Pairings`, `Kindling: ...`, live count and kits-in-herd line; `src/domain/animalConflicts.ts` `listBreedingLitterKits` comment and date matching. |
| Herd `Age` list, defaults and kit row | `src/components/herd/herdSelectors.ts` `HERD_AGE_BRACKETS`, `resolveHerdAgeGroup`; `src/components/HerdScreen.tsx` `ageFilter` default `HERD_AGE_BRACKETS[0].key` and `Age` select; `src/components/__tests__/herdScreenBulkAndFilters.render.test.tsx` (default `Adults`, choices `Adults`, `Juniors`, `Kits`); herd row subtitle uses sex, breed/variety and status. |
| Kit record header, lineage, note, parent kit list, parent-list omission | `src/components/herd/AnimalProfileView.tsx` `Birth Date`, `Kit`, `Direct Lineage`, `Sire (...)`/`Dam (...)`, missing-parent sentence, `Recorded Kits (<n>):`, `Memo Pad:`; `src/domain/animalConflicts.ts` `buildLitterNotes`; `src/components/breeding/useBreedingBindings.tsx` `isParentCandidate` (not Retired, not `isAnimalNonAdult`, archived optional). |
| New kit defaults; editable fields; duplicate check; save button | `src/domain/animalConflicts.ts` `planLitterKitRecords` (birth date, dam then sire breed/variety, placeholder rows); `src/components/AnimalEditorSections.tsx` fields; `src/components/AnimalEditorModal.tsx` `Herd Status` options, duplicate ID check and `Save ${speciesProfile.name}`; `src/components/__tests__/animalEditorModal.render.test.tsx`. |
| Junior age, auto-promotion and Memo Pad line | `src/domain/models/helpers.ts` `juniorAgeMonthsForSpecies`, `promoteAgedKits`, note `Became Junior automatically (past the ...-month junior age).`; `src/hooks/workspaceStore/useStartupHydration.ts` runs `promoteAgedKits` at load; `src/domain/models/speciesPresets.ts` Rabbit `juniorAgeMonths: 6`; `src/components/SpeciesEditorModal.tsx` `Junior Age (Months, opt.)`. |
| Delete warning | `src/components/animalEditor/DeleteAnimalDialog.tsx` `Delete Animal`, `Keep it`, `Archive it (recommended)`, `Delete anyway`, marker sentence. |
| Weaning doors, tray copy and toast | `src/components/breeding/LitterOutcomeModal.tsx` `Status`, `Weaned (kits)`, `Weaning Date`, `Save Outcome`; `src/domain/models/breedingDateRules.ts` `Weaning cannot come before the kindling date.`; `src/components/SpeciesHubBlocks.tsx` species hub `Tasks` block and `SpeciesHubBlocks` task tray wiring; `src/components/SpeciesDashboardScreen.tsx` `Tasks` tab; `src/components/speciesDashboard/TaskCheckoffTray.tsx` `Record Weaning`, `WeaningTray` labels/helper and `Saved N weaned for ...`; `src/hooks/workspaceStore/useBreeding.ts` weaning outcome updates count/date/status only. |
| `Add weaned kits to the herd` and lower-count rule | `src/components/breeding/BreedingLedgerSection.tsx` `Add weaned kits to the herd` and `Added N weaned kits to the herd.`; `src/hooks/workspaceStore/useBreeding.ts` `addWeanedKitsToHerd` and `updateBreedingOutcomeAction` (keeps existing kits). |

### Fresh main and checks

The branch started on fresh `origin/main` `766fc1625` (fetched and fast-forwarded before edits).
Focused tests: `npx vitest run src/components/__tests__/HelpDocumentationModal.test.tsx
src/components/__tests__/shellModals.render.test.tsx src/app/__tests__/hiddenOmissionPlan.test.ts`
→ 3 files / 53 tests passed. `npx tsc --noEmit` exit 0. `npm run verify:gates`,
`npm run audit:docs -- --check`, `npm run verify:readmes`, `npm run verify:wire`,
`npm run verify:wire-index`, `npm run verify:landing-tree` and `git diff --check` — results are in
the landing hand-off and the wire entry. No gate, ceiling, budget, `release.yml`, live deploy,
master prompt or app screen changed.

### Open cases noted

- **Hidden modules.** `genetics`, `economics`, `growth`, `reports` and `cages` are `HIDDEN` in
  `src/app/moduleHiderIds.ts`. The doc does not mention Wright COI or Punnett panels, stud or
  service fees, litter weight-gain milestones, the Growth & Survival Lab, weight reports or
  cage/pen sentences. The ledger still prints a `COI` figure; the doc does not explain it.
- **The Herd Age list opens on Adults.** `HerdScreen` starts `ageFilter` on `Adults`, so a keeper
  who kindles and opens Herd sees no new kits until they pick `Kits (n)` in the `Age` list. The doc
  says this in plain words. If a later job changes the default, update the doc sentence and test.
- **Weaning does not create or promote kit records.** Both weaning doors update the pairing's
  count, date and status and mark the task done. They never add kit animals and never change a
  kit's `Herd Status`. Missing kit records are added only through `Add weaned kits to the herd`.
  The doc says so.
- **Birth-date edits can drop a kit from the litter match.** `listBreedingLitterKits` finds kits
  by parents, litter note and the kindling date. If a keeper edits a kit's birth date to another
  day, reopening `Log Kindling / Counts` no longer sees that kit and can create a new placeholder
  for it. The doc lists the fields a keeper can change and does not suggest changing a birth date.
- **Pairing name order differs.** The kit note uses `Auto-registered from Atlas × Briar litter.`
  (sire × dam, `buildLitterNotes`), while the ledger row and hub use `Briar × Atlas` (dam × sire,
  `formatPairingLabel`). The doc quotes each place as it appears.
- **Stillborn stay counts for Rabbit.** Rabbit has `recordStillbornOffspring: false`; stillborn
  kits stay a count on the litter. The doc does not promise kit records for stillborn kits.
- **Guides screen and doc display** — still not built; the modal keeps its notice and never
  renders `KEEPER_HELP_DOCS`; `documentation` is still `HIDDEN`.

## PART 2 — FOR AI / DEVELOPERS

- **Code:** `src/components/HelpDocumentationModal.tsx` adds a fifth frozen entry to
  `KEEPER_HELP_DOCS`: `id: 'litters-and-kits'`, `title: 'Litters and Kits'`, Markdown body
  starting `# Litters and Kits`. The modal component, `DOCS_SECTION_NOTICE` and the hidden module
  switches are unchanged.
- **Tests:** `src/components/__tests__/HelpDocumentationModal.test.tsx` adds `keeps the litters
  and kits doc in the module data with all its sections`, pins the five doc ids in order, the
  title, first heading, all four section headings, the `Adults` default line, litter note,
  `Recorded Kits`, `Junior Age`, auto-Junior line, `Delete Animal`, weaning tray helper,
  `Saved N weaned for Briar.`, `Add weaned kits to the herd` and the no-status-change line.
- **README rows:** `src/components/README.md` row for `HelpDocumentationModal.tsx`; new state page
  rows in `docs/README.md` and `docs/agent/README.md`.
- **Wire:** one `chats` entry via `npm run wire:append` with `docs/agent/team/wire/INDEX.md`
  regenerated.
- **Not changed:** app screens, modal copy, module hider switches, gates, ceilings, bundle budget,
  `release.yml`, live deploy, master prompt, boot-locked files (`src/main.tsx`, `src/App.tsx`,
  `index.html`) and `AskKim/Pedigree`. `KNOWLEDGE_BASE.md` refreshed by the repo hook and
  `knowledge:write`.
