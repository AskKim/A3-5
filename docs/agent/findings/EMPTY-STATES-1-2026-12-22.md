SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# EMPTY-STATES-1 — Empty list screens at 390 × 844 on the keeper build — 2026-12-22

**Last-Edited Timestamp:** 2026-12-22
**Job:** `EMPTY-STATES-1`. Look at every main list screen when the workspace is empty on `AskKim/A3-5`, current `origin/main`, at 390 × 844. Each empty screen should say what it is for and give one clear next step. Find the screens that do not and fix the worst three. Keeper build only; Getting Started and the Dashboard hub are out of scope.
**Base:** fresh `origin/main` `16b971464` merged into this chat's branch before the walk.
**Build walked:** local keeper build (`npm run build`, `DEV_PAGES_REPO` unset, base `/`). `dist/build.json`: `entry assets/index-D-0E6DLu.js`, `commit 16b97146`, `appVersion 0.1.0-alpha.4`, `builtAt 2026-12-22T12:13:22.645Z`, `dev false`; `node scripts/check-bundle-hash.mjs dist` printed `entry assets/index-D-0E6DLu.js sha256 ed2273a81cf3`; precache 126 entries / 4634.37 KiB. Served from `/tmp/serve` on `http://127.0.0.1:3000/` with `python3 -m http.server --bind 0.0.0.0`.
**Browser:** headless Chromium 159 with a fresh profile per run at 390 × 844 (Android Phone UA, touch, DPR 2). Workspace created through Getting Started: `Continue` → `Continue` → `Add your first animal` → `Finish setup` (Rabbit only; no animals, no tasks, no memos, no breedings, no photos, no weights, no shows, no reports).
**Screenshots:** `docs/agent/findings/empty-states-1-2026-12-22/` (16 files, every one named below).
**Fix rows:** none. Every list screen reachable with zero data passed the test. Six named screens are not reachable as list screens in the keeper build; their reasons are in the table.

## PART 1 — FOR HUMANS

### Result

**4 of the 10 named screens are reachable list screens with an empty workspace, and all 4 pass. 6 are not reachable in the keeper build as list screens, so they are not failed.** No empty state failed, so no code fix, red-first test or fix landing ran. The only landing for this order is this findings page, its screenshots and its index/wire entries.

The test used for every screen: **can a new keeper tell what this screen is for and what to do first?**

### Every named screen

