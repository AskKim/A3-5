SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# Shape 4 — empty states on a fresh keeper (2026-12-26)

**Last-Edited Timestamp:** 2026-12-26

**Job:** idle work shape 4 from `AskKim/buffy` `agent/IDLE_WORK_SHAPES.md`: "Every empty state. Done when the file lists each screen whose empty state does not say why it is empty and what to do next." Look only: no app code, no test, no gate, no budget, no ceiling, no workflow, no `AGENTS.md`, no deploy file and no engine pin changed.

**Base and build stamp:** clean `main` on `AskKim/A3-5` at **`950c8ea4f`**. Keeper build from `npm run build` at **`builtAt` `2026-12-26T10:18:56.969Z`**, entry **`assets/index-h6d11ckO.js`**, `appVersion` `0.1.0-alpha.4`, `commit` `950c8ea4`, `dev: false`. Served from `dist/` on port 3024 and walked in headless Chromium **159.0.8154.6** with Playwright at **390 × 844, touch on, mobile on, device scale factor 1**, first on a fresh empty workspace (0 animals, 0 photos, 0 breedings, 0 tasks, 0 backups) and then with one added rabbit (`Empty Walk Doe`) to reach the animal profile and the Species Hub blocks.

## PART 1 — FOR HUMANS

### Count line

**35 empty states were judged on build `assets/index-h6d11ckO.js` (`builtAt` `2026-12-26T10:18:56.969Z`, `commit` `950c8ea4`, `dev: false`): 0 fail, 35 pass. Every judged empty state says why it is empty and gives a next step, with a control or a named path to do it.**

**Failing states: none.** No keeper-reachable empty state is a bare heading, a bare zero, a blank panel or a message with no next step.

### Empty states judged (exact words on screen)

Every row below passes both checks: it says why it is empty, and it says what to do next with a way to do it.

