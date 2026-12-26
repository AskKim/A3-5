# WO-11: Task Snooze & One-Tap "Push Overdue" Batch

- **Bucket:** `Now` (keeper build — `tasks` is `active`) | **Slices:** 1
- **Baseline:** Read `WO-COMMON.md` once first. Below: WO-specific only.

## Goal
Add quick **`Tomorrow`**, **`+3d`**, and **`+1 wk`** snooze chips on overdue/today tasks in `TasksScreen`, plus a single **`Push all overdue to Tomorrow (N)`** batch action.

## Read first
1. `src/components/TasksScreen.tsx` (lines 40–115 for `onSaveTask`/`dueDateIso`/`todayIso`, plus grep where task row action buttons render)

## Do NOT
- Do NOT break the existing `Undo` flow for ticked tasks in `TasksScreen.tsx`.
- Do NOT reintroduce a `>7-day` overdue cap (already fixed).
- Do NOT use `new Date(iso).toISOString()` or silently roll over impossible dates (e.g. `2026-02-30`).

## Spec
- **Pure helper `src/domain/taskSnooze.ts`** (zero DOM/React imports):
  ```ts
  /** Validates YYYY-MM-DD (rejects impossible dates) and adds whole calendar days via Date.UTC(y, m - 1, d + days). */
  export function addLocalIsoDays(baseIso: string, days: number): string | null;
  export function listOverdueTasks<T extends { dueDateIso?: string; completed?: boolean }>(
    tasks: readonly T[], todayIso: string
  ): T[];
  ```
  - **Date math:** Parse `YYYY-MM-DD`, verify calendar validity (reject impossible dates by returning `null`, never silently rolling over), add days with `Date.UTC(y, m - 1, d + days)`, format back `YYYY-MM-DD`.
  - **Snooze base:** Always compute from **`todayIso`** (never from an old overdue date): `Tomorrow` = `+1`, `+3d` = `+3`, `+1 wk` = `+7`.
  - **Scope & recurrence:** Confirm tasks are scoped to the active species before batching; if recurring tasks exist, snooze affects **this occurrence only** (state in UI copy).
- **UI (`TasksScreen.tsx`):**
  - On **incomplete** tasks with valid `dueDateIso && dueDateIso <= todayIso`: render `flex-wrap` pills `Tomorrow`, `+3d`, `+1 wk` calling existing `onSaveTask` (keep all other fields intact).
  - Above overdue group (only when `overdueTasks.length >= 2`): **`Push all overdue to Tomorrow (N)`** → inline confirm bar (`"Move N overdue tasks to <readable Tomorrow>?"` + **`Move N tasks`** + **`Cancel`**) → live status `"Moved N tasks to <date>."`

## Slices
- **Slice A:** Create `src/domain/taskSnooze.ts` + Vitest tests (month/year/leap boundaries, DST/timezone safety, impossible-date rejection, `todayIso` base, overdue boundary) + wire pills & batch confirm in `TasksScreen.tsx`.

## A11y (delta from WO-COMMON)
- Each snooze button includes task title: `aria-label="Snooze <title> to tomorrow"` (and `+3 days` / `+1 week`).
- Batch confirm: `role="region"`, focus `Cancel`, `Escape` cancels. Keep existing `"Overdue:"` text prefix.

## Verify & Acceptance
`npm run verify:fast && npm run verify:a11y-targets && npm run verify:reflow && npm run verify:layers && npm run build`
Browser (`360px` + `1280px`): create 2 overdue tasks, tap `+3d` on one (moves to `todayIso + 3`), then run `Push all overdue to Tomorrow`.
- [ ] Base is `todayIso`, never old due date  [ ] DST/leap/invalid-date tests pass  [ ] Batch confirm lists count  [ ] Existing Undo intact.

## Stop if
Recurrence semantics are unclear in `TasksScreen.tsx` — snooze single tasks only and report the batch ambiguity.
