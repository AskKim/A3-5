SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# Tasks, Care Journal and Breeding keeper walk — 2026-12-19

**Last-Edited Timestamp:** 2026-12-19
**Job:** one keeper walk of Tasks, Care Journal and Breeding. Docs and this findings page only. No source, test, rule, gate, prompt, scorecard, deploy file, workflow or budget changed.
**Base:** fresh `origin/main` `55d313d6e` fetched 2026-12-20 from `AskKim/A3-5`.
**Build walked:** public preview `https://askkim.github.io/A3-5/`, stamp `v0.1.0-alpha.3 · build CwfEQK05 · 55d313d6 · built 2026-12-19 19:51 · up to date` (Settings footer; `settings-build-stamp-390.png`). The build commit `55d313d6` is the same commit as the fresh `origin/main` tip.

**State today (2026-12-20):** Still real — findings 2, 3, 4, 5, 6 and 9 are fixed by `b38b36b31`, `98d5dd823`, `a2ce583c5`, `502385e17` and `cc5eff1b3` (kindling count, task and care edit, Herd `All` ages default, task print, `4 lb 8 oz` input); findings 1, 7, 8 and 10 remain.

## PART 1 — FOR HUMANS

I walked the app as a rabbit keeper with a small herd, on a phone held upright (390 × 844 with touch emulation) and on a desktop (1280 × 900), on the public preview. I used the app's own screens only and did not read source files to decide what the app does.

I started from a fresh visitor profile, named the farm `Clover Patch Rabbitry`, kept only Rabbit, and chose `Add your first animal` (empty start). I added two rabbits with `Add Rabbit`: `Bramble (CP-001)` Buck and `Clover (CP-002)` Doe, both `New Zealand Red`. Then I walked the three screens in order: Tasks, then Care Journal from the animal page, then Breeding.

Two environment facts matter for reading the dates below. The browser's own clock was `Sat Dec 19 2026 19:52 GMT-0500 (Eastern Standard Time)` while UTC was `2026-12-20T00:52:42Z`, so the app printed Dec 19, 2026 where I typed Dec 20, 2026. The Care Journal date box has `max=2026-12-19` and the native browser tooltip says `Value must be 12/19/2026 or earlier.`

### The walk at a glance

| Job | Where I went | Clicks | Did it get done? |
| --- | --- | --- | --- |
| Tasks: open, add, tick, edit, delete | All Species → Rabbit `Open Hub` → `Tasks` | 3 to reach the screen; 1 `Add Task`, 1 `Save Task`, 1 tick, 1 `Delete` + `Yes, delete` | Add, tick, undo and delete worked. There is **no Edit** on a task. |
| Tasks: print/export door | Tasks → `Breeding Tick Sheet` | 1 | It printed breedings, not tasks. There is no task print/export on the Tasks screen. |
| Care Journal: add for an animal | Herd → `Clover` → `Weights & Care Journal` → `Log Weight / Care` | 3 to reach the form; 1 type choice, 1 `Save Entry` | Yes, for Clover. The entry is two screens down on the animal page. |
| Care Journal: add one not tied to an animal | Looked for a Care Journal screen on Home, Rabbit Hub, Herd, Bench, Memo Pad and `/journal/` | 0 on the screen | **No.** Every entry form is inside one animal's page and has no animal picker. `/journal/` says `Journal is not switched on in this build.` |
| Care Journal: read, edit, delete | Clover → entry list | 1 crate icon, 1 `Yes, delete` | Read and delete worked (with a confirm dialog). There is **no Edit** on an entry. |
| Breeding: log a pairing | `Breeding Record` → Bramble + Clover → `Log Rabbit Breeding` | 3 | Yes. Toast: `Logged Bramble × Clover and cascaded 6 tasks.` |
| Breeding: log a litter outcome | `Log Kindling / Counts` → Kindled, date, counts → `Save Outcome` | 1 + fill + 1 | Yes, with a number problem: 6 live born produced only 5 kit records. |

### The problems, worst first

#### 1. **OPEN — high — Care Journal is not a screen of its own, and I cannot add an entry not tied to an animal**

**Screen:** Home, Rabbit Hub, Herd, Bench, Memo Pad, `/journal/`, and the animal page `Weights & Care Journal`, at 390 and 1280.

