# Dev — State: CAL-BRED-DUE-1 — Kim’s real calendar import, overdue-task clear, and tasks CSV

## PART 1 — FOR HUMANS

Kim’s real `bunnies-calendar.ics` (153,258 bytes, 469 events, 2020–2026) holds pairing titles in
several shapes, not just `RAB - bred Buck x Dam`. This run makes those real titles import as
breedings and due chores, adds the animals they name once each, adds a **Clear overdue tasks** button
to the Tasks screen with a counted, named confirmation, and adds a **Task List Spreadsheet** CSV
export so the resulting chores can be checked in a spreadsheet.

The work is on branch `freebuff/7b31d7d08000df3076e85d6f`, based on the current `origin/main` at the
time of landing. It is one defect group, **CAL-BRED-DUE-1**, with the findings recorded in
[`../findings/CALENDAR_BRED_DUE_2026-12-17.md`](../findings/CALENDAR_BRED_DUE_2026-12-17.md).

### What Kim gets

- **Real calendar pairing titles become breedings.** These title shapes now parse:
  - `Bred - Dam x Sire` and `Due - Dam x Sire` (dam first, sire second — Kim’s own order).
  - Old-style `Dam - Bred (Sire)` and `Dam - Due (Sire)`, including `T033 - Bred (Opa)` and
    `Paprika - Bred (T817)`.
  - `Dam bred (Sire)`, like `Klindt doe bred (K711)`.
  - `Bred - Dam (Sire)` / `Due - Dam (Sire)`, like `Due - K768 ( Cooper)`.
  - Date-prefixed titles like `11/22 Bred - AG6 x B478`.
  - Note-prefixed titles like `(Hope To Breed Today) B429 x B478`.
  - `Bred -? Doe x B478` reads as the same pairing shape; a `?` parent stays skipped because there
    is no animal to create.
- **Bred and Due entries for one mating are one breeding.** A `Due` entry is worked back by the
  species’ gestation length. If the same species, same parents and same bred date already came from
  an earlier `Bred` entry, the `Due` row is skipped with the reason “Same pairing and bred date as an
  earlier calendar entry — not added twice.” A true later rebreeding with a new date still imports.
  After the pairings are created, those matching `Due` rows are consumed with the `Bred` rows, so
  the review does not offer them again.
- **Missing animals are added once per import.** Each missing name is created as one animal record
  in the import batch, with its sex taken from the sire/dam role, and reused by later rows.
- **Missing animals can be created without a species code.** When the Settings toggle `My calendar
  titles have no species code` is on and a fallback species is picked, rows whose names are not in
  the herd settle on that species and are visible in the review by default. A title with a `?` parent
  has its Create choice disabled and stays skipped; both names must be chosen from the herd to save
  it.
- **Tasks screen: Clear overdue tasks.** The Tasks screen toolbar now has **Clear overdue tasks**.
  It asks `Clear N overdue tasks? They will be deleted.`, lists every overdue task by title and date,
  and offers **Clear N tasks** and **Keep tasks**. Only open tasks with a due date strictly before
  today are deleted. Completed tasks, tasks due today or later, tasks with no due date, and animals
  are not touched. The button is disabled when nothing is overdue. It says
  `Cleared N overdue tasks.` only after every delete finishes.
- **Task List Spreadsheet (.CSV) export.** The Import / Export hub’s Exporters section has a new
  **Task List Spreadsheet** card. It writes
  `Species,Title,Category,Priority,Due_Date,Status,Linked_Animal,Linked_Animal_ID,Linked_Breeding_ID,Created_At,Updated_At`
  with one row per chore, including calendar-imported cascade chores, linked animals and linked
  breedings. It uses the same RFC-4180 quoting and UTF-8 BOM as the other CSV exports.

### What was checked

- **Red-first tests:** the new tests failed before the code changes (18 failed / 76 passed across
  6 files), then passed with the changes.
- **Real calendar proof:** the chat attachment was not on the sandbox disk, so the browser walk
  used a local untracked 24-event excerpt of the real calendar with verbatim UIDs, `DTSTART` dates
  and `SUMMARY` titles. The excerpt covers every title shape listed above, the Bred + Due pairs,
  the `?` parents, the `Box -` and `Kindled` titles that must stay skipped, and old 2021/2024
  entries. The full 469-event attachment was reviewed from its text in this chat earlier for title
  shapes; no real keeper data is committed to the repo.
