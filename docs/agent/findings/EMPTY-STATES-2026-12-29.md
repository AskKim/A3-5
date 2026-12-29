SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# Empty states on the production keeper build (phone first, then desktop)

Build walked: production keeper build **ed1154f8 / index-CWLGMbHK.js**, `builtAt`
`2026-12-29T05:39:10.047Z` (`dist/build.json`, `dev false`). The stamp sits beside every screen
name and applies to the words measured in that row.

## PART 1 — FOR HUMANS

I walked the reachable empty states on two workspaces, phone width first (390 × 844, touch on),
then desktop width (1280 × 800): an empty workspace with 11 species and 0 animals, and the same
workspace after adding one Rabbit (`Empty Walk Doe`, ear `EW-1`, Doe, Active) with no parents,
breedings, litters, tasks, memos or backups. No app code changed.

Two questions per row: does the empty state say **why** it is empty, and does it say **what to do
next**? A **silent** screen here means it fails at least one of the two. No reachable empty state
is fully silent (missing both). One row misses the next step: the unreachable Journal route (row 27). The Breeding nestbox panel
(row 21) was fixed on 2026-12-29; its original walk and fix are recorded below. Journal is not
switched on in the production keeper build, so its empty state could not be reached.

1. **[ed1154f8 / index-CWLGMbHK.js] Home — All Species, no animals.**
   Reached at `/` after Getting Started with all 11 species selected and `Add your first animal`.
   Exact words: `Start your herd`, `Register your first animal`, `Species 11`, `Gestations 0`,
   `Open Tasks 0`, and `Nothing in the next 7 days. Expand for Next 14 Days.` Why: **yes**
   (`Start your herd`, counts at 0; the screen never says "no animals yet" in a sentence). Next:
   **yes** (`Register your first animal`; `Add Species (Configure Livestock & Prefix in Settings)`).
   Silent? No. If it were silent, the keeper would likely open a species card (`Open Hub`) instead
   of registering the first animal.

2. **[ed1154f8 / index-CWLGMbHK.js] Species hub tab — Rabbit, no animals.**
   Reached from Home `Rabbit` → `Open Hub` (`/dashboard/`), Species selector `Rabbit`. Exact words:
   `Rabbit Hub is Ready` and `No rabbit records are logged yet. Register your first buck or doe to
   start your own herd, or load a sample herd to look around.` Buttons: `Add Rabbit`,
   `Add sample data`, `Open Rabbit Memo Pad`, `Tasks`. Why: **yes**. Next: **yes**. Silent? No.

3. **[ed1154f8 / index-CWLGMbHK.js] Species hub tab — Goat, no animals.**
   Same shell, Species selector `Goat`. Exact words: `Goat Hub is Ready` and `No goat records are
   logged yet. Register your first buck or doe to start your own herd, or load a sample herd to
   look around.` Buttons include `Add Goat`, `Add sample data`, `Open Goat Memo Pad`, `Tasks`.
   Why: **yes**. Next: **yes**. Silent? No.

4. **[ed1154f8 / index-CWLGMbHK.js] Species hub tab — Sheep, no animals.**
   Same shell, Species selector `Sheep`. Exact words: `Sheep Hub is Ready` and `No sheep records
   are logged yet. Register your first ram or ewe to start your own herd, or load a sample herd to
   look around.` Buttons include `Add Sheep`, `Add sample data`, `Open Sheep Memo Pad`, `Tasks`.
   Why: **yes**. Next: **yes**. Silent? No.

5. **[ed1154f8 / index-CWLGMbHK.js] Species hub tab — Swine / Pig, no animals.**
   Same shell, Species selector `Swine / Pig`. Exact words: `Swine / Pig Hub is Ready` and
   `No swine / pig records are logged yet. Register your first boar or sow to start your own herd,
   or load a sample herd to look around.` Buttons include `Add Swine / Pig`, `Add sample data`,
   `Open Swine / Pig Memo Pad`, `Tasks`. Why: **yes**. Next: **yes**. Silent? No.

