SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# State — `PEDIGREE-CARD-FIT-1` 4-generation card fit at 320 px (2026-12-24)

**Last-Edited Timestamp:** 2026-12-24
**Job:** `PEDIGREE-CARD-FIT-1` from `AskKim/staging` `plans/workorder-pedigree-card-fit-1.yml` (row 2 of `SHAPE-3-NARROW-DENSE-2026-12-24.md`). Fix the 4-generation pedigree card at 320 px. No keeper word changed. `src/index.css` lines 1078-1082 (`[class*='grid-cols-']`, owned by `NARROW-DENSE-FIX-1`) were not touched.
**Base:** `AskKim/A3-5` `origin/main` `9a73e26ae` (staging order at `1d2a501`); branch `freebuff/2a197340348428f1905b4e57`.
**Keeper builds walked:** `npm run build`; base `/`; before fix entry `assets/index-DnXBvsXu.js`, `builtAt` `2026-12-24T10:50:14.143Z`, commit `cb3769eb`, `dev` false. After fix entry `assets/index-D93hwwWM.js`, 378,456 B, sha256 `a7a8504288eb3c909bde3862bf4e404eb310913c2634a2f2c4f8b5628c255bc1`, `builtAt` `2026-12-24T13:34:56.207Z`, commit `28ae60bc`, `appVersion` `0.1.0-alpha.4`, `dev` false; PWA precache 123 entries / 4,642.04 KiB; `sw.js` 40,169 B, sha256 `b2b10ad44fe2337b419d6be04965c3b42ed1c76b4ace000bb39e028cbb4916d9`.
**Browser and server:** Playwright 1.65.2 headless Chromium 159 (build 1255), Android phone UA, touch and mobile on, DPR 2, persistent profile `/tmp/pcf-profile`, loopback `npx vite preview --host 127.0.0.1 --port 3013 --strictPort` serving `dist/`. **320 × 568** primary (plus 320 × 512, 640 × 512, 195 × 422, 98 × 211, 390 × 844, 1280 × 900). **0 console errors, 0 page errors.**
**Seed:** `docs/fixtures/mock-herds/stonebridge-rabbitry-large.json` restored through Import/Export: 1,500 animals (1,035 active, 465 archived), 408 breedings, 4 photos. Subject `Stonebridge Rabbitry Alder Briar` (`SB-1140`), `4 Gen`.
**Screenshots:** `docs/agent/state/PEDIGREE-CARD-FIT-1-2026-12-24/` — 9 PNG files, referenced below.

## PART 1 — FOR HUMANS

### Result in one line

**Met.** At 320 × 568, 0 of 15 rendered 4-generation cards overflow their border (before: 15/15, bottom row 13 px below), all 15 names read in full inside their card, and neither rest scroll edge cuts a card mid-word. The 390 px and 1280 px trees are pixel-identical to before; print preview and the 195/98 px zoom geometries still render as before.

### Root cause confirmed before the edit

Measured in the before build at 320 × 568: all 15 `.ped-card` boxes are **198 × 88 px**, and every card's leaf descendants end **13.0 px below** the card rect; the subject card shows `Buck` and `SB-REG-1140` outside the border. The 4-generation constants keep `colWidth: 235, cardWidth: 198, cardHeight: 88, rowPitch: 98, compact: false` at every width (`src/components/pedigree/usePedigreeScreenBindings.tsx:1089-1097`), while `src/index.css:1047-1052` (`button, a, .truncate { white-space: normal; overflow: visible; }`) inside the 320 px media query at `:830` turns the name, 11 px ID line and 10 px bottom row into wrapped lines that do not fit 88 px. Card box `src/components/pedigree/PedigreeCanvas.tsx:140-142`; name `:206-208`; ID/weight `:256-260`; bottom row `:281-304`; viewport `:627`. At right scroll (`scrollLeft` 780 of 780) the 294 px viewport cut the Gen-3 cards' left words (`onebridge Rabbitry`, `eather Spring`).

