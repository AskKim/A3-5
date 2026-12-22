SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# ZOOM-PREVIEW-DIALOGS — birth certificate and print preview dialogs at 390 px zoom — 2026-12-21

**Last-Edited Timestamp:** 2026-12-21
**Job:** fix the two dialogs named in `docs/agent/findings/ZOOM-CONTROL-WALK-2026-12-21.md`: the birth certificate preview dialog first, then the print preview dialog. Every control reachable and pressable at 390 px and 400%, with press targets at least 44 x 44 px, using each dialog's own layout and no hidden menu.
**Base:** fresh `AskKim/A3-5` `origin/main` `235528b29`; species hub task row, `Species` select and Home hub fixes already landed there and were not redone.
**Chat / branch:** Freebuff chat `freebuff/c08de541ae41c3a7ab6b0d71`.

## PART 1 — FOR HUMANS

### What changed

- **Both dialogs — no hidden panel.** The shared preview panel used `overflow-hidden overflow-y-auto`, so its horizontal overflow was hidden and the walk counted every control below the panel edge as "cut by hidden panel". It now uses `overflow-auto`: the panel scrolls both ways and no control is cut. The long print sheet cannot fit 98 px at all; the preview stage and panel scroll sideways and vertically, so a keeper can reach every button.
- **Both dialogs — 44 x 44 px targets.** Every button and link in the preview panel now has a 44 px minimum width; the Close preview and zoom buttons measured 38 px wide (22 px and 18 px at 200%/400%) and are 44 x 44 now. Checkbox labels keep their 44 px minimum height. The birth certificate option inputs are 44 px tall at 100% too (they were 30 px).
- **Birth certificate inputs.** The two certificate option inputs now span their row and use tighter side padding and margins, so their hints fit at 100% and 200%. At 400% the two placeholders are still cut inside the 80 px-wide fields; see below.
- **Print preview style panel.** With Style closed, the 10 controls fit at every setting. With Style open at 400%, the three selects were 18 px wide and the breeder footer input kept a 200 px `!important` minimum width that forced horizontal overflow. The selects now take a full 44 px-minimum row, labels wrap, the style row padding is trimmed, and the footer input's class is `min-w-[44px] sm:min-w-[200px]`. All 28 open-style controls now fit, stay reachable and keep 44 x 44 px targets; the panel no longer overflows sideways.

### Build walked

Keeper build (base `/`, keeper direction), entry `assets/index-C3Yj6TVV.js`, sha256 prefix `377b8b540d544ca6`, `builtAt 2026-12-21T20:40:06.590Z`. Server: `npx vite preview --host 0.0.0.0 --port 3002` served through the chat preview host; Chromium Playwright with CDP `Emulation.setDeviceMetricsOverride` for 390 x 844 at 100% (390 x 844 CSS, dsf 1), 200% (195 x 422 CSS, dsf 2) and 400% (98 x 211 CSS, dsf 4, screen 392 x 844). Sample Rabbit herd loaded once. Console errors: 0.

### Measurements beside the screenshots

Screenshots are full viewport captures at the matched device scale in `docs/agent/state/zoom-preview-dialogs-2026-12-21/`.

| Dialog | Setting | Measured result | Screenshot |
| --- | --- | --- | --- |
| Birth certificate preview | 100% [390] | 11 controls, all >= 44 x 44, 0 cut, 0 unreachable; Close/zoom 44 x 44, inputs 368 x 44; panel 372/372, no page sideways scroll; both hints fit | `birth-100.webp` |
| Birth certificate preview | 200% [195] | 11 controls, all >= 44 x 44, 0 cut, 0 unreachable; Close/zoom 44 x 44, inputs 177 x 44; panel 177/177, scrolls 781/404; both hints fit | `birth-200.webp`, `birth-200-inputs.webp` |
| Birth certificate preview | 400% [98] | 11 controls, all >= 44 x 44, 0 cut, 0 unreachable; Close/zoom 44 x 44, Include primary photo 72 x 114, Share/Save HTML 72 x 58, Save PDF/Print 72 x 44, inputs 80 x 44; panel 80/80, scrolls 1040/193; two hints still cut | `birth-400.webp`, `birth-400-controls.webp` |
| Print preview | 100% [390] | 10 controls, all >= 44 x 44, 0 cut, 0 unreachable; panel 372/372, no page sideways scroll | `print-100.webp` |
| Print preview | 200% [195] | 10 controls, all >= 44 x 44, 0 cut, 0 unreachable; Style 177 x 70; panel 177/177, scrolls 730/404 | `print-200.webp`, `print-200-controls.webp` |
| Print preview | 400% [98] | 10 controls, all >= 44 x 44, 0 cut, 0 unreachable; Style 80 x 171; panel 80/80, scrolls 1047/193 | `print-400.webp`, `print-400-controls.webp` |
| Print preview, Style open | 400% [98] | 28 controls, all >= 44 x 44, 0 cut, 0 unreachable; selects 72 x 44, style buttons 66-72 px wide; panel 80/80, scrolls 2033/193; footer hint cut | `print-400-style-open.webp` |
| Print preview, Style open | 1280 px, 200% [640 x 400] | 28 controls, all >= 44 x 44, 0 cut, 0 unreachable, 0 hint cut; panel 606/606, scrolls 805/366 | spot check, no screenshot |

