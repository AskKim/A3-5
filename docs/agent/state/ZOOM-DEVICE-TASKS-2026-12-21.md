SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# ZOOM-DEVICE-TASKS — Home device capability card and Tasks controls at 390 px zoom — 2026-12-21

**Last-Edited Timestamp:** 2026-12-21
**Job:** fix the last two open zoom rows from `docs/agent/findings/ZOOM-CONTROL-WALK-2026-12-21.md`: the Home hub device capability card `Details` and `Close device capability notice` buttons, and the Tasks screen `Back to Rabbit Hub` control and `Last` filter select (35 days / 60 days). At 390 px and 400% (98 px page) each control stays on the page, is reachable and pressable, keeps a 44 × 44 px target, and its label or selected text is not cut.
**Base:** fresh `AskKim/A3-5` `origin/main` `8abbac3f3` (the finding walked `7178641c5`).
**Branch:** `freebuff/e9b2300858964142e5ba889f`.

## PART 1 — FOR HUMANS

### What changed

- **Home hub device capability card.** `src/components/DeviceCapabilityCard.tsx` adds layout-only classes to the collapsed Home row: `dc-row` on the row, `dc-details` on `Details`, `dc-close` on `Close device capability notice`. No handler, label, order or state changed.
- **Tasks screen.** `src/components/breeding/BreedingTickSheetPrintButton.tsx` adds layout class `tick-window` to the `Last` filter label. The shared `BackControl` markup is unchanged: the CSS targets its existing `data-back-control` attribute, so no boot JS changed. No handler, label, option or state changed.
- **High-zoom CSS.** A new `@media (max-width: 8rem)` block in `src/index.css` (the 98 px page at 390 px and 400%) wraps the device row, stacks `Details` and close under the summary at 64 px wide and 44 px tall, lets the shared back label wrap inside the page (`74 × 71.4` at 400%), and gives the `Last` filter its own full-width row with a 64 × 44 px select. No control is hidden and no menu was added. At 100% and 200% the shared touch-target rule already gives every button and select a 44 px minimum; the same controls measured 44 px or taller at both settings.
- **Red-first tests.** One new test per screen: `ZOOM-HOME-DEVICE-CARD-1` in `src/components/__tests__/DeviceCapabilityCard.test.tsx` and `ZOOM-TASKS-CONTROLS-1` in `src/components/__tests__/tasksScreen.render.test.tsx`. Both failed on `origin/main` source (2 failed) and passed on this branch (39/39 across the two files).

### Browser walk

Method: keeper build (`npm run build`, base `/`, keeper direction), served from `dist/` on the chat preview host; Chromium in the cloud browser with CDP `Emulation.setDeviceMetricsOverride` and touch enabled: 390 × 844 at 100% (390 × 844 CSS, dsf 1), 200% (195 × 422 CSS, dsf 2) and 400% (98 × 211 CSS, dsf 4, screen 392 × 844). The built-in sample Rabbit herd was loaded once (`327 records across 1 species`). Each control was scrolled under the sticky header, measured, centre hit-tested with `elementFromPoint`, pressed or changed for real, and screenshotted.

**Build hash the screens came from:** keeper entry `assets/index-6rF3e7hE.js`, sha256 `1646c2d9e7ad`, base `/`, keeper direction, 23 boot chunks. The page's entry script read `/assets/index-6rF3e7hE.js`. Console: 0 errors from the app (the only errors are the preview tunnel's blocked `static.cloudflareinsights.com` beacon; the info lines are PWA install prompt cancellations).

**Measurements beside the screens (CSS px; viewport width in brackets):**

| Screen / control | Setting | Measured result | Screenshot |
| --- | --- | --- | --- |
| Home `Details` | 100% [390] | box 254.3–313, 58.7 × 44, on page, centre hit, label 57/57 not cut | `home-device-100.webp` |
| Home `Close device capability notice` | 100% [390] | box 321–365, 44 × 44, on page, centre hit | `home-device-100.webp` |
| Home `Details` | 200% [195] | box 59.3–118, 58.7 × 44, on page, centre hit, label 57/57 not cut | `home-device-200.webp` |
| Home `Close device capability notice` | 200% [195] | box 126–170, 44 × 44, on page, centre hit | `home-device-200.webp` |
| Home `Details` | 400% [98] | box 17–81, 64 × 44, on page, centre hit, label 62/62 not cut; press opened the full card and removed the row | `home-device-400.webp` |
| Home `Close device capability notice` | 400% [98] | box 17–81, 64 × 44, on page, centre hit; press removed the notice (row count 0), notice restored after the walk | `home-close-400.webp` |
| Tasks `Back to Rabbit Hub` | 100% [390] | box 12–192.3, 180.3 × 44, on page, centre hit, text 128/128 not cut; press opened `/dashboard/` (`Species Hub`) | `tasks-back-100.webp` |
| Tasks `Last` filter select | 100% [390] | select 235.5–317.5, 82 × 44, on page, centre hit, `Last` 22/22, selected `35 days` 59.6 in 66 content; chose `60 days` (61.1 in 66) | `tasks-last-100.webp` |
| Tasks `Back to Rabbit Hub` | 200% [195] | box 12–164.8, 152.8 × 44, on page, centre hit, text 101/101 not cut; press opened `/dashboard/` | `tasks-back-200.webp` |
| Tasks `Last` filter select | 200% [195] | select 51.4–98.4, 47 × 44, on page, centre hit, `Last` 22/22, selected `35 days` 26.1 in 31 content; chose `60 days` (26.7 in 31) | `tasks-last-200.webp` |
| Tasks `Back to Rabbit Hub` | 400% [98] | box 12–86, 74 × 71.4, on page, centre hit, label wraps 64/64 not cut; press opened `/dashboard/` | `tasks-back-400.webp` |
| Tasks `Last` filter select | 400% [98] | label 99.4–167.9, select 17–81, 64 × 44, on page, centre hit, `Last` 22/22, selected `35 days` 26.1 in 40 content; chose `60 days` (26.7 in 40) | `tasks-last-400.webp` |

