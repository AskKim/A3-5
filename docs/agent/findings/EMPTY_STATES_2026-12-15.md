SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# Empty states — 2026-12-15 browser walk

**Last-Edited Timestamp:** 2026-12-15

## PART 1 — FOR HUMANS

An empty state is what a screen or panel shows when it has nothing to list. A good one says two things: why it is empty, and what to do next. This page records every empty state I could reach in the production app, in headless Chromium at 390 × 844 and 1280 × 900.

I changed no code, no gate, no ceiling and no count. This is a look-and-record job.

**The count:** I checked 32 empty states on 11 screens. 24 pass, 8 fail. Three more branches could not be reached and are listed at the end with the reason. Rows 7, 18 and 26 below were fixed on 2026-12-15 in `c21c7643e`; the walk's original verdict is kept for history.

### Herd

Reached on a fresh Rabbit-only workspace with the empty setup option, then one Doe (`Juniper`, `ESW-001`) saved for the filter and search states. Herd is an active module in the keeper build.

| # | State and how I reached it | Exact words on screen | Verdict | Screenshots |
| --- | --- | --- | --- | --- |
| 1 | Empty herd: fresh workspace, Herd. | `No rabbit in your herd yet. Add the first one to start.` + `Register First Rabbit` | **Pass.** Names the cause and gives the first action. | [390](../state/empty-states-2026-12-15/01-herd-empty-390.png) · [1280](../state/empty-states-2026-12-15/01-herd-empty-1280.png) |
| 2 | Archived list empty: fresh workspace, Herd status `Archived (0)`. | `No rabbit has been archived yet. Retired, sold and deceased records show here.` + `+ Add Rabbit` | **Pass.** Says what is missing and what will appear here; the add door stays on screen. | [390](../state/empty-states-2026-12-15/02-herd-archived-empty-390.png) · [1280](../state/empty-states-2026-12-15/02-herd-archived-empty-1280.png) |
| 3 | Filter with no match: one Doe saved, `Bucks (0)` chip selected. | `No rabbit records match this filter.` | **Pass.** Names the filter cause; the selected `Bucks (0)` chip and the `Does (1)` chip are on screen, so the next control is visible. | [390](../state/empty-states-2026-12-15/03-herd-filter-no-match-390.png) · [1280](../state/empty-states-2026-12-15/03-herd-filter-no-match-1280.png) |
| 4 | Search with no match: one Doe saved, search `zzz`. | `No rabbit records match this filter.` + `Clear Search “zzz”` | **Pass.** Names the search result and gives a clear button. | [390](../state/empty-states-2026-12-15/04-herd-search-no-match-390.png) · [1280](../state/empty-states-2026-12-15/04-herd-search-no-match-1280.png) |

### Animal record

Reached by saving one Doe (`Juniper`, `ESW-001`) from Herd and opening her record. The record is part of the active Herd module.

| # | State and how I reached it | Exact words on screen | Verdict | Screenshots |
| --- | --- | --- | --- | --- |
| 5 | Care journal empty: open Juniper's record, `Weights, Show Legs & Care Journal (0 entries)`. | `No care or weight entries yet. Use Log Weight / Care above to add the first entry.` | **Pass.** Names the cause and the button above it. | [390](../state/empty-states-2026-12-15/05-animal-care-journal-empty-390.png) · [1280](../state/empty-states-2026-12-15/05-animal-care-journal-empty-1280.png) |
| 6 | Breeding panel empty: open Juniper's record, `Breeding`. | `No breeding recorded for Juniper yet.` + `+ Start a breeding` | **Pass.** Names the animal and gives the action. | [390](../state/empty-states-2026-12-15/06-animal-breeding-empty-390.png) · [1280](../state/empty-states-2026-12-15/06-animal-breeding-empty-1280.png) |
| 7 | Parent slots empty: open Juniper's record, `Direct Lineage`, no sire or dam. | `Unknown / Foundation` under `Sire (Buck)` and under `Dam (Doe)` | **Fail** (walk). **Fixed 2026-12-15 in `c21c7643e`:** the slots now read `No sire is recorded yet. One parent is missing — use Edit Details or Pedigree Tree to add or link one.` and `No dam is recorded yet. One parent is missing — use Edit Details or Pedigree Tree to add or link one.` | [390](../state/empty-states-2026-12-15/07-animal-parents-unknown-390.png) · [1280](../state/empty-states-2026-12-15/07-animal-parents-unknown-1280.png) |

