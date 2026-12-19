SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# State page — help doc 7: Care Journal Entries (2026-12-19)

**Last-Edited Timestamp:** 2026-12-19

## PART 1 — FOR HUMANS

This is the seventh drafted keeper help doc, **Care Journal Entries**, requested by Bea on
2026-12-19 08:31 CST. It follows `Tasks and the Master Task List` in the helper order of a normal
keeper week.

After the chore list, the next daily keeper record is care on the animal page: a vet visit, a
medicine, a body score, a scan result or a grooming note. Doc 3 (`Weights and Weigh-ins`) covered
only `Weight Check` entries. The `Herd` module is active, the care journal sits on every animal
record, and the form has seven visible entry types in this build.

**Other candidate passed over:** Herd search and filters. The module is active, but the Herd
list, Age list and row words are already walked in docs 1, 4 and 5. Care Journal entries is the
clearer single-screen walk and the next record a keeper fills in after tasks.

The doc lives in the same place as docs 1 to 6: the documentation module data
(`KEEPER_HELP_DOCS` in `src/components/HelpDocumentationModal.tsx`). The documentation module still
ships hidden, the modal still shows its honest "still being written" notice and no guide content,
and there is still no doc list. No app screen changed.

The doc covers:

- **Where care entries live** — one animal page, `Weights & Care Journal (<n> entries)`; in this
  build the section has one button, `Log Weight / Care`; `Growth Chart` and
  `Health Wikis & Vet PDFs` belong to modules that are off; the empty sentence; the heading count.
- **Log a care entry** — open the form, entry type starts on `Weight Check`, `Entry date` starts on
  today and sets the birth date through today as its limits, blank date saves as today, weight box
  uses the species unit, `Weight Check` needs a readable weight while other types can save
  without one, an entry with a weight sets the current weight, `Short summary` and
  `Optional notes`, `Save Entry` / `Saving...`, `<type> logged.`, form reset, form stays open on a
  failed save with `Not saved. Open the warning`, and `Cancel` or another animal clears the form.
- **Pick the entry type** — the seven visible types; `Show / Leg` is left out while `shows` is
  hidden; `Health / Vet` fields for medication, dosage, route suggestions and withdrawal days;
  `Health Score / BCS` fields for 1–9 BCS, FAMACHA and FEC; `Palpation` and `Ultrasound` result
  options and optional offspring estimate; `Grooming & Hoof` and `Journal Note` add no extra
  boxes; old 1–5 BCS entries show the old-scale note.
- **Medication withdrawal** — clear date is entry date plus withdrawal days; form line
  `Withdrawal clears: <date>`; row detail `Withdrawal <n>d (clears <date>)`; animal-page warning
  `Active Medication Withdrawal · <n> days remaining · Clears <date>`, the `1 day remaining` form,
  the `Medications: <names>. Hold off on processing, sale without disclosure, or exhibition
  overlapping the withdrawal window.` line; latest clear date and medicine list when more than one
  entry is active; clear on the clear date itself; warning name fallback to `Short summary`, then
  `Medication`.
- **Read the journal** — newest date first; title, weight when present, `<date> · <type>`, and
  the saved detail list; first 30 entries; `Showing 30 of N care logs`, `Show Next 30`, `Show All`
  and the footer going away; another animal resets the list to 30; no edit button, so delete and
  re-add.
- **Delete an entry** — trash icon, `Delete this <type> entry from <date>? This cannot be undone.`,
  `Yes, delete` / `Keep`, row removal; deleting does not change the current weight; deleting a
  `Health / Vet` entry removes its withdrawal and the warning when no other active entry remains.
- **Words that differ** — the in-doc list at the end repeats the real behaviour and wording.

### Where each claim comes from