| # | Screen | Exact words the keeper sees | Why it is empty | Next step and way | Result |
| --- | --- | --- | --- | --- | --- |
| 1 | Home — Week Ahead (collapsed) | `Week Ahead` `Clear` `Nothing in the next 7 days. Expand for Next 14 Days.` | Nothing in the next 7 days | The same card is a button that expands to Next 14 Days | Pass |
| 2 | Home — Week Ahead (expanded) | `No tasks or expected births scheduled within the next 7 days. Switch to Next 14 Days above, or add a task in Tasks.` | No tasks or expected births in the next 7 days | Switch to Next 14 Days above, or add a task in Tasks | Pass |
| 3 | Home — Start your herd card | `Register your first animal` … `Trying things out? Load a sample herd to explore the screens — it is labeled and removable in one click.` `Load a sample herd` | Workspace has no animals yet | `Register your first animal` and `Load a sample herd` buttons | Pass |
| 4 | Dashboard (Species Hub) — Rabbit Hub is Ready | `Rabbit Hub is Ready` `No rabbit records are logged yet. Register your first buck or doe to start your own herd, or load a sample herd to look around.` | No rabbit records logged | `Add Rabbit` and `Add sample data` buttons | Pass |
| 5 | Dashboard — Upcoming Kindlings & Breeding Record (one animal) | `No rabbit pairings logged yet. Open Breeding Record to log the first pairing.` | No pairings logged | `Open Breeding Record` button | Pass |
| 6 | Dashboard — Tasks Open (0) (one animal) | `All rabbit tasks are caught up. Press Add Task above to add one.` | No open tasks | `Add Task` above, named in the sentence | Pass |
| 7 | Dashboard — Tasks Done (0) (one animal) | `No completed tasks yet. Add a task above and tick it off when it is done, and it will show here.` | No completed tasks | `Add Task` above, then tick it off | Pass |
| 8 | Dashboard — Tasks Gantt (one animal) | `No rabbit tasks to show on the timeline yet. Press Add Task above to add one.` | No tasks for the timeline | `Add Task` above, named in the sentence | Pass |
| 9 | Herd — no animals | `No rabbit in your herd yet. Add the first one to start.` `Add Rabbit` | Herd has no rabbit | `Add Rabbit` button | Pass |
| 10 | Herd — Archived (0) | `No rabbit has been archived yet. Open a rabbit and press Move to Archived to keep its record here.` | No archived rabbit | Open a rabbit and press Move to Archived (`Add Rabbit` is in the header when the herd is empty) | Pass |
| 11 | Herd — filtered-empty (age `Kits (0)` or sex `Bucks (0)`) | `No rabbit animals match this filter. Change the Herd Status, sex, age or breed filter above, or press Reset Herd Filters to see all rabbits.` `Reset Herd Filters` | No rabbit matches the filter | Change the filter or press `Reset Herd Filters` | Pass |
| 12 | Herd — search with no result (`zzzz`) | `No rabbit animals match this filter. Change the search, or clear it to see all your rabbits.` `Clear Search “zzzz”` | No rabbit matches the search | `Clear Search “zzzz”` button | Pass |
| 13 | Bench — empty queue | `Bench Queue: 0 animals` `0 / 0 logged this session (0%)` `No rabbit records are ready for Bench yet` `Use Add Rabbit to add your first rabbit.` `Add Rabbit` | No rabbit ready for Bench | `Add Rabbit` button | Pass |
| 14 | Breeding — pairing logger with no herd | `Nothing is registered in the Rabbit herd yet. Type a Buck and a Doe below — each name is added to the herd marked Needs Attention, so you can fill in its details later. You can also add animals first in Herd.` | No rabbit registered in herd | Type a Buck and a Doe below, or add animals in Herd | Pass |
| 15 | Breeding — Breeding & Kindling Ledger (0) | `No rabbit breeding records yet. Use the pairing logger above to log the first one.` | No breeding records | Use the pairing logger above | Pass |
| 16 | Breeding — Schedule tasks preview | `To preview the tasks, pick a Buck and a Doe.` | No parents picked yet | Pick a Buck and a Doe | Pass |
| 17 | Breeding — Breeding Calendar, selected date | `FARM SCHEDULE (0)` `No rabbit breeding events or tasks are scheduled on this date. Pick another date, or log a pairing or add a task with a date to fill the day.` | No breeding event or task on this date | Pick another date, or log a pairing or add a dated task | Pass |
| 18 | Tasks — Open empty | `No tasks yet — press Add Task above to add one.` | No tasks yet | `Add Task` above, named in the sentence | Pass |
| 19 | Tasks — Done empty | `No tasks are ticked off yet. Add a task above, tick it off when it is done, and it will show here.` | No ticked-off tasks | `Add Task` above, then tick it off | Pass |
| 20 | Tasks — Print task list preview | `No tasks to print. This list is empty, so add a task in Tasks, then print it again.` | List is empty | Add a task in Tasks, then print again | Pass |
| 21 | Tasks — Breeding Tick Sheet preview | `No breedings in the last 35 days. Record a breeding in Breeding, then print the sheet again.` | No breedings in the last 35 days | Record a breeding in Breeding, then print again | Pass |
| 22 | Pedigree — no rabbits | `Add a rabbit in the Herd tab to explore multi-generation pedigree charts.` `Print / Export Blank Pedigree Template` | No rabbit in herd | Add a rabbit in the Herd tab (Herd is in the bottom navigation) | Pass |
| 23 | Memo Pad — Write empty | `Nothing written in Rabbit Memo Pad yet. Start typing to add an entry.` | Nothing written yet | Start typing in the pad | Pass |
| 24 | Memo Pad — Formatted View empty | `Nothing written in Rabbit Memo Pad yet. Switch to Write to add an entry.` | Nothing written yet | `Write` view, named in the sentence | Pass |
| 25 | Import/Export — Local Backups (0) | `No local backups saved yet. Save a manual Backup Copy anytime or edit records to trigger automatic rolling & monthly Backup Copies.` | No local backup saved | `Save Local Backup Now` button in the same block, or edit records | Pass |
| 26 | Import/Export — Offloaded animals (0) dialog | `No animals are offloaded yet. Open an animal, change its Herd Status to Sold or Deceased, and save; the app will offer to offload its photos and care logs.` | No offloaded animals | Open an animal, change Herd Status to Sold or Deceased, and save | Pass |
| 27 | Import/Export — exporter Subject Animal (Formal Pedigree and Animal Transfer File) | `No animals yet — add one in Herd first` … `Add or select an animal first.` | No animals in herd | Add one in Herd first, then select a subject animal | Pass |
| 28 | Import/Export — Backup Status, no off-device copy | `No copy saved off this device yet` … `No copy saved off this device yet Local Backup Copies stay in this browser. Press Complete Backup (.ZIP) below to download a complete .ZIP backup and keep a copy off this device.` | No off-device backup saved | `Complete Backup (.ZIP)` below, named in the sentence | Pass |
| 29 | Settings — Calendar export, no dated open task | `No open task has a date yet, so add a date to a task in Tasks, then come back to export the calendar.` | No open task has a date | Add a date to a task in Tasks, then come back | Pass |
| 30 | Settings — Backup, Install & Shortcuts, no off-device copy | `No copy saved off this device yet` `Local Backup Copies stay in this browser. Download a complete .ZIP backup (Import/Export → Complete Backup (.ZIP)) to keep a copy off this device.` `Open Import/Export` | No off-device backup saved | `Open Import/Export` button, or the named Complete Backup path | Pass |
| 31 | Animal profile — Animal Photos (0) | `No photos yet. Use the button below to add photos of this rabbit.` | No photo on this rabbit | `Add 1 or multiple photos for Empty Walk Doe` button | Pass |
| 32 | Animal profile — Parents and Offspring, Sire (Buck) | `No sire is recorded yet. One parent is missing — use Edit Details or Pedigree to add or link one.` | No sire recorded | Edit Details or Pedigree, both on the profile/header | Pass |
| 33 | Animal profile — Parents and Offspring, Dam (Doe) | `No dam is recorded yet. One parent is missing — use Edit Details or Pedigree to add or link one.` | No dam recorded | Edit Details or Pedigree, both on the profile/header | Pass |
| 34 | Animal profile — Breeding card | `No breeding recorded for Empty Walk Doe yet. Use Start a breeding to log a pairing.` | No breeding recorded for this animal | `Start a breeding` button | Pass |
| 35 | Animal profile — Weights & Care Journal (0 entries) | `No care or weight entries yet. Use Log weight or care above to add the first entry.` | No care or weight entries | `Log weight or care` button | Pass |

