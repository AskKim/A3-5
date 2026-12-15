SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# Zoom reflow walk, 2026-12-15

**Last-Edited Timestamp:** 2026-12-15

## PART 1 — FOR HUMANS

Idle-work job 2 (Tier A, look-and-record). This page is filled in rows. **Only row 1 is done:**
Pedigree at 390 × 844 with 200% browser zoom. Rows 2 and 3 have not started. No app code changed;
no gate, ceiling or count moved.

### Row 1 — Pedigree at 390 × 844, 200% zoom

**Build and viewport.** Local production keeper build of `origin/main` tip `ee4666dc1`
(`build.json` reports commit `ee4666dc`, built at `2026-12-15T19:34:23.087Z`), served at
`http://127.0.0.1:3015/pedigree/`. The window is 390 × 844; 200% browser zoom was modelled as an
effective CSS viewport of **195 × 422** at device pixel ratio 2, so screenshots are 390 × 844
output pixels. Walked in headless Chromium through Playwright; no unit test was used as evidence.
The seed workspace is `Zoom Reflow Walk` (Rabbit only), subject
`Cinnamon Hollow Ember (NZR-104) — Doe`. The Startup Recovery Guard session markers were cleared
before loading and the guard did not appear in any screenshot; it is not a finding.

**Before (100%).** [pedigree-390x844-100.png](../state/zoom-reflow-2026-12-15/pedigree-390x844-100.png)
shows the same 390 × 844 window at 100%: header `Settings`, species `Rabbit`, the six generation
buttons in one row, `Export .HTM / Print PDF` and the bottom-nav labels are all readable. The
animal selector already cuts off ` Doe` even at 100% (it shows
`Cinnamon Hollow Ember (NZR-104) —` in a 332 CSS-wide box;
[crop](../state/zoom-reflow-2026-12-15/pedigree-390x844-100-el-animal-select.png)).

**After (200%).** [pedigree-390x844-200.png](../state/zoom-reflow-2026-12-15/pedigree-390x844-200.png)
shows the first screen at 200% (doc height 1620 CSS). The rest of the page is in the scroll-state
shots [seg01](../state/zoom-reflow-2026-12-15/pedigree-390x844-200-seg01-y360.png),
[seg02](../state/zoom-reflow-2026-12-15/pedigree-390x844-200-seg02-y720.png),
[seg03](../state/zoom-reflow-2026-12-15/pedigree-390x844-200-seg03-y1080.png) and
[seg04](../state/zoom-reflow-2026-12-15/pedigree-390x844-200-seg04-y1198.png).
The header and top-card crops are
[top-controls](../state/zoom-reflow-2026-12-15/pedigree-390x844-200-top-controls.png) and
[nav-overlap](../state/zoom-reflow-2026-12-15/pedigree-390x844-200-nav-overlap.png).

**Short answer.** 32 controls or text lines break at 200% on Pedigree: the header `Settings`
button is cut off, both selectors cut their chosen value, the subject line truncates, three
bottom-nav labels collide or clip, three controls sit under the fixed bottom nav at scroll top,
and 22 tree controls (14 ancestor nodes and 8 `+ Gen 4+` expand buttons) sit off-screen right in
the tree's horizontal scroll pane. No control was wholly unreachable: the tree controls are
reachable by panning inside the tree, the controls under the bottom nav come clear with one page
scroll, and the header button and selectors remain on screen.

#### A. Header, selectors and subject line

Screen: Pedigree (`/pedigree/`), window 390 × 844, zoom 200% (195 × 422 CSS). Coordinates are CSS
pixels at scroll top.

