SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# One thing, two names — keeper build walk, 2026-12-15

**Last-Edited Timestamp:** 2026-12-15

## PART 1 — FOR HUMANS

Idle job 23 of `docs/agent/state/IDLE_WORK.md` (now `AskKim/buffy` `agent/IDLE_WORK_SHAPES.md`): every keeper-facing term that means the same thing
in two places but is written two ways, or two different things that share one word.

**Tier A, look-and-record. No app code, gate, ceiling, budget or count moved.** This page lists
the pairs and leaves every wording decision to the owner. Nothing here decides which word wins.

**How I walked.** I built the production keeper build (`npm run build`, base `/`, commit
`7cbbf5dd`, entry `assets/index-C5HgscZN.js`) and served it locally. I drove it in headless
Chromium (Playwright 1.65, Chromium 159) at **390 × 844** and **1280 × 900**, each width in its
own fresh profile with a fresh Rabbit workspace started through Getting Started with the smallest
sample herd (`Names Walk 390` and `Names Walk 1280`: 293 sample animals, 327 records, 11 Active,
282 Archived, 3 breedings, 7 chores, 1 photo). I viewed Home, Dashboard, Herd (Active and
Archived scopes), an archived animal record, the Edit Animal form with More details open, the
Add Rabbit form, Breeding and the Log Kindling / Counts dialog, Pedigree, Tasks, Bench, Memo Pad,
Settings, About and the Import / Export Hub. Where a screen did not reach a string (the duplicate
ear-number dialog, the Delete Animal dialog, the Sold/Deceased offload prompt, the Offloaded
animals dialog, the Archived empty state and long care-log footers), I read the string in source
and name its file and line.

**Screenshots.** 34 files at 390 × 844 and 1280 × 900 under
[`docs/agent/state/one-thing-two-names-2026-12-15/`](../state/one-thing-two-names-2026-12-15/),
one pair per screen listed below. Only the pairs a keeper meets on a screen have shots.

### The worst pair, first

**1. Archived vs Retired vs Sold vs Deceased vs Culled / Non-Active.** Why this is the worst: the
same 282 records are called **Archived** by the Herd dropdown (`Archived (282)`) and **retired** by
the sentence beside it (`Active hides 282 retired.`); one record then shows both at once —
`· Archived` badge on the Herd row, status line `Doe · New Zealand Red · Retired`, and the record
header `NZR-102 · Rabbit · Retired · Archived (Pedigree Retained)`. The Edit form separately offers
Herd Status `Retired`, `Archived`, `Sold` and `Deceased`, an `Archived / Non-Active` checkbox, and a
`Cull — remove from breeding` box whose `Soft` choice is described as `sell` and whose `Hard` choice
is described as `terminal` — so Sold, Deceased and Culled each overlap an Archived or Retired word.
The Herd empty-Archived sentence confirms the scope holds all four (`Retired, archived, sold and
deceased records show here.`). A keeper cannot tell from the list whether a sold, deceased or
culled animal is inside `Archived`, what `Archived` means when `Retired` is also a status, or what
`Cull` changes. It reaches almost the whole sample herd and the delete, offload and export paths.

### All pairs, worst first

