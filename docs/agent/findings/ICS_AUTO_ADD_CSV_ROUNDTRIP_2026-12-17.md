SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# ICS → animals → tasks → herd CSV round-trip walk — 2026-12-17

**Last-Edited Timestamp:** 2026-12-17

## PART 1 — FOR HUMANS

This is a report-only walk of Kim's calendar-to-CSV workflow on fresh `origin/main`
`33d4b5b29a42a423226d2c0c5c902be33d74ebae` (short `33d4b5b29`, dev build served by Vite v8.4.2,
app `v0.1.0-alpha.3`). It used the real `bunnies.ics` (469 events), a clean browser profile, an empty
workspace (I chose **Add your first animal**, did not load the sample herd, and confirmed Herd
**Active (0)** before importing), Chromium 158 at 1280 × 900 and 390 × 844, UTC, on 2026-12-17.
No app code, gate, ceiling, budget, master prompt or live `AskKim/Pedigree` was touched.

**Result: the workflow cannot be completed as written, and the part that does run has serious data
defects.** The current screen has no **Auto add animals** setting and no **Auto add tasks** setting.
With an empty herd and default settings, `bunnies.ics` shows 67 in-window entries, 0 ready pairings,
and a disabled **Create 0 pairings** button. I completed the closest available path: turned on the
fallback setting **My calendar titles have no species code** (Rabbit), edited the Rabbit milestones,
used the per-row default **Create the animals the title names**, applied 53 pairings, cleared the
outdated tasks, exported the herd CSV, and imported it into a clean workspace. The defects are listed
below; every count and step is detailed in PART 2.

### Counts at a glance

| Step | What was observed |
| --- | --- |
| Setup | Fresh main `33d4b5b29`; empty workspace; Herd before import **Active (0), Archived (0), Bucks (0), Does (0)**; no sample herd loaded. |
| 1. Import window + review | `Recent: 4 months back, 3 months ahead` → **From 2026-08-17, To 2027-03-17**. File: **469 events**; inside window **67**; left out **402**; read errors **0**. Review: **14 not a pairing**, **53 pairing titles with species unreadable**; **0 matched / 0 ready**; **Create 0 pairings** disabled. Skipped list can be shown with **Show every calendar entry**. Unknown-animal count is not shown; those 53 titles contain **35 unique animal names**. Boundary check: From 2026-08-16 → **69 read / 400 left out**; single day 2026-08-18..2026-08-18 → **2 read / 467 left out** (inclusive edges). |
| 2. Auto add animals + apply | **No Auto add animals setting exists.** Closest path: fallback species Rabbit + default per-row **Create the animals the title names** → review **67 entries · 0 matched · 53 ready · 14 skipped** → **Created 53 breeding records. 14 entries skipped.** Herd after: **106 animals** (Bucks **53**, Does **53**) for **35 unique names**; **20 names duplicated** (B478 ×24, Ty1 ×14, B404 ×5, …); `?` and `? Doe` created; no IDs/tags; no sample animals. |
| 3. Rabbit templates + tasks | Rabbit schedule edited and saved: Palpation Check **+2 days after breeding** (was +14), Place Nestbox **7 days before Kindling** (was 3), new **Candling Test +10 days after breeding**. **No Auto add tasks setting exists**; chores only come from created pairings. Review planned **371 chores** (53 × 7); task list had **224 open** (160 overdue, 64 upcoming) — **147 chores missing**. Existing tasks did follow the edited dates and included past and future timings. |
| 4. Clear outdated tasks | Button says **Clear outdated tasks** on the Rabbit Master Task List. Confirm: **Clear 160 outdated tasks? They will be deleted.** Buttons: **Clear 160 tasks** and **Keep tasks** (no Cancel). **Keep tasks** kept **Open (224)**. Confirmed once (no second confirm): **Open 64, Done 0**, message **Cleared 160 outdated tasks.** All 160 due-before-today tasks were removed, including the two due 2026-12-16; the task due today (2026-12-17) and all later tasks stayed. Clear took about 20–25 s with a shrinking confirm banner. |
| 5. Herd check | **106** Rabbit animals, Active, Needs Attention (106), no ear IDs or birth dates, no breed/variety/sire/dam, all notes “Added from a calendar entry — review and complete the record.” **No sample animals.** Sex is 53 Bucks / 53 Does, assigned by title position (e.g. `B429 Doe 1` became a Buck and `B429 Buck 1` a Doe). |
| 6. Herd CSV export | `pedigree-export-2026-12-17.csv`, 18,879 bytes, UTF-8 BOM, CRLF, **41 columns × 106 data rows**, every row 41 cells, **0 blank rows**, **0 duplicate full rows**, **0 sample rabbit names**. No task or breeding columns. All names present, including the duplicates and `?`. |
| 7. CSV import | Same workspace: review **15 matched existing animals**, **91 new** → merge made **197 animals** (106 → 197; +91 duplicates), breedings stayed 53. Fresh clean workspace (erased everything, new empty workspace, 0 animals): review **106 animals, 0 parent links, 0 breedings, 0 scheduled chores**, 41 columns (38 mapped, 3 rebuilt), no warnings; merge added **106 new animals**, **0 breedings**, **0 chores**. Re-exported CSV is byte-identical to the first export (same SHA-256). |