| # | Control and exact words | Where it sits | What breaks | Screenshot | Severity |
| --- | --- | --- | --- | --- | --- |
| 1 | `Settings` | Global header, top right: button x=160.5–251.5, y=5.5–49.5, 91 × 44; header clips at x=195 | Button extends 56.5 CSS past the header's right clip edge; only the gear icon and the start of `S` show. The word `Settings` cannot be read. Only the visible gear portion is on screen. | [header crop](../state/zoom-reflow-2026-12-15/pedigree-390x844-200-el-header.png) · [button crop](../state/zoom-reflow-2026-12-15/pedigree-390x844-200-el-settings.png) | Medium |
| 2 | `Rabbit` (field label `Species:`) | Species bar, right of `Species:`: select x=90–166, y=81–119, 76 × 38 | Selected value is 51 CSS of text in about 32 CSS of inner text space; the native select shows only `Rab` plus its chevron. The keeper cannot confirm the species; the select box itself remains on screen. | [select crop](../state/zoom-reflow-2026-12-15/pedigree-390x844-200-el-species-select.png) · [top crop](../state/zoom-reflow-2026-12-15/pedigree-390x844-200-top-controls.png) | High |
| 3 | `Cinnamon Hollow Ember (NZR-104) — Doe` | Subject selector under the species bar: select x=29–166, y=161–203, 137 × 42 | Selected option is 322 CSS of text in about 89 CSS of inner text space; it shows only `Cinnamon H` plus its chevron. The keeper cannot confirm which rabbit's tree is open. At 100% this selector already cuts ` Doe` in its 332 CSS-wide box. | [select crop](../state/zoom-reflow-2026-12-15/pedigree-390x844-200-el-animal-select.png) · [top crop](../state/zoom-reflow-2026-12-15/pedigree-390x844-200-top-controls.png) · [100% crop](../state/zoom-reflow-2026-12-15/pedigree-390x844-100-el-animal-select.png) | Medium |
| 4 | `Cinnamon Hollow Ember · 5-Gen` (static text, not a control) | Subject line under the selector: span x=25–170, y=760–776, 145 × 16; scrollWidth 187 | Ends with an ellipsis: the visible text is `Cinnamon Hollow Emb…`; `er · 5-Gen` is hidden, so the generation count is lost. | [line crop](../state/zoom-reflow-2026-12-15/pedigree-390x844-200-el-subject-line.png) · [in context](../state/zoom-reflow-2026-12-15/pedigree-390x844-200-subject-line.png) | Medium |

#### B. Bottom navigation and controls under it at scroll top

Screen: Pedigree (`/pedigree/`), window 390 × 844, zoom 200% (195 × 422 CSS). The fixed bottom
nav is x=0–195, y=366–422, 195 × 56 CSS (13% of the viewport height). Each tab is 39 × 55 CSS.

| # | Control and exact words | Where it sits | What breaks | Screenshot | Severity |
| --- | --- | --- | --- | --- | --- |
| 5 | `7 Gen` | Generation grid row 3, left: button x=32–85, y=350–384, 53 × 34 | At scroll top the fixed bottom nav covers y=366–384, the lower 18 CSS of the 34 CSS button, and cuts its label. One page scroll lifts it clear. | [nav overlap](../state/zoom-reflow-2026-12-15/pedigree-390x844-200-nav-overlap.png) · [after scroll](../state/zoom-reflow-2026-12-15/pedigree-390x844-200-control-gen-7-Gen.png) · [button crop](../state/zoom-reflow-2026-12-15/pedigree-390x844-200-el-gen-7-Gen.png) | Low |
| 6 | `8 Gen` | Generation grid row 3, right: button x=85–139, y=350–384, 54 × 34 | At scroll top the fixed bottom nav covers y=366–384, the lower 18 CSS of the 34 CSS button, and cuts its label. One page scroll lifts it clear. | [nav overlap](../state/zoom-reflow-2026-12-15/pedigree-390x844-200-nav-overlap.png) · [after scroll](../state/zoom-reflow-2026-12-15/pedigree-390x844-200-control-gen-8-Gen.png) · [button crop](../state/zoom-reflow-2026-12-15/pedigree-390x844-200-el-gen-8-Gen.png) | Low |
| 7 | `Export .HTM / Print PDF` | Under the generation grid: button x=29–166, y=395–439, 137 × 44 | At scroll top the button is entirely hidden: the fixed nav covers y=395–422 (27 CSS of its 44 CSS height) and the bottom 17 CSS is below the 422 CSS viewport. One page scroll brings it fully clear. | [after scroll](../state/zoom-reflow-2026-12-15/pedigree-390x844-200-control-Export-HTM-Print-PDF.png) · [button crop](../state/zoom-reflow-2026-12-15/pedigree-390x844-200-el-export-button.png) | Low |
| 8 | `Dashboard` | Bottom nav tab 2: button x=39–78, y=367–422, 39 × 55; label box 39 CSS | Label text is 55 CSS wide and overflows 16 CSS into the `Herd` tab; the bar reads `DashboardHerd` and the words collide. | [nav crop](../state/zoom-reflow-2026-12-15/pedigree-390x844-200-el-bottom-nav.png) · [tab context](../state/zoom-reflow-2026-12-15/pedigree-390x844-200-control-nav-Dashboard.png) | High |
| 9 | `Breeding` | Bottom nav tab 4: button x=117–156, y=367–422, 39 × 55; label box 39 CSS | Label text is 45 CSS wide and overflows 6 CSS into the `Pedigree` tab; the bar reads `BreedingPedigree` and the words collide. | [nav crop](../state/zoom-reflow-2026-12-15/pedigree-390x844-200-el-bottom-nav.png) · [tab context](../state/zoom-reflow-2026-12-15/pedigree-390x844-200-control-nav-Breeding.png) | High |
| 10 | `Pedigree` | Bottom nav tab 5: button x=156–195, y=367–422, 39 × 55; label box 39 CSS | Label text is 44 CSS wide: it overflows 5 CSS past the right viewport edge (clipped) and collides with `Breeding` on its left. The active tab's word is cut at the screen edge. | [nav crop](../state/zoom-reflow-2026-12-15/pedigree-390x844-200-el-bottom-nav.png) · [tab context](../state/zoom-reflow-2026-12-15/pedigree-390x844-200-control-nav-Pedigree.png) | High |