Press checks at 400%: `Zoom out preview` changed the label from `25%` to `20%` in both dialogs, `Include primary photo` toggled unchecked to checked and back in the birth certificate dialog, and `Style` expanded (`aria-expanded="true"`) in the print preview dialog. Every other control was checked with a centre/top/bottom hit test inside its scrolled position.

### Controls that still clip, and why

Only text hints still clip. No control is cut, off the page or unreachable, and every control target measured at least 44 x 44 px.

- **Birth certificate preview, 390 px and 400%:** `Companion or adopter family name` hint (`146 px` text in a `62 px` content box) and `Optional keepsake welcome note` hint (`118 px` in `62 px`) are cut. The page is 98 px wide and the input is 80 px wide, so a 39-character or 33-character placeholder cannot show at 7 px CSS text. The input itself is reachable and pressable (80 x 44) and typed text scrolls inside it. Both hints fit at 100% and 200%.
- **Print preview, 390 px and 400% with Style open:** the `Optional breeder website or contact footer line` hint (`162 px` in a `30 px` content box) is cut inside the 72 x 44 input. The 44-character placeholder cannot fit a 72 px field on a 98 px page. The input itself is reachable and pressable. With Style closed (the default at 390 px) there are no hint fields and nothing clips.
- **Long print page:** the print sheet cannot fit 98 px. The preview stage and the panel scroll sideways and vertically instead of clipping, and every button is reachable inside the dialog's own layout.

## PART 2 — FOR AI / DEVELOPERS

### Code changed

| File | Change |
| --- | --- |
| `src/components/PrintPreviewModal.tsx` | Panel class `overflow-hidden overflow-y-auto` -> `overflow-auto`. |
| `src/index.css` | Top-level `.print-preview-panel button, .print-preview-panel a { min-width: 44px }`, `.bc-opts { margin-inline: -0.625rem }`, `.bc-opts > input { flex: 1 1 100%; min-height: 44px; padding-inline: 0.25rem }`. High-zoom block: `.pp-tb` and `.print-preview-panel section > button` padding-inline `0.25rem`; `.print-preview-panel label` adds `flex-wrap: wrap`; `.print-preview-panel label select { flex: 1 1 100%; min-width: 44px }`; `.bc-opts { margin-inline: -0.75rem }`; `.pp-style { padding-inline: 0.25rem }`. |
| `src/components/print-preview/PedigreeStylePanel.tsx` | Style options row gains `pp-style`; breeder footer input class `min-w-[200px]!` -> `min-w-[44px] sm:min-w-[200px]`. |
| `src/components/__tests__/herdScreenModalsAndBatchPrint.render.test.tsx` | New test `ZOOM-DIALOG-BIRTH-1`: panel has `overflow-auto` and no `overflow-hidden`; the `.bc-opts > input` rule with `min-height: 44px` is outside the high-zoom media block. |
| `src/components/__tests__/printPreviewModes.render.test.tsx` | New test `ZOOM-DIALOG-PRINT-1`: panel has `overflow-auto` and no `overflow-hidden`; `.print-preview-panel button, .print-preview-panel a` rule has `min-width: 44px`. Existing panel-scroll test updated from `overflow-y-auto` to `overflow-auto` and not `overflow-hidden`. |

### Red-first proof

In a clean `git worktree` at `origin/main` `235528b29`, the two new tests were run with `-t "ZOOM-DIALOG"`: **2 failed / 62 skipped**, both on `expected ... to contain 'overflow-auto'` (main's panel had `overflow-hidden overflow-y-auto`). On this branch the same command and the two full files pass **64 / 64**.

### Keeper boot bytes (base `/`, keeper direction, `readBootClosure`, cap 1,242,112 B unchanged)

- Before this change on this tree: **1,241,684 B**, 23 boot chunks, entry `index-CA_eVIAi.js`.
- After this change: **1,241,684 B**, 23 boot chunks, entry `index-C3Yj6TVV.js` — **0 B added**, 428 B under the unchanged cap.
- No boot JS module changed: the edits are CSS (separate stylesheet) and lazy chunks (`PrintPreviewModal`, `HerdOverlays`). Precache went from 4622.72 KiB to 4623.13 KiB; no ceiling or budget file was raised or edited.

### Checks run

- `npx tsc --noEmit` — PASS.
- `npx vitest run src/components/__tests__/printPreviewModes.render.test.tsx src/components/__tests__/herdScreenModalsAndBatchPrint.render.test.tsx` — 2 files, 64 tests passed.
- `npm run build` — PASS; boot closure measured 1,241,684 B.
- `npm run verify:gates` — PASS (all 52 gates green).
- `npm run preflight:lint` — PASS; `node prompts/preflight/uni/scripts/gen-preflight.mjs` — PASS (manifest valid, generated files in sync).
- `npm run verify:landing-tree` — PASS; `git diff --check` — clean.
- `npm run verify:bundle-budget` — PASS in both directions (dev preview base `/A3-5/` 4936 KiB of 4961; keeper base `/` 4626 KiB of 4639, boot 23 chunks / 1213 KiB).
- Browser walk at 390 x 844 at 100%, 200% and 400% on `assets/index-C3Yj6TVV.js` — measurements above; 11 screenshots; 0 console errors.
- Not run: `verify:coverage` (CI-owned), `verify:reflow-browser`, a real phone or real browser zoom menu (the walk emulates the zoom geometry in Chromium).

### Landed

Commit and Merge Train merge hash are recorded in this branch's wire entry (author `bo`) and the final report.