### Defects

| ID | Severity | Defect and failing check / observation |
| --- | --- | --- |
| **ICS-RT-01** | Blocker | **No “Auto add animals” setting.** Settings → Calendar Integration & Task Alarms only has **Review a calendar file (.ics)…**, matching options, **My calendar titles have no species code** (with species picker), and outgoing calendar options. On an empty herd with default settings, 53 of 67 in-window titles are skipped as species-unreadable, the per-row **Create the animals the title names** radio is disabled, and **Create 0 pairings** is disabled. Step 2 blocked; I used the fallback-species setting as a workaround. |
| **ICS-RT-02** | Blocker | **No “Auto add tasks” setting for import, and non-pairing calendar entries never become tasks.** The only nearby switch is outgoing **Automatically send newly added tasks to calendar**. The review says chores such as `Box …` and `Note` “stay unread for now and are not imported as tasks”. In the 4-month window that drops 14 entries (12 `Box`, 1 `Note`, 1 `B473 Set A Doe 1 x B478`). |
| **ICS-RT-03** | High | **Review gives no unknown-animal count or list, and no way to show the 402 out-of-window entries.** It reports “53 pairing titles name an animal that is not in your herd”, not unique animals (those 53 titles contain 35 unique names). **Show every calendar entry** lists only the 67 in-window rows; the 402 outside entries are a bare count. |
| **ICS-RT-04** | Low | **The “4 months” preset is 4 months back + 3 months ahead, not a 4-month window.** `Recent: 4 months back, 3 months ahead` on 2026-12-17 gives **2026-08-17 to 2027-03-17** (7 calendar months end to end). No preset or control offers a 4-month total window. |
| **ICS-RT-05** | High | **Animals are not deduplicated across rows of one import.** Applying 53 pairings created **106 animal records** for **35 unique names** (53 Bucks + 53 Does). Every pairing side became a new animal even when the same animal appeared in many rows: B478 ×24, Ty1 ×14, B404 ×5, B271 ×4, Doe 1 ×4, SB1 ×4, AG6 ×3, etc. This fails step 2’s “each unknown animal appears once even when it has many events”. |
| **ICS-RT-06** | High | **Created animal records contain placeholder and wrong data.** `?` (1) and `? Doe` (2) were created as animals. Sex was assigned by side position, not by name: `B429 Doe 1` is a Buck and `B429 Buck 1` is a Doe; `Doe 1` ×4 and `B271 daughter` are Bucks. All 106 have blank Tattoo_ID, Birth_Date, Breed, Variety, Sire, Dam; all are **Needs Attention (106)** with the boilerplate calendar note. |
| **ICS-RT-07** | High | **147 of 371 planned chores were never created.** Review promised 53 rows × 7 chores = 371, but the task list had **224 open** (160 overdue, 64 upcoming). Type totals were Palpation 31, Candling 34, Place Nestbox 30, Expected Kindling 33, Remove & Clean Nestbox 33, Rebreed 32, Wean Kits 31 (not 53 each). This matches `findCoveringTask` treating a same-date task whose title contains the animal name as already covering, so duplicate-named animals suppress one another’s chores. |
| **ICS-RT-08** | Medium | **Existing task-template offsets cannot be edited or toggled in place.** In **Edit Rabbit Livestock Schedule → Custom Master Task List Milestone Dates**, each milestone has only a trash button; changing a timing means deleting the row and adding it again, and there is no enable/disable toggle. I made the required change by removing and re-adding rows and adding Candling Test; it saved and persisted. |
| **ICS-RT-09** | Medium | **Clear outdated tasks has no Cancel button and no second confirmation.** The confirm block says “Clear 160 outdated tasks? They will be deleted.” with buttons **Clear 160 tasks** and **Keep tasks**. There is no labelled Cancel and one confirm click starts deletion (no “confirm again” step). **Keep tasks** is the only cancel route and it kept all 224 tasks. |
| **ICS-RT-10** | Low | **Clearing 160 outdated tasks is slow and the confirm block stays open while it works.** The block showed **Clearing…** and kept reducing its own count (Open 224 → 220 → 179 → 117 → 104 → 89 → 73 → 64) for about 20–25 s before **Cleared 160 outdated tasks.** Deletion itself was correct. |
| **ICS-RT-11** | High | **A repeated ICS import is not idempotent for breeding records.** With 106 animals and 52 breedings already in the workspace, uploading the same `bunnies.ics` again still showed **52 matched · 52 ready · 15 skipped** and an active **Create 52 pairings** button. Applying it created 52 more breeding records (52 → 104); animals stayed 106; **All Records** then showed 106 animals · 104 breedings · 193 chores. There is no “already imported” recognition. |
| **ICS-RT-12** | High | **Re-importing the app’s own herd CSV into the same workspace duplicates animals.** With 106 animals already present, the review said **15 matched existing animals** and **importing will add 91 new animals**; clicking **Merge 106 Animals Into This App** raised the herd from **106 to 197 animals**. Only 15 of 106 identical rows matched. |
| **ICS-RT-13** | Medium | **The herd CSV cannot round-trip tasks, breedings or parentage.** The export has 41 herd-roster columns and no task/chore/breeding columns; Sire and Dam are blank for every row. A fresh import reports **0 breedings · 0 scheduled chores**, and after merge the workspace has 106 animals, **0 breedings, 0 chores**. Tasks matching the export cannot be verified because none are in the export or created by import. |