### Screens asked for that are not empty-state screens in this build

- **Retired:** there is no Retired screen or Retired Herd Status filter in this keeper build. The Herd Status filter offers only `Active (0)` and `Archived (0)`; `Retired` is a per-animal Herd Status choice in the Add/Edit Rabbit form (`Kit`, `Active`, `Junior`, `Retired`, `Archived`, `Sold`, `Deceased`), and a retired animal stays in Active until it is archived. So there is no Retired empty-state list to judge.
- **Photos:** there is no standalone Photos screen. The only keeper photos list is `Animal Photos (0)` on the animal profile, judged at row 31. `Photos Folder Backup (0) (.ZIP)` in Import/Export is an export button with a count, not an empty list.
- **Calendar and events:** `/calendar/` and `/shows/` are not switched on in this keeper build. Opening `/calendar/` shows the not-here page `This page is not here` and `Calendar is not switched on in this build.`; `/shows/` shows the same not-here page. The reachable calendar is the Breeding Calendar panel, judged at row 17.
- **Reports:** `/reports/` is not switched on in this keeper build. Opening `/reports/` shows `This page is not here` and `Reports is not switched on in this build.`, so there is no empty state to judge.

### Limits

- The Settings → `Developer` button opens the diagnostics console inside Settings even though `/development/` itself shows the not-here page. That console is a helper/troubleshooting tool, not a keeper record list; its readouts (`OPFS /backups is currently empty.`, `No background jobs are currently paused due to lifecycle freeze or interruption.`, `No native WebView bridge events recorded in this session (platform: web-browser).`) were seen and are not counted as keeper empty states, matching the 2026-12-25 shape 4 walk.
- One theme only (Original Woodland & Copper default), one width (390 × 844, touch on, mobile on), fresh empty workspace plus one added rabbit; no sample herd, photos, breedings or backups were created. A fetched build after the two unrelated `main` commits `ShortcutsHelpDialog.tsx` and `AnimalEditorFooter.tsx` gave the same words on the same walk.
- Hidden routes in this keeper build, all showing the not-here page: `/calendar/`, `/reports/`, `/shows/`, `/journal/`, `/feed/`, `/economics/`, `/crm/`, `/judge/`, `/e-legs/`, `/growth/`, `/genetics/`. The walk had 0 console errors and 0 failed requests on keeper screens; the only earlier failed responses were the hidden route addresses themselves.