| Doc part | Comes from code and state pages |
| --- | --- |
| Care journal on the animal page, heading and buttons | `src/components/herd/AnimalProfileView.tsx` renders `<HerdCareJournal>` inside the animal record; `src/components/herd/HerdCareJournal.tsx` heading `Weights, Show Legs & Care Journal` or `Weights & Care Journal (N entries)`, `journalEntryLabel`, `Growth Chart` gated by `isAppRouteEnabled('growth')`, `Health Wikis & Vet PDFs` gated by `isAppRouteEnabled('healthReference')`, `Log Weight / Care` button, empty sentence `No care or weight entries yet. Use Log Weight / Care above to add the first entry.`; `src/app/moduleHiderIds.ts` `herd: ACTIVE`, `shows: HIDDEN`, `healthReference: HIDDEN`, `growth: HIDDEN`. |
| Entry types visible in this build | `src/domain/models/primitives.ts` `CareLogType`; `src/domain/models/helpers.ts` `CARE_LOG_TYPES`; `src/components/herd/HerdCareJournal.tsx` `careLogTypes` filters out `Show / Leg` when `shows` is off. |
| Log form defaults, date, weight, summary, notes, save/cancel/failure | `src/components/HerdScreen.tsx` `showLogForm`, `logType` default `'Weight Check'`, `logDateIso` default `todayDateIso()`, `resetLogFields`, `submitCareLog` (`effectiveDate = logDateIso || todayDateIso()`, `title: logTitle.trim() || logType`, `parsedWeight`, field gating by type, reset and close when `saved !== false`), effect closing and resetting on `speciesProfile.id` / `selectedAnimalId`; `src/components/herd/HerdCareJournal.tsx` weight-check guard, `Entry date` input `min={activeAnimal.birthDateIso || undefined}` `max={todayDateIso()}`, `Weight` placeholder from `weightMeta`, `Short summary` placeholder `Short summary (e.g. 12-week weight check)`, `Optional notes`, `Saving...` / `Save Entry`, `Cancel`, `SaveFailureNotice scope="care"`; `src/hooks/workspaceStore/useCareLogActions.ts` `addCareLogAction` (`notify(`${draft.type} logged.`)`, weight update on animal, returns false on failure); `src/components/SaveFailureNotice.tsx` `Not saved.` + `Open the warning`; `docs/agent/state/help-doc-3-weights-and-weigh-ins-2026-12-19.md` for the weigh-in basics. |
| Health / Vet fields | `src/components/herd/HerdCareJournal.tsx` `Medication & Withdrawal Details`, `Medication / vaccine name`, `Dosage (e.g. 0.5 mL)`, `Route (e.g. Oral, SubQ)`, datalist `care-admin-route-suggestions` options `Oral`, `SubQ`, `IM`, `Topical`, `Ear / Drops`, `Withdrawal days` `min="0"` `max="365"`, line `Withdrawal clears:` when days > 0; `src/components/HerdScreen.tsx` `withdrawalDays = safeNonNegNumber(logWithdrawalDays, true, 3650)` for Health / Vet, `withdrawalClearDateIso = addDaysIso(effectiveDate, withdrawalDays)`. |
| Health Score / BCS fields and old-scale note | `src/components/herd/HerdCareJournal.tsx` `Body Condition & Parasite Scores`, `BCS (1–9 scale)` `min="0"` `max="9"` `step="0.5"`, `FAMACHA eye score (1–5)` `min="0"` `max="5"`, `Fecal Egg Count (EPG)`, note `1–9 scale: 1 = thin, 5 = ideal, 9 = obese`; `src/components/HerdScreen.tsx` stores `bodyConditionScale: NEW_BODY_CONDITION_SCALE` for new entries; `src/domain/bodyConditionScale.ts` `OLD_BODY_CONDITION_SCALE`, `OLD_BODY_CONDITION_NOTE` `Saved on the old 1–5 scale. Enter a new score to move it to 1–9.`, `formatBodyConditionScore` `BCS x/5` or `BCS x/9`. |
| Palpation and Ultrasound fields | `src/components/herd/HerdCareJournal.tsx` headings `Palpation Finding` / `Ultrasound Scan Result`, `Scan or palpation result` select, `Estimated offspring count (optional)`, `ULTRASOUND_RESULTS` labels; `src/domain/models/primitives.ts` `ULTRASOUND_RESULTS` `Not recorded`, `Positive (Pregnant)`, `Negative (Open)`, `Inconclusive / Recheck`. |
| Entry row details and paging | `src/components/herd/HerdCareJournal.tsx` row map: `log.title || log.type`, `formatWeight` when `weightGrams > 0`, `formatReadableDate(log.dateIso) · log.type`, `extraDetails` (`medicationName` + `dosage` + `via route`, `Withdrawal ${days}d (clears …)`, `formatBodyConditionScore`, `FAMACHA <n>`, `FEC <n> EPG`, `Scan: <result>` and `(est. <count>)`, notes), `visibleCareLogCount` default 30, `Showing ${visibleCareLogCount} of ${activeAnimalLogs.length} care logs`, `Show Next 30`, `Show All`, old-scale note; `src/hooks/workspaceStore/speciesSelectors.ts` `selectSpeciesCareLogs` sorts newest `dateIso` first; `src/components/HerdScreen.tsx` resets `visibleCareLogCount` to 30 on animal change. |
| Delete entry | `src/components/herd/HerdCareJournal.tsx` trash button aria-label `Delete ${log.type} entry from ${formatReadableDate(log.dateIso)}`, inline ask `Delete this ${log.type.toLowerCase()} entry from ${formatReadableDate(log.dateIso)}? This cannot be undone.`, `Yes, delete`, `Keep`; `src/hooks/workspaceStore/useCareLogActions.ts` `deleteCareLogAction` deletes only the care log; `docs/agent/state/help-doc-3-weights-and-weigh-ins-2026-12-19.md` delete leaves the current weight. |
| Medication withdrawal warning | `src/domain/alerts.ts` `resolveCareLogWithdrawalClearDateIso`, `buildWithdrawalByAnimalMap`, `evaluateAnimalActiveWithdrawal`, `buildMedicationLabel`, `finalizeAnimalWithdrawalEvaluation` (`daysRemaining > 0` active, `N days remaining`, latest `clearDateIso`, deduped `medicationSummary`), `buildMedicationLabel` fallback to custom title then `Medication`; `src/components/herd/AnimalProfileView.tsx` `activeAnimalWithdrawal?.isActive` banner `Active Medication Withdrawal · … · Clears …`, `Medications: …`, hold-off sentence. |
| Words that differ | `src/components/herd/HerdCareJournal.tsx` `journalEntryLabel` says `entry`/`entries` while footer says `care logs`; `extraDetails` says `Scan:` for both Ultrasound and Palpation; `buildMedicationLabel` fallback; `HerdCareJournal.tsx` date input min/max and `submitCareLog` / `addCareLogAction` date handling; `docs/agent/state/pre-birth-date-doors-2026-12-19.md` `PRE-BIRTH-DATE-CARE-1`. |
| Hidden modules and unmentioned features | `src/app/moduleHiderIds.ts` (`journal`, `calendar`, `genetics`, `growth`, `economics`, `reports`, `crm`, `feed`, `shows`, `cages`, `e-legs`, `wool`, `p2p-sync`, `healthReference` are `HIDDEN`); doc does not cover Personal Journal, Growth Chart, Health Wikis/Vet PDFs, show legs, wool harvests, Bench care entry or backup/restore of care logs. |

