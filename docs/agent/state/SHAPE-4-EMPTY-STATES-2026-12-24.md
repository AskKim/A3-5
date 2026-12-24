SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# Shape 4 empty-state walk — 2026-12-24

**Last-Edited Timestamp:** 2026-12-24

**Job:** look job, `AskKim/buffy` `agent/IDLE_WORK_SHAPES.md` shape 4: "Every empty state. Done when the file lists each screen whose empty state does not say why it is empty and what to do next." No work order opened; no plan claimed. Docs only: no app code, copy, test, gate, cap, ceiling, prompt, `AGENTS.md` or `AskKim/Pedigree` change.

**Base:** `AskKim/A3-5` `main` `0ac2a1c55` (`chore(registry): auto-claim, renumber, and rebuild renders`). Branch `freebuff/2a197340348428f1905b4e57`.

**Build stamp:** keeper build `npm run build` on base `/`. Entry `assets/index-60C7JARI.js`, **378,801 B**, sha256 `b51ea0d7651f8412cf98d3c17ffd2c83c791edfea283b630b23ee9c2b2ae4771`; `appVersion 0.1.0-alpha.4`; `dist/build.json` `builtAt 2026-12-24T09:03:25.028Z`, `commit 0ac2a1c5`, `dev false`.

**Browser and server:** chat cloud preview browser (Chromium 158, Windows user agent) through the chat preview host, serving a copy of `dist/` on port 3000; viewports **390 × 844** (phone) and **1280 × 800** (desktop). Every state below was opened for real in the running keeper build, not inferred from source. 62 screenshots are in [`./SHAPE-4-EMPTY-STATES-2026-12-24/`](./SHAPE-4-EMPTY-STATES-2026-12-24/), named `<state>-phone.jpg` and `<state>-desktop.jpg`.

**Workspaces walked:** fresh empty workspace after Getting Started (`Add your first animal`, Rabbit only); the built-in Rabbit sample herd (`293` animals, `11` active, `282` archived, `3` breedings, `5` open tasks, `2` done, `1` memo note); one animal with no breedings/tasks (`Hub Probe`); one animal with no photos, parents, breeding or care log (`Shape4 Probe`); and the wiped-storage recovery dialog with no backups in this browser.

## PART 1 — FOR HUMANS

### Verdict

**Shape 4 done-when: MET.** The file lists every screen whose empty state does not say why it is empty and what to do next.

**Keeper states checked: 34. Pass both parts: 26. Weak or missing at least one part: 8.**

**The worst screen: Memo Pad — Write view.** It opens on a blank textarea with a long placeholder and a bare `0 / 50,000 chars` counter. No sentence on that view says the pad is empty because nothing has been written yet. The clear sentence exists only on `Formatted View`, one tab away.

The other weak states are in the searches that find nothing (Herd, breeding sire, breeding dam, pedigree picker, breeding ledger filter) and two sections on an animal record (Animal Photos and Breeding). Details and exact words are below.

### Weak or failing empty states (8)

