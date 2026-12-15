SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# Dev — State: CAL-UNPREFIXED-1 — Kim’s calendar titles without a species prefix

**Last-Edited Timestamp:** 2026-12-15

## PART 1 — FOR HUMANS

Kim ran her real Google Calendar export (469 entries) through Settings → calendar file import.
The review read **0 matched · 0 ready · 469 skipped** and **Nothing matched**. Her titles carry no
species prefix: her own format is `Bred - animal x animal` and `Due - animal x animal`.

Kim ruled on 2026-12-14 that the calendar import must take her own Bred lines without a species
prefix, and that Bred comes before Due. This page is the record of defect **CAL-UNPREFIXED-1**.

### Chat and plan

- Chat: the Freebuff run on branch `freebuff/894c73df839025de17610022`, started from `origin/main`.
- Plan: this one job. No `workorder-*` plan file is claimed; this page is its record.

### What is done

- **With or without a prefix.** `Bred - a x b`, `bred - a x b`, `Due - a x b` (and any
  capitalisation, or the existing `breed` / `bread` / `mated` voice forms) are read beside the
  existing `RAB - bred a x b` shape.
- **Species from the animals, when there is no prefix.** Both names must match animals in the herd
  and agree on one species; that species is used. If a name matches nothing, or the pair matches
  animals of two species (including a name shared by two species), the row stays skipped with a
  plain reason: `Bred - Copper Creek Buck x Dasey` says `"Dasey" matches no animal in your herd, so
  the species cannot be read from the title. Add a species code at the start.` A pair reaching two
  species names both species in the same way. The old no-code picker still supplies the species
  only when a name is missing from the herd and the keeper turned that setting on; it never
  overrides animals that agree on one species.
- **The prefixed path is unchanged.** `RAB - bred Buck x Dam`, an unassigned code, suggestions for
  near misses and the existing `pairOrder` / identifier rules work exactly as before.
- **Non-pairing titles stay skipped, not imported as tasks.** From Kim’s own file, `T057 - Kindled
  (Jake)`, `T057 - Due (Jake)`, `Rabbit Show - Neosho, MO` and `Show - Danville, IN (Double)` stay
  `unparsed` with reason `No species code and pairing in this title — left for you to read.`

- **A plain summary when no pairing rows exist.** The failure-sounding line
  `0 matched · 0 ready · 469 skipped` and `Nothing matched.` are gone for this case. The dialog now
  says what was read and why each kind stayed skipped, for example:
  `Read 5 entries in Google Calendar — no breeding pairings ready.`
  `4 titles are not a pairing (chores, shows and notes) and stay skipped.`
  `1 pairing title names an animal that is not in your herd, so the species could not be read from
  the title; it stays skipped.`
  Other kinds named the same way: animals from two species, a species code not assigned yet, a
  species that does not match both animals, and entries the keeper marked Skip. The
  **Show every calendar entry** tick still reveals every row and its own reason.
- **What counts as `a x b` without a prefix.** Only one standalone `x` (or `×`) between two names
  counts: case-insensitive, with any run of spaces around it. Exactly two names are required.
  `cross`, `to` and `with` are not separators without a species code, so ordinary free-text titles
  stay skipped. A prefixed title keeps the wider existing separator set unchanged. Titles like
  `Bred - Daisy cross Buck` or `Bred - Daisy x Buck x extra` are not read as pairings.

### Real export run — 2026-12-15

The 469 entries of Kim’s real export were run through the reader without copying the file into the
repo. Names below are stand-ins; the counts are from her file.

- **Before this second pass:** 51 pairings matched against a herd holding one animal per distinct
  name on the pairing sides (33 names, excluding `?` placeholders). 418 stayed skipped: 402 were not
  a pairing, 13 were read as an unassigned species code (all were `Box - …` titles, including one
  `Box in with …` note), and 3 pairing titles reached a `?` placeholder and could not settle a
  species. Date-prefixed Bred titles and the leading-note pairing stayed unparsed.