### Breeding

Reached on a fresh Rabbit-only workspace, Breeding. No animal is saved for these two states.

| # | State and how I reached it | Exact words on screen | Verdict | Screenshots |
| --- | --- | --- | --- | --- |
| 8 | Empty herd note: fresh workspace, Breeding, no animals. | `Nothing is registered in the Rabbit herd yet. Type a Buck and a Doe below — each name is added to the herd marked Needs Attention, so you can fill in its details later. You can also add animals first in Herd.` | **Pass.** Says why the pickers are empty and gives both routes: type the two names here, or add animals in Herd. | [390](../state/empty-states-2026-12-15/08-breeding-empty-herd-note-390.png) · [1280](../state/empty-states-2026-12-15/08-breeding-empty-herd-note-1280.png) |
| 9 | Chore preview empty: fresh workspace, Breeding, `Auto-cascade Master Task List chores` checked, no parents picked. | `To preview the chores, pick a Buck and a Doe.` | **Pass.** Names the two missing inputs and the checkbox stays on screen. | [390](../state/empty-states-2026-12-15/09-breeding-chore-preview-empty-390.png) · [1280](../state/empty-states-2026-12-15/09-breeding-chore-preview-empty-1280.png) |

**Not reached:** the branch that would say `No Master Task List chores are set up for this species yet.` I removed every milestone in `Edit Rabbit Schedule, Weight Unit & Milestones` and saved; the preview still listed chores. The generator always adds a weaning chore when `weanDaysAfterBirth > 0`, and the editor's minimum wean age is 1 day, so this sentence is dead code in the shipped UI. It is not counted.

### Kindling

Reached on a fresh Rabbit-only workspace, Breeding, then the `Rabbit Breeding & Kindling Ledger` panel. The second state has one pairing logged through the logger.

| # | State and how I reached it | Exact words on screen | Verdict | Screenshots |
| --- | --- | --- | --- | --- |
| 10 | Ledger empty: fresh workspace, Breeding, ledger `(0)`. | `No rabbit pairings recorded yet. Use the pairing logger above to log the first pairing.` | **Pass.** Names the cause and points to the logger above. | [390](../state/empty-states-2026-12-15/11-kindling-ledger-empty-390.png) · [1280](../state/empty-states-2026-12-15/11-kindling-ledger-empty-1280.png) |
| 11 | Ledger filter no match: one pairing saved, ledger search `zzz`. | `No rabbit pairings matched your filter.` + `Reset Ledger Filter` | **Pass.** Names the filter and gives a reset button. | [390](../state/empty-states-2026-12-15/12-kindling-ledger-filter-no-match-390.png) · [1280](../state/empty-states-2026-12-15/12-kindling-ledger-filter-no-match-1280.png) |

### Shows

Reached on a fresh Rabbit-only workspace with the `shows` module override on, Shows. Shows is hidden in the keeper build.

| # | State and how I reached it | Exact words on screen | Verdict | Screenshots |
| --- | --- | --- | --- | --- |
| 12 | Empty shows list: fresh workspace, Shows. | `No shows scheduled. Click “Add Show” to track entries, placements, awards, judge notes, and E-Leg certificates.` | **Pass.** Names the cause and the `Add Show` button sits above it. | [390](../state/empty-states-2026-12-15/13-shows-list-empty-390.png) · [1280](../state/empty-states-2026-12-15/13-shows-list-empty-1280.png) |
| 13 | Show editor with no animals: fresh workspace, Shows, `Add Show`. | `No rabbit animals recorded yet. Add one in the Herd tab, then pick it here for the show string.` | **Pass.** Names the cause and the Herd route. | [390](../state/empty-states-2026-12-15/14-shows-editor-no-animals-390.png) · [1280](../state/empty-states-2026-12-15/14-shows-editor-no-animals-1280.png) |

**Not reached:** the Show editor's archived-only picker would say `No active rabbit animals to pick. Tick Include Sold / Deceased / Archived stock above to show archived animals.` After I archived Juniper and opened `Add Show`, she still appeared in the Show String picker and the Include checkbox stayed hidden. `ShowsScreen` passes the full `animals` list as `activeAnimals` (`src/components/ShowsScreen.tsx:713`), so the archived-only branch cannot be reached and an archived animal is offered as active. Evidence: [390](../state/empty-states-2026-12-15/not-reached-shows-archived-picker-390.png) · [1280](../state/empty-states-2026-12-15/not-reached-shows-archived-picker-1280.png).