| # | Screen | What the keeper sees | Why it is empty? | What to do next? | Renderer |
| --- | --- | --- | --- | --- | --- |
| 1 | **Memo Pad → Write** (default view, empty pad) | Blank textarea. Placeholder: `Write permanent rabbit scratch notes here...` then `Tips: ## Section Heading **Bold** or *italic* text - Bullet item - [ ] Checklist item Type any emoji from your keyboard or tap the bar above.` Below: `0 / 50,000 chars · Plain text only (scripts disabled)` and `Saved`. | **No.** The bare `0` counter and blank box are the only sign. `Formatted View` has the good sentence: `Nothing written in Rabbit Memo Pad yet. Switch to Write to add an entry.` | **Partly.** The placeholder says to write notes here and shows format tips, but no sentence says to start typing or mentions the counter. | `src/components/SpeciesMemoScreen.tsx:565` (placeholder); `:573` (Formatted View sentence) |
| 2 | **Herd → search no result** (`zzzz`) | `No rabbit animals match this filter.` with button `Clear Search “zzzz”`; `Active hides 282 archived.` below. | **Yes**, as `match this filter`. | **Button only.** The sentence does not say to change the search or clear it; the button supplies the action. | `src/components/herd/HerdListCard.tsx:110` and `:119` |
| 3 | **Breeding Record → Sire (Buck) search no result** (`zzzz`) | `No matching sire (buck) found for “zzzz”.` Sibling control `Or type a new name` and the field's X are visible. | **Yes.** | **No words.** The message does not say to check the spelling, clear the search, or type a new name. | `src/components/SearchableParentPicker.tsx:513` |
| 4 | **Breeding Record → Dam (Doe) search no result** (`zzzz`) | `No matching dam (doe) found for “zzzz”.` Sibling control `Or type a new name` and the field's X are visible. | **Yes.** | **No words.** Same as the sire picker. | `src/components/SearchableParentPicker.tsx:513` |
| 5 | **Pedigree → Choose a rabbit search no result** (`zzzz`) | `No matching rabbit found for “zzzz”.` | **Yes.** | **No words.** No reset or next-step sentence is shown; only the search field and the existing chart remain. | `src/components/SearchableParentPicker.tsx:513`, opened from `src/components/pedigree/PedigreeControlsPanel.tsx:140-147` |
| 6 | **Breeding Record → ledger filter no result** (`zzzz`) | `No rabbit breeding records matched your filter.` with button `Reset Ledger Filter`. Header reads `Rabbit Breeding & Kindling Ledger (0 of 3)`. | **Yes.** | **Button only.** The sentence does not say to reset the filter or change the search. | `src/components/breeding/BreedingLedgerSection.tsx:138` and `:148` |
| 7 | **Animal record → Animal Photos** (new animal) | Heading `Animal Photos (0)`; dashed upload button `Add 1 or multiple photos for Shape4 Probe` / `Drop images or tap to browse · Resized & compressed (~85–150 KB / photo)`. | **No.** Only the bare `(0)` count says there are none. | **Yes.** The upload button says to add photos and that tap or drop works. | `src/components/AnimalPhotoGallery.tsx:530` and `:596` |
| 8 | **Animal record → Breeding** (new animal) | `No breeding recorded for Shape4 Probe yet.` with button `Start a breeding` directly above it. | **Yes.** | **Button only.** The sentence does not name the button or say to log a pairing. | `src/components/herd/AnimalProfileView.tsx:1016`; button `:1008` |

**Why Memo Pad Write is the worst.** It is the only keeper screen whose default empty view is just a blank box and a bare zero. It does have a long placeholder with format tips, so it is not silent, but the explanatory sentence that meets the shape ("Nothing written in Rabbit Memo Pad yet. Switch to Write to add an entry.") sits on the other tab and does not help the keeper when the screen first opens.

### Passing empty states (26)

One line each; all say why the screen is empty and what to do next.

