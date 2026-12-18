SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# MESSY-6 impossible calendar date is skipped with a reason — 2026-12-16

**Last-Edited Timestamp:** 2026-12-16
**Chat:** `freebuff/b6b0894e892c2bb018c61707`
**Branch:** `freebuff/b6b0894e892c2bb018c61707`
**Base:** `origin/main` at `eb497beb6`; the branch also carries the landed MESSY-3 and MESSY-4 merges (`d21529d81`) and merged fresh `origin/main` `6cd288c4e` (which carried MESSY-1 and an earlier MESSY-6 landing `93e65e2e6`)
**Defect:** MESSY-6 in `MESSY_DATA_2026-12-16.md` — retired 2026-12-18; fixed in `93e65e2e6`; see docs/agent/state/findings-retirement-landed-2026-12-18.md
**Fix commit:** `f126c708f`

## PART 1 — FOR HUMANS

- **Chat and plan:** this chat owns MESSY-6 only. No plan file was claimed.
- **Cause:** `normalizeIcsDate` keeps `DTSTART;VALUE=DATE:20261232` as `2026-12-32`. That is not a
  real calendar day, so `isCalendarImportDateInWindow` rejects it and the date-window filter drops
  the row. `countCalendarImportEventsLeftOut` then counts the same rejection as left out by the
  date window, and the dialog says `The date window left out 1 entry.` even though the shown window
  includes all of December 2026.
- **Behaviour chosen:** an impossible date is skipped with the plain reason `This calendar entry has
  a date that could not be read, so there is nothing to save.` It is a review row like the other
  skipped rows, including the skipped list at the bottom, and it is not counted as outside the date
  window. Real out-of-window entries still count, and entries with no date still count as before.
- **Done:** `calendar-defects.ics` now reviews as
  `6 entries in calendar-defects.ics · 3 matched · 3 ready · 3 skipped` with
  `The date window left out no entries.` The bad-date row shows `Bred - Firestorm x Tansy` on
  `2026-12-32` with its reason, and the skipped list names it.
- **In flight:** none. The code and tests are in `f126c708f`; docs, state page, wire entry and
  screenshots follow.
- **Waits on whom:** the landing waits on a fresh `origin/main` tip whose checks are successful,
  then the Merge Train.
- **Files touched:** `src/domain/calendarImportMatching.ts`, `src/domain/calendarImportApply.ts`,
  `src/components/CalendarImportModal.tsx`,
  `src/domain/__tests__/calendarImportMessy6.test.ts`,
  `src/components/__tests__/calendarImportMessy6.render.test.tsx`,
  `src/components/__tests__/calendarImportModal.render.test.tsx`, `KNOWLEDGE_BASE.md`, this page,
  the MESSY findings page, the two README index rows, the wire entry for `bo` and the regenerated
  wire index, and four screenshots under
  `docs/agent/state/messy-6-impossible-calendar-date-2026-12-16/`.
- **Next exact step:** land the branch through `npm run land` when the newest `origin/main` checks
  are green; if they are not, push the branch and report the tip.

## PART 2 — FOR AI / DEVELOPERS

- **Cause (file and lines):** `src/features/ics-calendar/icsReader.ts` `normalizeIcsDate` returned
  `2026-12-32` for `20261232`; `src/domain/calendarImportMatching.ts` `matchCalendarEvents` gated
  rows through `isCalendarImportDateInWindow`, whose `parseIsoDateParts` rejected the impossible
  day and dropped the row; `countCalendarImportEventsLeftOut` counted that same rejection as left
  out; `src/components/CalendarImportModal.tsx` `leftOutMessage` printed the single
  `The date window left out 1 entry.` sentence.
- **Fix:** `isCalendarImportDateUnreadable` and
  `CALENDAR_IMPORT_UNREADABLE_DATE_REASON` live in `src/domain/calendarImportMatching.ts`.
  `countCalendarImportEventsLeftOut` excludes unreadable dates while still counting real
  out-of-window and no-date entries. `matchCalendarEvents` keeps an unreadable-date event as
  `status: 'unparsed'`, `skipKind: 'unreadable-date'` with the reason, so the review lists it like
  other skipped rows; `resolveCalendarImportPlan` reports the same reason before the window check.
  The dialog's no-pairing summary counts this skip kind too. The MESSY-3 modal test was updated
  from the old buggy MESSY-6 counts to the fixed counts; no assertion was weakened and no existing
  test was deleted.
- **Red first:** on unmodified main,
  `npx vitest run src/domain/__tests__/calendarImportMessy6.test.ts src/components/__tests__/calendarImportMessy6.render.test.tsx`
  failed 3 tests: the modal expected `6 entries in calendar-defects.ics · 3 matched · 3 ready · 3
  skipped` but showed `5 entries in calendar-defects.ics · 3 matched · 3 ready · 2 skipped` with
  `The date window left out 1 entry.`, and the domain left-out count returned `2` instead of `1`.
  After the fix, seven focused calendar/reader files passed 73 tests.
- **Browser check:** built preview `assets/index-CcmLOkP7.js`, `builtAt:
  2026-12-16T17:06:45.343Z`, `dev: false` (the build's `build.json` commit field is `d21529d8`
  because the local build ran just before the fix commit), at 390 × 844 and 1280 × 900. Fresh
  Rabbit sample herd, `Review a Calendar (.ICS) File`, fixture `calendar-defects.ics`: the review
  read `6 entries in calendar-defects.ics · 3 matched · 3 ready · 3 skipped` and
  `The date window left out no entries.` With `Show every calendar entry` ticked, six rows were
  shown; the bad-date row read `Bred - Firestorm x Tansy`, `2026-12-32`, and
  `This calendar entry has a date that could not be read, so there is nothing to save.` The skipped
  list named `Skipped Bred - Firestorm x Tansy — This calendar entry has a date that could not be
  read, so there is nothing to save.` alongside the other two skipped entries. No page errors and
  no console errors. Screenshots:
  `docs/agent/state/messy-6-impossible-calendar-date-2026-12-16/messy-6-review-counts-390.png`,
  `messy-6-bad-date-row-390.png`, `messy-6-skipped-list-390.png`, and
  `messy-6-review-counts-1280.png`.
- **Checks:** recorded in the landing handoff for this branch. No prompt, scorecard, deploy file,
  budget, ceiling, keep-off list or `AskKim/Pedigree` file was touched.