### What worked well

- The date window is exact and inclusive at both ends: two events on 2026-08-16 appeared when From
  was moved to 2026-08-16, and a 2026-08-18..2026-08-18 window returned exactly the two 2026-08-18
  Bred entries. Resetting the preset returned 67 read / 402 left out.
- `bunnies.ics` was read cleanly: 469 events, 469 unique UIDs, no unreadable dates; 67 in window
  (2026-08-18 to 2026-11-24) and 402 outside. Two timed events inside the window were parsed with
  their calendar dates intact.
- Prefixed and unprefixed pairing titles worked: `Bred - …`, `Due - …`, `11/21 Bred - …`,
  `11/22 Bred - …`, `(Hope To Breed Today) …`, `Bred -? Doe …`, double spaces and `X` separators all
  reached the review as pairings.
- The edited Rabbit timings were used for the tasks that were created: Palpation Check +2 days
  (2026-10-23 for a 2026-10-21 breeding), Candling Test +10 days (2026-10-31), Place Nestbox 7 days
  before Kindling (2026-11-14 for 2026-11-21), and future chores such as Wean Kits 2027-01-02 and
  Rebreed Readiness 2026-12-19. There were both overdue and future tasks.
- Clear outdated tasks respected the boundary: the two tasks due 2026-12-16 were deleted, the task
  due today (2026-12-17) and tasks due later stayed (64 remain, 0 overdue).
- CSV export is structurally sane: 41 columns, 106 rows, no blank rows, no bad column counts, no
  duplicate full rows, no sample rabbit names; a fresh-workspace import re-exported byte-identically.
- Phone width 390 × 844: the import review dialog fits the viewport with no horizontal overflow, the
  task list and confirm strip fit, and buttons are visible; desktop 1280 × 900 was used for the
  detailed screenshots.

### Screenshots

![Empty-herd review: 67 entries, 0 ready, 14 not a pairing, 53 species unreadable](./ics-auto-add-csv-roundtrip-2026-12-17/01-empty-herd-review-1280.png)