- **After this second pass:** 54 pairings ready, 415 skipped: 412 not a pairing, 3 species not
  settled (a `?` placeholder name matches no animal), and none in the other skip kinds.
- **Shapes now handled:** `Bred - a x b` and `Due - a x b` in mixed case; a capital `X` as the
  separator; names with `#`, spaces and mixed case (`Clover #2` matches `clover #2`); a date prefix
  before Bred (`11/22 Bred - Clover #2 x Bright Star 3`); and a parenthetical leading note that says
  when to breed (`(Hope To Breed Today) Clover #2 x Bright Star 3`).
- **Still skipped as non-pairings:** `Box - Clover #2 x Bright Star 3` and `Box in with Clover #2`
  now stay unparsed instead of pretending `Box` is a species code. Chores, shows, animal swaps,
  notes, kindling and due reminders, and one bare `Name x Name` with no Bred/Due marker stay
  unparsed. A `?` placeholder keeps its row skipped with a plain reason.
- **Strictness kept:** a date-prefixed or note-prefixed pairing with one name missing from the herd
  stays `species-not-settled` (`"Missing Name" matches no animal in your herd…`), and a pair reaching
  two species stays `two-species`. Nothing unmatched is created silently.
### What is in flight

- Nothing.

### What waits on whom

- Nothing waits on another chat. Google sign-in and OAuth setup, the calendar export side and the
  other importers were not touched.

### Files touched

- `src/domain/calendarImportMatching.ts` — unprefixed title reader, animal-settled species, skip
  kinds and readable skip notes.
- `src/domain/calendarImportApply.ts` — a skipped no-code row carries its readable reason instead
  of `Code (none) is not assigned to a species yet.`
- `src/components/CalendarImportModal.tsx` — the plain no-pairings summary, the updated header
  scope sentence and the tick that still reveals every row.
- `src/components/settings-sync/CalendarSection.tsx` — the import copy names `Bred - Buck x Dam`
  and `Due - Buck x Dam` beside the prefixed shape.
- `src/domain/__tests__/calendarImportMatching.test.ts` — the failing-first CAL-UNPREFIXED-1
  checks, plus the updated no-code setting check.
- `src/components/__tests__/calendarImportModal.render.test.tsx` — the review with Kim’s Bred, Due
  and skipped shapes, and the plain no-pairings summary.
- `src/components/__tests__/settingsAndSyncScreenFlows.render.test.tsx` — the updated summary line
  for a fetched non-pairing entry.
- `docs/README.md`, this page.

### Next exact step

- Run the calendar import suite, `npx tsc --noEmit`, `npm run build` and `npm run verify:gates`,
  then land through the merge train with `npm run land`.

### Second pass — what changed after the real file

- `src/domain/calendarImportMatching.ts` — `PREFIXED_VERB` reads a date or short note before
  `Bred -`/`Due -`; `PAREN_NOTE_VERB` reads a parenthetical leading note that names breeding;
  `BOX_LABEL` keeps Box titles out of the species-code path. `calendarTitleDateKind` uses the same
  opening. `?` placeholders still fail normal herd matching and stay skipped.
- `src/domain/__tests__/calendarImportMatching.test.ts` — stand-in red-first tests for mixed-case
  prefixes, capital `X`, a date prefix, a leading note, one missing name and a Box label.
- The parser and tests only; no UI file changed.

### What a keeper sees

In the calendar review, a file of `Bred - Buck x Dam` and `Due - Buck x Dam` lines now matches the
pairings whose two animals are in the herd and one species. A `Due` row says its bred date is
worked back from the due date. A pairing with a missing name or two species stays skipped and says
why. A file with only chores, shows, notes or unsettled pairings reads as a plain account of what
was read and why each kind stayed skipped, with **Show every calendar entry** still available.

## PART 2 — FOR AI / DEVELOPERS

**Chat and plan:** the Freebuff chat on branch `freebuff/894c73df839025de17610022`; one job, no
claimed plan file.