| # | Words (exact) | Screen where each appears | What a keeper would guess from each |
| --- | --- | --- | --- |
| 1 | `Archived (282)` / `Active hides 282 retired.` / `· Archived` / `· Retired` / `NZR-102 · Rabbit · Retired · Archived (Pedigree Retained)` / `Herd Status` options `Kit`, `Active`, `Junior`, `Retired`, `Archived`, `Sold`, `Deceased` / `Archived / Non-Active (Retain for Pedigrees Only)` / `Cull — remove from breeding` / `Soft cull — sell or retire from breeding` / `Hard cull — terminal, butcher` / `Restore to Active Herd` | Herd list (Active and Archived), archived animal record, Edit Animal → More details, Bench `Archive`; source-only: Herd empty Archived, Delete Animal dialog, Sold/Deceased offload prompt, Offloaded animals dialog, exporter subject list `[Retired]` | Archived = one reversible parked status separate from Retired/Sold/Deceased; Retired = an old animal; Sold = sold; Culled = a separate removal. In fact `Archived` is the list scope for Retired, Sold, Deceased and Archived-status records alike; `Archived / Non-Active` and `Cull` are two more switches that move the same record out of Active; soft cull is described as selling and hard cull as terminal. |
| 2 | `Weight (decimal lbs)` beside a selector reading `lbs / oz`, and the input showing `10.56`; options `lbs / oz`, `lb#oz`, `lbs`, `kg`, `g`; record `Weight` `10 lb 9 oz`; Bench `Weight Check (lbs)` with `Current: 10 lb 9 oz` | Edit Animal (weight row), animal record, Bench | "decimal lbs" means type 10.25; "lbs / oz" means type pounds and ounces; the box beside `lbs / oz` holds 10.56, which is the decimal-pound form of 10 lb 9 oz. A keeper can type or read the wrong weight. |
| 3 | `Herd` / `Rabbit Herd` / `Back to Rabbit Herd` / `Workspace` / `My Workspace — All Species` / `Species Workspace Hub` / `Rabbit Workspace Modules` / `Back to Workspace` / `Rabbit Hub` / `Back to Rabbit Hub` / `Workspace Records` / `Herd Records Spreadsheet` / `Workspace / Farm / Rabbitry Name` / `Farm & Breeder Identity` / `All Housed Stock (Active, Junior, Retired)` | Herd, Dashboard, Home, Tasks, Settings → Farm & Identity, Import / Export Hub, Memo Pad, Bench | Workspace = the whole app across all species; Herd = the rabbit collection; Hub = the species home screen; Farm/Rabbitry = the business name. In fact `Workspace` also means one species' record set (`Species Workspace Hub`, `Rabbit Workspace Modules`, `Workspace Records 293 animals`), `Hub` is the same destination the back links also call `Herd` and `Workspace`, and `Housed Stock` is another word for the herd. |
| 4 | `Buck / Doe / Kit` / `Bucks (141)` / `Does (141)` / `Sex`: `Buck`, `Doe`, `Unknown` / `Sire (Buck)` / `Dam (Doe)` / `Select a Buck…` / `Select a Doe…` / `Search Bucks (incl. archived)...` / `Search Does (incl. archived)...` / `Stud / Service Fee` / `Earned (Stud Income)` / `Paid (Outside Service)` | Herd, Edit Animal, animal record (`Direct Lineage`), Breeding, Log Kindling / Counts dialog | Buck/Doe = the sex of any animal; Sire/Dam = the father/mother of a specific litter; Stud = a male used for paid service. In fact the same field is titled `Sire (Buck)` and its list says `Select a Buck…`; a keeper may think Sire is only a breeding parent or that the `Bucks` chip excludes sires. |
| 5 | `Sort: Ear Tattoo / ID` / `Ear Tattoo / Tag ID` / `Ear number already used` / `Ear Tattoo / ID “C-101” in Rabbit` / `Edit ear number` / `· Ear # to fix` / `Tattoo / ID` / `Ear ID / Tattoo / Tag` / search `Name, ID, breed…` | Herd (sort, row flag), Edit Animal, animal record, Import / Export exporter schema; source-only: duplicate ear-number dialog | Tag = a physical ear tag; Tattoo = ink; ID = an internal or registration number; Ear number = another field. In fact all of these name one stored field (`animal.tattoo`), which means the same identifier in every species. |
| 6 | `Kindling` / `Kindlings` / `Log Kindling / Counts` / `Expected Kindling` / `Actual Kindling Date` / `Breeding & Kindling Ledger` / `Bring in kindling records (CSV)` / `Born litter with no animal rows yet` / `Completed litter` / `kit litter` / `Kindling & Litter Records Spreadsheet` | Breeding (`Rabbit Breeding & Kindling Ledger (3)`), Dashboard (`Expected Kindling`, `Kindlings`), Log Kindling / Counts dialog, Import / Export Hub exporters | Kindling = the birth event; Litter = the group of kits or a separate record set. In fact one record is called both on the same screen (`Kindling: Dec 3, 2026`, `Born litter with no animal rows yet`, `Completed litter`), and one spreadsheet is titled `Kindling & Litter Records Spreadsheet` with one row per pairing. |
| 7 | `5 live Kits` / `Wean Kits` / `Recorded Kits (1)` / `Kits (0)` / `Live Born (kits)` / `Stillborn (kits)` / `Fostered (kits, +in/−out)` / `Weaned (kits)` / `0 kit records will be added to your herd.` / `use Add offspring to herd` / `Avg per Offspring` / `live offspring weighed` | Breeding (same ledger line says `kit` then `offspring`), Log Kindling / Counts dialog, animal record, Herd; lottery milestone labels from `LitterOutcomeModal.tsx` | Kit = a young rabbit of a certain age; Offspring = any child of any age. In fact both words name the same newborn count and the same records; `Kit` is also a Herd Status option. |
| 8 | `Tasks — Rabbit` / `Overdue chores first` / `Add a chore` / `Rabbit Master Task List` / `Add Chore` / `Open Chores` / `1 Due / Overdue Task` / `Workspace Agenda — Next 7 Days` / `Calendar Integration & Task Alarms` / `Open chores stay in Tasks, marked Archived.` | Tasks, Dashboard, Home, Settings; source-only: Delete Animal dialog | Task and chore are the same thing; Master Task List is a different list from Tasks; Agenda means calendar events. In fact Tasks and Chores are the same list on the same screen, and Home's `Workspace Agenda` lists the same tasks plus expected births. |
| 9 | `Breeding` / `Log Rabbit Breeding` / `Rabbit Pairing & Breeding Notes` / `log the pairing` / `Breeding & Kindling Ledger (3)` / `Showing 1–3 of 3 pairings` / `Upcoming Kindlings & Active Pairings` / `Active Pairings` / `Planned Pairing` / `Delete breeding record` | Breeding, Dashboard; source-only: Breeding ledger empty state | Breeding = the act or the process; Pairing = the two-parent record. In fact both name the same record on the same screen: the heading says `Pairing & Breeding Notes`, the button says `Log Rabbit Breeding`, the row is a `pairing`, and the delete label says `Delete breeding record`. |
| 10 | `Weights & Care Journal (0 entries)` / `Log Weight / Care` / `No care or weight entries yet` / `Care Log` / `care logs` / `Care records: N` / `Weights & Care Logs` | Animal record, Bench (`Quick Bench Note (optional — saves to this animal's Care Log)`); source-only: Delete Animal dialog, Offloaded animal line, import preview | Journal = a written diary; Log = a technical record of weights and treatments; Care records = a separate admin count. In fact all three name the same list, which holds weights, care entries and notes. |
| 11 | `No external backup exported yet` / `Download a complete .ZIP backup` / `Open Backup Hub` / `01 · System Backup` / `Downloadable System Archives` / `Complete Archive (.ZIP)` / `Timestamped Full Backup (.JSON)` / `Exporters (Non-Native Formats)` / `Export standard JSON, SQLite binary, or ZIP photo archives` / `Export Agenda .ICS` / `Backups kept for you: 6 monthly, 12 you save yourself...` | Settings, Import / Export Hub, About, Home, Tasks | Backup = full safety copy; Export = a spreadsheet or other-program file; Archive = a ZIP folder. In fact the app says `backup exported`, calls ZIPs `Downloadable System Archives` and `Complete Archive`, and uses `Archive` for animal status too (pair 1). |
| 12 | `Active (11)` list scope containing `Buck · New Zealand Red · Junior` / `Herd Status` options `Kit`, `Active`, `Junior`, `Retired`, `Archived`, `Sold`, `Deceased` / `Age`: `Kits (0)`, `Juniors (0)`, `Adults (282)` / `Sex`: `Bucks (141)`, `Does (141)` / `Herd Group`: `All Housed Stock (Active, Junior, Retired)` | Herd (Active and Archived), Edit Animal, Bench | Active scope = only records whose Herd Status is Active; Kit and Junior = age groups only; All Housed Stock = every animal. In fact the Active scope includes every non-archived, non-cull record (so Junior and Kit statuses too), Kit and Junior are both stored statuses and age chips, and `All Housed Stock` lists only three statuses in its own label. |
| 13 | `Bred Nov 16, 2026 · Due Dec 17, 2026` / `Bred Nov 16, 2026 · Expected Kindling: Dec 17, 2026` / `Expected Kindling Check & Kit Count` / `Due Dec 17, 2026` / `Actual Kindling Date` | Breeding, Dashboard, Tasks, Log Kindling / Counts dialog | Due = the due date of a task or payment; Expected Kindling = the litter due date. In fact the same date is `Due` on the Breeding card and `Expected Kindling` on the Dashboard card, while `Due` also labels task deadlines on Tasks. |
| 14 | `Palpated / Confirmed Pregnant` / `Palpated Positive` | Breeding (`Initial Status` selector and the ledger "All Statuses" list), Log Kindling / Counts dialog `Status` list | "Palpated / Confirmed Pregnant" accepts either method; "Palpated Positive" means only palpation succeeded. In fact both are the same stored breeding status. |
| 15 | `Workspace / Farm / Rabbitry Name` / `Breeder Name (for Pedigrees)` / `Farm & Breeder Identity` / `Workspace Identity` / `Breeder` / `Owner` / record line `Breeder: Copper Creek Rabbitry · Owner: My Workspace` | Settings → Farm & Identity, Edit Animal → More details, animal record | Owner = the person or farm that owns this animal; Breeder = who bred it; Workspace = the app container. In fact a new animal's `Owner` is prefilled from the workspace name (`cleanWorkspacePersonName(settings.workspaceName)`), so the workspace label becomes the owner name on every record. |
| 16 | `Rabbit Memo Pad` / `Rabbit Memo Pad Notes` / `Memo Pad Notes` / `Species Memo Pad notes` / `Because per-species notes are specific to this app` / `Your records, photos, notes, settings...` / `Animal Notes` / `Notes: Consistent maternal line...` | Memo Pad, Home, Dashboard, Import / Export Hub, Settings → Start over, Edit Animal, animal record | "notes" in backup and erase means animal notes, or the Memo Pad and Animal Notes are the same pad. In fact there are two stores: the species-level Memo Pad and the per-animal `Animal Notes` field. |
| 17 | `Birth Date` / `DOB` | Edit Animal (`Birth Date`), animal record (`DOB Jul 31, 2025`) | Both mean the animal's date of birth; two labels for one field on consecutive screens. |