6. **[ed1154f8 / index-CWLGMbHK.js] Species hub tab — Cattle, no animals.**
   Same shell, Species selector `Cattle`. Exact words: `Cattle Hub is Ready` and `No cattle records
   are logged yet. Register your first bull or cow to start your own herd, or load a sample herd to
   look around.` Buttons include `Add Cattle`, `Add sample data`, `Open Cattle Memo Pad`, `Tasks`.
   Why: **yes**. Next: **yes**. Silent? No.

7. **[ed1154f8 / index-CWLGMbHK.js] Species hub tab — Guinea Pig, no animals.**
   Same shell, Species selector `Guinea Pig`. Exact words: `Guinea Pig Hub is Ready` and `No guinea
   pig records are logged yet. Register your first boar or sow to start your own herd, or load a
   sample herd to look around.` Buttons include `Add Guinea Pig`, `Add sample data`,
   `Open Guinea Pig Memo Pad`, `Tasks`. Why: **yes**. Next: **yes**. Silent? No.

8. **[ed1154f8 / index-CWLGMbHK.js] Species hub tab — Chinchilla, no animals.**
   Same shell, Species selector `Chinchilla`. Exact words: `Chinchilla Hub is Ready` and `No
   chinchilla records are logged yet. Register your first buck or doe to start your own herd, or
   load a sample herd to look around.` Buttons include `Add Chinchilla`, `Add sample data`,
   `Open Chinchilla Memo Pad`, `Tasks`. Why: **yes**. Next: **yes**. Silent? No.

9. **[ed1154f8 / index-CWLGMbHK.js] Species hub tab — Ferret, no animals.**
   Same shell, Species selector `Ferret`. Exact words: `Ferret Hub is Ready` and `No ferret records
   are logged yet. Register your first hob or jill to start your own herd, or load a sample herd to
   look around.` Buttons include `Add Ferret`, `Add sample data`, `Open Ferret Memo Pad`, `Tasks`.
   Why: **yes**. Next: **yes**. Silent? No.

10. **[ed1154f8 / index-CWLGMbHK.js] Species hub tab — Alpaca, no animals.**
    Same shell, Species selector `Alpaca`. Exact words: `Alpaca Hub is Ready` and `No alpaca records
    are logged yet. Register your first macho or hembra to start your own herd, or load a sample
    herd to look around.` Buttons include `Add Alpaca`, `Add sample data`, `Open Alpaca Memo Pad`,
    `Tasks`. Why: **yes**. Next: **yes**. Silent? No.

11. **[ed1154f8 / index-CWLGMbHK.js] Species hub tab — Dog, no animals.**
    Same shell, Species selector `Dog`. Exact words: `Dog Hub is Ready` and `No dog records are
    logged yet. Register your first male or female to start your own herd, or load a sample herd to
    look around.` Buttons include `Add Dog`, `Add sample data`, `Open Dog Memo Pad`, `Tasks`.
    Why: **yes**. Next: **yes**. Silent? No.

12. **[ed1154f8 / index-CWLGMbHK.js] Species hub tab — Cat, no animals.**
    Same shell, Species selector `Cat`. Exact words: `Cat Hub is Ready` and `No cat records are
    logged yet. Register your first tom or queen to start your own herd, or load a sample herd to
    look around.` Buttons include `Add Cat`, `Add sample data`, `Open Cat Memo Pad`, `Tasks`.
    Why: **yes**. Next: **yes**. Silent? No.

13. **[ed1154f8 / index-CWLGMbHK.js] Herd — no animals.**
    Reached at `/herd/`, Species selector `Rabbit` (same shell walked for all 11 species options).
    Exact words: `No rabbit in your herd yet. Add the first one to start.` and button `Add Rabbit`.
    All 11 species options repeat that sentence with the species name (`No goat in your herd yet.
    Add the first one to start.`, `Add Goat`, and so on through `Cat`). Why: **yes**. Next: **yes**.
    Silent? No.

