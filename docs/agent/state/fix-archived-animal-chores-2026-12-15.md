SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# Chores for sold, archived or deleted animals stay listed

**Last-Edited Timestamp:** 2026-12-15

## PART 1 — FOR HUMANS

The 2026-12-15 Tasks and reminders keeper walk (finding 2,
`KEEPER_WALK_TASKS_AND_REMINDERS_2026-12-15.md` — retired 2026-12-18; fixed in `f149179a0`; see docs/agent/state/fix-reminder-copy-2026-12-15.md and docs/agent/state/fix-archived-animal-chores-2026-12-15.md)
found that selling Clover made `Clover health check` vanish from Tasks, the species hub and Home with
no notice. `Open (7)` became `Open (6)`, and the delete dialog counted no linked chores.

The app now keeps the chore listed. The animal's name stays beside the chore and a short `Sold` or
`Archived` mark sits next to it. The keeper can read it, close it or delete it as usual. Every count
and calendar export includes that chore, so the open totals match the list.

The Tasks screen says once, in plain words:

> `1 open chore belongs to a sold or archived animal. It stays listed; close or delete it here.`

The delete dialog now lists `Open chores: 1` and says `Open chores stay in Tasks, marked Archived.`
The delete toast says `1 open chore stays in Tasks, marked Archived.` instead of claiming nothing was
left behind.

Seen on 2026-12-15 at 390 × 844 and 1280 × 900:

![Tasks screen at 390 with Clover marked Sold](fix-archived-animal-chores-390-tasks.png)

![Tasks screen at 1280 with Clover marked Sold](fix-archived-animal-chores-1280-tasks.png)

![Delete dialog at 390 with Open chores: 1](fix-archived-animal-chores-390-delete.png)

![Delete dialog at 1280 with Open chores: 1](fix-archived-animal-chores-1280-delete.png)

## PART 2 — FOR AI / DEVELOPERS

**Commit:** `171b88daa` (`fix(tasks): keep chores linked to sold or archived animals listed`).

**Failing first.** Seven focused test files failed on the unfixed tree (7 failed, 121 passed):

- `src/hooks/__tests__/speciesSelectors.test.ts` — `selectSpeciesTasks` expected open chores for
  archived and sold animals to stay.
- `src/hooks/__tests__/speciesSelection.test.ts` — `buildSpeciesBaseData` expected both chores in
  the species task list.
- `src/components/__tests__/tasksScreen.render.test.tsx` — the chore stayed listed and showed `Sold`.
- `src/components/__tests__/speciesDashboardHub.render.test.tsx` — the hub kept the chore and `Sold`.
- `src/components/__tests__/homeSpeciesScreenFlows.render.test.tsx` — the due alert, open count and
  agenda kept the sold-animal chore and its `Sold` mark.
- `src/hooks/__tests__/deleteAnimalInUse.test.tsx` — the delete count and dialog said
  `Open chores: 1`, and the toast named the chore that stays in Tasks.
- `src/components/__tests__/settingsAndSyncScreenFlows.render.test.tsx` — the Settings count and
  export include open dated chores for archived animals again.

**What changed.** `linkedAnimalStatusLabel` in `src/domain/models/helpers.ts` maps a linked animal
to `Sold` or `Archived`. `selectSpeciesTasks`, `HomeSpeciesScreen.activeTasks`,
`buildMultiSpeciesAgenda` and the Settings calendar export no longer drop chores whose linked animal
is archived. `TasksScreen`, `TaskRowChrome` and the Home due alert show the animal's mark;
`TasksScreen` adds the short support sentence. `AnimalUsage` adds `openTasks`, so
`DeleteAnimalDialog` lists `Open chores: N` and its archive and delete copy says where they stay.
`describeDeletedAnimals` and the archive toast name the chores that stay in Tasks.

**Proof on the fixed tree.**

- Focused suites: 11 files, 202 tests passed.
- `npx tsc --noEmit`: exit 0.
- `npm run build`: exit 0.
- `npm run verify:chunks`: PASS — 108 chunks, 618 static edges, 0 cycles, every bundle budget held.
- `npm run verify:gates`: PASS — every gate in this half is green.
- `npm run audit:docs -- --check`: 2818 files scanned, 68 README(s), 0 findings.

**Browser look.** Fresh `Chore Proof` workspace, Rabbit, `Clover (TW-002)`, chore
`Clover health check` due 2026-12-18. Clover was marked `Sold` in the editor and kept in the
Archived tab. Tasks showed `1 open · 0 done`, the support line, and the row with `Clover` and `Sold`.
The edit dialog showed `Open chores: 1` and the archive note. Both widths were watched with the
console open; the four screenshots above are saved under `docs/agent/state/`.

**What this does not prove.** No real phone, no screen reader. The walk is desktop Chromium at the
two requested viewports. The register row `defect-archived-animal-chores-vanish` is removed because
the open-only queue drops finished rows.
