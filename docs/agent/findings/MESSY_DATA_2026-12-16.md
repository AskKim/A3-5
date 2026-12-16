SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# Messy data in, clean data out — 2026-12-16

**Last-Edited Timestamp:** 2026-12-16

## PART 1 — FOR HUMANS

This is the look-and-record walk for idle-work job 9. It began as a report only: no app code and
no copy was changed by the walk. **MESSY-1 is now fixed** in commit `503c905a4` (2026-12-16), with
old and new recorded below; MESSY-2 to MESSY-6 remain recorded defects with no fix yet.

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
[`REGRESSION_WALK_2026-12-14.md`](../REGRESSION_WALK_2026-12-14.md),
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
| [`same-name-no-tag.csv`](../../fixtures/import-samples/messy-2026-12-16/same-name-no-tag.csv) | **Before fix (`b4c1ef55`):** Review: `Animals & Ancestors 1`, `Merge 1 Animals Into This App`, no warning. Receipt: `Came in: 2 animal rows from a 2-row file.` / `New animal added: 1.` / `Left out: 0 rows — every row had an animal name or ear tag.` Herd: `Active (1)`, one `Echo`. **After fix (`503c905a4`, tests only; preview still old):** two animals named `Echo` arrive with their own ids, notes and dates; warning and receipt say `Two rows shared the name Echo with no ear tag, so both were kept.`; receipt says `New animals added: 2.` and `Left out: 0 rows — every row had an animal name or ear tag.` | **Was wrong (MESSY-1); fixed in `503c905a4`.** Two different untagged Echo rows are no longer merged in silence, and the receipt now tells the truth. | **MESSY-1 — fixed in `503c905a4`** |
| [`blank-name.csv`](../../fixtures/import-samples/messy-2026-12-16/blank-name.csv) | Review warning: `In "blank-name.csv", 1 rows named no animal and were skipped.` Receipt: `Came in: 1 animal row from a 2-row file.` / `New animal added: 1.` / `Left out: 1 row — no animal name or ear tag, so it was skipped.` Herd: `BLANK-1` (named after its tag), Doe. | **Right data.** Tag-only row named after its tag; blank row skipped and counted. The `1 rows` wording is already recorded in `walk-rows-2-and-4-at-tip-2026-12-15.md`; not re-filed. | — (wording note already on record) |
| [`mixed-dates.csv`](../../fixtures/import-samples/messy-2026-12-16/mixed-dates.csv) | Warning: `In "mixed-dates.csv", 2 birth dates could be day or month first and were read month first.` Herd has 3 animals. Profiles: `Date One` `12/03/2024` → `DOB Dec 3, 2024`; `Date Two` `2024-03-12` → `DOB Mar 12, 2024`; `Date Three` `3/12/24` → `DOB Mar 12, 2024`. | **Right with warning.** The ambiguous dates were read month-first and the file warning says so; no silent guess. | — |
| [`number-as-word.csv`](../../fixtures/import-samples/messy-2026-12-16/number-as-word.csv) | Review: all 5 columns mapped, no warning. Receipt: `New animal added: 1.` Herd: `Number Sex` / `NUM-1` / `Unknown · New Zealand Red · Active`; `Bucks (0)`, `Does (0)`. | **Wrong.** The Sex cell `3` was stored as `Unknown` with no warning or refusal. | **MESSY-5** |
| [`everbreed-shape.csv`](../../fixtures/import-samples/messy-2026-12-16/everbreed-shape.csv) | Review: `Animals & Ancestors 4`, `4 parent links`, `We matched 9 of 11 columns — map the remaining 2`, `Not imported: Rabbit ID, Date Acquired.` Receipt: `Came in: 4 animal rows from a 4-row file.` / `New animals added: 4.` / `Left out: 0 rows`. Toast says `4 new animals (0 parent links)` and `Removed 327 ... starter Rabbit records`. Herd: 4 rabbits, with Cinder and Dusk showing `2/14` known ancestors; rows read `New Zealand Red Red` (Breed `New Zealand Red` plus Variety `Red`). | **Right, with two known notes.** Four animals and their parent links landed; the two unmapped columns were named before Merge. The toast's `0 parent links` is the sample-purge net count already recorded in `REGRESSION_WALK_2026-12-14.md`; not re-filed. `New Zealand Red Red` repeats because Breed and Color both carry Red; values are faithful. | — (known note already on record) |
| [`evans-shape.XPEDX`](../../fixtures/import-samples/messy-2026-12-16/evans-shape.XPEDX) | Forced into the external importer's file input: `Skipped unsupported file(s) (evans-shape.XPEDX). Save Excel sheets as CSV; export other programs' pedigrees as CSV.` `Merge 0 Animals Into This App` is disabled; workspace stays 293 sample animals. The input's `accept` list is `.csv,.tsv,.txt,.json,.zip`, so a normal file picker does not offer `.XPEDX`. | **Refused, as expected for a reader that does not ship.** No `.XPEDX` reader exists (`EVANS_XPEDX_FORMAT.md`); no data was written. The CSV conversion advice was not tested against real Evans software and claims nothing about it. | — (refusal) |
| [`calendar-defects.ics`](../../fixtures/import-samples/messy-2026-12-16/calendar-defects.ics) | Review with `Show every calendar entry`: `3 entries in calendar-defects.ics · 2 matched · 2 ready · 1 skipped` and `The date window left out 1 entry.` Three rows are listed: the folded all-day match `2026-12-20` (with `Adds 6 chores: ...`), the timed match `2026-12-22T14:30:00Z` (no chore line), and `Vet visit, hoof trim; Dec 20` on `2026-12-21` skipped with `This title is not a pairing, so there is nothing to save.` `Create 2 pairings` reports `Created 2 breeding records. 1 entry skipped.` Hub: `5 breedings`, `13 chores` (7 → 13). Breeding ledger: Tansy pair `Bred Dec 20, 2026 · Due Jan 20, 2027`; Ember Cross pair `Bred 2026-12-22T14:30:00Z · Due Unset`. | Mixed. **Right:** folded SUMMARY matched; escaped punctuation skipped with its reason; the all-day pair saved with due date and 6 chores. **Wrong:** two of the six VEVENTs are missing from every count (MESSY-3); the timed UTC event saved a timestamp, `Due Unset` and no chores (MESSY-4); the impossible date is called `date window left out` (MESSY-6). | **MESSY-3, MESSY-4, MESSY-6** |

### The defects, worst first

#### MESSY-1 — Two untagged animals with one name become one animal, and the receipt says 0 left out

**Input file attached:** [`same-name-no-tag.csv`](../../fixtures/import-samples/messy-2026-12-16/same-name-no-tag.csv)
(two rows, both `Name=Echo`, blank tattoo, different inventing notes and dates).

**What the keeper sees.** The review says `Animals & Ancestors 1` and
`Merge 1 Animals Into This App`; there is no warning on the review, the toast or the receipt.
The receipt says `Came in: 2 animal rows from a 2-row file.` / `New animal added: 1.` /
`Left out: 0 rows — every row had an animal name or ear tag.` The herd has one `Echo`.

**Why it is wrong.** The second Echo is a different animal in the file; the app silently merges
it into the first and then tells the keeper every row was accounted for. That is the worst kind of
import result: one animal is lost and the count says nothing is missing. The second row's notes and
birth date are dropped as well.

**Fixed 2026-12-16 in commit `503c905a4`.** A name alone is no longer an identity between two
untagged rows in one import. Both Echo rows get their own animal ids and keep their own notes and
birth dates. The review warning and the receipt both say
`Two rows shared the name Echo with no ear tag, so both were kept.` The receipt now reads
`Came in: 2 animal rows from a 2-row file.` / `New animals added: 2.` / the shared-name line /
`Left out: 0 rows — every row had an animal name or ear tag.` Rows that share a real ear tag are
unchanged: the `DUP-7` shared-tag warning and both animals still behave as recorded under MESSY-2.

**Red-first test:** `src/domain/__tests__/messyDataSameNameNoTag.test.ts` reads the exact fixture
`same-name-no-tag.csv`. On the old code it failed with
`AssertionError: expected [ Array(1) ] to have a length of 2 but got 1`; with the fix both Echo
animals arrive and the file's two tests pass. `externalImporterPanel.render.test.tsx` pins the
receipt lines.

**Browser re-walk and screenshot:** not made. The live preview `https://askkim.github.io/A3-5/`
still served the old build `b4c1ef55` (`build.json` checked after the fix commit), so no fixed-build
screenshot is claimed.