| Screen / empty state | Words it shows | Renderer |
| --- | --- | --- |
| Home — empty workspace starter | `Start your herd` with button `Register your first animal`; beside it `Load a sample herd`. | `src/components/HomeSpeciesScreen.tsx:418`, `:432` |
| Home → Week Ahead — Next 7 Days (expanded, no dates) | `No tasks or expected births scheduled within the next 7 days. Switch to Next 14 Days above, or add a task in Tasks.` | `src/components/HomeSpeciesScreen.tsx:1151` |
| Dashboard — Rabbit Hub with no records | `Rabbit Hub is Ready` / `No rabbit records are logged yet. Register your first buck or doe to start your own herd, or load a sample herd to look around.` with `Add Rabbit` and `Add sample data`. | `src/components/SpeciesDashboardScreen.tsx:739-744` |
| Herd → Active, empty herd | `No rabbit in your herd yet. Add the first one to start.` with button `Add Rabbit`. | `src/components/herd/HerdListCard.tsx:108` |
| Herd → Archived, nothing archived | `No rabbit has been archived yet. Open a rabbit and press Move to Archived to keep its record here.` | `src/components/herd/HerdListCard.tsx:106` |
| Herd → filter empty (Active + Age `Kits (0)`) | `No rabbit animals match this filter. Change the Herd Status, sex, age or breed filter above, or press Reset Herd Filters to see all rabbits.` with button `Reset Herd Filters`. | `src/components/herd/HerdListCard.tsx:111` |
| Bench — no animals | `No rabbit records are ready for Bench yet` / `Use Add Rabbit to add your first rabbit.` with button `Add Rabbit`. | `src/components/BenchScreen.tsx:788-797` |
| Bench — filter search `zzzz` no result | `No Rabbit Animals Match This Bench Filter` / `Try switching back to All animals, clearing your search filter, or picking All breeds.` with button `Reset Bench Filters`. | `src/components/BenchScreen.tsx:788-797` |
| Breeding Record — pairing logger, empty herd | `Nothing is registered in the Rabbit herd yet. Type a Buck and a Doe below — each name is added to the herd marked Needs Attention, so you can fill in its details later. You can also add animals first in Herd.` Also `To preview the tasks, pick a Buck and a Doe.` | `src/components/breeding/PairingLoggerSection.tsx:271-277`, `:127` |
| Breeding Record — ledger, no breeding records | `No rabbit breeding records yet. Use the pairing logger above to log the first one.` | `src/components/breeding/BreedingLedgerSection.tsx:131-133` |
| Breeding Record → Breeding Calendar — selected day has nothing | `FARM SCHEDULE (0)` / `No rabbit breeding events or tasks are scheduled on this date. Pick another date, or log a pairing or add a task with a date to fill the day.` | `src/components/BreedingCalendarPanel.tsx:868-873` |
| Pedigree — no animals | `Add a rabbit in the Herd tab to explore multi-generation pedigree charts.` with `Print / Export Blank Pedigree Template`. | `src/components/pedigree/PedigreeEmptyState.tsx:40-41`, `:50` |
| Memo Pad → Formatted View, nothing written | `Nothing written in Rabbit Memo Pad yet. Switch to Write to add an entry.` | `src/components/SpeciesMemoScreen.tsx:573` |
| Tasks → Open, no tasks | `No tasks yet — press Add Task above to add one.` | `src/components/TasksScreen.tsx:651` |
| Tasks → Done, no tasks done | `No tasks are ticked off yet. Add a task above, tick it off when it is done, and it will show here.` | `src/components/TasksScreen.tsx:650` |
| Rabbit Hub → Tasks block, Open and Done empty | Open: `All rabbit tasks are caught up. Press Add Task above to add one.` Done: `No completed tasks yet. Add a task above and tick it off when it is done, and it will show here.` | `src/components/SpeciesHubBlocks.tsx:681-682` |
| Rabbit Hub → Tasks block → Gantt, no tasks | `No rabbit tasks to show on the timeline yet. Press Add Task above to add one.` | `src/components/SchedulerGantt.tsx:991` |
| Rabbit Hub → Upcoming Kindlings & Breeding Record, no pairings | `No rabbit pairings logged yet. Open Breeding Record to log the first pairing.` | `src/components/speciesDashboard/SpeciesBreedingsBlock.tsx:93` |
| Import/Export → Local Backups (0) | `No local backups saved yet. Save a manual Backup Copy anytime or edit records to trigger automatic rolling & monthly Backup Copies.` | `src/components/UnifiedBackupVaultPanel.tsx:203`, `:457-458` |
| Import/Export header, Home/animal banner, Settings overview — no off-device copy | `No copy saved off this device yet` / `Local Backup Copies stay in this browser. Download a complete .ZIP backup (Import/Export → Complete Backup (.ZIP)) to keep a copy off this device.` Buttons: `Save a backup`, `Open Backups`, `Remind me in 24 hours`; Settings: `Open Import/Export`. | `src/domain/backupStatus.ts:397-398`, `:480-481`, `:503`; `src/components/hub/HubHeader.tsx:200-209`; `src/components/settings-sync/SettingsOverviewPanel.tsx:264-266` |
| Import/Export → Offloaded animals dialog, none | `No animals are offloaded yet. Open an animal, change its Herd Status to Sold or Deceased, and save; the app will offer to offload its photos and care logs.` | `src/components/ColdStoreModal.tsx:220` |
| Import/Export → Exporters → Formal Pedigree subject, no animals | `No animals yet — add one in Herd first` / `Add or select an animal first.` | `src/components/importExport/ExportersSection.tsx:293`, `:231` |
| Animal record → Parents, no sire or dam | Sire: `No sire is recorded yet. One parent is missing — use Edit Details or Pedigree to add or link one.` Dam: same with `No dam is recorded yet.` | `src/components/herd/AnimalProfileView.tsx:959-960` |
| Animal record → Weights & Care Journal, no entries | `No care or weight entries yet. Use Log weight or care above to add the first entry.` | `src/components/herd/HerdCareJournal.tsx:605` |
| Recovery dialog — new browser data cleared, no backups | `Could Not Find Your Herd` / `No herd records or backup were found in this browser. Upload a backup file, or choose how to start below.` / `No local backup or Backup Copy was found in this browser. Upload a .JSON, .ZIP, or .SQLITE backup file below, or explicitly choose Start Fresh.` Buttons: `Restore from backup file (.JSON, .ZIP or .SQLITE)`, `Start Over with an Empty App`, `Reload Sample Data`. | `src/components/WipedStorageRecoveryModal.tsx:370-371`, `:417` |
| Settings → Calendar Integration, no dated open tasks | `No open task has a date yet, so add a date to a task in Tasks, then come back to export the calendar.` | `src/components/settings-sync/CalendarSection.tsx:807` |

