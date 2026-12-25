SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# HomeSpeciesScreen split — 2026-12-24

**Last-Edited Timestamp:** 2026-12-25
**Job:** third split plan in `docs/agent/findings/BIG-FUNCTION-SPLITS-2026-12-24.md`, started on fresh `origin/main` `2826c9cc1` and replayed onto current `origin/main` `96b449df6`, branch `spaghetti/home-species-split-2026-12-24`, `packages/engine` at `c169fd134`. No wording or layout change; the extracts move the existing JSX and logic, and no state moves.

## PART 1 — FOR HUMANS

`HomeSpeciesScreen` lost its summary strip, Week Ahead agenda and species card to sibling files in `src/components/home/`:

| File | Lines now | What it holds | Commit |
| --- | ---: | --- | --- |
| `src/components/HomeSpeciesScreen.tsx` | 608 (was 1,449) | the screen shell, state, notices, onboarding prompt and wiring | — |
| `src/components/home/HomeSummaryStrip.tsx` | 215 | the four-metric summary bar, species picker memo and summary items | `e357e97ea` |
| `src/components/home/HomeWeekAheadAgenda.tsx` | 286 | the Week Ahead card, agenda memo and calendar export buttons | `374f3267e` |
| `src/components/home/HomeSpeciesCardAlerts.tsx` | 349 | the six alert boxes on a species card and `HomeSpeciesAlertRow` | `25b622fc4` |
| `src/components/home/HomeSpeciesCard.tsx` | 193 | one species card wrapper and header, mounting the alert block | `c91734eb4` |
| `src/components/home/homeScreenProps.ts` | 49 | `HomeSpeciesScreenProps` in a leaf module so the imports do not cycle | `c91734eb4` |
| `src/components/home/homeClasses.ts` | 33 | shared class strings reused by the screen and its extracts (budget trim) | `0af69b4ec` |

No state moved: `summaryPicker`, `agendaOpen`, `agendaHorizonDays`, `agendaSpeciesFilter`, both drag values, the alert rows and every handler still live in `HomeSpeciesScreen`. A tab or panel switch behaves exactly as before. No behaviour could change. No new test was added; the existing focused home tests cover the screen, and only the guard path in `desktopTargetSizes.test.ts` and three `humanAttentionRegister.ts` evidence paths moved with their strings.

The budget trim commit `0af69b4ec` keeps the split under the ceilings without touching the budget file: the summary strip and agenda take one compact typed tuple prop instead of long named prop lists; the stateless species card and alerts are plain helpers called directly with positional arguments (the card keeps `key={row.sp.id}` on its article); repeated class strings live once in `homeClasses.ts`. Rendered words, classes and DOM stay the same.

## PART 2 — FOR AI / DEVELOPERS

**Module edges:** all six sibling files sit in `src/components/home/` beside `src/components/HomeSpeciesScreen.tsx`, so `verify:layers` sees the same layer graph. The first cut imported `HomeSpeciesScreenProps` back from the screen and `verify:layers` named four screen ↔ child cycles, so the interface moved verbatim to the leaf `homeScreenProps.ts`; the screen re-exports the type. `HomeSpeciesCard` re-exports `HomeSpeciesAlertRow` from `HomeSpeciesCardAlerts`.

**Behaviour moved:** none. Every moved expression keeps the same guard, order and words: the summary items still open Breeding Record/Tasks or the species picker, the Week Ahead guard still mounts only when tasks are enabled and a species exists, the card keeps its drag conditions and alert order. Unlike the growth lab split, no tab or panel state moved into a child.

**New test:** none. `desktopTargetSizes.test.ts` only changes its Week Ahead toggle path to `src/components/home/HomeWeekAheadAgenda.tsx`; `humanAttentionRegister.ts` changes the evidence paths for `!task.linkedBreedingId`, `View Breeding Record` and `Do Tasks` to the files that now hold those strings.

**Checks:** `npx tsc --noEmit` PASS after every extract and the trim; focused home tests 6 files / 143 tests PASS (`homeSpeciesScreenFlows.render`, `homeBannerCalm.render`, `photoHomeMigration.render`, `componentsBindingResiduals`, `alertDismissalRefusal` and `desktopTargetSizes`); `npm run verify:gates` PASS; `npm run verify:bundle-budget` PASS both directions. No budget number was edited.

**Bundle budget (measured before and after with `verify:bundle-budget`):**

| Direction | Before (base `2826c9cc1`) | Split before trim (base `2826c9cc1`) | Final (merged `96b449df6`, trimmed) | Ceiling |
| --- | --- | --- | --- | --- |
| dev preview (base `/A3-5/`) | 131 entries / 4,974 KiB, largest 370 KiB | 131 entries / 4,976 KiB | 131 entries / 4,993 KiB | 5,017 KiB |
| keeper (base `/`) | 123 entries / 4,642 KiB, largest 369 KiB | 123 entries / 4,644 KiB | 123 entries / 4,661 KiB | 4,661 KiB |

Main's engine pin to `0.1.0-alpha.5` raised the keeper ceiling to 4,661 KiB (and main measured exactly that), and later main raised the dev preview ceiling to 5,017 KiB. The first split cut measured dev preview 4,995 KiB and keeper 4,663 KiB, over the keeper ceiling and the then-current dev ceiling; the trim in `0af69b4ec` cut the built `HomeSpeciesScreen` chunk from 37,433 B to 35,374 B against main's 35,346 B (+28 B net). On the merged main `ff9003e37` the final tree measures dev preview 131 entries / 4,993 KiB of 5,017 KiB and keeper 123 entries / 4,661 KiB of 4,661 KiB, boot 18 chunks / 1,209 KiB, and passes both directions. No ceiling was raised on this branch and no budget number was changed.

**Wire entry (signed `chats`):** appended once to `docs/agent/team/wire/chats.md` with `npm run wire:append -- --author chats --chat "chat id freebuff/56c7ce8c3eb1de69c682ce7a"`; `INDEX.md` rebuilt in the same run.

**Browser proof (final build, headless Chromium 159):** keeper build base `/`, entry `assets/index-K7MAwViq.js`, `builtAt` `2026-12-25T05:03:03.792Z`, commit `0af69b4e`, `dev` false, `dist/` served on loopback with service workers blocked. Persistent profile at 195 × 422 CSS, DPR 2 = 390 × 844 at 200% text, touch. Fresh sample Rabbit herd seeded through Getting Started (`Finish with sample herd`). Home drew 1 species card, the Week Ahead toggle opened with `Export .ICS` visible, and the card alerts included View Breeding Record, Do Tasks, Clear Alert and Ignore Permanently. Clicking `Open Rabbit hub` opened `/dashboard/` (Species Hub); the mobile bottom-nav `All Species` button returned to `/` with 1 card again. Document width 195 of 195 CSS px, 0 console errors and 0 page errors. Screenshot: `docs/agent/walks/img/home-species-split-390-200.png` (390 × 844 PNG).

**Landing:** branch `spaghetti/home-species-split-2026-12-24` pushed for the Merge Train; no direct push to `main`. The reply names the branch head and whether it landed.
