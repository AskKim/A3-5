SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# State page — Pedigree back before the boxes (PEDIGREE-BACK-BEFORE-BOXES-1), 2026-12-23

**Last-Edited Timestamp:** 2026-12-23
**Job:** `PEDIGREE-BACK-BEFORE-BOXES-1`. Find where the Pedigree chart cut over to one standalone card box per animal, report the cutover, restore the layout from just before it, keep later fixes that still apply, land through the Merge Train, and write this page.
**Base:** fresh `AskKim/A3-5` `origin/main` `e58c843ea` (2026-12-23T23:59Z merge train); branch `dana-pedigree-restore-2026-12-23`.
**Code commit:** `0aac00ffecc5cb8c05acf868d9613faa77ee3105` (`0aac00ffe`, 2026-12-23T23:58:58Z).
**Merge:** `2095cb5aca2dc79164cc919921f689f5d60b7884` (`2095cb5ac`, 2026-12-23T23:59:40Z, merge train `queue-1798070356266-0aac00f`).
**Wait:** 61 s from commit-ready (`0aac00ffe`) to merged (`2095cb5ac`); `npm run land` printed `LANDED 2095cb5ac on main (50s)`. The first land attempt refused because the untracked screenshot folder made the tree dirty; the folder was moved out, then `npm run land` passed.

## PART 1 — FOR HUMANS

### Cutover

- **Cutover commit:** `4329b1817129a1606be6cd9c3b026968626acba4` (`4329b1817`, 2026-12-20T00:55:13Z, `fix(pedigree): stack one generation per row on phone widths`).
- **Commit just before it:** `a4349f5e7cb82fa0d4358c40de318df1dd94d20e` (`a4349f5e7`, 2026-12-20T00:07:13Z, merge commit).
- **What changed:** at viewport widths under 640 px (`resolveStackedTreeLayout`, `STACKED_TREE_VIEWPORT_MAX_WIDTH = 640`), the chart stopped drawing the sideways pinch-zoom Bezier canvas and instead stacked the visible slots as one labelled generation per row (`pedigree-stacked-viewport`, `ped-section`-style sections, `ped-grid`, standalone `ped-card` boxes with `Sire` / `Dam` marks, no connector lines, no Fit/zoom controls, pinch and pan handlers turned off). Desktop and print were unchanged by `4329b1817`.
- **Chain after the cutover that belongs to the stacked layout:** `c26997141` (high-zoom one-column stacked grid, wrap names/IDs, 44 × 44 card buttons), `60f45037f` (wrap stacked card names and detail lines at phone width), `79bfdac6a` (level-2 `h2` generation headings in the stacked tree; parent-picker tab fix), `0aecf1f41` (subject summary wrap; high-zoom panel rules), `c743036d5` (drop `truncate` on the non-compact stacked card only; note says "the 1280 canvas and compact path keep truncation"), with `680774287` moving the high-zoom CSS blocks. `583ae091c` removed seven unused lazy `FounderAndHeritabilityPanel` wrappers and was not restored.

### What the older chart was

The chart before `4329b1817` was **not** an HTML canvas or a table. From the first source commit (`1345ef9c2`, 2026-11-27) it was a pinch-to-zoom **DOM card canvas**:

- a 1074 px wide stage inside `.pedigree-pinch-viewport` holding fixed-size absolutely positioned `.ped-card` boxes (198 × 88 px at 4 Gen) laid out by generation columns, with `<svg>` Bezier connector paths drawn behind them (`nodeCoords`, `connectorPaths`);
- pan by drag/wheel/scroll bars and by arrow keys, pinch to zoom and `+` / `−` buttons (20%–200%), `Fit`, and a reset-to-100% control;
- on phones and tablets it opened at 100% zoom with the subject card centred (`resolveOpeningTreeZoom`, `resolveOpeningTreeScroll`).

Code lived in `src/components/pedigree/PedigreeCanvas.tsx` (before `24f90e247` on 2026-12-03 moved it out of `src/components/PedigreeScreen.tsx`), `pedigreeTypes.ts`, `usePedigreeScreenBindings.tsx`, and the `.pedigree-pinch-viewport` CSS in `src/index.css`. The pedigree route in `src/App.tsx` and `src/components/routes/pedigree.tsx` did not cut over.

**Candidates checked and ruled out:** `d3fcb53e42` (2026-12-15) is a keeper-walk copy/hint fix, including the phone opening zoom/scroll helpers; `f80eb114f6` (2026-12-15) adds the folded-branch cue and the card legend. Neither changes the chart design to standalone boxes. No older commit replaced a canvas drawing or a table with DOM cards: the screen has drawn DOM cards since its first source commit.

**What still exists on main from the older version:** the whole non-stacked branch of `PedigreeCanvas.tsx` (SVG connector paths, `nodeCoords`/`connectorPaths`, absolute card layout), the pinch/pan/wheel/keyboard handler in `usePedigreeScreenBindings.tsx`, the Fit and zoom controls, the `.pedigree-pinch-viewport` CSS, and the opening zoom/scroll rules in `pedigreeTypes.ts`.