Not broken in the bottom bar: `All Species` wraps to two lines `All` / `Species` (label box
39 × 23 CSS, bottom y=417, fully visible inside the 422 CSS viewport); `Herd` fits (24 CSS text
inside the 39 CSS tab).

#### C. Pedigree tree controls off-screen right inside the scroll pane

Screen: Pedigree (`/pedigree/`), window 390 × 844, zoom 200% (195 × 422 CSS). The tree pane
`.pedigree-pinch-viewport` is x=13–182, y=1132.5–1432.5 CSS, client 169 × 300, with
`scrollWidth 926` and `scrollHeight 656`; on load it is auto-centred at `scrollLeft 29`,
`scrollTop 174`. Page width is 195 CSS and the tree pane's right edge is x=182 CSS. Only the
subject node `Cinnamon Hollow Ember` (button x=21–147, y=1260–1284 CSS, with its `NZR-104 · Red`
line) shows inside the pane on load. The 22 controls below sit to the right of x=182 CSS, needing
horizontal panning inside the pane; they are reachable by panning, not unreachable, but hidden
on open. `x` values are viewport CSS pixels at scroll top; `y` is document CSS pixels.

| # | Control and exact words | Where it sits | What breaks | Screenshot | Severity |
| --- | --- | --- | --- | --- | --- |
| 11 | `Briarwood Baron N3-1` | Gen 3 column: x=615–728, w=113, y=1000.5 | Off-screen right of the tree pane (x=13–182); needs horizontal pan. | [crop](../state/zoom-reflow-2026-12-15/pedigree-390x844-200-el-node-Briarwood-Baron-N3-1.png) · [in tree](../state/zoom-reflow-2026-12-15/pedigree-390x844-200-control-Briarwood-Baron-N3-1.png) | Low |
| 12 | `Cloverdale Duchess N3-2` | Gen 3 column: x=615–744, w=129, y=1074.5 | Off-screen right of the tree pane (x=13–182); needs horizontal pan. | [crop](../state/zoom-reflow-2026-12-15/pedigree-390x844-200-el-node-Cloverdale-Duchess-N3-2.png) · [in tree](../state/zoom-reflow-2026-12-15/pedigree-390x844-200-control-Cloverdale-Duchess-N3-2.png) | Low |
| 13 | `Timberline Cavalier N3-3` | Gen 3 column: x=615–742, w=127, y=1148.5 | Off-screen right of the tree pane (x=13–182); needs horizontal pan. | [crop](../state/zoom-reflow-2026-12-15/pedigree-390x844-200-el-node-Timberline-Cavalier-N3-3.png) · [in tree](../state/zoom-reflow-2026-12-15/pedigree-390x844-200-control-Timberline-Cavalier-N3-3.png) | Low |
| 14 | `Ironwood Autumn N3-4` | Gen 3 column: x=615–736, w=121, y=1222.5 | Off-screen right of the tree pane (x=13–182); needs horizontal pan. | [crop](../state/zoom-reflow-2026-12-15/pedigree-390x844-200-el-node-Ironwood-Autumn-N3-4.png) · [in tree](../state/zoom-reflow-2026-12-15/pedigree-390x844-200-control-Ironwood-Autumn-N3-4.png) | Low |
| 15 | `Meadowlark Vanguard N3-5` | Gen 3 column: x=615–758, w=143, y=1296.5 | Off-screen right of the tree pane (x=13–182); needs horizontal pan. | [crop](../state/zoom-reflow-2026-12-15/pedigree-390x844-200-el-node-Meadowlark-Vanguard-N3-5.png) · [in tree](../state/zoom-reflow-2026-12-15/pedigree-390x844-200-control-Meadowlark-Vanguard-N3-5.png) | Low |
| 16 | `Oakridge Saffron N3-6` | Gen 3 column: x=615–732, w=117, y=1370.5 | Off-screen right of the tree pane (x=13–182); needs horizontal pan. | [crop](../state/zoom-reflow-2026-12-15/pedigree-390x844-200-el-node-Oakridge-Saffron-N3-6.png) · [in tree](../state/zoom-reflow-2026-12-15/pedigree-390x844-200-control-Oakridge-Saffron-N3-6.png) | Low |
| 17 | `Redwood Sterling N3-7` | Gen 3 column: x=615–736, w=121, y=1444.5 | Off-screen right of the tree pane (x=13–182); needs horizontal pan. | [crop](../state/zoom-reflow-2026-12-15/pedigree-390x844-200-el-node-Redwood-Sterling-N3-7.png) · [in tree](../state/zoom-reflow-2026-12-15/pedigree-390x844-200-control-Redwood-Sterling-N3-7.png) | Low |
| 18 | `Suncrest Celeste N3-8` | Gen 3 column: x=615–729, w=114, y=1518.5 | Off-screen right of the tree pane (x=13–182); needs horizontal pan. | [crop](../state/zoom-reflow-2026-12-15/pedigree-390x844-200-el-node-Suncrest-Celeste-N3-8.png) · [in tree](../state/zoom-reflow-2026-12-15/pedigree-390x844-200-control-Suncrest-Celeste-N3-8.png) | Low |
| 19 | `Ironwood Champion N2-1` | Gen 2 column: x=417–549, w=132, y=1037.5 | Off-screen right of the tree pane (x=13–182); needs horizontal pan. | [crop](../state/zoom-reflow-2026-12-15/pedigree-390x844-200-el-node-Ironwood-Champion-N2-1.png) · [in tree](../state/zoom-reflow-2026-12-15/pedigree-390x844-200-control-Ironwood-Champion-N2-1.png) | Low |
| 20 | `Briarwood Camellia N2-2` | Gen 2 column: x=417–547, w=130, y=1185.5 | Off-screen right of the tree pane (x=13–182); needs horizontal pan. | [crop](../state/zoom-reflow-2026-12-15/pedigree-390x844-200-el-node-Briarwood-Camellia-N2-2.png) · [in tree](../state/zoom-reflow-2026-12-15/pedigree-390x844-200-control-Briarwood-Camellia-N2-2.png) | Low |
| 21 | `Oakridge Commodore N2-3` | Gen 2 column: x=417–562, w=145, y=1333.5 | Off-screen right of the tree pane (x=13–182); needs horizontal pan. | [crop](../state/zoom-reflow-2026-12-15/pedigree-390x844-200-el-node-Oakridge-Commodore-N2-3.png) · [in tree](../state/zoom-reflow-2026-12-15/pedigree-390x844-200-control-Oakridge-Commodore-N2-3.png) | Low |
| 22 | `Timberline Rosette N2-4` | Gen 2 column: x=417–542, w=125, y=1481.5 | Off-screen right of the tree pane (x=13–182); needs horizontal pan. | [crop](../state/zoom-reflow-2026-12-15/pedigree-390x844-200-el-node-Timberline-Rosette-N2-4.png) · [in tree](../state/zoom-reflow-2026-12-15/pedigree-390x844-200-control-Timberline-Rosette-N2-4.png) | Low |
| 23 | `Timberline Sterling N1-1` | Gen 1 column: x=219–340, w=121, y=1111.5 | Off-screen right of the tree pane (x=13–182); needs horizontal pan. | [crop](../state/zoom-reflow-2026-12-15/pedigree-390x844-200-el-node-Timberline-Sterling-N1-1.png) · [in tree](../state/zoom-reflow-2026-12-15/pedigree-390x844-200-control-Timberline-Sterling-N1-1.png) | Low |
| 24 | `Ironwood Celeste N1-2` | Gen 1 column: x=219–336, w=117, y=1407.5 | Off-screen right of the tree pane (x=13–182); needs horizontal pan. | [crop](../state/zoom-reflow-2026-12-15/pedigree-390x844-200-el-node-Ironwood-Celeste-N1-2.png) · [in tree](../state/zoom-reflow-2026-12-15/pedigree-390x844-200-control-Ironwood-Celeste-N1-2.png) | Low |
| 25 | `+ Gen 4+` (accessible name `Expand generation 4 plus ancestors for Briarwood Baron N3-1: known ancestors`) | x=784.4–844.4, w=60.4, right of Briarwood Baron N3-1, y=1009.5 | Off-screen right of the tree pane (x=13–182); needs horizontal pan. | [crop](../state/zoom-reflow-2026-12-15/pedigree-390x844-200-el-expand-Briarwood-Baron-N3-1.png) · [in tree](../state/zoom-reflow-2026-12-15/pedigree-390x844-200-control-expand-Briarwood-Baron-N3-1.png) | Low |
| 26 | `+ Gen 4+` (accessible name `Expand generation 4 plus ancestors for Cloverdale Duchess N3-2: known ancestors`) | x=784.4–844.4, w=60.4, right of Cloverdale Duchess N3-2, y=1083.5 | Off-screen right of the tree pane (x=13–182); needs horizontal pan. | [crop](../state/zoom-reflow-2026-12-15/pedigree-390x844-200-el-expand-Cloverdale-Duchess-N3-2.png) · [in tree](../state/zoom-reflow-2026-12-15/pedigree-390x844-200-control-expand-Cloverdale-Duchess-N3-2.png) | Low |
| 27 | `+ Gen 4+` (accessible name `Expand generation 4 plus ancestors for Timberline Cavalier N3-3: known ancestors`) | x=784.4–844.4, w=60.4, right of Timberline Cavalier N3-3, y=1157.5 | Off-screen right of the tree pane (x=13–182); needs horizontal pan. | [crop](../state/zoom-reflow-2026-12-15/pedigree-390x844-200-el-expand-Timberline-Cavalier-N3-3.png) · [in tree](../state/zoom-reflow-2026-12-15/pedigree-390x844-200-control-expand-Timberline-Cavalier-N3-3.png) | Low |
| 28 | `+ Gen 4+` (accessible name `Expand generation 4 plus ancestors for Ironwood Autumn N3-4: known ancestors`) | x=784.4–844.4, w=60.4, right of Ironwood Autumn N3-4, y=1231.5 | Off-screen right of the tree pane (x=13–182); needs horizontal pan. | [crop](../state/zoom-reflow-2026-12-15/pedigree-390x844-200-el-expand-Ironwood-Autumn-N3-4.png) · [in tree](../state/zoom-reflow-2026-12-15/pedigree-390x844-200-control-expand-Ironwood-Autumn-N3-4.png) | Low |
| 29 | `+ Gen 4+` (accessible name `Expand generation 4 plus ancestors for Meadowlark Vanguard N3-5: known ancestors`) | x=784.4–844.4, w=60.4, right of Meadowlark Vanguard N3-5, y=1305.5 | Off-screen right of the tree pane (x=13–182); needs horizontal pan. | [crop](../state/zoom-reflow-2026-12-15/pedigree-390x844-200-el-expand-Meadowlark-Vanguard-N3-5.png) · [in tree](../state/zoom-reflow-2026-12-15/pedigree-390x844-200-control-expand-Meadowlark-Vanguard-N3-5.png) | Low |
| 30 | `+ Gen 4+` (accessible name `Expand generation 4 plus ancestors for Oakridge Saffron N3-6: known ancestors`) | x=784.4–844.4, w=60.4, right of Oakridge Saffron N3-6, y=1379.5 | Off-screen right of the tree pane (x=13–182); needs horizontal pan. | [crop](../state/zoom-reflow-2026-12-15/pedigree-390x844-200-el-expand-Oakridge-Saffron-N3-6.png) · [in tree](../state/zoom-reflow-2026-12-15/pedigree-390x844-200-control-expand-Oakridge-Saffron-N3-6.png) | Low |
| 31 | `+ Gen 4+` (accessible name `Expand generation 4 plus ancestors for Redwood Sterling N3-7: known ancestors`) | x=784.4–844.4, w=60.4, right of Redwood Sterling N3-7, y=1453.5 | Off-screen right of the tree pane (x=13–182); needs horizontal pan. | [crop](../state/zoom-reflow-2026-12-15/pedigree-390x844-200-el-expand-Redwood-Sterling-N3-7.png) · [in tree](../state/zoom-reflow-2026-12-15/pedigree-390x844-200-control-expand-Redwood-Sterling-N3-7.png) | Low |
| 32 | `+ Gen 4+` (accessible name `Expand generation 4 plus ancestors for Suncrest Celeste N3-8: known ancestors`) | x=784.4–844.4, w=60.4, right of Suncrest Celeste N3-8, y=1527.5 | Off-screen right of the tree pane (x=13–182); needs horizontal pan. | [crop](../state/zoom-reflow-2026-12-15/pedigree-390x844-200-el-expand-Suncrest-Celeste-N3-8.png) · [in tree](../state/zoom-reflow-2026-12-15/pedigree-390x844-200-control-expand-Suncrest-Celeste-N3-8.png) | Low |

