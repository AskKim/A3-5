SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# Findings — ICS title variants and one-animal titles (2026-12-20)

**Last-Edited Timestamp:** 2026-12-20
**Job:** ICS-TITLE-VARIANTS-1
**Basis:** fresh `origin/main` `d2101d43c` in `AskKim/A3-5`.

## PART 1 — FOR HUMANS

**Rule: the app never guesses a pair from a title that does not name both animals.** If a calendar
title names only one animal, the row is left for the keeper to read and the app does not pick a mate
for it. The same is true for a title that names neither animal or names two animals without a pairing
shape. No breedings, animals or chores are created from those rows.

### Real title shapes seen today

These are the shapes in today's tracked code, tests, sample fixture and dated calendar pages:

| Shape | Examples seen today | What the import does today |
| --- | --- | --- |
| Species code then pairing | `RAB - bred Copper Creek Firestorm x Copper Creek Crimson Clover`, `RAB: Buck cross Dam` | Reads the species from the code, then the two names. |
| Unprefixed `Bred` / `Due` pair | `Bred - B271 x B478`, `Due - B271 x B478`, `Bred - AG6 x B478`, `Bred - Copper Creek Blaze x Copper Creek Crimson Clover` | Reads exactly two names around one standalone `x` or `×`; no species code needed. Kim's calendar writes dam first, sire second. |
| Date before the verb | `11/22 Bred - AG6 x B478` | Reads the pairing after the date prefix. |
| Note before the names | `(Hope To Breed Today) B429 x B478` | Reads the pairing after the parenthetical note. |
| Old-style dam and bracketed sire | `Paprika - Bred (T817)`, `T033 - Due (Jake)`, `T033 - Bred (Opa)`, `Klindt doe bred (K711)`, `Bred - K768 (Cooper)`, `Due - K768 ( Cooper)` | Reads the outer name as dam and the bracketed name as sire. |
| A `?` placeholder parent | `Bred - ? Doe x Ty1`, `Bred - ? Doe x B478`, `Bred -? Doe x B478`, `Bred - B405 x ?` | Recognises a pairing shape, but treats the `?` side as an unknown parent and keeps the row skipped. |
| No pairing shape | `Due - Paprika & June Doe`, `B473 Set A Doe 1 x B478`, `Box - …`, `Note`, `T057 - Kindled (Jake)` | Not a pairing. It stays skipped for the keeper to read. |
| One name and no second name around a separator | Any title whose only pairing side is empty or missing | Not a pairing. The parser needs two non-empty sides; the row stays skipped for the keeper to read. No mate is chosen. |

A calendar entry with no `SUMMARY` is separate: it stays skipped as a missing title. A bad date is
also separate: it stays skipped as an unreadable date.

### What the import does with each case

**A title that names only one animal, or names neither.** `parseCalendarEventTitle` returns `null`,
so `matchCalendarEvents` makes the row `unparsed` with `skipKind: 'not-a-pairing'`. The row's note
reads `No species code and pairing in this title — left for you to read.` It is hidden behind **Show
every calendar entry** by default. When the file has no pairing rows, the review counts it in
`N titles are not a pairing (tasks, shows and notes) and stay skipped.` The skipped list says
`This title is not a pairing, so there is nothing to save.` Nothing is written. **The app does not
pick a mate for it.**

**A title that names one animal and has a `?` placeholder.** The shape is parsed, but the missing
side cannot be resolved or created. The row is `animal-unmatched` with `skipKind: 'unknown-parent'`;
its default choice is Skip and Create is disabled. The note reads
`No Rabbit animal matches [missing side]. The title names an unknown parent (?), so it stays skipped
until you choose the real animal.` The skipped list says
`The title names an unknown parent (?), so there is no animal to create. Choose both animals from
your herd to save it.` **The app does not invent the missing parent or pick a mate.**

**A title that names both animals.** Both names are read and the species is settled from the
species code, from the herd, or from the fallback species when **My calendar titles have no species
code** is on. Each name is matched against active animals in that species by name, tattoo or unique
word. Both matched animals become a ready pairing. If a name is missing, the row stays
`animal-unmatched` with the missing name shown; choosing **Create the animals the title names**
adds each missing animal once per import in its role sex, while choosing a herd animal or Skip is
the other way out. A title with a `?` cannot be created and needs both animals picked from the herd.
A title naming the same animal on both sides is skipped. `Bred` and `Due` for the same pairing and
bred date become one breeding; a `Due` date is worked back by the species' gestation length. A
`Bred` or `Due` verb makes the breeding status `Bred`; a pair with no verb is `Planned`.

### Proposed rule and wording — both-animal titles only

**Rule.** Keep the existing pairing shape as the only gate: a title becomes a breeding only when it
names two different parents in one recognised pairing shape. Do not add a matcher for a title that
names one animal, names neither, or has no pairing separator. Do not guess a missing parent. A `?`
parent still requires both animals to be chosen from the herd.

**Wording for a both-animal row whose animal is not in the herd** (a proposal only; no code changed):
`“Dasey” is not in your herd. Choose a rabbit from your herd or create the animals the title names;
this row stays skipped until both parents are set.` This wording is only for a title that already
names both animals; one-animal and non-pairing titles need no new wording here and keep today's
"left for you to read" behaviour.

## PART 2 — FOR AI / DEVELOPERS

- **Parser:** `src/domain/calendarImportMatching.ts:331-397` (`splitPairing`,
  `parseCalendarEventTitle`, `parseParentheticalPairing`). A prefixed title uses the wider separator
  set (`x`, `×`, `cross`, `to`, `with`); an unprefixed title needs exactly two parts around one
  standalone `x`/`×`; parenthetical shapes fix outer dam and inner sire with
  `parentsInRoleOrder: true`. `BOX_LABEL` is rejected before any code read.
- **Matcher:** `src/domain/calendarImportMatching.ts:646-795` (`matchCalendarEvents`). A null parse
  produces `unparsed`/`not-a-pairing` with the note at line 650. `?` in either query produces
  `unknown-parent` at lines 778-792. Unprefixed species settlement is at lines 696-746; two-species
  and unsettled-species rows are skipped with their plain notes. Same-animal pairing and duplicate
  Bred/Due suppression are in `src/domain/calendarImportApply.ts:184-235`.
- **Review:** `src/components/CalendarImportModal.tsx:367-439` (no-pairing summary lines) and
  `src/components/CalendarImportModal.tsx:760-1000` (rows, skipped list and closing count). Skipped
  rows are counted, never dropped.
- **Evidence:** `src/domain/__tests__/calendarImportMatching.test.ts:64-540` and
  `src/domain/__tests__/calendarImportApply.test.ts:336-400`; `docs/fixtures/import-samples/messy-2026-12-16/calendar-defects.ics`;
  `docs/app/admin/CALENDAR_BRED_DUE_2026-12-17.md` and
  `docs/app/admin/calendar-import-bred-due-2026-12-17.md`; archived notes `AskKim/buffy`
  `agent/archive/findings/ICS_AUTO_ADD_CSV_ROUNDTRIP_2026-12-17.md` and `AskKim/buffy`
  `agent/archive/state/calendar-date-window-2026-12-15.md`.
- **No app code changed.** No matcher widened, no parent guessed, no boot, gate, ceiling, budget,
  live repo or master prompt touched.