### What this page does not decide

- It does not pick a winner for any pair. The owner decides which word stays and which goes.
- It changes no code, gate, ceiling, budget, test or count. The only files in this branch are this
  page, its screenshots, one `docs/README.md` row and the wire entry.
- It does not prove behaviour in the dev preview build or hidden modules. Only the keeper build was
  walked; hidden modules were not opened.

## PART 2 — FOR AI / DEVELOPERS

### Build and method

- Build: `npm run build` on `HEAD` `7cbbf5ddd` (branch `freebuff/cb80ce1a2bef881c1139ec46`),
  keeper direction, base `/`; `dist/build.json` reads `commit: 7cbbf5dd`, entry
  `assets/index-C5HgscZN.js`, `builtAt: 2026-12-15T18:07:52.795Z`, precache 127 entries.
- Server: `dist/` served on `127.0.0.1` with SPA fallback (ports 3401/3402, 3421/3422,
  3441–3444, 3451/3452).
- Browser: Playwright headless Chromium 159, persistent profiles in temp folders removed after each
  run. Viewports: 390 × 844 (`hasTouch: true`, `isMobile: true`) and 1280 × 900. Workspace per width:
  `Names Walk 390` / `Names Walk 1280`, Rabbit only, sample mode, smallest sample herd.
- Screen text was read from `main.innerText` and dialog `innerText` on each route and saved under
  `.scratch` during the run (scratch removed before landing). A crash-loop recovery screen appeared
  on a few rapid route changes; those captures were discarded, and Bench, Memo Pad and the weight
  editor were captured again in fresh profiles. Every screenshot in the folder shows the intended
  screen.
