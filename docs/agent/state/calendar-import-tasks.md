SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# Dev — State: the chores a breeding implies

**Last-Edited Timestamp:** 2026-12-14

## PART 1 — FOR HUMANS

This is the state page for Phase 2 of the calendar follow-up: when a calendar row saves a breeding,
the keeper is offered the chores that breeding implies — the due-date check, palpation, kindling and
weaning — and a chore that is already on that animal and that day is linked, never added twice.

### Chat and plan

- Chat: the Freebuff run on branch `freebuff/86ad8e65ac22c6af0ed2b3dc`.
- Plan: Phase 2 of the calendar follow-up. No `workorder-*` plan file is claimed; this page is its
  record.

### What is done

- The review shows, on each row that will save a pairing, the chores it adds and their dates.
- A chore already on that animal and that day is named as linked, not added.
- The store's breeding cascade skips a chore an existing task already covers, so the count of chores
  does not grow twice for the same day.

### What is in flight

- Nothing.

### What waits on whom

- Nothing.

### Files touched

- `src/domain/taskMaster.ts` — the rule that says an existing chore covers an implied one.
- `src/domain/calendarImportTasks.ts` — the plan the review shows, new.
- `src/hooks/workspaceStore/useBreeding.ts` — the cascade skips a covered chore.
- `src/components/CalendarImportModal.tsx` — the chore lines on each row.
- `src/components/calendarImportWrite.ts` — the import asks for the dedupe.
- `src/components/settings-sync/CalendarSection.tsx` and `src/components/ImportExportHubScreen.tsx` —
  the tasks the review reads.
- `docs/agent/state/calendar-import-tasks.md` — this page.

### Next exact step

- Run the new checks, `tsc --noEmit` and `npm run verify:gates`, then land through the merge train.

### What a keeper sees

In the calendar review, a row that will save a pairing now lists the chores it adds, with their dates
— for example **Palpation Check**, **Kindling Check** and **Wean kits**. A chore that is already on
that animal and that day reads **already on your list — linked, not added**, and pressing **Create**
leaves the chore count for that day unchanged.

## PART 2 — FOR AI / DEVELOPERS

**Chat and plan:** the Freebuff chat on branch `freebuff/86ad8e65ac22c6af0ed2b3dc`; Phase 2 of the
calendar follow-up, no claimed plan file.

**Done:**

1. `findCoveringTask` in `src/domain/taskMaster.ts` is the one rule: an existing task covers an
   implied one when the due date matches and either the animal link matches, the animal's name is in
   the existing title, or the titles match. It is the rule both the review and the store use.
2. `planCalendarImportTasks` in `src/domain/calendarImportTasks.ts` runs the same
   `generateCascadedTasksForBreeding` the Breeding page uses, and splits the result into `create` and
   `linked`.
3. `logBreedingWithCascade` takes `dedupeCascadedTasks`; with it on, a cascaded chore an existing task
   covers is not saved, so an import never doubles a chore the keeper already has.
4. The review shows both lists per row; the writer asks for the dedupe.

**In flight:** nothing.

**Waits on whom:** nothing. The Calendar screen, the keep-off list, the Evans and Everbreed
importers, workflows, `release.yml`, `deploy-pages.yml` and the live repo were not touched.

**Files touched:** as listed in PART 1, plus the new checks
`src/domain/__tests__/calendarImportTasks.test.ts` and
`src/hooks/__tests__/calendarImportTaskDedupe.test.ts`.

**Next exact step:** the checks → `tsc --noEmit` → `npm run verify:gates` → `npm run land`.
