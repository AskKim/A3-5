SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# Empty states walk — 2026-12-21

**Last-Edited Timestamp:** 2026-12-21
**Job:** Idle work shape 4 of `AskKim/buffy` `agent/IDLE_WORK_SHAPES.md`: every empty state in the keeper build. Report only: no app code, no gate, ceiling, budget, master prompt, `release.yml`, `AskKim/Pedigree` or live deploy change.
**Base:** fresh `origin/main` from `AskKim/A3-5`, `a139e2a96b8a6c4fcfe05f3005eb21ae3a1fa5f3` (`a139e2a96b`), read 2026-12-21.
**Fix job:** `EMPTY-STATES-WORDS-1` on fresh `origin/main` `d8aba8c91`; rewalked on keeper build `assets/index-CSrpgMat.js` (`commit: fe3a966d`, `builtAt: 2026-12-21T11:51:22.170Z`) at 390×844 and 1280×900.
**Build stamp:** keeper build served from `dist/` at base `/`: `assets/index-DS92UbZD.js`, `commit: a139e2a9`, `builtAt: 2026-12-21T11:03:38.896Z`, `appVersion: 0.1.0-alpha.3`, `dev: false`. Walked in headless Chromium at 390×844 and 1280×900. Admin, Developer and hidden modules are out of scope.

## PART 1 — FOR HUMANS

**Short answer: on keeper build `assets/index-DS92UbZD.js` (`a139e2a9`, built 2026-12-21T11:03:38.896Z), 37 empty states were checked across the 10 keeper screens at 390×844 and 1280×900 (plus the Animal Record page and the Offloaded animals dialog opened inside them). 32 pass and 5 fail. All 18 states from the earlier shape 4 walk on `695973fda` still pass; the 5 new failures are filtered or non-empty-workspace empty states whose words give no next step, and the worst one blames a filter that is not there.**

### After the fix — `EMPTY-STATES-WORDS-1`

**Build stamp:** keeper build served from `dist/` at base `/`: `assets/index-CSrpgMat.js`, `commit: fe3a966d`, `builtAt: 2026-12-21T11:51:22.170Z`, `appVersion: 0.1.0-alpha.3`, `dev: false`. Walked at 390×844 and 1280×900. All five states were re-read on fresh `origin/main` `d8aba8c91` and still showed the old words recorded above before the fix.

| ID | Screen | Words now | Visible control and result |
| --- | --- | --- | --- |
| `EMPTY-DASHBOARD-1` | Dashboard (Rabbit Hub) → Rabbit Master Task List → Gantt | `No rabbit tasks to show on the timeline yet. Press Add Task above to add one.` | `Add Task` in the block header; no reset button added. PASS |
| `EMPTY-DASHBOARD-2` | Dashboard (Rabbit Hub) → Rabbit Master Task List → Done (0) | `No completed tasks yet. Add a task above and tick it off when it is done, and it will show here.` | `Add Task` in the block header; no reset button added. PASS |
| `EMPTY-DASHBOARD-3` | Dashboard (Rabbit Hub) → Rabbit Master Task List → Open (0) | `All rabbit tasks are caught up. Press Add Task above to add one.` | `Add Task` in the block header; no reset button added. PASS |
| `EMPTY-HERD-1` | Herd → Sex `Bucks (0)` | `No rabbit records match this filter. Change the Herd status, sex, age or breed filter above, or press Reset Herd Filters to see all rabbits.` | `Reset Herd Filters`: pressed, Test Doe returned, and Herd status, sex and age read `Active`, `all`, `all`; breed reset proved by the render test. PASS |
| `EMPTY-IMPORTEXPORT-1` | Import/Export → Offloaded animals dialog → search `zzz` | `No offloaded animals match your current filter. Clear the search or set the species filter to All Species to see them again.` | `Reset Offloaded Filter`: pressed, search read empty, species read `all`, and Test Doe appeared in the list; species reset proved by the render test. PASS |

