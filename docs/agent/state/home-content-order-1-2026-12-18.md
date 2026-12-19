SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# State page — `HOME-CONTENT-ORDER-1`, 2026-12-18

**Last-Edited Timestamp:** 2026-12-18

## PART 1 — FOR HUMANS

Kim's report: on desktop browser, wide window, Home with the Rabbit sample herd, the top content
was clipped behind the sticky nav and lower Home blocks sat up where the top content should be.
The same fault had earlier appeared in the installed Windows app.

**Verdict: cause (b), browser history scroll restoration in the shared page shell. Cause (a), DOM/CSS
order or sticky overlap, was measured and ruled out.**

- At `scrollY = 0` on `1280 × 900`, the sticky header is 30–86 px, the `Sample data` strip is
  164–218 px and the `Home notices` section is 164–288 px; Home's CSS order 6/7/8 matches the
  intended reading order (notices → Your Livestock with Add Species and Import/Export → hero →
  Week Ahead).
- Reproduced before the fix at `1280 × 900` and `1440 × 800`: scroll Home to 120 → reload → open
  Settings, scroll 400 → browser Back. Home returned at `scrollY = 120`, header 0–56 px,
  `Sample data` strip at -14–40 px (cut behind the header), Your Livestock at 134–564 px and hero at
  588–860 px. Reload at Home scroll 290 then Settings → Back gave `scrollY = 232`.
- Root cause: `useRouteChrome` left `history.scrollRestoration` at `auto`, so Chromium re-applied
  the history entry's old offset after the route effect's scroll to the top.
- Fix in `src/hooks/useRouteChrome.ts`: the route effect sets `history.scrollRestoration = 'manual'`,
  so Back/Forward and reload no longer restore a saved offset. The existing route-change scroll to
  the top, first-paint silent focus and native hash-target handling are unchanged. Global
  `scrollTo` / `requestAnimationFrame` / `cancelAnimationFrame` bindings keep boot closure at the
  unchanged 1,213 KiB ceiling.

After the fix, the same Back steps at `1280 × 900` and `1440 × 800` reopened Home at `scrollY = 0`,
header 30–86, `Sample data` strip 106–160, Your Livestock 254–684, Add Species 636–684, hero
708–980. Direct `/#main-content` load and hash navigation at `1280 × 900` put main top at 56 under
header bottom 56 (`scrollY = 30` in the dev build with its 30 px dev banner). After-Back screenshot:
[`after-back-1280x900.png`](./home-content-order-1-2026-12-18/after-back-1280x900.png).

Top nav, banner wording, Home card contents, gates, ceilings, budgets and prompts are unchanged.
Details and the full measurements are in
[`HOME_CONTENT_ORDER_1_2026-12-18.md`](https://github.com/AskKim/buffy/blob/main/agent/archive/findings/HOME_CONTENT_ORDER_1_2026-12-18.md).

### What remains unproved

- Real Windows build: the installed Windows app (WebView2 shell, installer, and its Back/Forward
  and reload scroll behaviour) was not available here; the fix is in the shared page shell and is
  inferred for the Windows shell, not measured there.
- Published build, Safari and Firefox were not checked; browser checks ran in local headless
  Chromium on the dev server (cloud preview session was lost during the investigation).
- The real-beside-sample nudge was not separately created in the walk; it lives in the same
  `Home notices` section whose position was measured.

## PART 2 — FOR AI / DEVELOPERS

- **Defect:** `HOME-CONTENT-ORDER-1` (single defect, cause b; cause a ruled out by measurements).
- **Basis:** fresh `origin/main` `46672c14d`, branch `freebuff/7c4da9dc56ca7573c88c0f95`; merged
  fresh `origin/main` `7055c9420` after the first Merge Train attempt failed on the merged tree's
  boot closure (4 B over the unchanged 1,213 KiB budget).
- **Code commits:** `63e75a10a` — `fix(shell): turn history scroll restoration off so Back reopens
  Home at the top (HOME-CONTENT-ORDER-1)`; `efdaa2290` — boot trim on merged main (shared focus
  options object, selector space removed, `frames++`), keeper boot 1,242,101 B = 1,212.99 KiB,
  11 B spare. Docs commits follow; lands through the Merge Train.
- **Red-first check:** `npx vitest run src/components/__tests__/routeHeading.test.tsx` failed before
  the fix because `window.history.scrollRestoration` stayed `auto` after rendering the hook (the
  earlier broader red run failed 3/12). After the fix, 3 focused files / 147 tests passed and
  `npx tsc --noEmit` exited 0.
- **Code:** `src/hooks/useRouteChrome.ts` — `history.scrollRestoration = 'manual'` in the `[route]`
  effect; first-paint early return, route-change scroll to top and hash handling kept; global
  `scrollTo` / `requestAnimationFrame` / `cancelAnimationFrame` bindings recover boot bytes.
- **Tests updated:** `src/components/__tests__/routeHeading.test.tsx` — scroll-restoration test
  (manual mode plus route-change scroll) and first-paint hash guard; `startupAndShellResiduals.test.ts`
  and `utilsFeaturesAppResiduals.test.tsx` match main.
- **Checks:** focused vitest 147/147; `npx tsc --noEmit` exit 0; `npm run build`; merged-tree
  keeper 107 chunks, 626 edges, largest 371 KiB, precache 127 / 4,587 KiB, boot 25 / 1,213 KiB
  (1,242,101 B, 11 B spare); `verify:chunks`, `verify:bundle-budget` (both directions),
  `verify:gates`, `audit:docs`, `verify:readmes`, `verify:agent-doc-links`, `verify:wire`,
  `verify:wire-index` passed; headless Chromium probes at `1280 × 900`, `1280 × 800` and
  `1440 × 800` for baseline, Back-after-reload and hash loads; after-Back screenshot viewed.
- **No change:** boot-locked `src/App.tsx`, `src/main.tsx`, `index.html`; top nav; banner wording;
  Home card contents; `release.yml`; live deploy; gates, ceilings, budgets and prompts.
- **Housekeeping:** scratch probes, downloaded Chromium libraries, and the chat's dev server are
  removed after verification; no temporary git branch or worktree was created for this job.