### What was restored

Restored the pre-cutover chart at every width by removing the stacked path:

- removed the `stackedTree` state, resize listener, stacked prop, pinch/pan guard, `stackedGenerationGroups`, and the stacked JSX;
- the phone now renders the same `.pedigree-pinch-viewport` canvas as desktop: SVG connector paths, absolute fixed-size cards, Fit and `+` / `−` / zoom controls, pinch hint, `touch-action: none`, pan by touch/wheel/arrow keys, and opening at 100% centred on the subject;
- removed the stacked-only CSS rules (`.ped-t .ped-anc`, `.ped-t .ped-name`, `.ped-t .ped-id`, `.ped-t .ped-rel`, `.ped-t .ped-top`, `.ped-t .ped-card`);
- removed `STACKED_TREE_VIEWPORT_MAX_WIDTH` and `resolveStackedTreeLayout`.

**Later fixes kept on the restored layout:**

- **Headings and generation labels:** `79bfdac6a` level-2 headings stay under the page `h1`. The canvas column generation labels (`Subject (Gen 0)`, `Parents (Gen 1)`, …) are now `h2` elements with the same look and position. There are still no `h3` headings.
- **Accessible names and region:** the region keeps `${subject.name} ${drawnGenerations}-generation pedigree chart (use arrow keys to pan, +/- to zoom, 0 to reset)`; card name buttons, missing-parent Link labels and branch toggle labels are unchanged.
- **Focus and keyboard paths:** `handleViewportKeyDown` (arrows, `+`, `-`, `0`), card `onFocus` `scrollIntoView`, and focus-visible outlines are unchanged; the pinch/pan effect is active again on phones.
- **Card relation marks:** `9b2f95e3c` keeps `Sire` / `Dam` marks on non-compact cards (`!compact && relationLabel`), with the same accessible card names.
- **Wrap and zoom fixes:** `0aecf1f41` wrapped subject summary, `680774287` `pbtn` wrapping and high-zoom control rules, 44 px high-zoom control heights, `8f67f912a` 8 Gen card sizing, `02ebc72c8` trimmed generation-label renderer, all stay.
- **No-truncation rule `c743036d50`:** that rule dropped `truncate` only on the now-removed non-compact stacked card and its own commit note says "the 1280 canvas and compact path keep truncation." With the stacked layout gone, the restored canvas cards keep their truncation classes (the pre-cutover look). No wider wrapping change was added to the fixed-size canvas cards.

**Not touched:** `PedigreeScreen.tsx`, `PedigreeControlsPanel.tsx`, other screens, budgets, ceilings, gates and prompts. `PedigreeCanvas` is used only by `src/components/PedigreeScreen.tsx` (`src/components/routes/pedigree.tsx` renders `PedigreeScreen`); the Pedigree print preview, certificate and export use their own renderers (`PrintPreviewModal.tsx`, `BlankTemplatePrintPreview.tsx`, `pedigreePdf.ts`, `binderSections.ts` `table.ped-table`, `shareablePedigreeCard.ts`), so they are unchanged.

### Before and after in the built app

Walked the built app (`npm run build`, keeper base `/`) with Playwright 1.65.2 Chromium 159 at 1280 × 900 and 390 × 844, fresh context per width, sample Rabbit herd, 4 Gen (`Cinnamon Hollow Ember`), 15 cards, 0 page errors. The chart card was scrolled to the top for the screenshot. Screenshots: [`before-1280x900.png`](./pedigree-back-before-boxes-2026-12-23/before-1280x900.png), [`after-1280x900.png`](./pedigree-back-before-boxes-2026-12-23/after-1280x900.png), [`before-390x844.png`](./pedigree-back-before-boxes-2026-12-23/before-390x844.png), [`after-390x844.png`](./pedigree-back-before-boxes-2026-12-23/after-390x844.png).

| Width | Before (main `e58c843ea`) | After (branch, landed `2095cb5ac`) |
| --- | --- | --- |
| 1280 × 900 | `pinch-canvas`; 15 cards, 14 SVG paths, Fit/zoom controls; 0 `h2` generation labels; chart card 1230 px wide | `pinch-canvas`; 15 cards, 14 SVG paths, Fit/zoom controls; 4 `h2` generation labels (same visual labels); chart card 1230 px wide; no page horizontal scroll |
| 390 × 844 | `stacked`; 15 cards in one column per generation, 0 SVG paths, no zoom controls, hint `One generation per row, top to bottom…`, `h2` sections Subject/Parents/Grandparents/Great-Grandparents, chart card 364 × 1144 px | `pinch-canvas`; 15 cards, 14 SVG paths, Fit/zoom controls, hint `Pinch to zoom or use +/- buttons (20%–200%)…`, 4 `h2` generation labels, 100% zoom centred on the subject card, chart card 364 × 473 px; no page horizontal scroll |

