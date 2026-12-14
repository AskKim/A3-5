SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# State page — the breeding tick sheet, 2026-12-14

**Last-Edited Timestamp:** 2026-12-14

## PART 1 — FOR HUMANS

The keeper opens Tasks and presses **Breeding Tick Sheet**. She gets one portrait page of the
breedings made in the last 35 days: a tick box at the start of each line, the sire's name, the dam's
name, the bred date and the due date. Beside the button is one choice, `35 days` or `60 days`, and it
starts on 35 because that is about the shortest useful window for rabbits.

The page goes through the app's own print preview, so `Print / Save PDF` and the browser's dialog are
the same doors every other printed page uses. It is a small, finished proof of concept: no duplicate
detection, no filter by task type, no scan-back. It is the second use of one sheet shape — the first
is the 12-animal tick sheet on the herd screen — and it proves the app can print dated items the same
way it prints animal lists.

The rows share the page honestly. A long list fills the paper; a short list stays short and is not
stretched to look full.

## PART 2 — FOR AI / DEVELOPERS

### The chat and the work

- **Chat:** `217fd92820151957a5690e43`, branch `freebuff/217fd92820151957a5690e43`, label
  `freebuff-breeding-tick-sheet`.
- **Job:** one printable tick sheet of recent breedings, landed through the merge train, as a crude
  proof of concept in a few turns.
- **Where it lives:** the Tasks screen (`src/components/TasksScreen.tsx`), in the filter row beside
  Open / Done / All. No new route, no new module, no new page.

### Files touched

- `src/domain/breedingTickSheetPrint.ts` — new pure builder: the 35 / 60 day window, one row per
  breeding (sire, dam, bred, due), Letter portrait, 10 mm margin, the shared tick box and the
  `workspace-print-*` meta tags with `pedigree-frame` as the one-page hook.
- `src/domain/__tests__/breedingTickSheetPrint.test.ts` — the window edges, the pair and both dates,
  the tick-box count, the empty sentence, the page-fill rule and the escaping.
- `src/components/breeding/BreedingTickSheetPrintButton.tsx` — the button and the `Last … days`
  choice; it owns the preview's open state.
- `src/components/TasksScreen.tsx` — the new `settings` prop (workspace name for the sheet header) and
  the button in the filter row.
- `src/components/routes/tasks.tsx` — passes `snapshot.settings`.
- `src/components/__tests__/breedingTickSheetPrintButton.render.test.tsx` — the button opens the
  sheet; 35 covers a recent breeding and 60 adds the older one.
- `src/components/__tests__/tasksScreen.render.test.tsx`,
  `src/components/__tests__/saveFailureNotice.breedingTasks.render.test.tsx` — the new prop.
- `src/domain/README.md`, `src/components/README.md`, `MODULES.md`, `EXTRACTION_INVENTORY.md`,
  `KNOWLEDGE_BASE.md`, `docs/agent/rules/AGENT_READING_MAP.md` — the rows and renders a new file needs.
- `docs/README.md`, `docs/agent/README.md` — one index row each for this page.

### The page-fill rule, in one place

`resolveBreedingTickSheetRowHeightPx(rowCount, boxHeightPx)` shares the room left under the header
and above the footer across the rows, then clamps the share between `BREEDING_TICK_ROW_MIN_PX = 26`
and `BREEDING_TICK_ROW_MAX_PX = 68`. Twelve breedings — a full 35-day page for rabbits — reach the
bottom of the page at 68 px; twenty at 42 px; three keep 68 px and the sheet stops at a third of the
page. The shared print preview only ever shrinks a sheet (`computePrintFitScale` clamps at 1), so a
short sheet is never enlarged. A list too long for the minimum height is zoomed to fit, not laid out
on page 2: overflow layout is out of scope for this proof.

### A chunk note, so the next chat does not repeat it

The PrintPreviewModal is imported **statically** by the button. The lazy `lazyNamedRoute` import used
by the task list's print button opened a second dynamic import site for the modal from another chunk
and split four shared chunks out of the all-modules build (141 against the recorded 137, which
quarantines the landing). The static import measures 137, the same as `main`; the Tasks screen is
itself a lazy route, so boot pays none of it.

The keeper entry chunk also moved: `381,823 B = 372.87 KiB` on the tip, `381,958 B = 373.01 KiB`
with the route handing the screen `snapshot.settings` for the sheet header. That 135 B crossed the
373 KiB ceiling, so `scripts/chunk-budget.json` records `largestChunkKiB: 374` with the measurement
in its reason. The sheet, its builder and the print preview are all in the lazy Tasks route chunk;
the entry pays only the route prop.

### Checks run

- `npx tsc --noEmit` — clean.
- `npx vitest run` on the four files above — 19 passed.
- `npm run build` — built; `npm run verify:chunks` — PASS at 374 KiB with the recorded raise above.
- `npm run verify:gates` — see the landing entry; the six gates a new file first turned red were fixed
  by the README rows and the regenerated `MODULES.md`, `EXTRACTION_INVENTORY.md`, `KNOWLEDGE_BASE.md`
  and reading map.
- **Proof in headless Chromium** (`playwright`, the real builder, the preview's own stage-and-fit
  step, then `page.pdf()` and a `/Type /Page` count):

  | Case | Rows | Pages | Row height | Sheet | Box | Zoom | Last row ink |
  | --- | --- | --- | --- | --- | --- | --- | --- |
  | 35 days, 12 bred in it, 2 older | 12 | 1 | 67 px | 740×926 | 740×980 | 0.97 | 88.6% of the box |
  | 60 days, 20 bred in it | 20 | 1 | 42 px | 740×958 | 740×980 | 0.97 | 91.8% of the box |
  | 35 days, 3 bred in it | 3 | 1 | 67 px | 740×305 | 740×980 | 0.97 | 27.1% of the box |

  Every case carried 12 / 20 / 3 tick boxes, the `Done | Sire | Dam | Bred | Due` headings and the
  `Rabbit — Breedings, last 35/60 days` subject. `verify:coverage` is CI-owned and was not run here.

### What was seen in the browser

- Dev server on 3016, fresh workspace, Rabbit sample herd, the `tasks` route. The filter row shows
  `Open`, `Done`, `All`, `Last 35 days` and **Breeding Tick Sheet**; pressing it opened the shared
  preview titled `Rabbit Breeding Tick Sheet`: `My Workspace` (the sample workspace name),
  `Rabbit — Breedings, last 35 days`, `Printed Dec 14, 2026`, `1 breeding`, and the line
  `Copper Creek Firestorm` · `Copper Creek Crimson Clover` · `Nov 15, 2026` · `Dec 16, 2026` behind a
  square tick box. Choosing `60 days` inside the open preview redrew it to `2 breedings` with both
  lines at 69 px and no reload.
- 1280 × 900 and 390 × 844: at phone width the five controls wrap onto a second line, the button and
  the choice stay 36 px tall, and the page does not scroll sideways (`scrollWidth` 380 against
  `innerWidth` 390). The console stayed empty in both walks.

### What is done, in flight, and what waits

- **Done:** the builder, the button and its window choice, the tests, the browser proof, the state
  page and the wire entry.
- **In flight:** the landing through the merge train at the end of this run.
- **Waits on whom:** nothing.

### The next exact step

If this page is picked up cold: read `src/domain/breedingTickSheetPrint.ts`, then the button in
`src/components/breeding/BreedingTickSheetPrintButton.tsx`. A new window is one entry in
`BREEDING_TICK_WINDOW_DAYS_OPTIONS`; a new column is one cell in the row renderer and one `<th>`.