14. **[ed1154f8 / index-CWLGMbHK.js] Herd — search with no result.**
    With `Empty Walk Doe` in the Rabbit herd, typing `zzzz-no-result` in the herd search. Exact
    words: `No rabbit animals match this filter. Change the search, or clear it to see all your
    rabbits.` Button: `Clear Search “zzzz-no-result”`. Why: **yes**. Next: **yes**. Silent? No.

15. **[ed1154f8 / index-CWLGMbHK.js] Tasks — none at all.**
    Reached at `/tasks/`, Species `Rabbit`, with 0 tasks (Open and All filters). Exact words:
    `Tasks — Rabbit 0 open · 0 done. Overdue tasks first; tick one off or link it to an animal.`
    and `No tasks yet — press Add Task above to add one.` Button: `Add Task`. Why: **yes**. Next:
    **yes**. Silent? No.

16. **[ed1154f8 / index-CWLGMbHK.js] Tasks — Done filter, none done.**
    Same screen, filter `Done`. Exact words: `No tasks are ticked off yet. Add a task above, tick
    it off when it is done, and it will show here.` Why: **yes**. Next: **yes** (`Add Task`).
    Silent? No.

17. **[ed1154f8 / index-CWLGMbHK.js] Tasks — none due (Home Week Ahead agenda).**
    Reached on Home `/`, `Week Ahead`; collapsed at Next 7 Days: `Nothing in the next 7 days.
    Expand for Next 14 Days.` Expanded at Next 7 Days: `No tasks or expected births scheduled within
    the next 7 days. Switch to a longer horizon above, or add a task in Tasks.` At Next 14 Days:
    `No tasks or expected births scheduled within the next 14 days. Switch to a longer horizon
    above, or add a task in Tasks.` At Next 31 Days: `No tasks or expected births scheduled within
    the next 31 days. Add a task in Tasks to see it here.` Why: **yes**. Next: **yes**. Silent? No.

18. **[ed1154f8 / index-CWLGMbHK.js] Bench — no animals.**
    Reached at `/bench/`, Species `Rabbit`, with 0 animals. Exact words: `Bench Queue: 0 animals`,
    `No rabbit records are ready for Bench yet`, and `Use Add Rabbit to add your first rabbit.`
    Button: `Add Rabbit`. Why: **yes**. Next: **yes**. Silent? No.

19. **[ed1154f8 / index-CWLGMbHK.js] Bench — filter with no result.**
    With `Empty Walk Doe` present, typing `zzzz-no-result` in the Bench filter. Exact words: `No
    Rabbit Animals Match This Bench Filter` and `Try switching back to All animals, clearing your
    search filter, or picking All breeds.` Button: `Reset Bench Filters`. Why: **yes**. Next:
    **yes**. Silent? No.

20. **[ed1154f8 / index-CWLGMbHK.js] Breeding Record — no litters.**
    Reached at `/breeding/`, Species `Rabbit`, with `Empty Walk Doe` present and 0 breedings.
    Exact words: `Rabbit Breeding & Kindling Ledger (0) No rabbit breeding records yet. Use the
    pairing logger above to log the first one.` The calendar strip also says `No active breedings
    due in 2026-12.` The pairing form shows `Log Rabbit Breeding` and `Pick both parents and the
    bred date to log this breeding.` Why: **yes**. Next: **yes** (use the pairing logger above;
    `Log Rabbit Breeding`). Silent? No.