Words and visible buttons were identical at 390×844 and 1280×900, with 0 page errors at both widths. Red first: five new checks failed on the old code across four existing test files; after the fix those four files pass 111 of 111 tests, and `npx tsc --noEmit` passes. The Herd search-no-match state still shows `No rabbit records match this filter.` with `Clear Search “…”`; its query branch was not changed. No other empty state changed.

### The single worst empty state

**`EMPTY-DASHBOARD-1` — `No scheduled rabbit tasks match the active filter.`**

- **Where:** Dashboard (Rabbit Hub) → `Rabbit Master Task List` → **Gantt**. Seen after adding one Rabbit and no tasks, at 390×844 and 1280×900.
- **What is wrong:** it gives a false reason and no way out. There are no tasks at all and the Gantt has no task filter; the keeper cannot clear a filter to see anything. The `Add Task` button sits above in the block, but the message does not name it and sends the keeper looking for a filter.
- **What it should say instead:** `No rabbit tasks to show on the timeline yet. Press Add Task above to add one.`
- **Source:** `src/components/SchedulerGantt.tsx:991`.

### The other four failures

| ID | Screen and trigger | Exact words the keeper sees | What is wrong | What it should say instead | Source |
| --- | --- | --- | --- | --- | --- |
| `EMPTY-HERD-1` | Herd with one Doe → `Sex` filter set to `Bucks (0)` (also any Herd filter or status with no match) | `No rabbit records match this filter.` | Says why (a filter), but gives no next step and no reset control; the only button besides the nav is `Add Rabbit`. (When a search word is typed, `Clear Search “…”` appears and that state passes.) | `No rabbit records match this filter. Change the Herd status, sex, age or breed filter above, or press Reset Herd Filters to see all rabbits.` plus a `Reset Herd Filters` button | `src/components/herd/HerdListCard.tsx:105` |
| `EMPTY-IMPORTEXPORT-1` | Import/Export → `Offloaded animals` dialog with one offloaded animal → search `zzz` (or a species filter with no match) | `No offloaded animals match your current filter.` | Says why (a filter), but gives no next step and no reset control; the search box and species list are there, with no clear or reset action. | `No offloaded animals match your current filter. Clear the search or set the species filter to All Species to see them again.` plus a `Reset Offloaded Filter` button | `src/components/ColdStoreModal.tsx:221` |
| `EMPTY-DASHBOARD-2` | Dashboard (Rabbit Hub) → `Rabbit Master Task List` → **Done (0)** with one Rabbit and no tasks | `No completed tasks yet.` | Says why (none completed), but no next step; the `Add Task` button is in the block header, and the sentence does not say to add a task and tick it off (unlike Tasks → Done, which does). | `No completed tasks yet. Add a task above and tick it off when it is done, and it will show here.` | `src/components/SpeciesHubBlocks.tsx:690-692` |
| `EMPTY-DASHBOARD-3` | Dashboard (Rabbit Hub) → `Rabbit Master Task List` → **Open (0)** with one Rabbit and no tasks | `All rabbit tasks are caught up.` | Says why (none open), but no next step in the message; `Add Task` is visible in the block header but not named. | `All rabbit tasks are caught up. Press Add Task above to add one.` | `src/components/SpeciesHubBlocks.tsx:690-692` |

### What passed