**Screenshots (before fix, preview `b4c1ef55`):** [`02-same-name-no-tag-review-390.png`](../state/messy-data-2026-12-16/02-same-name-no-tag-review-390.png),
[`02-same-name-no-tag-after-390.png`](../state/messy-data-2026-12-16/02-same-name-no-tag-after-390.png),
[`02-same-name-no-tag-herd-390.png`](../state/messy-data-2026-12-16/02-same-name-no-tag-herd-390.png).

#### MESSY-2 — A filename with "cat" inside "duplicate" turns Rabbit rows into Cat

**Input file attached:** [`duplicate-tags.csv`](../../fixtures/import-samples/messy-2026-12-16/duplicate-tags.csv)
(the rows name `New Zealand Red`; they say nothing about a cat).

**What the keeper sees.** The review says `Isolated Species Detected: Cat` and
`"Cat" isn't in your configured species yet. Review or customize gestation & terminology below—it
will be added to the top of your Home page automatically.` The duplicate-tag warning is right:
`Two animals have the ear tag DUP-7, so both were kept — check which one you meant.` After Merge,
the toast says `+1 custom species (Cat)`, Hub reads `295 animals · 3 breedings` and
`2 species · 7 chores`, and Herd opens on Cat with `Toms (1)`, `Queens (1)`, and rows `Dup One`
(`DUP-7`, Queen · New Zealand Red) and `Dup Two` (`DUP-7`, Tom · New Zealand Red). The 293 sample
Rabbit records are still there.

