# Findings — CALENDAR_BRED_DUE_2026-12-17 — Kim’s real calendar import, overdue clear, and tasks CSV

**Date:** 2026-12-17
**Branch:** `freebuff/7b31d7d08000df3076e85d6f`
**Defect group:** CAL-BRED-DUE-1
**State page:** [`../state/calendar-import-bred-due-2026-12-17.md`](../state/calendar-import-bred-due-2026-12-17.md)

## PART 1 — FOR HUMANS

Kim’s real 469-event calendar did not import most of its breedings. The review matched a pairing
only when both animals were already in the herd with a species, and the parser read only a few
title shapes. The Tasks screen had no bulk clear, and there was no tasks CSV export.

Seven defects were found and fixed:

1. **Old-style titles were not pairing rows.** `Paprika - Bred (T817)`, `T033 - Bred (Opa)`,
   `S76 - Due (Hobo)` and `Bullock (Kolten's) - Bred (B14)` were read as non-pairings. They now
   parse with the dam before the verb and the sire in the brackets. `Klindt doe bred (K711)` also
   parses now.
2. **Bred and Due entries for one mating became two breedings.** Kim’s calendar writes both a
   `Bred - A x B` entry on the bred date and a `Due - A x B` entry 31 days later. Both now resolve
   to the same bred date and the second is skipped with a plain reason. A later rebreeding with a
   different date still imports.
3. **Unprefixed titles with missing animals could not settle a species and could not be created.**
   Kim’s unprefixed format is dam first. When both names are missing and the fallback species is
   set, the title now settles on the fallback species and the dam/sire roles stay in the right
   order. One matched side also settles the species now.
4. **The same missing buck was created again in every row.** `B478` appeared in many rows. The
   writer now keeps a per-batch cache and creates each missing animal once, with its role sex.
5. **A `?` parent could be created as a literal animal.** Titles like `Bred - ? Doe x Ty1` and
   `Bred -? Doe x B478` now stay skipped with the reason that the title names an unknown parent,
   and their Create radio is disabled.
6. **The matching Due row was offered again after its Bred row was created.** Once the Bred row
   was saved, the modal removed only the applied rows and re-planned the remaining Due row as a new
   first pairing. The modal now consumes same-pairing skipped duplicates with the applied rows and
   shows `Create 0 pairings` when nothing remains.
7. **Tasks screen bulk clear dropped most deletes.** An un-awaited delete loop removed only 30 of
   77 overdue tasks in the browser walk while reporting all 77 cleared. The loop now awaits each
   delete in turn; the fix was checked in a fresh browser walk with all 77 gone and the remaining
   24 open + 2 completed tasks unchanged.
8. **No tasks CSV export existed.** The hub now has a Task List Spreadsheet (.CSV) exporter with
   task status, due date, linked animal and linked breeding. Before/after CSVs in the walk matched
   the screen: 103 rows before, 26 rows after (the 77 overdue open tasks removed, nothing else).

## PART 2 — FOR AI / DEVELOPERS

### Evidence

- **Parser and plan tests:** `calendarImportMatching.test.ts` `CAL-BRED-DUE-1` cases, plus updated
  species-settlement expectations; `calendarImportApply.test.ts` `CAL-BRED-DUE-1` cases for
  dam-first create, old-style roles, Bred+Due dedupe and `?` skip.
- **Writer test:** `src/components/__tests__/calendarImportWrite.test.ts` proves a missing animal
  named in many rows is saved once.
- **Modal tests:** missing-animal visibility and create radio; duplicate Due consumption with
  `Create 0 pairings` and the closing count; existing modal arms still pass.
- **Tasks screen tests:** confirmation text and named list, `Keep tasks` cancel, only overdue open
  tasks deleted, disabled when none, awaited deletes and failed-delete message.
- **CSV tests:** `exportTasksCsv` header, quoting/BOM shape and `tasks-csv` exporter card in
  `csvExport.test.ts`; exporter label/module map suites pass.
- **Real-data browser walk:** 24-event verbatim excerpt of `bunnies-calendar.ics` in a fresh sample
  Rabbit workspace; results and CSV row checks are in the state page. Full attachment was reviewed
  from chat text only; the real file is not committed. Screenshots are under ignored `shots/`.

### Empty / skip shapes kept skipped

`Box - …`, `Nestbox - …`, `X - Kindled (Sire)`, shows, chores and `Due - Paprika & June Doe`
(no `x` pairing) stay skipped as non-pairings. A `Due` title with `?` stays skipped as
`unknown-parent`. Duplicate same-pairing/same-bred-date rows stay skipped and are not saved.

### Open

- Real full-file browser import was not possible on the sandbox because the chat attachment is not
  written to disk; a Kim-side import of the full `.ics` is the final check.
- `Due - K768 ( Cooper)` is a timed 2024 event; it landed as a 2024-03-14 due date and 2024-02-12
  bred date in UTC on the test browser.