### Bare zero reminders on screens that otherwise pass

These are counters or field values, not separate empty lists, but a keeper sees them with no sentence attached:

- **Breeding Calendar header:** `Month Events: 0`, `Due: 0`, `Kindlings: 0`, `Tasks: 0`, `Wean targets: 0`, `Bred: 0`; the selected-day sentence below passes (`BreedingCalendarPanel.tsx:489-504`; words observed in [`breeding-calendar-empty-phone.jpg`](./SHAPE-4-EMPTY-STATES-2026-12-24/breeding-calendar-empty-phone.jpg)).
- **Import/Export header:** `Local Backups / 0 Backup Copies / 0 saved locally · 0 rolling`; the Local Backups panel below has the good sentence. ([`import-export-empty-phone.jpg`](./SHAPE-4-EMPTY-STATES-2026-12-24/import-export-empty-phone.jpg), [`backups-local-empty-phone.jpg`](./SHAPE-4-EMPTY-STATES-2026-12-24/backups-local-empty-phone.jpg).)
- **Animal record header (new animal):** `No ID`, `Birth Date Unset`, `Breeder: Not recorded · Owner: Not recorded`, `Weight Unweighed`, `Registration / GC Unregistered`, `Show Legs / GC 0 legs`, `0/14 3-gen ancestors named (0%) · incomplete pedigree`. ([`animal-profile-empty-top-phone.jpg`](./SHAPE-4-EMPTY-STATES-2026-12-24/animal-profile-empty-top-phone.jpg).)
- **Rabbit Hub strip (one animal):** `Kindlings 0 active`, `Open Tasks 0`; the blocks below explain both. ([`species-hub-one-animal-phone.jpg`](./SHAPE-4-EMPTY-STATES-2026-12-24/species-hub-one-animal-phone.jpg).)
- **Exporters scope selects (empty herd):** `All Livestock Species (0)`, `Rabbit (0 animals)`; the Formal Pedigree card has the sentence. ([`exporters-empty-phone.jpg`](./SHAPE-4-EMPTY-STATES-2026-12-24/exporters-empty-phone.jpg).)

### What the keeper build hides, and what the brief asked for