21. **[ed1154f8 / index-CWLGMbHK.js; fixed 2026-12-29 on bd151a65 + row 21 fix / index-CRstiLBY.js] Breeding Record — Nestboxes Needed This Month panel.**
    Same `/breeding/` screen, panel `Breeding Calendar` → `Nestboxes Needed This Month (2026-12)`.
    Before the fix, exact words: `No active breedings due in 2026-12.` and the adjacent label
    `Available nestboxes`; the panel had no sentence or button with a next step. Why: **yes** (no
    active breedings due that month). Next: was **no**. Silent? was **Partly** (missing next step).
    **Fixed:** the panel keeps `No active breedings due in 2026-12.` and adds `Log a breeding above
    and set its bred date to see its due date and nestbox needs here.` with one sage button,
    `Log a breeding`. Pressing it scrolls to the pairing logger above and lands on the focused
    `Rabbit Breeding Record` heading. Checked at 320 px, 390 px and 1280 px desktop with no
    horizontal overflow. Now Why: **yes**. Next: **yes**. Silent? **No**.

22. **[ed1154f8 / index-CWLGMbHK.js] Pedigree — no animals.**
    Reached at `/pedigree/`, Species `Rabbit`, with 0 animals. Exact words: `Add a rabbit in the
    Herd tab to browse pedigrees.` Buttons: `Open Herd` and `Print / Export Blank Pedigree
    Template`. Why: **yes**. Next: **yes**. Silent? No.

23. **[ed1154f8 / index-CWLGMbHK.js] Pedigree — animal with no parents.**
    Reached at `/pedigree/` after adding `Empty Walk Doe` with no parents. Exact words include:
    `Incomplete pedigree (0/14 3-gen ancestors recorded) — 0.00% reflects missing ancestry.`;
    `Set an animal's own parents in Herd → the animal → Edit → Parents → Sire (Buck) / Dam (Doe) →
    Save Rabbit ...`; `Sire Unknown Buck Needed for 3-gen ARBA reg` and `Dam Unknown Doe Needed for
    3-gen ARBA reg`; `14 empty Gen 1–3 ancestor slots in the tree`; `Edit Subject Fields`;
    `15 things to fix in the 3-gen tree`; and `Link` buttons on the parent cards. Opening `Link`
    shows `Assign Sire (Buck)` / `Showing Rabbit candidates (active by default)` and `No active
    rabbit candidates available. Create a new parent record below.` with `+ Create & Link New
    Buck`. Why: **yes**. Next: **yes**. Silent? No.

24. **[ed1154f8 / index-CWLGMbHK.js] Memo Pad — empty.**
    Reached at `/memo/`, Species `Rabbit`, with no memo text. Write view shows `Nothing written in
    Rabbit Memo Pad yet. Start typing to add an entry.` and the textarea placeholder `Write
    permanent rabbit scratch notes here...`; Formatted View shows `Nothing written in Rabbit Memo
    Pad yet. Switch to Write to add an entry.` Why: **yes**. Next: **yes**. Silent? No.

25. **[ed1154f8 / index-CWLGMbHK.js] Import/Export hub — empty workspace.**
    Reached at `/import-export/`, with 0 animals and 0 backups. Exact empty-state words:
    `All Records 0 animals · 0 breedings 11 species · 0 tasks`; `No copy saved off this device yet`
    with `Press Complete Backup (.ZIP) below to download a complete .ZIP backup and keep a copy off
    this device.`; `No local backups saved yet. Save a manual Backup Copy anytime or edit records
    to trigger automatic rolling & monthly Backup Copies.`; and on exporter cards `No animals yet
    — add one in Herd first` with `Add or select an animal first.` Why: **yes**. Next: **yes**.
    Silent? No. There is no single empty screen here; every empty section has its own reason and
    next step.

26. **[ed1154f8 / index-CWLGMbHK.js] Search — no result.**
    Opened `Quick jump search` (`Quick jump finder`) on phone and desktop and typed
    `zzzz-no-result`. Exact words: `No matches for 'zzzz-no-result'. Try an ear #, name, or screen.`
    Why: **yes**. Next: **yes** (try another search). Silent? No.

