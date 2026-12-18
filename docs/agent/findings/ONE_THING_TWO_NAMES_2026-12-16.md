SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# One thing, two names — keeper build walk, 2026-12-16

**Last-Edited Timestamp:** 2026-12-16

## PART 1 — FOR HUMANS

Idle job 23 of `docs/agent/state/IDLE_WORK.md` (now `AskKim/buffy` `agent/IDLE_WORK_SHAPES.md`): every keeper-facing term that means the same thing
in two places, or two different things that share one word.

**Tier A, look-and-record. No app copy, code, gate, ceiling, budget or count changed.** This page
lists the pairs and leaves every wording decision to Kim. Nothing here picks a winner.

**The short answer:** I found **23 pairs**. **9 are harmless** (the same thing under a familiar
synonym or a shorter label) and **14 are misleading** (a keeper could think two different things
are meant). The worst three are:

1. **Archived / Retired / Archived (Pedigree Retained) / Cull — remove from breeding.** The same
   records are called Archived in the Herd dropdown, retired in the sentence beside it, and both
   at once on one record header; the Edit form adds Cull as another way out of the active herd.
2. **Weight (decimal lbs) / Weight Check (lbs) / Current: 10 lb 9 oz.** The Edit Animal label says
   decimal lbs while the unit selector beside it offers `lbs / oz`; Bench labels the same field
   `Weight Check (lbs)` and shows `Current: 10 lb 9 oz`.
3. **Kindling / Litter / Kits / Offspring.** The same birth event and the same young animals are
   called kindling, litter, kits and offspring on Breeding, the kindling dialog, the animal record
   and the exporter list.

A runner-up is **Backup / Export / Archive / Snapshot** on Settings, the Import / Export Hub and
the About dialog: the words sound like four different safety copies, but several name the same
file or the same act.

**How I walked.** I built the production keeper build (`npm run build`, base `/`, commit
`90ff630dd`, entry `assets/index-u8sLUt8e.js`) and served it locally. I drove it in headless
Chromium through Playwright at **390 × 844**, then resized the same tab to **1280 × 900**. The
workspace was one seeded Rabbit workspace (`Names Walk 390`: 293 sample animals, 327 records,
11 Active, 282 Archived, 3 breedings, 7 chores). I viewed Home, Dashboard, Herd (Active and
Archived scopes), an archived animal record, Edit Animal with More details open, Add Rabbit,
Breeding and the kindling dialog, Pedigree, Tasks, Bench, Memo Pad, Settings, About and the
Import / Export Hub. Where a string was not reached in the browser (the duplicate ear-number
dialog, the Delete Animal dialog, the Sold/Deceased offload prompt, the Offloaded animals dialog,
the Archived empty state and some exporter subject-list text), I read it in source and name the
file and line.

**Screenshots.** 34 files at 390 × 844 and 1280 × 900 under
[`docs/agent/state/one-thing-two-names-2026-12-16/`](../state/one-thing-two-names-2026-12-16/),
one pair per screen listed below. The page says what the browser showed, not only what the strings
say.

### What the browser showed

