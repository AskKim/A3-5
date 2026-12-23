SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# V4 B4 — breeding and nest-box task gaps closed — 2026-12-22

**Last-Edited Timestamp:** 2026-12-22
**Job:** `HANDOFF-B-B4`, two gaps from the V4 baseline walk (`docs/agent/state/PERSONAL-BARN-BASELINE-2026-12-22.md`, workflow 2).
**Base:** fresh `AskKim/A3-5` `origin/main` `971606555246217c4d558c2fa65adf12b7150982` (2026-12-22T06:57:41+00:00).
**Branch:** `freebuff/e94068b7902311c0b27aa7cc`.
**Outcome:** W2-1 and W2-2 are closed in source with focused tests and 12 browser screenshots at 390 × 844 and 1280 × 900. The schedule itself is unchanged: logging a breeding on 2026-12-22 with status `Bred` and `Schedule 6 tasks` checked still gives the six dated chores.

## PART 1 — FOR HUMANS

### W2-1 — Home `Do Tasks` now opens the task list

- **Before:** `Do Tasks` on a Home species card called `onOpenSpecies(sp.name, dashboardEnabled ? 'dashboard' : 'tasks')`, so with the Dashboard module on it opened `/dashboard/` (the species hub top). The keeper then had to find the `Open Tasks` tile on the hub.
- **After:** `Do Tasks` calls `onOpenSpecies(sp.name, 'tasks')` at `src/components/HomeSpeciesScreen.tsx:1176-1182`. The button only shows under a due-task alert, which already requires the `tasks` module to be on. No page, ruling or register entry says opening the hub is deliberate; `docs/agent/state/TWO-NAMES-2026-12-21.md` and `docs/agent/state/TAP-AND-CONTRAST-2026-12-21.md` both describe the button as "opens Tasks".
- **Seen in the browser:** on a fresh workspace with the sample Rabbit herd, clicking `Do Tasks` on Home went to `/tasks/` at both widths (390 × 844 and 1280 × 900), heading `Tasks — Rabbit`. Screenshots `v4-b4-01-home-390.webp`, `v4-b4-02-tasks-open-390.webp`, `v4-b4-01-home-1280.webp`, `v4-b4-02-tasks-open-1280.webp`.

### W2-2 — Done filter labels the date as the due date

- **Before:** in the `Done` filter a completed row read `Completed · Undo · Jan 19, 2027` with no `Due` prefix, so the date could be read as the completion date for a chore completed on 22 Dec.
- **After:** `dueLabel()` in `src/components/TasksScreen.tsx:90-96` returns `Due ${date}` for a completed task, so the same row reads `Completed · Undo · Due Jan 19, 2027` (rendered at `:625`). A completed task with no due date still reads `No due date`; open tasks still read `Due`, `Today:`, or `Overdue:` as before.
- **Seen in the browser:** after logging the breeding and ticking `Place Nestbox: Cinnamon Hollow Ember (× Copper Creek Firestorm)`, then reloading and choosing `Done`, the row read `Completed`, `Undo`, `Due Jan 19, 2027`, `Nestbox`, `High`, `Cinnamon Hollow Ember` at both widths. Screenshots `v4-b4-06-tasks-done-390.webp` and `v4-b4-06-tasks-done-1280.webp`.

### Walk result (both widths)

Walked on the built keeper app (`npm run build`, preview on port 3000; walk ran on commit `77a995ff2` before merge `c735b5384`), fresh browser context for each width, console errors 0, no sideways scroll on Home, Tasks or the Done filter (`scrollWidth - innerWidth = 0`).

