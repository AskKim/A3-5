SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# The import samples — invented here, not real exports

**Last-Edited Timestamp:** 2026-12-14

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
| `evans-copper-cp-1.htm` | Us, by hand, 2026-12-14 (commit `1e96a3185`). | An Evans/ARBA style chart page we wrote: seven animals in a rowspan/colspan table. It is an invented chart, not a chart printed by Evans Software. |
| `evans-flat-file-sample.XPEDX` | Us, by hand, 2026-12-14, in the commit that added this row. | An Evans flat file written from the measured skeleton in [`EVANS_XPEDX_FORMAT.md`](../../agent/findings/EVANS_XPEDX_FORMAT.md): 0x1D separators, 0x1E record ends, the three top lines, the Animals, Litters and Winnings sections, and five animal records at 47 fields each, in Animals only. Every name in it is invented. Only field 25 (breed name) holds a confirmed meaning; the other values are placeholders that claim no meaning, and the section end-marker words are invented. It is not a file any Evans program wrote. |
| `everbreed-rabbits.csv` | Us, by hand, 2026-12-14 (commit `1e96a3185`). | A CSV we wrote with the column headers Everbreed's own pages describe. We copied the headers, not a file. It has never been downloaded from Everbreed. |
| `willow-lane-rabbits.csv` | Us, by hand, 2026-12-14 (commit `1e96a3185`). | A CSV in the app's own header words, used to test a keeper's own column order. It is not anybody's export. |

The CSVs carry no comment row, because a stray row or an invented column would break the parsers that
read them. This page is their label. Only the `.htm` can hold a comment of its own, and its first line
says the same thing. The `.XPEDX` opens with a comment too, in the line that carries the Evans id, for the
same reason: a real reader will not take that line for data.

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

The `.htm` carries the same label as an HTML comment before its doctype, which no reader parses as data.
A test that reads one of these files names the file's origin in its own description:
`src/app/__tests__/evansKeeperImport.test.ts` is the one that reads the `.htm`.

Do not replace a sample with a better-looking invented one, and never label one real. A real Evans or
Everbreed export comes from the vendors named in
[`docs/agent/team/STATE_OF_PLAY.md`](../../agent/team/STATE_OF_PLAY.md), and it is a file nobody in
this tree writes.
