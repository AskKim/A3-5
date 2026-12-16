SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# Open-filter home and calendar fetched-entry window — 2026-12-16

**Last-Edited Timestamp:** 2026-12-16
**Jobs:** OPEN-FILTER-ONE-HOME-1, CALENDAR-PICKER-COPY-1
**Branch:** `freebuff/ae8af607f6c4bbf3fbea2f2b`
**Base:** `origin/main` at `95093e723`

## PART 1 — FOR HUMANS

### OPEN-FILTER-ONE-HOME-1

Failing check: `src/domain/__tests__/openTaskRule.test.ts`, test
`leaves the open-chore filter in the owner and nowhere else`.

Cause: `selectOutdatedTasks` in `src/domain/taskMaster.ts` wrote `!task.completed` by hand at
line 282. The open-chore rule has one home in `src/domain/models/helpers.ts` (`isTaskOpen`).

Fix: `selectOutdatedTasks` now calls `isTaskOpen(task)` and keeps its existing valid-date and
before-today checks. Completed tasks, tasks due today or later, and undated tasks are still kept.
The existing test was not edited.

### CALENDAR-PICKER-COPY-1

Failing check: `src/components/__tests__/settingsAndSyncScreenFlows.render.test.tsx`, test
`reviews the fetched Google entries in the calendar-import dialog`.

Cause: the fetched-entry review still exists in `CalendarImportModal`. The dialog heading is
`Import from a calendar file`, and its summary line still reads
`Read 1 entry in Google Calendar — no breeding pairings ready.` The fetched event was dropped before
that line because its `startIso` was `2026-12-04T09:30:00Z`, while the new date window accepted only
`YYYY-MM-DD`. The dialog said `The date window left out 1 entry.` and
`No entries in “Google Calendar” are inside the date window. Widen the dates to review them.`

The assertion was not stale and the picker did not replace the review. The window now reads the
calendar day from an ISO date-time (and still accepts plain dates), so the fetched entry is inside
the window. The visible line and the test assertions were kept; the test file was not edited.

## PART 2 — FOR AI / DEVELOPERS

### Failing first (red proof, before edits)

`npx vitest run src/domain/__tests__/openTaskRule.test.ts src/components/__tests__/settingsAndSyncScreenFlows.render.test.tsx`

- `openTaskRule.test.ts` failed: `expected [ 'src/domain/taskMaster.ts:282' ] to deeply equal []`.
- `settingsAndSyncScreenFlows.render.test.tsx` failed: dialog text did not contain
  `Read 1 entry in Google Calendar — no breeding pairings ready.`; it showed the dialog with
  `The date window left out 1 entry.` and `No entries in “Google Calendar” are inside the date window.`
- Total on the red tree: 2 failed, 50 passed.

### Files changed

- `src/domain/taskMaster.ts`: import `isTaskOpen` from `./models`; use it in
  `selectOutdatedTasks`.
- `src/domain/calendarImportMatching.ts`: `isCalendarImportDateInWindow` takes the day portion of an
  ISO date-time (`YYYY-MM-DDT...`) before validating and comparing with the inclusive window edges.
- `docs/agent/state/open-filter-and-calendar-picker-2026-12-16.md`: this page.
- `docs/README.md` and `docs/agent/README.md`: index rows for this page.
- `KNOWLEDGE_BASE.md`: regenerated with `npm run knowledge:write` after the two source edits.

No test file, budget, ceiling, gate, deploy file, prompt or boot-locked file was changed.

### Proof on the fixed tree

- Focused run: 2 files passed, 52 tests passed.
- `npx tsc --noEmit`: exit 0.
- `npm run build`: exit 0.
- `npm run verify:gates`: PASS.
- Focused run again on the merged tree: 2 files passed, 52 tests passed.