| Screen | 390 × 844 | 1280 × 900 | Exact words a keeper sees |
| --- | --- | --- | --- |
| Home | [`390-01-home.png`](../state/one-thing-two-names-2026-12-16/390-01-home.png) | [`1280-01-home.png`](../state/one-thing-two-names-2026-12-16/1280-01-home.png) | `Workspace Agenda — Next 7 Days`, `Open Chores`, `Due / Overdue Task`, `Memo Pad Notes` |
| Dashboard | [`390-02-dashboard.png`](../state/one-thing-two-names-2026-12-16/390-02-dashboard.png) | [`1280-02-dashboard.png`](../state/one-thing-two-names-2026-12-16/1280-02-dashboard.png) | `Species Workspace Hub`, `Rabbit Master Task List`, `Add Chore`, `Expected Kindling: Dec 18, 2026`, `Open Breeding Lab`, `Upcoming Kindlings & Active Pairings` |
| Herd — Active | [`390-03-herd-active.png`](../state/one-thing-two-names-2026-12-16/390-03-herd-active.png) | [`1280-03-herd-active.png`](../state/one-thing-two-names-2026-12-16/1280-03-herd-active.png) | `Active (11)`, `Archived (282)`, `Active hides 282 retired.`, `Herd status`, `Sort: Newest DOB`, `Add Rabbit` |
| Herd — Archived | [`390-04-herd-archived.png`](../state/one-thing-two-names-2026-12-16/390-04-herd-archived.png) | [`1280-04-herd-archived.png`](../state/one-thing-two-names-2026-12-16/1280-04-herd-archived.png) | `Archived (282)`, `· Archived`, `Doe · New Zealand Red · Retired`, `Buck · New Zealand Red · Retired` |
| Archived record | [`390-05-archived-record.png`](../state/one-thing-two-names-2026-12-16/390-05-archived-record.png) | [`1280-05-archived-record.png`](../state/one-thing-two-names-2026-12-16/1280-05-archived-record.png) | `NZR-102 · Rabbit · Retired · Archived (Pedigree Retained)`, `DOB`, `Breeder: …`, `Owner: …`, `Recorded Kits (1)`, `Back to Rabbit Herd` |
| Edit Animal | [`390-06-animal-editor.png`](../state/one-thing-two-names-2026-12-16/390-06-animal-editor.png) | [`1280-06-animal-editor.png`](../state/one-thing-two-names-2026-12-16/1280-06-animal-editor.png) | `Herd Status` options `Kit`, `Active`, `Junior`, `Retired`, `Archived`, `Sold`, `Deceased`; `Archived / Non-Active (Retain for Pedigrees Only)`; `Cull — remove from breeding`; `Weight (decimal lbs)` beside `lbs / oz`; `Ear Tattoo / Tag ID`; `Sire (Buck)`; `Dam (Doe)`; `Birth Date` |
| Edit Animal — More details | [`390-07-animal-editor-more.png`](../state/one-thing-two-names-2026-12-16/390-07-animal-editor-more.png) | [`1280-07-animal-editor-more.png`](../state/one-thing-two-names-2026-12-16/1280-07-animal-editor-more.png) | `Breeder`, `Owner`, `Animal Notes` |
| Breeding | [`390-08-breeding.png`](../state/one-thing-two-names-2026-12-16/390-08-breeding.png) | [`1280-08-breeding.png`](../state/one-thing-two-names-2026-12-16/1280-08-breeding.png) | `Rabbit Pairing & Breeding Notes`, `Rabbit Breeding & Kindling Ledger (3)`, `Showing 1–3 of 3 pairings`, `Bred … · Due …`, `Born litter with no animal rows yet… Add offspring to herd`, `Completed litter` |
| Kindling dialog | [`390-09-kindling-dialog.png`](../state/one-thing-two-names-2026-12-16/390-09-kindling-dialog.png) | [`1280-09-kindling-dialog.png`](../state/one-thing-two-names-2026-12-16/1280-09-kindling-dialog.png) | `Update Kindling`, `Palpated Positive`, `Actual Kindling Date`, `Live Born (kits)`, `Litter outcome notes`, `Stud / Service Fee`, `Earned (Stud Income)`, `Paid (Outside Service)` |
| Pedigree | [`390-10-pedigree.png`](../state/one-thing-two-names-2026-12-16/390-10-pedigree.png) | [`1280-10-pedigree.png`](../state/one-thing-two-names-2026-12-16/1280-10-pedigree.png) | Pedigree controls and tree; no new pair-specific string observed |
| Tasks | [`390-11-tasks.png`](../state/one-thing-two-names-2026-12-16/390-11-tasks.png) | [`1280-11-tasks.png`](../state/one-thing-two-names-2026-12-16/1280-11-tasks.png) | `Tasks — Rabbit`, `Overdue chores first`, `Add a chore`, `Back to Workspace` |
| Bench | [`390-12-bench.png`](../state/one-thing-two-names-2026-12-16/390-12-bench.png) | [`1280-12-bench.png`](../state/one-thing-two-names-2026-12-16/1280-12-bench.png) | `Rabbit Hub`, `Chore Date`, `All Housed Stock (Active, Junior, Retired)`, `Weight Check (lbs)`, `Current: 10 lb 9 oz`, `Body Condition Score (BCS)`, `Quick Bench Note` |
| Memo Pad | [`390-13-memo.png`](../state/one-thing-two-names-2026-12-16/390-13-memo.png) | [`1280-13-memo.png`](../state/one-thing-two-names-2026-12-16/1280-13-memo.png) | `Rabbit Memo Pad`, `Rabbit Memo Pad Notes`, `Back to Rabbit Hub` |
| Settings | [`390-14-settings.png`](../state/one-thing-two-names-2026-12-16/390-14-settings.png) | [`1280-14-settings.png`](../state/one-thing-two-names-2026-12-16/1280-14-settings.png) | `Workspace Configuration & Master Preferences`, `Settings & Preferences`, `Farm & Breeder Identity`, `Workspace Identity`, `Farm & Identity`, `Workspace / Farm / Rabbitry Name`, `Breeder Name (for Pedigrees)`, `No external backup exported yet`, `Open Backup Hub`, `Backup, Install & Shortcuts` |
| Import / Export Hub | [`390-15-import-export.png`](../state/one-thing-two-names-2026-12-16/390-15-import-export.png) | [`1280-15-import-export.png`](../state/one-thing-two-names-2026-12-16/1280-15-import-export.png) | `Import / Export Hub`, `Workspace Records`, `293 animals · 3 breedings / 1 species · 7 chores`, `System Backup`, `Complete Archive (.ZIP)`, `Timestamped Full Backup (.JSON)`, `Herd Records Spreadsheet (.CSV)`, `Database Only (.JSON, Skip Photos)`, `Import Herd Roster (.CSV)`, `Export Rabbit Herd Roster Spreadsheet (.CSV)`, `Export Rabbit Kindling & Litter Records Spreadsheet (.CSV)`, `Kindling & Litter Records Spreadsheet` |
| About | [`390-16-about.png`](../state/one-thing-two-names-2026-12-16/390-16-about.png) | [`1280-16-about.png`](../state/one-thing-two-names-2026-12-16/1280-16-about.png) | About dialog; backup/export wording read in source |
| Add Rabbit | [`390-17-add-rabbit.png`](../state/one-thing-two-names-2026-12-16/390-17-add-rabbit.png) | [`1280-17-add-rabbit.png`](../state/one-thing-two-names-2026-12-16/1280-17-add-rabbit.png) | Heading `Add Rabbit Record`; dialog aria-label `Register Rabbit` |