1. Onboarding with farm `Oak Hollow Rabbitry`, Rabbit, `Finish with sample herd` (293 sample animals).
2. Home: due-task alert on the Rabbit card with `Do Tasks` (`v4-b4-01-home-390.webp`, `v4-b4-01-home-1280.webp`).
3. `Do Tasks` → `/tasks/`, `Tasks — Rabbit` (`v4-b4-02-tasks-open-390.webp`, `v4-b4-02-tasks-open-1280.webp`).
4. Hub → `Open Breeding Record`; Sire `Copper Creek Firestorm (NZR-201)`, Dam `Cinnamon Hollow Ember (NZR-104)`, Breeding Date 12/22/2026, Initial Status `Bred`; `Schedule 6 tasks (Expected Kindling: Jan 22, 2027)` was checked with the six dated rows (`v4-b4-03-breeding-preview-390.webp`).
5. `Log Rabbit Breeding` → `Logged Cinnamon Hollow Ember × Copper Creek Firestorm and scheduled 6 tasks.` (`v4-b4-04-breeding-logged-390.webp`, `-1280.webp`). The six chores were Palpation Check Jan 5, Place Nestbox Jan 19, Expected Kindling Check & Kit Count Jan 22, Remove & Clean Nestbox Feb 12, Rebreed Readiness Check Feb 19, Wean Kits Mar 5, all 2027.
6. Home `Do Tasks` again → `/tasks/`; `Place Nestbox: Cinnamon Hollow Ember (× Copper Creek Firestorm)` was listed open with `Due Jan 19, 2027` (`v4-b4-05-tasks-after-breeding-390.webp`, `-1280.webp`). Ticked it off.
7. Reloaded the page; the task stays completed (`10 open · 3 done`). `Done` filter shows `Place Nestbox: Cinnamon Hollow Ember (× Copper Creek Firestorm)` with `Completed`, `Undo`, `Due Jan 19, 2027` (`v4-b4-06-tasks-done-390.webp`, `v4-b4-06-tasks-done-1280.webp`).

Screenshots in `docs/agent/state/`:

- `v4-b4-01-home-390.webp`, `v4-b4-01-home-1280.webp`
- `v4-b4-02-tasks-open-390.webp`, `v4-b4-02-tasks-open-1280.webp`
- `v4-b4-03-breeding-preview-390.webp`, `v4-b4-03-breeding-preview-1280.webp`
- `v4-b4-04-breeding-logged-390.webp`, `v4-b4-04-breeding-logged-1280.webp`
- `v4-b4-05-tasks-after-breeding-390.webp`, `v4-b4-05-tasks-after-breeding-1280.webp`
- `v4-b4-06-tasks-done-390.webp`, `v4-b4-06-tasks-done-1280.webp`

## PART 2 — FOR AI / DEVELOPERS

### Source changes

| Gap | File | Change |
| --- | --- | --- |
| W2-1 | `src/components/HomeSpeciesScreen.tsx:1176-1182` | `Do Tasks` calls `onOpenSpecies(sp.name, 'tasks')` instead of choosing `dashboard` when the dashboard module is on. |
| W2-2 | `src/components/TasksScreen.tsx:90-96` | `dueLabel()` returns `Due ${date}` for completed tasks, so the rendered row separates the `Completed` state from the due date. |

### Tests

- `src/components/__tests__/homeSpeciesScreenFlows.render.test.tsx`: the due-task card test now expects `Do Tasks` to call `onOpenSpecies('Rabbit', 'tasks')` with the dashboard enabled. The existing dashboard-hidden test still expects `'tasks'`.
- `src/components/__tests__/tasksScreen.render.test.tsx`: the named-status test now expects the completed row to show `Due ${formatReadableDate(overdueDate)}` and not the bare date.

### Checks

- `npm run lint`: PASS.
- Focused tests `homeSpeciesScreenFlows.render.test.tsx` + `tasksScreen.render.test.tsx`: 2 files / 64 tests PASS.
- `npm run verify:gates`: PASS (54 gates) after `npm run knowledge:write` regenerated `KNOWLEDGE_BASE.md`.
- `npm run verify:bundle-budget`: PASS. Keeper (base `/`) 125 precache entries / 4624 KiB of the 4643 KiB ceiling; dev preview (base `/A3-5/`) 132 entries / 4940 KiB of 4961 KiB. No ceiling was raised and no budget file changed.
- Browser walk: 0 console errors; `scrollWidth - innerWidth` 0 on Home, Tasks and Done at 390 × 844 and 1280 × 900.

### Scope

- No change to `AskKim/Pedigree`, `AskKim/A3-6`, the master prompt, the scorecard, deploy files, boot-entry locks, chunk ceilings, the schedule dates, or the plan file's status or `next_action`.
- `AskKim/staging` claim `claims/freebuff-e94068b7902311c0b27aa7cc.md` held B4 during this run and is removed when the slice lands.
- Nothing needed from Kim or Bea.
