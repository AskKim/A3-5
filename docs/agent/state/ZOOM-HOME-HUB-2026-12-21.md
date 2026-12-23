SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# ZOOM-HOME-HUB — Home hub cards at 390 px, 400% zoom — 2026-12-21

**Last-Edited Timestamp:** 2026-12-21
**Job:** fix the five Home hub controls named in `docs/agent/findings/ZOOM-CONTROL-WALK-2026-12-21.md` so they stay on the 98 px page and can be pressed at 390 px width and 400% zoom, with every press target at least 44 × 44 px.
**Base:** fresh `AskKim/A3-5` `origin/main` `712710efa` (the finding walked `7178641c5`).
**Branch:** `freebuff/877be029fd6905da699355c2`.

## PART 1 — FOR HUMANS

### What changed

- **Home species card.** `src/components/HomeSpeciesScreen.tsx` gives the card and its own rows short classes: `hs-card` on the card, `hs-head` on the header row, `hs-actions` on the Open Hub and reorder row, `hs-reorder` on the reorder group, `hs-box` on the alert and memo boxes, `hs-alert` on the arriving-babies row, `hs-memo` on the memo reminder row, `hs-memo-actions` on its button row, and `hs-allmemo` on the `Open All species Memo Pad` button. No handler, label, order or state changed.
- **High-zoom layout.** A new `@media (max-width: 24rem)` block in `src/index.css` (the 390 px at 200% and 400% and 1280 px at 400% geometry) trims those card boxes, wraps each row and its action group onto the page, and gives the buttons a 44 × 44 px minimum. The cards keep their normal layout: no hidden menu and no new screen. At 400% the buttons sit one under another inside the card and wrap their own text.
- **Red-first test.** One new test in `src/components/__tests__/homeSpeciesScreenFlows.render.test.tsx` failed on `origin/main` `712710efa` (`Expected: "hs-card"`) and passes on this branch.

### Browser walk

Method: keeper build (`npm run build`, base `/`), served from `dist/` on a local HTTP server, Chromium headless with a 390 × 844 phone context and CDP `Emulation.setDeviceMetricsOverride` for 100% (390 × 844 CSS), 200% (195 × 422 CSS, dsf 2) and 400% (98 × 211 CSS, dsf 4). The built-in sample Rabbit herd was seeded once through setup (`Explore with a sample herd`). Each of the five controls was measured after `scrollIntoView`, hit-tested at its centre with `elementFromPoint`, and pressed for real; the close button was pressed last so its dismissal did not hide it in earlier settings. Screenshots are `Page.captureScreenshot` frames at the matched device scale.

**Build hash the screens came from:** keeper entry `assets/index-C57ZI-Mh.js`, sha256 prefix `2fe9554fb3c6`, base `/`, keeper direction, 23 boot chunks. The page's module script read `/assets/index-C57ZI-Mh.js`. Console errors: 0.

**Measurements beside the screens (CSS px; viewport width in brackets):**

| Control | Setting | Measured result | Screenshot |
| --- | --- | --- | --- |
| `Open All species Memo Pad` | 100% [390] | box 12–226, 214 × 44, inside, centre hit, press opened `/memo/` | `zoom-home-hub-2026-12-21-100-hub.webp`, `...-100-memo.webp`, `...-100-allmemo.webp` |
| `Open Hub` | 100% [390] | box 168–257, 89 × 44, inside, centre hit, press opened `/dashboard/` | `zoom-home-hub-2026-12-21-100-hub.webp` |
| `View Breeding Record` | 100% [390] | box 205–344, 139 × 44, inside, centre hit, press opened `/breeding/` | `zoom-home-hub-2026-12-21-100-hub.webp` |
| `Open Memo Pad` | 100% [390] | box 193–298, 105 × 44, inside, centre hit, press opened `/memo/` | `zoom-home-hub-2026-12-21-100-memo.webp` |
| `Close Rabbit memo reminder` | 100% [390] | box 302–346, 44 × 44, inside, centre hit | `zoom-home-hub-2026-12-21-100-memo.webp` |
| `Open All species Memo Pad` | 200% [195] | box 12–183, 171 × 54.7, inside, centre hit, press opened `/memo/` | `zoom-home-hub-2026-12-21-200-allmemo.webp` |
| `Open Hub` | 200% [195] | box 21–98, 77 × 44, inside, centre hit, press opened `/dashboard/` | `zoom-home-hub-2026-12-21-200-hub.webp` |
| `View Breeding Record` | 200% [195] | box 28–155, 127 × 44, inside, centre hit, press opened `/breeding/` | `zoom-home-hub-2026-12-21-200-hub.webp` |
| `Open Memo Pad` | 200% [195] | box 28–125, 97 × 44, inside, centre hit, press opened `/memo/` | `zoom-home-hub-2026-12-21-200-memo.webp` |
| `Close Rabbit memo reminder` | 200% [195] | box 28–72, 44 × 44, inside, centre hit | `zoom-home-hub-2026-12-21-200-memo.webp` |
| `Open All species Memo Pad` | 400% [98] | box 12–86, 74 × 84, inside, centre hit, press opened `/memo/` | `zoom-home-hub-2026-12-21-400-allmemo.webp` |
| `Open Hub` | 400% [98] | box 21–77, 56 × 44, inside, centre hit, press opened `/dashboard/` | `zoom-home-hub-2026-12-21-400-hub.webp` |
| `View Breeding Record` | 400% [98] | box 28–72, 44 × 81.3, inside, centre hit, press opened `/breeding/` | `zoom-home-hub-2026-12-21-400-hub.webp` |
| `Open Memo Pad` | 400% [98] | box 28–72, 44 × 54, inside, centre hit, press opened `/memo/` | `zoom-home-hub-2026-12-21-400-memo.webp` |
| `Close Rabbit memo reminder` | 400% [98] | box 28–72, 44 × 44, inside, centre hit, press removed the reminder (remaining 0) | `zoom-home-hub-2026-12-21-400-memo.webp` |