**Why it is wrong.** The app guessed the species from the **filename**: `duplicate-tags.csv`
contains the letters `cat` inside `duplicate`. So two rabbits were filed under Cat, got Cat's sex
words (Queen/Tom), did not replace the Rabbit sample herd, and created a second species. The
duplicate-tag part itself worked as intended (both kept, warning shown), but the species guess
silently corrupts every row. The preview does show Cat, but a keeper who trusts the default Rabbit
choice has no reason to expect a substring of `duplicate` to change the species.

**Screenshots:** [`01-duplicate-tags-review-390.png`](../state/messy-data-2026-12-16/01-duplicate-tags-review-390.png),
[`01-duplicate-tags-after-390.png`](../state/messy-data-2026-12-16/01-duplicate-tags-after-390.png),
[`01-duplicate-tags-herd-390.png`](../state/messy-data-2026-12-16/01-duplicate-tags-herd-390.png).

#### MESSY-3 — Two calendar entries vanish before the review and never appear in any count

**Input file attached:** [`calendar-defects.ics`](../../fixtures/import-samples/messy-2026-12-16/calendar-defects.ics),
UIDs `cal-no-summary` (a VEVENT with `DTSTART;VALUE=DATE:20261223` and no `SUMMARY`) and
`cal-unclosed` (`SUMMARY:Bred - Firestorm x Tansy`, `DTSTART;VALUE=DATE:20261224`, and no
`END:VEVENT`).

**What the keeper sees.** The file has **six** VEVENT blocks. The review says
`3 entries in calendar-defects.ics · 2 matched · 2 ready · 1 skipped` and
`The date window left out 1 entry.` Even after ticking `Show every calendar entry`, only those
three rows exist and the one left-out count is the impossible date (MESSY-6). The no-summary and
unclosed entries are not listed, named, counted or warned about: four of six entries are accounted
for and two are simply gone.

**Why it is wrong.** An unclosed VEVENT that names a real pairing is lost without a word. A
VEVENT with no title also disappears rather than being counted as unreadable. The review's own
promise is that a skipped entry is counted and never dropped in silence; these two are dropped
before matching, so the `Show every calendar entry` checkbox cannot reveal them.

**Screenshots:** [`08-calendar-defects-review-390.png`](../state/messy-data-2026-12-16/08-calendar-defects-review-390.png),
[`08-calendar-defects-show-all-390.png`](../state/messy-data-2026-12-16/08-calendar-defects-show-all-390.png).

#### MESSY-4 — A timed UTC calendar entry saves its timestamp as the bred date and loses the due date and chores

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

**Screenshots:** [`08-calendar-defects-review-390.png`](../state/messy-data-2026-12-16/08-calendar-defects-review-390.png),
[`08-calendar-defects-after-create-390.png`](../state/messy-data-2026-12-16/08-calendar-defects-after-create-390.png),
[`08-calendar-defects-breeding-390.png`](../state/messy-data-2026-12-16/08-calendar-defects-breeding-390.png).

#### MESSY-5 — A number in the Sex cell silently becomes Unknown

**Input file attached:** [`number-as-word.csv`](../../fixtures/import-samples/messy-2026-12-16/number-as-word.csv)
(`Sex` = `3`).

