SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# State page — help doc 4: Breeding and Kindling (2026-12-19)

**Last-Edited Timestamp:** 2026-12-19

## PART 1 — FOR HUMANS

This is the fourth drafted keeper help doc, **Breeding and Kindling**, requested by Bea on
2026-12-19 07:06 CST. It follows `Active, Archived, and Retired`, `Backups, Restore and
Snapshots` and `Weights and Weigh-ins` in the helper order a real keeper meets the app. After
learning the animal states, how to keep a copy and how to weigh an animal, the next step with a
bred doe is to record the mating, know the due date and record the litter when it arrives.

**Why this doc and not Litters and Kits:** Breeding and Kindling covers the whole path a new
keeper needs next: start a pairing, see the due date, then log the kindling and the kits that
join the herd. Litters and Kits is a smaller slice inside that path. It can come later for kit
records, weaning and growth once this base doc exists.

The doc lives in the same place as docs 1 to 3: the documentation module data
(`KEEPER_HELP_DOCS` in `src/components/HelpDocumentationModal.tsx`). The documentation module still
ships hidden, the modal still shows its honest "still being written" notice and no guide content,
and there is still no doc list. No app screen changed.

The doc covers:

- **Start a breeding** — open `Breeding Record` from the menu or press `Start a breeding` on the
  doe’s record; pick Sire (Buck) and Dam (Doe); the lists leave out retired and young animals and
  show archived parents under `Include Archived (<n>)`; `Or type new` adds a parent as
  `Needs Attention`; `Breeding Date` starts today; `Initial Status` starts on
  `Bred Today / Confirmed Fall-Offs` with `Planned Pairing` and `Palpated / Confirmed Pregnant`
  as the other choices; `Breeding notes` is optional; the auto-cascade box is ticked and lists the
  six Rabbit chores and dates; `Log Rabbit Breeding` says `Logged Atlas × Briar and cascaded 6
  tasks.` or `Logged Atlas × Briar.`
- **The due date** — breeding date plus species gestation days (Rabbit 31), with a per-breed
  schedule override when one exists; the four places the date shows (ledger row, species hub
  `Upcoming Kindlings & Active Pairings`, the doe’s `Breeding` section, and `Tasks`); editing a
  pairing from the hub row or `Edit`, `Save Pairing Changes`, the `Updated Atlas × Briar.` toast
  and linked chores moving with the new date.
- **Log the kindling** — open `Log Kindling / Counts` on the ledger row; `Update Kindling:
  Briar × Atlas`; `Status` starts on `Kindled`; `Actual Kindling Date` starts blank and fills
  today when `Status` changes to `Kindled` or `Weaned` with a blank date; the four counts and
  optional `Weaning Date`; the five date refusal sentences; the more-than-7-days warning; optional
  folded `Ultrasound Confirmation (Optional)`; the `Add these kits to the herd as animals` box,
  survivor count and 16-row cap; `Review Kit Names, IDs & Sex` placeholder rows; the duplicate-ID
  alert and `override`; unticking the box; the zero-kit confirmation; the save toast with created
  or updated records and the post-birth task shift; the new kit as `Kit` on the kindling date and
  `Junior` at 6 months for Rabbit.
- **After kindling** — reopening keeps existing kits (`Keep these kits in the herd as animals`,
  update and add lines, `kept, nothing deleted`) and updates them instead of making a second set;
  lowering counts does not remove kits; `Add weaned kits to the herd` when `Weaned` is above the
  kits in the herd; `Missed` warning and cleanup; delete pairing confirmation, toast and that kits
  already in the herd stay.

### Where each claim comes from