![Show every calendar entry reveals the in-window skipped rows and reasons](./ics-auto-add-csv-roundtrip-2026-12-17/02-empty-herd-review-show-all-1280.png)

![Edited Rabbit milestones: Palpation Check +2 days, Place Nestbox 7 days before, Candling Test +10 days](./ics-auto-add-csv-roundtrip-2026-12-17/03-rabbit-milestones-edited-1280.png)

![Fallback species Rabbit makes 53 pairings ready, default choice Create the animals the title names](./ics-auto-add-csv-roundtrip-2026-12-17/04-review-fallback-species-53-ready-1280.png)

![After apply: Created 53 breeding records. 14 entries skipped.](./ics-auto-add-csv-roundtrip-2026-12-17/05-after-apply-53-breedings-1280.png)

![Herd after import: Active (106), Bucks (53), Does (53), duplicates and ? names visible](./ics-auto-add-csv-roundtrip-2026-12-17/06-herd-106-after-import-1280.png)

![After Clear outdated tasks: Open (64), Done (0), Cleared 160 outdated tasks., a task due today remains](./ics-auto-add-csv-roundtrip-2026-12-17/07-tasks-cleared-64-1280.png)

![Fresh-workspace CSV review: 106 animals, 0 parent links, 0 breedings, 0 chores](./ics-auto-add-csv-roundtrip-2026-12-17/08-fresh-csv-review-106-1280.png)

![Second ICS import still offers Create 52 pairings even though 52 breedings already exist](./ics-auto-add-csv-roundtrip-2026-12-17/09-repeat-ics-review-52-1280.png)

![Import review at 390 x 844](./ics-auto-add-csv-roundtrip-2026-12-17/10-review-390.png)

![Clear outdated tasks confirm at 390 x 844: Clear 128 tasks / Keep tasks, no Cancel](./ics-auto-add-csv-roundtrip-2026-12-17/11-tasks-clear-confirm-390.png)

![Rabbit Master Task List at 390 x 844, no horizontal overflow](./ics-auto-add-csv-roundtrip-2026-12-17/12-tasks-list-390.png)

### Needs from Kim

1. Decide whether the brief’s **Auto add animals** and **Auto add tasks** are required product
   features the app should grow, or whether the current per-row **Create the animals the title
   names** and the fallback-species setting are the intended path (and rename/document them).
2. Confirm whether non-pairing calendar entries (`Box …`, `Note`, etc.) should become tasks; today
   they are explicitly skipped. If yes, the app needs a chore-title parser and a setting.
3. Confirm what the 4-month limit should mean: the only “4 months” preset is 4 months back plus
   3 months ahead, a 7-month span.
4. Say which animal records are authoritative when the same name appears on many rows: the app
   currently creates one record per pairing side (106 for 35 names) and assigns Buck/Doe by side
   position, including `? Doe`, `?`, and `B429 Doe 1` as a Buck.
5. Decide whether repeated ICS imports should skip already-imported events, and how the own-CSV
   importer should match rows that have blank tattoo/birth-date values (today 15 of 106 match and
   the rest duplicate the herd).

## PART 2 — FOR AI / DEVELOPERS

**Basis.** Fresh `origin/main` `33d4b5b29a42a423226d2c0c5c902be33d74ebae` on branch
`freebuff/de5d073348b0909930a28ff8`; dev server `npx vite --host 0.0.0.0 --port 3000 --strictPort`
(Vite v8.4.2), app footer `dev build · repo 33d4b5b29 · page 33d4b5b2`, app version
`v0.1.0-alpha.3`. Browser: Chromium 158 in the cloud preview browser (full mode); fresh profile and
empty IndexedDB workspace. Viewport 1280 × 900 and 390 × 844; environment clock UTC; app “today”
2026-12-17. Docs only; no app code, gates, ceilings, budget or master prompt touched.