### Fresh main and checks

The branch started on fresh `origin/main` `fc495d8c3` (fetched and fast-forwarded before edits).
Focused tests cover `HelpDocumentationModal.test.tsx`, `shellModals.render.test.tsx` and
`hiddenOmissionPlan.test.ts`; `npx tsc --noEmit` and the documented checks are run before landing.
No gate, ceiling, budget, `release.yml`, live deploy, master prompt, boot-locked file or app screen
changed.

### Open cases and places where code and words disagree

- **Palpation result is labelled as a scan in the saved row.** The `Palpation` form heading is
  `Palpation Finding`, but `HerdCareJournal.tsx` builds `Scan: ${log.ultrasoundResult}` for both
  `Ultrasound` and `Palpation`. The doc tells the keeper the saved row says `Scan: <result>` and
  lists this difference in `## Words that differ`.
- **Entries vs care logs.** The heading and empty sentence call them entries; the paging footer
  says `Showing 30 of N care logs`. The doc uses each screen’s words and lists the difference.
- **Withdrawal warning can name a note as the medicine.** When `Medication / vaccine name` is
  blank, `buildMedicationLabel` uses the entry title. If `Short summary` was typed, that summary
  (for example, `12-week weight check`) becomes the medicine name in
  `Medications: <names>.`; if both are blank, it says `Medication`. The doc states this real
  fallback and lists it in `## Words that differ`.