- Screens walked: Home (`/`), Dashboard (`/dashboard/`), Herd (`/herd/`, Active and Archived), an
  archived animal record, Edit Animal with More details open, Add Rabbit, Breeding (`/breeding/`)
  and the Log Kindling / Counts dialog, Pedigree (`/pedigree/`), Tasks (`/tasks/`), Bench
  (`/bench/`), Memo Pad (`/memo/`), Settings (`/settings/`), About dialog, and Import / Export Hub
  (`/import-export/`). `/growth/` is hidden in the keeper build and showed no keeper screen.

### Pair evidence and screenshots

Screenshot paths are relative to this page. Each name is prefixed `390-` or `1280-` in
[`docs/agent/state/one-thing-two-names-2026-12-15/`](../state/one-thing-two-names-2026-12-15/).

**1. Archived vs Retired vs Sold vs Deceased vs Culled / Non-Active**
- Screen quotes: Herd Active: `Archived (282)`, `Active hides 282 retired.`; Herd Archived rows:
  `· Archived`, `Doe · New Zealand Red · Retired`, `Buck · New Zealand Red · Retired`; record
  header: `NZR-102 · Rabbit · Retired · Archived (Pedigree Retained)`, banner `This animal is
  archived. Its record can be restored to the herd.`, button `Restore to Active Herd`, `Move to
  Archived`; Edit Animal: `Herd Status` (`Kit`, `Active`, `Junior`, `Retired`, `Archived`, `Sold`,
  `Deceased`), `Archived / Non-Active (Retain for Pedigrees Only)`, `Cull — remove from breeding`,
  `Choose soft (sell) or hard (terminal)`; Import / Export exporter subject list marks the 282
  sample records `[Retired]`; Bench card button `Archive`.
- Source-only: `src/components/herd/HerdListCard.tsx:101` — `No ${speciesName} has been archived
  yet. Retired, archived, sold and deceased records show here.`; `src/components/herd/HerdScreen.tsx:680-698`
  builds `Active hides` from retired, archived-only, cull-pending, sold and deceased counts;
  `src/components/herd/herdSelectors.ts:165-170` counts Retired/Sold/Deceased inside `archived`;
  `src/components/herd/AnimalEditorSections.tsx:379-405` (status select), `:666` (Archived checkbox),
  `:851-878` (Cull and kinds); `src/components/animalEditor/DeleteAnimalDialog.tsx:130-131` —
  `Archive it (recommended)`, `Archive keeps every record and every pedigree intact, and you can
  restore it from Archived.`; `src/components/animalEditor/AnimalEditorOffloadPrompt.tsx:39-48,80`
  — `Offload full photos and care logs?`, `Keep in Archived Tab`, `Offloaded animals leave your
  active herd... Restore to Active`; `src/components/ColdStoreModal.tsx:135-140` — `Offloaded
  animals`, `Restore to Active`.