**Input file.** The attached `bunnies.ics` (`aa029b1d25cdeb5e18fee4182112a72cb7e49f39fc8e02771affbc043292f720`,
153,258 bytes) was reconstructed from the attachment text into a local upload (153,256 bytes;
SHA-256 `cb11cd3488285c4fe831f33174f50f402551a4af97bba5fb7f5fe0047ea77a3c`). It validates as 469
`BEGIN:VEVENT` / 469 `END:VEVENT`, 469 unique `UID`s, 469 `DTSTART`s (413 all-day, 56 timed), first
2020-10-26, last 2026-11-24, ending `END:VCALENDAR`. The 2-byte difference from the attachment is
trailing-whitespace reconstruction only; the app read 469 total = 67 in window + 402 left out.

### Step 1 — window and review

- Settings → **Calendar Integration & Task Alarms** → **Calendar import — incoming** → **Review a
  calendar file (.ics)…**.
- Clicked **Recent: 4 months back, 3 months ahead**. Date inputs read `2026-08-17` and `2027-03-17`.
  Copy: “Only entries dated from 2026-08-17 to 2027-03-17 come into the review. Entries outside the
  window, and entries with no date, are left out.”
- After choosing `bunnies.ics`: “Read 67 entries in bunnies.ics — no breeding pairings ready.”
  “The date window left out 402 entries.” No read error or unreadable-date line.
- Empty-herd summary: “14 titles are not a pairing (chores, shows and notes) and stay skipped.”
  “53 pairing titles name an animal that is not in your herd, so the species could not be read from
  the title; they stay skipped.” Button **Create 0 pairings** disabled.
- Breakdown of the 67 in-window rows (from DOM and the file): 53 pairing rows = 38 `Bred - …`,
  12 `Due - …`, 2 date-prefixed (`11/21 Bred - SB1 x Ty1`, `11/22 Bred - AG6 x B478`), 1
  parenthesised `(Hope To Breed Today) B429 x B478`; 14 non-pairing rows = 12 `Box - …`, 1 `Note`,
  1 `B473 Set A Doe 1 x B478`. The 53 pairing rows contain **35 unique animal names**
  (case-insensitive); no unique-animal count or list is shown by the UI.
- **Show every calendar entry** checkbox: off by default; on reveals the 67 row cards (title, date,
  reason, and three radio choices: **Use an animal in the herd**, **Create the animals the title
  names**, **Skip**). With no species, **Create** is disabled and **Skip** is checked.
- Boundary checks via the From/To inputs:
  - `From 2026-08-16` → “Read 69 entries …” and “left out 400 entries”. The file has exactly two
    2026-08-16 events (`Bred - B277 Daughter x RW`, `Bred - OM3 x B478`) and none on 2026-08-17.
  - `2026-08-18..2026-08-18` → “Read 2 entries …” and “left out 467 entries”: the two 2026-08-18
    Bred rows. Inclusive on both ends.
  - Reset to **Recent** → 2026-08-17..2027-03-17, 67 read / 402 left out.
- File-wide: 56 timed events, 2 inside the window (`2026-11-21T220000Z Bred - B420 B x B478`,
  `2026-09-16T130000Z Due - OM3 x B478`); both kept their UTC calendar date and were parsed as
  pairings.

### Steps 2–3 — workaround, Rabbit edits, apply

- No control or string for **Auto add animals** or **Auto add tasks** exists in Settings, the import
  modal or the code (`autoAddNewTasks` is the outgoing “Automatically send newly added tasks to
  calendar” setting). The incoming helper text states non-pairing titles “stay unread for now”.
- Workaround: in Settings → Calendar import, checked **My calendar titles have no species code**.
  The only species in the workspace was Rabbit; the selector showed Rabbit. Reopened the review
  with `bunnies.ics`: “67 entries in bunnies.ics · 0 matched · 53 ready · 14 skipped”. Per-row
  default became **Create the animals the title names**; action **Create 53 pairings**.
- Rabbit schedule edit before apply: Dashboard `/dashboard/` → **Edit Rabbit Schedule, Weight Unit &
  Milestones** → **Custom Master Task List Milestone Dates**. Before: (4) Palpation Check +14
  AFTER_BRED, Place Nestbox 3 BEFORE_BIRTH, Expected Kindling Check & Kit Count 0 BEFORE_BIRTH,
  Remove & Clean Nestbox 21 AFTER_BIRTH. Removed Palpation Check and Place Nestbox via trash;
  added Palpation Check +2 AFTER_BRED (Palpation/High), Place Nestbox 7 BEFORE_BIRTH
  (Nestbox/High), and Candling Test +10 AFTER_BRED (Health/Normal). Saved → toast
  “Rabbit schedule saved.” Reopened: 5 milestones persisted with the edited values (screenshot 03).