- **The 18 earlier states still pass on this tip:** Home starter, Home Week Ahead 7 and 14 days, Dashboard hub empty, Herd Active, Herd Archived, Bench queue, Breeding pairing logger, Breeding ledger, Breeding Calendar selected day, Pedigree, Memo Pad Write and Formatted View, Tasks Open/All and Done, Import/Export Backup Status, Local Backups, Offloaded animals empty dialog, the two Exporter Subject Animal pickers, and Settings Calendar Integration. All but the breeding-ledger filter state were seen on both widths; words were identical at 390×844 and 1280×900.
- **Bench filter no match now passes:** `No Rabbit Animals Match This Bench Filter` with `Try switching back to All animals, clearing your search filter, or picking All breeds.` and `Reset Bench Filters`. Seen on both widths.
- **Herd search no match passes:** `No rabbit records match this filter.` with `Clear Search “zzz”`. Seen on both widths.
- **Animal Record page empties pass:** no sire, no dam, no breeding (with `Start a breeding` button), no care or weight entries (with `Log weight or care` button), and the photo dropzone (`Add 1 or multiple photos for Test Doe` / `Drop images or tap to browse · Resized & compressed (~85–150 KB / photo)`). Seen on both widths.
- **Source-only pass:** Breeding Record → ledger filter with no match reads `No rabbit pairings matched your filter.` with a `Reset Ledger Filter` button (`src/components/breeding/BreedingLedgerSection.tsx:136-146`). It needs a saved pairing before filtering, so it was read in source and not driven in the browser.

### Scope and limits

- **Counted as an empty state:** an empty-state sentence, card, empty tab/list, or the Memo Pad Write placeholder that fills the empty panel. **Not counted:** count-only stat cards (`0 tasks`, `0 backups`, `0 photos`), form-field placeholders, filter dropdown options, the Getting Started first-run wizard, Admin, Developer, hidden modules (`shows`, `p2p-sync`, `cloud-sync`, `ocr-parser`, and the other hidden ids), and any screen emptied only by wiping browser storage by hand.
- **Extra views opened inside the 10 keeper screens:** the Animal Record page (sire/dam, Breeding, Weights & Care Journal, Photos) and the Offloaded animals dialog under Import/Export. They are counted in the 37 states, not as extra top-level screens.
- **Home Week Ahead starts collapsed** and shows only `Clear` in its header; the empty sentence appears after opening the panel. The opened state was checked at both widths and passes.
- **Not proved:** the breeding-ledger filtered-empty state was read in source only; no automated test was written (report-only job); Admin, Developer and hidden modules were not walked by scope; no screenshots were committed.

## PART 2 — FOR AI / DEVELOPERS

### Numbers

- **Build stamp:** keeper build from `npm run build` on base `a139e2a96b8a6c4fcfe05f3005eb21ae3a1fa5f3` (`a139e2a96b`): `assets/index-DS92UbZD.js`, `builtAt 2026-12-21T11:03:38.896Z`, `commit a139e2a9`, `appVersion 0.1.0-alpha.3`, `dev false`.
- **Walked:** 10 top-level keeper screens — Home, Dashboard (Rabbit Hub), Herd, Bench, Breeding Record, Pedigree, Memo Pad, Tasks, Import/Export, Settings — plus the Animal Record page and the Offloaded animals dialog inside them.
- **States:** 37 checked, 32 pass, 5 fail. 36 were driven in headless Chromium at 390×844 and 1280×900; 1 (Breeding ledger filtered empty) was source-only. 0 page errors at both widths.
- **Same words at both widths:** the set of empty-state text lines captured at 390 and at 1280 matched exactly. Buttons differed only by the desktop `Shortcuts (?)` control.
- **Method:** fresh browser storage → Getting Started with `Add your first animal` (Rabbit only, no animals/tasks/memos) → walked each screen and its empty tabs/panels; then added one Rabbit (`Test Doe`, default sex Doe, saved with `Save Anyway` because no breed) to reach non-empty-workspace empty states: hub Pairings/Task List/Gantt, Herd filter/search, Bench search, Animal Record empties; then marked the Doe `Sold`, chose `Offload photos and logs`, and opened Import/Export → `Offloaded animals` and searched `zzz`. Test checks: every state judged on two questions — does it say why it is empty, and does it say what the keeper can do next? A state fails if either is missing or wrong.

### Failing states, worst first

