SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# MESSY-3 calendar entries in the review — 2026-12-16

**Last-Edited Timestamp:** 2026-12-16
**Chat:** `freebuff/18e3c4695fbbcb62366c80c2`
**Branch:** `freebuff/18e3c4695fbbcb62366c80c2`
**Base:** `origin/main` at `03ffb1048`; the branch also carries the earlier queued merge `9840f0112`
**Defect:** MESSY-3 in `MESSY_DATA_2026-12-16.md` — retired 2026-12-18; fixed in `93e65e2e6`; see docs/agent/state/findings-retirement-landed-2026-12-18.md

## PART 1 — FOR HUMANS

- **Chat and plan:** this chat owns MESSY-3 only. No plan file was claimed.
- **Done:** the calendar file reader now keeps a VEVENT with no `SUMMARY` as a skipped row with the
  reason `This calendar entry has no title, so there is nothing to save.`, and recovers a VEVENT
  with no `END:VEVENT` at the next `BEGIN:VEVENT` or the end of the file. The review of
  `calendar-defects.ics` now reads `5 entries in calendar-defects.ics · 3 matched · 3 ready · 2
  skipped` plus `The date window left out 1 entry.`, so all six VEVENTs are accounted for.
- **In flight:** none. The fix commit is `091aee692`; the docs, state page and screenshots commit
  follows it.
- **Waits on whom:** the landing waits on a fresh `origin/main` tip whose checks are successful,
  then the Merge Train.
- **Files touched:** `src/features/ics-calendar/icsReader.ts`,
  `src/domain/calendarImportMatching.ts`, `src/domain/calendarImportApply.ts`,
  `src/components/CalendarImportModal.tsx`,
  `src/features/ics-calendar/__tests__/icsReader.test.ts`,
  `src/components/__tests__/calendarImportModal.render.test.tsx`, `KNOWLEDGE_BASE.md`, this page,
  the MESSY findings page, the two README index rows, the wire entry for `bo` and the regenerated
  wire index, and three screenshots under `docs/agent/state/messy-3-calendar-entries-2026-12-16/`.
- **Next exact step:** land the branch through `npm run land` when the newest `origin/main` checks
  are green; if they are not, push the branch and report the tip.

## PART 2 — FOR AI / DEVELOPERS

- **Cause:** `parseIcsEvents` (`src/features/ics-calendar/icsReader.ts`, old lines 92-133) pushed
  only titled events inside `flush()` and called `flush()` only on `END:VEVENT`, so an untitled
  event was dropped inside the parser and an unclosed event was never flushed. The review dialog
  (`CalendarImportModal.tsx`) and `leftOutCount` both read only that event list.
- **Fix:** `parseIcsEntries` returns ordered `event` and `untitled` entries and flushes on the next
  `BEGIN:VEVENT` and at EOF; `parseIcsEvents` filters to titled events and keeps its old contract.
  `CalendarImportEventInput.skipReason` carries the untitled reason into `matchCalendarEvents`
  (`status: 'unparsed'`, `skipKind: 'missing-title'`), and `resolveCalendarImportPlan` reports it
  as skipped. `rowLabel` shows `Entry with no title` in the row, its decision label and the skipped
  list. MESSY-4 and MESSY-6 are untouched: the timed UTC entry still saves its timestamp, and the
  impossible date is still counted as `The date window left out 1 entry.`
- **Red first:** `npx vitest run src/features/ics-calendar/__tests__/icsReader.test.ts
  src/components/__tests__/calendarImportModal.render.test.tsx` on unmodified main failed 2 tests:
  the modal showed `3 entries in calendar-defects.ics · 2 matched · 2 ready · 1 skipped` instead of
  the expected `5 entries ... · 3 matched · 3 ready · 2 skipped`, and the parser returned
  `['next']` instead of `['unclosed-then-next', 'next']`. After the fix, the five calendar test
  files passed 76 tests.
- **Browser check:** built preview `assets/index-BxXEKRnK.js`, `commit: 091aee69`, `builtAt:
  2026-12-16T15:30:16.125Z`, `dev: false`, at 390 × 844 and 1280 × 900. Fresh Rabbit sample herd
  (293 sample animals), `Review a Calendar (.ICS) File`, fixture `calendar-defects.ics`: counts
  `5 entries · 3 matched · 3 ready · 2 skipped`, five rows with `Show every calendar entry`, the
  recovered `Bred - Firestorm x Tansy` on `2026-12-24`, `Entry with no title` on `2026-12-23` with
  its reason, and both skipped lines at the bottom. Screenshots:
  `docs/agent/state/messy-3-calendar-entries-2026-12-16/messy-3-review-counts-390.png`,
  `messy-3-review-skipped-390.png`, `messy-3-review-counts-1280.png`. No page errors; the two
  console errors were the known preview-tunnel manifest 403 and Cloudflare beacon CSP lines.
- **Checks:** recorded in the landing handoff for this branch. No prompt, scorecard, deploy file,
  budget, ceiling, keep-off list or `AskKim/Pedigree` file was touched.
