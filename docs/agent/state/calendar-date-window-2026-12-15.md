SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# Calendar date window and live picker — 2026-12-15

**Last-Edited Timestamp:** 2026-12-16
**Job:** ICS-DATE-WINDOW-1, ICS-PICKER-LOOKS-DEAD-1
**Branch:** `fix/calendar-window-2026-12-15`
**Base:** fresh `origin/main` at `91ac9ebb3`; `origin/main` merged before landing
**Result:** PASS — row 1 landed on `main` as `bc1ddba4d`; row 2 landed on `main` as `1c0f0cc79`. No wire entry was written or signed. Title-shape matching is untouched.

## PART 1 — FOR HUMANS

### Row 1 — ICS-DATE-WINDOW-1

A keeper now chooses a date window before the review. The default is **4 months back and 3 months ahead**;
the wider preset is **12 months back and 3 months ahead**; the `From date` and `To date` fields are free
dates for other species. The bounds are calendar months with month-end clamping, both edges are inclusive,
and an entry with no date is left out.

The matcher (`src/domain/calendarImportMatching.ts`) applies the window before matching and the apply
layer (`src/domain/calendarImportApply.ts`) enforces it again, so no entry outside the window enters the
review or the write. The review says in plain words how many entries the window left out:
`The date window left out 3 entries.`, `The date window left out 1 entry.`, or
`The date window left out no entries.` (including entries with no date).

**Clear outdated tasks** is on two doors:

1. **Import review** — inside the `Date window` card, above `Choose calendar file`.
2. **Species Master Task List** — in the task block header actions beside `Print list` and `Add Chore`.

Both doors use the same shared selector and show the same count and confirm. "Outdated" means an open
task (`completed: false`) with a valid due date strictly before today. Completed tasks, tasks due today
or later, and tasks with no date are kept. Clearing works on tasks the import made and tasks the keeper
made by hand. The confirm says how many will go:
`Clear 1 outdated task? It will be deleted.` or `Clear 2 outdated tasks? They will be deleted.` with
`Clear 1 task` / `Clear 2 tasks` and `Keep tasks`. The menu action reports `Cleared 1 outdated task.`

### Row 2 — ICS-PICKER-LOOKS-DEAD-1

The browser's bare `Choose File` line is replaced with a real **Choose calendar file** button. The `.ics`
input stays visually hidden for the button, with the accessible name `Calendar file (.ics)` for tests and
keyboard users. As soon as a file is picked, the dialog says
`Reading <file name>… This can take a moment for a large calendar.` and keeps that line until the review or
an error appears. The read has a 30-second timeout and a read failure line; both stop the busy line and
never fall back to a blank panel.

### Failed-first tests

Tests were written and run before production changes. The red run on the five touched test files failed
**10 tests of 90** across all five files: date-window helpers and filtering, apply-layer filtering, the
outdated selector, the review's window/left-out/clear controls, the Master Task List clear control, the
`Choose calendar file` button, and the busy sentence.

Final focused run: `npx vitest run` on the five files passes **90/90**. `npx tsc --noEmit` passes.

### Walk at 390 × 844

Walked in the Cloud browser on the local dev server at `390 × 844`:

- The import review showed `Date window`, the recent and wider presets, free dates, the outdated count,
  `Clear outdated tasks`, and the real `Choose calendar file` button. At the walk's local day the default
  showed `2026-08-15` to `2027-03-15` (4 months back, 3 months ahead); tests pinned `2026-12-16` and
  expect `2026-08-16` to `2027-03-16`.
- The review's confirm showed `Clear 1 outdated task? It will be deleted.` with `Clear 1 task` and
  `Keep tasks`.
- The Rabbit Master Task List showed `Clear outdated tasks` in its header. Its confirm showed the same
  count and wording beside the overdue sample task; pressing `Clear 1 task` showed
  `Cleared 1 outdated task.` and disabled the button.

Screenshots:

- `docs/agent/state/calendar-date-window-2026-12-15/390x844-import-picker.png` — the review with the
  real picker button and date window.
- `docs/agent/state/calendar-date-window-2026-12-15/390x844-import-clear-confirm.png` — the review's
  clear confirm with its count.
- `docs/agent/state/calendar-date-window-2026-12-15/390x844-task-list-clear-confirm.png` — the Master
  Task List's clear confirm with the same count and the overdue task behind it.

### Gates and room

| Check | Result |
| --- | --- |
| `npm run verify:gates` | PASS — every gate in the half is green |
| `npm run verify:chunks` | PASS — keeper 107 chunks, 629 edges, 371 KiB largest, 128 precache entries / 4,390 KiB, boot 25 / 1,212 KiB |
| `npm run verify:bundle-budget` | PASS — dev preview and keeper both under their ceilings |
| `npm run verify:contrast` | PASS — 66 pair measurements, lowest 3.11:1 |
| `npm run audit:docs -- --check` | PASS — 3,963 files scanned, 0 findings |
| `npm run verify:human-register` | PASS — 60 open rows (10 hard, 50 soft), 91 anchors |
| `npm run relock:boot -- --write` | Not needed — no boot-locked file changed |