- Screenshots: `390/1280-04-herd-archived-scope.png`, `390/1280-05-archived-record.png`,
  `390/1280-06-animal-editor-status-id.png`, `390/1280-07-animal-editor-more-archived-cull.png`.

**2. Weight decimal lbs vs lbs / oz**
- Screen quotes: Edit Animal `Weight (decimal lbs)` with input `10.56` and selector `lbs / oz`;
  options `lbs / oz`, `lb#oz`, `lbs`, `kg`, `g`; animal record `Weight` `10 lb 9 oz`; Bench
  `Weight Check (lbs)` and `Current: 10 lb 9 oz`.
- Source: `src/domain/models/helpers.ts:620-641` (`getWeightInputMeta` returns `decimal lbs` /
  `lbs` in the default case, which covers `lbs_oz`); `src/components/AnimalEditorModal.tsx:1250`
  (`Weight (${weightMeta.unitLabel})`); `src/components/herd/HerdCareJournal.tsx:233` (`Weight
  (${weightMeta.shortUnit})`); `src/components/BenchScreen.tsx:952`.
- Screenshots: `390/1280-08-animal-editor-weight-units.png`, `390/1280-09-animal-record.png`,
  `390/1280-16-bench-care-log-weight.png`.

**3. Herd vs Workspace vs Hub vs Farm / Rabbitry / Stock**
- Screen quotes: Home `My Workspace — All Species`, `Open Rabbit herd`, `Workspace Agenda — Next
  7 Days`; Dashboard `Species Workspace Hub`, `Rabbit Herd`, `Rabbit Workspace Modules`; Herd
  `Herd`; animal record `Back to Rabbit Herd`; Tasks `Back to Workspace`; Settings `Workspace
  Configuration & Master Preferences`, `Workspace Identity`, `Farm & Breeder Identity`,
  `Farm & Identity`; Memo Pad `Back to Rabbit Hub`; Bench `Rabbit Hub`, `Herd Group` / `All Housed
  Stock (Active, Junior, Retired)`; Import / Export `Workspace Settings`, `Workspace Records`,
  `Herd Records Spreadsheet (.CSV)`.
- Source: `src/components/settings-sync/IdentitySection.tsx:102,134` (`Farm & Breeder Identity`,
  `Workspace / Farm / Rabbitry Name`); `src/components/settings-sync/useSettingsSyncBindings.tsx:730`
  (`Farm & Identity`); `src/components/SpeciesDashboardScreen.tsx:1029` (`Workspace Modules`);
  `src/components/speciesDashboard/SpeciesBreedingsBlock.tsx` uses `Open Breeding Lab`.
- Screenshots: `390/1280-01-home-workspace-herd.png`,
  `390/1280-02-dashboard-workspace-hub.png`, `390/1280-03-herd-active-scope.png`,
  `390/1280-13-tasks-chore-workspace.png`, `390/1280-14-settings-workspace-backup.png`,
  `390/1280-16-bench-care-log-weight.png`, `390/1280-17-memo-pad-notes.png`.

**4. Buck / Doe vs Sire / Dam (and Stud)**
- Screen quotes: Herd `Buck / Doe / Kit · 31d gestation`, `Bucks (141)`, `Does (141)`, rows
  `Doe · New Zealand Red · Retired`; Edit Animal `Sex` (`Buck`, `Doe`, `Unknown`), `Sire (Buck)`,
  `Dam (Doe)`, `Search Bucks (incl. archived)...`, `Search Does (incl. archived)...`; animal
  record `Sire (Buck)` / `Dam (Doe)`; Breeding `Sire (Buck)`, `Select a Buck…`, `Dam (Doe)`,
  `Select a Doe…`; kindling dialog `Stud / Service Fee`, `Earned (Stud Income)`, `Paid (Outside
  Service)`.
- Source: `src/components/herd/AnimalEditorSections.tsx:334-335` maps `Male`/`Female` to the
  species labels and `:1016,1064` renders `Sire (${maleLabel})` / `Dam (${femaleLabel})`;
  `src/components/breeding/PairingLoggerSection.tsx:212-328`; `:401-403` (stud fee options name
  `My ${maleLabel}` / `Outside ${maleLabel}`).