### Fix (smallest change: compact metrics + narrow-only card snap)

- **Card fit:** inside the existing 320 px media query, the card rule is `.ped-card { line-height: 1; scroll-snap-align: start }` (`src/index.css:1062-1065`, inside the media query at `:842`). The wrapped name stays at its existing 10 px (no clamp, no ellipsis, no word removed) and the ID/bottom rows stay inside the 198 × 88 px border. No `PedigreeCanvas.tsx` change remains.
- **Scroll edge:** a separate narrow-only rule `@media (min-width: 16rem) and (max-width: 24rem)` sets `.pedigree-pinch-viewport { scroll-snap-type: x mandatory }` (`src/index.css:825-830`). The matching `Math.abs(innerWidth - 320) < 65` in `usePedigreeScreenBindings.tsx:1061` widens the 4-generation column pitch from 235 to **295 px** only at that width (256..384 px). One full 198 px card column sits inside the scrollport with the `+ Gen 4+` toggle beside it, and the next column starts beyond the viewport right edge. The opening rest is `scrollLeft` 28; the right rest snaps to 913 (max 1020); `scrollWidth` is 1314. The 195/98 px zoom tree, 390 px tree, 640 × 512 and desktop keep their old geometry and do not get the snap rule.

### Before and after — measured at rest

| Geometry / state | Before: cards overflowing border | Before: max bottom overflow | After: cards overflowing border | After: max bottom/right overflow | After: names fully inside | After: cards with text split at a rest scroll edge |
| --- | --- | --- | --- | --- | --- | --- |
| **320 × 568**, opening rest | **15/15** | **13.0 px** | **0/15** | **0.0 / 0.0 px** | 15/15 | **0** |
| **320 × 568**, right rest (`scrollLeft` 780 → 913) | 15/15 | 13.0 px | **0/15** | 0.0 / 0.0 px | 15/15 | **0** |
| 320 × 512 | 15/15 | 13.0 px | 0/15 | 0.0 / 0.0 px | 15/15 | 0 |
| 640 × 512 (200% geometry) | — | — | 0/15 | 0.0 / 0.0 px | 15/15 | existing canvas clip only (snap not applied) |
| 390 × 844 | 0/15 (truncate) | 0.0 px | 0/15 | 0.0 / 0.0 px | unchanged (truncate per card) | unchanged; screenshot byte-identical |
| 1280 × 900 | 0/15 (truncate) | 0.0 px | 0/15 | 0.0 / 0.0 px | unchanged (truncate per card) | unchanged; screenshot byte-identical |
| 195 × 422 / 98 × 211 (400%/200% 390 px zoom) | — | — | 0/15 / 0/15 | 0.0 / 0.0 px | 0/15 | no snap; scroll reaches max 905 / 1002 |

**Unchanged proofs (sha256):** 390 × 844 before = after `db91eb37a4a58809cbf058076725b58c1da36c3664a4197f95ddeeedf96b54d7`; 1280 × 900 before = after `b38ea2f14be604736684287fc91db29cbc13e9c4d377d96995c605568a7fe2ac`. 390 px was measured at `clientWidth` 364 / `scrollWidth` 1074, `0.0 px` overflow; 1280 px at `clientWidth` 1230 / `scrollWidth` 1230, `0.0 px` overflow.

### Screenshots

Before at 320 × 568: the subject card's bottom row sits below the border; at right scroll the Gen-3 names are cut on the left.

![Before: subject card bottom row below border](./PEDIGREE-CARD-FIT-1-2026-12-24/before-02-card-320.png)
![Before: right scroll cuts Gen-3 names mid-word](./PEDIGREE-CARD-FIT-1-2026-12-24/before-03-right-320.png)

After at 320 × 568: the whole card and bottom row are inside the border; at right scroll the Gen-3 cards are whole.