### Group 1 — The same action named two ways

| # | Words (exact) | Screen and control where each appears | File that holds each string | Harmless or misleading? | Open choice for Kim |
| --- | --- | --- | --- | --- | --- |
| A1 | `Add Rabbit` / `Add Rabbit Record` / `Register Rabbit` | Herd header button; Add Rabbit dialog heading; Add Rabbit dialog aria-label | `src/components/HerdScreen.tsx:1548`; `src/components/AnimalEditorModal.tsx:994`; `src/components/AnimalEditorModal.tsx:983` | **Harmless.** Same action; the aria name is a third label a screen reader hears. | Keep one label for the button, heading and dialog name, or keep the heading longer than the button. |
| A2 | `Add a chore` / `Add Chore` | Tasks screen button; Dashboard task block button | `src/components/TasksScreen.tsx:328`; `src/components/SpeciesHubBlocks.tsx:550` | **Harmless.** Same action, sentence case vs title case. | Choose one capitalization and one verb form for both doors. |
| A3 | `Open Breeding Lab` / `Rabbit Pairing & Breeding Notes` / `Rabbit Breeding & Kindling Ledger` | Dashboard pairings block button; Breeding screen left heading; Breeding ledger heading | `src/components/speciesDashboard/SpeciesBreedingsBlock.tsx:86`; `src/components/breeding/PairingLoggerSection.tsx:189-191`; `src/components/breeding/BreedingLedgerSection.tsx:50-55` | **Harmless.** “Breeding Lab” is a nickname for the Breeding screen; the two headings name the logger and the ledger. | Keep “Breeding Lab” as a nickname, or name the screen the same way everywhere. |
| A4 | `Open Backup Hub` / `Import / Export Hub` / `Backup, Install & Shortcuts` | Settings backup warning button; Import / Export Hub title; Settings section heading | `src/components/settings-sync/SettingsOverviewPanel.tsx:389`; `src/components/hub/HubHeader.tsx:119`; `src/components/settings-sync/settingsSyncTypes.tsx:100-107` | **Misleading.** “Backup Hub” and “Import / Export Hub” sound like two different places; the button opens the hub’s backup tab. | Choose whether the door names the hub or the backup tab, and whether the Settings section keeps “Backup” in its name. |
| A5 | `Start over: erase everything in this browser` / `Erase everything in this browser` | Settings danger-zone heading; confirmation button | `src/components/FactoryResetPanel.tsx:124`; `src/components/FactoryResetPanel.tsx:174` | **Harmless.** Same destructive action, heading vs button. | Keep the heading as the warning and the button as the action, or use one phrase. |
| A6 | `Export Rabbit Herd Roster Spreadsheet (.CSV)` / `Herd Records Spreadsheet (.CSV)` / `Import Herd Roster (.CSV)` | Import / Export Hub exporter button; Import / Export Hub backup panel button; Import / Export Hub import button | `src/components/importExport/ExportersSection.tsx:328-334` + `src/domain/exporters/registry.ts:104`; `src/components/hub/HubBackupPanel.tsx:380`; `src/components/hub/HubImportsPanel.tsx:401,409` | **Misleading.** A keeper can think the roster export and the herd-records export are two files, or that Import Herd Roster expects a different file from the one the app exports. | Choose one name for the CSV file and use it on the export button, the backup panel and the import button. |