| Rank | ID | Screen and trigger | Exact words | Why | Next | Seen | Should say instead | Source |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| 1 | `EMPTY-DASHBOARD-1` | Dashboard → Rabbit Master Task List → Gantt, one Rabbit, no tasks | `No scheduled rabbit tasks match the active filter.` | **no** — no task filter is active; there are no tasks at all | **no** — message names no action; `Add Task` is above in the block but unnamed | browser, 390 and 1280 | `No rabbit tasks to show on the timeline yet. Press Add Task above to add one.` | `src/components/SchedulerGantt.tsx:991`; `timeline.lanes.length === 0` message |
| 2 | `EMPTY-HERD-1` | Herd, one Doe, `Sex` filter `Bucks (0)` | `No rabbit records match this filter.` | yes — says a filter matches none | **no** — no next step or reset control; only nav, `Add Rabbit`, `Bench` buttons | browser, 390 and 1280 | `No rabbit records match this filter. Change the Herd status, sex, age or breed filter above, or press Reset Herd Filters to see all rabbits.` + `Reset Herd Filters` button | `src/components/herd/HerdListCard.tsx:105`; filters `src/components/HerdScreen.tsx:1445-1490`, `:1539-1581` |
| 3 | `EMPTY-IMPORTEXPORT-1` | Import/Export → Offloaded animals dialog with one offloaded animal, search `zzz` | `No offloaded animals match your current filter.` | yes — says a filter matches none | **no** — no next step or reset control; search field and species select stay, no clear/reset button | browser, 390 and 1280 | `No offloaded animals match your current filter. Clear the search or set the species filter to All Species to see them again.` + `Reset Offloaded Filter` button | `src/components/ColdStoreModal.tsx:221` |
| 4 | `EMPTY-DASHBOARD-2` | Dashboard → Rabbit Master Task List → Done (0), one Rabbit, no tasks | `No completed tasks yet.` | yes — no task is completed | **no** — sentence ends there; `Add Task` is in the block header, no tick-off hint | browser, 390 and 1280 | `No completed tasks yet. Add a task above and tick it off when it is done, and it will show here.` | `src/components/SpeciesHubBlocks.tsx:690-692` |
| 5 | `EMPTY-DASHBOARD-3` | Dashboard → Rabbit Master Task List → Open (0), one Rabbit, no tasks | `All rabbit tasks are caught up.` | yes — no open tasks | **no** — sentence ends there; `Add Task` is in the block header, unnamed | browser, 390 and 1280 | `All rabbit tasks are caught up. Press Add Task above to add one.` | `src/components/SpeciesHubBlocks.tsx:690-692` |

### All passing empty states walked

