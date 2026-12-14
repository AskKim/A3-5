SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# The Evans flat file — its shape, measured from 111 real exports

**Last-Edited Timestamp:** 2026-12-14

## PART 1 — FOR HUMANS

This page says what an Evans flat file is, and what a keeper can expect if the app ever reads one.

A flat file is not a picture and not a printed chart. It is a plain text file. Evans Software writes it
next to a printed pedigree: Kim's real export arrived on 2026-12-14 as 132 printed pedigree PDFs and 111
of these text files. The text file is the one a computer can read.

What a keeper can expect from an import of one of these files:

- the animal itself, by its Evans id, its name and its breed;

- its parents, their parents, and so on, four generations deep, all inside the same one file;

- the other records Evans keeps with it — litters and winnings — because the file carries those sections too;

- nothing here is a photo, and nothing here is a picture of a chart.

What a keeper should not expect yet: the app does not read this file. No reader is built, and this page
records the shape only. The app's own Evans path today reads a printed HTML chart, which is a different
file with a different shape. One is not the other.

The reason this page exists: the shape used to live in one person's notes. A note in a chat is lost when
the chat closes. This page is in the repository, so the next person starts from a measurement.

Kim's rule of 2026-12-14 still holds: her personal data never goes in the repository. The sample in
`docs/fixtures/import-samples/` was written by us, with invented names, and its README says so.

## PART 2 — FOR AI / DEVELOPERS

Measured 2026-12-14 on 111 real `.XPEDX` files from Kim's own Evans export: every animal record in every
file checked, 2,668 animal records in all. Nothing here was read out of a vendor document. Nothing here is
inferred from the app's existing HTML chart reader.

### What the file is

- A `.XPEDX` file sits next to a printed pedigree PDF. Kim's export held 132 PDFs and 111 `.XPEDX` files, so
  the two do not pair one to one.

- The content is plain HTML comments and separated text. It is not HTML markup. Do not route it to the
  chart reader.

- The field separator is the ASCII group separator, `0x1D`.

- The record terminator is `0x1E`. Each line is one record and ends with it.

### Line order at the top

1. Line 1 is one HTML comment. It carries the animal's own Evans id for that one export, and nothing else
   was measured in it.

2. Line 2 carries `Begin Import Data` and `Compression Version: 5.0`. The compression version is written in
   the file, and the payload is not compressed on disk: the records below are readable text.

3. Line 3 is the breed code, then the breed name: `035` then `New Zealand`.

### Sections

Four labelled sections follow, in this order, each closed by its own end marker:

1. `Animals`

2. `Litters`

3. `Winnings`

4. `End of Data`

The section labels were read from the real files. The exact words of the three per-section end markers were
not recorded when the shape was measured, so they are not written here as fact. They need one more look at
a real file.

### The three record letters

An animal record starts with one letter, in field 1:

| Letter | What it marks |
| --- | --- |
| `Y` | the animal itself |
| `N` | a named ancestor |
| `NY` | an ancestor with no date, or a legend note instead of a date |

### The 47 fields

- All three record kinds carry exactly 47 fields.

- Measured spread over the 2,668 animal records in the 111 files: 47 fields every time, no exceptions.

- Field 25 holds the breed name.

Every other field number stays **unknown** until someone reads the real files again. The values below are
known to be in the file, but no field number is tied to them yet. Do not fill a table with a guessed name:

| Value the file carries | Field number |
| --- | --- |
| breed name | 25 |
| the animal's id | unknown |
| herd id | unknown |
| bred name | unknown |
| breed code | unknown |
| birth date | unknown |
| sire id, sire name | unknown |
| dam id, dam name | unknown |
| live weight | unknown |
| sex | unknown |

The remaining slots are not named at all. Naming one without a real file in front of you is the one thing
this page must not do.

### The flattened tree

- The family tree is flattened into the one record: the animal, then sire and dam by id and name, then their
  parents, four generations deep.

- The tree repeats in the same 47 slots, so the slot boundaries between the animal block and each ancestor
  block are part of the same measurement that is still open.

- A record is one animal, so a four-generation tree is spread over the `Y`, `N` and `NY` records of one
  file, not held in one record's 47 slots. Confirm this on a real file before a reader trusts it.

### The no-date placeholder

- `0100-01-01` is written where there is no date.

- A real date must never be read out of it. A reader that shows `0100-01-01` in the app turns a missing date
  into a wrong one.

### What this page does not claim

- No reader exists. `evans-importer` is still `hidden` in `src/app/moduleHiderIds.ts`, and
  `npm run verify:keep-off` keeps it off.

- The app's today path, `src/domain/importers/evansPedigreeImporter.ts`, reads a printed HTML chart. That is a
  different format and this page does not describe it.

- The invented sample at `docs/fixtures/import-samples/evans-flat-file-sample.XPEDX` reproduces this skeleton:
  the separators, the line order, the sections, the three record letters and 47 fields per record. Its values
  in slots other than field 25 are invented placeholders and claim no meaning, and its section end markers
  are invented words. No real name from Kim's herd is in it.