### Group 2 — The same field named two ways

| # | Words (exact) | Screen and control where each appears | File that holds each string | Harmless or misleading? | Open choice for Kim |
| --- | --- | --- | --- | --- | --- |
| B1 | `Weight (decimal lbs)` / `Weight Check (lbs)` / `Current: 10 lb 9 oz` | Edit Animal weight label beside unit select `lbs / oz`; Bench quick-add label; Bench current-weight line | `src/components/AnimalEditorModal.tsx:1250` + `src/domain/models/helpers.ts:624-637`; `src/components/BenchScreen.tsx:981,984` | **Misleading.** “decimal lbs” tells the keeper to type 10.25 while the selector beside it says `lbs / oz`; Bench calls the same measure `lbs` and displays pounds and ounces. | Choose one unit story for weight entry (decimal pounds, pounds and ounces, or a unit selector that matches the label) and use it on both screens. |
| B2 | `Herd status` / `Herd Status` | Herd filter label; Edit Animal field label | `src/components/HerdScreen.tsx:1292,1296`; `src/components/herd/AnimalEditorSections.tsx:379` | **Misleading.** The filter offers `Active`, `Cull list` and `Archived`; the field offers `Kit`, `Active`, `Junior`, `Retired`, `Archived`, `Sold` and `Deceased`. Same words, different option sets. | Choose whether the filter is “Herd status” or a different scope name, and whether the field keeps “Herd Status”. |
| B3 | `Birth Date` / `DOB` / `Sort: Newest DOB` | Edit Animal field; animal record line; Herd sort option | `src/components/AnimalEditorModal.tsx:1220`; `src/components/herd/AnimalProfileView.tsx:595`; `src/components/HerdScreen.tsx:1393` | **Harmless.** Standard synonym; a keeper reads both as the animal’s date of birth. | Keep both, or use “Birth Date” in the form and “DOB” in read-only lines. |
| B4 | `Ear Tattoo / Tag ID` / `Ear #` / `ID` | Edit Animal field; Herd card warning `· Ear # to fix`; Herd search placeholder `Name, ID, breed…` | `src/domain/models/helpers.ts:673-674`; `src/components/herd/HerdListCard.tsx:290`; `src/components/HerdScreen.tsx:1272` | **Misleading.** “ID” in search can be read as the record ID; “Ear #” is the same ear tattoo/tag field. | Choose one short name for the ear tattoo/tag field and use it in search, cards and the editor. |
| B5 | `Sire (Buck)` / `Dam (Doe)` / `Buck` / `Doe` / `Stud / Service Fee` | Edit Animal parent fields; Herd sex filter; Kindling dialog fee field | `src/components/herd/AnimalEditorSections.tsx:1021,1069`; `src/components/HerdScreen.tsx:1318-1319`; `src/components/breeding/LitterOutcomeModal.tsx:505,514-515` | **Misleading.** Buck and Doe are the species sex words; Sire and Dam are parent roles; Stud appears only in the fee field. A keeper may think Stud is a different animal from a Buck. | Choose whether the fee field says “Buck / Service Fee” or “Stud / Service Fee”, and whether parent fields keep the sex word in parentheses. |
| B6 | `Owner` / `Breeder` / `Workspace / Farm / Rabbitry Name` | Edit Animal More details fields; Settings identity field | `src/components/AnimalEditorModal.tsx:1428,1451`; `src/components/settings-sync/IdentitySection.tsx:134,151`; `src/components/herd/HerdOverlays.tsx:270-271` | **Misleading.** Owner is prefilled from the workspace name while Breeder is prefilled from the breeder name; a keeper can think Owner is a person and Breeder is the farm. | Choose what Owner means on an animal record and whether the default should come from the workspace name or the breeder name. |
| B7 | `Chore Date` / `Due` / `Due / Overdue Task` | Bench quick-add field; Breeding ledger row; Home due-task alert | `src/components/BenchScreen.tsx:542`; `src/components/breeding/BreedingLedgerSection.tsx:162`; `src/components/HomeSpeciesScreen.tsx:1057` | **Harmless.** “Chore Date” and “Due” both name the date a task is due; the Home alert names the overdue state. | Keep “Chore Date” on Bench and “Due” on task rows, or use one field name. |