### Legs

Reached on a fresh Rabbit-only workspace with the `e-legs` module override on, E-Legs. E-Legs is hidden in the keeper build. The second state has one saved Doe (`Juniper`, `ESW-001`) with no show entry.

| # | State and how I reached it | Exact words on screen | Verdict | Screenshots |
| --- | --- | --- | --- | --- |
| 14 | Empty herd: fresh workspace, E-Legs. | `No animals yet for Rabbit. Add one in the herd first.` | **Pass.** Names the species, the cause and the Herd route. | [390](../state/empty-states-2026-12-15/16-legs-empty-herd-390.png) · [1280](../state/empty-states-2026-12-15/16-legs-empty-herd-1280.png) |
| 15 | Leg row with no judge, no certificate number and no stored certificate: one Doe saved, no show entry. | `Judges: none yet` · `Certificates: none yet` · `No E-Leg certificates stored.` · `Enter this animal in a show before adding a certificate.` (with disabled `Add certificate`) | **Pass.** Each empty field says so, and the disabled add button says why it is disabled. | [390](../state/empty-states-2026-12-15/17-legs-row-no-data-390.png) · [1280](../state/empty-states-2026-12-15/17-legs-row-no-data-1280.png) |

### Tasks

Reached on a fresh Rabbit-only workspace, Tasks, with the `Open` and `Done` filters.

| # | State and how I reached it | Exact words on screen | Verdict | Screenshots |
| --- | --- | --- | --- | --- |
| 16 | Open filter empty: fresh workspace, Tasks, `Open`. | `No chores here — add one above and it joins the hub board.` | **Pass.** Names the cause and the `Add a chore` button above it. | [390](../state/empty-states-2026-12-15/18-tasks-open-empty-390.png) · [1280](../state/empty-states-2026-12-15/18-tasks-open-empty-1280.png) |
| 17 | Done filter empty: fresh workspace, Tasks, `Done`. | `No chores are ticked off yet.` | **Pass.** Names the filter state; `Open`, `Done` and `All` stay on screen. | [390](../state/empty-states-2026-12-15/19-tasks-done-empty-390.png) · [1280](../state/empty-states-2026-12-15/19-tasks-done-empty-1280.png) |

### Reports

Reached on a fresh Rabbit-only workspace with the `reports` module override on, Reports. Reports is hidden in the keeper build. The row-search state has one saved Doe.

| # | State and how I reached it | Exact words on screen | Verdict | Screenshots |
| --- | --- | --- | --- | --- |
| 18 | Empty report table: fresh workspace, Reports, `Rabbit Roster Report`. | `No rabbit records matched this report.` | **Fail** (walk). **Fixed 2026-12-15 in `c21c7643e`:** an empty herd reads `The rabbit herd is empty. Use Register First Rabbit in Herd to add the first record.`; a report with no rows on a non-empty herd reads `This report has nothing to list yet. Add rabbit records in the workspace, then check this report again.` | [390](../state/empty-states-2026-12-15/20-reports-table-empty-390.png) · [1280](../state/empty-states-2026-12-15/20-reports-table-empty-1280.png) |
| 19 | Report catalogue search no match: fresh workspace, Reports, directory search `zzz`. | `No report templates matched “zzz”.` + `Show all 28 reports` | **Pass.** Names the search and gives a way back to all reports. | [390](../state/empty-states-2026-12-15/21-reports-catalog-search-no-match-390.png) · [1280](../state/empty-states-2026-12-15/21-reports-catalog-search-no-match-1280.png) |
| 20 | Report rows search no match: one Doe saved, `Rabbit Roster Report`, row search `zzz`. | `No rows in Rabbit Roster Report matched "zzz".` + `Reset Filters` | **Pass.** Names the report and the search text, and gives a reset button. | [390](../state/empty-states-2026-12-15/22-reports-row-search-no-match-390.png) · [1280](../state/empty-states-2026-12-15/22-reports-row-search-no-match-1280.png) |

**Not reached:** the zero-species branch in `ReportsScreen` (`No species added yet…`) cannot be reached from the UI because the last species cannot be removed; the species editor refuses with `At least one species must remain in your workspace.` It is not counted.

### Economics