Before this fix on `712710efa` at 400%: `Open All species Memo Pad` reached 113–? and was cut; `Open Hub` sat 41–131; `View Breeding Record` sat 54–192; `Open Memo Pad` sat 52–158; `Close Rabbit memo reminder` sat 162–190 outside the 98 px page (finding numbers). All five are now inside the page at 390 px at 100%, 200% and 400%, and each press target is at least 44 × 44 px. `document.documentElement.scrollWidth` equalled the viewport width at every setting (390, 195, 98).

### Home hub controls that still clip after this fix, and why they were left

- **Home hub, 390 px / 400% (device capability card):** `Details` sits at 57–105 px and `Close device capability notice` sits at 113–157 px on the 98 px page. These are in `DeviceCapabilityCard`, not the five named controls or the species card rows; they were already outside the page before this change and need their own card layout change and rewalk.
- **Other surfaces from the 2026-12-21 finding** are unchanged and still clip: Tasks `Back to Rabbit Hub` and the `Last` filter select; Pedigree `Choose a rabbit` select; Add Rabbit hints and selects; Birth certificate and Print preview dialog controls. Each needs its own layout change.

The species hub task row and `Species` select fixed in `docs/agent/state/ZOOM-HUB-TASK-SELECT-2026-12-21.md` were not redone.

### Checks run

- `npx tsc --noEmit` PASS; focused tests `npx vitest run src/components/__tests__/homeSpeciesScreenFlows.render.test.tsx src/components/__tests__/homeBannerCalm.render.test.tsx` 43/43 pass.
- Red-first: the new test failed on `origin/main` `712710efa` (`Expected: "hs-card"`), then passed on this branch (39/39 in the file).
- `npm run build` PASS; `npx tsx scripts/verify-chunk-graph.ts` PASS (107 chunks, 23 boot chunks, 1213 KiB); `npm run verify:bundle-budget` PASS both directions; `npm run verify:gates`, `npm run preflight:lint`, `node prompts/preflight/uni/scripts/gen-preflight.mjs`, `npm run verify:landing-tree`, `git diff --check` — see final report.
- Not run: `verify:coverage` (CI-owned), `verify:reflow-browser`, a real phone or real browser zoom menu (this walk emulates the zoom geometry in Chromium).

## PART 2 — FOR AI / DEVELOPERS

**Code changed.**

| File | Change |
| --- | --- |
| `src/components/HomeSpeciesScreen.tsx` | Adds layout-only classes `hs-card`, `hs-head`, `hs-actions`, `hs-reorder`, `hs-box`, `hs-alert`, `hs-memo`, `hs-memo-actions`, `hs-allmemo`. No handler, label, order or state change. |
| `src/index.css` | New `@media (max-width: 24rem)` block: `.hs-card` padding `0.5rem`, `.hs-box` padding `0.375rem`, wrap for `.hs-allmemo`, `.hs-head`, `.hs-actions`, `.hs-alert`, `.hs-memo`, `.hs-memo-actions`, `.hs-reorder`; full-width title and action rows; 44 px minimum width and height plus `padding-inline: 0.25rem` on `.hs-actions button`, `.hs-alert > button`, `.hs-memo-actions button`, `.hs-reorder button`; `.hs-allmemo` full width, 44 px tall, centred, `padding-inline: 0.25rem`. |
| `src/components/__tests__/homeSpeciesScreenFlows.render.test.tsx` | One red-first test: card and row classes are present and the high-zoom CSS wraps the rows and keeps 44 px targets. |
| `docs/agent/state/zoom-home-hub-2026-12-21-{100,200,400}-{hub,memo,allmemo}.webp` | Nine browser screenshots from keeper entry `assets/index-C57ZI-Mh.js`. |

**Keeper boot bytes (base `/`, keeper direction, `readBootClosure`, cap 1,242,112 B = 1213 KiB, unchanged).**

- Before this change on `origin/main` `712710efa`: **1,241,915 B** (23 boot chunks, 197 B headroom), entry `index-9YpBP-j3.js`.
- After this change: **1,241,915 B** (23 boot chunks, 197 B headroom), entry `index-C57ZI-Mh.js` — **0 B added**. `HomeSpeciesScreen.tsx` builds into its own lazy chunk `HomeSpeciesScreen-*.js`, outside the boot closure, and CSS is not in the boot closure, so no trim was needed. No ceiling, budget, chunk list or locked boot file moved.

**Landed.** Commit and Merge Train merge hash are recorded in this branch's wire entry (author `bo`) and the final report.