- Review per-row plan after edits (example, `Bred - AG6 x B478`, 2026-10-21): 7 chores — Palpation
  Check 2026-10-23, Candling Test 2026-10-31, Place Nestbox 2026-11-14, Expected Kindling Check &
  Kit Count 2026-11-21, Remove & Clean Nestbox 2026-12-12, Rebreed Readiness Check 2026-12-19,
  Wean Kits 2027-01-02. Total planned chores across the 53 rows: **371** (each row 7).
- Applied **Create 53 pairings**. Status line after: “Created 53 breeding records. 14 entries
  skipped.” (screenshot 05). The applied 53 rows were removed from that modal session and only the
  14 skipped rows remained there; reopening a new review offered them again (see repeat below).
  No page errors or console errors on apply.
- Herd result: **Active (106), Archived (0), Bucks (53), Does (53), Needs Attention (106)**.
  CSV export evidence: 35 unique names over 106 rows; duplicated names = 20, extra rows = 71;
  counts include B478 24, Ty1 14, B404 5, B271 4, Doe 1 4, SB1 4, AG6 3, B405 3, B419 3, B420 3,
  B429 3, Doe 2 3; `?` 1; `? Doe` 2. Sexes: 53 Buck / 53 Doe; `B429 Doe 1` Buck, `B429 Buck 1`
  Doe, `Doe 1` ×4 Buck, `B271 daughter` Buck. All 106: Rabbit, Active, Archived No, Needs_Attention
  Yes, Tattoo_ID empty, Birth_Date empty, Breed/Variety empty, Sire/Dam empty, Notes “Added from a
  calendar entry — review and complete the record.”; Updated_At_UTC set to the import time.
- Tasks after apply: task list **Open (224), Done (0)**; of these **160 overdue** and **64 upcoming**
  (due on/after 2026-12-17). Type counts from DOM: Palpation 31, Candling 34, Place Nestbox 30,
  Expected Kindling Check & Kit Count 33, Remove & Clean Nestbox 33, Rebreed 32, Wean 31. Missing
  371 − 224 = 147 planned chores. The covering check in `src/domain/taskMaster.ts:255-271`
  (`findCoveringTask`) treats an existing task with the same `dueDateIso` and the animal name
  anywhere in the title as covering; with the duplicate-named animals above, same-date chore sets
  suppress each other.
- Edited timings observed on created tasks: `Palpation Check: B478 (× AG6)` overdue 2026-10-23
  (2026-10-21 + 2); `Candling Test: B478 (× AG6)` overdue 2026-10-31; `Place Nestbox: B478 (× AG6)`
  overdue 2026-11-14 (7 before 2026-11-21); `Remove & Clean Nestbox: B478 (× AG6)` overdue
  2026-12-12; `Rebreed Readiness Check: B478` due 2026-12-19; `Wean Kits: B478 (× AG6)` due
  2027-01-02; `Palpation Check: Ty1 (× AG6)` overdue 2026-08-09 (Due entry 2026-09-07 worked back
  to bred 2026-08-07 + 2). Edited Place Nestbox also lands today/future: `Place Nestbox: B478
  (× Doe 2)` due 2026-12-17 and `Place Nestbox: B429 (× B420)` due 2026-12-18.

### Step 4 — Clear outdated tasks

- Location: `/dashboard/` (Rabbit species hub) → **Rabbit Master Task List** → **Clear outdated
  tasks**. Before: **Open (224), Done (0)**; confirm text: “Clear 160 outdated tasks? They will be
  deleted.” Buttons: **Clear 160 tasks**, **Keep tasks**.
- Cancel route: no Cancel button. Clicking **Keep tasks** closed the block and left **Open (224)**.
- Reopened and clicked **Clear 160 tasks** once: no second confirmation appeared; the block stayed
  open and showed **Clearing…** with a shrinking count while **Open** fell 224 → 220 → 179 → 117 →
  104 → 89 → 73 → 64 over about 20–25 s. Final state: **Open (64), Done (0)**; message “Cleared 160
  outdated tasks.” No page errors.