Reached on a fresh Rabbit-only workspace with `reports`, `economics` and `admin` module overrides on, plus `youth-4h-books` on and `youth-ffa-books` left hidden. Economics, Reports and the youth book modules are hidden in the keeper build. One ledger entry (`Pellets 50 lb`, expense `$45.50`) is saved for the ledger filter state and remains in the later screenshots.

| # | State and how I reached it | Exact words on screen | Verdict | Screenshots |
| --- | --- | --- | --- | --- |
| 21 | Ledger empty: fresh workspace, Economics, `Expenses, Receipts & P&L (0)`. | `No ledger entries match the current filter. Record bedding, vet bills, equipment, show entries, or sales with compressed receipt photos.` + `This module has no sample data. The sample herd fills Herd, Breeding, Tasks and Shows only, so this screen starts empty.` + `Add First Ledger Entry` | **Fail.** Blames a filter that was never set. The card also offers `Add First Ledger Entry` and the sample-data note, but the first sentence gives the wrong reason. | [390](../state/empty-states-2026-12-15/23-economics-ledger-empty-390.png) · [1280](../state/empty-states-2026-12-15/23-economics-ledger-empty-1280.png) |
| 22 | Ledger filter no match: one entry saved, ledger search `zzz`. | `No ledger entries match the current filter. Record bedding, vet bills, equipment, show entries, or sales with compressed receipt photos.` + `Clear` + `Add First Ledger Entry` | **Pass.** Names the filter, and `Clear` and the search clear control are on screen. (The card still says `Add First Ledger Entry` while one entry exists behind the filter.) | [390](../state/empty-states-2026-12-15/24-economics-ledger-filter-no-match-390.png) · [1280](../state/empty-states-2026-12-15/24-economics-ledger-filter-no-match-1280.png) |
| 23 | Per Litter margins empty: `Automated Net Profit & Loss Margins`, `Per Litter (0)`. | `No breeding / litter records found for this species and date window yet.` | **Fail.** Names the species and date window, but gives no next step: nothing says to log a breeding or where the date window is. | [390](../state/empty-states-2026-12-15/25-economics-margins-litter-empty-390.png) · [1280](../state/empty-states-2026-12-15/25-economics-margins-litter-empty-1280.png) |
| 24 | Per Animal margins empty: `Per Animal (0)`. | `No individual animals have financial revenue or expenses in this window yet.` | **Fail.** Names the window, but gives no next step: nothing says to link a ledger entry to an animal or record a sale or purchase. | [390](../state/empty-states-2026-12-15/26-economics-margins-animal-empty-390.png) · [1280](../state/empty-states-2026-12-15/26-economics-margins-animal-empty-1280.png) |
| 25 | Processing tab empty: `Meat & Pelt Yields (0)`. | `No meat or pelt processing logs recorded for Rabbit yet. Track scheduled butcher dates, live vs. dressed carcass yields, and pelt grades.` + `Schedule or Log Harvest` | **Pass.** Names the cause and the action button. | [390](../state/empty-states-2026-12-15/27-economics-processing-empty-390.png) · [1280](../state/empty-states-2026-12-15/27-economics-processing-empty-1280.png) |
| 26 | Youth books tab empty with only 4-H active: `4-H / FFA Project Books (0)`. | `No 4-H or FFA Project Record Books Yet` + `Create Youth Project Book`, while the header button and tab also read `4-H / FFA` and `4-H / FFA Project Books (0)` | **Fail** (walk). **Fixed 2026-12-15 in `c21c7643e`:** with only 4-H active the tab reads `4-H Project Books (0)`, the header button is `New Project Book`, the empty card is `No 4-H Project Record Books Yet` with `Create 4-H Project Book`, and no `FFA` remains on screen. | [390](../state/empty-states-2026-12-15/28-economics-youth-books-empty-390.png) · [1280](../state/empty-states-2026-12-15/28-economics-youth-books-empty-1280.png) |
| 27 | Mileage tab empty: `Mileage & Tax Log (0)` on a fresh log. | `No mileage logs match the current filter. Track show travel, vet runs, feed pickups, and deliveries for IRS Schedule F / C tax deduction documentation.` + `Log First Business Trip` | **Fail.** Blames a filter that was never set. The `Log First Business Trip` button is present, but the first sentence gives the wrong reason. | [390](../state/empty-states-2026-12-15/29-economics-mileage-empty-390.png) · [1280](../state/empty-states-2026-12-15/29-economics-mileage-empty-1280.png) |