- **No Calendar screen in the keeper build.** `/calendar/` answers `Page not found` / `This page is not here` / `Address /calendar/. Calendar is not switched on in this build. It is one of the app’s screens, and this copy of The Free Pedigree Project has that part turned off.` The calendar surfaces a keeper can open are Home → Week Ahead, Breeding Record → Breeding Calendar, and Settings → Calendar Integration; all three are above and pass.
- **No certificate search in the keeper build.** `/e-legs/`, `/shows/` and `/reports/` all answer the same `Page not found` / `... is not switched on in this build.` Animal records still show a `Breeding Certificate` button on breeding ledger rows and a `Show Honors, GC Progress & E-Leg Certificates` section, but neither has a search box. There is no separate certificate search state to open.
- **No Retired tab or filter in Herd.** The Herd Status select offers `Active (n)` and `Archived (n)`, plus `Cull list (n)` only when the count is above zero. `Retired` is an animal Herd Status option in the Add/Edit editor. Active and Archived were opened empty. Cull list and Retired cannot show an empty state in this build because their options do not appear at zero. The empty Herd search and filter states are above.
- **Other hidden content screens in this build:** `growth`, `feed`, `economics`, `crm`, `journal`, `judge`, `genetics`. They are switched off in the keeper build and were not opened.
- **Developer console (Settings → Developer), opened once, outside the keeper count.** It is a troubleshooting screen, not a keeper content screen. With the sample data loaded and all sections expanded, headings showed bare-zero counters with explanations only in some expanded bodies: `0 IDB · 0 OPFS · 0 paused` (with `No background jobs are currently paused due to lifecycle freeze or interruption.`), `0 ops · 0 conflicts · 0 events` (with `No native WebView bridge events recorded in this session (platform: web-browser).`), `/tmp 0 files · 0 B`, `/cold 0 files · 0 B`. No screenshots were kept for it.

### Screenshot index