**What I saw.** There is no Care Journal link or screen in the header, bottom bar, Rabbit Hub or Home. The only care-entry form is on one animal's page, two screens down: `Herd` → tap the animal → scroll past Photos and Direct Lineage to `Weights & Care Journal (0 entries)` → `Log Weight / Care`. The heading and the form belong to that one animal; the form has no animal field, so there is no way to write a care note that is not tied to an animal. The nearest separate screen is `/A3-5/journal/`, which answers: `This page is not here — Address /A3-5/journal/. Journal is not switched on in this build. It is one of the app's screens, and this copy of The Free Pedigree Project has that part turned off.`

**What I expected in a keeper's words.** A `Care Journal` place where I can add a note and either pick a rabbit or leave it untied (`No animal — farm note`). If every care entry must belong to a rabbit, say so on the door and let me pick the rabbit in the form.

**Did it stop me?** It stopped the "not tied to an animal" job completely, and it made the animal job slow: the button sits about two phone screens below the top of the animal page.

Screens: [care-journal-empty-390.png](./tasks-care-breeding-keeper-walk-2026-12-19/care-journal-empty-390.png), [care-journal-form-390.png](./tasks-care-breeding-keeper-walk-2026-12-19/care-journal-form-390.png), [care-journal-desktop-1280.png](./tasks-care-breeding-keeper-walk-2026-12-19/care-journal-desktop-1280.png).

#### 2. **OPEN — high — Kindling with 6 live born created only 5 kits, and changing `Weaned` changed the promised kit count**

**Screen:** Breeding → `Log Kindling / Counts` dialog, Breeding ledger, and Herd, at 390 and 1280.

**What I saw.** In `Update Kindling: Clover × Bramble` I typed `Live Born (kits) 6`, `Stillborn (kits) 1`, `Fostered (kits, +in/−out) 2` and `Weaned (kits) 5`. The dialog said `5 kit records will be added to your herd.` When I changed `Weaned` to `0` it changed to `6 kit records will be added to your herd.`; changing `Fostered` 2 → 0 left it at `6`. After `Save Outcome` the toast said `Litter updated & 5 kit records created (shifted 3 post-birth tasks to 2026-12-19).` The ledger row says `Kindled · COI 0.00%` and `Bred Dec 19, 2026 · Due Jan 19, 2027 · Kindling: Dec 19, 2026 · 6 live / 1 stillborn / 5 weaned · 5 kits in the herd`. On Clover's page, `Recorded Kits (5): Clover Kit #1 (CP-002-K1) … Clover Kit #5 (CP-002-K5)`. Herd says `Kits (5)` and lists 5 kits, each `Unweighed` with status `Kit`, not weaned.

**What I expected in a keeper's words.** If 6 kits were born alive, my Herd has 6 kits (the 1 stillborn is not added). `Weaned (kits) 5` should mark 5 of the 6 as weaned, not reduce the number of kits created. The number of kits in the herd should not depend on how many are weaned.

**Did it stop me?** It cost me trust in the count. I have 5 kit records where I recorded 6 live born, and I cannot tell where the sixth went.

Screens: [breeding-kindling-dialog-390.png](./tasks-care-breeding-keeper-walk-2026-12-19/breeding-kindling-dialog-390.png), [breeding-ledger-390.png](./tasks-care-breeding-keeper-walk-2026-12-19/breeding-ledger-390.png), [herd-after-kindling-390.png](./tasks-care-breeding-keeper-walk-2026-12-19/herd-after-kindling-390.png).

#### 3. **OPEN — high — I cannot edit a task; the row has only tick, animal and delete**

**Screen:** Tasks — Rabbit at 390 and 1280 (`tasks-list-390.png`, `tasks-desktop-1280.png`).