### Limits of row 1

- Only the Pedigree screen was walked for this row. The certificate dialog, print preview, 400%
  zoom and the other screens were not walked.
- The fixed bottom nav overlaps content at scroll top; a control covered by it is recorded above
  when it is cut off or hidden there, with the note that page scrolling clears it. The tree's
  off-screen controls are recorded as hidden on open, reachable by panning inside the tree.
- Both selectors use native rendering, so their cut text is shown by the element screenshots and
  measured from the computed font and box, not by `scrollWidth`.
- No app code, copy, gate, ceiling or count was changed.

## PART 2 — FOR AI / DEVELOPERS

- **Scope:** idle-work job 2 row 1 only: Pedigree at 390 × 844, 200% browser zoom. Row 2
  (certificate dialog and print preview at 200%) and row 3 (400% on the same screens) are not
  started; no other screen, hidden module or audit build was walked for this row.
- **Build:** `origin/main` `ee4666dc1958cdef863547b99833bea359d10a32`, local `npm run build`
  (`build.json`: `commit: ee4666dc`, `builtAt: 2026-12-15T19:34:23.087Z`, `dev: false`), served
  from `/tmp/bo-row1-dist` at `http://127.0.0.1:3015`.
- **Browser method:** Playwright persistent Chromium context, headless, `serviceWorkers: 'block'`,
  app route `/pedigree/`. 200% zoom was modelled as viewport 195 × 422 CSS with
  `deviceScaleFactor: 2` on a 390 × 844 window; screenshots are 390 × 844 device pixels. The
  100% before shot used viewport 390 × 844, `deviceScaleFactor: 1`.