`document.documentElement.scrollWidth` equalled the viewport width at every setting on both screens (390, 195, 98).

### What still clips, and why

- **Home hub device capability card row:** nothing clips at 100%, 200% or 400%. Both buttons stay on the page with 44 × 44 px targets and the `Details` label is whole. The full expanded card that opens after pressing `Details` was not part of these two rows and was not re-walked at 400%.
- **Tasks `Back to Rabbit Hub` and `Last` filter:** nothing clips at 100%, 200% or 400%. The back label wraps inside the page and the select's selected value and `Last` label fit at both 35 and 60 days.
- **Other finding surfaces outside this job:** the birth certificate preview's two placeholder hints and the print preview footer hint with Style open still clip at 390 px and 400%, as named with measured widths in `docs/agent/state/ZOOM-PREVIEW-DIALOGS-2026-12-21.md`. Other 390 px width clips accepted by Bea on 2026-12-21 are listed in `docs/agent/state/ZOOM-CLIP-320-2026-12-21.md`; none is on these two screens' named controls.

### Checks run

- `npx tsc --noEmit` PASS; focused tests `DeviceCapabilityCard.test.tsx` and `tasksScreen.render.test.tsx` 39/39 pass.
- Red-first: the two new tests failed on `origin/main` source (`dc-details` / `tick-window` missing) and passed after the fix.
- `npm run build` PASS, boot closure measured 1,241,883 B before and after, `verify:chunks` PASS, `verify:gates`, `preflight:lint`, `gen-preflight`, `verify:landing-tree`, `git diff --check` — see final report.
- Not run: `verify:coverage` (CI-owned), `verify:reflow-browser`, a real phone or real browser zoom menu (this walk emulates the zoom geometry and touch in Chromium).

## PART 2 — FOR AI / DEVELOPERS

**Code changed.**

| File | Change |
| --- | --- |
| `src/components/DeviceCapabilityCard.tsx` | Home collapsed row gains `dc-row`; `Details` gains `dc-details`; close button gains `dc-close`. No behaviour change. |
| `src/components/breeding/BreedingTickSheetPrintButton.tsx` | `Last` filter label gains `tick-window`. No behaviour change. |
| `src/index.css` | New `@media (max-width: 8rem)` block: `.dc-row` wraps with `gap: 0.25rem; padding: 0.25rem`; `.dc-details, .dc-close` `flex: 1 1 100%; min-width: 44px; min-height: 44px; padding-inline: 0.25rem`; `.dc-details` `white-space: normal`; `[data-back-control]` `max-width: 100%; min-width: 44px; min-height: 44px; flex-wrap: wrap; white-space: normal; padding-inline: 0.25rem` with `[data-back-control] > span` `min-width: 0; overflow-wrap: anywhere`; `.tick-window` `flex: 1 1 100%; flex-wrap: wrap; max-width: 100%; min-height: 44px; padding-inline: 0.25rem`; `#breeding-tick-sheet-window` `width: 100%; max-width: 100%; min-width: 44px; min-height: 44px; padding-inline: 0.25rem`. |
| `src/components/__tests__/DeviceCapabilityCard.test.tsx` | New red-first test `ZOOM-HOME-DEVICE-CARD-1`: row, button classes and the 8rem CSS rules. |
| `src/components/__tests__/tasksScreen.render.test.tsx` | New red-first test `ZOOM-TASKS-CONTROLS-1`: `data-back-control`, the `Last` label `.tick-window` and the 8rem CSS rules. |
| `docs/agent/state/zoom-device-tasks-2026-12-21/*.webp` | Ten browser screenshots from keeper entry `assets/index-6rF3e7hE.js` (100/200/400 for each place, plus `home-close-400.webp`). |

**Keeper boot bytes (base `/`, keeper direction, `readBootClosure`, cap 1,242,112 B unchanged).**

- Before this change on `origin/main` `8abbac3f3`: **1,241,883 B** (23 boot chunks, 229 B headroom), entry `index-cU6O98Di.js`.
- After this change: **1,241,883 B** (23 boot chunks, 229 B headroom), entry `index-6rF3e7hE.js` (sha256 prefix `1646c2d9e7ad`) — **0 B added**. `DeviceCapabilityCard` and `BreedingTickSheetPrintButton` build into lazy chunks outside the boot closure, the CSS is a separate stylesheet, and the shared back control was matched with its existing attribute, so no boot JS changed and no trim was needed. No ceiling, budget, chunk list, locked boot file, prompt, scorecard, deploy file, keep-off list or `AskKim/Pedigree` was changed.

**Landed.** Commit and Merge Train merge hash are recorded in this branch's wire entry (author `bo`) and the final report.
