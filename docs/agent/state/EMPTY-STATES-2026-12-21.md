SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# Empty states — every empty state (idle shape 4), 2026-12-21

**Last-Edited Timestamp:** 2026-12-21

**Job:** idle work shape 4 from `AskKim/buffy` `agent/IDLE_WORK_SHAPES.md`: every empty state, then the follow-up copy row for the three failing states (Herd Archived, Breeding Calendar Farm Schedule with nothing on the date, Tasks Done).

**Base walk:** fresh `origin/main` from `AskKim/A3-5`, `df053b6fa3fbec56270275ba0b513aed00b7e87e`. Keeper build `index-J645dF9x.js`; walked at 390 x 844 in headless Chromium after Getting Started with `Add your first animal` (Rabbit only, no animals, no tasks, no memos).

**Base fix and rewalk:** fresh `origin/main` `695973fda`, copy-only edits, keeper build `npm run build` `dist/assets/index-DxeKfSsg.js`; walked at 390 x 844 on the same empty Rabbit workspace (no animals, no tasks, no memos).

**Scope:** the 10 keeper screens a new keeper can open: Home, Dashboard (Rabbit Hub), Herd, Bench, Breeding Record, Pedigree, Memo Pad, Tasks, Import/Export and Settings. I also opened the empty tab and panel views inside those screens (`Herd -> Archived`, `Breeding Record -> Breeding Calendar`, `Tasks -> Done/All`, `Memo Pad -> Formatted View`, Home `Week Ahead`, all six Settings sections and all Import/Export sections). Hidden modules and the Developer console are outside keeper scope, as in the shape 5 error-words walk. Count-only stat cards and empty input placeholders are not counted as separate empty states.

## PART 1 — FOR HUMANS

**Result after the copy fix: 18 empty states checked, 0 fail. All 18 pass the shape.** The first walk on `df053b6fa` found 3 failures. The follow-up copy row fixed all 3, and the 390 x 844 rewalk on `695973fda` shows the new words on each screen.

### The 3 fixed empty states

| # | Screen | Old words (first walk) | New words (after fix) | Result |
| --- | --- | --- | --- | --- |
| 1 | **Herd -> Archived** (`Herd status` set to `Archived (0)`) | `No rabbit has been archived yet. Archived records show here.` | `No rabbit has been archived yet. Open a rabbit and press Move to Archived to keep its record here.` | PASS: says why it is empty and names the button that fills it |
| 2 | **Breeding Record -> Breeding Calendar -> Farm Schedule (0)** (selected day, Shows hidden in keeper build) | `No rabbit breeding events, tasks scheduled on this date.` | `No rabbit breeding events or tasks are scheduled on this date. Pick another date, or log a pairing or add a task with a date to fill the day.` | PASS: says why the day is empty and gives next steps; with Shows visible it reads `No rabbit breeding events, tasks, or shows are scheduled on this date. Pick another date, or log a pairing or add a task with a date to fill the day.` |
| 3 | **Tasks -> Done** | `No tasks are ticked off yet.` | `No tasks are ticked off yet. Add a task above, tick it off when it is done, and it will show here.` | PASS: says why it is empty and gives the next step |

### What passed in the first walk and still passes (15)

| Screen / empty state | Words it shows now | Result |
| --- | --- | --- |
| Home — new workspace starter | `Start your herd` with `Register your first animal`; sample herd option beside it | PASS: says this is the start and gives the first action |
| Home -> Week Ahead (Next 7 Days) | `No tasks or expected births scheduled within the next 7 days. Switch to Next 14 Days above, or add a task in Tasks.` | PASS: says why and gives two next steps; the Next 14 Days sentence also says `Add a task in Tasks to see it here.` |
| Dashboard — Rabbit Hub | `Rabbit Hub is Ready` / `No rabbit records are logged yet. Register your first buck or doe to start your own herd — or load a sample herd to try pedigrees and Master Task List cascading.` | PASS |
| Herd -> Active | `No rabbit in your herd yet. Add the first one to start.` with `Register First Rabbit` | PASS |
| Bench | `No rabbit records are ready for Bench yet` / `Add active or junior rabbit records in the Herd Registry to start sequential animal entry.` | PASS |
| Breeding Record — pairing logger | `Pick a Buck and a Doe, or type a new name, to log the pairing and schedule tasks.` and `Nothing is registered in the Rabbit herd yet. Type a Buck and a Doe below — each name is added to the herd marked Needs Attention, so you can fill in its details later. You can also add animals first in Herd.` | PASS |
| Breeding Record — ledger | `No rabbit pairings recorded yet. Use the pairing logger above to log the first pairing.` | PASS |
| Pedigree | `Add a rabbit in the Herd tab to explore multi-generation pedigree charts.` with `Print / Export Blank Pedigree Template` | PASS |
| Memo Pad -> Write and Formatted View | Write placeholder starts `Write permanent rabbit scratch notes here...`; Formatted View says `Nothing written in Rabbit Memo Pad yet. Switch to Write to add an entry.` | PASS |
| Tasks -> Open / All | `No tasks here — add one above and it joins the hub board.` | PASS |
| Import/Export -> Backup Status | `No backup file saved yet` / `Press Complete Backup (.ZIP) below to download a complete .ZIP backup and safeguard your records, database, and images.` | PASS |
| Import/Export -> Local Backups | `No local backups saved yet. Save a manual snapshot anytime or edit records to trigger automatic rolling & monthly snapshots.` | PASS |
| Import/Export -> Offloaded animals | `No animals are offloaded yet. Open an animal, change its Herd Status to Sold or Deceased, and save; the app will offer to offload its photos and care logs.` | PASS |
| Import/Export -> Exporters (Formal Pedigree and Animal Transfer File) | `No animals yet — add one in Herd first` / `Add or select an animal first.` | PASS |
| Settings -> Calendar Integration | `No open task has a date yet, so add a date to a task in Tasks, then come back to export the calendar.` | PASS |