- Screenshots: `390/1280-03-herd-active-scope.png`, `390/1280-06-animal-editor-status-id.png`,
  `390/1280-08-animal-editor-weight-units.png`, `390/1280-09-animal-record.png`,
  `390/1280-10-breeding-pairing-kindling.png`, `390/1280-11-kindling-dialog.png`.

**5. Tattoo / Tag / Ear number / ID**
- Screen quotes: Herd `Sort: Ear Tattoo / ID`, search placeholder `Name, ID, breed…`; Edit Animal
  `Ear Tattoo / Tag ID`; animal record `NZR-104`; Import / Export `Schema: Species · Tattoo / ID ...`
  and `Herd Roster Spreadsheet`.
- Source-only: `src/components/animalEditor/EarNumberCollisionDialog.tsx:74-78` — `Ear number
  already used`, `{idLabel} “{tattoo.trim()}” in {speciesName}`, button `Edit ear number`;
  `src/components/herd/HerdListCard.tsx:290` — `· Ear # to fix`; `src/domain/models/helpers.ts:673-674`
  — fieldLabel `Ear Tattoo / Tag ID`, shortLabel `Ear Tattoo / ID`; `src/app/animalCsvConfig.ts:54,268`
  — `Ear ID / Tattoo / Tag`; `src/domain/exporters/registry.ts:117` — `Tattoo / ID`.
- Screenshots: `390/1280-03-herd-active-scope.png`, `390/1280-06-animal-editor-status-id.png`,
  `390/1280-09-animal-record.png`, `390/1280-12-import-export-exporters.png`.

**6. Kindling vs Litter**
- Screen quotes: Breeding `Bring in kindling records (CSV)`, `Rabbit Breeding & Kindling Ledger
  (3)`, `Kindling: Dec 3, 2026`, `Log Kindling / Counts`, `Born litter with no animal rows yet`,
  `Completed litter`, `kit litter`; Dashboard `Kindlings`, `Expected Kindling: Dec 17, 2026`;
  kindling dialog `Update Kindling: ...`, `Actual Kindling Date`; Import / Export `Kindling &
  Litter Records Spreadsheet` / `Export Rabbit Kindling & Litter Records Spreadsheet (.CSV)`, `One
  row per pairing: dam, sire, dates, kit counts, status and notes.`
- Source: `src/domain/exporters/registry.ts:160-167` (the combined title and description);
  `src/components/breeding/LitterOutcomeModal.tsx` title/use of "litter".
- Screenshots: `390/1280-10-breeding-pairing-kindling.png`,
  `390/1280-02-dashboard-workspace-hub.png`, `390/1280-11-kindling-dialog.png`,
  `390/1280-12-import-export-exporters.png`.

**7. Kits vs Offspring**
- Screen quotes: Breeding `5 live Kits`, `Wean Kits`, `Born litter with no animal rows yet — one
  live kit was fostered onto a co-op dam. Open it and use Add offspring to herd to test that flow.`;
  kindling dialog `Live Born (kits)`, `Stillborn (kits)`, `Fostered (kits, +in/−out)`, `Weaned
  (kits)`, `0 kit records will be added to your herd.`; animal record `Recorded Kits (1)`; Herd
  `Kits (0)`; Edit Animal Herd Status `Kit`.
- Source: `src/components/breeding/LitterOutcomeModal.tsx:658,721` — `live offspring weighed`, `Avg
  per Offspring` (milestone section, not opened in this walk).
- Screenshots: `390/1280-10-breeding-pairing-kindling.png`,
  `390/1280-11-kindling-dialog.png`, `390/1280-09-animal-record.png`,
  `390/1280-03-herd-active-scope.png`.

**8. Task vs Chore vs Agenda**
- Screen quotes: Tasks `Tasks — Rabbit`, `5 open · 2 done. Overdue chores first; tick one off or
  link it to an animal.`, `Add a chore`, `Back to Workspace`; Home `Workspace Agenda — Next 7
  Days`, `Open Chores`, `1 Due / Overdue Task`, `No chores or expected births scheduled within the
  next 14 days. Add a chore in Tasks to see it here.`; Dashboard `Rabbit Master Task List`, `Add
  Chore`, `Open Chores`, `1 Due / Overdue Task`; Settings `Calendar Integration & Task Alarms`;
  Delete Animal dialog `Open chores stay in Tasks, marked Archived.`
- Source: `src/components/TasksScreen.tsx:175,185,224`; `src/components/HomeSpeciesScreen.tsx:512,553,640`;
  `src/components/animalEditor/DeleteAnimalDialog.tsx:70-71,131`.