| Empty state | Phone | Desktop |
| --- | --- | --- |
| Home — empty workspace | [phone](./SHAPE-4-EMPTY-STATES-2026-12-24/home-empty-phone.jpg) | [desktop](./SHAPE-4-EMPTY-STATES-2026-12-24/home-empty-desktop.jpg) |
| Home → Week Ahead | [phone](./SHAPE-4-EMPTY-STATES-2026-12-24/home-week-ahead-empty-phone.jpg) | [desktop](./SHAPE-4-EMPTY-STATES-2026-12-24/home-week-ahead-empty-desktop.jpg) |
| Dashboard — empty hub | [phone](./SHAPE-4-EMPTY-STATES-2026-12-24/dashboard-empty-phone.jpg) | [desktop](./SHAPE-4-EMPTY-STATES-2026-12-24/dashboard-empty-desktop.jpg) |
| Herd — Active empty | [phone](./SHAPE-4-EMPTY-STATES-2026-12-24/herd-empty-active-phone.jpg) | [desktop](./SHAPE-4-EMPTY-STATES-2026-12-24/herd-empty-active-desktop.jpg) |
| Herd — Archived empty | [phone](./SHAPE-4-EMPTY-STATES-2026-12-24/herd-empty-archived-phone.jpg) | [desktop](./SHAPE-4-EMPTY-STATES-2026-12-24/herd-empty-archived-desktop.jpg) |
| Herd — search no result | [phone](./SHAPE-4-EMPTY-STATES-2026-12-24/herd-search-no-result-phone.jpg) | [desktop](./SHAPE-4-EMPTY-STATES-2026-12-24/herd-search-no-result-desktop.jpg) |
| Herd — filter no result | [phone](./SHAPE-4-EMPTY-STATES-2026-12-24/herd-filter-no-result-phone.jpg) | [desktop](./SHAPE-4-EMPTY-STATES-2026-12-24/herd-filter-no-result-desktop.jpg) |
| Bench — empty | [phone](./SHAPE-4-EMPTY-STATES-2026-12-24/bench-empty-phone.jpg) | [desktop](./SHAPE-4-EMPTY-STATES-2026-12-24/bench-empty-desktop.jpg) |
| Bench — filter no result | [phone](./SHAPE-4-EMPTY-STATES-2026-12-24/bench-filter-no-result-phone.jpg) | [desktop](./SHAPE-4-EMPTY-STATES-2026-12-24/bench-filter-no-result-desktop.jpg) |
| Breeding Record — empty workspace | [phone](./SHAPE-4-EMPTY-STATES-2026-12-24/breeding-empty-phone.jpg) | [desktop](./SHAPE-4-EMPTY-STATES-2026-12-24/breeding-empty-desktop.jpg) |
| Breeding — sire search no result | [phone](./SHAPE-4-EMPTY-STATES-2026-12-24/breeding-sire-search-no-result-phone.jpg) | [desktop](./SHAPE-4-EMPTY-STATES-2026-12-24/breeding-sire-search-no-result-desktop.jpg) |
| Breeding — dam search no result | [phone](./SHAPE-4-EMPTY-STATES-2026-12-24/breeding-dam-search-no-result-phone.jpg) | [desktop](./SHAPE-4-EMPTY-STATES-2026-12-24/breeding-dam-search-no-result-desktop.jpg) |
| Breeding — ledger filter no result | [phone](./SHAPE-4-EMPTY-STATES-2026-12-24/breeding-ledger-search-no-result-phone.jpg) | [desktop](./SHAPE-4-EMPTY-STATES-2026-12-24/breeding-ledger-search-no-result-desktop.jpg) |
| Breeding Calendar — empty month | [phone](./SHAPE-4-EMPTY-STATES-2026-12-24/breeding-calendar-empty-phone.jpg) | [desktop](./SHAPE-4-EMPTY-STATES-2026-12-24/breeding-calendar-empty-desktop.jpg) |
| Breeding Calendar — empty selected day | [phone](./SHAPE-4-EMPTY-STATES-2026-12-24/breeding-calendar-schedule-empty-phone.jpg) | [desktop](./SHAPE-4-EMPTY-STATES-2026-12-24/breeding-calendar-schedule-empty-desktop.jpg) |
| Pedigree — no animals | [phone](./SHAPE-4-EMPTY-STATES-2026-12-24/pedigree-empty-phone.jpg) | [desktop](./SHAPE-4-EMPTY-STATES-2026-12-24/pedigree-empty-desktop.jpg) |
| Pedigree — search no result | [phone](./SHAPE-4-EMPTY-STATES-2026-12-24/pedigree-search-no-result-phone.jpg) | [desktop](./SHAPE-4-EMPTY-STATES-2026-12-24/pedigree-search-no-result-desktop.jpg) |
| Memo Pad — Write empty | [phone](./SHAPE-4-EMPTY-STATES-2026-12-24/memo-empty-phone.jpg) | [desktop](./SHAPE-4-EMPTY-STATES-2026-12-24/memo-empty-desktop.jpg) |
| Memo Pad — Formatted View empty | [phone](./SHAPE-4-EMPTY-STATES-2026-12-24/memo-formatted-empty-phone.jpg) | [desktop](./SHAPE-4-EMPTY-STATES-2026-12-24/memo-formatted-empty-desktop.jpg) |
| Tasks — Open empty | [phone](./SHAPE-4-EMPTY-STATES-2026-12-24/tasks-empty-phone.jpg) | [desktop](./SHAPE-4-EMPTY-STATES-2026-12-24/tasks-empty-desktop.jpg) |
| Tasks — Done empty | [phone](./SHAPE-4-EMPTY-STATES-2026-12-24/tasks-done-empty-phone.jpg) | [desktop](./SHAPE-4-EMPTY-STATES-2026-12-24/tasks-done-empty-desktop.jpg) |
| Rabbit Hub with one animal — empty pairings/tasks | [phone](./SHAPE-4-EMPTY-STATES-2026-12-24/species-hub-one-animal-phone.jpg) | [desktop](./SHAPE-4-EMPTY-STATES-2026-12-24/species-hub-one-animal-desktop.jpg) |
| Import/Export — empty workspace | [phone](./SHAPE-4-EMPTY-STATES-2026-12-24/import-export-empty-phone.jpg) | [desktop](./SHAPE-4-EMPTY-STATES-2026-12-24/import-export-empty-desktop.jpg) |
| Import/Export — Local Backups empty | [phone](./SHAPE-4-EMPTY-STATES-2026-12-24/backups-local-empty-phone.jpg) | [desktop](./SHAPE-4-EMPTY-STATES-2026-12-24/backups-local-empty-desktop.jpg) |
| Import/Export — Offloaded animals empty | [phone](./SHAPE-4-EMPTY-STATES-2026-12-24/cold-store-empty-phone.jpg) | [desktop](./SHAPE-4-EMPTY-STATES-2026-12-24/cold-store-empty-desktop.jpg) |
| Import/Export — Exporters subject empty | [phone](./SHAPE-4-EMPTY-STATES-2026-12-24/exporters-empty-phone.jpg) | [desktop](./SHAPE-4-EMPTY-STATES-2026-12-24/exporters-empty-desktop.jpg) |
| Settings — empty workspace | [phone](./SHAPE-4-EMPTY-STATES-2026-12-24/settings-empty-phone.jpg) | [desktop](./SHAPE-4-EMPTY-STATES-2026-12-24/settings-empty-desktop.jpg) |
| Settings — Calendar Integration empty | [phone](./SHAPE-4-EMPTY-STATES-2026-12-24/settings-calendar-empty-phone.jpg) | [desktop](./SHAPE-4-EMPTY-STATES-2026-12-24/settings-calendar-empty-desktop.jpg) |
| Recovery — no backups | [phone](./SHAPE-4-EMPTY-STATES-2026-12-24/recovery-no-backups-phone.jpg) | [desktop](./SHAPE-4-EMPTY-STATES-2026-12-24/recovery-no-backups-desktop.jpg) |
| Animal record — empty top (photos/parents) | [phone](./SHAPE-4-EMPTY-STATES-2026-12-24/animal-profile-empty-top-phone.jpg) | [desktop](./SHAPE-4-EMPTY-STATES-2026-12-24/animal-profile-empty-top-desktop.jpg) |
| Animal record — empty Care Journal | [phone](./SHAPE-4-EMPTY-STATES-2026-12-24/animal-profile-empty-journal-phone.jpg) | [desktop](./SHAPE-4-EMPTY-STATES-2026-12-24/animal-profile-empty-journal-desktop.jpg) |

