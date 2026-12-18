SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# Messy input samples — invented here, not real exports

**Last-Edited Timestamp:** 2026-12-16

## PART 1 — FOR HUMANS

Every file in this folder was written by us, by hand, on 2026-12-16 for idle-work job 9.

None of these files has ever come out of Evans Software or Everbreed, or any other real software.
No keeper's real data and no real email address is in any of them. Every name, ear number and date
is invented.

The files exist to put one deliberate kind of bad input through the real Import door and record
what the app does with it. A result on these files can prove the reader or the refusal. It can never
prove that the app reads a real Evans or Everbreed export.

| File | What it is meant to prove |
| --- | --- |
| `duplicate-tags.csv` | Two different animals share the ear tag `DUP-7`. The app should keep both and tell the keeper which tag is shared. |
| `same-name-no-tag.csv` | Two different animals have the same name `Echo` and no ear tag or tattoo. The app should keep both animals and not merge one into the other. |
| `blank-name.csv` | One row has a blank name and a tag (`BLANK-1`); one row has a blank name and no tag. The app should name the first after its tag and skip the second with a plain count. |
| `mixed-dates.csv` | Three birth dates arrive in three shapes: `12/03/2024`, `2024-03-12` and `3/12/24`. The app should read, warn about, or refuse each date without guessing in silence. |
| `number-as-word.csv` | The Sex cell holds the number `3` where `Buck` or `Doe` belongs. The app should refuse or warn, not quietly store a different sex. |
| `evans-shape.XPEDX` | An Evans flat-file shape copied from our invented `evans-flat-file-sample.XPEDX` (0x1D separators, 0x1E record ends, the three top lines, the Animals, Litters and Winnings sections, 47 fields per record). It is a shape probe only and is not a real Evans export; no Evans reader is claimed. |
| `everbreed-shape.csv` | A CSV with the column headers Everbreed's own pages describe, copied from our invented `everbreed-rabbits.csv`. It has never been downloaded from Everbreed; it proves only how the current spreadsheet reader treats that header shape. |
| `calendar-defects.ics` | A calendar file with defects the generated sample calendar does not have: a folded SUMMARY line, a timed UTC event, escaped punctuation, an impossible date (`20261232`), a VEVENT with no SUMMARY, and a VEVENT with no END marker. |

## PART 2 — FOR AI / DEVELOPERS

These files are fixture inputs for the record page
`MESSY_DATA_2026-12-16.md` — retired 2026-12-18; fixed in `93e65e2e6`; see docs/agent/state/findings-retirement-landed-2026-12-18.md.
They are not used by a test and are not claimed to be real vendor exports. The folder is listed in
the parent [`../README.md`](../README.md) so `npm run verify:fixtures` keeps its origin label.