**What the keeper sees.** All 5 columns map; no warning appears before or after Merge. The receipt
says `Came in: 1 animal row from a 1-row file.` / `New animal added: 1.` / `Left out: 0 rows`.
Herd shows `Number Sex` / `NUM-1` / `Unknown · New Zealand Red · Active`; the filters show
`Bucks (0)` and `Does (0)`.

**Why it is wrong.** A number where a sex word belongs is not a sex the app can read, but it
stores a different value (`Unknown`) without telling the keeper. A keeper can miss that the sex
was guessed away, which matters for breeding pickers and sex-filtered lists.

**Screenshots:** [`05-number-as-word-review-390.png`](../state/messy-data-2026-12-16/05-number-as-word-review-390.png),
[`05-number-as-word-after-390.png`](../state/messy-data-2026-12-16/05-number-as-word-after-390.png),
[`05-number-as-word-herd-390.png`](../state/messy-data-2026-12-16/05-number-as-word-herd-390.png).

#### MESSY-6 — An impossible calendar date is called "date window left out"

**Input file attached:** [`calendar-defects.ics`](../../fixtures/import-samples/messy-2026-12-16/calendar-defects.ics),
UID `cal-bad-date`, `SUMMARY:Bred - Firestorm x Tansy`,
`DTSTART;VALUE=DATE:20261232` (32 December 2026 is not a real date).

**What the keeper sees.** The dialog says `The date window left out 1 entry.` and never lists that
row. The shown date window is `2026-08-16` to `2027-03-16`, which includes all of December 2026,
so widening the window will not bring the row back.

**Why it is wrong.** The entry is not outside the date window; its date is impossible. The count
is at least honest that one entry was left out, but it names the wrong reason, so a keeper who
widens the dates sees nothing change and gets no clue that the date itself could not be read. Low
severity compared with the silent drops above because nothing was written.

### Wording notes that are already on record (not re-filed)

- `blank-name.csv` shows `1 rows named no animal and were skipped.` The grammar is already visible
  in [`walk-rows-2-and-4-at-tip-2026-12-15.md`](../state/walk-rows-2-and-4-at-tip-2026-12-15.md)
  (preview warnings, line 2). The data result (tag fallback, skip count) is right.
- `everbreed-shape.csv` shows `4 new animals (0 parent links)` after `Removed 327 ... starter
  Rabbit records`. That net-count behaviour is already recorded in
  [`REGRESSION_WALK_2026-12-14.md`](../REGRESSION_WALK_2026-12-14.md) under "The sample-data import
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
- Fixes for MESSY-2 to MESSY-6. MESSY-1 is fixed by commit `503c905a4`; its browser re-walk waits
  for a preview build with that fix. No code, copy, gate, ceiling or budget was changed by the
  original job 9 walk.

### Screenshots (all 390 × 844, live preview `b4c1ef55`)

All files are in [`docs/agent/state/messy-data-2026-12-16/`](../state/messy-data-2026-12-16/).

- Fresh Rabbit sample herd home: [`00-sample-herd-home-390.png`](../state/messy-data-2026-12-16/00-sample-herd-home-390.png)
- `duplicate-tags.csv`: [`01-duplicate-tags-review-390.png`](../state/messy-data-2026-12-16/01-duplicate-tags-review-390.png),
  [`01-duplicate-tags-after-390.png`](../state/messy-data-2026-12-16/01-duplicate-tags-after-390.png),
  [`01-duplicate-tags-herd-390.png`](../state/messy-data-2026-12-16/01-duplicate-tags-herd-390.png)
- `same-name-no-tag.csv`: [`02-same-name-no-tag-review-390.png`](../state/messy-data-2026-12-16/02-same-name-no-tag-review-390.png),
  [`02-same-name-no-tag-after-390.png`](../state/messy-data-2026-12-16/02-same-name-no-tag-after-390.png),
  [`02-same-name-no-tag-herd-390.png`](../state/messy-data-2026-12-16/02-same-name-no-tag-herd-390.png)
  (all three are the old `b4c1ef55` result; no post-fix screenshot because the preview still served
  that old build when the fix was committed)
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

