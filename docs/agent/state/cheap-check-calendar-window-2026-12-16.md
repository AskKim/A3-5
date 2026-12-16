SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# Cheap check — calendar day window accepts fetched ISO date-times

**Last-Edited Timestamp:** 2026-12-16
**Job:** 16 — one cheap check that would have caught a defect found this week
**Branch:** `job-16-cheap-check`
**Check commit:** `77f97c149`

## PART 1 — FOR HUMANS

**Defect:** `CALENDAR-PICKER-COPY-1`, fixed in `e0716be9c` and recorded in
`docs/agent/state/open-filter-and-calendar-picker-2026-12-16.md` (a state page rather than a
`docs/agent/findings/` page). Fetched Google Calendar entries carry an ISO date-time
(`2026-12-04T09:30:00Z`), while `isCalendarImportDateInWindow` accepted only `YYYY-MM-DD`. The
fetched entry was dropped before the review and the dialog said `The date window left out 1
entry.` instead of listing the entry.

**Check:** one domain test added to `src/domain/__tests__/calendarImportMatching.test.ts`:
`keeps fetched Google ISO date-time entries in the day window and still drops outside entries`.
The test comment names the defect and its record page. It checks ISO date-times inside and on
both inclusive window edges, checks ISO date-times outside are still dropped, and checks
`matchCalendarEvents` and `countCalendarImportEventsLeftOut` keep the fetched entry. The whole
file runs in about 0.3 s: no render, browser or build.

### Red on the old code

Pre-fix worktree at `945f1f4ae` (parent of `e0716be9c`):
`npx vitest run src/domain/__tests__/calendarImportMatching.test.ts` exited 1.

```
 FAIL  |node-shared| src/domain/__tests__/calendarImportMatching.test.ts > calendar import date window > keeps fetched Google ISO date-time entries in the day window and still drops outside entries
AssertionError: expected false to be true // Object.is equality

- Expected
+ Received

- true
+ false

 ❯ src/domain/__tests__/calendarImportMatching.test.ts:405:78
    405|     expect(isCalendarImportDateInWindow('2026-12-04T09:30:00Z', dateWi…

 Test Files  1 failed (1)
      Tests  1 failed | 31 passed (32)
   Duration  406ms
```

### Green on current `main`

Base `origin/main` `10664298f`; branch `job-16-cheap-check`:
`npx vitest run src/domain/__tests__/calendarImportMatching.test.ts` exited 0.

```
 ✓ |node-shared| src/domain/__tests__/calendarImportMatching.test.ts (32 tests) 24ms

 Test Files  1 passed (1)
      Tests  32 passed (32)
   Duration  313ms
```

## PART 2 — FOR AI / DEVELOPERS

### Scope and files

- Base: fresh `origin/main` `10664298f`; branch `job-16-cheap-check`.
- Check commit: `77f97c149` — `src/domain/__tests__/calendarImportMatching.test.ts` plus the
  hook-regenerated `KNOWLEDGE_BASE.md`. One test added; no source file changed.
- Docs: this state page, its row in `docs/README.md` and its row in `docs/agent/README.md`.
- No protected file, budget, ceiling, gate, deploy file, prompt or AskKim/Pedigree file was touched.

### Reproduction commands

Red, in a detached worktree at pre-fix `945f1f4ae` with the new test file copied in:

```
npx vitest run src/domain/__tests__/calendarImportMatching.test.ts
# exit 1: 1 failed | 31 passed (32), 406ms
# AssertionError: expected false to be true at calendarImportMatching.test.ts:405
```

Green, on the branch (base `10664298f`):

```
npx vitest run src/domain/__tests__/calendarImportMatching.test.ts
# exit 0: 32 passed (32), 313ms
```

### Why the old code failed

`945f1f4ae` had `if (!parseIsoDateParts(dateIso)) return false;` and compared the full string to
`fromIso`/`toIso`. `parseIsoDateParts` accepts only `YYYY-MM-DD`, so the fetched Google value
`2026-12-04T09:30:00Z` returned `false`. `e0716be9c` takes the day part with
`/^(\d{4}-\d{2}-\d{2})(?:T|$)/` before validating and comparing. The new check pins both the
helper and the matching/left-out callers at the cheap domain layer, where the fix had no unit
test of its own (the fixing commit changed no test file).

### Checks run

- Focused red run on pre-fix worktree: exit 1, 1 failed | 31 passed (32).
- Focused green run on branch: exit 0, 32 passed (32).
- `npm run verify:gates`: exit 0 on the docs edit.

```
[verify:gates] PASS — every gate in this half is green.
[verify:gates] Coverage floor NOT run by this command: this half alone is not a full verification; the verify script runs it next, or run verify:coverage on its own.
```
