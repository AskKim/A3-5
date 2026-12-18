SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# Home content order — `HOME-CONTENT-ORDER-1`

**Last-Edited Timestamp:** 2026-12-18

## PART 1 — FOR HUMANS

### What was reported

Kim saw the Home page open with its top content clipped under the sticky nav and lower blocks sitting
up where the top content should be: the sample-data banner cut off, the real-beside-sample nudge and
Your Livestock card near the top, Add Species and Import/Export Hub above the page hero. The top
nav itself was fine. The same fault had earlier appeared in the installed Windows app, and this
time it reproduced in the plain browser.

### What was measured

Real headless Chromium (Playwright) on the dev server at `1280 × 900`, `1280 × 800` and `1440 × 800`,
fresh `origin/main` `46672c14d`, fresh setup finished with the Rabbit sample herd, Home on screen.

**Cause (a) — DOM/CSS order and sticky overlap: ruled out.**

At baseline on Home (`scrollY = 0`, `1280 × 900`):

| Element | Top (px) | Bottom (px) |
| --- | ---: | ---: |
| Sticky header | 30 | 86 |
| `Home notices` section | 164 | 288 |
| `Sample data` strip | 164 | 218 |
| `Your Livestock` card (order 6) | 312 | 742 |
| `Add Species` button (order 6) | 694 | 742 |
| Hero (order 7) | 766 | 1038 |
| `Week Ahead` (order 8) | 1062 | — |

Home's DOM and CSS `order` values (6, 7, 8) give the intended reading order: notices, Your
Livestock with its Add Species / Import/Export actions, hero, then Week Ahead. At `scrollY = 0`
the sample strip starts 78 px below the header bottom and is fully visible.

**Cause (b) — restored history scroll state from the shared page shell: reproduced.**

Steps, run at both `1280 × 900` and `1440 × 800`:

1. Fresh setup with the Rabbit sample herd, arriving on Home.
2. Scroll Home to `scrollY = 120`.
3. Reload the page (after reload `scrollY = 0` in the app).
4. Open Settings from the header and scroll Settings to `scrollY = 400`.
5. Press browser Back to return to Home.

Before the fix, Back reopened Home at `scrollY = 120` (the maximum available offset) with the sticky
header at the top of the viewport:

| Element | Top (px) | Bottom (px) |
| --- | ---: | ---: |
| Sticky header | 0 | 56 |
| `Home notices` section | -14 | 110 |
| `Sample data` strip | -14 | 40 |
| `Your Livestock` card | 134 | 564 |
| `Add Species` button | 516 | 564 |
| Hero | 588 | 860 |

The sample-data banner and the top of the notices stack were cut off behind the sticky header, and
the lower Home blocks were pulled up into the top of the viewport — exactly what Kim saw. Reloading
Home at `scrollY = 290` and then going Settings → Back gave `scrollY = 232` (clamped to the short
page), so the stale offset survived the reload in browser history.

### Root cause

`useRouteChrome` left the browser's default history scroll restoration (`auto`) in place. On
Back/Forward, Chromium re-applied the saved history-entry offset after the route effect's scroll to
the top, so the screen reopened mid-scroll under the sticky nav. This is one reproducible defect
under `HOME-CONTENT-ORDER-1` (cause b); no separate DOM/CSS-order defect was found.

### Fix

In `src/hooks/useRouteChrome.ts`, the route effect now sets
`history.scrollRestoration = 'manual'`, so the browser no longer reapplies a saved history-entry
offset on Back/Forward or reload. The existing route-change scroll to the top, first-paint silent
focus behaviour and native hash-target handling are unchanged; the route scroll and
requestAnimationFrame calls use the global bindings so the boot closure stays inside its unchanged
ceiling.

The top nav, banner wording, Home card contents, gates, ceilings, budgets and prompts are unchanged.

### What was checked after the fix

- Same browser steps at `1280 × 900` and `1440 × 800`: Back reopened Home at `scrollY = 0`, header
  30–86, `Sample data` strip 106–160, Your Livestock 254–684, Add Species 636–684, hero 708–980.
  `history.scrollRestoration` reads `manual`.
- Direct `/#main-content` load and in-page `#main-content` navigation at `1280 × 900`: main top 56,
  header bottom 56 (clear of the sticky header), `scrollY = 30` in the dev build with its 30 px dev
  banner — native hash target handling still works.
- After-Back screenshot at `1280 × 900`:
  [`after-back-1280x900.png`](../state/home-content-order-1-2026-12-18/after-back-1280x900.png).
- Merged tree (fresh `origin/main` `7055c9420`): keeper 107 chunks, 626 edges, largest code chunk
  371 KiB, precache 127 entries / 4,587 KiB, boot 25 chunks / 1,213 KiB (1,242,101 B = 1,212.99 KiB,
  11 B spare under the unchanged 1,213 KiB ceiling). Dev preview budget rerun after the merge passed
  both directions. `verify:chunks`, `verify:bundle-budget` (both directions),
  `verify:gates`, `audit:docs`, `verify:readmes`, `verify:agent-doc-links`, `verify:wire`,
  `verify:wire-index` and `build` passed; `npx tsc --noEmit` exited 0.