- **Profile and guard:** copy of the seeded workspace profile `Zoom Reflow Walk` (Rabbit only),
  subject `Cinnamon Hollow Ember (NZR-104) — Doe`. The three Startup Recovery Guard session keys
  (`pedigree_boot_crash_ts`, `pedigree_pending_boot_ts`, `pedigree_preboot_reload_ts`) were removed
  in an init script; the guard was absent from every capture.
- **Measurements:** DOM `getBoundingClientRect()` plus `scrollWidth`/`clientWidth` for clipping;
  the tree pane `.pedigree-pinch-viewport` was measured at 169 × 300 client with
  `scrollWidth 926`, `scrollHeight 656`, initial `scrollLeft 29`, `scrollTop 174`. The subject
  line's visible prefix (`Cinnamon Hollow Emb…`) was checked with canvas `measureText` at its
  computed 12 px/500 font inside 145 CSS with a 9 CSS ellipsis. No unit test was used as evidence.
- **Screenshots:** 69 PNGs under
  [`docs/agent/state/zoom-reflow-2026-12-15/`](../state/zoom-reflow-2026-12-15/), with the
  before/after, scroll-state, element-crop and per-control pairs linked in the row tables above.
- **Unchanged:** no source, copy, gate, ceiling, budget, prompt or count touched. The branch is
  `job-2-zoom-reflow-row-1`, based on `ee4666dc1`; it was not landed because `origin/main` was
  not green during this work.