### Group 3 — The same object named two ways

| # | Words (exact) | Screen and control where each appears | File that holds each string | Harmless or misleading? | Open choice for Kim |
| --- | --- | --- | --- | --- | --- |
| C1 | `Archived` / `Retired` / `Archived (Pedigree Retained)` / `Cull — remove from breeding` | Herd dropdown `Archived (282)` and sentence `Active hides 282 retired.`; archived record header; Edit Animal status, archived checkbox and cull box | `src/components/HerdScreen.tsx:733,1305`; `src/components/herd/AnimalProfileView.tsx:584-585`; `src/components/herd/AnimalEditorSections.tsx:379,387-405,666,851`; `src/domain/models/helpers.ts:42-49` | **Misleading.** Archived is the list scope for Retired, Sold, Deceased and Archived-status records; the same record shows `Retired` and `Archived (Pedigree Retained)` at once; Cull is another switch out of the active herd. | Choose what `Archived` means in the list scope, what `Retired` means as a status, and whether Cull is a status, a flag or a separate action. |
| C2 | `Kindling` / `Litter` / `Kits` / `Offspring` | Breeding headings and ledger; kindling dialog; animal record `Recorded Kits`; exporter list `Kindling & Litter Records Spreadsheet` | `src/components/breeding/BreedingLedgerSection.tsx:50-55`; `src/components/breeding/LitterOutcomeModal.tsx:206,256,339,931`; `src/components/herd/AnimalProfileView.tsx:934`; `src/domain/exporters/registry.ts:160` | **Misleading.** One birth event is called kindling and litter; the young are called kits and offspring. A keeper can think a litter and a kindling are two records, or that kits and offspring are different animals. | Choose one word for the birth event and one word for the young animals, or state where each word applies. |
| C3 | `Task` / `Chore` / `Agenda` | Home `Workspace Agenda — Next 7 Days` and `Due / Overdue Task`; Dashboard `Rabbit Master Task List` and `Add Chore`; Tasks `Tasks — Rabbit` and `Add a chore`; Bench `Chore Date` | `src/components/HomeSpeciesScreen.tsx:540,553,1057`; `src/components/SpeciesHubBlocks.tsx:459,550`; `src/components/TasksScreen.tsx:279,328`; `src/components/BenchScreen.tsx:542` | **Misleading.** The same to-do item is a task, a chore and an agenda entry; a keeper can think the Agenda, Task List and Chores are three lists. | Choose one noun for a to-do item and one name for the list, or say which screen shows which view. |
| C4 | `Care Journal` / `Care Log` / `Care records` / `Quick Bench Note` | Animal record `Weights & Care Journal`; Bench `Quick Bench Note (optional — saves to this animal's Care Log)`; Delete Animal dialog `Care records`; Import preview `Weights & Care Logs` | `src/components/herd/HerdCareJournal.tsx:145,181,233,236`; `src/components/BenchScreen.tsx:1237`; `src/components/animalEditor/DeleteAnimalDialog.tsx:42`; `src/components/external-importer/ImportPreviewSection.tsx:94` | **Harmless.** All name the same care history; the different words fit the surface (journal, log, records, quick note). | Keep the surface names, or use “Care Log” everywhere and keep “Quick Bench Note” as the action. |
| C5 | `Backup` / `Export` / `Archive` / `Snapshot` | Settings `No external backup exported yet` and `Open Backup Hub`; Import / Export Hub `System Backup`, `Complete Archive (.ZIP)`, `Timestamped Full Backup (.JSON)`, `Database Only (.JSON, Skip Photos)`; About dialog; exporter note `A spreadsheet is not a backup` | `src/domain/backupStatus.ts:473,495-497`; `src/components/hub/HubBackupPanel.tsx:303,333,348,364,380`; `src/components/AboutModal.tsx:133`; `src/components/importExport/ExportersSection.tsx:124` | **Misleading.** Backup, export, archive and snapshot sound like four different safety copies; some are the same file and some are not a backup at all. | Choose which words mean a full restorable copy, which mean a spreadsheet export, and whether “archive” means a ZIP backup or an archived animal. |
| C6 | `Workspace` / `Herd` / `Hub` / `Farm` / `Rabbitry` / `Stock` | Home `Workspace Agenda`; Dashboard `Species Workspace Hub`; Herd `Rabbit Herd`; Tasks `Back to Workspace`; Bench `Rabbit Hub`, `All Housed Stock (Active, Junior, Retired)`; Memo `Back to Rabbit Hub`; Settings `Workspace / Farm / Rabbitry Name`; Import / Export `Workspace Records` | `src/components/HomeSpeciesScreen.tsx:540,553`; `src/components/SpeciesDashboardScreen.tsx:756,1029`; `src/components/TasksScreen.tsx:289`; `src/components/BenchScreen.tsx:508,608`; `src/components/SpeciesMemoScreen.tsx:224`; `src/components/herd/AnimalProfileView.tsx:268`; `src/components/settings-sync/IdentitySection.tsx:134`; `src/components/hub/HubHeader.tsx:150` | **Misleading.** Workspace can mean the whole app or one species’ record set; Hub, Herd and Workspace are used for the same back destination; Stock is another word for the herd. | Choose what `Workspace` means (all species vs one species), and whether the species home is `Hub` or `Herd`. |
| C7 | `Memo Pad` / `Notes` / `Animal Notes` | Memo screen `Rabbit Memo Pad` and `Rabbit Memo Pad Notes`; Home `Memo Pad Notes`; Edit Animal `Animal Notes`; animal record `Notes:` | `src/components/SpeciesMemoScreen.tsx:224,456`; `src/components/HomeSpeciesScreen.tsx:1123`; `src/components/AnimalEditorModal.tsx:1470`; `src/components/herd/AnimalProfileView.tsx:1401` | **Misleading.** Memo Pad Notes are workspace notes; Animal Notes are one animal’s notes; the bare word `Notes` on the record does not say which. | Choose whether the animal field is `Animal Notes` on the record too, and whether the workspace memo keeps `Memo Pad`. |
| C8 | `Due` / `Expected Kindling` / `Actual Kindling Date` | Breeding ledger `Bred … · Due …`; Dashboard `Expected Kindling: Dec 18, 2026`; kindling dialog `Actual Kindling Date` | `src/components/breeding/BreedingLedgerSection.tsx:162`; `src/components/speciesDashboard/SpeciesBreedingsBlock.tsx:120`; `src/components/breeding/LitterOutcomeModal.tsx:256` | **Harmless.** Due and Expected Kindling name the projected date; Actual Kindling Date names the real date. The context makes the difference clear. | Keep the three labels, or say `Expected Kindling` on the ledger row too. |
| C9 | `Palpated / Confirmed Pregnant` / `Palpated Positive` | Breeding status control; kindling dialog status | `src/components/breeding/PairingLoggerSection.tsx:401-403`; `src/domain/models/helpers.ts:56`; `src/domain/models/primitives.ts:113` | **Harmless.** Same breeding status; one is a longer explanation, one is the stored label. | Keep `Palpated Positive` as the status and the longer phrase as help text, or use one phrase. |
| C10 | `Active` / `All Housed Stock (Active, Junior, Retired)` | Herd filter `Active (11)`; Edit Animal `Herd Status` option `Active`; Bench `All Housed Stock (Active, Junior, Retired)` | `src/components/HerdScreen.tsx:1301`; `src/domain/models/helpers.ts:42-49`; `src/components/BenchScreen.tsx:608` | **Misleading.** In the Herd filter `Active` means not archived or cull-listed; in the status field `Active` is one of seven statuses; Bench’s `All Housed Stock` includes Active, Junior and Retired. | Choose whether the Herd filter says `Active herd` or `Current`, and whether Bench names the same set. |