- Screenshots: `390/1280-13-tasks-chore-workspace.png`,
  `390/1280-02-dashboard-workspace-hub.png`, `390/1280-01-home-workspace-herd.png`,
  `390/1280-14-settings-workspace-backup.png`.

**9. Breeding vs Pairing**
- Screen quotes: Breeding `Rabbit Pairing & Breeding Notes`, `Select or quick-type a Buck and Doe
  to log the pairing and auto-schedule workspace tasks.`, `Log Rabbit Breeding`, `Planned Pairing`,
  `Rabbit Breeding & Kindling Ledger (3)`, `Showing 1–3 of 3 pairings`, `Palpated / Confirmed
  Pregnant`, `Bred Today / Confirmed Fall-Offs`; Dashboard `Upcoming Kindlings & Active Pairings`,
  `Open Breeding Lab`.
- Source: `src/components/breeding/BreedingLedgerSection.tsx:107-113` (`pairings recorded yet`,
  `pairings matched your filter`), `:274` (`of N pairings`), delete aria-label `Delete breeding
  record` (`:240-246`).
- Screenshots: `390/1280-10-breeding-pairing-kindling.png`,
  `390/1280-02-dashboard-workspace-hub.png`.

**10. Care Journal vs Care Log vs Care records**
- Screen quotes: animal record `Weights & Care Journal (0 entries)`, `Log Weight / Care`, `No care
  or weight entries yet. Use Log Weight / Care above to add the first entry.`; Bench `Quick Bench
  Note (optional — saves to this animal's Care Log)`.
- Source-only: `src/components/herd/HerdCareJournal.tsx:552` (`Showing {n} of {m} care logs`);
  `src/components/animalEditor/DeleteAnimalDialog.tsx:47,66-68` (`Care records`, `its photos, its
  weights and its care logs go`); `src/components/herd/AnimalProfileView.tsx:537,540` (`care logs
  kept in this browser`); `src/components/external-importer/ImportPreviewSection.tsx:94,101`
  (`Weights & Care Logs`, `care logs`); `src/components/AnimalEditorModal.tsx:138` (`weight or
  care log`, `weights and care logs`).
- Screenshots: `390/1280-09-animal-record.png`, `390/1280-16-bench-care-log-weight.png`.

**11. Backup vs Export vs Archive**
- Screen quotes: Settings `No external backup exported yet`, `Download a complete .ZIP backup
  (Import / Export Hub → Complete Archive (.ZIP))...`, `Last backup: Never exported`, `Backup,
  Install & Shortcuts`, `Open Backup Hub`; Import / Export `Import / Export Hub`, `01 · System
  Backup`, `Downloadable System Archives`, `Complete Archive (.ZIP)`, `Timestamped Full Backup
  (.JSON)`, `Exporters (Non-Native Formats)`, `A spreadsheet is not a backup: photos, archived
  records and tasks travel only in the ZIP or SQLite backup.`; Home `Backups kept for you: 6
  monthly, 12 you save yourself, 3 recent copies in this browser`; About `Export standard JSON,
  SQLite binary, or ZIP photo archives anytime with zero lock-in.`
- Screenshots: `390/1280-14-settings-workspace-backup.png`,
  `390/1280-12-import-export-exporters.png`, `390/1280-01-home-workspace-herd.png`,
  `390/1280-15-about-export-archive.png`.

**12. Active (scope) vs Active (Herd Status) and Kit / Junior**
- Screen quotes: Herd Active dropdown `Active (11)`; rows include `Buck · New Zealand Red ·
  Junior`; Herd Archived chips `Age` / `Kits (0)` / `Juniors (0)` / `Adults (282)` and `Sex` /
  `Bucks (141)` / `Does (141)`; Edit Animal `Herd Status` options `Kit`, `Active`, `Junior`,
  `Retired`, `Archived`, `Sold`, `Deceased`; Bench `Herd Group`: `All Housed Stock (Active,
  Junior, Retired)`, `Active Breeding Stock Only`, `Juniors / Growouts Only`.
- Source: `src/domain/models/helpers.ts:42-50` (`ANIMAL_STATUSES`); `:410-418` (`isAnimalActive`
  is true for any record that is neither archived nor cull-pending); `src/components/herd/herdSelectors.ts:93-119`
  (`resolveHerdAgeGroup`).
- Screenshots: `390/1280-03-herd-active-scope.png`,
  `390/1280-04-herd-archived-scope.png`, `390/1280-06-animal-editor-status-id.png`,
  `390/1280-16-bench-care-log-weight.png`.