### Checks for the copy fix

- **Focused tests:** 4 test files, 92 tests passed (`herdScreenBulkAndFilters.render.test.tsx`, `breedingCalendarPanelFlows.render.test.tsx`, `tasksScreen.render.test.tsx`, `HelpDocumentationModal.test.tsx`).
- **`npm run lint`:** PASS (`tsc --noEmit`).
- **`npm run verify:gates`:** PASS after `npm run knowledge:write`.
- **`npm run verify:bundle-budget`:** PASS on both directions. Dev preview `134 precache entries / 4961 KiB` against the unchanged 4961 KiB ceiling (115 chunks, 673 edges, boot 29 chunks / 1213 KiB + 4 KiB allowance). Keeper `127 precache entries / 4608 KiB` (107 chunks, 627 edges, boot 23 chunks / 1212 KiB). No ceiling was raised.
- **390 x 844 rewalk:** checked the three screens on the keeper build; each shows its new sentence. No layout or screen-shape change and no `src/App.tsx` change.
- **Not run:** full test suite, coverage, a 1280-wide rewalk, the other seven screens again, or a live deploy.

### Notes

- **Copy only.** The fix changes the three empty-state sentences and the matching Tasks help quote. No behavior, layout, styles, or screen shape changed. `src/App.tsx` was not touched.
- **No screenshots committed.**
- **Next job this revealed:** none for empty states; all 18 checked empty states pass shape 4.

## PART 2 — FOR AI / DEVELOPERS

- **Walk path:** fresh browser storage -> wiped-recovery dialog `Start Over with an Empty App` -> Getting Started steps 1-3 with defaults (`Keep My Workspace`, `Keep Rabbit`) and `Add your first animal` -> `Finish setup`. Screens opened at `/`, `/dashboard/`, `/herd/`, `/bench/`, `/breeding/`, `/pedigree/`, `/memo/`, `/tasks/`, `/import-export/` and `/settings/` on the keeper build. Developer console was opened from Settings once for scope confirmation and excluded, like shape 5. The rewalk opened `/herd/` (`Herd status` = `Archived`), `/breeding/` -> `Breeding Calendar` (selected day with Farm Schedule 0), and `/tasks/` -> `Done`.
- **Changed source copy:**
  - Herd Archived: `src/components/herd/HerdListCard.tsx:102` — `` `No ${speciesName} has been archived yet. Open a ${speciesName} and press Move to Archived to keep its record here.` ``
  - Breeding Calendar selected day: `src/components/BreedingCalendarPanel.tsx:865-868` — `No {speciesProfile.name.toLowerCase()} breeding events{showsVisible ? ', tasks, or shows' : ' or tasks'} are scheduled on this date. Pick another date, or log a pairing or add a task with a date to fill the day.`
  - Tasks Done: `src/components/TasksScreen.tsx:516` — `No tasks are ticked off yet. Add a task above, tick it off when it is done, and it will show here.`
  - Matching help quote: `src/components/HelpDocumentationModal.tsx:432`.
- **Tests updated:** `src/components/__tests__/herdScreenBulkAndFilters.render.test.tsx:947,961`; `src/components/__tests__/breedingCalendarPanelFlows.render.test.tsx:406`; `src/components/__tests__/tasksScreen.render.test.tsx` (new Done empty-state guard); `src/components/__tests__/HelpDocumentationModal.test.tsx` (new Done help quote assertion).
- **Docs updated:** this page, its rows in `docs/README.md`, `docs/agent/README.md` and `docs/agent/LIVE_DOCS.txt`, plus regenerated `KNOWLEDGE_BASE.md`. No `src/App.tsx`, no boot entry, no behavior or screen shape change, and no budget ceiling change.
