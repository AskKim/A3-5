SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# Messy data in, clean data out — 2026-12-16

**Last-Edited Timestamp:** 2026-12-16

## PART 1 — FOR HUMANS

This is the look-and-record walk for idle-work job 9. It is a report only: no app code and no copy
was changed.

Eight deliberately bad files were put through the real Import doors at **390 × 844** on the live
preview `https://askkim.github.io/A3-5/`. Fresh workspace, first-run setup with the **Rabbit sample
herd**, then one file at a time so each result stands alone.

**The fixtures are ours, not real exports.** Every name, tag and date in
[`docs/fixtures/import-samples/messy-2026-12-16/`](../../fixtures/import-samples/messy-2026-12-16/README.md)
was written by hand on 2026-12-16. No real keeper data and no real email address is in them. The
Evans-shape and Everbreed-shape files were copied from our own invented samples; they have never
come out of Evans Software or Everbreed. These results can prove what the reader does with these
files. They can never prove that the app reads a real Evans or Everbreed export.

**Already read before the walk:** [`CSV_IMPORT_EDGE_CASES.md`](./CSV_IMPORT_EDGE_CASES.md),
[`KEEPER_WALK_IMPORT_EXPORT_FLOWS_2026-12-14.md`](./KEEPER_WALK_IMPORT_EXPORT_FLOWS_2026-12-14.md),
[`KEEPER_WALK_CALENDAR_AND_IMPORT_2026-12-14.md`](./KEEPER_WALK_CALENDAR_AND_IMPORT_2026-12-14.md),
[`IMPORT_RECEIPT_WORDS.md`](./IMPORT_RECEIPT_WORDS.md),
[`EVANS_XPEDX_FORMAT.md`](./EVANS_XPEDX_FORMAT.md),
[`audits/REGRESSION_WALK_2026-12-14.md`](https://github.com/AskKim/buffy/blob/main/audits/REGRESSION_WALK_2026-12-14.md),
[`walk-rows-2-and-4-at-tip-2026-12-15.md`](../state/walk-rows-2-and-4-at-tip-2026-12-15.md),
[`calendar-date-window-2026-12-15.md`](../state/calendar-date-window-2026-12-15.md) and
[`open-filter-and-calendar-picker-2026-12-16.md`](../state/open-filter-and-calendar-picker-2026-12-16.md).
Only defects that are new are given ids below.

### Build walked

| Item | Value |
| --- | --- |
| Preview | `https://askkim.github.io/A3-5/` |
| `build.json` | `entry: assets/index-Dx8aQzjY.js`, `appVersion: 0.1.0-alpha.3`, `builtAt: 2026-12-16T11:36:03.578Z`, `commit: b4c1ef55`, `dev: false` |
| Fresh `origin/main` at fetch | `81c95cd02eb0b0971fd9b11ee0a3a0f1dfe485b9` (`81c95cd02`) — moved from the `5083bc545` named in the brief; the branch was merged with `81c95cd02` before these docs were written |
| Screen | 390 × 844, fresh browser context per file, Chromium through the cloud browser |
| First run | `Messy Data Walk`, Rabbit selected, `Explore with a sample herd`; Home showed `Sample data: 327 records across 1 species` / `293 sample animals` |

The preview deployed `b4c1ef55` at `11:36:03Z` while the first pass was in flight. The first six
files were re-walked on `b4c1ef55`; every screenshot linked below is from that build.

### Results: one row per file

| Input file | What a keeper sees | Right or wrong | Defect id |
| --- | --- | --- | --- |
| [`duplicate-tags.csv`](../../fixtures/import-samples/messy-2026-12-16/duplicate-tags.csv) | Review: `Isolated Species Detected: Cat` and `"Cat" isn't in your configured species yet...`. Warning: `Two animals have the ear tag DUP-7, so both were kept — check which one you meant.` After Merge: toast `+1 custom species (Cat)`; Hub `295 animals · 3 breedings`, `2 species · 7 chores`; Herd opens on Cat, `Toms (1)` / `Queens (1)`, with `Dup One` (`DUP-7`, Queen) and `Dup Two` (`DUP-7`, Tom), both `New Zealand Red`. The 293 sample Rabbit records are still there. | Right that both were kept and the shared tag was named. **Wrong species**: the two rabbits became Cat, their sex labels changed to Queen/Tom, and the Rabbit sample herd was not replaced. | **MESSY-2** |
| [`same-name-no-tag.csv`](../../fixtures/import-samples/messy-2026-12-16/same-name-no-tag.csv) | Review: `Animals & Ancestors 1`, `Merge 1 Animals Into This App`, no warning. Receipt: `Came in: 2 animal rows from a 2-row file.` / `New animal added: 1.` / `Left out: 0 rows — every row had an animal name or ear tag.` Herd: `Active (1)`, one `Echo`. | **Wrong.** Two different untagged Echo rows were merged into one animal in silence, and the receipt says nothing was left out. | **MESSY-1** |
| [`blank-name.csv`](../../fixtures/import-samples/messy-2026-12-16/blank-name.csv) | Review warning: `In "blank-name.csv", 1 rows named no animal and were skipped.` Receipt: `Came in: 1 animal row from a 2-row file.` / `New animal added: 1.` / `Left out: 1 row — no animal name or ear tag, so it was skipped.` Herd: `BLANK-1` (named after its tag), Doe. | **Right data.** Tag-only row named after its tag; blank row skipped and counted. The `1 rows` wording is already recorded in `walk-rows-2-and-4-at-tip-2026-12-15.md`; not re-filed. | — (wording note already on record) |
| [`mixed-dates.csv`](../../fixtures/import-samples/messy-2026-12-16/mixed-dates.csv) | Warning: `In "mixed-dates.csv", 2 birth dates could be day or month first and were read month first.` Herd has 3 animals. Profiles: `Date One` `12/03/2024` → `DOB Dec 3, 2024`; `Date Two` `2024-03-12` → `DOB Mar 12, 2024`; `Date Three` `3/12/24` → `DOB Mar 12, 2024`. | **Right with warning.** The ambiguous dates were read month-first and the file warning says so; no silent guess. | — |
| [`number-as-word.csv`](../../fixtures/import-samples/messy-2026-12-16/number-as-word.csv) | Review: all 5 columns mapped, no warning. Receipt: `New animal added: 1.` Herd: `Number Sex` / `NUM-1` / `Unknown · New Zealand Red · Active`; `Bucks (0)`, `Does (0)`. | **Wrong.** The Sex cell `3` was stored as `Unknown` with no warning or refusal. | **MESSY-5** |
| [`everbreed-shape.csv`](../../fixtures/import-samples/messy-2026-12-16/everbreed-shape.csv) | Review: `Animals & Ancestors 4`, `4 parent links`, `We matched 9 of 11 columns — map the remaining 2`, `Not imported: Rabbit ID, Date Acquired.` Receipt: `Came in: 4 animal rows from a 4-row file.` / `New animals added: 4.` / `Left out: 0 rows`. Toast says `4 new animals (0 parent links)` and `Removed 327 ... starter Rabbit records`. Herd: 4 rabbits, with Cinder and Dusk showing `2/14` known ancestors; rows read `New Zealand Red Red` (Breed `New Zealand Red` plus Variety `Red`). | **Right, with two known notes.** Four animals and their parent links landed; the two unmapped columns were named before Merge. The toast's `0 parent links` is the sample-purge net count already recorded in `AskKim/buffy` `audits/REGRESSION_WALK_2026-12-14.md`; not re-filed. `New Zealand Red Red` repeats because Breed and Color both carry Red; values are faithful. | — (known note already on record) |
| [`evans-shape.XPEDX`](../../fixtures/import-samples/messy-2026-12-16/evans-shape.XPEDX) | Forced into the external importer's file input: `Skipped unsupported file(s) (evans-shape.XPEDX). Save Excel sheets as CSV; export other programs' pedigrees as CSV.` `Merge 0 Animals Into This App` is disabled; workspace stays 293 sample animals. The input's `accept` list is `.csv,.tsv,.txt,.json,.zip`, so a normal file picker does not offer `.XPEDX`. | **Refused, as expected for a reader that does not ship.** No `.XPEDX` reader exists (`EVANS_XPEDX_FORMAT.md`); no data was written. The CSV conversion advice was not tested against real Evans software and claims nothing about it. | — (refusal) |
| [`calendar-defects.ics`](../../fixtures/import-samples/messy-2026-12-16/calendar-defects.ics) | Review with `Show every calendar entry`: `3 entries in calendar-defects.ics · 2 matched · 2 ready · 1 skipped` and `The date window left out 1 entry.` Three rows are listed: the folded all-day match `2026-12-20` (with `Adds 6 chores: ...`), the timed match `2026-12-22T14:30:00Z` (no chore line), and `Vet visit, hoof trim; Dec 20` on `2026-12-21` skipped with `This title is not a pairing, so there is nothing to save.` `Create 2 pairings` reports `Created 2 breeding records. 1 entry skipped.` Hub: `5 breedings`, `13 chores` (7 → 13). Breeding ledger: Tansy pair `Bred Dec 20, 2026 · Due Jan 20, 2027`; Ember Cross pair `Bred 2026-12-22T14:30:00Z · Due Unset`. | Mixed. **Right:** folded SUMMARY matched; escaped punctuation skipped with its reason; the all-day pair saved with due date and 6 chores. **Wrong:** two of the six VEVENTs are missing from every count (MESSY-3); the timed UTC event saved a timestamp, `Due Unset` and no chores (MESSY-4); the impossible date is called `date window left out` (MESSY-6). | **MESSY-3, MESSY-4, MESSY-6** |

### The defects, worst first

#### MESSY-1 — Two untagged animals with one name become one animal, and the receipt says 0 left out — Fixed in `93e65e2e6`

**Input file attached:** [`same-name-no-tag.csv`](../../fixtures/import-samples/messy-2026-12-16/same-name-no-tag.csv)
(two rows, both `Name=Echo`, blank tattoo, different inventing notes and dates).

**Old (walked at `b4c1ef55` on 2026-12-16).** The review said `Animals & Ancestors 1` and
`Merge 1 Animals Into This App`; there is no warning on the review, the toast or the receipt.
The receipt says `Came in: 2 animal rows from a 2-row file.` / `New animal added: 1.` /
`Left out: 0 rows — every row had an animal name or ear tag.` The herd has one `Echo`.

**Why it is wrong.** The second Echo is a different animal in the file; the app silently merges
it into the first and then tells the keeper every row was accounted for. That is the worst kind of
import result: one animal is lost and the count says nothing is missing. The second row's notes and
birth date are dropped as well.

**New (fixed, commit `93e65e2e6`).** `same-name-no-tag.csv` now yields two animals named `Echo`
with distinct ids: the first keeps DOB `2023-06-01` and notes `First invented Echo with no tag`, the
second keeps DOB `2023-07-02` and notes `Second invented Echo with no tag`. `resolveOrInsertAnimal`
no longer merges an untagged row by name alone when the existing animal also has no tag or
registration number; the second row becomes its own record. The preview diagnostics read 2 rows
and 2 animals read, so the receipt counts are true: `Came in: 2 animal rows from a 2-row file.`,
`Already in your herd: 0 matched existing animals.`, `New animals added: 2.`, and
`Left out: 0 rows — every row had an animal name or ear tag.` The red-first test is
`importMessyFiles.test.ts` > `MESSY-1 keeps both untagged Echo rows as two animals and counts both`;
it failed on unmodified main with `expected [ Array(1) ] to have a length of 2 but got 1` and
passes after the fix.

**Screenshots:** [`02-same-name-no-tag-review-390.png`](../state/messy-data-2026-12-16/02-same-name-no-tag-review-390.png),
[`02-same-name-no-tag-after-390.png`](../state/messy-data-2026-12-16/02-same-name-no-tag-after-390.png),
[`02-same-name-no-tag-herd-390.png`](../state/messy-data-2026-12-16/02-same-name-no-tag-herd-390.png).

#### MESSY-2 — A filename with "cat" inside "duplicate" turns Rabbit rows into Cat — Fixed in `68b4e1574`

**Input file attached:** [`duplicate-tags.csv`](../../fixtures/import-samples/messy-2026-12-16/duplicate-tags.csv)
(the rows name `New Zealand Red`; they say nothing about a cat).

**Old (walked at `b4c1ef55` on 2026-12-16).** The review said `Isolated Species Detected: Cat` and
`"Cat" isn't in your configured species yet. Review or customize gestation & terminology below—it
will be added to the top of your Home page automatically.` The duplicate-tag warning was right:
`Two animals have the ear tag DUP-7, so both were kept — check which one you meant.` After Merge,
the toast said `+1 custom species (Cat)`, Hub read `295 animals · 3 breedings` and
`2 species · 7 chores`, and Herd opened on Cat with `Toms (1)`, `Queens (1)`, and rows `Dup One`
(`DUP-7`, Queen · New Zealand Red) and `Dup Two` (`DUP-7`, Tom · New Zealand Red). The 293 sample
Rabbit records were still there.

**Why it was wrong.** The app guessed the species from the **filename**: `duplicate-tags.csv`
contains the letters `cat` inside `duplicate`. `detectSpeciesFromText` built its hint from
`fileName + rawText`, so two rabbits were filed under Cat, got Cat's sex words (Queen/Tom), did not
replace the Rabbit sample herd, and created a second species. The duplicate-tag part itself worked
as intended (both kept, warning shown), but the species guess silently corrupted every row.

**New (fixed, commit `68b4e1574`).** The universal reader parses `duplicate-tags.csv` with the
keeper's default species `Rabbit` as two kept animals: `Dup One` (`DUP-7`, Female · New Zealand
Red) and `Dup Two` (`DUP-7`, Male · New Zealand Red), both in species `Rabbit`, with the Rabbit sex
labels `Doe` and `Buck` unchanged. The review no longer detects Cat and creates no custom species.
The `DUP-7` warning is still exactly `Two animals have the ear tag DUP-7, so both were kept — check
which one you meant.` The red-first regression test is
`importMessyFiles.test.ts` > `MESSY-2 a filename containing cat does not set the species`; it
failed on the old code with `expected [ 'Cat', 'Cat' ] to deeply equal [ 'Rabbit', 'Rabbit' ]` and
passes after the fix. `detectSpeciesFromText` no longer reads the filename; the species comes from
the file's Species column or the keeper's default species choice.

**Browser check (build `68b4e157`, 390 × 844).** On the built preview (`assets/index-Chld2Cob.js`,
`commit: 68b4e157`, `dev: false`) after first-run Rabbit sample setup, `duplicate-tags.csv` through
the External Platform Importer reviewed as `Isolated Species Detected: Rabbit` with
`Sample data will be replaced: importing Rabbit will replace 327 sample Rabbit records (293 sample
animals plus 34 other sample records) with the 2 Rabbit animals from this file.` and the warning
`Two animals have the ear tag DUP-7, so both were kept — check which one you meant.` After
`Merge 2 Animals Into This App`, the toast named `2 new animals` and kept the `DUP-7` warning; the
Hub read `2 animals · 0 breedings` and `1 species · 0 chores`. Herd read `Species: Rabbit`,
`Bucks (1)`, `Does (1)`, with `Dup One` (`DUP-7`, `Doe · New Zealand Red · Active`) and `Dup Two`
(`DUP-7`, `Buck · New Zealand Red · Active`). No console errors.

**Fixed screenshots:** [`09-duplicate-tags-fixed-review-390.png`](../state/messy-data-2026-12-16/09-duplicate-tags-fixed-review-390.png),
[`10-duplicate-tags-fixed-herd-390.png`](../state/messy-data-2026-12-16/10-duplicate-tags-fixed-herd-390.png).
**Old screenshots (build `b4c1ef55`):** [`01-duplicate-tags-review-390.png`](../state/messy-data-2026-12-16/01-duplicate-tags-review-390.png),
[`01-duplicate-tags-after-390.png`](../state/messy-data-2026-12-16/01-duplicate-tags-after-390.png),
[`01-duplicate-tags-herd-390.png`](../state/messy-data-2026-12-16/01-duplicate-tags-herd-390.png).

#### MESSY-3 — Two calendar entries vanish before the review and never appear in any count — Fixed in `091aee692`

**Input file attached:** [`calendar-defects.ics`](../../fixtures/import-samples/messy-2026-12-16/calendar-defects.ics),
UIDs `cal-no-summary` (a VEVENT with `DTSTART;VALUE=DATE:20261223` and no `SUMMARY`) and
`cal-unclosed` (`SUMMARY:Bred - Firestorm x Tansy`, `DTSTART;VALUE=DATE:20261224`, and no
`END:VEVENT`).

**Old (walked at `b4c1ef55` on 2026-12-16).** The file has **six** VEVENT blocks. The review said
`3 entries in calendar-defects.ics · 2 matched · 2 ready · 1 skipped` and
`The date window left out 1 entry.` Even after ticking `Show every calendar entry`, only those
three rows existed and the one left-out count was the impossible date (MESSY-6). The no-summary and
unclosed entries were not listed, named, counted or warned about: four of six entries were accounted
for and two were simply gone.

**Why it was wrong.** An unclosed VEVENT that names a real pairing was lost without a word. A
VEVENT with no title also disappeared rather than being counted as unreadable. The review's own
promise is that a skipped entry is counted and never dropped in silence; these two were dropped
before matching, so the `Show every calendar entry` checkbox could not reveal them.

**New (fixed, commit `091aee692`).** `parseIcsEntries` in
`src/features/ics-calendar/icsReader.ts` keeps every VEVENT in file order: one with no `SUMMARY`
becomes an `untitled` entry, and an event with no `END:VEVENT` is flushed at the next
`BEGIN:VEVENT` or at the end of the file. `parseIcsEvents` still returns only titled events, so its
old contract and test are unchanged. `CalendarImportModal` turns an untitled entry into a review row
with a plain skip reason; `matchCalendarEvents` reports it as `unparsed` with
`skipKind: 'missing-title'`; `resolveCalendarImportPlan` uses the reason
`This calendar entry has no title, so there is nothing to save.` The unclosed `cal-unclosed`
entry is recovered and matched on `2026-12-24` with its 6 chores. On `calendar-defects.ics` with
the Rabbit sample herd the review at that build read
`5 entries in calendar-defects.ics · 3 matched · 3 ready · 2 skipped` and
`The date window left out 1 entry.` (the impossible date, MESSY-6, unchanged), and lists all five
in-window rows: the folded, timed and recovered unclosed pairings, the escaped-text skip, and
`Entry with no title` on `2026-12-23` skipped with
`This calendar entry has no title, so there is nothing to save.` Five in-window rows plus the one
left-out entry account for all six VEVENTs.

**Red-first test.** `calendarImportModal.render.test.tsx` >
`MESSY-3 counts an untitled entry and recovers an unclosed entry from the messy fixture` failed on
unmodified main with `expected ... to contain '5 entries in calendar-defects.ics · 3 matched · 3
ready · 2 skipped'` while the review showed `3 entries in calendar-defects.ics · 2 matched · 2
ready · 1 skipped`; `icsReader.test.ts` >
`recovers an event with no END:VEVENT before the next event or the end of the file` failed with
`expected [ 'next' ] to deeply equal [ 'unclosed-then-next', 'next' ]`. Both pass after the fix,
and no existing test was weakened or removed.

**Browser check (build `091aee69`, 390 × 844).** On the built preview (`assets/index-BxXEKRnK.js`,
`builtAt: 2026-12-16T15:30:16.125Z`, `commit: 091aee69`, `dev: false`) after first-run Rabbit sample
setup, `calendar-defects.ics` through `Review a Calendar (.ICS) File` reviewed as
`5 entries in calendar-defects.ics · 3 matched · 3 ready · 2 skipped` with
`The date window left out 1 entry.` and `Create 3 pairings`. With `Show every calendar entry`
ticked, five rows were listed: the folded `2026-12-20` match, the timed `2026-12-22T14:30:00Z`
match, `Vet visit, hoof trim; Dec 20` on `2026-12-21`, `Entry with no title` on `2026-12-23` with
`This calendar entry has no title, so there is nothing to save.`, and the recovered
`Bred - Firestorm x Tansy` on `2026-12-24` (Rabbit match, `Adds 6 chores: ...`). The skipped list
at the bottom named both `Skipped Vet visit, hoof trim; Dec 20 — This title is not a pairing, so
there is nothing to save.` and `Skipped Entry with no title — This calendar entry has no title, so
there is nothing to save.` No page errors; the two console errors were the known preview-tunnel
manifest 403 and Cloudflare beacon CSP lines.

**Later-build note (fresh main, 2026-12-16).** The `5 entries in calendar-defects.ics · 3 matched ·
3 ready · 2 skipped` and `The date window left out 1 entry.` figures in the fix and browser-check
paragraphs above were recorded at commit `091aee692` / build `091aee69`, before MESSY-6 was fixed
in `f126c708f`. On fresh main the review reads
`6 entries in calendar-defects.ics · 3 matched · 3 ready · 3 skipped` and
`The date window left out no entries.`, lists `2026-12-32` as a skipped row with the reason
`This calendar entry has a date that could not be read, so there is nothing to save.`, and
`Create 3 pairings` reports `Created 3 breeding records. 3 entries skipped.` See the MESSY-6
section below and [`../state/messy-1-4-6-fresh-eyes-2026-12-16.md`](../state/messy-1-4-6-fresh-eyes-2026-12-16.md).

**Fixed screenshots:**
[`messy-3-review-counts-390.png`](../state/messy-3-calendar-entries-2026-12-16/messy-3-review-counts-390.png),
[`messy-3-review-skipped-390.png`](../state/messy-3-calendar-entries-2026-12-16/messy-3-review-skipped-390.png),
[`messy-3-review-counts-1280.png`](../state/messy-3-calendar-entries-2026-12-16/messy-3-review-counts-1280.png).
**Old screenshots (build `b4c1ef55`):** [`08-calendar-defects-review-390.png`](../state/messy-data-2026-12-16/08-calendar-defects-review-390.png),
[`08-calendar-defects-show-all-390.png`](../state/messy-data-2026-12-16/08-calendar-defects-show-all-390.png).

#### MESSY-4 — A timed UTC calendar entry saves its timestamp as the bred date and loses the due date and chores — Fixed in `7a9b9cde9`

**Input file attached:** [`calendar-defects.ics`](../../fixtures/import-samples/messy-2026-12-16/calendar-defects.ics),
UID `cal-timed-match`, `SUMMARY:Bred - Firestorm x Ember Cross`,
`DTSTART:20261222T143000Z`.

**What the keeper sees.** The row is matched, dated `2026-12-22T14:30:00Z`, and has no
`Adds ... chores` line (the all-day row above it has `Adds 6 chores: ...`). After
`Create 2 pairings`, the dialog says `Created 2 breeding records. 1 entry skipped.` The Hub goes
from 7 chores to 13 chores (only the six from the all-day row), and the Breeding ledger reads
`Copper Creek Rabbitry Ember Cross × Copper Creek Firestorm · Bred · COI 25.00%` /
`Bred 2026-12-22T14:30:00Z · Due Unset`.

**Why it is wrong.** The calendar entry is a real pairing on 22 December 2026, but the app keeps
the whole timestamp as the bred date. With a date-time in the bred date, the due date cannot be
worked out, so the pairing shows `Due Unset` and none of its six reminders are scheduled. The
keeper loses the due date and every chore the import exists to create.

**New (fixed, commit `7a9b9cde9`).** A timed entry now saves the keeper's calendar day as the bred
 date, never the whole timestamp: a zoned date-time such as `20261222T143000Z` is read in the
 keeper's own timezone (the same local-day rule `todayDateIso()` already uses), a floating
 date-time keeps its written day, and an all-day entry is unchanged. `calendarImportDayIso` in
 `src/domain/calendarImportMatching.ts` performs that conversion for the review row and the window
 check, and `resolveCalendarImportPlan` in `src/domain/calendarImportApply.ts` converts the row
 date again before computing a bred or due date. On `calendar-defects.ics` with the Rabbit sample
 herd, the timed row now reads `Bred - Firestorm x Ember Cross` on `2026-12-22` with
 `Adds 6 chores: ...` (Jan 5 through Mar 5, 2027). After `Create 3 pairings` (MESSY-3 also fixed),
 the Hub reads `6 breedings` and `25 chores` (7 + 18), the ledger reads
 `Copper Creek Rabbitry Ember Cross × Copper Creek Firestorm` / `Bred Dec 22, 2026 · Due Jan 22,
 2027`, and Tasks lists all six Ember Cross chores. The red-first test is
 `src/domain/__tests__/calendarImportMessy4.test.ts`; it failed on unmodified main with
 `expected '2026-12-22T14:30:00Z' to be '2026-12-22'` and passes after the fix. MESSY-6 was
 untouched by this fix and was later fixed in `f126c708f` (see the MESSY-6 section below).

**Later-build note (fresh main, 2026-12-16).** On fresh main the same review reads
`6 entries in calendar-defects.ics · 3 matched · 3 ready · 3 skipped` and
`The date window left out no entries.`, and `Create 3 pairings` reports
`Created 3 breeding records. 3 entries skipped.` Older builds recorded
`5 entries in calendar-defects.ics · 3 matched · 3 ready · 2 skipped` and
`Created 3 breeding records. 2 entries skipped.` The timed row `2026-12-22` with six chores,
the ledger `Bred Dec 22, 2026 · Due Jan 22, 2027`, and Hub `6 breedings` / `25 chores` match
this fix; see [`../state/messy-1-4-6-fresh-eyes-2026-12-16.md`](../state/messy-1-4-6-fresh-eyes-2026-12-16.md).

**Old screenshots:** [`08-calendar-defects-review-390.png`](../state/messy-data-2026-12-16/08-calendar-defects-review-390.png),
[`08-calendar-defects-after-create-390.png`](../state/messy-data-2026-12-16/08-calendar-defects-after-create-390.png),
[`08-calendar-defects-breeding-390.png`](../state/messy-data-2026-12-16/08-calendar-defects-breeding-390.png).
**Fixed screenshots:**
[`messy-4-review-390.png`](../state/messy-4-timed-calendar-entry-2026-12-16/messy-4-review-390.png),
[`messy-4-ledger-390.png`](../state/messy-4-timed-calendar-entry-2026-12-16/messy-4-ledger-390.png),
[`messy-4-chores-390.png`](../state/messy-4-timed-calendar-entry-2026-12-16/messy-4-chores-390.png).

#### MESSY-5 — A number in the Sex cell silently becomes Unknown — Fixed in `8d7e279a4`

**Input file attached:** [`number-as-word.csv`](../../fixtures/import-samples/messy-2026-12-16/number-as-word.csv)
(`Sex` = `3`).

**Old (walked at `b4c1ef55` on 2026-12-16).** All 5 columns map; no warning appears before or after Merge.
The receipt says `Came in: 1 animal row from a 1-row file.` / `New animal added: 1.` /
`Left out: 0 rows`. Herd shows `Number Sex` / `NUM-1` / `Unknown · New Zealand Red · Active`; the
filters show `Bucks (0)` and `Does (0)`.

**Why it is wrong.** A number where a sex word belongs is not a sex the app can read, but it
stores a different value (`Unknown`) without telling the keeper. A keeper can miss that the sex
was guessed away, which matters for breeding pickers and sex-filtered lists.

**Decision (Bea, 2026-12-16 11:02): Option A chosen.** Keep the row and save the unreadable Sex
value as `Unknown`, the same way the importer already handles a bad weight or a bad date. Do not
drop the animal and do not refuse the file. Show one warning sentence on the review screen and in
the toast after import: `In "<file>", 1 sex value could not be read and was saved as Unknown.`
Use the real file name and the real count (singular `1 sex value ... was`; plural `N sex values ...
were`). The receipt does not change. No new screen.

**New (fixed, commit `8d7e279a4`).** `csvPedigreeImporter.ts` counts each non-empty Sex cell that
`normalizeSexLoose` cannot read (blank cells and an explicit `Unknown` stay quiet), keeps the
animal with sex `Unknown`, and pushes one file warning after the row loop. The warning appears on
the review screen and is appended to the toast by the existing warning path. For
`number-as-word.csv` it reads exactly
`In "number-as-word.csv", 1 sex value could not be read and was saved as Unknown.`
The receipt is unchanged: `Came in: 1 animal row from a 1-row file.` / `New animal added: 1.` /
`Left out: 0 rows — every row had an animal name or ear tag.` The red-first tests in
`csvImportMessyFiles.test.ts` failed on unmodified main (2 failed | 18 passed) and pass after the
fix (20/20; 73/73 across 6 focused test files). Browser walk at 390 × 844 and 1280 × 900 on build
`8d7e279a` showed the review sentence and the toast sentence; screenshots:
[`390-review.png`](../state/messy-5-sex-warning-2026-12-16/390-review.png),
[`1280-review.png`](../state/messy-5-sex-warning-2026-12-16/1280-review.png),
[`390-toast.png`](../state/messy-5-sex-warning-2026-12-16/390-toast.png),
[`1280-toast.png`](../state/messy-5-sex-warning-2026-12-16/1280-toast.png).

**Old screenshots:** [`05-number-as-word-review-390.png`](../state/messy-data-2026-12-16/05-number-as-word-review-390.png),
[`05-number-as-word-after-390.png`](../state/messy-data-2026-12-16/05-number-as-word-after-390.png),
[`05-number-as-word-herd-390.png`](../state/messy-data-2026-12-16/05-number-as-word-herd-390.png).

#### MESSY-6 — An impossible calendar date is called "date window left out" — Fixed in `f126c708f`

**Input file attached:** [`calendar-defects.ics`](../../fixtures/import-samples/messy-2026-12-16/calendar-defects.ics),
UID `cal-bad-date`, `SUMMARY:Bred - Firestorm x Tansy`,
`DTSTART;VALUE=DATE:20261232` (32 December 2026 is not a real date).

**Old (walked at `b4c1ef55` on 2026-12-16).** The dialog said `The date window left out 1 entry.` and never listed that
row. The shown date window is `2026-08-16` to `2027-03-16`, which includes all of December 2026,
so widening the window will not bring the row back.

**Why it is wrong.** The entry is not outside the date window; its date is impossible. The count
is at least honest that one entry was left out, but it names the wrong reason, so a keeper who
widens the dates sees nothing change and gets no clue that the date itself could not be read. Low
severity compared with the silent drops above because nothing was written.

**New (fixed, commit `f126c708f`, after `93e65e2e6`).** Commit `93e65e2e6` first stopped
calling the impossible date left out by the date window, but it still dropped the row and said
`It was left out.` An unreadable date is now a skipped row with the plain reason
`This calendar entry has a date that could not be read, so there is nothing to save.` It is listed
in the review and the skipped list, and it is not counted as left out by the date window; real
out-of-window entries still count. `matchCalendarEvents` and `resolveCalendarImportPlan` in
`src/domain/calendarImportMatching.ts` and `src/domain/calendarImportApply.ts` carry
`skipKind: 'unreadable-date'` and the shared reason, `countCalendarImportEventsLeftOut` excludes
unreadable dates, and `CalendarImportModal` counts the skip kind. On `calendar-defects.ics` with
the Rabbit sample herd the review now reads
`6 entries in calendar-defects.ics · 3 matched · 3 ready · 3 skipped` and
`The date window left out no entries.`, and the skipped list names
`Skipped Bred - Firestorm x Tansy — This calendar entry has a date that could not be read, so there
is nothing to save.` Red-first tests
`src/domain/__tests__/calendarImportMessy6.test.ts` and
`src/components/__tests__/calendarImportMessy6.render.test.tsx` failed on unmodified main (the
review still showed `5 entries ... 2 skipped` and `The date window left out 1 entry.`, and the
left-out count was 2 instead of 1) and pass after the fix. Existing MESSY-3 counts and the
`93e65e2e6` MESSY-6 modal test in `calendarImportModal.render.test.tsx` were updated to the fixed
review behaviour; no test was deleted or weakened. The MESSY-4 timed entry remains `2026-12-22`
with its six chores. State page:
[`../state/messy-6-impossible-calendar-date-2026-12-16.md`](../state/messy-6-impossible-calendar-date-2026-12-16.md).
Browser check on the fixed build at 390 × 844 and 1280 × 900 showed the counts, the
`2026-12-32` row with its reason, and the skipped list; screenshots:
[`messy-6-review-counts-390.png`](../state/messy-6-impossible-calendar-date-2026-12-16/messy-6-review-counts-390.png),
[`messy-6-bad-date-row-390.png`](../state/messy-6-impossible-calendar-date-2026-12-16/messy-6-bad-date-row-390.png),
[`messy-6-skipped-list-390.png`](../state/messy-6-impossible-calendar-date-2026-12-16/messy-6-skipped-list-390.png),
[`messy-6-review-counts-1280.png`](../state/messy-6-impossible-calendar-date-2026-12-16/messy-6-review-counts-1280.png).

**Fresh-main check (2026-12-16).** The same `6 entries in calendar-defects.ics · 3 matched · 3
ready · 3 skipped`, `The date window left out no entries.`, `2026-12-32` skipped row and reason,
and `Created 3 breeding records. 3 entries skipped.` were seen at 390 × 844 and 1280 × 900 in
[`../state/messy-1-4-6-fresh-eyes-2026-12-16.md`](../state/messy-1-4-6-fresh-eyes-2026-12-16.md).

### Wording notes that are already on record (not re-filed)

- `blank-name.csv` shows `1 rows named no animal and were skipped.` The grammar is already visible
  in [`walk-rows-2-and-4-at-tip-2026-12-15.md`](../state/walk-rows-2-and-4-at-tip-2026-12-15.md)
  (preview warnings, line 2). The data result (tag fallback, skip count) is right.
- `everbreed-shape.csv` shows `4 new animals (0 parent links)` after `Removed 327 ... starter
  Rabbit records`. That net-count behaviour is already recorded in
  [`audits/REGRESSION_WALK_2026-12-14.md`](https://github.com/AskKim/buffy/blob/main/audits/REGRESSION_WALK_2026-12-14.md) under "The sample-data import
  path counts net parent links". The four parent links did land (preview shows `4 parent links`;
  Cinder and Dusk show `2/14` known ancestors in Herd).
- The `Everbreed` row displays `New Zealand Red Red` because the invented sample has both
  `Breed=New Zealand Red` and `Color=Red`, which maps to variety `Red`. Both values are kept; this
  is a wording observation, not a data defect.

### What this pass does not prove

- That the app reads a real Evans or Everbreed export. It does not: no `.XPEDX` reader ships, and
  the Everbreed file is our invented header shape.
- A real phone's file picker, Downloads folder, on-screen keyboard, or real Android/iPhone
  calendar export. The browser runs Chromium at 390 × 844.
- Editing column mappings by hand after the review appears.
- Every calendar client's `.ics` encoding; only the six invented defects in the fixture.
- Any fix for MESSY-1 to MESSY-6. No code, copy, gate, ceiling or budget was changed by this job.

### Screenshots (all 390 × 844, live preview `b4c1ef55`)

All files are in [`docs/agent/state/messy-data-2026-12-16/`](../state/messy-data-2026-12-16/).

- Fresh Rabbit sample herd home: [`00-sample-herd-home-390.png`](../state/messy-data-2026-12-16/00-sample-herd-home-390.png)
- `duplicate-tags.csv`: [`01-duplicate-tags-review-390.png`](../state/messy-data-2026-12-16/01-duplicate-tags-review-390.png),
  [`01-duplicate-tags-after-390.png`](../state/messy-data-2026-12-16/01-duplicate-tags-after-390.png),
  [`01-duplicate-tags-herd-390.png`](../state/messy-data-2026-12-16/01-duplicate-tags-herd-390.png)
- `same-name-no-tag.csv`: [`02-same-name-no-tag-review-390.png`](../state/messy-data-2026-12-16/02-same-name-no-tag-review-390.png),
  [`02-same-name-no-tag-after-390.png`](../state/messy-data-2026-12-16/02-same-name-no-tag-after-390.png),
  [`02-same-name-no-tag-herd-390.png`](../state/messy-data-2026-12-16/02-same-name-no-tag-herd-390.png)
- `blank-name.csv`: [`03-blank-name-review-390.png`](../state/messy-data-2026-12-16/03-blank-name-review-390.png),
  [`03-blank-name-after-390.png`](../state/messy-data-2026-12-16/03-blank-name-after-390.png),
  [`03-blank-name-herd-390.png`](../state/messy-data-2026-12-16/03-blank-name-herd-390.png)
- `mixed-dates.csv`: [`04-mixed-dates-review-390.png`](../state/messy-data-2026-12-16/04-mixed-dates-review-390.png),
  [`04-mixed-dates-after-390.png`](../state/messy-data-2026-12-16/04-mixed-dates-after-390.png),
  [`04-mixed-dates-herd-390.png`](../state/messy-data-2026-12-16/04-mixed-dates-herd-390.png),
  [`04-mixed-dates-date-one-390.png`](../state/messy-data-2026-12-16/04-mixed-dates-date-one-390.png),
  [`04-mixed-dates-date-two-390.png`](../state/messy-data-2026-12-16/04-mixed-dates-date-two-390.png),
  [`04-mixed-dates-date-three-390.png`](../state/messy-data-2026-12-16/04-mixed-dates-date-three-390.png)
- `number-as-word.csv`: [`05-number-as-word-review-390.png`](../state/messy-data-2026-12-16/05-number-as-word-review-390.png),
  [`05-number-as-word-after-390.png`](../state/messy-data-2026-12-16/05-number-as-word-after-390.png),
  [`05-number-as-word-herd-390.png`](../state/messy-data-2026-12-16/05-number-as-word-herd-390.png)
- `everbreed-shape.csv`: [`06-everbreed-shape-review-390.png`](../state/messy-data-2026-12-16/06-everbreed-shape-review-390.png),
  [`06-everbreed-shape-after-390.png`](../state/messy-data-2026-12-16/06-everbreed-shape-after-390.png),
  [`06-everbreed-shape-herd-390.png`](../state/messy-data-2026-12-16/06-everbreed-shape-herd-390.png)
- `evans-shape.XPEDX`: [`07-evans-shape-full-390.png`](../state/messy-data-2026-12-16/07-evans-shape-full-390.png),
  [`07-evans-shape-review-390.png`](../state/messy-data-2026-12-16/07-evans-shape-review-390.png)
- `calendar-defects.ics`: [`08-calendar-defects-review-390.png`](../state/messy-data-2026-12-16/08-calendar-defects-review-390.png),
  [`08-calendar-defects-show-all-390.png`](../state/messy-data-2026-12-16/08-calendar-defects-show-all-390.png),
  [`08-calendar-defects-after-create-390.png`](../state/messy-data-2026-12-16/08-calendar-defects-after-create-390.png),
  [`08-calendar-defects-breeding-390.png`](../state/messy-data-2026-12-16/08-calendar-defects-breeding-390.png)

### Next job it revealed

Fix MESSY-1 and MESSY-2 first, each with a failing check before the fix: an untagged same-name
collision must keep both animals or refuse with a clear count, and species detection must not read
`cat` out of an ordinary filename. Then the calendar reader: unclosed/no-summary VEVENTs must be
counted or named (MESSY-3), timed `DTSTART` must use its calendar day for bred/due dates and chores
(MESSY-4), and an impossible date must be named as unreadable (MESSY-6). MESSY-5 needs a decision
on whether a bad sex value is refused or warned-and-`Unknown`.

## PART 2 — FOR AI / DEVELOPERS

### Method and scope

Playwright in the cloud browser against the live Pages preview, `390 × 844`. Each file used a
fresh browser context: `https://askkim.github.io/A3-5/` first-run onboarding (`input[autocomplete=
"organization"]` = `Messy Data Walk`; Continue twice; `input[name="getting-started-mode"][value=
"sample"]`; `Finish setup`), then `/import-export/`. Spreadsheet files went through
`#external-platform-importer input[type=file]` (the last file input, `accept=".csv,.tsv,.txt,.json,
.zip"`), then the real `Merge N Animals Into This App` button. The calendar file went through
`Review a Calendar (.ICS) File` and `#calendar-import-file`. Text was read from the live DOM;
screenshots were saved under `docs/agent/state/messy-data-2026-12-16/`. No page errors occurred on
the recorded runs. No app code, tests, copy, ceilings or budgets were changed.