- Boundary and types: all 160 tasks with due dates before 2026-12-17 were removed, including
  `Place Nestbox: B478 (× ? Doe)` and `Place Nestbox: Ty1 (× B277 Set1 B)` due 2026-12-16. The
  single task due today, `Place Nestbox: B478 (× Doe 2)` (Due 2026-12-17), remained. Remaining 64:
  Place Nestbox 2, Expected Kindling Check & Kit Count 8, Remove & Clean Nestbox 12, Wean Kits 22,
  Rebreed Readiness Check 20; 0 overdue, 64 upcoming. (Screenshot 07.)

### Steps 5–6 — Herd check and CSV export

- Export path: `/import-export/` → Section 01 → **Herd Records Spreadsheet (.CSV)**. Toast:
  “Saved pedigree-export-2026-12-17.csv to your browser's Downloads folder — 106 animal row(s) as a
  spreadsheet. A CSV opens in any spreadsheet app but cannot restore the workspace; keep a .JSON or
  .ZIP backup for that.” Downloaded file: 18,879 bytes; SHA-256
  `75996167b12fa2868c67098dd5fd6d607d7d945dd9e45fc7cb8c1f711b7e4b06`.
- CSV facts: UTF-8 BOM; 106 CRLF line endings; header 41 columns; 106 data rows; every row 41
  fields; 0 blank rows; 0 rows with wrong column count; `"` count 0; 0 identical full rows. Header:
  Species, Tattoo_ID, Name, Breed, Variety, Sex, Birth_Date, Status, Archived, Sire, Sire_Tattoo_ID,
  Dam, Dam_Tattoo_ID, Weight, Weight_Grams, Genotype, Rufus_Intensity, Confirmed_Carrier_Of,
  Suspected_Carrier_Of, Cleared_Carrier_Of, Lineage_Potential_Carriers, Registration_No,
  Grand_Champion_No, Show_Legs, Cage_Location, Breeder, Owner, Photo_Count, Primary_Photo_File,
  Needs_Attention, Notes, Updated_At_UTC, Ownership, Culled, Cull_Date, Cull_Reason, Sold_Date,
  Sale_Price, Buyer, Deceased_Date, Death_Cause.
- Values: Species Rabbit ×106; Sex Buck 53 / Doe 53; Status Active ×106; Archived No ×106;
  Tattoo_ID blank ×106; Birth_Date blank ×106; Sire/Dam blank ×106; Needs_Attention Yes ×106;
  Notes boilerplate ×106; no Cinnamon Hollow Ember, Copper Creek Firestorm or other sample names;
  no task/chore/breeding columns. The CSV carries herd rows only (no tasks, no breedings, no parent
  links).

### Step 7 — CSV import, same-workspace and fresh

- **Same workspace (before erase):** `/import-export/` → **2A · Native Restore, Merge & Herd
  Roster CSV** → **Import Herd Roster (.CSV)** with the exported file. Review: “Staged Files (1) …
  herd-export.csv (18.4 KB)”; “Animals & Ancestors 106 — 0 parent links · 15 matched existing
  animals”; “Breedings / Litters 0”; “Weights & Care Logs 0 — 0 care logs · 0 scheduled chores”;
  “All 41 columns are accounted for: 38 mapped, 3 rebuilt by the app.” (Lineage_Potential_Carriers,
  Photo_Count, Primary_Photo_File); “Matched 15 existing animals already in this workspace with
  zero data contradictions — importing will add 91 new animals and fill any blank fields…”; button
  **Merge 106 Animals Into This App**. Clicked it: toast “Spreadsheet & JSON Pedigree Importer
  import complete: 91 new animals (0 parent links), 0 weights saved on the animals, 0 breedings, 0
  care journal entries.” **All Records: 197 animals · 53 breedings** (was 106 animals · 53
  breedings). No confirmation dialog.
- **Reset to fresh:** Settings → Device Storage, Photos & Memory → **Erase everything in this
  browser** → typed `ERASE EVERYTHING` → **Erase everything, permanently**. Reloaded to Getting
  Started; chose empty workspace (**Add your first animal**) again. `/import-export/` showed
  **0 animals · 0 breedings, 1 species · 0 chores**. Rabbit schedule and fallback setting were back
  at defaults.