**What I saw.** Each task row shows a round complete button, the title, the due date, a category chip, an animal chip, and a trash icon. The title is plain text; tapping it (`Check Clover's water bottle and fresh hay`) opened nothing. The only row controls found were `Complete Check Clover's water bottle and fresh hay`, the `Clover` chip (it opened Clover's page in Herd) and `Delete Check Clover's water bottle and fresh hay`. There is no edit button, and no "tap the title to edit" hint. The README-style description `tick one off or link it to an animal` does not mention editing either.

**What I expected in a keeper's words.** An `Edit` control on each task row so I can change the title, date, category, priority or linked animal. Or a plain line that says to delete it and add it again.

**Did it stop me?** Yes, the edit step. I had to delete and re-add, and the delete confirmation quoted my whole long title back to me.

Screens: [tasks-list-390.png](./tasks-care-breeding-keeper-walk-2026-12-19/tasks-list-390.png), [tasks-delete-confirm-390.png](./tasks-care-breeding-keeper-walk-2026-12-19/tasks-delete-confirm-390.png), [tasks-desktop-1280.png](./tasks-care-breeding-keeper-walk-2026-12-19/tasks-desktop-1280.png).

#### 4. **OPEN — high — I cannot edit a Care Journal entry; the row has only a trash icon**

**Screen:** Clover → `Weights & Care Journal` at 390 and 1280.

**What I saw.** With two entries (`Monthly weigh-in` Weight Check and a Journal Note with a long summary and notes), each row had one control: `Delete Journal Note entry from Dec 19, 2026` / the trash icon. There is no `Edit` button or menu, and the raw notes are not tappable. The only way to fix a wrong entry is to delete it and type it again, and the screen never says so.

**What I expected in a keeper's words.** An `Edit` control beside the trash on each care entry, or a short line under the heading: `Care entries cannot be edited — delete one and log it again.` With long notes and medication details, retyping everything to fix one word is painful on a phone.

**Did it stop me?** Yes, the edit step for Care Journal. Reading and deleting worked.

Screens: [care-journal-list-390.png](./tasks-care-breeding-keeper-walk-2026-12-19/care-journal-list-390.png), [care-journal-delete-confirm-390.png](./tasks-care-breeding-keeper-walk-2026-12-19/care-journal-delete-confirm-390.png), [care-journal-desktop-1280.png](./tasks-care-breeding-keeper-walk-2026-12-19/care-journal-desktop-1280.png).

#### 5. **OPEN — medium-high — After kindling, Herd says `Active (7)` and `Kits (5)` but opens on `Adults (2)` and shows only 2 rabbits**

**Screen:** Herd at 390 and 1280, opened fresh after the Breeding saves (`herd-after-kindling-390.png`).

**What I saw.** The Breeding screen said `5 kit records already in the herd.` and offered `Go to the Herd page`. A fresh Herd load showed `Active (7)`, `Bucks (3)`, `Does (4)`, `Juniors (0)`, `Kits (5)`, but the age dropdown was sitting on `Adults (2)`, the list showed only `Bramble` and `Clover`, and the footer said `Viewing 1–2 of 2` and `Select All Shown (2)`. Choosing `Kits (5)` in the dropdown showed the five kits (`Clover Kit #1` … `Clover Kit #5`, `CP-002-K1` … `CP-002-K5`). Nothing beside the list names the age filter in plain words; the selected value `Adults (2)` is just one of the controls above the list.

**What I expected in a keeper's words.** Opening Herd after kindling shows my new kits, or a filter that says `Showing: Adults (2) — change to see 5 kits`. A keeper who follows `Go to the Herd page` and sees `Viewing 1–2 of 2` beside `Active (7)` thinks the kits were not saved.

**Did it stop me?** No, once I found the age dropdown. It looked like lost data at first.

Screen: [herd-after-kindling-390.png](./tasks-care-breeding-keeper-walk-2026-12-19/herd-after-kindling-390.png).

#### 6. **OPEN — medium-high — The Tasks screen has no task print or export; its only print door prints breedings**

**Screen:** Tasks — Rabbit → `Breeding Tick Sheet`, at 390 and 1280.

**What I saw.** The Tasks screen has one print/export door: `Breeding Tick Sheet`. Its preview title is `Rabbit Breeding Tick Sheet`, and the page reads `Clover Patch Rabbitry · Rabbit — Breedings, last 35 days · Printed Dec 19, 2026`, with columns `DONE SIRE DAM BRED DUE`. Before any pairing existed it said `0 breedings — No breedings in the last 35 days.`; after the pairing it listed `Bramble / Clover / Dec 19, 2026 / Jan 19, 2027`. It never lists tasks. The only task print I found is elsewhere: Rabbit Hub → `Rabbit Master Task List` has `List`, `Gantt` and `Print list`, and the view is not accessible from the Tasks screen.

**What I expected in a keeper's words.** On the Tasks screen, a `Print task list` button that prints the open tasks with tick boxes, or a line saying `Task list print is on the Rabbit Hub`. A button named `Breeding Tick Sheet` inside Tasks should say it prints breedings, not tasks.

**Did it stop me?** Yes for printing tasks from the Tasks screen. The sheet itself printed cleanly for breedings.

Screens: [tasks-breeding-tick-sheet-390.png](./tasks-care-breeding-keeper-walk-2026-12-19/tasks-breeding-tick-sheet-390.png), [tasks-list-390.png](./tasks-care-breeding-keeper-walk-2026-12-19/tasks-list-390.png), [tasks-desktop-1280.png](./tasks-care-breeding-keeper-walk-2026-12-19/tasks-desktop-1280.png).

#### 7. **OPEN — medium — Kindling leaves `Expected Kindling Check & Kit Count` open for a litter that has already kindled**

**Screen:** Rabbit Hub Master Task List and Tasks — Rabbit after the litter outcome, at 390 and 1280.

**What I saw.** The kindling dialog warned `Dec 19, 2026 is 31 days before the due date (Jan 19, 2027).` and the save toast said `shifted 3 post-birth tasks to 2026-12-19`. The resulting task list still holds `Expected Kindling Check & Kit Count: Clover (× Bramble)` due `Jan 19, 2027`, `Palpation Check: Clover (× Bramble)` due `Jan 2, 2027`, and `Place Nestbox: Clover (× Bramble)` due `Jan 16, 2027`. The three tasks that moved are `Remove & Clean Nestbox` → Jan 9, `Rebreed Readiness Check` → Jan 16, and `Wean Kits` → Jan 30, 2027.

**What I expected in a keeper's words.** When I record that the litter kindled on Dec 19, the `Expected Kindling Check & Kit Count` task and the two pre-birth chores close or are marked done/skipped, so my list of 7 open tasks does not tell me to check a kindling that already happened.

**Did it stop me?** No, but it adds a wrong chore to my list and I have to tick or delete it myself. There is no edit to fix its date.

Screens: [tasks-list-390.png](./tasks-care-breeding-keeper-walk-2026-12-19/tasks-list-390.png), [breeding-kindling-dialog-390.png](./tasks-care-breeding-keeper-walk-2026-12-19/breeding-kindling-dialog-390.png).

#### 8. **OPEN — medium — The same pairing is written `Bramble × Clover` in one place and `Clover × Bramble` in another, and `COI 0.00%` is unexplained**

**Screen:** Breeding Record → form, toast, ledger, certificate, and Clover's page, at 390 and 1280.

**What I saw.** The form labels are `Sire (Buck)` then `Dam (Doe)`, and the save toast says `Logged Bramble × Clover and cascaded 6 tasks.` The Breeding Certificate dialog title and page say `Breeding Certificate — Bramble × Clover` (sire first). The ledger row on the same screen says `Clover × Bramble · Bred · COI 0.00%` (dam first), and so does the kindling dialog `Update Kindling: Clover × Bramble` and the card on Clover's page `Clover × Bramble`. The certificate shows `PROJECTED PAIRING COI 0.00%` and `Record ID: bce8da48-3e4d-4e80-82f9-cb45cb90392b`; the screen never explains `COI`, and the Herd page says `COI 0.0% · 0/14`.

**What I expected in a keeper's words.** One order everywhere, labelled: `Sire Bramble × Dam Clover`, either way round. `COI 0.00%` should read `Inbreeding 0% — no shared ancestor found in recorded generations`, the way the animal page does. A raw long `Record ID` is not useful on a certificate; a short certificate number would be.

**Did it stop me?** No, but I had to stop and re-read which name was the buck.

Screens: [breeding-ledger-390.png](./tasks-care-breeding-keeper-walk-2026-12-19/breeding-ledger-390.png), [breeding-pairing-form-390.png](./tasks-care-breeding-keeper-walk-2026-12-19/breeding-pairing-form-390.png), [breeding-desktop-1280.png](./tasks-care-breeding-keeper-walk-2026-12-19/breeding-desktop-1280.png).

#### 9. **OPEN — medium — Care Journal weight box rejects plain `4 lb 8 oz` and only says why after Save; weight display and labels are bumpy**

**Screen:** Clover → `Log Weight / Care` → `Weight Check` at 390 and 1280.

**What I saw.** I typed `4 lb 8 oz` in the weight box and pressed `Save Entry`. Nothing saved. A line under the box then said `Type a weight in pounds and ounces (for example 10.5 or 10#5 (10 lb 5 oz)). Nothing saved.` The box's placeholder already says `e.g. 10.5 or 10#5 (10 lb 5 oz)`. The unit dropdown beside the box shows `lb/oz`, so the screen offers a unit choice while expecting `10#5` typed in the box. Typing `4#8` saved: toast `Weight Check logged.`, top card `Weight 4 lb 8 oz`, list `Monthly weigh-in 4 lb 8 oz / Dec 19, 2026 · Weight Check`.

**What I expected in a keeper's words.** Accept `4 lb 8 oz` or `4 lb 8` when the unit is `lb/oz`, or show the allowed format before I press Save. The existing `4#8` format is not something a keeper types naturally.

**Did it stop me?** Only for one try; the message that appeared was clear once it appeared.

Screens: [care-journal-form-390.png](./tasks-care-breeding-keeper-walk-2026-12-19/care-journal-form-390.png), [care-journal-list-390.png](./tasks-care-breeding-keeper-walk-2026-12-19/care-journal-list-390.png).

#### 10. **OPEN — low-medium — Task and Care Journal forms have no visible field labels**

**Screen:** Tasks → `Add Task`, and Clover → `Log Weight / Care`, at 390 and 1280.

**What I saw.** The Add Task form shows only placeholders and unlabelled controls: `e.g. Check water line or doe condition`, a date box, `Care`, `High Priority`, `No linked animal`. After I typed, the placeholder was gone and the date box read `12/19/2026` with no label. The Care form shows a type dropdown (`Weight Check`), a date box, a weight box with placeholder `e.g. 10.5 or 10#5 (10 lb 5 oz)`, a unit dropdown, `Short summary (e.g. 12-week weight check)` and `Optional notes`. The screen-reader names exist (for example `Task title`, `Task due date`), but they are not drawn on screen. The Breeding form does draw `Sire (Buck)`, `Dam (Doe)`, `Breeding Date`, `Initial Status`, so the two forms are inconsistent with it.

**What I expected in a keeper's words.** A small visible label over each box: `Task`, `Due date`, `Type`, `Priority`, `Rabbit`; `Entry type`, `Date`, `Weight`, `Summary`, `Notes`. When I type a long title or note, I should still see what each field is.

**Did it stop me?** No, but with a new form on a phone I had to guess what the second and third dropdowns were until I opened them.

Screens: [tasks-add-form-390.png](./tasks-care-breeding-keeper-walk-2026-12-19/tasks-add-form-390.png), [care-journal-form-390.png](./tasks-care-breeding-keeper-walk-2026-12-19/care-journal-form-390.png).

### What works well

- **Tasks add, tick, undo and delete all work.** `Add Task` saved with toast `Task saved.`; ticking showed `Done: Check Clover's water bottle and fresh hay.`, the header changed to `0 open · 1 done`, the `Undo` button restored it to `1 open · 0 done`, and delete asked `Delete “…”? This cannot be undone.` with `Yes, delete` / `Keep`.
- **Tasks empty states are plain.** With no open tasks: `No tasks here — add one above and it joins the hub board.` With nothing done: `No tasks are ticked off yet.`
- **Long task titles and future due dates are accepted and wrap cleanly.** A 173-character title saved in full, wrapped over 5 lines at 390, and showed `Due Jan 15, 2030`; no sideways scroll at 390 (`scrollWidth 390`) or 1280 (`1270`).
- **Running a task count matches across screens.** Home `Open Tasks 7`, Rabbit Hub `Open Tasks 7` and `Open (7)`, Tasks `7 open · 0 done` all agreed after the cascade, and tasks survived a reload.
- **Care Journal saves, reads and deletes correctly for an animal.** `Journal Note logged.` and `Weight Check logged.` appeared; the heading count matched (`(2 entries)`), oldest/newest rows showed title, weight, date, type and notes; a long summary and a long note wrapped without cutting; entries survived a reload. Delete asked `Delete this journal note entry from Dec 19, 2026? This cannot be undone.` with `Yes, delete` / `Keep`.
- **Future dates are blocked with words.** Care Journal date `2026-12-20` showed the browser tooltip `Value must be 12/19/2026 or earlier.` and did not save; Breeding kindling date `2027-02-01` showed `Kindling cannot come after today.` and did not save.
- **Care Journal weight and top weight agree.** After saving `4#8`, the card showed `Weight 4 lb 8 oz` and the entry showed `4 lb 8 oz`; the Herd row for Clover also showed `4 lb 8 oz`.
- **Breeding pairing preview is helpful.** Selecting Bramble and Clover showed `Auto-cascade 6 Master Task List tasks (Expected Kindling: Jan 19, 2027)` and listed all six chores with dates before saving; the save then created all 6.
- **Breeding empty and filter states are plain.** Before any pairing: `No rabbit pairings recorded yet. Use the pairing logger above to log the first pairing.` Filtering to `Planned` showed `Rabbit Breeding & Kindling Ledger (0 of 1)`, `No rabbit pairings matched your filter.` and `Reset Ledger Filter`.
- **Breeding saves survived a reload**, and the ledger showed both the pairing and the outcome in one row, with notes and the certificate door.
- **No screen scrolled sideways** at 390 or 1280 in any of the three walks.

### What this walk could not check

- **A real touch phone:** 390 × 844 was Chromium with touch emulation, not a real phone; pinch zoom, the on-screen keyboard and real taps were not exercised. No screen reader was used.
- **Native date pickers and the browser tooltip:** the future-date message was the browser's own validation tooltip captured in the screenshot; I did not see how it looks on a real phone browser.
- **A native print dialog and real paper:** the `Breeding Tick Sheet` preview was read in an embedded frame; I did not print it or open the saved files.
- **Saving a kindling with an empty date:** the date filled itself with `2026-12-19` on the first Save attempt and the app then asked `0 live and 0 stillborn means no kits at all. Is that what happened?`; I did not complete that 0-kit path.
- **Editing a Breeding pairing:** the Breeding screen ledger shows `Log Kindling / Counts`, `Breeding Cert` and a trash icon; the Rabbit Hub pairing card shows an `Edit` button, but I did not open it, so I cannot say what fields it lets a keeper change.
- **A 40-rabbit herd and many entries:** the walk used 2 adult rabbits, 5 kits, 2 care entries, 1 pairing and 7 tasks. Paging (`Show Next 30`) and speed with a large herd were not seen.
- **Other species and hidden modules:** Rabbit only, keeper build; `/journal/`, Reports, Economics and other switched-off screens were not available.

### Screenshots

All screenshots were taken in the Cloud browser on `https://askkim.github.io/A3-5/` (build `CwfEQK05`, commit `55d313d6`) at 390 × 844 with touch emulation or 1280 × 900, and sit in `docs/agent/findings/tasks-care-breeding-keeper-walk-2026-12-19/`.

| File | What it shows |
| --- | --- |
| [settings-build-stamp-390.png](./tasks-care-breeding-keeper-walk-2026-12-19/settings-build-stamp-390.png) | Settings at 390 with the build stamp `v0.1.0-alpha.3 · build CwfEQK05 · 55d313d6 · built 2026-12-19 19:51 · up to date`. |
| [tasks-empty-390.png](./tasks-care-breeding-keeper-walk-2026-12-19/tasks-empty-390.png) | Tasks → `Done` with nothing done: `7 open · 0 done`, `No tasks are ticked off yet.` |
| [tasks-add-form-390.png](./tasks-care-breeding-keeper-walk-2026-12-19/tasks-add-form-390.png) | `Add Task` form at 390: placeholder-only title and date, unlabelled `Care`, priority and animal selects. |
| [tasks-list-390.png](./tasks-care-breeding-keeper-walk-2026-12-19/tasks-list-390.png) | Tasks with 7 open items after the breeding cascade: each row has tick, title, chips and trash; no edit. |
| [tasks-long-title-future-390.png](./tasks-care-breeding-keeper-walk-2026-12-19/tasks-long-title-future-390.png) | 173-character task with `Due Jan 15, 2030` saved and wrapped over 5 lines at 390. |
| [tasks-delete-confirm-390.png](./tasks-care-breeding-keeper-walk-2026-12-19/tasks-delete-confirm-390.png) | Delete confirm quoting the whole long title: `Delete “Give every rabbit …”? This cannot be undone.` with `Yes, delete` / `Keep`. |
| [tasks-breeding-tick-sheet-390.png](./tasks-care-breeding-keeper-walk-2026-12-19/tasks-breeding-tick-sheet-390.png) | `Rabbit Breeding Tick Sheet` preview at 390: breedings, not tasks; one row `Bramble / Clover / Dec 19, 2026 / Jan 19, 2027`. |
| [care-journal-empty-390.png](./tasks-care-breeding-keeper-walk-2026-12-19/care-journal-empty-390.png) | Bramble's animal page at 390 with `Weights & Care Journal (0 entries)` and `No care or weight entries yet. Use Log Weight / Care above to add the first entry.` |
| [care-journal-form-390.png](./tasks-care-breeding-keeper-walk-2026-12-19/care-journal-form-390.png) | `Log Weight / Care` form at 390 on Clover: type dropdown, date, weight, unit, summary, notes. |
| [care-journal-future-date-390.png](./tasks-care-breeding-keeper-walk-2026-12-19/care-journal-future-date-390.png) | Care Journal date `12/20/2026` with the browser tooltip `Value must be 12/19/2026 or earlier.`; form stays open. |
| [care-journal-list-390.png](./tasks-care-breeding-keeper-walk-2026-12-19/care-journal-list-390.png) | Clover's `Weights & Care Journal (2 entries)` at 390: `Monthly weigh-in 4 lb 8 oz` and the long Journal Note, each with only a trash icon. |
| [care-journal-delete-confirm-390.png](./tasks-care-breeding-keeper-walk-2026-12-19/care-journal-delete-confirm-390.png) | `Delete this journal note entry from Dec 19, 2026? This cannot be undone.` with `Yes, delete` / `Keep`. |
| [breeding-empty-390.png](./tasks-care-breeding-keeper-walk-2026-12-19/breeding-empty-390.png) | Breeding ledger filtered to `Planned`: `Rabbit Breeding & Kindling Ledger (0 of 1)`, `No rabbit pairings matched your filter.` and `Reset Ledger Filter`. |
| [breeding-pairing-form-390.png](./tasks-care-breeding-keeper-walk-2026-12-19/breeding-pairing-form-390.png) | Pairing form at 390 with Bramble and Clover selected and the 6-task cascade preview, `Expected Kindling: Jan 19, 2027`. |
| [breeding-ledger-390.png](./tasks-care-breeding-keeper-walk-2026-12-19/breeding-ledger-390.png) | Ledger row `Clover × Bramble · Kindled · COI 0.00%` with `Bred Dec 19, 2026 · Due Jan 19, 2027 · Kindling: Dec 19, 2026 · 6 live / 1 stillborn / 5 weaned · 5 kits in the herd`, notes, `Log Kindling / Counts`, `Breeding Cert` and a trash icon. |
| [breeding-kindling-dialog-390.png](./tasks-care-breeding-keeper-walk-2026-12-19/breeding-kindling-dialog-390.png) | `Update Kindling: Clover × Bramble` dialog at 390: `Kindled`, kindling date warning, counts 6 / 1 / 2 / 5, `5 kit records in your herd will be updated.` |
| [breeding-kindling-future-date-390.png](./tasks-care-breeding-keeper-walk-2026-12-19/breeding-kindling-future-date-390.png) | Future kindling date blocked with `Kindling cannot come after today.`; dialog stays open. |
| [herd-after-kindling-390.png](./tasks-care-breeding-keeper-walk-2026-12-19/herd-after-kindling-390.png) | Herd at 390 after kindling: `Active (7)`, `Kits (5)`, filter on `Adults (2)`, list shows only Bramble and Clover with `Viewing 1–2 of 2`. |
| [tasks-desktop-1280.png](./tasks-care-breeding-keeper-walk-2026-12-19/tasks-desktop-1280.png) | Tasks — Rabbit at 1280: same row controls, no edit; no sideways scroll. |
| [care-journal-desktop-1280.png](./tasks-care-breeding-keeper-walk-2026-12-19/care-journal-desktop-1280.png) | Clover's `Weights & Care Journal` at 1280: two entries, trash only, long note wraps. |
| [breeding-desktop-1280.png](./tasks-care-breeding-keeper-walk-2026-12-19/breeding-desktop-1280.png) | Breeding Record at 1280: pairing form, 6-task cascade preview and `Clover × Bramble` ledger row. |

## PART 2 — FOR AI / DEVELOPERS

### Method and measurements

- **Base and build:** branch started on fresh `origin/main` `55d313d6e4ff8ecd8e2fedf94ffc1e9cb368cacb` (fetched 2026-12-20). Public preview Settings footer read `v0.1.0-alpha.3 · build CwfEQK05 · 55d313d6 · built 2026-12-19 19:51 · up to date`; the stamp's commit `55d313d6` matches the base tip. No deploy changed the preview during the walk.
- **Browser:** Cloud browser Playwright (Chromium 158, Linux). 390 × 844 via CDP `Emulation.setDeviceMetricsOverride` `mobile:true`, `deviceScaleFactor:2` and `Emulation.setTouchEmulationEnabled` `maxTouchPoints:5`, set inside the same call as each screenshot/measurement because the override does not persist between calls. 1280 × 900 with `mobile:false`, touch off. Browser clock at measurement: `Sat Dec 19 2026 19:52:42 GMT-0500 (Eastern Standard Time)`, ISO `2026-12-20T00:52:42.499Z`.
- **Workspace:** fresh profile; farm `Clover Patch Rabbitry`, Rabbit only, `Add your first animal` empty start. Two animals: `Bramble CP-001` Buck, `Clover CP-002` Doe, both breed `New Zealand Red`, both Active. No photos, no birth dates. The first rabbit form used `_r_d_-*` ids and the second `_r_e_-*` ids; later Breeding renders used `_r_0_-*` and `_r_1_-*` ids for the same fields, so the walk addressed fields by option label or dialog scope.
- **Tasks:** added `Check Clover's water bottle and fresh hay` due `2026-12-20`, category `Care`, linked `Clover`; toast `Task saved.`; ticked it (`0 open · 1 done`, `Done: Check Clover's water bottle and fresh hay.`), pressed `Undo` (`1 open · 0 done`), reloaded and it persisted. Added a 173-character task due `2030-01-15` with no linked animal; saved and wrapped at 390 (`scrollWidth 390`); deleted it through the two-step confirm. Clicking the title opened no dialog and no inputs (title is a `div`, not a button). Row buttons: `Complete <title>`, `<animal>`, `Delete <title>`.
- **Task print door:** `Breeding Tick Sheet` opens a dialog `Rabbit Breeding Tick Sheet` with `Close preview`, zoom `36%` (390), `Share Web Page`, `Save Web Page`, `Print`. Its `about:srcdoc` frame text: `Clover Patch Rabbitry · Rabbit — Breedings, last 35 days · Printed Dec 19, 2026`, `0 breedings — No breedings in the last 35 days.` before the pairing, and `1 breeding` with `Bramble / Clover / Dec 19, 2026 / Jan 19, 2027` after it. The only task print found is `Print list` on the Rabbit Hub `Rabbit Master Task List`.
- **Care Journal:** lives only in `Weights & Care Journal` on the animal page. Bramble showed `(0 entries)` and `No care or weight entries yet. Use Log Weight / Care above to add the first entry.` Clover's form (`Log Weight / Care`) has type select `Weight Check / Palpation / Ultrasound / Health / Vet / Health Score / BCS / Grooming & Hoof / Journal Note`, date, weight, unit, `Short summary`, `Optional notes`, `Save Entry`. Date input `max="2026-12-19"`, default `2026-12-19`; filling `2026-12-20` left the form open, `:invalid` true, count unchanged, and the browser tooltip `Value must be 12/19/2026 or earlier.`. Journal Note with long summary + long notes saved on `2026-12-19` (`Journal Note logged.`, `(1 entry)`, later `(2 entries)` after an earlier weight entry). Weight `4 lb 8 oz` was rejected with `Type a weight in pounds and ounces (for example 10.5 or 10#5 (10 lb 5 oz)). Nothing saved.`; `4#8` saved (`Weight Check logged.`, card `Weight 4 lb 8 oz`, entry `4 lb 8 oz`, Herd row `4 lb 8 oz`). Row controls: only `Delete Journal Note entry from Dec 19, 2026`; no edit. Delete confirm: `Delete this journal note entry from Dec 19, 2026? This cannot be undone.` with `Yes, delete` / `Keep`. Reload kept the weight entry. `/journal/` shows the switched-off page `Journal is not switched on in this build.`
- **Breeding:** selecting `Bramble (CP-001)` + `Clover (CP-002)` showed preview `Auto-cascade 6 Master Task List tasks (Expected Kindling: Jan 19, 2027)` with six chores: Palpation Check Jan 2, 2027; Place Nestbox Jan 16; Expected Kindling Check & Kit Count Jan 19; Remove & Clean Nestbox Feb 9; Rebreed Readiness Check Feb 16; Wean Kits Mar 2. `Log Rabbit Breeding` gave toast `Logged Bramble × Clover and cascaded 6 tasks.`; ledger `Clover × Bramble · Bred · COI 0.00%`, `Bred Dec 19, 2026 · Due Jan 19, 2027`. `Log Kindling / Counts` opened `Update Kindling: Clover × Bramble`. Empty-date first Save auto-filled `2026-12-19` and raised the 0-kit confirmation. With status `Kindled`, date `2027-02-01`, counts live 6 / stillborn 1 / fostered 2 / weaned 5, the dialog said `Kindling cannot come after today.` and stayed open. With `2026-12-19`: warning `Dec 19, 2026 is 31 days before the due date (Jan 19, 2027).`; dialog said `5 kit records will be added to your herd.` with `Weaned 5` and `6 kit records will be added to your herd.` with `Weaned 0`; after save the dialog said `5 kit records in your herd will be updated.` / `5 kit records already in the herd — kept, nothing deleted.` Save toast: `Litter updated & 5 kit records created (shifted 3 post-birth tasks to 2026-12-19).` Ledger row: `Clover × Bramble · Kindled · COI 0.00% / Bred Dec 19, 2026 · Due Jan 19, 2027 · Kindling: Dec 19, 2026 · 6 live / 1 stillborn / 5 weaned · 5 kits in the herd`, notes, `5 kit records already in the herd.` After reload the row persisted with `5 kit records already in the herd.` (the `Added 5 kits to the herd. / Go to the Herd page` line no longer shows).
- **Cross-screen counts:** Herd `Active (7) / Bucks (3) / Does (4) / Adults (2) / Juniors (0) / Kits (5)`, default age filter `Adults (2)`, list `Bramble`, `Clover`, `Select All Shown (2)`, `Viewing 1–2 of 2`; choosing `Kits (5)` showed `Clover Kit #1` … `#5` (`CP-002-K1` … `K5`), status `Kit`, `Unweighed`, `COI 0.0% · 2/14`, `Viewing 1–5 of 5`. Home/Rabbit Hub/Tasks all showed `7` open tasks. Rabbit Hub `Kindlings 1 active`; Home `Gestations 0`. Certificate frame: `Official Breeding Certificate`, `Record ID: bce8da48-3e4d-4e80-82f9-cb45cb90392b`, `Breeding Certificate — Bramble × Clover`, `6 Live · 1 Stillborn · 5 Weaned`, `PROJECTED PAIRING COI 0.00%`.
- **No sideways scroll:** 390 passes reported `scrollWidth 390` (or `380` with the page's own inset) on Tasks, Care Journal and Breeding; 1280 passes reported `1270` against `1280`.

### Measurements behind the open findings

| Finding | Measurement / observation |
| --- | --- |
| 1 No untied Care Journal | No Care Journal route in header/footer/Hub/Home; only `Weights & Care Journal` on the animal page with `Log Weight / Care`; `/A3-5/journal/` returns `This page is not here … Journal is not switched on in this build.`; form has no animal select. |
| 2 Kindling kit count | Dialog `5 kit records will be added to your herd.` at live 6 / stillborn 1 / fostered 2 / weaned 5; same dialog at weaned 0 said `6 kit records will be added to your herd.`; saved toast `5 kit records created`; ledger `6 live / 1 stillborn / 5 weaned · 5 kits in the herd`; Herd `Kits (5)`; Clover page `Recorded Kits (5): Clover Kit #1 … #5`. |
| 3 No task edit | Task row `div` contains buttons `Complete <title>`, animal chip, `Delete <title>`; title is a plain `div.text-sm`; click opened no dialog and `input[type=text].length === 0`. |
| 4 No care edit | Row contains one button `Delete Journal Note entry from Dec 19, 2026`; no edit button/menu; long notes text is not interactive. |
| 5 Herd hides kits | Fresh Herd load after kindling: header `Active (7)`, `Kits (5)`; age select default `Adults (2)`; rows `Bramble`, `Clover`; `Select All Shown (2)`; `Viewing 1–2 of 2`; `Kits (5)` filter shows five `Clover Kit #n`, `CP-002-Kn`, `Viewing 1–5 of 5`. |
| 6 Tasks print | Tasks screen buttons include `Breeding Tick Sheet` and no task print; `Breeding Tick Sheet` frame text lists `0 breedings` / `1 breeding` and breedings columns `DONE SIRE DAM BRED DUE`; `Print list` exists only under Rabbit Hub `Rabbit Master Task List`. |
| 7 Stale tasks | After kindling: tasks list still has `Palpation Check: Clover (× Bramble)` Due Jan 2, 2027, `Place Nestbox: Clover (× Bramble)` Due Jan 16, 2027, `Expected Kindling Check & Kit Count: Clover (× Bramble)` Due Jan 19, 2027; moved tasks `Remove & Clean Nestbox` Jan 9, `Rebreed Readiness Check` Jan 16, `Wean Kits` Jan 30, 2027. |
| 8 Pair order / jargon | Toast `Logged Bramble × Clover …`; cert `Breeding Certificate — Bramble × Clover`; ledger `Clover × Bramble`; kindling dialog `Update Kindling: Clover × Bramble`; Clover page card `Clover × Bramble`; ledger `COI 0.00%`; cert `PROJECTED PAIRING COI 0.00%`; cert `Record ID` UUID. |
| 9 Weight format | `4 lb 8 oz` → `Type a weight in pounds and ounces (for example 10.5 or 10#5 (10 lb 5 oz)). Nothing saved.`; `4#8` → `Weight Check logged.`, `Weight 4 lb 8 oz`. |
| 10 Labels | Add Task inputs: `Task title` and `Task due date` are placeholder/aria only; selects show current values without field labels; Care form `Entry type`/`Entry date` labels absent on screen; Breeding form does show visible `Sire (Buck)` / `Dam (Doe)` / `Breeding Date` / `Initial Status`. |

### Checks and landing

- Docs-only change: this findings page, 21 screenshots under `docs/agent/findings/tasks-care-breeding-keeper-walk-2026-12-19/`, one row in `docs/agent/README.md`, one row in `docs/README.md`, one line in `docs/agent/LIVE_DOCS.txt`, and one wire entry. No source, test, rule, gate, prompt, scorecard, deploy file, workflow, release or budget file changed by this walk.
- Checks on the branch: `verify:agent-index` PASS (22 state pages, 15 findings pages, 0 findings); `verify:agent-doc-links` PASS (855 links across 146 files); `audit:docs -- --check` PASS (4,554 files, 0 findings); `verify:live-docs` PASS (146 docs pages named, 139 lines); `verify:wire` PASS; `verify:wire-index` PASS; `rules:load` PASS. `verify:gates` ran 60 of 61 gates green and stopped red on `verify:agent-config` only because the sandbox had no rules receipt (`this tree has uncommitted work and no rules receipt — run npm run rules:load before editing`); `rules:load` then wrote the receipt and `verify:agent-config` PASS. `verify:coverage` skipped (docs-only, CI-owned).