### Fixtures

All eight files and their labels are in
[`docs/fixtures/import-samples/messy-2026-12-16/`](../../fixtures/import-samples/messy-2026-12-16/README.md);
the parent [`docs/fixtures/import-samples/README.md`](../../fixtures/import-samples/README.md) lists
the folder so `npm run verify:fixtures` sees its origin label. They are invented; the
Evans-shape and Everbreed-shape files are copies of our invented samples, not vendor exports.
`calendar-defects.ics` contains six VEVENTs: folded match (`cal-folded-match`), timed UTC match
(`cal-timed-match`), escaped non-pairing (`cal-escaped-text`), impossible date (`cal-bad-date`),
no SUMMARY (`cal-no-summary`), and unclosed (`cal-unclosed`).

### Code paths observed (no fixes made here)

| Defect | Input evidence | Why it happens | Where |
| --- | --- | --- | --- |
| MESSY-1 (fixed in `93e65e2e6`) | `same-name-no-tag.csv` rows 2–3 | Old: `resolveOrInsertAnimal` built `lookupCandidates` from `[meta.tattoo, meta.registrationNumber, meta.name]` and registered `meta.name`; the second untagged `Echo` hit the name lookup and merged because `tagTokens` was empty. Fixed: when neither the incoming row nor the existing animal has a tag or registration number, a name lookup is skipped and the row becomes its own animal with its own deterministic id. The preview now reads 2 rows and 2 animals, so the receipt counts 2 read, 2 added and 0 left out. | `src/domain/importers/pedigreeImportEngine.ts` (`resolveOrInsertAnimal`, `registerToken`); `src/domain/importers/csvPedigreeImporter.ts` (`rowsNamedNobody` count) |
| MESSY-2 (fixed in `68b4e1574`) | `duplicate-tags.csv` filename | `detectSpeciesFromText` formed `combined = fileName + rawText.slice(0, 2500)` in lowercase and looped `PREDEFINED_SPECIES_PRESETS` with `combined.includes(preset.name.toLowerCase())` **before** the Rabbit-breed regex and the `fallbackSpeciesName`. `Cat` is a preset; `duplicate-tags.csv` contains the substring `cat` inside `duplicate`. The CSV has no Species column, so `ensureSpecies` fell into this function; the detected `Cat` became the species for both rows. Fixed by ignoring the filename in `detectSpeciesFromText` (`_fileName` is accepted for callers but never read), so the keeper's `Rabbit` default is used and `Cat` is not created. | `src/domain/importers/pedigreeImportEngine.ts` (`detectSpeciesFromText`, `ensureSpecies`); `src/domain/models/speciesPresets.ts` (`PREDEFINED_SPECIES_PRESETS`) |
| MESSY-3 (fixed in `091aee692`) | `calendar-defects.ics` UIDs `cal-no-summary`, `cal-unclosed` | Old: `parseIcsEvents` only pushed an event inside `flush()` when `title` was non-empty, and only called `flush()` on `END:VEVENT`. No SUMMARY meant no push; no `END:VEVENT` meant the event was never flushed at EOF. The dialog built its rows from `parseIcsEvents`, so those entries were not in `sourceEvents`, were absent from `rows.length`/`leftOutCount`, and `Show every calendar entry` had nothing to show for them. Fixed: `parseIcsEntries` keeps untitled VEVENTs as `untitled` entries and flushes an unclosed VEVENT at the next `BEGIN:VEVENT` or end of file; the modal maps an untitled entry to a skipped row with `skipReason`, `matchCalendarEvents` gives it `skipKind: 'missing-title'`, and `resolveCalendarImportPlan` uses `This calendar entry has no title, so there is nothing to save.` `parseIcsEvents` still returns only titled events. | `src/features/ics-calendar/icsReader.ts` (`parseIcsEntries`, `parseIcsEvents`, `flush`); `src/domain/calendarImportMatching.ts` (`matchCalendarEvents`, `CalendarImportEventInput.skipReason`); `src/domain/calendarImportApply.ts` (`resolveCalendarImportPlan`); `src/components/CalendarImportModal.tsx` (`eventsFromIcs`, `rows`, `leftOutCount`, `rowLabel`) |
| MESSY-4 (fixed in `7a9b9cde9`) | `calendar-defects.ics` UID `cal-timed-match`, `DTSTART:20261222T143000Z` | Old: `normalizeIcsDate` returned `startIso = 2026-12-22T14:30:00Z`, and `matchCalendarEvents` passed the timestamp to `resolveCalendarImportPlan`; `bredDateIso` became the timestamp and `addDaysIso` returned `''`, so the due date and all chores were lost. Fixed: `calendarImportDayIso` reads a zoned date-time in the keeper's own timezone and keeps a floating date-time's written day; `matchCalendarEvents` stores that day and `resolveCalendarImportPlan` uses it for `entryDateIso`, `bredDateIso` (including `Due` entries worked back) and the generated chore dates, giving due date `2027-01-22` and 6 chores. | `src/features/ics-calendar/icsReader.ts` (`normalizeIcsDate`); `src/domain/calendarImportMatching.ts` (`calendarImportDayIso`, `isCalendarImportDateInWindow`, `matchCalendarEvents`); `src/domain/calendarImportApply.ts` (`resolveCalendarImportPlan`); `src/domain/models/helpers.ts` (`addDaysIso`); `src/components/CalendarImportModal.tsx` (`taskPlans`); `src/domain/taskMaster.ts` (`generateCascadedTasksForBreeding`) |
| MESSY-5 (fixed in `8d7e279a4`) | `number-as-word.csv` `Sex=3` | Old: the CSV importer passes the raw sex cell through `normalizeSexLoose`; its male/female regexes do not match `3`, so it returns the `Unknown` fallback, and the CSV warning path had no branch for an unrecognised sex string. Fixed: `csvPedigreeImporter.ts` counts non-empty Sex cells that normalize to `Unknown` (except an explicit `Unknown`), keeps the animal as `Unknown`, and pushes `In "<file>", 1 sex value could not be read and was saved as Unknown.` (plural `N sex values ... were`); review and toast show the sentence; receipt unchanged. | `src/domain/importers/csvPedigreeImporter.ts` (row sex read / warnings); `src/domain/importers/pedigreeImportEngine.ts` (`normalizeSexLoose`) |
| MESSY-6 (fixed in `f126c708f`) | `calendar-defects.ics` UID `cal-bad-date`, `DTSTART;VALUE=DATE:20261232` | Old: `normalizeIcsDate` returned `2026-12-32`, `isCalendarImportDateInWindow` rejected it, and the dialog called it `The date window left out 1 entry.` Commit `93e65e2e6` stopped calling it outside the window but still dropped the row; final fix `f126c708f`: `isCalendarImportDateUnreadable` classifies a non-empty impossible date, `countCalendarImportEventsLeftOut` excludes it, `matchCalendarEvents` keeps it as `status: 'unparsed'` with `skipKind: 'unreadable-date'`, `resolveCalendarImportPlan` skips it with `This calendar entry has a date that could not be read, so there is nothing to save.`, and the dialog lists it as a skipped row. | `src/features/ics-calendar/icsReader.ts` (`normalizeIcsDate`); `src/domain/calendarImportMatching.ts` (`parseIsoDateParts`, `calendarImportDayIso`, `isCalendarImportDateUnreadable`, `CALENDAR_IMPORT_UNREADABLE_DATE_REASON`, `countCalendarImportEventsLeftOut`, `matchCalendarEvents`); `src/domain/calendarImportApply.ts` (`resolveCalendarImportPlan`); `src/components/CalendarImportModal.tsx` (`leftOutMessage`, `counts.unreadableDate`) |

