SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# State — the Tasks screen names each chore's state in words beside the colour

**Last-Edited Timestamp:** 2026-12-17

## PART 1 — FOR HUMANS

Finding 3 of the 2026-12-15 Tasks and reminders walk is fixed: on the Tasks screen the colour and
line-through are now a second signal, never the only one.

- **What was wrong.** An overdue date was only red, today's date only sage, and a done row only
  struck through. The hub showed `Overdue: …` or `Due …` and `Done`; Home agenda showed `(Overdue)`
  or `(Today)`. A keeper who cannot tell red from green could not tell those chores apart, and the tick
  button read `Reopen Groom Briar` without saying `Completed`.
- **What changed.** Every chore row on `/tasks/` now says its state in words. It follows the hub's
  `Overdue: ` and `Due ` strings and Home agenda's Today wording, and uses a `Completed` badge where the hub says `Done`:
  - overdue: `Overdue: Dec 10, 2026` (red stays as the second signal)
  - due today: `Today: Dec 15, 2026` (sage stays as the second signal)
  - done: a visible `Completed` badge beside the date (line-through stays as the second signal)
  - no date: `No due date` (unchanged)
  - upcoming: `Due Dec 18, 2026` (matches the hub)
- **Accessible labels.** The tick button's name carries the same word as the row: `Complete Order
  feed (Overdue)`, `Complete Feed Briar (Today)` and `Reopen Groom Briar (Completed)`. The markup
  and the visible words agree.
- **Narrow row.** The words wrap inside the row's existing flex line: at 390 px the row stayed
  inside the viewport with no sideways scroll (scrollWidth 380 = clientWidth 380).
- **Screenshots.**
  - [`fix-tasks-status-words-390-all.png`](./fix-tasks-status-words-390-all.png) and
    [`fix-tasks-status-words-1280-all.png`](./fix-tasks-status-words-1280-all.png): the `All`
    filter at 390 × 844 and 1280 × 900, showing `Order feed` with `Overdue: Dec 10, 2026`,
    `Feed Briar` with `Today: Dec 15, 2026`, `Check first aid kit` with `No due date`, and
    `Groom Briar` with its `Completed` badge and line-through.
  - [`fix-tasks-status-words-390-done.png`](./fix-tasks-status-words-390-done.png) and
    [`fix-tasks-status-words-1280-done.png`](./fix-tasks-status-words-1280-done.png): the `Done`
    filter at both widths, showing `Groom Briar` with `Completed`.
- **Register row.** `copy-tasks-status-words` is finished and deleted from
  `src/domain/humanAttentionRegister.ts` (the register is open-only).
- **What waits on whom.** Nothing waits on Kim. The four screenshots were taken in the chat
  browser on the built preview, and the only console errors were the two preview-tunnel faults
  named in `FREEBUFF.md` (the first manifest fetch 403 and the blocked Cloudflare beacon).
- **What was not checked.** A real screen reader's spoken output and a real phone were not
  checked; the accessible names were checked by assertions and by the DOM.

## PART 2 — FOR AI / DEVELOPERS

**Branch and commit.** Chat branch `freebuff/1cbba776c6b896609b4b30cf`; the fix and failing-first
test are in commit `47fb0cd99`. The job arrived as a direct `AR:` brief, so there is no
`docs/plans/` file. Finding page:
`docs/agent/findings/KEEPER_WALK_TASKS_AND_REMINDERS_2026-12-15.md` finding 3.

**Code.**

- `src/components/TasksScreen.tsx` — `dueTone(task, todayIso)` keeps the existing colour classes;
  new `dueLabel(task, todayIso)` returns `Overdue: …`, `Today: …`, `Due …`, `No due date` or the
  plain date for a completed row; new `statusWordFor(task, todayIso)` returns `Completed`,
  `Overdue`, `Today` or empty. Each row's tick button gets
  `aria-label={`${task.completed ? 'Reopen' : 'Complete'} ${task.title}${statusWord ? ` (${statusWord})` : ''}`}`.
  A completed row renders a visible `Completed` badge beside the date, keeping the existing
  `line-through` title and muted date tone. The status day `todayIso` is read once per render; `todayDateIso()` is also called for the new-chore default and the `setTaskDueIso` reset on save.
- `src/components/__tests__/tasksScreen.render.test.tsx` — new test `names overdue, today,
  completed and no-date rows in words beside the colour`: renders one overdue row, one due today,
  one completed and one with no date, switches to `All`, asserts the four visible word strings and
  the three tick-button accessible names. Red first: 1 failed (the new test, missing
  `Overdue: …` text), 6 passed. Green after: 7 passed.
- `src/domain/humanAttentionRegister.ts` — deleted the finished `copy-tasks-status-words` row;
  `KNOWLEDGE_BASE.md` was regenerated with `npm run knowledge:write` for the inventory change.
- `docs/agent/findings/KEEPER_WALK_TASKS_AND_REMINDERS_2026-12-15.md` — finding 3 marked fixed.
- `docs/README.md` — row for this state page.

**Proof.** Re-measured on fresh `origin/main` `40f787007` on 2026-12-17; the failing-first and green counts are from the 2026-12-15 fix commit.

- Failing first: `npx vitest run src/components/__tests__/tasksScreen.render.test.tsx` — 1 failed,
  6 passed.
- Focused suites: `tasksScreen.render.test.tsx`, `speciesDashboardHub.render.test.tsx`,
  `homeSpeciesScreenFlows.render.test.tsx` — 3 files, 75 tests passed.
- `npx tsc --noEmit` — exit 0.
- `npm run build` — exit 0; keeper build precache 129 entries / 4568.39 KiB.
- `npm run verify:chunks` — PASS: 108 chunks, 630 static edges, 0 distinct cycles, largest code
  chunk 371 KiB (`index-DJPN95ME.js`), precache 129 entries / 4571 KiB, boot 25 chunks / 1213 KiB.
- `npm run verify:gates` — PASS.
- `npm run audit:docs -- --check` — 4821 files scanned, 72 READMEs, 0 findings.

**Browser look.** Built preview served from `dist/` on port 3006 at the chat preview hostname, in
the chat browser tab at 390 × 844 and 1280 × 900. A fresh workspace `Tasks Words` with Rabbit and
an empty herd; four chores added through the Task form: `Order feed` (2026-12-10), `Feed Briar`
(2026-12-15), `Check first aid kit` (no date), `Groom Briar` (2026-12-15, then ticked Completed).
The `All` and `Done` filters showed the words and badge in both screenshots. No sideways scroll at
390.