| Doc part | Comes from code and state pages |
| --- | --- |
| Menu name `Breeding Record`; `Start a breeding` on the doe’s record preselects her as Dam | `src/components/PrimaryNav.tsx` and `src/components/MobileBottomNav.tsx` (`Breeding Record`); `src/components/herd/AnimalProfileView.tsx` (`Breeding` section, `Start a breeding`, `Open breeding`); `src/components/breeding/useBreedingBindings.tsx` `preselectedGrowthAnimalIds` effect; `docs/agent/state/breeding-kindling-fixes-2026-12-15.md` finding 4. |
| Parent lists, archived parents, quick-typed parent | `src/components/breeding/useBreedingBindings.tsx` `isParentCandidate` (not `Retired`, archived only with `includeArchivedParents`, `!isAnimalNonAdult`), `males`/`females`; `PairingLoggerSection.tsx` `Include Archived (<n>)`, `Or type new`, helper `Auto-adds to ... (Needs Attention)`; `src/hooks/workspaceStore/logBreedingActionLazy.ts` `buildQuickParent` sets `needsAttention: true`. |
| Breeding Date, Initial Status, notes, auto-cascade and toast | `useBreedingBindings.tsx` initial state (`todayDateIso()`, `'Bred'`, `autoCascade` true); `PairingLoggerSection.tsx` status options and labels, preview list and `(Expected Kindling: ...)`, `Log ${name} Breeding`, toast `Logged ${sireName} × ${damName}${cascade}.`; `src/hooks/workspaceStore/logBreedingActionLazy.ts` due date `addDaysIso(bredDateIso, effectiveSp.gestationDays)` and cascade tasks. |
| Six Rabbit chores and their offsets | `src/domain/models/speciesPresets.ts` Rabbit `gestationDays: 31`, `juniorAgeMonths: 6`, `rebreedDaysAfterBirth: 28`, `weanDaysAfterBirth: 42`, milestones `Palpation Check` +14 AFTER_BRED, `Place Nestbox` 3 BEFORE_BIRTH, `Expected Kindling Check & Kit Count` 0 BEFORE_BIRTH, `Remove & Clean Nestbox` +21 AFTER_BIRTH; `src/domain/taskMaster.ts` adds `Wean ...` after birth and `Rebreed Readiness Check` after birth. |
| Due date and breed override | `src/hooks/workspaceStore/logBreedingActionLazy.ts` `expectedDueDateIso`; `src/domain/taskMaster.ts` `resolveEffectiveSpeciesProfileForBreeding` and `normalizeBreedScheduleOverrides`; `src/components/SpeciesEditorModal.tsx` `Per-Breed Schedule Overrides`. |
| Four places the date shows and editing a pairing | `src/components/breeding/BreedingLedgerSection.tsx` `Bred ... · Due ...`; `src/components/speciesDashboard/SpeciesBreedingsBlock.tsx` `Bred ... · Expected Kindling: ...`, row tap and `Edit`; `src/components/herd/AnimalProfileView.tsx` `Bred ... · Due ... · Kindling: not yet`; `src/components/breeding/PairingLoggerSection.tsx` `Editing this pairing.`, `Save Pairing Changes`, toast `Updated ${sireName} × ${damName}.`; `src/domain/breedingPairingEdit.ts` updates the same record and shifts linked chores; `src/components/__tests__/pairingEditFlow.render.test.tsx`. |
| Kindling dialog fields, status and date fill | `src/components/breeding/LitterOutcomeModal.tsx` heading `Update ${birthEventLabel}: ${formatPairingLabel(dam, sire)}`, `Status`, `Actual ... Date`, counts, `Weaning Date`, ultrasound fold, date messages, zero-kit alert; `src/components/breeding/useBreedingBindings.tsx` `openOutcomeModal` (status `Born` for Bred/Palpated Positive, blank date), status change fills today, `submitOutcome` guards. |
| Date refusal sentences and warning | `src/domain/models/breedingDateRules.ts` `KINDLING_BEFORE_BREEDING_MESSAGE`, `KINDLING_FUTURE_MESSAGE`, `DUE_BEFORE_BRED_MESSAGE`, `WEANING_BEFORE_KINDLING_MESSAGE`; `LitterOutcomeModal.tsx` `birthGapWarning` (more than 7 days); `useBreedingBindings.tsx` `submitOutcome` refuses on the same sentences. |
| Ultrasound fold and labels | `LitterOutcomeModal.tsx` `ultrasoundOpen` (closed for Rabbit unless a saved scan exists), `Scan Date`, `Scan Result`, `Est. Fetal Count`, `Ultrasound Due Date Override`, `Due date cannot come before the bred date.`; `BreedingLedgerSection.tsx` appends ` (US est.)`. |
| Kit checkbox, survivor count, 16 rows, placeholder copy, duplicate ID | `LitterOutcomeModal.tsx` `Add these kits to the herd as animals`, helper lines, `Review ${offspringLabel} Names, IDs & Sex`, placeholder note, duplicate-ID alert, `override`; `src/domain/animalConflicts.ts` `survivorCountForLitter`; `useBreedingBindings.tsx` `buildLitterDraftRows` (cap 16, alternating sex) and `submitOutcome` (`survivorKits`, `regCount`); `src/domain/models/helpers.ts` `getSpeciesIdentifierLabels` gives Rabbit `ID`. |
| Zero-kit question, save toast, kit join and Junior age | `LitterOutcomeModal.tsx` `zeroKitsAsk` alertdialog text and buttons; `src/hooks/workspaceStore/useBreeding.ts` `updateBreedingOutcomeAction` toast `Litter updated & ...` / `Litter outcome saved.` and `shifted ... post-birth task...`; `LitterOutcomeModal.tsx` kit-join sentence and `juniorAgeMonthsForSpecies`; `src/domain/models/helpers.ts` `juniorAgeMonthsForSpecies` returns Rabbit 6. |
| Reopen keeps and updates existing kits; lower counts keep kits; weaned-kit button | `useBreedingBindings.tsx` `openOutcomeModal` prefills existing kits, `buildLitterDraftRows`; `LitterOutcomeModal.tsx` `Keep these kits in the herd as animals`, update/add helper lines, `kept, nothing deleted`; `useBreeding.ts` `planLitterKitRecords` updates existing kits and only creates new extras; `BreedingLedgerSection.tsx` `Add weaned kits to the herd` and `Added N weaned kits to the herd.`; `src/components/__tests__/breedingScreen.deep.render.test.tsx` existing-kits case. |
| Missed cleanup and delete pairing | `LitterOutcomeModal.tsx` Missed warning; `useBreeding.ts` `updateBreedingOutcomeAction` clears pending cleanup tasks and toast `Marked ... Missed...`; `BreedingLedgerSection.tsx` delete confirm message; `useBreeding.ts` `deleteBreedingAction` deletes the breeding and linked tasks only, toast `Breeding & linked tasks removed.` |