## PART 2 — FOR AI / DEVELOPERS

### Build and method

- Build: `npm run build` on `HEAD` `90ff630dd` (branch `job-23-one-thing-two-names`), keeper
  direction, base `/`; `dist/build.json` reads entry `assets/index-u8sLUt8e.js`, `builtAt`
  `2026-12-16T07:24:24.063Z`, `dev: false`.
- Server: `dist/` copied to `/tmp/serve` and served with `python3 -m http.server 3008 --directory
  /tmp/serve --bind 0.0.0.0`; preview host
  `pv-1fc30ac7bb86-agent37-74b23d81-8709-4832-bcb0-d85cf97e8fb7.freebuff.site`.
- Browser: Playwright headless Chromium through the app browser tools. One seeded Rabbit workspace
  (`Names Walk 390`: 293 sample animals, 327 records, 11 Active, 282 Archived, 3 breedings,
  7 chores) was walked at **390 × 844**, then the same tab was resized to **1280 × 900**.
- Screens walked: Home, Dashboard, Herd Active, Herd Archived, archived animal record, Edit Animal,
  Edit Animal with More details open, Breeding, kindling dialog, Pedigree, Tasks, Bench, Memo Pad,
  Settings, Import / Export Hub, About, Add Rabbit. 34 screenshots under
  [`docs/agent/state/one-thing-two-names-2026-12-16/`](../state/one-thing-two-names-2026-12-16/).
