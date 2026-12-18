SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# State — coverage sweep 3, row M6 F3 (`reminderSchedule.ts`)

**Last-Edited Timestamp:** 2026-12-18

## PART 1 — FOR HUMANS

Row M6 F3 of `workorder-coverage-repo-sweep-3` is done with no source change. The row's wording
partly did not match the file: this pure builder has no target lookup, because the caller supplies
the tasks and milestones. The suite covers the row's shapes with that in mind: a reminder due
exactly now, a schedule rebuilt from an empty task and milestone list, a stale snooze key whose
target is gone, an invalid snooze entry, and a milestone whose anchor date no longer resolves.

The existing suite `src/features/reminders/__tests__/reminderSchedule.test.ts` grew from 17 to 25
tests (the module under test is never mocked). The new tests also cover the real dark arms: an
invalid `addReminderDaysIso` input, a non-finite horizon and grace falling back to zero, an invalid
snooze entry, an invalid milestone anchor, a snooze wake time outside the window, and the reverse
sort orders plus the distinct-key tie-break.

Measured with `npx vitest run src/features/reminders --coverage
--coverage.include=src/features/reminders/reminderSchedule.ts`: statements 91.96% (103/112) →
95.53% (107/112), branches 83.48% (91/109) → 94.49% (103/109), functions 100.00% (11/11)
unchanged, lines 98.88% → 100.00%. Five statements and six branch arms stay dark (136, 178, 180,
222, 277, and the equal-key fallback arm of the sort comparator at 296) and are recorded in
`docs/agent/rules/COVERAGE.md` as unreachable for valid inputs.

## PART 2 — FOR AI / DEVELOPERS

- **Plan row:** `workorder-coverage-repo-sweep-3` M6 F3 in `docs/plans/workorder-coverage-repo-sweep-3.yaml`, now `[DONE]`, done 2026-12-18.
- **Branch:** `freebuff/m6-f3` from fresh `origin/main` `c795f9fbc`.
- **Changed files:** `src/features/reminders/__tests__/reminderSchedule.test.ts` (extended from 17 to 25 tests; no source file changed), `docs/plans/workorder-coverage-repo-sweep-3.yaml`, `docs/agent/rules/COVERAGE.md`, `docs/agent/README.md`, `docs/README.md`, `docs/agent/state/coverage-sweep-3-m6-f3-2026-12-18.md`, plus the wire append and rebuilt index.
- **Fixture shapes:** the real module is called through `buildReminderSchedule`, `addReminderDaysIso` and `parseReminderYmd`. A `nowIso` equal to the fire instant with `horizonDays: 0` proves the due-now boundary; empty `tasks` and `milestones` arrays prove the empty rebuild; a snooze key naming a missing task, an empty-key or unparseable-until snooze, a past and a future wake time outside a zero-grace window, a non-finite horizon and grace at `fireHour: 0`, and a `2026-02-30` milestone anchor reach the remaining guards; reversed date, title and key orders reach every comparator arm except the equal-key fallback.
- **Proof command:** `npx vitest run src/features/reminders --coverage --coverage.include=src/features/reminders/reminderSchedule.ts`.
- **Remaining dark:** statements 136, 178, 180, 222 and 277 and the equal-key branch arm at 296, recorded in `docs/agent/rules/COVERAGE.md`; no fake tests added.
- **Landing:** committed the row, tests and docs, merged fresh `origin/main`, and queued the branch through the Merge Train. No AskKim/Pedigree push and no live deploy.