### Fresh main and checks

The branch started on fresh `origin/main` `0fdb973d4` (fetched and fast-forwarded before edits).
Focused tests: `npx vitest run src/components/__tests__/HelpDocumentationModal.test.tsx
src/components/__tests__/shellModals.render.test.tsx src/app/__tests__/hiddenOmissionPlan.test.ts`
→ 3 files / 52 tests passed. `npx tsc --noEmit` exit 0. `npm run verify:gates`,
`npm run audit:docs -- --check`, `npm run verify:readmes`, `npm run verify:wire`,
`npm run verify:wire-index`, `npm run verify:landing-tree` and `git diff --check` — results are in
the landing hand-off and the wire entry. No gate, ceiling, budget, `release.yml`, live deploy,
master prompt or app screen changed.

### Open cases noted

- **Hidden modules.** `genetics`, `economics`, `growth`, `reports` and `cages` are `HIDDEN` in
  `src/app/moduleHiderIds.ts`. The doc does not mention Wright COI or Punnett panels, stud or
  service fees, litter weight-gain milestones, the Growth & Survival Lab, weight reports or the
  dam’s cage/pen sentence. The ledger still prints a `COI` figure; the doc does not explain it.
- **Pairing name order differs.** The logger toast says `Logged Atlas × Briar` (sire × dam), while
  the ledger row, species hub, doe card and kindling dialog say `Briar × Atlas` (dam × sire,
  `formatPairingLabel`). The doc quotes each screen as it appears.
- **Kindled litters stay on the hub.** The species hub filters `activeGestations` to include
  `Born`, so a kindled litter stays under `Upcoming Kindlings & Active Pairings` (existing open
  finding 8 from the 2026-12-15 walk). The doc does not claim the block hides kindled litters.
- **The pairing form keeps the last parents and date.** After a save the logger keeps the sire,
  dam and date (existing open finding 7). The doc describes one pairing at a time and does not
  say the form clears.
- **Lower counts do not remove kits.** `updateBreedingOutcomeAction` updates and creates kit
  records but never deletes them. The doc says so. The ledger prints counts only when a count or
  weaning date is set; the doc quotes the saved counts and does not claim the count line always
  shows.
- **Quick-typed parent toast.** The store builds a `Added <name> (Needs Attention).` note, but
  the screen passes `suppressStatusMessage: true` and shows only the logger toast. The doc says
  the helper line names `Needs Attention` and that the parent joins the herd; it does not quote
  an `Added ...` toast.
- **Stillborn records are species-gated.** Rabbit has `recordStillbornOffspring: false`, so
  stillborn kits never become animal records. The doc says `Stillborn` is a count and does not
  promise records for it.
- **Guides screen and doc display** — still not built; the modal keeps its notice and never
  renders `KEEPER_HELP_DOCS`; `documentation` is still `HIDDEN`.

## PART 2 — FOR AI / DEVELOPERS

- **Code:** `src/components/HelpDocumentationModal.tsx` adds a fourth frozen entry to
  `KEEPER_HELP_DOCS`: `id: 'breeding-and-kindling'`, `title: 'Breeding and Kindling'`, Markdown
  body starting `# Breeding and Kindling`. The modal component, `DOCS_SECTION_NOTICE` and the
  hidden module switches are unchanged.
- **Tests:** `src/components/__tests__/HelpDocumentationModal.test.tsx` adds `keeps the breeding
  and kindling doc in the module data with all its sections`, pins the four doc ids in order, the
  title, first heading, all four section headings, the Rabbit word line, auto-cascade line, logger
  toast, 31-day Rabbit gestation, edit toast, date refusal sentences, zero-kit question, reopen
  `Keep these kits...` line, `kept, nothing deleted`, `Add weaned kits to the herd`, delete toast
  and `Junior` at 6 months.
- **README rows:** `src/components/README.md` row for `HelpDocumentationModal.tsx`; new state page
  rows in `docs/README.md` and `docs/agent/README.md`.
- **Wire:** one `chats` entry via `npm run wire:append` with `docs/agent/team/wire/INDEX.md`
  regenerated.
- **Not changed:** app screens, modal copy, module hider switches, gates, ceilings, bundle budget,
  `release.yml`, live deploy, master prompt, boot-locked files (`src/main.tsx`, `src/App.tsx`,
  `index.html`) and `AskKim/Pedigree`. `KNOWLEDGE_BASE.md` refreshed by the repo hook and
  `knowledge:write`.