**Next job this revealed:** a small copy-fix order for the 8 weak empty states (Memo Pad Write, the five no-result search/filter messages, Animal Photos, and Animal Breeding), with no behavior or layout change.

## PART 2 — FOR AI / DEVELOPERS

- **Method:** fresh browser storage; Getting Started steps 1-3 with defaults and `Add your first animal` (empty Rabbit workspace); keeper build served from a copy of `dist/` through the chat preview host. Opened `/`, `/dashboard/`, `/herd/`, `/bench/`, `/breeding/`, `/pedigree/`, `/memo/`, `/tasks/`, `/import-export/`, `/settings/` and `/settings/` → `Developer`. Loaded the built-in Rabbit sample through Home → `Load a sample herd` → `Rabbit`; added `Shape4 Probe` and `Hub Probe` to reach zero-record animal sections and a one-animal species hub; cleared IndexedDB/OPFS/caches while keeping `pedigree.priorUseSentinel.v1` and reloaded to open the wiped-storage `Could Not Find Your Herd` dialog with no local backups; then cleared all browser data and returned the tab to Getting Started.
- **No console or page errors** were seen on the keeper screens; hidden routes `/calendar/`, `/e-legs/`, `/shows/` and `/reports/` returned the build's `Page not found` with `... is not switched on in this build.` (`public/404.html` script with `%OFF_SCREEN_NAMES%`), which is the module switch, not an empty state.
- **Source anchors for the 8 weak states:** `SpeciesMemoScreen.tsx:565,573`; `HerdListCard.tsx:110,119`; `SearchableParentPicker.tsx:513`; `PedigreeControlsPanel.tsx:140-147`; `BreedingLedgerSection.tsx:138,148`; `AnimalPhotoGallery.tsx:530,596`; `AnimalProfileView.tsx:1008,1016`.
- **Screens and line anchors for the passing states** are in the PART 1 table. The two passing copy strings dated 2026-12-21 (`Herd Archived`, `Breeding Calendar selected day`, `Tasks Done`) now appear as recorded in `docs/agent/state/EMPTY-STATES-2026-12-21.md`; no regression found.
- **Files in this change:** this page, its 62 screenshots under `docs/agent/state/SHAPE-4-EMPTY-STATES-2026-12-24/`, its rows in `docs/README.md`, `docs/agent/README.md` and `docs/agent/LIVE_DOCS.txt`. No source, test, gate, ceiling, prompt, plan or deploy file changed.
- **Not run:** no app tests or builds were changed, so none were run beyond the docs gates and `npm run verify:landing-tree`; the browser walk ran before the landing merge, on `0ac2a1c55`.