## PART 2 — FOR AI / DEVELOPERS

**Method.** One headless Chromium 159.0.8154.6 context (Playwright) at 390 × 844, `hasTouch: true`, `isMobile: true`, `deviceScaleFactor: 1`, against the keeper `dist/` served on port 3024 (`npx vite preview --host 0.0.0.0 --port 3024`). Getting Started was finished with `Continue`, `Continue`, the radio `getting-started-mode=empty` (`Add your first animal`) and `Finish setup`, giving 0 animals, 0 photos, 0 breedings, 0 tasks and 0 backups. Every keeper screen was opened by route (`/`, `/dashboard/`, `/herd/`, `/bench/`, `/breeding/`, `/tasks/`, `/pedigree/`, `/memo/`, `/import-export/`, `/settings/`) and by click: Herd `Add Rabbit` (one rabbit `Empty Walk Doe`) to open the animal profile; Herd filters and search `zzzz`; dashboard `Done (0)` and `Gantt`; Breeding `Breeding Calendar`; Tasks `Done`, `Print task list` and `Breeding Tick Sheet` (preview text read from the `about:srcdoc` iframe); Memo `Formatted View`; Settings sections; Import/Export `Offloaded animals (0)` dialog; Settings → `Developer` console. Each capture read the visible `innerText` of the topmost `[role="dialog"]` or `main`.

**Build stamp for every number and quote above:** `AskKim/A3-5` `950c8ea4f`, keeper build `assets/index-h6d11ckO.js`, `builtAt` `2026-12-26T10:18:56.969Z`, `appVersion` `0.1.0-alpha.4`, `commit` `950c8ea4`, `dev: false`.

**Failures to fix:** none.

**Previews rechecked after the 2026-12-25 fixes.** `src/domain/taskListPrint.ts` now prints `No tasks to print. This list is empty, so add a task in Tasks, then print it again.`; the Breeding Tick Sheet now prints `No breedings in the last 35 days. Record a breeding in Breeding, then print the sheet again.`; Home Week Ahead collapsed now shows `Nothing in the next 7 days. Expand for Next 14 Days.` inside the expandable card instead of only `Clear`.

**Checks on this page and its index rows only:** `git diff --check` PASS; `npm run audit:docs -- --check` on `docs/agent/findings/SHAPE-4-EMPTY-STATES-2026-12-26.md`, `docs/README.md` and `docs/agent/LIVE_DOCS.txt` PASS (0 findings on this page). No app code, test, gate, budget, ceiling, workflow, `AGENTS.md`, deploy file or engine pin changed. `npm run verify:live-docs` was not run.