**13. Due vs Expected Kindling**
- Screen quotes: Breeding `Bred Nov 16, 2026 · Due Dec 17, 2026`, `Bred Nov 2, 2026 · Due Dec 3,
  2026 · Kindling: Dec 3, 2026`; Dashboard `Bred Nov 16, 2026 · Expected Kindling: Dec 17, 2026`;
  Tasks `Expected Kindling Check & Kit Count: Copper Creek Crimson Clover (× Copper Creek
  Firestorm)`, `Due Dec 17, 2026`; kindling dialog `Actual Kindling Date`.
- Source: `src/components/speciesDashboard/SpeciesBreedingsBlock.tsx:113-121` (`Expected
  ${birthEventLabel}`); `src/components/breeding/BreedingLedgerSection.tsx` (`Due ...`).
- Screenshots: `390/1280-10-breeding-pairing-kindling.png`,
  `390/1280-02-dashboard-workspace-hub.png`, `390/1280-13-tasks-chore-workspace.png`.

**14. Palpated / Confirmed Pregnant vs Palpated Positive**
- Screen quotes: Breeding `Initial Status` select option `Palpated / Confirmed Pregnant`; Breeding
  ledger `All Statuses` options `Planned`, `Bred`, `Palpated Positive`, `Kindled`, `Weaned`,
  `Missed`; Log Kindling / Counts dialog `Status` list `Palpated Positive`.
- Source: `src/domain/models/helpers.ts:53-60` (`BREEDING_STATUSES` stores `Palpated Positive`).
- Screenshots: `390/1280-10-breeding-pairing-kindling.png`,
  `390/1280-11-kindling-dialog.png`.

**15. Workspace name vs Owner / Breeder**
- Screen quotes: animal record `Breeder: Copper Creek Rabbitry · Owner: My Workspace`; Edit Animal
  More details fields `Breeder`, `Owner`; Settings `Farm & Breeder Identity`, `Workspace / Farm /
  Rabbitry Name`, `Breeder Name (for Pedigrees)`, `Workspace Identity`.
- Source: `src/components/herd/HerdOverlays.tsx:270-271` and
  `src/components/pedigree/PedigreeLinkParentDialog.tsx:232-233` pass `defaultBreederName:
  settings.breederName` and `defaultOwnerName: cleanWorkspacePersonName(settings.workspaceName)`;
  `src/components/AnimalEditorModal.tsx:328-329` applies them to a new animal.
- Screenshots: `390/1280-09-animal-record.png`, `390/1280-08-animal-editor-weight-units.png`,
  `390/1280-14-settings-workspace-backup.png`.

**16. Memo Pad vs Notes vs Animal Notes**
- Screen quotes: Memo Pad `Rabbit Memo Pad`, `Rabbit Memo Pad Notes`, `Permanent local scratch
  pad for rabbit notes, feed ratios, show reminders, and quick checklists.`; Home `Memo Pad Notes`;
  Dashboard `Rabbit Memo Pad`; Import / Export `Species Memo Pad notes are included in your .ZIP,
  .JSON, and .SQLITE backups.`, `Because per-species notes are specific to this app...`; Settings
  → Start over `Your records, photos, notes, settings, backups...`; Edit Animal `Animal Notes`;
  animal record `Notes: Consistent maternal line with strong nursing instincts and even litter
  weights.`
- Source: `src/components/SpeciesMemoScreen.tsx:230,456,467,475`;
  `src/components/HomeSpeciesScreen.tsx:1123`; `src/components/AnimalEditorModal.tsx:1470`.
- Screenshots: `390/1280-17-memo-pad-notes.png`, `390/1280-01-home-workspace-herd.png`,
  `390/1280-02-dashboard-workspace-hub.png`, `390/1280-12-import-export-exporters.png`,
  `390/1280-09-animal-record.png`.

**17. Birth Date vs DOB**
- Screen quotes: Edit Animal `Birth Date`; animal record `DOB Jul 31, 2025`; Bench card `NZR-104
  Doe Active New Zealand · Red` (no date).
- Screenshots: `390/1280-08-animal-editor-weight-units.png`,
  `390/1280-09-animal-record.png`.

### What this does not prove

- Only the keeper build was walked. Hidden modules omitted from the keeper build were not opened,
  and their strings are not counted here.
- The duplicate ear-number dialog, Delete Animal dialog, Sold/Deceased offload prompt, Offloaded
  animals dialog and the empty Archived state were not opened in the browser in this walk; their
  quotes come from source at `7cbbf5dd` and can drift if the copy changes.
- The sample herd holds no Sold, Deceased or Culled records, so those words were read on the Edit
  Animal form (the Herd Status list and More details Cull section) and in source; no live Sold,
  Deceased or Culled row was shown.
- The screenshots are single frames at the captured state; a dropdown's open option list is not
  visible in a headless screenshot. Option text was read from the rendered DOM.
- No copy decision was made. Every pair is left for the owner.
