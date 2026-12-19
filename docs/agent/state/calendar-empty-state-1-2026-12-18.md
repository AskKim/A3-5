SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# State page — Settings calendar empty state, 2026-12-18

**Last-Edited Timestamp:** 2026-12-19
**Defect:** `CALENDAR-EMPTY-STATE-1` (row 1 of `empty-states-and-errors-2026-12-18.md`)
**Branch:** `freebuff/25408c2473e90dc2a090e31f`, from fresh `origin/main` `5c3731238`.

## PART 1 — FOR HUMANS

### The defect

On Settings → Calendar Integration & Task Alarms in an empty workspace, the task export row
showed only `0 open dated tasks available` next to a disabled `Export 0 Open Tasks (.ICS)`
button. It gave the count only. It did not say why the list was empty or what to do next.

### The fix

When there are no open dated tasks, the line now reads:

`No open task has a date yet, so add a date to a task in Tasks, then come back to export the calendar.`

The disabled `Export 0 Open Tasks (.ICS)` button and its label stay unchanged. When one or more
open dated tasks exist, the existing count line (`N open dated task(s) available`) stays unchanged.
No other screen, no error-message row, no layout structure and no boot ceiling, budget or gate was
changed.

### Red-first and passing tests

- Red: `npx vitest run src/components/__tests__/settingsAndSyncScreenFlows.render.test.tsx -t
  "CALENDAR-EMPTY-STATE-1"` on the unchanged source — **1 failed | 48 skipped**; the new sentence
  was not rendered.
- Green: the same focused run after the fix, and still at the current tip — **1 passed | 48 skipped**
  (49 tests); the `-t "CALENDAR-EMPTY-STATE-1"` filter selects only the new test. `npx tsc --noEmit`
  exited 0.

### Browser walk

Fresh empty workspace (Getting Started → Finish setup with empty workspace) on the local Vite dev
server at the chat preview hostname, 390 × 844 and 1280 × 900:

- The new sentence is visible at both widths.
- The disabled `Export 0 Open Tasks (.ICS)` button is visible at both widths.
- No horizontal overflow at either width.
- Screenshots were looked at at both widths; the sentence wraps inside the existing row and the
  button stays below it in the same row container.

### Files touched

- `src/components/settings-sync/CalendarSection.tsx` — empty-task line now explains why and next.
- `src/components/__tests__/settingsAndSyncScreenFlows.render.test.tsx` — red-first
  `CALENDAR-EMPTY-STATE-1` render test.
- This state page and its README rows in `docs/README.md` and `docs/agent/README.md`.
- `docs/agent/team/wire/chats.md` — `chats` wire entry.
- `KNOWLEDGE_BASE.md` — generated footprint counts.
- `docs/agent/team/wire/INDEX.md` — rebuilt wire index.

No `AskKim/Pedigree`, `release.yml`, live deploy, gate, ceiling, budget, prompt or master prompt
was changed.

## PART 2 — FOR AI / DEVELOPERS

- Source anchor: `src/components/settings-sync/CalendarSection.tsx:823-843` in the walked tree.
- The line is a ternary on `openDatedTasks.length === 0`; the count interpolation and the button
  props are untouched.
- Test: `src/components/__tests__/settingsAndSyncScreenFlows.render.test.tsx`, case
  `CALENDAR-EMPTY-STATE-1 explains why no dated chores are available and what to do next`. It
  renders a snapshot whose tasks are all open with `dueDateIso: ''`, pins the exact sentence, checks
  `0 open dated tasks available` is gone, and checks the disabled `Export 0 Open Tasks (.ICS)`
  button.