| # | Screen / view | Exact words | Seen | Result |
| --- | --- | --- | --- | --- |
| 1 | Home — new empty workspace starter | `Start your herd` / `Register your first animal`; `Trying things out? Load a sample herd to explore the screens — it is labelled and removable in one click.` / `Load a sample herd` | browser, 390 and 1280 | PASS — says this is the start and gives two actions |
| 2 | Home → Week Ahead → Next 7 Days (panel opened) | `No tasks or expected births scheduled within the next 7 days. Switch to Next 14 Days above, or add a task in Tasks.` | browser, 390 and 1280 | PASS |
| 3 | Home → Week Ahead → Next 14 Days | `No tasks or expected births scheduled within the next 14 days. Add a task in Tasks to see it here.` | browser, 390 and 1280 | PASS |
| 4 | Dashboard (Rabbit Hub) — hub empty | `Rabbit Hub is Ready` / `No rabbit records are logged yet. Register your first buck or doe to start your own herd, or load a sample herd to look around.` | browser, 390 and 1280 | PASS |
| 5 | Dashboard → Upcoming Kindlings & Active Pairings, one Rabbit, no pairings | `No rabbit pairings logged yet. Open Breeding Record to log the first pairing.` | browser, 390 and 1280 | PASS |
| 6 | Herd → Active empty | `No rabbit in your herd yet. Add the first one to start.` + `Register First Rabbit` | browser, 390 and 1280 | PASS |
| 7 | Herd → Archived empty | `No rabbit has been archived yet. Open a rabbit and press Move to Archived to keep its record here.` | browser, 390 and 1280 | PASS |
| 8 | Herd → search `zzz` no match | `No rabbit records match this filter.` + `Clear Search “zzz”` | browser, 390 and 1280 | PASS — button clears search |
| 9 | Animal Record → Sire missing | `No sire is recorded yet. One parent is missing — use Edit Details or Pedigree Tree to add or link one.` | browser, 390 and 1280 | PASS |
| 10 | Animal Record → Dam missing | `No dam is recorded yet. One parent is missing — use Edit Details or Pedigree Tree to add or link one.` | browser, 390 and 1280 | PASS |
| 11 | Animal Record → Breeding | `No breeding recorded for Test Doe yet.` + `Start a breeding` | browser, 390 and 1280 | PASS — button right above gives the next action |
| 12 | Animal Record → Weights & Care Journal (0 entries) | `No care or weight entries yet. Use Log weight or care above to add the first entry.` | browser, 390 and 1280 | PASS |
| 13 | Animal Record → Animal Photos (0) | `Add 1 or multiple photos for Test Doe` / `Drop images or tap to browse · Resized & compressed (~85–150 KB / photo)` | browser, 390 and 1280 | PASS |
| 14 | Bench — queue empty | `No rabbit records are ready for Bench yet` / `Add your first rabbit with Quick Add Animal to start.` + `Quick Add Animal` | browser, 390 and 1280 | PASS |
| 15 | Bench — search `zzz` no match | `No Rabbit Animals Match This Bench Filter` / `Try switching back to All animals, clearing your search filter, or picking All breeds.` + `Reset Bench Filters` | browser, 390 and 1280 | PASS |
| 16 | Breeding Record — pairing logger, herd empty | `Pick a Buck and a Doe, or type a new name, to log the pairing and schedule tasks.` / `Nothing is registered in the Rabbit herd yet. Type a Buck and a Doe below — each name is added to the herd marked Needs Attention, so you can fill in its details later. You can also add animals first in Herd.` | browser, 390 and 1280 | PASS |
| 17 | Breeding Record — task preview | `To preview the tasks, pick a Buck and a Doe.` | browser, 390 and 1280 | PASS |
| 18 | Breeding Record — ledger empty | `No rabbit pairings recorded yet. Use the pairing logger above to log the first pairing.` | browser, 390 and 1280 | PASS |
| 19 | Breeding Record — ledger filter no match | `No rabbit pairings matched your filter.` + `Reset Ledger Filter` | **source only** (`BreedingLedgerSection.tsx:136-146`) | PASS |
| 20 | Breeding Record → Breeding Calendar → selected day | `No rabbit breeding events or tasks are scheduled on this date. Pick another date, or log a pairing or add a task with a date to fill the day.` | browser, 390 and 1280 | PASS |
| 21 | Pedigree — no rabbit | `Add a rabbit in the Herd tab to explore multi-generation pedigree charts.` + `Print / Export Blank Pedigree Template` | browser, 390 and 1280 | PASS |
| 22 | Memo Pad → Write placeholder | `Write permanent rabbit scratch notes here...` | browser, 390 and 1280 | PASS |
| 23 | Memo Pad → Formatted View empty | `Nothing written in Rabbit Memo Pad yet. Switch to Write to add an entry.` | browser, 390 and 1280 | PASS |
| 24 | Tasks → Open (and All) empty | `No tasks yet — press Add Task above to add one.` | browser, 390 and 1280 | PASS |
| 25 | Tasks → Done empty | `No tasks are ticked off yet. Add a task above, tick it off when it is done, and it will show here.` | browser, 390 and 1280 | PASS |
| 26 | Tasks → All empty | `No tasks yet — press Add Task above to add one.` | browser, 390 and 1280 | PASS |
| 27 | Import/Export → Backup Status | `No copy saved off this device yet` / `Local snapshots stay in this browser. Press Complete Backup (.ZIP) below to download a complete .ZIP backup and keep a copy off this device.` | browser, 390 and 1280 | PASS |
| 28 | Import/Export → Local Backups (0) | `No local backups saved yet. Save a manual snapshot anytime or edit records to trigger automatic rolling & monthly snapshots.` | browser, 390 and 1280 | PASS |
| 29 | Import/Export → Offloaded animals (0) dialog | `No animals are offloaded yet. Open an animal, change its Herd Status to Sold or Deceased, and save; the app will offer to offload its photos and care logs.` | browser, 390 and 1280 | PASS |
| 30 | Import/Export → Exporters → Formal Pedigree Subject Animal | `No animals yet — add one in Herd first` / `Add or select an animal first.` | browser, 390 and 1280 | PASS |
| 31 | Import/Export → Exporters → Animal Transfer File Subject Animal | `No animals yet — add one in Herd first` / `Add or select an animal first.` | browser, 390 and 1280 | PASS |
| 32 | Settings → Calendar Integration → no dated open task | `No open task has a date yet, so add a date to a task in Tasks, then come back to export the calendar.` | browser, 390 and 1280 | PASS |