27. **[ed1154f8 / index-CWLGMbHK.js] Journal — cannot be reached in the production keeper build.**
    Reached `/journal/` and `/?route=journal`; both rewrite to `/journal/` and show `Page not found`
    with `This page is not here`, `Address /journal/.`, `Journal is not switched on in this build.
    It is one of the app’s screens, and this copy of The Free Pedigree Project has that part turned
    off.`, a list of screens, and `Open the Developer page — it stays on your device, and help tools
    live there.` and `click here to open The Free Pedigree Project`. Why: **yes** (not switched on
    in this build). Next: **no** usable next step for the Journal; nothing says how to switch it on
    or use it. Silent? **Unreachable / partly** (no journal empty state to assess). A keeper is
    likely to go back to Memo Pad or think Journal records are missing.

### Count

- Numbered rows: **27**.
- Fully silent rows (no why and no next): **0**.
- Rows missing what to do next: **1** (row 27 unreachable Journal route has no journal next
  step). Row 21 was fixed on 2026-12-29 after this walk.
- Reachable screens whose empty state says both why and what to do next: all the others.
- Unreachable screen: **1** (Journal; not switched on in the production keeper build).

## PART 2 — FOR AI / DEVELOPERS

### Walk method

- Production build: `npm run build` on local `main` at `ed1154f89`; `dist/build.json` records entry
  `assets/index-CWLGMbHK.js`, commit `ed1154f8`, `builtAt` `2026-12-29T05:39:10.047Z`, `dev false`.
  The build was served from the chat's local static server on port 3009 through the preview
  hostname `https://pv-7d050cba209d-agent37-ac5c7849-92da-4360-ae0f-fca7e7f88d3d.freebuff.site/`.
  `origin/main` had moved to `f97709558` during the walk; the findings are recorded against the
  walked build above.
- Phone walk first: 390 × 844 CSS px with CDP touch emulation, `matchMedia('(pointer: coarse)')`
  true; desktop walk second: 1280 × 800.
- Workspace E: Getting Started → Farm `Keep default` → Species all 11 selected (`Rabbit`, `Goat`,
  `Sheep`, `Swine / Pig`, `Cattle`, `Guinea Pig`, `Chinchilla`, `Ferret`, `Alpaca`, `Dog`, `Cat`)
  → Start `Add your first animal` → `Finish setup`. Result: 11 species profiles, 0 animals, 0
  breedings, 0 tasks, 0 memos, 0 backups. The wizard redirects to `/import-export/` after finish.
- Workspace A: same workspace with one Rabbit added through Herd → `Add Rabbit`: name `Empty Walk
  Doe`, ear number `EW-1`, sex `Doe`, status `Active`; no sire, dam, breed, variety, birth date,
  weight, notes, photos, breeding, litter, task, memo or backup. Herd showed `1 animal`; the
  Rabbit hub is no longer in its empty state; the other 10 species hub tabs and all other empty
  states were re-checked with the animal present.
- Browser state only was changed (workspace data); no app code, tests, config, launch files or
  budget files were changed.

### Source anchors

- Home empty state: `src/components/HomeSpeciesScreen.tsx` (`Start your herd`,
  `Register your first animal`); `src/components/home/HomeWeekAheadAgenda.tsx` lines 122 and
  226-227; species count from `snapshot.speciesProfiles.length`.
- Species hub empty state: `src/components/SpeciesDashboardScreen.tsx` (`state.hubIsEmpty`);
  `src/components/speciesDashboard/SpeciesDashboardEmptyState.tsx` (`Hub is Ready`, `No ...
  records are logged yet`, `Add ...`, `Add sample data`, `Open ... Memo Pad`); species list
  `src/domain/models/speciesPresets.ts` (Rabbit, Goat, Sheep, Swine / Pig, Cattle, Guinea Pig,
  Chinchilla, Ferret, Alpaca, Dog, Cat).
- Herd: `src/components/herd/HerdListCard.tsx` lines 142-149 (`No ... in your herd yet. Add the
  first one to start.`), line 187 (`Add ...`), and search message at lines 148-151.