**Done:**

1. `parseCalendarEventTitle` reads a leading verb (`bred`, `breed`, `bread`, `mated`, `covered`,
   `served`, `servicing`, `due`) with the unprefixed splitter before the code pattern, with or
   without `{ noCode: true }`. `splitPairing(rest, true)` uses `/\s+[x×]\s+/i` and requires exactly
   two parts; the prefixed path keeps `PAIR_SEPARATOR` (`x`, `×`, `cross`, `to`, `with`) and the old
   join behaviour unchanged.
2. `matchCalendarEvents` handles `parts.code === ''` by `findMatchesBySpecies` across the active
   herd's species. Both sides resolving to one same species sets `speciesName`; a missing name or a
   name/pair reaching two species returns `status: 'species-unknown'` with `skipKind`
   `'species-not-settled'` or `'two-species'` and a plain note. The old fallback species is used
   only for an unassigned prefixed code or a no-prefix name missing from the herd when
   `titlesHaveNoSpeciesCode` is on. `CalendarImportRow` gains optional
   `skipKind?: 'not-a-pairing' | 'species-not-settled' | 'two-species' | 'code-unassigned' |
   'animals-not-in-herd'`.
3. `resolveCalendarImportPlan` uses `row.note` for a skipped no-code row and keeps the existing
   unassigned-code sentence for a coded row.
4. `CalendarImportModal` computes `noPairingSummaryLines` when `pendingRows.length === 0` and
   renders the read count plus one plain line per skip kind; the normal count line is unchanged
   when pairings exist. The `Nothing matched` sentence became a neutral tick hint.

**Failing first:** the four tests in the `CAL-UNPREFIXED-1` describe block were added before the
code change and failed (4 failed, 19 passed) on the old tree; after the change the file is green.
The updated `calendarImportMatching.test.ts` check for a no-code title with the setting off now
expects `matched`, because Kim’s ruling changed that behaviour. The calendar import suite ran green
(10 files, 119 tests), including `calendarImportModal.render.test.tsx` and
`settingsAndSyncScreenFlows.render.test.tsx`; `npx tsc --noEmit` exited 0.

**Failing first — real-export shapes (2026-12-15):** the five tests in the stand-in describe block
failed before the second pass (4 failed, 25 passed: the mixed-case and capital-X case was already
green; date prefix, leading note, missing name and Box label were red). After the change
`calendarImportMatching.test.ts` is 29/29 green; the calendar import suite is 10 files / 100 tests
green and the other calendar files are 4 files / 46 tests green; `npx tsc --noEmit` exited 0.

**Done — second pass (2026-12-15):**
5. `unprefixedVerb` tries `LEADING_VERB`, `PREFIXED_VERB` (`^.+?\b(verb)\b\s*[-–—]+\s*(.*)$`)
   and `PAREN_NOTE_VERB` (`^\([^)]*\b(verb)\b[^)]*\)\s*(.*)$`) after the code path, and
   `BOX_LABEL` (`^\s*box\b/i`) returns null from `parseCalendarEventTitle` before any code read.
   `calendarTitleDateKind` asks the same helper first. Real-export run: 469 entries → 57 parsed
   pairing titles → 54 matched, 3 `species-not-settled` (`?` placeholders), 412 `unparsed`
   (`not-a-pairing`); 13 Box titles moved from `code-unassigned` to `not-a-pairing`, while 2
   date-prefixed Bred titles and 1 leading-note pairing moved from `unparsed` to `matched`.

**In flight:** nothing.

**Waits on whom:** nothing. `release.yml`, `deploy-pages.yml`, the Google sign-in/OAuth setup, the
calendar export and the Evans/Everbreed importers were not touched.

**Files touched:** as listed in PART 1.

**Next exact step:** the checks → `npm run build` → `npm run verify:gates` → `npm run land`.
Second pass: checks are green; build and `verify:gates` next, then `npm run land`.
