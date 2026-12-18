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

- the animal itself, by its Evans id, its ear number or tattoo as printed, its name and its breed;

- its birth date, its weight, its sire and dam by ear number and name, and the date it was sold, when Evans held them;

- its parents, their parents, and so on, four generations deep, all inside the same one file;

- the other records Evans keeps with it — litters and winnings — because the file carries those sections too;

- nothing here is a photo, and nothing here is a picture of a chart.

Two things an import from this file does bring across:

- **Colour.** Slot 5 holds it. Most records hold an Evans code — `47` is Red in Kim's herd — and some hold the words the keeper typed, such as `Broken Red` or `Steel`.

- **The registered number.** Slot 7 holds it, `A496S` on one animal, and that is the Reg # printed on its pedigree.

A colour saved as typed words is kept exactly as the keeper typed it. Kim, 2026-12-14: "most of us wind up typing broken red Etc the prefix on it because doing it correctly through their app is a real pain in the ass... and if you type it in you don't get the genetics Tree on them." So a typed colour on the Evans side means no genetics tree came across with it. The app must not read `Broken Red` as Red with a modifier, and must not fill a colour from a guess.

What a keeper should not expect yet: the app does not read this file. No `.XPEDX` reader or exporter is
built, and this page records the shape only. There is no Evans `.HTM` chart reader either: the hidden
one was removed on 2026-12-15, and a `.XPEDX` reader and exporter remain post-V3 work. The `.XPEDX`
flat file is a different format from an HTML chart.

The reason this page exists: the shape used to live in one person's notes. A note in a chat is lost when
the chat closes. This page is in the repository, so the next person starts from a measurement.

Kim's rule of 2026-12-14 still holds: her personal data never goes in the repository. The sample in
`docs/fixtures/import-samples/` was written by us, with invented names, and its README says so.

## PART 2 — FOR AI / DEVELOPERS

Measured 2026-12-14 on 111 real `.XPEDX` files from Kim's own Evans export: every animal record in every
file checked, 2,668 animal records in all. Nothing here was read out of a vendor document. Nothing here is
inferred from any HTML chart reader.

The slot numbers were decoded by matching two real exports against their own printed PDFs: `_B19_.XPEDX`
against `_B19_.PDF`, and `_2M_.XPEDX` against `_2M_.PDF`. Those PDFs state the ear number, the registered
number, the weight in pounds and ounces, the birth date, the sex, the colour, who bought the animal and
when. Every slot below was seen on both sides of that match, or counted across all 2,668 records.

### What the file is

- A `.XPEDX` file sits next to a printed pedigree PDF. Kim's export held 132 PDFs and 111 `.XPEDX` files, so
  the two do not pair one to one.

- The content is plain HTML comments and separated text. It is not HTML markup. Do not route it to an
  HTML chart reader.

- The field separator is the ASCII group separator, `0x1D`.

- The record terminator is `0x1E`. It is field 47 of a record, and each line is one record.

### Line order at the top

1. Line 1 is one HTML comment. It carries the animal's own Evans id for that one export, and nothing else
   was measured in it.

2. Line 2 carries `Begin Import Data` and `Compression Version: 5.0`. The compression version is written in
   the file, and the payload is not compressed on disk: the records below are readable text.

3. Line 3 is the breed code, then the breed name: `035` then `New Zealand`.

### Sections

Four labelled sections follow, in this order, each closed by its own end marker:

1. `Animals`, closed by `<!--End of animals-->`

2. `Litters`, closed by `<!--End of litters-->`

3. `Winnings`, closed by `<!--End of winnings-->`

4. `End of Data`, closed by `<!--End of Data-->`

Those are the exact words on every one of the 111 files. Each opening marker has a matching end.

The `Litters` and `Winnings` sections are empty in all 111 real files. They are markers with nothing
between them, so this measurement says nothing about what a litter or a winning record holds.

### The three record letters

Field 1 is the record header. It starts with one letter:

| Letter | What it marks |
| --- | --- |
| `Y` | the animal itself |
| `N` | a named ancestor |
| `NY` | an ancestor the programme kept as a name only |

The same field then carries the sex letter, `MA` for a male record and `FA` for a female one, then `0` `UF`
`F`.

### The 47 fields

- All three record kinds carry exactly 47 fields, counted 1 to 47.

- Measured spread over the 2,668 animal records in the 111 files: 47 fields every time, no exceptions.

Only the slots below are named. Each one is backed by a sighting, and "printed" means the same value was
seen on the animal's printed PDF:

| Slot | What it holds |
| --- | --- |
| 1 | the record header: the record letter, the sex letter `MA` or `FA`, then `0` `UF` `F` |
| 2 | the Evans internal animal id, `192` for B19 and `743` for 2M |
| 3 | the ear number or tattoo id as printed, `B19`, `2M` |
| 4 | the animal name as printed, `Brink's B19` |
| 5 | colour, as Evans' own code or as text the keeper typed. `47` is the code for Red in this herd; the rest are `73` (38 records), `82` (46), and words: `Broken Red` 17, `Steel` 7, `Red` 2, `Booted Red` 2 |
| 7 | the registered number, `A496S`, `N522R`, `M63S`, each the Reg # printed on that animal's PDF |
| 9 | date of birth, `2020-12-16` for B19; empty when the programme held no date |
| 10 | sire ear number |
| 11 | sire name |
| 12 | dam ear number |
| 13 | dam name |
| 14 | weight in grams to three decimals: B19's `4677.668` is its printed 10 lb 5 oz; `0` when no weight was held |
| 24 | breed code, `35` |
| 25 | breed name, `New Zealand` |
| 27 | sold-on date, `2024-05-26` for B19, the printed `Sold on: May 26, 2024` |
| 28 | `0100-01-01`, the no-date placeholder |
| 29 | `0100-01-01`, the no-date placeholder |
| 33 | sold-on date again, the same value as slot 27: `2024-06-28` for 2M |
| 44 | `0100-01-01`, the no-date placeholder |
| 46 | a `<TattooHistory>` block with dated entries, each ending in a bar: `2021-05-10(1):B20` then `2021-05-10(2):B19` |
| 47 | the record end, `0x1E` |

These slots carry a value we have seen, but their meaning is **not** proven. They stay unknown:

| Slot | Seen value |
| --- | --- |
| 6 | empty or `3`, meaning not proven |
| 21 | `00` on both animals. Possibly a leg or grand-champion count, not proven |
| 22, 26, 30, 31, 32 | `0` on both animals, meaning unproven |
| 34 | `20` on B19, empty on 2M, meaning unknown |
| 35, 36 | a single `?` each on both animals, meaning unknown |

These slots stay **unknown** with no value recorded here: 8, 15 to 20, 23, 37 to 43, and 45. Naming one of
them without a real file in front of you is the one thing this page must not do.

### The flattened tree

- One record is one animal. It names that animal's sire and dam in slots 10 to 13, by ear number and name.

- The ancestors above them follow as their own records, marked `N` or `NY`, in the same 47 slots. The tree
  goes four generations deep, and the whole of it is in the one file.

- So a reader builds the tree by reading the `Y` record, then following the ear numbers in `N` and `NY`
  records. A record never holds a whole tree in its own 47 slots.

### The no-date placeholder

- `0100-01-01` is written where there is no date, in slots 28, 29 and 44.

- A real date must never be read out of it. A reader that shows `0100-01-01` in the app turns a missing date
  into a wrong one.

- Slot 9, the birth date, uses an empty value for no date instead. So "no date" has two spellings in one
  file, and a reader has to handle both.

### Colour and the registered number

- **Slot 5 is colour.** Across the 2,668 animal records it holds `47` in 2,592 of them, `73` in 38, `82` in
  46, and plain words in the rest: `Broken Red` 17, `Steel` 7, `Red` 2, `Booted Red` 2. `47` is the code for
  Red in this herd of New Zealand Reds.

- So the slot is colour, stored either as Evans' own code or as text the keeper typed. A code is a promise of
  a genetics tree on the Evans side. Typed words are not: Kim says a keeper types the prefix, `Broken Red`, to
  avoid the programme's own colour picker, and a typed colour carries no genetics tree with it.

- **Slot 7 is the registered number.** `A496S`, `N522R` and `M63S` appear there, and each one is the Reg #
  printed on that animal's PDF.

- A typed colour is kept exactly as typed. The reader must not turn `Broken Red` into Red, and must not fill
  a colour it did not read.

### The reading rule

This measurement is one herd: Kim's 111 files are all New Zealand Reds. Another keeper has another breed,
other colour codes, and possibly other slots filled. So a reader of this file must:

- keep every slot it cannot prove exactly as given, byte for byte, and show it to the keeper as unread;

- match only a slot this page proves, and keep the match tied to that slot number;

- report what it could not read, by slot number and value;

- never guess a colour, and never drop a value.

This is a rule, not a kindness. A reader that hard-codes `47` as Red, or drops a word it does not recognise,
is wrong on the first keeper who is not Kim.

### What this page does not claim

- No Evans reader or exporter exists today. The hidden `.HTM` chart reader was removed on 2026-12-15
  (Bea's ruling: it had only run on an invented sample and no real `.HTM` file exists), so
  `evans-importer` is no longer a module id. A `.XPEDX` reader and exporter remain post-V3 work, and
  this page describes the shape only.

- The invented sample at `docs/fixtures/import-samples/evans-flat-file-sample.XPEDX` reproduces this skeleton:
  the separators, the line order, the sections, the three record letters and 47 fields per record. Its values
  in slots other than field 25 are invented placeholders and claim no meaning, and its section end markers
  are invented words. No real name from Kim's herd is in it.