MESSY-1 is fixed in commit `503c905a4` (both untagged Echo rows arrive and the receipt warns).
Fix MESSY-2 next, with a failing check before the fix: species detection must not read `cat` out of
an ordinary filename. Then the calendar reader: unclosed/no-summary VEVENTs must be counted or named
(MESSY-3), timed `DTSTART` must use its calendar day for bred/due dates and chores (MESSY-4), and an
impossible date must be named as unreadable (MESSY-6). MESSY-5 needs a decision on whether a bad sex
value is refused or warned-and-`Unknown`.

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
| MESSY-1 | `same-name-no-tag.csv` rows 2–3 | **Old cause (fixed in `503c905a4`):** `resolveOrInsertAnimal` built `lookupCandidates` from `[meta.tattoo, meta.registrationNumber, meta.name]` and called `registerToken(species, meta.name, finalId)`. The second `Echo` hit the name lookup; `tagTokens` was empty, so the duplicate-tag branch (`isSameAnimalSighting` / `tagCollisions`) was skipped, and the existing animal only filled blanks. **Fix:** two untagged rows that match by name now take the collision path, record `untaggedNameCollisions`, and the second row gets its own deterministic id (`seedBase::seedHint`) instead of merging; `buildPedigreeImportPreview` emits the shared-name warning and `ExternalImporterPanel` renders `sameNameNotes` on the receipt. Tag and registration-number matches keep the old rules. A single incoming untagged row still matches a unique untagged workspace animal by name through `findPreexistingAnimalMatch`, as the existing test requires. | `src/domain/importers/pedigreeImportEngine.ts` (`resolveOrInsertAnimal`, `registerToken`, `buildPedigreeImportPreview`, `mergePedigreeImportPreviews`); `src/domain/importers/importerTypes.ts` (`UntaggedNameCollision`, `describeUntaggedNameCollision`); `src/components/external-importer/useExternalImporterBindings.tsx`; `src/components/ExternalImporterPanel.tsx` |
| MESSY-2 | `duplicate-tags.csv` filename | `detectSpeciesFromText` forms `combined = fileName + rawText.slice(0, 2500)` in lowercase and loops `PREDEFINED_SPECIES_PRESETS` with `combined.includes(preset.name.toLowerCase())` **before** the Rabbit-breed regex and the `fallbackSpeciesName`. `Cat` is a preset; `duplicate-tags.csv` contains the substring `cat` inside `duplicate`. The CSV has no Species column, so `ensureSpecies` falls into this function; the detected `Cat` becomes the species for both rows, so the Rabbit sample-purge path is not the one used. | `src/domain/importers/pedigreeImportEngine.ts` (`detectSpeciesFromText`, `ensureSpecies`); `src/domain/models/speciesPresets.ts` (`PREDEFINED_SPECIES_PRESETS`) |
| MESSY-3 | `calendar-defects.ics` UIDs `cal-no-summary`, `cal-unclosed` | `parseIcsEvents` only pushes an event inside `flush()` when `title` is non-empty, and only calls `flush()` on `END:VEVENT`. No SUMMARY means no push; no `END:VEVENT` means the event is never flushed at EOF. The dialog builds its rows from `parseIcsEvents`, so those entries are not in `sourceEvents`, are absent from `rows.length`/`leftOutCount`, and `Show every calendar entry` has nothing to show for them. | `src/features/ics-calendar/icsReader.ts` (`parseIcsEvents`, `flush`); `src/components/CalendarImportModal.tsx` (`eventsFromIcs`, `rows`, `leftOutCount`) |
| MESSY-4 | `calendar-defects.ics` UID `cal-timed-match`, `DTSTART:20261222T143000Z` | `normalizeIcsDate` accepts the date-time and returns `startIso = 2026-12-22T14:30:00Z`; `isCalendarImportDateInWindow` accepts its day part for window filtering and `matchCalendarEvents` passes `row.dateIso` through unchanged. `resolveCalendarImportPlan` sets `bredDateIso = row.dateIso` for `dateKind === 'bred'`; `addDaysIso` splits the string on `-`, turns `22T14:30:00Z` into `NaN`, and returns `''`. `expectedDueDateIso` becomes `''`; `generateCascadedTasksForBreeding` then computes no milestone/weaning/rebreed due dates, so no chores are planned or written. | `src/features/ics-calendar/icsReader.ts` (`normalizeIcsDate`); `src/domain/calendarImportMatching.ts` (`isCalendarImportDateInWindow`, `matchCalendarEvents`); `src/domain/calendarImportApply.ts` (`resolveCalendarImportPlan`); `src/domain/models/helpers.ts` (`addDaysIso`); `src/components/CalendarImportModal.tsx` (`taskPlans`); `src/domain/taskMaster.ts` (`generateCascadedTasksForBreeding`) |
| MESSY-5 | `number-as-word.csv` `Sex=3` | The CSV importer passes the raw sex cell through `normalizeSexLoose`. Its male/female regexes do not match `3`, so it returns the `Unknown` fallback. The CSV warning path has no branch for an unrecognised sex string, so the review and receipt say nothing. | `src/domain/importers/csvPedigreeImporter.ts` (row sex read / warnings); `src/domain/importers/pedigreeImportEngine.ts` (`normalizeSexLoose`) |
| MESSY-6 | `calendar-defects.ics` UID `cal-bad-date`, `DTSTART;VALUE=DATE:20261232` | `normalizeIcsDate` accepts any 8 digits as `YYYY-MM-DD` without checking that the day exists, returning `2026-12-32`. `isCalendarImportDateInWindow` then calls `parseIsoDateParts`, which rejects the impossible date, so `countCalendarImportEventsLeftOut` counts it. The dialog's single left-out sentence says `The date window left out 1 entry.` even though the date is invalid rather than outside the window. | `src/features/ics-calendar/icsReader.ts` (`normalizeIcsDate`); `src/domain/calendarImportMatching.ts` (`parseIsoDateParts`, `isCalendarImportDateInWindow`, `countCalendarImportEventsLeftOut`); `src/components/CalendarImportModal.tsx` (`leftOutMessage`) |