![After: subject card bottom row inside border](./PEDIGREE-CARD-FIT-1-2026-12-24/after-02-card-320.png)
![After: right scroll shows whole Gen-3 cards](./PEDIGREE-CARD-FIT-1-2026-12-24/after-03-right-320.png)

After: 390 px tree (byte-identical to before), 1280 px tree (byte-identical to before), and 320 px print preview (28%).

![After: 390 px tree](./PEDIGREE-CARD-FIT-1-2026-12-24/after-04-tree-390.png)
![After: 1280 px tree](./PEDIGREE-CARD-FIT-1-2026-12-24/after-05-tree-1280.png)
![After: 320 px print preview](./PEDIGREE-CARD-FIT-1-2026-12-24/after-06-print-preview-320.png)

All 9 files: `before-01-top-320.png`, `before-02-card-320.png`, `before-03-right-320.png`, `after-01-top-320.png`, `after-02-card-320.png`, `after-03-right-320.png`, `after-04-tree-390.png`, `after-05-tree-1280.png`, `after-06-print-preview-320.png`.

### Checks

- **`npm run verify:reflow-browser` — PASS**, exit 0: 10 link-openable routes × 3 viewports + 0 in-app routes × 4 widths = 30 rendered measurements, every route rendered, no horizontal document scroll, nothing unreachable past the viewport. (Pedigree is not one of the gate's link-openable routes; the gate ran against the final `dist/`.)
- **`npm run lint` (`tsc --noEmit`) — PASS**, exit 0.
- **`npx vitest related --run src/components/pedigree/PedigreeCanvas.tsx src/components/pedigree/usePedigreeScreenBindings.tsx` — PASS**, 18 files / 424 tests.
- **Shape 2 changed screens:** 390 × 844 and 1280 × 900 pedigree screenshots byte-identical; 640 × 512 and 320 × 512 rechecked for card overflow (0/15, 0.0 px) and full names, with no new overlap or control added; the existing shape 2 row 22 canvas-clipping finding is unchanged, not re-walked as a whole page. 195 × 422 and 98 × 211 still reach the end of the old canvas without snap.
- **Print preview** at 320 × 568: `4-Generation Pedigree — Stonebridge Rabbitry Alder Briar`, `28%`, `Include primary photo`, `Share HTML File`, `Save HTML File`, `Save PDF`, `Print` and the formal-certificate sheet render; print markup was not changed.

## PART 2 — FOR AI / DEVELOPERS

- **Files changed:** `src/index.css`, `src/components/pedigree/usePedigreeScreenBindings.tsx`, this page and its 9 PNGs, the three ledger rows (`docs/README.md`, `docs/agent/README.md`, `docs/agent/LIVE_DOCS.txt`), and regenerated `KNOWLEDGE_BASE.md`. In `src/index.css` the byte-budget trim also removes the default `font-style: normal` from the three `@font-face` blocks and writes `0` instead of `0px` in `env()` fallbacks; both are behaviour-equivalent and fund the snap rule inside the 4,976 KiB dev-preview precache cap.
- **Not touched:** `src/index.css` lines 1078-1082 (`[class*='grid-cols-']`), keeper words, tests, gates, caps, budgets, `AGENTS.md`, `scripts/gates.json`, `packages/engine`.
- **Measurement method:** `getBoundingClientRect` per `.ped-card`; every leaf element with non-empty text and positive area compared against the card rect (`bottom - card.bottom`, `right - card.right`); name text `Range.getClientRects()` checked inside the card rect; at the opening and right rest, every card crossing the viewport edge checked for a text leaf crossing the same edge.
- **Re-measure:** `npm run build`; seed `stonebridge-rabbitry-large.json` through Import/Export; `/pedigree/` → `SB-1140` → `4 Gen` at 320 × 568; at rest `scrollLeft` 28 and 913, `scrollWidth` 1314, `clientWidth` 294; overflow expected `0/15`, edge-split text `0`.
