SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# First-animal doors — C4 and C5 on fresh `origin/main`, 2026-12-15

**Last-Edited Timestamp:** 2026-12-15
**Chat:** Freebuff (this chat)
**Branch:** `fix/first-animal-doors-2026-12-15`, cut from fresh `origin/main` at
`af221978c2d9c6e733695382c5c7013defb589b7` and merged with `origin/main` at
`981c54ea1f4a85e6c75f8a4360d16f280c3ece87` in `5d84d4acb` (2026-12-15).
**Next step:** commit the open-and-close test and this proof, run the gates, and land through the
Merge Train. No owner question is open.

## PART 1 — FOR HUMANS

I fetched `origin/main` fresh. Both first-animal defects in the brief are already fixed on that
tip:

- **C4, empty herd.** On an empty active Rabbit herd there is one add door: the card's
  `Register First Rabbit`. The duplicate toolbar `Add Rabbit` is gone (`689b7bbd1`, also
  `020c15f5e`).
- **C5, dashboard.** On the empty Rabbit dashboard, pressing `Register First Rabbit` now lands on
  `/herd/` with the `Add Rabbit Record` form already open (`d1378667a`, also `5058efa40`).

So I changed no source code. This branch adds the missing open-and-close guard, proves the before
and after at **390 × 844** and **1280 × 900**, and records the proof here.

### Before, on the pre-fix tree `a4726677c`

The pre-fix build was loaded at both widths with a fresh empty Rabbit workspace.

| Door | 390 × 844 | 1280 × 900 | What a press did |
| --- | --- | --- | --- |
| Dashboard `Register First Rabbit` | x 46, y 401, 156 × 44 | x 323, y 322, 156 × 44 | Went to `/herd/` and stopped: 0 dialogs open. |
| Herd `Add Rabbit` | x 108, y 432, 119 × 42 | x 1137, y 156, 119 × 42 | Opened the `Register Rabbit` dialog, heading `Add Rabbit Record`. |
| Herd `Register First Rabbit` | x 121, y 579, 148 × 40 | x 566, y 339, 148 × 40 | Opened the same `Register Rabbit` dialog, heading `Add Rabbit Record`. |

So the old dashboard press ended on the empty herd with both `Add Rabbit` and
`Register First Rabbit` showing (390: x 108 y 432 and x 121 y 579; 1280: x 1137 y 156 and
x 566 y 339), and no form open. Screenshots: `390-before-dashboard-empty.png`,
`390-before-dashboard-arrived-herd.png`, `390-before-herd-empty.png`,
`1280-before-dashboard-empty.png`, `1280-before-dashboard-arrived-herd.png`,
`1280-before-herd-empty.png`.

### After, on fresh `origin/main` (`af221978c`)

| Door | 390 × 844 | 1280 × 900 | What a press does now |
| --- | --- | --- | --- |
| Home `Register your first animal` | x 29, y 207, 180 × 44 | x 45, y 195, 180 × 44 | Opens `/herd/` with the `Register Rabbit` dialog and `Add Rabbit Record` heading. |
| Dashboard `Register First Rabbit` | x 46, y 329, 156 × 44 | x 323, y 322, 156 × 44 | Opens `/herd/` with the same form already open; `Species: Rabbit` and `Animal Name *` are present. |
| Empty active herd `Register First Rabbit` | x 121, y 491, 148 × 40 | x 566, y 337, 148 × 40 | Opens the same form. The toolbar `Add Rabbit` count is 0. |
| One-animal herd `Add Rabbit` | x 104, y 594, 119 × 42 | x 1137, y 298, 119 × 42 | Opens the same form; the herd stays `Active (1)` with `Maple` after Cancel. |
| Empty Archived herd `Add Rabbit` | x 104, y 360, 119 × 42 | x 1137, y 156, 119 × 42 | Opens the same form; the view stays `Archived (0)` after Cancel. |

After Cancel from the dashboard, Home or empty-herd door, the herd stays `Active (0)`, the copy
`No rabbit in your herd yet. Add the first one to start.` stays, the row list stays empty, and one
`Register First Rabbit` stays (390: x 121 y 491; 1280: x 566 y 337). There are 0 console errors and
0 page errors in every run at both widths.

### The words, and why

