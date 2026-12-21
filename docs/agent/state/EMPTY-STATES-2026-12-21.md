SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# Empty states — every empty state (idle shape 4), 2026-12-21

**Last-Edited Timestamp:** 2026-12-21

**Job:** idle work shape 4 from `AskKim/buffy` `agent/IDLE_WORK_SHAPES.md`: every empty state. Read-only walk; no app code, copy, test, gate, ceiling, prompt, release file or `AskKim/Pedigree` change.

**Base:** fresh `origin/main` from `AskKim/A3-5`, `df053b6fa3fbec56270275ba0b513aed00b7e87e`. Keeper build `npm run build` on that tree, `dist/assets/index-J645dF9x.js`; walked at 390 x 844 in headless Chromium from a fresh browser profile after Getting Started with `Add your first animal` (Rabbit only, no animals, no tasks, no memos).

**Scope:** the 10 keeper screens a new keeper can open: Home, Dashboard (Rabbit Hub), Herd, Bench, Breeding Record, Pedigree, Memo Pad, Tasks, Import/Export and Settings. I also opened the empty tab and panel views inside those screens (`Herd -> Archived`, `Breeding Record -> Breeding Calendar`, `Tasks -> Done/All`, `Memo Pad -> Formatted View`, Home `Week Ahead`, all six Settings sections and all Import/Export sections). Hidden modules and the Developer console are outside keeper scope, as in the shape 5 error-words walk. Count-only stat cards and empty input placeholders are not counted as separate empty states.

## PART 1 — FOR HUMANS

**Short answer: I walked 10 screens and checked 18 empty states. 3 empty states fail the shape: they do not say why the area is empty and what to do next.**

### The 3 failing empty states

| # | Screen | Words it shows now | What is missing |
| --- | --- | --- | --- |
| 1 | **Herd -> Archived** (`Herd status` set to `Archived (0)`) | `No rabbit has been archived yet. Archived records show here.` | It says why it is empty, but not what to do next. Add a next sentence such as `Archive an animal from its record first, then it shows here.` |
| 2 | **Breeding Record -> Breeding Calendar -> Farm Schedule (0)** (selected day, Shows hidden in keeper build) | `No rabbit breeding events, tasks scheduled on this date.` | It says there is nothing on this date, but not what to do next. Add a next sentence to pick another date, or add a pairing, task or breeding. |
| 3 | **Tasks -> Done** | `No tasks are ticked off yet.` | It says why it is empty, but not what to do next. Add a next sentence to add a task above, tick it off, then it shows here. |

### What passed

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

### Notes

- **Build stamp.** `AskKim/A3-5` fresh `origin/main` `df053b6fa`, keeper build `index-J645dF9x.js`; browser 390 x 844. No screenshots committed.
- **No app change.** This job is a look-and-record walk. It changes no source, copy, test, gate, ceiling, prompt or live file.
- **No layout change seen on the failing states.** The failures are missing words only; each message sits in its normal empty panel.
- **Next job this revealed:** fix the three failing empty-state sentences above in one copy row (Herd Archived, Breeding Calendar selected day, Tasks Done).

## PART 2 — FOR AI / DEVELOPERS

- **Walk path:** fresh browser storage -> wiped-recovery dialog `Start Over with an Empty App` -> Getting Started steps 1-3 with defaults (`Keep My Workspace`, `Keep Rabbit`) and `Add your first animal` -> `Finish setup`. Screens opened at `/`, `/dashboard/`, `/herd/`, `/bench/`, `/breeding/`, `/pedigree/`, `/memo/`, `/tasks/`, `/import-export/` and `/settings/` on the keeper build. Developer console was opened from Settings once for scope confirmation and excluded, like shape 5.
- **Exact failing sources:**
  - Herd Archived: `src/components/herd/HerdListCard.tsx:102` — `` `No ${speciesName} has been archived yet. Archived records show here.` `` (browser shows `No rabbit has been archived yet. Archived records show here.`).
  - Breeding Calendar selected day: `src/components/BreedingCalendarPanel.tsx:865-867` — `No {speciesProfile.name.toLowerCase()} breeding events, tasks{showsVisible ? ', or shows' : ''} scheduled on this date.` (with Shows hidden, the visible text is `No rabbit breeding events, tasks scheduled on this date.`).
  - Tasks Done: `src/components/TasksScreen.tsx:516` — `No tasks are ticked off yet.`
- **Existing tests that pin the current words:** `src/components/__tests__/herdScreenBulkAndFilters.render.test.tsx:947,961` and `src/components/__tests__/breedingCalendarPanelFlows.render.test.tsx:406`; help text also quotes the Tasks Done sentence in `src/components/HelpDocumentationModal.tsx:432`. No tests changed here.
- **Docs only:** this page, its rows in `docs/README.md`, `docs/agent/README.md` and `docs/agent/LIVE_DOCS.txt`, and the regenerated `KNOWLEDGE_BASE.md`. No `src/` or `scripts/` file changed.