### What remains unproved on a real Windows build

- The installed Windows app (WebView2 shell and installer) was not available here. The shell was
  not run on Windows, so its Back/Forward and reload scroll behaviour is inferred from the shared
  web shell, not measured there.
- The cloud preview browser lost its session during the investigation; the browser checks above used
  local headless Chromium on the dev server, not the published site and not Safari or Firefox.
- The real-beside-sample nudge was not separately created in this walk because adding a real animal
  through the headless UI crashed it; that nudge lives in the same `Home notices` section whose
  measured position is fixed by the same scroll reset.

### Files touched

- `src/hooks/useRouteChrome.ts`
- `src/components/__tests__/routeHeading.test.tsx`
- `docs/agent/findings/HOME_CONTENT_ORDER_1_2026-12-18.md` (this page)
- `docs/agent/state/home-content-order-1-2026-12-18.md`
- `docs/README.md`, `docs/agent/README.md`, `docs/agent/team/wire/chats.md` and its index

## PART 2 — FOR AI / DEVELOPERS

- **Defect id:** `HOME-CONTENT-ORDER-1` (cause b: browser history scroll restoration in the shared
  page shell). Cause a (DOM/CSS order, grid/flex auto-placement, sticky overlap) was measured and
  ruled out on fresh main `46672c14d`.
- **Code commits:** `63e75a10a` (manual scroll restoration fix) and `efdaa2290` (boot trim after merging fresh `origin/main` `7055c9420`) on branch `freebuff/7c4da9dc56ca7573c88c0f95`; docs commits follow. The first Merge Train attempt failed on the merged tree because fresh main left the boot closure 4 B over the unchanged 1,213 KiB budget; `efdaa2290` reuses one focus options object, drops one selector space and uses `frames++`, putting keeper boot at 1,242,101 B = 1,212.99 KiB (11 B spare).
- **Red-first check:** on fresh main, `npx vitest run src/components/__tests__/routeHeading.test.tsx`
  failed: the new `HOME-CONTENT-ORDER-1 turns browser scroll restoration off so Back opens Home at the
  top` saw `window.history.scrollRestoration` stay `auto`. (The earlier broader red run with a
  first-paint scroll and hash helper failed 3 of 12 tests; after narrowing the fix to the budgeted
  shell change, the scroll-restoration assertion is the same one that failed.) After the fix,
  `routeHeading.test.tsx`, `startupAndShellResiduals.test.ts` and `utilsFeaturesAppResiduals.test.tsx`
  passed 147/147; `npx tsc --noEmit` exited 0.
- **Fix mechanics:** in `useRouteChrome`'s `[route]` effect, `history.scrollRestoration = 'manual'`
  runs on every route effect; the existing early return for first paint and the route-change
  `scrollTo({ top: 0, left: 0, behavior: 'auto' })` remain. `scrollTo`, `requestAnimationFrame` and
  `cancelAnimationFrame` use the global bindings instead of `window.*`, and `efdaa2290` reuses one
  focus options object, drops one selector space and uses `frames++`, keeping keeper boot at
  1,242,101 B = 1,212.99 KiB (11 B spare) with no ceiling change.
- **Tests:** `src/components/__tests__/routeHeading.test.tsx` adds the scroll-restoration test (manual
  mode plus route-change scroll) and a first-paint hash guard (`/#anchor-target` does not trigger
  `scrollTo` on first paint); `beforeEach`/`afterEach` reset `history.replaceState` and
  `scrollRestoration = 'auto'`. `startupAndShellResiduals.test.ts` and
  `utilsFeaturesAppResiduals.test.tsx` are unchanged from main.
- **Probe evidence (pre-fix):** baseline `1280 × 900` `scrollY=0`, header 30–86, notices 164–288,
  sample 164–218, livestock 312–742, addSpecies 694–742, hero 766–1038. Fault after
  scroll-120 → reload → Settings scroll-400 → Back: `scrollY=120`, header 0–56, notices -14–110,
  sample -14–40, livestock 134–564, addSpecies 516–564, hero 588–860. Same at `1440 × 800`. Reload
  at Home scroll 290 then Settings → Back gave `scrollY=232`; no-reload Back gave `0`, so a stale
  browser-history offset is the trigger.
- **Probe evidence (post-fix):** same steps at `1280 × 900` and `1440 × 800` gave `scrollY=0`,
  header 30–86, notices 106–230, sample 106–160, livestock 254–684, addSpecies 636–684, hero 708–980;
  `history.scrollRestoration = 'manual'`. Hash load/navigation `/#main-content`: main top 56, header
  bottom 56, `scrollY=30`.
- **Unproved:** real Windows/WebView2 shell and installer; published build; Safari and Firefox; the
  real-beside-sample nudge was not separately positioned in the walk (same notices section).