**Not counted:** zero-value metric tiles (for example `PROCESSED HEAD 0`, `PELTS SAVED 0`, `DEDUCTIBLE TRIPS 0 / 0`) are counts, not empty-state sentences.

### Pedigree

Reached on a fresh Rabbit-only workspace, Pedigree, with no subject; then one Doe (`Juniper`, `ESW-001`) with no parents. Pedigree is an active module.

| # | State and how I reached it | Exact words on screen | Verdict | Screenshots |
| --- | --- | --- | --- | --- |
| 28 | No subject: fresh workspace, Pedigree. | `Add a rabbit in the Herd tab to explore multi-generation pedigree charts.` + `Print / Export Blank Pedigree Template` | **Pass.** Names the cause and offers the Herd route and a blank template. | [390](../state/empty-states-2026-12-15/30-pedigree-empty-390.png) · [1280](../state/empty-states-2026-12-15/30-pedigree-empty-1280.png) |
| 29 | Tree with empty parent slots: one Doe saved, Pedigree, `5 Gen`. | `Unknown` in each empty ancestor card, with `+ Link` on the linkable parent slot | **Pass.** `Unknown` names the missing ancestor, and the `+ Link` button is the next step. | [390](../state/empty-states-2026-12-15/31-pedigree-tree-unknown-slots-390.png) · [1280](../state/empty-states-2026-12-15/31-pedigree-tree-unknown-slots-1280.png) |
| 30 | Parent picker with no candidates: one Doe saved, click `+ Link` on the empty sire slot. | `Assign Sire (Buck)` + `Showing Rabbit candidates (active by default)` + `No active rabbit candidates available. Create a new parent record below.` + `+ Create & Link New Buck` + `Cancel` | **Pass.** Says why there are no candidates and gives the create button. | [390](../state/empty-states-2026-12-15/32-pedigree-link-dialog-no-candidates-390.png) · [1280](../state/empty-states-2026-12-15/32-pedigree-link-dialog-no-candidates-1280.png) |

### Settings

Reached on a fresh Rabbit-only workspace, Settings, with the `calendar` module override on for the Calendar section. The backup alert is on the default Settings page; the Calendar section was opened with `Open All`.

| # | State and how I reached it | Exact words on screen | Verdict | Screenshots |
| --- | --- | --- | --- | --- |
| 31 | Backup never exported: fresh workspace, Settings, backup alert at the top. | `No external backup exported yet` + `Download a complete .ZIP backup (Import / Export Hub → Complete Archive (.ZIP)) to safeguard your records, database, and images.` + `Last backup: Never exported · Latest change: … · 0 local backup snapshots` + `Open Backup Hub` | **Pass.** Names the cause, the exact export path, and gives the backup hub button. | [390](../state/empty-states-2026-12-15/33-settings-backup-never-exported-390.png) · [1280](../state/empty-states-2026-12-15/33-settings-backup-never-exported-1280.png) |
| 32 | Calendar export with no dated tasks: fresh workspace, Settings, `Open All`, `Calendar Integration & Task Alarms`. | `0 open dated tasks available` + disabled `Export 0 Open Tasks (.ICS)` | **Fail.** Says the export has zero tasks, but not why (no open chore has a date) or what to do next (add a dated chore in Tasks). The export button is disabled. | [390](../state/empty-states-2026-12-15/34-settings-calendar-no-dated-tasks-390.png) · [1280](../state/empty-states-2026-12-15/34-settings-calendar-no-dated-tasks-1280.png) |

### Not reached

These branches could not be reached in the shipped UI. They are not counted in the 32.

- **Breeding — no-milestones chore hint.** The sentence `No Master Task List chores are set up for this species yet.` is dead code: after removing every milestone in `Edit Rabbit Schedule, Weight Unit & Milestones` and saving, the preview still lists a weaning chore. `generateCascadedTasksForBreeding` always adds that chore when `weanDaysAfterBirth > 0`, and the editor's minimum wean age is 1 day.
- **Shows — archived-only Show String picker.** The sentence `No active rabbit animals to pick. Tick Include Sold / Deceased / Archived stock above to show archived animals.` cannot be reached: after archiving Juniper, she still appears in the Show String picker and the Include checkbox stays hidden. `ShowsScreen` passes the full `animals` list as `activeAnimals` (`src/components/ShowsScreen.tsx:713`). Evidence: [390](../state/empty-states-2026-12-15/not-reached-shows-archived-picker-390.png) · [1280](../state/empty-states-2026-12-15/not-reached-shows-archived-picker-1280.png).
- **Reports — zero-species branch.** The `No species added yet…` branch cannot be reached because the last species cannot be removed; the species editor refuses with `At least one species must remain in your workspace.`