### Existing coverage checked, not repeated as new defects

- [`CSV_IMPORT_EDGE_CASES.md`](./CSV_IMPORT_EDGE_CASES.md): duplicate tags kept with warning;
  ambiguous dates read month-first with a file warning; blank rows counted (IMP-623); tag-only row
  named after its tag (IMP-625). Our duplicate-tag, mixed-date and blank-name results match those
  checks aside from the new defects above.
- [`walk-rows-2-and-4-at-tip-2026-12-15.md`](../state/walk-rows-2-and-4-at-tip-2026-12-15.md):
  already records the exact `1 rows named no animal and were skipped.` wording.
- [`REGRESSION_WALK_2026-12-14.md`](../REGRESSION_WALK_2026-12-14.md): already records that a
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
  `docs/agent/state/IDLE_WORK.md` job 9 done line, one `bo` wire entry in
  `docs/agent/team/wire/bo.md` with its generated `INDEX.md`, the fixture folder and the 28
  screenshots. No `src/` file, test, prompt, scorecard, deploy file, budget, ceiling, keep-off list
  or `AskKim/Pedigree` file was changed.
- Build and wire checks are recorded in the final handoff for this branch.

### MESSY-1 fix record (2026-12-16)

- Fix commit: `503c905a4` (`fix(import): keep untagged same-name animals apart`) on branch
  `walk/messy-data-2026-12-16`.
- Code changed: `src/domain/importers/pedigreeImportEngine.ts`,
  `src/domain/importers/importerTypes.ts`, `src/components/external-importer/useExternalImporterBindings.tsx`,
  `src/components/ExternalImporterPanel.tsx`.
- Tests: `src/domain/__tests__/messyDataSameNameNoTag.test.ts` (exact fixture; red before fix, pass
  after) and `src/components/__tests__/externalImporterPanel.render.test.tsx` (receipt lines).
- Local checks for this fix: `npx tsc --noEmit` PASS; focused Vitest suites (7 files, 95 tests)
  PASS; `npm run verify:gates` PASS; `npm run audit:docs -- --check` PASS;
  `npm run verify:bundle-budget` PASS (dev preview and keeper); `npm run verify:fixtures` PASS;
  `npm run wire:index` and `npm run verify:wire-index` PASS; `KNOWLEDGE_BASE.md` was regenerated with
  `npm run knowledge:write`.
- `npm run verify:test-baseline` FAIL: 3 red tests are not on `docs/agent/known-red-tests.json` and
  also fail on a clean `origin/main` `81c95cd02` checkout — `tierARecoveryAndEditor.render.test.tsx`
  `AnimalEditorModal opens in edit mode for the selected animal`, `AnimalEditorModal submits the
  prefilled animal instead of discarding the edit`, and `modularLayerArchitecture.test.ts`
  `enforces immutable boot-entry SHA-256 lock checksums for src/main.tsx, src/App.tsx, and index.html`
  (`src/App.tsx` mismatch). This fix did not touch their files or tests; main is being cleared by
  another chat.
- Preview/browser: skipped because live preview `build.json` still reports old commit `b4c1ef55`;
  the fixed import is not claimed as seen in a browser.
- MESSY-2 to MESSY-6 were not changed by this fix.