- `origin/main` was **red** at `90ff630dd` when this branch was cut: CI run `49615610669` failed
  job `Test, Typecheck & Build`; Deploy to GitHub Pages run `49616069891` failed job `build`
  (`152798456974`). The branch was pushed and not landed through the Merge Train.

### Source anchors

- Archived/retired/cull: `src/components/HerdScreen.tsx:733` (`Active hides`), `:1292,1296`
  (`Herd status`), `:1301` (`Active`), `:1305` (`Archived`); `src/components/herd/HerdListCard.tsx:101,182-183,290`;
  `src/components/herd/AnimalProfileView.tsx:584-585`; `src/components/herd/AnimalEditorSections.tsx:379,387-405,666,851`;
  `src/domain/models/helpers.ts:42-49`.
- Weight: `src/components/AnimalEditorModal.tsx:1250`; `src/domain/models/helpers.ts:624-637`;
  `src/components/BenchScreen.tsx:981,984`; `src/components/herd/HerdCareJournal.tsx:233,236`.
- Buck/doe/sire/dam/stud: `src/components/herd/AnimalEditorSections.tsx:1021,1069`;
  `src/components/HerdScreen.tsx:1318-1319`; `src/components/breeding/LitterOutcomeModal.tsx:505,514-515`;
  `src/domain/models/primitives.ts:113`; `src/domain/models/helpers.ts:53-59`.
- Ear/tag/ID: `src/domain/models/helpers.ts:673-674`; `src/components/HerdScreen.tsx:1272`;
  `src/components/herd/HerdListCard.tsx:290`; `src/components/EarNumberCollisionDialog.tsx:74,119`.
- Kindling/litter/kits/offspring: `src/components/breeding/BreedingLedgerSection.tsx:50-55,162,274`;
  `src/components/breeding/LitterOutcomeModal.tsx:206,256,339,387,931`;
  `src/components/herd/AnimalProfileView.tsx:934`; `src/domain/exporters/registry.ts:160`;
  `src/domain/sampleData.ts:1162,1210`.