- **Browser walk** (built `dist/`, fresh sample workspace, Chromium at 1280 × 900 and 390 × 844,
  Settings toggle on with Rabbit fallback, date window 2020-01-01 to 2027-12-31):
  - Review read `24 entries in bunnies-calendar-excerpt.ics · 0 matched · 16 ready · 8 skipped`.
  - `Bred - ? Doe x Ty1` and `Bred -? Doe x B478` showed Create disabled; `11/22 Bred - AG6 x B478`
    and `T033 - Bred (Opa)` were present.
  - Clicking `Create 16 pairings` reported `Created 16 breeding records. 8 entries skipped.` The
    remaining list had six skipped titles and the button read `Create 0 pairings` (disabled), so the
    two matching Due rows were not offered again.
  - Import / Export hub counts after import: `315 animals · 19 breedings`, `1 species · 103 chores`
    (from the 293-animal / 3-breeding / 7-chore sample workspace: +22 animals, +16 breedings,
    +96 chores). Each of the 22 new animals appears once and active in the exported herd roster.
  - Tasks screen before: `101 open · 2 done`. Confirm read
    `Clear 77 overdue tasks? They will be deleted.` and listed 77 tasks by name and date.
    `Keep tasks` closed the ask and left `101 open · 2 done` unchanged. Confirming
    `Clear 77 tasks` reported `Cleared 77 overdue tasks.`; the screen then read
    `24 open · 2 done`, the Clear button was disabled, and 24 rows stayed in the list.
  - Downloaded CSVs: herd roster 315 animal rows (109,285 bytes), kindling records 19 rows
    (2,291 bytes), tasks before clear 103 rows (21,634 bytes), tasks after clear 26 rows
    (5,554 bytes). The tasks-after CSV equals the tasks-before CSV minus exactly the 77 overdue open
    rows (0 missing, 0 extra); 24 open tasks and 2 completed tasks remain. Exported kindling rows
    include all 16 imported breedings, with one row for `B478 x B271` on 2026-09-02 and one for
    `RW x B420 Daughter B` on 2026-08-29.
- **Screenshots** were taken at 1280 × 900 and 390 × 844 for the Settings card, review, after-create
  state, Exporters card, Tasks before, confirm panel, and Tasks after; they sit under the ignored
  `shots/` folder and are not committed.

### What waits

- Kim must turn on **My calendar titles have no species code** in Settings and choose the fallback
  species if the calendar has no species codes; this run used Rabbit.
- A title with a `?` parent cannot be created. Kim must pick both animals from the herd for that row
  to save it.
- The browser walk used a 24-event real excerpt rather than the full 469-event file on disk, because
  the chat attachment is not a file on the sandbox. Kim can import the full file from Google
  Calendar or a computer to see all older entries; the default date window is 4 months back and
  3 months ahead, and wider dates are under the modal’s date window controls.
- One old title `Due - Paprika & June Doe` names no `x` pairing and stays skipped as a non-pairing
  title; so do `Box - …`, `Kindled` and show/chore entries.

## PART 2 — FOR AI / DEVELOPERS

### Files touched

- `src/domain/calendarImportMatching.ts` — old-style parenthetical and `Dam bred (Sire)` parsing,
  dam-first fallback for no-code titles when neither name matches, species settlement from one
  matched side, `unknown-parent` skip kind, role-correct sire/dam query fields.
- `src/domain/calendarImportApply.ts` — `CALENDAR_IMPORT_DUPLICATE_REASON`, skip default and create
  guard for `unknown-parent`, Bred + Due same-pairing same-bred-date dedupe.
- `src/components/calendarImportWrite.ts` — one-per-batch animal cache keyed by species and
  normalized name, so a missing animal named in many rows is created once.
- `src/components/CalendarImportModal.tsx` — shows `animal-unmatched` rows with known species,
  disables Create for `?` parents, consumes duplicate skipped rows with applied rows, and keeps the
  created message visible when no rows remain.
- `src/components/TasksScreen.tsx` — `Clear overdue tasks` toolbar button, confirmation group with
  `role="alert"` and named list, `Keep tasks` cancel, awaited sequential delete loop, status line,
  disabled state and busy guard.
- `src/domain/csvExport.ts` and `src/domain/exporters/registry.ts` — `TASK_CSV_HEADERS`,
  `exportTasksCsv`, `tasks-csv` exporter descriptor.
- `src/components/ImportExportHubScreen.tsx` — `'tasks-csv': 'csv-exporter'`.
- `src/components/importExport/ExportersSection.tsx` and `src/domain/handoverPack.ts` — copy now
  says photos and archived records travel only in the ZIP or SQLite backup, not that tasks do.
- Tests: `src/domain/__tests__/calendarImportMatching.test.ts`,
  `src/domain/__tests__/calendarImportApply.test.ts`,
  `src/components/__tests__/calendarImportModal.render.test.tsx`,
  `src/components/__tests__/calendarImportWrite.test.ts` (new),
  `src/components/__tests__/tasksScreen.render.test.tsx`,
  `src/domain/__tests__/csvExport.test.ts`.

### Checks run

- Focused calendar/task/exporter tests: 18 files passed (168 tests) before the two follow-up fixes;
  final reruns: `calendarImportModal` + `calendarImportModalArms` 30 tests passed,
  `tasksScreen.render` 12 tests passed, `tsc --noEmit` exit 0, `npm run build` exit 0.
- Browser walk final run completed all steps with the numbers in Part 1. The local proof folder
  `proof-tmp/` held only the untracked real excerpt and downloaded CSVs and was removed before
  landing.
- Pre-landing and Merge Train checks are recorded on the branch wire entry and final hand-off; the
  full gate result on the merged tree is the Merge Train’s own run.