No new words were added to the screen; the hint string and region label are the pre-cutover ones already in the code.

## PART 2 — FOR AI / DEVELOPERS

### Files touched (code commit `0aac00ffe`)

- `src/components/pedigree/PedigreeCanvas.tsx` — dropped `stackedTree` prop and destructure, `stackedGenerationGroups`, the `stacked` parameter and conditionals in `renderCard`, the stacked viewport JSX/branch, and stacked aria-label/hint/style variants; always renders the canvas, Fit/zoom controls (`:552`, `:569`) and the pinch hint (`:591`); canvas region `:621-627`; generation labels became `h2` at `:687`.
- `src/components/pedigree/pedigreeTypes.ts` — removed `STACKED_TREE_VIEWPORT_MAX_WIDTH` and `resolveStackedTreeLayout`; kept `pedigreeGenerationLabel` (`:86`), `resolveOpeningTreeZoom` (`:99`) and `resolveOpeningTreeScroll` (`:112`).
- `src/components/pedigree/usePedigreeScreenBindings.tsx` — removed `stackedTree` state/resize effect/return field; pinch-pan effect active again (`:761`); opening zoom/scroll unchanged (`:1158-1168`).
- `src/index.css` — removed the stacked `.ped-t` rules at the 40rem, 24rem/high-zoom and 12rem media blocks; kept `.pedigree-pinch-viewport` `touch-action: none` (line 582) and `.ped-name` 10 px high-zoom rule.
- `src/components/__tests__/pedigreeExplorer.render.test.tsx` — high-zoom ancestor card test now asserts the restored canvas at 390/195/98 px (`.pedigree-pinch-viewport`, no `.pedigree-stacked-viewport`/`.ped-t`, 14 SVG connector paths, Fit/zoom buttons, pinch hint, 14 absolute `ped-card` ancestor cards with `.ped-rel`/`.ped-name`/`.ped-id`, no `.ped-t ` CSS); heading test keeps level-2 `Subject (Gen 0)` / `Parents (Gen 1)` headings and no `h3`.
- `KNOWLEDGE_BASE.md` — regenerated with `npm run knowledge:write` (702 source files, 252,077 lines; old 252,230; test lines 254,193; `src/index.css` 1,732 lines).
- This page and the four PNGs under `docs/agent/state/pedigree-back-before-boxes-2026-12-23/` are in the following docs commit.

### Checks

| Check | Result |
| --- | --- |
| `npx vitest run src/components/__tests__/pedigreeExplorer.render.test.tsx src/components/__tests__/pedigreeScreenModes.render.test.tsx src/components/__tests__/pedigreeScreenResiduals.render.test.tsx src/components/__tests__/usePedigreeScreenBindings.test.tsx` | PASS — 4 files / 94 tests |
| `npm run lint` (`tsc --noEmit`) | PASS |
| `npm run verify:bundle-budget` | PASS — both directions under every ceiling |
| `npm run build` | PASS — precache 124 entries / 4640.69 KiB after vs 4642.77 KiB before (`npm run build` on `e58c843ea`) |
| `npm run verify:gates` | PASS |
| `npm run verify:landing-tree` | PASS |
| `git diff --check` | PASS (clean) |

Bundle budget figures (`scripts/chunk-budget.json` unchanged; no ceiling raised):

| Direction | Measure | Build result | Ceiling |
| --- | --- | --- | --- |
| Dev preview (base `/A3-5/`) | chunks / edges / largest chunk | 115 / 657 / 371 KiB | 115 / 657 / 371 KiB |
| Dev preview | precache | 132 entries / 4974 KiB | 132 entries / 4976 KiB |
| Dev preview | boot | 21 chunks / 1198 KiB | 29 chunks / 1217 KiB (keeper 1213 + 4 KiB allowance) |
| Keeper (base `/`) | chunks / edges / largest chunk | 107 / 610 / 370 KiB | 112 / 641 / 372 KiB |
| Keeper | precache | 124 entries / 4643 KiB | 133 entries / 4655 KiB |
| Keeper | boot | 21 chunks / 1195 KiB | 29 chunks / 1213 KiB |

### Evidence notes

- Screenshot probe: `docs/agent/state/pedigree-back-before-boxes-2026-12-23/` (`before-*` from main `e58c843ea` build; `after-*` from branch build). Before at 390: stacked sections, `h2` headings, 0 SVG paths, no Fit/zoom; after at 390: `.pedigree-pinch-viewport`, 14 paths, Fit/`Zoom out pedigree`/`Zoom in pedigree`, region label with `use arrow keys to pan`, `bodyScrollW` 390 = `bodyClientW` 390 at both widths.
- `git log` path evidence: `PedigreeCanvas.tsx` and `pedigreeTypes.ts` history begins at `1345ef9c2`; `git log -S '<canvas'` and `getContext` in `src/components` found no canvas drawing; `d3fcb53e42` and `f80eb114f6` diffs inspected.
