SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# Dev — State: calendar titles with no species code

**Last-Edited Timestamp:** 2026-12-14

## PART 1 — FOR HUMANS

This is the state page for Kim's own calendar entries — `Bred - Daisy x Buck` and `Due - Daisy x Buck`.
They carry no species prefix, so before this work every one of her rows came back `species-unknown`
and could not be placed.

### Chat and plan

- Chat: the Freebuff run on branch `freebuff/86ad8e65ac22c6af0ed2b3dc`.
- Plan: Phase 1 of the calendar follow-up. No `workorder-*` plan file is claimed; this page is its
  record.

### What is done

- A new setting, **My calendar titles have no species code**, off by default.
- When it is on, a title with no recognised code belongs to the species picked beside it, and the
  first word is read as the pairing verb.
- `Bred`, `bred`, `bread` and `breed` all work with no prefix; `Due` writes the due date, and the bred
  date is worked back from the species' gestation.
- With the setting off, a title with no code stays `species-unknown` and is kept.

### What is in flight

- Nothing.

### What waits on whom

- Nothing. Phase 2 (the tasks a breeding implies) starts only after this lands.

### Files touched

- `src/domain/calendarImportSettings.ts` — the two new settings and the fallback species rule.
- `src/domain/calendarImportMatching.ts` — the no-code title grammar and the due-date reading.
- `src/domain/calendarImportApply.ts` — the bred date worked back from a due entry.
- `src/components/CalendarImportModal.tsx` — the due-entry note and the species profiles it passes on.
- `src/components/settings-sync/CalendarSection.tsx` — the checkbox and the species picker.
- `docs/agent/state/calendar-import-no-code.md` — this page.

### Next exact step

- Run the calendar checks, `tsc --noEmit` and `npm run verify:gates`, then land through the merge
  train with `npm run land`.

### What a keeper sees

Settings → Calendar & Alarms → **Calendar import matching**. A new checkbox reads **My calendar
titles have no species code**. Tick it, and a species picker appears beside it, already showing the
only species when the herd has one. Then open the review with a file of `Bred - Daisy x Buck` lines:
each row shows its species, its two animals and three answers, and a `Due - Daisy x Buck` row says
its bred date is worked back from the due date.

## PART 2 — FOR AI / DEVELOPERS

**Chat and plan:** the Freebuff chat on branch `freebuff/86ad8e65ac22c6af0ed2b3dc`; Phase 1 of the
calendar follow-up, no claimed plan file.

**Done:**

1. `CalendarImportSettings` gains `titlesHaveNoSpeciesCode` (default `false`) and
   `defaultSpeciesName` (default `''`). `calendarImportFallbackSpecies` returns the picked species,
   or the only species when the herd has exactly one, and `''` when the setting is off.
2. `parseCalendarEventTitle(summary, { noCode: true })` reads a leading verb (`bred`, `breed`,
   `bread`, `mated`, `covered`, `served`, `due`) before the species-code pattern, because `Due` is
   three letters and the code pattern would otherwise read it as a code. The matcher always parses
   this way; the setting only decides whether a fallback species is used.
3. `calendarTitleDateKind` says `due` for a title whose first word (or first word after a code) is
   `due`; `resolveCalendarImportPlan` then works the bred date back by the species' gestation days.
4. The Settings calendar section carries the checkbox and the species picker; the picker shows the
   effective fallback, so a one-species herd is pre-picked without writing anything.

**In flight:** nothing.

**Waits on whom:** nothing. The Calendar screen, the keep-off list, the Evans and Everbreed
importers, workflows, `release.yml`, `deploy-pages.yml` and the live repo were not touched.

**Files touched:** as listed in PART 1, plus the extended checks
`src/domain/__tests__/calendarImportSettings.test.ts`,
`src/domain/__tests__/calendarImportMatching.test.ts` and
`src/domain/__tests__/calendarImportApply.test.ts`.

**Next exact step:** the checks → `tsc --noEmit` → `npm run verify:gates` → `npm run land`.