## PART 2 — FOR AI / DEVELOPERS

### Method

- Tree: `AskKim/A3-5`, branch `freebuff/c0eb7b9fbcc9b2ceeb790594`, starting `origin/main` `bf3d06f7662f8d6d80401c8722b752758d40b684`.
- Build: `GITHUB_REPOSITORY=AskKim/A3-5 DEV_PAGES_REPO=AskKim/A3-5 PEDIGREE_HIDDEN_AUDIT=1 npm run build`, exit 0. The audit build ships the hidden modules so their screens can be opened.
- Serve: `vite preview` on `http://127.0.0.1:3019/`.
- Browser: headless Chromium through Playwright, `serviceWorkers: 'block'`, viewport `390 × 844` and `1280 × 900`. Each screenshot is a viewport shot after scrolling the named empty state into view.
- Workspace: onboarding name `Empty States Walk`, Rabbit only, `empty` setup mode. No sample data.
- Module overrides: browser-local `pedigree.dev.moduleStatusOverrides.v1` set to `shows`, `e-legs`, `reports`, `economics`, `admin` active. Settings also turns `calendar` active. Economics turns `youth-4h-books` active and leaves `youth-ffa-books` hidden.
- Navigation: client-side `history.pushState({pedigreeRoute: r}, '', pathname)` plus a `popstate` event. Full reloads on hidden routes were avoided because they can trip the startup crash-loop guard.
- One Doe is saved through the real Add Rabbit form for states that need a record. No fixture or direct store write is used.
- Source anchors: `src/components/herd/HerdListCard.tsx` (empty herd, filter and search copy), `src/components/HerdScreen.tsx` (status select and filter chips), `src/components/herd/HerdCareJournal.tsx` (care journal), `src/components/herd/AnimalProfileView.tsx` (breeding panel and `Unknown / Foundation` parent slots), `src/components/breeding/PairingLoggerSection.tsx` (empty-herd note and chore hint), `src/domain/taskMaster.ts` (the always-on weaning chore that makes the no-milestones hint unreachable), `src/components/breeding/BreedingLedgerSection.tsx` (ledger empty and filtered copy), `src/components/speciesDashboard/SpeciesShowsList.tsx` (empty shows list), `src/components/speciesDashboard/SpeciesShowFieldsGrid.tsx` (show-string picker), `src/components/ShowsScreen.tsx:713` (passes all animals as active), `src/components/ELegsScreen.tsx` (empty herd, empty row fields, certificate instruction), `src/components/TasksScreen.tsx` (empty list and Done filter), `src/components/ReportsScreen.tsx` (generic table empty, catalogue search, row search), `src/domain/reportGenerators.ts` (generic `No {species} records matched this report.`), `src/components/SpeciesEditorModal.tsx` (last species cannot be removed), `src/components/economics/LedgerTab.tsx` (ledger empty, filter, Per Litter and Per Animal margins), `src/components/economics/ProcessingTab.tsx` (processing empty), `src/components/economics/ProjectsTab.tsx` (youth books empty and FFA copy), `src/components/MileageTaxPanel.tsx` (mileage empty), `src/components/pedigree/PedigreeEmptyState.tsx` (no subject), `src/components/pedigree/PedigreeCanvas.tsx` (`Unknown` slots and `+ Link`), `src/components/pedigree/PedigreeLinkParentDialog.tsx` (no candidates), `src/components/settings-sync/SettingsOverviewPanel.tsx` (backup alert), `src/components/settings-sync/CalendarSection.tsx` (calendar export with no dated tasks).

### Counts

| Screen | States | Pass | Fail |
| --- | --- | --- | --- |
| Herd | 4 | 4 | 0 |
| Animal record | 3 | 2 | 1 |
| Breeding | 2 | 2 | 0 |
| Kindling | 2 | 2 | 0 |
| Shows | 2 | 2 | 0 |
| Legs | 2 | 2 | 0 |
| Tasks | 2 | 2 | 0 |
| Reports | 3 | 2 | 1 |
| Economics | 7 | 2 | 5 |
| Pedigree | 3 | 3 | 0 |
| Settings | 2 | 1 | 1 |
| **Total** | **32** | **24** | **8** |