No keeper wording changed. Both first-animal buttons on the species dashboard and the empty herd
already say `Register First Rabbit`; Home says `Register your first animal`; a herd with animals or
the empty Archived view keeps `Add Rabbit`. I chose the open-the-form behavior on the dashboard
because the button promises registration, so one press now does that, and both screens use the
same name for the same animal and the same door.

## PART 2 — FOR AI / DEVELOPERS

**Already landed on `origin/main`.** `689b7bbd1` (`020c15f5e`) hides the empty active herd's
toolbar `Add` button in `src/components/HerdScreen.tsx`; `d1378667a` (`5058efa40`) sets
`app.firstAnimalDoor.v1` before `onNavigate('herd')` in `src/components/SpeciesDashboardScreen.tsx`.
`src/components/herd/HerdListCard.tsx` keeps `Register First {species}` as the one card door, and
the `HerdScreen.tsx` reader opens the form once and clears the ask. No ceiling, budget, gate,
deploy, master-prompt or decision file was touched.

**This branch adds one regression test.** In
`src/components/__tests__/herdRegistry.render.test.tsx` › `HerdScreen first-animal door`:
`leaves the herd count and list unchanged when the register form opens and closes without saving`.
It checks `Active (0)` and the empty list before opening, opens the form from
`Register First Rabbit`, clicks `Cancel`, and checks the count, empty copy, list, the one
`Register First Rabbit` door, no `Add Rabbit` door and no save call. On the pre-fix tree
`a4726677c` it failed because the duplicate `Add Rabbit` button was still there; it passes on
this tree. The existing red-first guards that landed with the fixes remain:
`speciesDashboardHub.render.test.tsx` › `asks the herd for the add form before it opens the herd`
and `herdScreenBulkAndFilters.render.test.tsx` › `keeps one add door on an empty herd: no toolbar
Add button beside Register First`.

**Files in this branch:** `src/components/__tests__/herdRegistry.render.test.tsx`,
`docs/agent/state/first-animal-doors-2026-12-15.md`, the 30 screenshots under
`docs/agent/state/first-animal-doors-2026-12-15/`, the README rows, the refreshed
`KNOWLEDGE_BASE.md`, and the Casey wire entry.

**Browser proof method.** The keeper build (base `/`) was served from `dist/` with
`scripts/browser-harness.ts` (`serveDist`, `launchBrowser`, `finishGettingStarted`) in headless
Chromium at 390 × 844 and 1280 × 900, fresh browser context per scenario, `serviceWorkers:
'block'`. The pre-fix walk served a separate worktree build of `a4726677c`. No real phone, touch
tap or screen reader was used; this is desktop Chromium at phone and desktop viewports.

**Room.** On fresh `origin/main` `af221978c`, keeper entry on base `/`, keeper direction,
`dist/assets/index-BS9BLf1U.js` is **379,718 B** against the unchanged 380,928 B (372 KiB)
ceiling, **1,210 B room**. On the final merged tree (`origin/main` `981c54ea1` in `5d84d4acb`),
keeper entry `dist/assets/index-ynAXfOs5.js` is **379,337 B**, **1,591 B room**. This branch has
no source change, so it adds **0 B** to the entry. The brief's 380,084 B / 844 B figure was an
earlier main tip; newer main changes moved the entry before this branch.

**Checks on the final merged tree (`5d84d4acb`):**

- Focused tests: `herdRegistry.render.test.tsx` 40/40 passed, `herdScreenBulkAndFilters.render.test.tsx`
  32/32 passed, `speciesDashboardHub.render.test.tsx` 23/23 passed. One earlier combined parallel
  run hit an unrelated `HerdScreen species migration dialog` timeout; that file passed 32/32 alone.
- `npx tsc --noEmit` exit 0; `npm run build` exit 0.
- `npm run verify:gates` PASS; `npm run audit:docs -- --check` 0 findings; `npm run verify:wire`
  and `npm run verify:wire-index` PASS.
- `npm run verify:bundle-budget` PASS both directions (dev preview base `/A3-5/`; keeper base
  `/`); `npm run verify:chunks` PASS: 107 chunks, 626 static edges, 0 static cycles, largest code
  chunk 371 KiB (`index-ynAXfOs5.js`), precache 127 entries / 4,378 KiB, boot 25 chunks /
  1,211 KiB.
- No ceiling, budget, gate, deploy, master-prompt or decision file was changed.