| Screen | Reachable with zero data? | Empty text seen at 390 × 844 | Result |
| --- | --- | --- | --- |
| Herd | Yes, `/herd/` (Active default; Archived select option) | Active: `No rabbit in your herd yet. Add the first one to start.` with an `Add Rabbit` button. Archived: `No rabbit has been archived yet. Open a rabbit and press Move to Archived to keep its record here.` with `Add Rabbit` visible above. | **PASS** — says what the list holds and names the first step; `Add Rabbit` opens the animal form. Screenshots `01-herd.webp`, `02-herd-archived.webp`. |
| Tasks | Yes, `/tasks/` (Open, Done, All filters) | Open and All: `No tasks yet — press Add Task above to add one.` Done: `No tasks are ticked off yet. Add a task above, tick it off when it is done, and it will show here.` | **PASS** — names the `Add Task` button that sits above the list; `Add Task` opens the task form. Screenshots `01-tasks.webp`, `03-tasks-done.webp`, `03-tasks-all.webp`. |
| Breeding | Yes, `/breeding/` (pairing logger, ledger, calendar day) | Logger: `Pick a Buck and a Doe, or type a new name, to log the pairing and schedule tasks.` and `Nothing is registered in the Rabbit herd yet. Type a Buck and a Doe below — each name is added to the herd marked Needs Attention, so you can fill in its details later. You can also add animals first in Herd.` Ledger: `No rabbit breeding records yet. Use the pairing logger above to log the first one.` Calendar day: `No rabbit breeding events or tasks are scheduled on this date. Pick another date, or log a pairing or add a task with a date to fill the day.` | **PASS** — the logger says where to start and the ledger points to it; the calendar says why the day is empty and how to fill it. Screenshots `01-breeding.webp`, `05-breeding-calendar.webp`. |
| Litters | No — there is no standalone Litters list screen in this build. Litters are rows in the Breeding & Kindling Ledger on `/breeding/` (covered by Breeding above) and in the Growth & Survival Lab, whose module `growth` is hidden. | Ledger: `No rabbit breeding records yet. Use the pairing logger above to log the first one.` | **Not reachable as a list screen** — no Litters route or screen exists; the Breeding ledger passes. |
| Cages | No — the `cages` module is hidden in the keeper build. Its hub block panels, the facility pen board and the animal editor cage field are stubbed out of the build and no route or door opens them. | None; no cage list is rendered. | **Not reachable** — hidden module in the keeper build (`MODULE_STATUS.cages: hidden`, `MODULE_MOUNTED_PANELS.cages`). |
| Shows | No — `/shows/` returns the static 404 page: `This page is not here` / `Address /shows/. Shows is not switched on in this build. It is one of the app’s screens, and this copy of The Free Pedigree Project has that part turned off.` The `shows` module is hidden. | None; no Shows list is rendered. | **Not reachable** — hidden module in the keeper build. Screenshot `01-shows.webp`. |
| Notes | Yes, as the Memo Pad at `/memo/` (the only notes screen in the keeper build; Personal Journal is hidden) | Write view: header `Permanent local scratch pad for rabbit notes, feed ratios, show reminders, and quick checklists. Saved automatically on this device.` and textarea placeholder `Write permanent rabbit scratch notes here...`. Formatted View: `Nothing written in Rabbit Memo Pad yet. Switch to Write to add an entry.` | **PASS** — the header says what the pad is for and both views name the next step. Screenshots `01-memo.webp`, `04-memo-formatted.webp`. |
| Photos | No — there is no standalone Photos list screen. Animal Photos is a section inside an animal record, so it needs an animal first; the Draft Photos screen is a field in the animal editor. | None; no photo list can open with zero animals. | **Not reachable with zero data** — photos belong to an animal record, and a fresh workspace has no animal. |
| Weights | No — there is no standalone Weights list screen. Weights & Care Journal is a section inside an animal record (needs an animal), and the Growth & Survival Lab route `/growth/` is hidden: `Growth is not switched on in this build.` | None; no weight list can open with zero animals. | **Not reachable with zero data** — the per-animal journal needs an animal and the `growth` module is hidden. Screenshot `01-growth.webp`. |
| Reports | No — `/reports/` returns the static 404 page: `This page is not here` / `Address /reports/. Reports is not switched on in this build.` The `reports` module is hidden. | None; no Reports list is rendered. | **Not reachable** — hidden module in the keeper build. Screenshot `01-reports.webp`. |

### Pass and fail count per screen

| Screen | States checked | Pass | Fail | Unreachable |
| --- | --- | --- | --- | --- |
| Herd | 2 (Active, Archived) | 2 | 0 | 0 |
| Tasks | 2 (Open/All, Done) | 2 | 0 | 0 |
| Breeding | 3 (logger, ledger, calendar day) | 3 | 0 | 0 |
| Notes (Memo Pad) | 2 (Write, Formatted View) | 2 | 0 | 0 |
| Litters | — | — | — | not a standalone list screen; ledger passes above |
| Cages | — | — | — | hidden module `cages` |
| Shows | — | — | — | hidden module `shows` |
| Photos | — | — | — | animal-record section, needs an animal |
| Weights | — | — | — | animal-record section or hidden module `growth` |
| Reports | — | — | — | hidden module `reports` |

Totals: **9 reachable empty states checked, 9 pass, 0 fail. 6 of the 10 named screens are not reachable as list screens with zero data.**

### Other keeper list screens seen while checking routes (not in the brief list)

| Screen | Empty text seen | Result |
| --- | --- | --- |
| Pedigree `/pedigree/` | `Add a rabbit in the Herd tab to explore multi-generation pedigree charts.` + `Print / Export Blank Pedigree Template` | PASS. Screenshot `01-pedigree.webp`. |
| Bench `/bench/` | `No rabbit records are ready for Bench yet` / `Use Add Rabbit to add your first rabbit.` + `Add Rabbit` | PASS. Screenshot `01-bench.webp`. |
| Personal Journal `/journal/` | 404: `Journal is not switched on in this build.` | Not reachable; hidden module `journal`. Screenshot `01-journal.webp`. |

