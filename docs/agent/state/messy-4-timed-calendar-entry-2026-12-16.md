SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# MESSY-4 timed calendar entry saves its calendar day — 2026-12-16

**Last-Edited Timestamp:** 2026-12-16
**Chat:** `freebuff/8efc79d940aae0b29156e50e`
**Branch:** `freebuff/8efc79d940aae0b29156e50e`
**Base:** `origin/main` at `ea6e931f7`
**Defect:** MESSY-4 in `MESSY_DATA_2026-12-16.md` — retired 2026-12-18; fixed in `93e65e2e6`; see docs/agent/state/findings-retirement-landed-2026-12-18.md
**Fix commit:** `7a9b9cde9`

## PART 1 — FOR HUMANS

- **Chat and plan:** this chat owns MESSY-4 only. No plan file was claimed.
- **Cause:** the `.ics` reader keeps `DTSTART:20261222T143000Z` as the full instant
  `2026-12-22T14:30:00Z`. `matchCalendarEvents` copied that string into `row.dateIso`, and
  `resolveCalendarImportPlan` set `bredDateIso = row.dateIso` for a `Bred` entry. `addDaysIso` then
  split the timestamp on `-`, read `22T14:30:00Z` as `NaN`, and returned `''`, so the due date was
  empty, the ledger read `Due Unset`, and no chores were planned.
- **Date rule chosen:** a breeding date is a calendar day (`YYYY-MM-DD`), and the app already uses
  the keeper's local calendar day in `todayDateIso()`. A timed entry with `Z` or an offset is a real
  instant, so the import now takes that instant's day in the keeper's own timezone. A floating
  date-time keeps the written wall-clock day. An all-day `VALUE=DATE` entry keeps its date unchanged.
- **Done:** `calendar-defects.ics` UID `cal-timed-match` now shows `2026-12-22` in the review with
  `Adds 6 chores: ...`. After create, the ledger reads `Bred Dec 22, 2026 · Due Jan 22, 2027`, the
  six chores are scheduled, and the hub counts the timed pairing's chores. MESSY-3 stays fixed;
  MESSY-6 is untouched.
- **In flight:** none. The code and test are in `7a9b9cde9`; docs and screenshots follow.
- **Waits on whom:** the landing waits on a fresh `origin/main` tip whose checks are successful,
  then the Merge Train.
- **Files touched:** `src/domain/calendarImportMatching.ts`, `src/domain/calendarImportApply.ts`,
  `src/domain/__tests__/calendarImportMessy4.test.ts`, `KNOWLEDGE_BASE.md`, this page, the MESSY
  findings page, the two README index rows, the wire entry for `bo` and the regenerated wire index,
  and three screenshots under `docs/agent/state/messy-4-timed-calendar-entry-2026-12-16/`.
- **Next exact step:** land the branch through `npm run land` when the newest `origin/main` checks
  are green; if they are not, push the branch and report the tip.

## PART 2 — FOR AI / DEVELOPERS

- **Cause (file and lines):** `src/features/ics-calendar/icsReader.ts` `normalizeIcsDate` lines 55-59
  returned the full TIMESTAMP for `DTSTART:20261222T143000Z`; `src/domain/calendarImportMatching.ts`
  `matchCalendarEvents` line 485 copied `event.dateIso` into `row.dateIso`;
  `src/domain/calendarImportApply.ts` `resolveCalendarImportPlan` lines 205-206 set
  `bredDateIso = row.dateIso` unchanged. `addDaysIso` in `src/domain/models/helpers.ts` then returned
  `''` for the date-time, so `expectedDueDateIso` and every milestone date were empty.
- **Fix:** `calendarImportDayIso` in `src/domain/calendarImportMatching.ts` converts an entry date to
  the keeper's calendar day using local getters for a zoned date-time (matching `todayDateIso`),
  the written day for a floating date-time, and the date for an all-day value. `matchCalendarEvents`
  stores that day on the row and uses it for the window check; `isCalendarImportDateInWindow` uses
  the same day; `resolveCalendarImportPlan` converts `row.dateIso` again before computing a bred or
  due date. The all-day path is unchanged, and an impossible date such as `2026-12-32` still fails
  the date check (MESSY-6).
- **Red first:** `npx vitest run src/domain/__tests__/calendarImportMessy4.test.ts` on unmodified main
  failed 2 tests: `expected '2026-12-22T14:30:00Z' to be '2026-12-22'` and
  `expected '2026-12-22T14:30:00' to be '2026-12-22'` (verified on `ea6e931f7` before the fix).
  After the fix, the new test and the five existing calendar/reader files passed 78 tests.
- **Browser check:** built preview `assets/index-DOJM9Tn9.js`, `commit: ea6e931f`, `builtAt:
  2026-12-16T16:34:26.475Z`, `dev: false`, at 390 × 844. Fresh Rabbit sample herd (293 sample
  animals), `Review a Calendar (.ICS) File`, fixture `calendar-defects.ics`: review read
  `5 entries in calendar-defects.ics · 3 matched · 3 ready · 2 skipped` with
  `The date window left out 1 entry.` The timed row read `Bred - Firestorm x Ember Cross`,
  `2026-12-22`, and `Adds 6 chores: ...` (Jan 5 through Mar 5, 2027). After `Create 3 pairings`
  (`Created 3 breeding records. 2 entries skipped.`), Hub read `6 breedings` and `25 chores` (7 + 18
  from the three pairings), the Breeding ledger read `Copper Creek Rabbitry Ember Cross × Copper
  Creek Firestorm` / `Bred Dec 22, 2026 · Due Jan 22, 2027`, and Tasks listed all six Ember Cross
  chores. Screenshots:
  `docs/agent/state/messy-4-timed-calendar-entry-2026-12-16/messy-4-review-390.png`,
  `messy-4-ledger-390.png`, `messy-4-chores-390.png`.
- **Checks:** recorded in the landing handoff for this branch. No prompt, scorecard, deploy file,
  budget, ceiling, keep-off list or `AskKim/Pedigree` file was touched.
