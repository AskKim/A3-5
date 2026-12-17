SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# State — F20 Gantt inspector waits on its reschedule port and settled promise (2026-12-17)

**Last-Edited Timestamp:** 2026-12-17

## PART 1 — FOR HUMANS

- **Chat and plan.** Row F20 of `workorder-test-signals-and-fixtures` by chat `c36f100` on branch
  `freebuff/36f100f86fd17fba10f08511`, cut from fresh `origin/main` `dd3be80d4`.
- **What F20 really is.** The row said "waits on text where a task's dates are saved; wait on the
  saved dates." The store-row premise is wrong: `SchedulerGantt` keeps no store and owns no row. The
  task date save goes through the parent's `onRescheduleTask(task, { startDateIso, dueDateIso })`
  port return (`src/components/SchedulerGantt.tsx:314`), whose `Promise<boolean>` drives
  `rescheduleBusyId` and the nudge buttons' disabled state in its `finally`. The one text wait
  (`screen.getByText(/priority$/)` at test line 325) follows a drag that cannot extend the span past
  the due date, so `resizeTaskStartDateByDays` returns null and no reschedule write happens; it
  waits on local inspector selection state. The LAN tests read the copy, controller and reconcile
  ports, not task dates.
- **What changed.** In `src/components/__tests__/schedulerGanttResiduals.render.test.tsx`, a
  `deferredAnswer<T>()` helper was added. The `moves the selected chore a day earlier from the
  inspector` test now gives `onRescheduleTask` two deferred `true` answers, waits on each recorded
  call with its arguments, checks the returned promise is that deferred promise, asserts the
  `Move -1d` button is disabled while the write is pending, resolves and awaits the promise, then
  asserts the button is enabled again before the second click and after the second settle. Every
  call-argument and rendered assertion stays. No timeout was raised and no test was removed.
- **Proof.** With the `onRescheduleTask` call in `handleNudgeTaskDays` temporarily removed and a
  fixed `true` answer used instead, the changed test failed at its first port wait with
  `AssertionError: expected "vi.fn()" to be called with arguments: ... Number of calls: 0` in
  1055 ms, not a timeout; restored, the focused file passed 11 of 11 in 932 ms with the default 1 s
  timeout and none raised.
- **Files touched.** `src/components/__tests__/schedulerGanttResiduals.render.test.tsx` (test commit
  `e5f292b91` and `b7d6a79f2`), `docs/plans/workorder-test-signals-and-fixtures.yaml` (row F20 marked `[DONE]` and
  rewritten to the real signal), this state page, `docs/README.md`, `docs/agent/README.md`,
  `docs/agent/team/wire/chats.md` and the rebuilt `docs/agent/team/wire/INDEX.md`.
- **What waits on whom.** Nothing. The Merge Train lands it.
- **Never touched.** `docs/agent/known-red-tests.json`, prompts files, the scorecard, deploy files,
  budgets, ceilings, `npm run verify:*` thresholds, `AskKim/Pedigree`, `export/`, `import/`,
  `upload/` and `old/`.

## PART 2 — FOR AI / DEVELOPERS

**Base and branch.** `freebuff/36f100f86fd17fba10f08511` from fresh `origin/main` `dd3be80d4`, with
test commits `e5f292b91` and `b7d6a79f2`.

**Signal used.** `deferredAnswer<T>()` returns `{ promise, resolve, reject }`. The test builds
`onRescheduleTask = vi.fn(async () => true).mockReturnValueOnce(firstAnswer.promise).mockReturnValueOnce(secondAnswer.promise)`,
waits for the recorded call with the expected `startDateIso`/`dueDateIso`, checks
`mock.results[i]?.value === answer.promise`, asserts the button is disabled while pending, resolves
inside `act` and awaits `expect(answer.promise).resolves.toBe(true)`, then waits for the button to
be enabled again. Production calls are `await onRescheduleTask(task, {...})` in `handleNudgeTaskDays`
(`src/components/SchedulerGantt.tsx:314-317`), with `setRescheduleBusyId(task.id)` before the await
and `setRescheduleBusyId(null)` in `finally` (`:311-321`). The drag path has the same wait on
`onRescheduleRef.current` (`:251-263`).

**Remaining text waits in this file.** `does not reschedule when the span cannot grow past its due
date` waits on `screen.getByText(/priority$/)` after a pointer drag that makes no reschedule
(`resizeTaskStartDateByDays` returns null), so it reads the selected-chore inspector, not a saved
date. The LAN drawer tests wait on `copyTextWithFallback`, the LAN controller and
`onReconcileOutboxOps` ports; the escalation and conflict-ordering tests read initial props.

**Landing note.** `docs/agent/state/REMAINING_WORK.md` is left at the merge base's version in the
landing commit so the Merge Train regenerates it; the branch's own tree with `npm run plans:index
-- --write` passed. The wire entry sits under the marker (newest first) and the README rows at the
end of their tables so later landings that prepend rows do not conflict.

**Checks.** Focused file 11/11 passed; red-first proof recorded above; `npx tsc --noEmit`,
`npm run verify:gates`, `npm run verify:landing-tree`, `npm run audit:docs -- --check`,
`npm run verify:agent-doc-links` and `npm run verify:wire-index` PASS.