- Tasks/chores/agenda: `src/components/TasksScreen.tsx:279,289,328`;
  `src/components/SpeciesHubBlocks.tsx:459,550`; `src/components/HomeSpeciesScreen.tsx:540,553,1057`;
  `src/components/BenchScreen.tsx:542`.
- Breeding/pairing: `src/components/breeding/PairingLoggerSection.tsx:189-191,416`;
  `src/components/breeding/BreedingLedgerSection.tsx:50-55,162,274`;
  `src/components/speciesDashboard/SpeciesBreedingsBlock.tsx:66,86,120`.
- Care: `src/components/herd/HerdCareJournal.tsx:145,181,233,236`;
  `src/components/BenchScreen.tsx:1237`; `src/components/animalEditor/DeleteAnimalDialog.tsx:42`;
  `src/components/external-importer/ImportPreviewSection.tsx:94`.
- Backup/export/archive: `src/domain/backupStatus.ts:473,495-497`;
  `src/components/hub/HubBackupPanel.tsx:303,333,348,364,380`;
  `src/components/AboutModal.tsx:133`; `src/components/importExport/ExportersSection.tsx:124,328-334`;
  `src/components/hub/HubImportsPanel.tsx:401,409`; `src/domain/exporters/registry.ts:104,160`.
- Workspace/herd/hub/farm/stock: `src/components/HomeSpeciesScreen.tsx:540,553`;
  `src/components/SpeciesDashboardScreen.tsx:756,1029`; `src/components/TasksScreen.tsx:289`;
  `src/components/BenchScreen.tsx:508,608,810`; `src/components/SpeciesMemoScreen.tsx:224`;
  `src/components/herd/AnimalProfileView.tsx:268`; `src/components/settings-sync/IdentitySection.tsx:102,134,151`;
  `src/components/settings-sync/SettingsOverviewPanel.tsx:96,109,304,389`;
  `src/components/settings-sync/useSettingsSyncBindings.tsx:730,755`;
  `src/components/hub/HubHeader.tsx:119,150`.
- Memo/notes: `src/components/SpeciesMemoScreen.tsx:224,456`;
  `src/components/HomeSpeciesScreen.tsx:1123`; `src/components/AnimalEditorModal.tsx:1470`;
  `src/components/herd/AnimalProfileView.tsx:1401`.
- Dates/status: `src/components/breeding/BreedingLedgerSection.tsx:162`;
  `src/components/speciesDashboard/SpeciesBreedingsBlock.tsx:120`;
  `src/components/breeding/LitterOutcomeModal.tsx:256`;
  `src/components/breeding/PairingLoggerSection.tsx:401-403`;
  `src/domain/models/helpers.ts:53-59`; `src/domain/models/primitives.ts:113`.
- Add Rabbit: `src/components/HerdScreen.tsx:1548`; `src/components/AnimalEditorModal.tsx:983,994`.

### Source-only strings not reached in the browser

- `src/components/herd/HerdListCard.tsx:101` — `No ${speciesName} has been archived yet. Retired,
  archived, sold and deceased records show here.` (Archived empty state; the sample workspace has
  282 archived records, so the empty state was not reached.)
- `src/components/EarNumberCollisionDialog.tsx:74,119` — duplicate ear-number dialog; not opened.
- `src/components/animalEditor/DeleteAnimalDialog.tsx:42,125,131` — `Care records` and delete
  wording; not opened.
- `src/components/herd/AnimalEditorOffloadPrompt.tsx:46,80` — Sold/Deceased offload prompt; not
  opened.
- `src/components/ColdStoreModal.tsx:132-136,267` and `src/hooks/useOpfsColdOffload.ts:116` —
  Offloaded animals dialog; not opened.
- `src/components/AboutModal.tsx:133` — About backup/export wording; the About screenshot was
  captured, but the exact line was read in source.

### What this walk does not prove

- A real phone, a real thumb or a screen reader.
- Hidden modules omitted from the keeper build (Shows, E-Legs, Reports, Economics, CRM, Feed,
  Judge, Genetics, Journal, Calendar, Admin and the rest).
- The duplicate ear-number dialog, Delete Animal dialog, Sold/Deceased offload prompt, Offloaded
  animals dialog, Archived empty state and exporter subject-list text in a browser.
- That any wording choice is right for Kim; this page records the pairs and leaves every choice
  open.