### Console

No page error at 390 × 844 on the reachable list screens. The only console entries in the fresh-profile runs were four `Failed to load resource: the server responded with a status of 404 (Not Found)` lines from the static 404 deep-link checks (`/shows/`, `/reports/`, `/growth/`, `/journal/`); the reachable screens raised none.

### Owner notes (outside this order's scope)

- **The brief names screens this keeper build does not show as list screens.** Cages, Shows and Reports are hidden modules in `MODULE_STATUS` (no route, no door); Growth (the Weights route) and Journal (the other notes route) are hidden the same way. Litters, Photos and Weights are not standalone screens even in source: litters are the Breeding & Kindling Ledger, photos and weights are sections inside an animal record. Owner call: whether these hidden or animal-record surfaces should be walked later on an audit build (`PEDIGREE_HIDDEN_AUDIT=1 npm run build`), or whether any should be added as keeper screens. Both would be new work outside this order.
- **There is no shared empty-state component for list screens.** The repo has `PedigreeEmptyState` (pedigree only) and `EmptyWorkspaceNotice` (deep link before setup); every list screen keeps its own empty block. There was therefore no shared component to edit, and no missing sentence or button was found in the reachable ones. A shared component would be a new feature, so it was left for the owner.
- **Herd Archived on a brand-new workspace.** The Archived tab with zero animals reads `No rabbit has been archived yet. Open a rabbit and press Move to Archived to keep its record here.` while the only rabbit to open has to be added first. `Add Rabbit` is visible above it, and the wording is pinned by earlier tests and walks, so it was not changed. Owner wording call: whether to add “Add your first rabbit first” when the herd itself is empty.
- **Reports roster wording when re-enabled.** Earlier findings note the roster report reads `No rabbit records matched this report.` with no animals; Reports is hidden in the keeper build, so it was not changed here.

## PART 2 — FOR AI / DEVELOPERS

- **Walk path:** fresh browser storage → Getting Started step 1 `Continue` → step 2 `Continue` → step 3 `Add your first animal` → `Finish setup` → visited `/herd/`, `/tasks/`, `/breeding/`, `/memo/`, `/pedigree/`, `/bench/`, `/shows/`, `/reports/`, `/growth/`, `/journal/`; then `Herd status` select `Archived`, Tasks filters `Done` and `All`, Memo Pad `Formatted View`, Breeding `Breeding Calendar`.
- **Source anchors for reachable empty states:** `src/components/herd/HerdListCard.tsx:102-120`; `src/components/TasksScreen.tsx:514-517`; `src/components/breeding/PairingLoggerSection.tsx:248`; `src/components/breeding/BreedingLedgerSection.tsx:128-131`; `src/components/BreedingCalendarPanel.tsx:865-868`; `src/components/SpeciesMemoScreen.tsx:545-550`; `src/components/pedigree/PedigreeEmptyState.tsx`; `src/components/BenchScreen.tsx:787-817`.
- **Hidden module anchors:** `src/app/moduleHiderIds.ts` `MODULE_STATUS` (content defaults from `src/app/contentPluginManifest.ts`: `reports`, `growth`, `shows`, `journal`, `cages` are `hidden`). Keeper build `dist/hidden-omitted.json` omits the matching route screens.
- **No source, test, gate, ceiling, prompt, deploy, register or `AskKim/Pedigree` change.** Only this findings page, its 16 screenshots, its rows in `docs/README.md`, `docs/agent/README.md` and `docs/agent/LIVE_DOCS.txt`, and the wire entry were added.
- **Checks on the final branch tip:** `npx tsc --noEmit` PASS, `npm run build` PASS, `npm run verify:gates` PASS (after the doc rows and wire entry), browser screenshots at 390 × 844 on `assets/index-D-0E6DLu.js`.
- **Limits:** hidden modules were not forced on in an audit build by scope; Photos and Weights were not driven because no animal exists in an empty workspace; the Dashboard hub and Getting Started were skipped by order.
