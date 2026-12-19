SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# The import samples — invented here, not real exports

**Last-Edited Timestamp:** 2026-12-15

## PART 1 — FOR HUMANS

Every file in this folder was written by us, by hand, on 2026-12-14.

None of these files has ever come out of Evans Software or Everbreed, or any other real software.

Kim, 2026-12-14: "the Agents of been obsessed with inventing files for Evans that don't exist it's been
a whole thing since day one." This page is the answer to that. Each file is listed below with where it
came from.

The files exist for one reason: an import reader needs a file to read in a test. A sample proves that a
reader parses the shape we wrote. It does not prove that the app reads a real Evans or Everbreed export,
and nothing in this repository may say that it does.

The names, ear numbers and records are made up. No keeper is named and no real herd data is used.

### What each file is

| File | Who made it | What it is |
| --- | --- | --- |
| `evans-flat-file-sample.XPEDX` | Us, by hand, 2026-12-14, in the commit that added this row. | An Evans flat file written from the measured skeleton in [`EVANS_XPEDX_FORMAT.md`](https://github.com/AskKim/buffy/blob/main/agent/archive/state/EVANS_XPEDX_FORMAT.md): 0x1D separators, 0x1E record ends, the three top lines, the Animals, Litters and Winnings sections, and five animal records at 47 fields each, in Animals only. Every name in it is invented. Only field 25 (breed name) holds a confirmed meaning; the other values are placeholders that claim no meaning, and the section end-marker words are invented. It is not a file any Evans program wrote. |
| `everbreed-rabbits.csv` | Us, by hand, 2026-12-14 (commit `1e96a3185`). | A CSV we wrote with the column headers Everbreed's own pages describe. We copied the headers, not a file. It has never been downloaded from Everbreed. |
| `willow-lane-rabbits.csv` | Us, by hand, 2026-12-14 (commit `1e96a3185`). | A CSV in the app's own header words, used to test a keeper's own column order. It is not anybody's export. |
| `messy-2026-12-16` | Us, by hand, 2026-12-16 (folder whose own README lists each file). | A folder of deliberately bad input files for idle-work job 9: duplicate tags, two untagged animals with one name, blank names, mixed date formats, a number in a word field, one Evans-shape file and one Everbreed-shape file copied from our invented samples, and a calendar `.ics` with defects the generated sample does not have. Every name and value is invented; none of these files is a real export. |

The CSVs carry no comment row, because a stray row or an invented column would break the parsers that
read them. This page is their label. The `.XPEDX` opens with a comment in the line that carries the Evans
id, for the same reason: a real reader will not take that line for data.

The invented `evans-copper-cp-1.htm` chart sample was removed on 2026-12-15 with the hidden Evans
`.HTM` reader. The `.XPEDX` sample stays for the post-V3 reader.

## PART 2 — FOR AI / DEVELOPERS

The guard is `npm run verify:fixtures` (`scripts/verify-fixtures.ts`), defect FX-1: a sample file that
no page labels, so a reader takes it for a real export. It fails when:

- this page loses the origin sentence in PART 1, which says that none of these files has ever come out of real software (the check compares that sentence word for word);
- a file in this folder (other than this README) has no row in the table above, or its row says nothing
  about where it came from;
- a row names a file that is not in the folder;
- the folder holds no sample at all.

It is text-only and cheap: it reads this page and the folder listing. `verify:gates`, CI and the merge
train run it.

Do not replace a sample with a better-looking invented one, and never label one real. A real Evans or
Everbreed export comes from the vendors named in
`AskKim/buffy` `agent/team/STATE_OF_PLAY.md`, and it is a file nobody in
this tree writes.