- Tasks: `src/components/tasksScreen/TaskListPanel.tsx` lines 87-90; filters
  `src/components/tasksScreen/shared.ts` lines 55-59 (`Open`, `Done`, `All`).
- Bench: `src/components/bench/BenchEmptyQueue.tsx` lines 50-65.
- Breeding: `src/components/breeding/BreedingLedgerSection.tsx` lines 142-151; nestbox panel
  `src/components/breeding/NestboxPlannerStrip.tsx`: the original walk found only the reason at
  old line 86 with no next-step copy. The row 21 fix adds the empty-state sentence and sage
  `Log a breeding` button; `src/components/breeding/useBreedingBindings.tsx` `goToPairingLogger`
  scrolls the logger into view and focuses the `pl` heading; `src/components/BreedingScreen.tsx`
  passes that handler to the panel.
- Pedigree: `src/components/pedigree/PedigreeEmptyState.tsx`; no-parent guidance
  `src/components/pedigree/PedigreeControlsPanel.tsx` line 568 and `PedigreeCanvas.tsx` line 613;
  link dialog `src/components/pedigree/PedigreeLinkParentDialog.tsx` lines 160-168.
- Memo Pad: `src/components/SpeciesMemoScreen.tsx` lines 777 and 785.
- Import/Export: `src/components/importExport/ExportersSection.tsx` lines 294-295;
  `src/components/UnifiedBackupVaultPanel.tsx` line 767; backup copy strings on
  `src/components/ImportExportHubScreen.tsx` and its sections.
- Search: `src/components/QuickJumpDialog.tsx` lines 490 and 506.
- Journal: `src/app/contentPluginManifest.ts` line 100 marks `journal` default `hidden`; route
  `/journal/` returns the not-found shell. The route source is `src/components/routes/journal.tsx`
  and the empty UI exists in `src/components/journal/JournalEmptyState.tsx`, but it is not
  reachable in this production keeper build.

### Row 21 fix walk (2026-12-29)

- After the fix, production keeper build `npm run build` on `bd151a65` plus the row 21 fix in the
  working tree; `dist/build.json` recorded entry `assets/index-CRstiLBY.js`, commit `bd151a65`,
  `builtAt` `2026-12-29T10:24:49.406Z`, `dev false`. Served from the same port 3009 local server
  and preview hostname. The workspace had Rabbit selected and 0 breedings.
- Widths walked: 320 × 700, 390 × 844, and desktop 1280 × 800. At each width the panel read
  `Nestboxes Needed This Month (2026-12)`, `No active breedings due in 2026-12.`, `Available
  nestboxes`, `Log a breeding above and set its bred date to see its due date and nestbox needs
  here.`, and the button read `Log a breeding`. No width had horizontal page overflow.
- Button measured 111 × 44 px at 320 px, 118 × 44 px at 390 px, and 118 × 44 px at desktop. The
  style matches the other empty-state action buttons: `min-h-11 px-4 py-2 rounded-lg
  bg-[var(--workspace-sage)] text-[var(--workspace-on-sage)] text-xs font-semibold`.
- Pressing the button at every width moved the page to the pairing logger above: scroll position
  became 0, the focused element was the `Rabbit Breeding Record` heading (`id="pl"`), and that
  heading was in view at 301 px (320), 261 px (390), and 281 px (desktop) from the viewport top.

### Limits

- Journal's empty state was not reached because the production keeper build turns the route off
  (`Journal is not switched on in this build.`). Its `JournalEmptyState.tsx` source copy was read
  but not walked in the browser.
- Growth, Feed, Economics, CRM, Reports, Judge, Genetics, Shows, E-Legs and Calendar routes are
  hidden in this keeper build by the same manifest and were not walked as empty states.
- The Import/Export page still had one staged `herd.csv` draft from the earlier browser session in
  `Files to import`; the empty-state evaluation used the `All Records`, backup copies, local
  backups and exporter cards, not the staging tray.
- No screenshots were taken, per the job.