Room after the final merge (no ceiling, budget or gate file raised):

- Keeper build: **107 chunks, 629 static edges, largest 371 KiB, 128 precache entries / 4,390 KiB,
  boot 25 chunks / 1,212 KiB**.
- Dev preview build: **114 chunks, 672 static edges, largest 372 KiB, 130 precache entries / 4,396 KiB,
  boot 25 chunks / 1,217 KiB** against the 131-entry and 1,217 KiB ceilings.
- The first budget run made a new shared `calendarImportTasks` chunk (132 dev preview precache entries,
  over the 131 cap). Moving `selectOutdatedTasks` into `taskMaster.ts` and re-exporting it from
  `calendarImportTasks.ts` kept the task list's existing module graph and removed that extra chunk; no
  ceiling changed.

### What still waits

- The later findings-only title-shape job is not started, by instruction. No matching rule was widened
  and no pair was guessed; a title that does not name both animals still matches nothing.
- No wire entry was written or signed, by instruction.

## PART 2 — FOR AI / DEVELOPERS

### Files changed

- `src/domain/calendarImportMatching.ts`: `CalendarImportDateWindow`,
  `calendarImportDateWindowPreset`, `shiftIsoDateByMonths`, `isCalendarImportDateInWindow`,
  `countCalendarImportEventsLeftOut`; optional `dateWindow` filters events in `matchCalendarEvents`.
- `src/domain/calendarImportApply.ts`: optional `dateWindow` skips outside-window rows before apply.
- `src/domain/taskMaster.ts`: `selectOutdatedTasks(tasks, todayIso)` (shared selector).
  `src/domain/calendarImportTasks.ts` re-exports it and remains the review's task-plan module; the task
  list imports it from `taskMaster` to avoid splitting a new chunk.
- `src/components/CalendarImportModal.tsx`: `todayIso` and `onDeleteTask` optional props; date window
  state and presets; source events kept separate from the derived filtered rows; left-out line; clear
  confirm and loop; real `Choose calendar file` button, hidden input, busy line, read timeout
  (`ICS_READ_TIMEOUT_MS = 30_000`) and read error.
- `src/components/SpeciesHubBlocks.tsx`: shared selector, count, clear confirm and loop in the Master
  Task List header, using the existing `tasks`, `today` and `store.deleteTask`.
- `src/components/ImportExportHubScreen.tsx`, `src/components/importExportHubStoreProps.ts`,
  `src/components/settings-sync/settingsSyncTypes.tsx`, `src/components/settingsScreenStoreProps.ts`,
  `src/components/settings-sync/CalendarSection.tsx`: pass the store's `deleteTask` into the modal as
  `deleteCalendarTask`/`onDeleteTask`, gated on `ics-calendar` in Settings and wired in the hub.
- `scripts/merge-integrity.json`: removed the stale `e154f7661b5c…` `taskMaster.ts` allowedDrops entry
  the gate named after the `taskMaster.ts` edit changed the current blob. No gate logic changed.
- Tests: `src/domain/__tests__/calendarImportMatching.test.ts`,
  `src/domain/__tests__/calendarImportApply.test.ts`,
  `src/domain/__tests__/calendarImportTasks.test.ts`,
  `src/components/__tests__/calendarImportModal.render.test.tsx`,
  `src/components/__tests__/speciesDashboardHub.render.test.tsx`.
- Generated: `KNOWLEDGE_BASE.md` refreshed with `npm run knowledge:write`; `docs/README.md` and
  `docs/agent/README.md` index this page. No boot-locked file changed.

### Commits and landing

- Row 1 code commit `2947cb347`; after the first queue was quarantined by the stale allowedDrops entry,
  the removal commit `0b8864a85` was cherry-picked with `origin/main` merged on a row-1-only branch.
  Row 1 landed on `main` in merge `bc1ddba4d` (queue `queue-1797386000000-cf8f14162`).
- Row 2 code commit `42b29e2ca` sits after row 1 on `fix/calendar-window-2026-12-15`, with `origin/main`
  merged before its own queue push so row 1 landed first. After one conflict in `docs/agent/README.md`
  and a fresh `origin/main` merge (`ea8989797`), row 2 landed on `main` in merge `1c0f0cc79`.
- Follow-up: `npm run land` could not push from this shell because no GitHub credentials are exposed
  there; the queue refs were pushed with `cloud_git` and the Merge Train reported
  `Landed on main as bc1ddba`.