- **Date limit is in the date box only.** `HerdCareJournal.tsx` sets `min={activeAnimal.birthDateIso}`
  and `max={todayDateIso()}` on the date input, but `submitCareLog` and `addCareLogAction` do not
  compare `dateIso` with the animal’s birth date. `PRE-BIRTH-DATE-CARE-1` is still open in
  `docs/plans/workorder-pre-birth-date-guards.yaml` (documented in
  `docs/agent/state/pre-birth-date-doors-2026-12-19.md`). The doc says the date box sets the
  limits and the save itself has no date check; it does not claim the app refuses a pre-birth
  date.
- **Score boxes are the same for every species.** `Health Score / BCS` shows `FAMACHA eye score
  (1–5)` and `Fecal Egg Count (EPG)` for Rabbit too, because the form has no species filter. The
  doc says these boxes show for every species.
- **Weight box shows for every type.** `HerdCareJournal.tsx` always renders `Weight`; only
  `Weight Check` refuses a blank or unreadable weight. Other types save `weightGrams: 0` when the
  box is blank, and any entry with a readable weight sets the animal’s current weight through
  `addCareLogAction`. The doc says this plainly.
- **Hidden modules.** `shows`, `healthReference` and `growth` are hidden, so in this build the
  heading is `Weights & Care Journal`, the type list leaves out `Show / Leg`, and the
  `Growth Chart` and `Health Wikis & Vet PDFs` buttons do not show. Other hidden modules
  (`journal`, `calendar`, `genetics`, `economics`, `reports`, `crm`, `feed`, `cages`, `e-legs`,
  `wool`, `p2p-sync`) are not covered by this doc.
- **Guides screen and doc display** — still not built; the modal keeps its notice and never
  renders `KEEPER_HELP_DOCS`; `documentation` is still hidden.

## PART 2 — FOR AI / DEVELOPERS

- **Code:** `src/components/HelpDocumentationModal.tsx` adds a seventh frozen entry to
  `KEEPER_HELP_DOCS`: `id: 'care-journal-entries'`,
  `title: 'Care Journal Entries'`, Markdown body starting
  `# Care Journal Entries`. The modal component, `DOCS_SECTION_NOTICE` and the hidden module
  switches are unchanged.
- **Tests:** `src/components/__tests__/HelpDocumentationModal.test.tsx` adds `keeps the care journal
  entries doc in the module data with all its sections`, pins the seven doc ids in order, the
  title, first heading, all seven section headings, Rabbit word line, heading count template,
  empty sentence, `Health / Vet logged.`, failed-save line, hidden `Show / Leg` line, BCS, scan
  result, withdrawal lines, clear-date boundary, paging line, delete prompt, the Palpation
  `Scan:` difference and the no-date-check line.
- **README rows:** `src/components/README.md` row for `HelpDocumentationModal.tsx`; new state page
  rows in `docs/README.md` and `docs/agent/README.md`.
- **Wire:** one `chats` entry via `npm run wire:append` with `docs/agent/team/wire/INDEX.md`
  regenerated.
- **Not changed:** app screens, modal copy, module hider switches, gates, ceilings, bundle budget,
  `release.yml`, live deploy, master prompt, boot-locked files (`src/main.tsx`, `src/App.tsx`,
  `index.html`) and `AskKim/Pedigree`. `KNOWLEDGE_BASE.md` refreshed by the repo hook and
  `knowledge:write`.