### Other source lines for the passing states

- Home: `src/components/HomeSpeciesScreen.tsx:733-734`.
- Dashboard hub empty: `src/components/SpeciesDashboardScreen.tsx:763-766`. Pairings block: `src/components/speciesDashboard/SpeciesBreedingsBlock.tsx:100-101`.
- Herd: `src/components/herd/HerdListCard.tsx:102-104`; search clear `:112-120`.
- Animal Record: `src/components/herd/AnimalProfileView.tsx:945-946,993-994`; `src/components/herd/HerdCareJournal.tsx:605`; `src/components/AnimalPhotoGallery.tsx:545-568`.
- Bench: `src/components/BenchScreen.tsx:787-817`.
- Breeding Record: `src/components/breeding/PairingLoggerSection.tsx:248`; `src/components/breeding/BreedingLedgerSection.tsx:130-136`; `src/components/BreedingCalendarPanel.tsx:865-868`.
- Pedigree: `src/components/pedigree/PedigreeEmptyState.tsx`.
- Memo Pad: `src/components/SpeciesMemoScreen.tsx:545-550`.
- Tasks: `src/components/TasksScreen.tsx:516-517`.
- Import/Export: `src/components/UnifiedBackupVaultPanel.tsx:375`; `src/components/ColdStoreModal.tsx:220`; `src/components/importExport/ExportersSection.tsx:293-294`.
- Settings: `src/components/settings-sync/CalendarSection.tsx:827`.

### Limits

- **One source-only state:** Breeding Record → ledger filter no match; a saved pairing is needed to reach the filter-empty view, and this empty-workspace walk did not create one. Every other state in the tables was seen at both 390×844 and 1280×900.
- **Not walked by scope:** Admin, Developer, hidden modules (`shows`, `p2p-sync`, `cloud-sync`, `ocr-parser`, and all other hidden module ids), the Getting Started wizard, count-only stat cards, field placeholders other than the Memo Pad Write panel, and screens emptied only by wiping storage by hand.
- **Report only:** no app code, copy, test, gate, ceiling, prompt, release file or deploy was changed; no screenshots committed.
- **Next job this revealed:** one copy-and-action row for the five failing states (`EMPTY-DASHBOARD-1`, `EMPTY-DASHBOARD-2`, `EMPTY-DASHBOARD-3`, `EMPTY-HERD-1`, `EMPTY-IMPORTEXPORT-1`) — plain next-step sentences and reset actions for Gantt, Herd filters and Offloaded animals filters — then rewalk those five at 390×844 and 1280×900.