### Existing coverage checked, not repeated as new defects

- [`CSV_IMPORT_EDGE_CASES.md`](./CSV_IMPORT_EDGE_CASES.md): duplicate tags kept with warning;
  ambiguous dates read month-first with a file warning; blank rows counted (IMP-623); tag-only row
  named after its tag (IMP-625). Our duplicate-tag, mixed-date and blank-name results match those
  checks aside from the new defects above.
- [`walk-rows-2-and-4-at-tip-2026-12-15.md`](../state/walk-rows-2-and-4-at-tip-2026-12-15.md):
  already records the exact `1 rows named no animal and were skipped.` wording.
- [`audits/REGRESSION_WALK_2026-12-14.md`](https://github.com/AskKim/buffy/blob/main/audits/REGRESSION_WALK_2026-12-14.md): already records that a
  Rabbit-sample-herd import reports `0 parent links` in the toast because
  `countPlatformImportGained` runs after the sample purge, while the imported animals carry their
  links. Our Everbreed run shows `4 parent links` in the preview and `2/14` known ancestors on
  Cinder/Dusk, matching that note.
- [`EVANS_XPEDX_FORMAT.md`](./EVANS_XPEDX_FORMAT.md): states no `.XPEDX` reader ships; the refusal
  is expected. The importer's advice to export another program's pedigrees as CSV was not verified
  against real Evans software.
- [`open-filter-and-calendar-picker-2026-12-16.md`](../state/open-filter-and-calendar-picker-2026-12-16.md)
  and [`calendar-date-window-2026-12-15.md`](../state/calendar-date-window-2026-12-15.md): the
  date-window day-part acceptance for ISO date-times is already fixed and recorded. MESSY-4 is the
  next step after that window: the timed entry is now accepted and matched, then saved with a raw
  timestamp and no due date.
- [`KEEPER_WALK_IMPORT_EXPORT_FLOWS_2026-12-14.md`](./KEEPER_WALK_IMPORT_EXPORT_FLOWS_2026-12-14.md)
  and [`KEEPER_WALK_CALENDAR_AND_IMPORT_2026-12-14.md`](./KEEPER_WALK_CALENDAR_AND_IMPORT_2026-12-14.md)
  cover the hub/calendar flows and focus behaviour; no focus or tab-order issue was re-reported
  here.

### Checks and files

- Fixtures: `npm run verify:fixtures` (PASS, 4 samples) before commit `004f0e505`.
- This job touched only docs, fixtures and screenshots: this page, the `docs/README.md` row,
  `docs/agent/state/IDLE_WORK.md` (now `AskKim/buffy` `agent/IDLE_WORK_SHAPES.md`) job 9 done line, one `bo` wire entry in
  `docs/agent/team/wire/bo.md` with its generated `INDEX.md`, the fixture folder and the 28
  screenshots. No `src/` file, test, prompt, scorecard, deploy file, budget, ceiling, keep-off list
  or `AskKim/Pedigree` file was changed.
- Build and wire checks are recorded in the final handoff for this branch.