- **Fresh CSV import:** uploaded the same export. Review: **106 animals**, **0 parent links**, **0
  breedings**, **0 groups/locations**, **0 care logs · 0 scheduled chores**, **106 active · 0
  archived**, “All 41 columns are accounted for: 38 mapped, 3 rebuilt by the app.”; no warnings or
  failed values; button **Merge 106 Animals Into This App**. Clicked it: toast “Spreadsheet & JSON
  Pedigree Importer import complete: 106 new animals (0 parent links), 0 weights saved on the
  animals, 0 breedings, 0 care journal entries.” **All Records: 106 animals · 0 breedings, 1
  species · 0 chores.** Herd: **Active (106), Archived (0), Bucks (53), Does (53), Needs Attention
  (106)**; no sample names.
- Re-exported CSV from the fresh workspace: same size (18,879 bytes), same SHA-256
  `75996167…e4b06`, same 106 rows; row-order and all fields including Updated_At_UTC identical.
- **Repeated ICS import in this fresh workspace (after CSV import):** Settings → review →
  `bunnies.ics` showed **67 entries · 52 matched · 52 ready · 15 skipped** (14 not-a-pairing plus
  `Bred - B405 x ?`, since `?` did not match despite an animal named `?` in the herd). Applied:
  “Created 52 breeding records. 15 entries skipped.” Rabbit was at default milestones, so the
  preview showed 6 chores per row. Closed, reopened the same file: still **52 matched · 52 ready ·
  15 skipped**, button **Create 52 pairings**, and the row preview showed chores “already … linked,
  not added” (with 128 outdated tasks listed). Applied again: “Created 52 breeding records. 15
  entries skipped.” Final **All Records: 106 animals · 104 breedings · 1 species · 193 chores**.
  No new animals were added on either ICS pass because all matched names used existing herd
  animals; breeding records duplicated 52 → 104.

### Code anchors

- `src/components/CalendarImportModal.tsx` — import review dialog, date window, per-row choices,
  Clear outdated tasks block, apply status (`Created N breeding records`), skipped summary lines.
- `src/domain/calendarImportMatching.ts` — date-window presets and matcher; `calendarImportSettings.ts`
  fallback species setting.
- `src/domain/calendarImportApply.ts` — `defaultCalendarImportChoice`, `resolveCalendarImportPlan`,
  create/herd semantics (no cross-row animal dedupe).
- `src/domain/taskMaster.ts` — `generateCascadedTasksForBreeding`, `findCoveringTask` (lines
  255-271), `selectOutdatedTasks` (open, dated, `dueDateIso < todayIso`).
- `src/domain/csvExport.ts` — `HERD_ROSTER_CSV_HEADERS` (41 columns) and `exportAnimalsCsv`.
- `src/components/SpeciesEditorModal.tsx` — milestone editor (remove button + Add Custom Date Rule;
  no enable/disable or in-place edit on existing milestones).
- `src/components/SpeciesHubBlocks.tsx` — `Clear outdated tasks` button/confirm block; task list.
- `src/components/hub/HubBackupPanel.tsx` / `HubImportsPanel.tsx` — herd CSV export and 2A Herd
  Roster CSV import.

### Limits and not checked

- Walk used the Vite dev server build from `33d4b5b29`; no production build was produced for this
  pass. Only Chromium 158 (cloud preview browser) was used; 390 × 844 was a viewport, not a real
  phone.
- No console/page errors were caught during instrumented apply, clear, CSV export/merge and export
  flows; Playwright's own 60 s wait timed out once on a nav click, not an app error. Page console
  was not captured continuously for every click.
- The attached ICS was repacked from the chat attachment text (153,256 bytes vs 153,258 in the
  attachment); event/summary/date counts and the 469-event total matched in the app.
- Unusual CSV values were exercised through the real export: blank Tattoo_ID/Birth_Date/Sire/Dam,
  `?`/`? Doe` names, duplicated names, the em-dash note and timestamps; no additional synthetic CSV
  with formula prefixes or malformed rows was tried.
- Raw downloaded CSVs and the local `bunnies.ics` copy are kept out of this landing; only the
  screenshots in `docs/agent/findings/ics-auto-add-csv-roundtrip-2026-12-17/` are committed.
