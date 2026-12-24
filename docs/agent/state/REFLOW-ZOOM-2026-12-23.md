SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# REFLOW-ZOOM — reflow at 200% and 400% zoom on screens changed in the last 7 days — 2026-12-23

**Last-Edited Timestamp:** 2026-12-23
**Job:** Idle shape 2 reflow-at-zoom look job. List the screens changed in the last 7 days on `origin/main`, map every changed file under `src/components/` and `src/features/` to its screen, open each changed screen at 1280 x 900 and 390 x 844 at 200% and 400% browser zoom, record every clipped, cut-off, overlapping, horizontally scrolling or unreachable control with its source line, and name the worst screen. Docs only; no fix in this turn.
**Base:** fresh `AskKim/A3-5` `origin/main` `f80b47111` (`f80b471113d5f85eaab52de1f7480da5da77e7e6`, 2026-12-23T17:15:12+00:00).
**Branch:** `dana-reflow-zoom-2026-12-23`.
**Keeper build walked:** base `/`, entry `assets/index-BxTwYpRI.js`, `appVersion` `0.1.0-alpha.4`, `builtAt` `2026-12-23T17:20:51.263Z`, commit `f80b4711`, `dev: false`.
**Walk counts:** 520 changed paths in the 7-day window → 28 screens; 12 screens reached and walked, 16 hidden screens written **Not run** with the reason; 56 browser readings; **0 page-body horizontal scrolls**.

## PART 1 — FOR HUMANS

### Mapping rule (one line)

**A changed `src/components/` or `src/features/` file maps to the screen whose route module or screen folder owns it (`routes/<id>.tsx` and `*Screen.tsx` by name; `herd/`, `breeding/`, `speciesDashboard/`, `settings-sync/`, etc. by directory), with shared shell files mapped to Shell (all screens), shared print-preview files to Print preview overlay, and each test mapped to the screen of the module it imports (cross-screen tests to Shell).**

The `git log --since="7 days ago" --name-only` scan on `f80b47111` gave 520 unique paths under the two roots: 288 other source files, 230 test/support files under `__tests__`, and 2 README files. A shared file is counted for each screen that mounts it, so counts below overlap. The `src/features/` paths were changed inside the window and were later moved into `packages/engine` by the engine cutover, so this list is a history map, not a claim that those paths exist today.

### Screen list

| Screen | Route or entry | Changed files mapped | Walk status |
| --- | --- | ---: | --- |
| Getting Started | `onboarding (before any route)` | 8 | Walked on a fresh profile: steps 1–3 at 1280 x 900 and 390 x 844, 200% and 400%. |
| All Species | `home` | 11 | Walked at 1280 x 900 and 390 x 844, 200% and 400% (12/12 steps). |
| Species Hub | `dashboard` | 44 | Walked at 1280 x 900 and 390 x 844, 200% and 400% (12/12 steps). |
| Herd | `herd` | 78 | Walked at 1280 x 900 and 390 x 844, 200% and 400% (12/12 steps). |
| Bench Mode | `bench` | 14 | Walked at 1280 x 900 and 390 x 844, 200% and 400% (12/12 steps). |
| Breeding Record | `breeding` | 40 | Walked at 1280 x 900 and 390 x 844, 200% and 400% (12/12 steps). |
| Pedigree | `pedigree` | 23 | Walked at 1280 x 900 and 390 x 844, 200% and 400% (12/12 steps). |
| Memo Pad | `memo` | 4 | Walked at 1280 x 900 and 390 x 844, 200% and 400% (12/12 steps). |
| Tasks | `tasks` | 9 | Walked at 1280 x 900 and 390 x 844, 200% and 400% (12/12 steps). |
| Import/Export | `importExport` | 77 | Walked at 1280 x 900 and 390 x 844, 200% and 400% (12/12 steps). |
| Settings | `settings` | 53 | Walked at 1280 x 900 and 390 x 844, 200% and 400% (12/12 steps). |
| Development | `development (Settings door: s, Developer)` | 23 | Walked at 1280 x 900 and 390 x 844, 200% and 400% (12/12 steps). |
| Growth & Survival Lab | `growth` | 7 | Not run on this page — module `growth` is `hidden` in `src/app/contentPluginManifest.ts` and `src/app/moduleHiderIds.ts`; no route, nav item or card in this keeper build. Follow-up walk: `REFLOW-ZOOM-2-2026-12-23.md`. |
| Genetics Lab | `genetics` | 10 | Not run on this page — module `genetics` is `hidden` in `src/app/contentPluginManifest.ts` and `src/app/moduleHiderIds.ts`; no route, nav item or card in this keeper build. Follow-up walk: `REFLOW-ZOOM-2-2026-12-23.md`. |
| Shows & Events | `shows` | 4 | Not run on this page — module `shows` is `hidden` in `src/app/contentPluginManifest.ts` and `src/app/moduleHiderIds.ts`; no route, nav item or card in this keeper build. Follow-up walk: `REFLOW-ZOOM-2-2026-12-23.md`. |
| E-Legs | `e-legs` | 5 | Not run on this page — module `e-legs` is `hidden` in `src/app/contentPluginManifest.ts` and `src/app/moduleHiderIds.ts`; no route, nav item or card in this keeper build. Follow-up walk: `REFLOW-ZOOM-2-2026-12-23.md`. |
| Calendar | `calendar` | 8 | Not run on this page — module `calendar` is `hidden` in `src/app/contentPluginManifest.ts` and `src/app/moduleHiderIds.ts`; no route, nav item or card in this keeper build. Still Not run in `REFLOW-ZOOM-2-2026-12-23.md` (reason and routes tried there). |
| Feed Ledger | `feed` | 13 | Not run on this page — module `feed` is `hidden` in `src/app/contentPluginManifest.ts` and `src/app/moduleHiderIds.ts`; no route, nav item or card in this keeper build. Follow-up walk: `REFLOW-ZOOM-2-2026-12-23.md`. |
| Economics | `economics` | 18 | Not run on this page — module `economics` is `hidden` in `src/app/contentPluginManifest.ts` and `src/app/moduleHiderIds.ts`; no route, nav item or card in this keeper build. Follow-up walk: `REFLOW-ZOOM-2-2026-12-23.md`. |
| Client CRM | `crm` | 12 | Not run on this page — module `crm` is `hidden` in `src/app/contentPluginManifest.ts` and `src/app/moduleHiderIds.ts`; no route, nav item or card in this keeper build. Follow-up walk: `REFLOW-ZOOM-2-2026-12-23.md`. |
| Reports | `reports` | 4 | Not run on this page — module `reports` is `hidden` in `src/app/contentPluginManifest.ts` and `src/app/moduleHiderIds.ts`; no route, nav item or card in this keeper build. Follow-up walk: `REFLOW-ZOOM-2-2026-12-23.md`. |
| Personal Journal | `journal` | 5 | Not run on this page — module `journal` is `hidden` in `src/app/contentPluginManifest.ts` and `src/app/moduleHiderIds.ts`; no route, nav item or card in this keeper build. Follow-up walk: `REFLOW-ZOOM-2-2026-12-23.md`. |
| Judge's Notebook | `judge` | 21 | Not run on this page — module `judge` is `hidden` in `src/app/contentPluginManifest.ts` and `src/app/moduleHiderIds.ts`; no route, nav item or card in this keeper build. Follow-up walk: `REFLOW-ZOOM-2-2026-12-23.md`. |
| Admin | `admin` | 40 | Not run on this page — `MODULE_STATUS.admin` resolves `hidden` in this keeper build (`src/app/moduleHiderIds.ts`); no Admin route, card or shortcut. Follow-up walk: `REFLOW-ZOOM-2-2026-12-23.md`. |
| Prompts Directory | `prompts` | 3 | Not run on this page — this module follows `admin` through `MODULE_OWNERS` (`src/app/moduleHiderIds.ts`); `admin` is hidden in this keeper build, so the route is not shipped. Follow-up walk: `REFLOW-ZOOM-2-2026-12-23.md`. |
| Suggestions Backlog | `suggestions` | 5 | Not run on this page — this module follows `admin` through `MODULE_OWNERS` (`src/app/moduleHiderIds.ts`); `admin` is hidden in this keeper build, so the route is not shipped. Follow-up walk: `REFLOW-ZOOM-2-2026-12-23.md`. |
| Hide Module Helper | `hider-helper` | 4 | Not run on this page — this module follows `admin` through `MODULE_OWNERS` (`src/app/moduleHiderIds.ts`); `admin` is hidden in this keeper build, so the route is not shipped. Follow-up walk: `REFLOW-ZOOM-2-2026-12-23.md`. |
| Workflows | `workflows` | 2 | Not run on this page — this module follows `admin` through `MODULE_OWNERS` (`src/app/moduleHiderIds.ts`); `admin` is hidden in this keeper build, so the route is not shipped. Follow-up walk: `REFLOW-ZOOM-2-2026-12-23.md`. |

**Shared surfaces.** `Shell (all screens)` has 73 changed files (header, bottom nav, dialogs, crash/error hosts, install banners, viewport zoom helper and the two area READMEs); its controls were measured inside every opened screen, not as a separate route. `Print preview overlay` has 20 changed files (the shared preview modal and document-export feature); it is not a route screen and this route walk did not open that dialog, so **no pass is claimed for controls inside the print preview dialog**.

### How the walk was run

- **Browser and server:** the built `dist/` served on a loopback port by the repo's `serveDist` (`scripts/browser-harness.ts`), headless Chromium through `launchBrowser` with `serviceWorkers: 'block'`, fresh browser context per zoom geometry. Each route was measured at the top of the page after its own `document.title` settled.
- **Zoom method (same for every screen, no CSS `zoom`):** browser zoom is emulated the way `scripts/verify-reflow-browser.ts` does it: the window is divided by the zoom factor into a CSS viewport, with `deviceScaleFactor: 2` on every step.
  - 1280 x 900 at 200% = **640 x 450 CSS**; at 400% = **320 x 225 CSS**.
  - 390 x 844 at 200% = **195 x 422 CSS**; at 400% = **98 x 211 CSS** (390 / 400 = 97.5 CSS px, rounded up to 98 as the earlier zoom pages do).
- **Fresh profile:** Getting Started was measured at all three steps (`Farm`, `Species`, `Start`) before setup was finished. Each other screen ran in a fresh seeded context: Getting Started was finished with an empty workspace, then `scripts/fixtures/reflow-seed.json` was imported through Import/Export's own Merge input (`Confirm & Merge Into App Data` in this build); Development was opened through its Settings door (`s`, then `Developer`) as in `scripts/reflow-app-routes.ts`. The seed import left monthly and fallback Backup Copy rows in Import/Export; those rows were part of the measured screen.
- **What counted:** every visible interactive control (`a[href]`, `button`, `input` except hidden, `select`, `textarea`, `summary`, ARIA button/link/tab/checkbox/radio/switch/menuitem/combobox, `contenteditable`) was read from the DOM. A finding was recorded for a control past the right or left viewport edge, clipped by an `overflow-hidden`/`clip` ancestor, self-clipped (scroll size past client size), covered at its centre, or overlapping another control by at least 12% of the smaller control's area. Document and body horizontal scroll were read separately. The focus-only off-canvas `.skip-link` (1 x 1 px at -1, -1) was excluded as the app's intentional skip-link pattern.
- **Not covered:** dialog interiors opened by buttons (for example Add Rabbit, Animal Editor, Species Editor, Print Preview) were not opened; this look job measured each route screen's default state. Hidden screens were not turned on in an audit build; they are **Not run**, not pass. No fix, app code, test, gate list, budget or ceiling was changed.

### 200% zoom table

| Screen | Width | Clipped control with `file:line` | What the keeper loses |
| --- | --- | --- | --- |
| Getting Started (`Getting Started`) | 1280 x 900 | Steps 1 Farm, 2 Species and 3 Start: no clipped control; no overlap; no page-body horizontal scroll; no unreachable control. | No loss at this width and zoom. |
| Getting Started (`Getting Started`) | 390 x 844 | Steps 1 Farm, 2 Species and 3 Start: no clipped control; no overlap; no page-body horizontal scroll; no unreachable control. | No loss at this width and zoom. |
| All Species (`home`) | 1280 x 900 | No clipped control; no overlap; no page-body horizontal scroll; no unreachable control. | No loss at this width and zoom. |
| All Species (`home`) | 390 x 844 | No clipped control; no overlap; no page-body horizontal scroll; no unreachable control. | No loss at this width and zoom. |
| Species Hub (`dashboard`) | 1280 x 900 | No clipped control; no overlap; no page-body horizontal scroll; no unreachable control. | No loss at this width and zoom. |
| Species Hub (`dashboard`) | 390 x 844 | No clipped control; no overlap; no page-body horizontal scroll; no unreachable control. | No loss at this width and zoom. |
| Herd (`herd`) | 1280 x 900 | No clipped control; no overlap; no page-body horizontal scroll; no unreachable control. | No loss at this width and zoom. |
| Herd (`herd`) | 390 x 844 | No clipped control; no overlap; no page-body horizontal scroll; no unreachable control. | No loss at this width and zoom. |
| Bench Mode (`bench`) | 1280 x 900 | No clipped control; no overlap; no page-body horizontal scroll; no unreachable control. | No loss at this width and zoom. |
| Bench Mode (`bench`) | 390 x 844 | No clipped control; no overlap; no page-body horizontal scroll; no unreachable control. | No loss at this width and zoom. |
| Breeding Record (`breeding`) | 1280 x 900 | No clipped control; no overlap; no page-body horizontal scroll; no unreachable control. | No loss at this width and zoom. |
| Breeding Record (`breeding`) | 390 x 844 | No clipped control; no overlap; no page-body horizontal scroll; no unreachable control. | No loss at this width and zoom. |
| Pedigree (`pedigree`) | 1280 x 900 | **Re-measured 2026-12-23 on `origin/main` `bb2fecf15` (branch merge `fcb9f2dc`) after merge `2095cb5ac` with a fresh `npm run build:audit` (`assets/index-Cr3ro1n5.js`, `builtAt` `2026-12-24T01:09:37.530Z`, commit `fcb9f2dc`, `dev: false`); still reproduces, not closed.** 8 × `Expand generation 4 plus ancestors for Great-Grandsire / Great-Granddam (Sire Line / Dam Line)` (`src/components/pedigree/PedigreeCanvas.tsx:417`) at x 968–998.5, past the 640 px viewport and clipped to x 24–616 by an `overflow-hidden` wrapper inside the `.pedigree-pinch-viewport` container (`scrollWidth` 1082 / `clientWidth` 590); no page-body scroll. **Overlap:** `Link missing Doe for slot 1-2` (`src/components/pedigree/PedigreeCanvas.tsx:375`, x 426–477 / y 1511.9–1541.9) overlaps the mobile bottom-nav `Herd` button (`src/components/MobileBottomNav.tsx:20,54`, x 426.7–640 / y 1522.9–1557.5) by 50.3 × 19 px = 956 px² (62.5% of the Link button). **New re-measure finding:** `Fit` (`src/components/pedigree/usePedigreeScreenBindings.tsx:937,940`) sets 54% and leaves 8 px canvas overflow (`scrollWidth` 598 / `clientWidth` 590). **Pinch-zoom:** Zoom in 115%, Zoom out 100%, `+`/`-`/`0` keys, arrow pan 64/64 px, Ctrl+wheel 138%, touch pan 16/12 px and touch pinch 200% all work; all 8 clipped branch buttons are reachable by panning the canvas; 0 page errors. | Gen-4 branch expand buttons are off the right edge; keeper must scroll the pedigree canvas sideways to reach each one, so they look absent at first. The `+ Link` button and the bottom-nav `Herd` control share the same strip, so the top one takes the tap meant for the other. One press of `Fit` still leaves 8 px sideways overflow. |
| Pedigree (`pedigree`) | 390 x 844 | **Re-measured 2026-12-23 on `origin/main` `bb2fecf15` (branch merge `fcb9f2dc`) after merge `2095cb5ac` with a fresh `npm run build:audit` (`assets/index-Cr3ro1n5.js`, `builtAt` `2026-12-24T01:09:37.530Z`, commit `fcb9f2dc`, `dev: false`); the restored canvas now renders at phone width (old stacked layout gone), so the old clean row no longer applies.** 11 clipped controls at the opening canvas scroll (`scrollLeft` 43 / `scrollTop` 302) inside `.pedigree-pinch-viewport` (`scrollWidth` 1074 / `clientWidth` 169; `scrollHeight` 912 / `clientHeight` 300): subject name button `Reflow Buck` (`src/components/pedigree/PedigreeCanvas.tsx:193`, x 11–73, 60 of 62 px visible, 2 px clipped left by the canvas edge), 2 × `Link missing Buck / Doe for slot 1-1 / 1-2` (`src/components/pedigree/PedigreeCanvas.tsx:375`, x 367–418) and 8 × `Expand generation 4 plus ancestors...` (`src/components/pedigree/PedigreeCanvas.tsx:417`, x 909–939.5). All 11 are reachable by panning/zooming the canvas (verified 11/11); no control overlap in the default state; no page-body horizontal scroll. **New finding:** `Fit` (`src/components/pedigree/usePedigreeScreenBindings.tsx:937,940`) sets 23% and leaves `scrollWidth` 264 / `clientWidth` 169 (95 px horizontal overflow) because of the 240 px width floor. **Pinch-zoom:** Zoom in 115%, Zoom out 100%, `+`/`-`/`0` keys, arrow pan 64/64 px, Ctrl+wheel 138%, touch pan 16/12 px and touch pinch 200% all work; the Fit/Zoom controls are not clipped or overlapped; 0 page errors. | The 169 px chart scrollport opens at 100% on the subject card; the subject name loses 2 px and both `+ Link` buttons and all 8 Gen-4 branch buttons start to the right of the scrollport, so the keeper must pan or zoom the canvas to reach them. `Fit` still leaves 95 px sideways overflow, so one press does not fit the tree width. |
| Memo Pad (`memo`) | 1280 x 900 | No clipped control; no overlap; no page-body horizontal scroll; no unreachable control. | No loss at this width and zoom. |
| Memo Pad (`memo`) | 390 x 844 | No clipped control; no overlap; no page-body horizontal scroll; no unreachable control. | No loss at this width and zoom. |
| Tasks (`tasks`) | 1280 x 900 | No clipped control; no overlap; no page-body horizontal scroll; no unreachable control. | No loss at this width and zoom. |
| Tasks (`tasks`) | 390 x 844 | No clipped control; no overlap; no page-body horizontal scroll; no unreachable control. | No loss at this width and zoom. |
| Import/Export (`importExport`) | 1280 x 900 | No clipped control; no overlap; no page-body horizontal scroll; no unreachable control. | No loss at this width and zoom. |
| Import/Export (`importExport`) | 390 x 844 | No clipped control; no overlap; no page-body horizontal scroll; no unreachable control. | No loss at this width and zoom. |
| Settings (`settings`) | 1280 x 900 | No clipped control; no overlap; no page-body horizontal scroll; no unreachable control. | No loss at this width and zoom. |
| Settings (`settings`) | 390 x 844 | No clipped control; no overlap; no page-body horizontal scroll; no unreachable control. | No loss at this width and zoom. |
| Development (`development`) | 1280 x 900 | No clipped control; no overlap; no page-body horizontal scroll; no unreachable control. | No loss at this width and zoom. |
| Development (`development`) | 390 x 844 | No clipped control; no overlap; no page-body horizontal scroll; no unreachable control. | No loss at this width and zoom. |
| Growth & Survival Lab (`growth`) | 1280 x 900 | **Not run** on this page — module `growth` is `hidden` in `src/app/contentPluginManifest.ts` and `src/app/moduleHiderIds.ts`; no route, nav item or card in this keeper build. Follow-up walk: `REFLOW-ZOOM-2-2026-12-23.md`. | Not measured; no claim. |
| Growth & Survival Lab (`growth`) | 390 x 844 | **Not run** on this page — module `growth` is `hidden` in `src/app/contentPluginManifest.ts` and `src/app/moduleHiderIds.ts`; no route, nav item or card in this keeper build. Follow-up walk: `REFLOW-ZOOM-2-2026-12-23.md`. | Not measured; no claim. |
| Genetics Lab (`genetics`) | 1280 x 900 | **Not run** on this page — module `genetics` is `hidden` in `src/app/contentPluginManifest.ts` and `src/app/moduleHiderIds.ts`; no route, nav item or card in this keeper build. Follow-up walk: `REFLOW-ZOOM-2-2026-12-23.md`. | Not measured; no claim. |
| Genetics Lab (`genetics`) | 390 x 844 | **Not run** on this page — module `genetics` is `hidden` in `src/app/contentPluginManifest.ts` and `src/app/moduleHiderIds.ts`; no route, nav item or card in this keeper build. Follow-up walk: `REFLOW-ZOOM-2-2026-12-23.md`. | Not measured; no claim. |
| Shows & Events (`shows`) | 1280 x 900 | **Not run** on this page — module `shows` is `hidden` in `src/app/contentPluginManifest.ts` and `src/app/moduleHiderIds.ts`; no route, nav item or card in this keeper build. Follow-up walk: `REFLOW-ZOOM-2-2026-12-23.md`. | Not measured; no claim. |
| Shows & Events (`shows`) | 390 x 844 | **Not run** on this page — module `shows` is `hidden` in `src/app/contentPluginManifest.ts` and `src/app/moduleHiderIds.ts`; no route, nav item or card in this keeper build. Follow-up walk: `REFLOW-ZOOM-2-2026-12-23.md`. | Not measured; no claim. |
| E-Legs (`e-legs`) | 1280 x 900 | **Not run** on this page — module `e-legs` is `hidden` in `src/app/contentPluginManifest.ts` and `src/app/moduleHiderIds.ts`; no route, nav item or card in this keeper build. Follow-up walk: `REFLOW-ZOOM-2-2026-12-23.md`. | Not measured; no claim. |
| E-Legs (`e-legs`) | 390 x 844 | **Not run** on this page — module `e-legs` is `hidden` in `src/app/contentPluginManifest.ts` and `src/app/moduleHiderIds.ts`; no route, nav item or card in this keeper build. Follow-up walk: `REFLOW-ZOOM-2-2026-12-23.md`. | Not measured; no claim. |
| Calendar (`calendar`) | 1280 x 900 | **Not run** on this page — module `calendar` is `hidden` in `src/app/contentPluginManifest.ts` and `src/app/moduleHiderIds.ts`; no route, nav item or card in this keeper build. Still **Not run** in `REFLOW-ZOOM-2-2026-12-23.md` (reason and routes tried there). | Not measured; no claim. |
| Calendar (`calendar`) | 390 x 844 | **Not run** on this page — module `calendar` is `hidden` in `src/app/contentPluginManifest.ts` and `src/app/moduleHiderIds.ts`; no route, nav item or card in this keeper build. Still **Not run** in `REFLOW-ZOOM-2-2026-12-23.md` (reason and routes tried there). | Not measured; no claim. |
| Feed Ledger (`feed`) | 1280 x 900 | **Not run** on this page — module `feed` is `hidden` in `src/app/contentPluginManifest.ts` and `src/app/moduleHiderIds.ts`; no route, nav item or card in this keeper build. Follow-up walk: `REFLOW-ZOOM-2-2026-12-23.md`. | Not measured; no claim. |
| Feed Ledger (`feed`) | 390 x 844 | **Not run** on this page — module `feed` is `hidden` in `src/app/contentPluginManifest.ts` and `src/app/moduleHiderIds.ts`; no route, nav item or card in this keeper build. Follow-up walk: `REFLOW-ZOOM-2-2026-12-23.md`. | Not measured; no claim. |
| Economics (`economics`) | 1280 x 900 | **Not run** on this page — module `economics` is `hidden` in `src/app/contentPluginManifest.ts` and `src/app/moduleHiderIds.ts`; no route, nav item or card in this keeper build. Follow-up walk: `REFLOW-ZOOM-2-2026-12-23.md`. | Not measured; no claim. |
| Economics (`economics`) | 390 x 844 | **Not run** on this page — module `economics` is `hidden` in `src/app/contentPluginManifest.ts` and `src/app/moduleHiderIds.ts`; no route, nav item or card in this keeper build. Follow-up walk: `REFLOW-ZOOM-2-2026-12-23.md`. | Not measured; no claim. |
| Client CRM (`crm`) | 1280 x 900 | **Not run** on this page — module `crm` is `hidden` in `src/app/contentPluginManifest.ts` and `src/app/moduleHiderIds.ts`; no route, nav item or card in this keeper build. Follow-up walk: `REFLOW-ZOOM-2-2026-12-23.md`. | Not measured; no claim. |
| Client CRM (`crm`) | 390 x 844 | **Not run** on this page — module `crm` is `hidden` in `src/app/contentPluginManifest.ts` and `src/app/moduleHiderIds.ts`; no route, nav item or card in this keeper build. Follow-up walk: `REFLOW-ZOOM-2-2026-12-23.md`. | Not measured; no claim. |
| Reports (`reports`) | 1280 x 900 | **Not run** on this page — module `reports` is `hidden` in `src/app/contentPluginManifest.ts` and `src/app/moduleHiderIds.ts`; no route, nav item or card in this keeper build. Follow-up walk: `REFLOW-ZOOM-2-2026-12-23.md`. | Not measured; no claim. |
| Reports (`reports`) | 390 x 844 | **Not run** on this page — module `reports` is `hidden` in `src/app/contentPluginManifest.ts` and `src/app/moduleHiderIds.ts`; no route, nav item or card in this keeper build. Follow-up walk: `REFLOW-ZOOM-2-2026-12-23.md`. | Not measured; no claim. |
| Personal Journal (`journal`) | 1280 x 900 | **Not run** on this page — module `journal` is `hidden` in `src/app/contentPluginManifest.ts` and `src/app/moduleHiderIds.ts`; no route, nav item or card in this keeper build. Follow-up walk: `REFLOW-ZOOM-2-2026-12-23.md`. | Not measured; no claim. |
| Personal Journal (`journal`) | 390 x 844 | **Not run** on this page — module `journal` is `hidden` in `src/app/contentPluginManifest.ts` and `src/app/moduleHiderIds.ts`; no route, nav item or card in this keeper build. Follow-up walk: `REFLOW-ZOOM-2-2026-12-23.md`. | Not measured; no claim. |
| Judge's Notebook (`judge`) | 1280 x 900 | **Not run** on this page — module `judge` is `hidden` in `src/app/contentPluginManifest.ts` and `src/app/moduleHiderIds.ts`; no route, nav item or card in this keeper build. Follow-up walk: `REFLOW-ZOOM-2-2026-12-23.md`. | Not measured; no claim. |
| Judge's Notebook (`judge`) | 390 x 844 | **Not run** on this page — module `judge` is `hidden` in `src/app/contentPluginManifest.ts` and `src/app/moduleHiderIds.ts`; no route, nav item or card in this keeper build. Follow-up walk: `REFLOW-ZOOM-2-2026-12-23.md`. | Not measured; no claim. |
| Admin (`admin`) | 1280 x 900 | **Not run** on this page — `MODULE_STATUS.admin` resolves `hidden` in this keeper build (`src/app/moduleHiderIds.ts`); no Admin route, card or shortcut. Follow-up walk: `REFLOW-ZOOM-2-2026-12-23.md`. | Not measured; no claim. |
| Admin (`admin`) | 390 x 844 | **Not run** on this page — `MODULE_STATUS.admin` resolves `hidden` in this keeper build (`src/app/moduleHiderIds.ts`); no Admin route, card or shortcut. Follow-up walk: `REFLOW-ZOOM-2-2026-12-23.md`. | Not measured; no claim. |
| Prompts Directory (`prompts`) | 1280 x 900 | **Not run** on this page — this module follows `admin` through `MODULE_OWNERS` (`src/app/moduleHiderIds.ts`); `admin` is hidden in this keeper build, so the route is not shipped. Follow-up walk: `REFLOW-ZOOM-2-2026-12-23.md`. | Not measured; no claim. |
| Prompts Directory (`prompts`) | 390 x 844 | **Not run** on this page — this module follows `admin` through `MODULE_OWNERS` (`src/app/moduleHiderIds.ts`); `admin` is hidden in this keeper build, so the route is not shipped. Follow-up walk: `REFLOW-ZOOM-2-2026-12-23.md`. | Not measured; no claim. |
| Suggestions Backlog (`suggestions`) | 1280 x 900 | **Not run** on this page — this module follows `admin` through `MODULE_OWNERS` (`src/app/moduleHiderIds.ts`); `admin` is hidden in this keeper build, so the route is not shipped. Follow-up walk: `REFLOW-ZOOM-2-2026-12-23.md`. | Not measured; no claim. |
| Suggestions Backlog (`suggestions`) | 390 x 844 | **Not run** on this page — this module follows `admin` through `MODULE_OWNERS` (`src/app/moduleHiderIds.ts`); `admin` is hidden in this keeper build, so the route is not shipped. Follow-up walk: `REFLOW-ZOOM-2-2026-12-23.md`. | Not measured; no claim. |
| Hide Module Helper (`hider-helper`) | 1280 x 900 | **Not run** on this page — this module follows `admin` through `MODULE_OWNERS` (`src/app/moduleHiderIds.ts`); `admin` is hidden in this keeper build, so the route is not shipped. Follow-up walk: `REFLOW-ZOOM-2-2026-12-23.md`. | Not measured; no claim. |
| Hide Module Helper (`hider-helper`) | 390 x 844 | **Not run** on this page — this module follows `admin` through `MODULE_OWNERS` (`src/app/moduleHiderIds.ts`); `admin` is hidden in this keeper build, so the route is not shipped. Follow-up walk: `REFLOW-ZOOM-2-2026-12-23.md`. | Not measured; no claim. |
| Workflows (`workflows`) | 1280 x 900 | **Not run** on this page — this module follows `admin` through `MODULE_OWNERS` (`src/app/moduleHiderIds.ts`); `admin` is hidden in this keeper build, so the route is not shipped. Follow-up walk: `REFLOW-ZOOM-2-2026-12-23.md`. | Not measured; no claim. |
| Workflows (`workflows`) | 390 x 844 | **Not run** on this page — this module follows `admin` through `MODULE_OWNERS` (`src/app/moduleHiderIds.ts`); `admin` is hidden in this keeper build, so the route is not shipped. Follow-up walk: `REFLOW-ZOOM-2-2026-12-23.md`. | Not measured; no claim. |

### 400% zoom table

| Screen | Width | Clipped control with `file:line` | What the keeper loses |
| --- | --- | --- | --- |
| Getting Started (`Getting Started`) | 1280 x 900 | Steps 1 Farm, 2 Species and 3 Start: no clipped control; no overlap; no page-body horizontal scroll; no unreachable control. | No loss at this width and zoom. |
| Getting Started (`Getting Started`) | 390 x 844 | Steps 1 Farm, 2 Species and 3 Start: no clipped control; no overlap; no page-body horizontal scroll; no unreachable control. | No loss at this width and zoom. |
| All Species (`home`) | 1280 x 900 | No clipped control; no overlap; no page-body horizontal scroll; no unreachable control. | No loss at this width and zoom. |
| All Species (`home`) | 390 x 844 | No clipped control; no overlap; no page-body horizontal scroll; no unreachable control. | No loss at this width and zoom. |
| Species Hub (`dashboard`) | 1280 x 900 | No clipped control; no overlap; no page-body horizontal scroll; no unreachable control. | No loss at this width and zoom. |
| Species Hub (`dashboard`) | 390 x 844 | No clipped control; no overlap; no page-body horizontal scroll; no unreachable control. | No loss at this width and zoom. |
| Herd (`herd`) | 1280 x 900 | No clipped control; no overlap; no page-body horizontal scroll; no unreachable control. | No loss at this width and zoom. |
| Herd (`herd`) | 390 x 844 | No clipped control; no overlap; no page-body horizontal scroll; no unreachable control. | No loss at this width and zoom. |
| Bench Mode (`bench`) | 1280 x 900 | No clipped control; no overlap; no page-body horizontal scroll; no unreachable control. | No loss at this width and zoom. |
| Bench Mode (`bench`) | 390 x 844 | `Custom (1–9)` body-condition-score input (`src/components/BenchScreen.tsx:1088,1091`) at x 125–147, past the 98 px viewport and clipped by the root `overflow-x-clip` (x 0–98); no page-body scroll. | The custom score box starts 27 px off the right edge; keeper cannot see or type a custom score. |
| Breeding Record (`breeding`) | 1280 x 900 | No clipped control; no overlap; no page-body horizontal scroll; no unreachable control. | No loss at this width and zoom. |
| Breeding Record (`breeding`) | 390 x 844 | `Filter breeding ledger` input (`src/components/breeding/BreedingLedgerSection.tsx:99`) at x 37–103, past the 98 px viewport by 5 px and clipped by the root `overflow-x-clip` (x 0–98); no page-body scroll. **Overlap:** `Record births / counts` (`src/components/breeding/BreedingLedgerSection.tsx:338`, x 37–67 / y 4370–4662) overlaps the mobile bottom-nav `Pedigree` button (`src/components/MobileBottomNav.tsx:22,54`, x 0–98 / y 4350–4394) by ~720 px². | The ledger filter loses its right edge and clear control, so a keeper cannot see the whole search field. The tall wrapped `Record births / counts` button shares a strip with the bottom-nav `Pedigree` control, so a tap at the shared edge hits the top control and the other is covered. |
| Pedigree (`pedigree`) | 1280 x 900 | **Re-measured 2026-12-23 on `origin/main` `bb2fecf15` (branch merge `fcb9f2dc`) after merge `2095cb5ac` with a fresh `npm run build:audit` (`assets/index-Cr3ro1n5.js`, `builtAt` `2026-12-24T01:09:37.530Z`, commit `fcb9f2dc`, `dev: false`); the restored canvas now renders at 320 px width (old stacked layout gone), so the old clean row no longer applies.** 10 clipped controls at the opening canvas scroll (`scrollLeft` 0 / `scrollTop` 302) inside `.pedigree-pinch-viewport` (`scrollWidth` 1074 / `clientWidth` 294; `scrollHeight` 912 / `clientHeight` 300): 2 × `Link missing Buck / Doe for slot 1-1 / 1-2` (`src/components/pedigree/PedigreeCanvas.tsx:375`, x 410–461) and 8 × `Expand generation 4 plus ancestors...` (`src/components/pedigree/PedigreeCanvas.tsx:417`, x 952–982.5). All 10 are reachable by panning/zooming (verified 10/10); no control overlap in the default state; no page-body horizontal scroll. **Pinch-zoom:** `Fit` sets 26% and fits (`scrollWidth` 294 / `clientWidth` 294); Zoom in 115%, Zoom out 100%, `+`/`-`/`0` keys, arrow pan 64/64 px, Ctrl+wheel 138%, touch pan 16/12 px and touch pinch 200% all work; the Fit/Zoom controls are not clipped or overlapped; 0 page errors. | At 400% desktop zoom the chart scrollport is 294 px wide; both `+ Link` buttons and all 8 Gen-4 branch buttons start to the right of it, so the keeper must pan or zoom the canvas to reach them. No page scrollbar signals them. |
| Pedigree (`pedigree`) | 390 x 844 | **Re-measured 2026-12-23 on `origin/main` `bb2fecf15` (branch merge `fcb9f2dc`) after merge `2095cb5ac` with a fresh `npm run build:audit` (`assets/index-Cr3ro1n5.js`, `builtAt` `2026-12-24T01:09:37.530Z`, commit `fcb9f2dc`, `dev: false`); the restored canvas now renders at 98 px width (old stacked layout gone), so the old clean row no longer applies.** 11 clipped controls at the opening canvas scroll (`scrollLeft` 91 / `scrollTop` 302) inside `.pedigree-pinch-viewport` (`scrollWidth` 1074 / `clientWidth` 72; `scrollHeight` 912 / `clientHeight` 300): subject name button `Reflow Buck` (`src/components/pedigree/PedigreeCanvas.tsx:193`, x -37–25, 12 of 62 px visible, 50 px clipped left by the canvas edge), 2 × `Link missing Buck / Doe for slot 1-1 / 1-2` (`src/components/pedigree/PedigreeCanvas.tsx:375`, x 319–370) and 8 × `Expand generation 4 plus ancestors...` (`src/components/pedigree/PedigreeCanvas.tsx:417`, x 861–891.5). All 11 are reachable by panning/zooming (verified 11/11); no control overlap in the default state; no page-body horizontal scroll. **New finding:** `Fit` (`src/components/pedigree/usePedigreeScreenBindings.tsx:937,940`) sets 23% and leaves `scrollWidth` 264 / `clientWidth` 72 (192 px horizontal overflow) because of the 240 px width floor. **Pinch-zoom:** Zoom in 115%, Zoom out 100%, `+`/`-`/`0` keys, arrow pan 64/64 px, Ctrl+wheel 138%, touch pan 16/12 px and touch pinch 200% all work; the Fit/Zoom controls are not clipped or overlapped; 0 page errors. | The 72 px chart scrollport opens centred on a 198 px subject card; the `Reflow Buck` name button loses 50 px on the left and both `+ Link` buttons and all 8 Gen-4 branch buttons start to the right, so the keeper must pan or pinch to reach them. `Fit` still leaves 192 px sideways overflow. |
| Memo Pad (`memo`) | 1280 x 900 | No clipped control; no overlap; no page-body horizontal scroll; no unreachable control. | No loss at this width and zoom. |
| Memo Pad (`memo`) | 390 x 844 | No clipped control; no overlap; no page-body horizontal scroll; no unreachable control. | No loss at this width and zoom. |
| Tasks (`tasks`) | 1280 x 900 | No clipped control; no overlap; no page-body horizontal scroll; no unreachable control. | No loss at this width and zoom. |
| Tasks (`tasks`) | 390 x 844 | No clipped control; no overlap; no page-body horizontal scroll; no unreachable control. | No loss at this width and zoom. |
| Import/Export (`importExport`) | 1280 x 900 | No clipped control; no overlap; no page-body horizontal scroll; no unreachable control. | No loss at this width and zoom. |
| Import/Export (`importExport`) | 390 x 844 | • `Download monthly-2026-202612231725034-a7e827.vault.zip` (`src/components/UnifiedBackupVaultPanel.tsx:516`), `Restore Monthly Backup Copy from 12/23/2026, 5:25:03 PM, 3.2 KB` (`src/components/UnifiedBackupVaultPanel.tsx:524`) and `Delete backup monthly-2026-202612231725034-a7e827.vault.zip` (`src/components/UnifiedBackupVaultPanel.tsx:544`), plus `Restore Backup Copy (Fallback) from 12/23/2026, 5:25:03 PM, 4.3 KB` (`src/components/UnifiedBackupVaultPanel.tsx:618`) and `Delete IndexedDB Backup Copy 2026-12-23T17:25:03.068Z` (`src/components/UnifiedBackupVaultPanel.tsx:638`): all five buttons (x 48–74 or 48–92) are clipped to a 17 px strip (x 33–65) by the `divide-y ... overflow-hidden` list wrapper; no scroll ancestor, no page-body scroll. • `Default Species (Pick from list or type custom)` input (`src/components/external-importer/PlatformSpeciesSelector.tsx:90,94`) is 14 px wide at x 37–51 with `clientWidth` 0 (content `scrollWidth` 24), so its text box is fully collapsed. • `Open species list` button (`src/components/external-importer/PlatformSpeciesSelector.tsx:166`) at x 59–103, 5 px past the 98 px viewport and clipped by the root `overflow-x-clip` (x 0–98); no page-body scroll. | Five Backup Copy actions for the monthly and fallback copies are unreadable and reduced to a narrow sliver: the keeper cannot read Download/Restore/Delete or see what each button does. The species default field has no content width to type in, and the species-list button loses its right edge (chevron cut). None of this raises a page horizontal scrollbar, so nothing on screen signals the hidden controls. |
| Settings (`settings`) | 1280 x 900 | No clipped control; no overlap; no page-body horizontal scroll; no unreachable control. | No loss at this width and zoom. |
| Settings (`settings`) | 390 x 844 | No clipped control; no overlap; no page-body horizontal scroll; no unreachable control. | No loss at this width and zoom. |
| Development (`development`) | 1280 x 900 | No clipped control; no overlap; no page-body horizontal scroll; no unreachable control. | No loss at this width and zoom. |
| Development (`development`) | 390 x 844 | No clipped control; no overlap; no page-body horizontal scroll; no unreachable control. | No loss at this width and zoom. |
| Growth & Survival Lab (`growth`) | 1280 x 900 | **Not run** on this page — module `growth` is `hidden` in `src/app/contentPluginManifest.ts` and `src/app/moduleHiderIds.ts`; no route, nav item or card in this keeper build. Follow-up walk: `REFLOW-ZOOM-2-2026-12-23.md`. | Not measured; no claim. |
| Growth & Survival Lab (`growth`) | 390 x 844 | **Not run** on this page — module `growth` is `hidden` in `src/app/contentPluginManifest.ts` and `src/app/moduleHiderIds.ts`; no route, nav item or card in this keeper build. Follow-up walk: `REFLOW-ZOOM-2-2026-12-23.md`. | Not measured; no claim. |
| Genetics Lab (`genetics`) | 1280 x 900 | **Not run** on this page — module `genetics` is `hidden` in `src/app/contentPluginManifest.ts` and `src/app/moduleHiderIds.ts`; no route, nav item or card in this keeper build. Follow-up walk: `REFLOW-ZOOM-2-2026-12-23.md`. | Not measured; no claim. |
| Genetics Lab (`genetics`) | 390 x 844 | **Not run** on this page — module `genetics` is `hidden` in `src/app/contentPluginManifest.ts` and `src/app/moduleHiderIds.ts`; no route, nav item or card in this keeper build. Follow-up walk: `REFLOW-ZOOM-2-2026-12-23.md`. | Not measured; no claim. |
| Shows & Events (`shows`) | 1280 x 900 | **Not run** on this page — module `shows` is `hidden` in `src/app/contentPluginManifest.ts` and `src/app/moduleHiderIds.ts`; no route, nav item or card in this keeper build. Follow-up walk: `REFLOW-ZOOM-2-2026-12-23.md`. | Not measured; no claim. |
| Shows & Events (`shows`) | 390 x 844 | **Not run** on this page — module `shows` is `hidden` in `src/app/contentPluginManifest.ts` and `src/app/moduleHiderIds.ts`; no route, nav item or card in this keeper build. Follow-up walk: `REFLOW-ZOOM-2-2026-12-23.md`. | Not measured; no claim. |
| E-Legs (`e-legs`) | 1280 x 900 | **Not run** on this page — module `e-legs` is `hidden` in `src/app/contentPluginManifest.ts` and `src/app/moduleHiderIds.ts`; no route, nav item or card in this keeper build. Follow-up walk: `REFLOW-ZOOM-2-2026-12-23.md`. | Not measured; no claim. |
| E-Legs (`e-legs`) | 390 x 844 | **Not run** on this page — module `e-legs` is `hidden` in `src/app/contentPluginManifest.ts` and `src/app/moduleHiderIds.ts`; no route, nav item or card in this keeper build. Follow-up walk: `REFLOW-ZOOM-2-2026-12-23.md`. | Not measured; no claim. |
| Calendar (`calendar`) | 1280 x 900 | **Not run** on this page — module `calendar` is `hidden` in `src/app/contentPluginManifest.ts` and `src/app/moduleHiderIds.ts`; no route, nav item or card in this keeper build. Still **Not run** in `REFLOW-ZOOM-2-2026-12-23.md` (reason and routes tried there). | Not measured; no claim. |
| Calendar (`calendar`) | 390 x 844 | **Not run** on this page — module `calendar` is `hidden` in `src/app/contentPluginManifest.ts` and `src/app/moduleHiderIds.ts`; no route, nav item or card in this keeper build. Still **Not run** in `REFLOW-ZOOM-2-2026-12-23.md` (reason and routes tried there). | Not measured; no claim. |
| Feed Ledger (`feed`) | 1280 x 900 | **Not run** on this page — module `feed` is `hidden` in `src/app/contentPluginManifest.ts` and `src/app/moduleHiderIds.ts`; no route, nav item or card in this keeper build. Follow-up walk: `REFLOW-ZOOM-2-2026-12-23.md`. | Not measured; no claim. |
| Feed Ledger (`feed`) | 390 x 844 | **Not run** on this page — module `feed` is `hidden` in `src/app/contentPluginManifest.ts` and `src/app/moduleHiderIds.ts`; no route, nav item or card in this keeper build. Follow-up walk: `REFLOW-ZOOM-2-2026-12-23.md`. | Not measured; no claim. |
| Economics (`economics`) | 1280 x 900 | **Not run** on this page — module `economics` is `hidden` in `src/app/contentPluginManifest.ts` and `src/app/moduleHiderIds.ts`; no route, nav item or card in this keeper build. Follow-up walk: `REFLOW-ZOOM-2-2026-12-23.md`. | Not measured; no claim. |
| Economics (`economics`) | 390 x 844 | **Not run** on this page — module `economics` is `hidden` in `src/app/contentPluginManifest.ts` and `src/app/moduleHiderIds.ts`; no route, nav item or card in this keeper build. Follow-up walk: `REFLOW-ZOOM-2-2026-12-23.md`. | Not measured; no claim. |
| Client CRM (`crm`) | 1280 x 900 | **Not run** on this page — module `crm` is `hidden` in `src/app/contentPluginManifest.ts` and `src/app/moduleHiderIds.ts`; no route, nav item or card in this keeper build. Follow-up walk: `REFLOW-ZOOM-2-2026-12-23.md`. | Not measured; no claim. |
| Client CRM (`crm`) | 390 x 844 | **Not run** on this page — module `crm` is `hidden` in `src/app/contentPluginManifest.ts` and `src/app/moduleHiderIds.ts`; no route, nav item or card in this keeper build. Follow-up walk: `REFLOW-ZOOM-2-2026-12-23.md`. | Not measured; no claim. |
| Reports (`reports`) | 1280 x 900 | **Not run** on this page — module `reports` is `hidden` in `src/app/contentPluginManifest.ts` and `src/app/moduleHiderIds.ts`; no route, nav item or card in this keeper build. Follow-up walk: `REFLOW-ZOOM-2-2026-12-23.md`. | Not measured; no claim. |
| Reports (`reports`) | 390 x 844 | **Not run** on this page — module `reports` is `hidden` in `src/app/contentPluginManifest.ts` and `src/app/moduleHiderIds.ts`; no route, nav item or card in this keeper build. Follow-up walk: `REFLOW-ZOOM-2-2026-12-23.md`. | Not measured; no claim. |
| Personal Journal (`journal`) | 1280 x 900 | **Not run** on this page — module `journal` is `hidden` in `src/app/contentPluginManifest.ts` and `src/app/moduleHiderIds.ts`; no route, nav item or card in this keeper build. Follow-up walk: `REFLOW-ZOOM-2-2026-12-23.md`. | Not measured; no claim. |
| Personal Journal (`journal`) | 390 x 844 | **Not run** on this page — module `journal` is `hidden` in `src/app/contentPluginManifest.ts` and `src/app/moduleHiderIds.ts`; no route, nav item or card in this keeper build. Follow-up walk: `REFLOW-ZOOM-2-2026-12-23.md`. | Not measured; no claim. |
| Judge's Notebook (`judge`) | 1280 x 900 | **Not run** on this page — module `judge` is `hidden` in `src/app/contentPluginManifest.ts` and `src/app/moduleHiderIds.ts`; no route, nav item or card in this keeper build. Follow-up walk: `REFLOW-ZOOM-2-2026-12-23.md`. | Not measured; no claim. |
| Judge's Notebook (`judge`) | 390 x 844 | **Not run** on this page — module `judge` is `hidden` in `src/app/contentPluginManifest.ts` and `src/app/moduleHiderIds.ts`; no route, nav item or card in this keeper build. Follow-up walk: `REFLOW-ZOOM-2-2026-12-23.md`. | Not measured; no claim. |
| Admin (`admin`) | 1280 x 900 | **Not run** on this page — `MODULE_STATUS.admin` resolves `hidden` in this keeper build (`src/app/moduleHiderIds.ts`); no Admin route, card or shortcut. Follow-up walk: `REFLOW-ZOOM-2-2026-12-23.md`. | Not measured; no claim. |
| Admin (`admin`) | 390 x 844 | **Not run** on this page — `MODULE_STATUS.admin` resolves `hidden` in this keeper build (`src/app/moduleHiderIds.ts`); no Admin route, card or shortcut. Follow-up walk: `REFLOW-ZOOM-2-2026-12-23.md`. | Not measured; no claim. |
| Prompts Directory (`prompts`) | 1280 x 900 | **Not run** on this page — this module follows `admin` through `MODULE_OWNERS` (`src/app/moduleHiderIds.ts`); `admin` is hidden in this keeper build, so the route is not shipped. Follow-up walk: `REFLOW-ZOOM-2-2026-12-23.md`. | Not measured; no claim. |
| Prompts Directory (`prompts`) | 390 x 844 | **Not run** on this page — this module follows `admin` through `MODULE_OWNERS` (`src/app/moduleHiderIds.ts`); `admin` is hidden in this keeper build, so the route is not shipped. Follow-up walk: `REFLOW-ZOOM-2-2026-12-23.md`. | Not measured; no claim. |
| Suggestions Backlog (`suggestions`) | 1280 x 900 | **Not run** on this page — this module follows `admin` through `MODULE_OWNERS` (`src/app/moduleHiderIds.ts`); `admin` is hidden in this keeper build, so the route is not shipped. Follow-up walk: `REFLOW-ZOOM-2-2026-12-23.md`. | Not measured; no claim. |
| Suggestions Backlog (`suggestions`) | 390 x 844 | **Not run** on this page — this module follows `admin` through `MODULE_OWNERS` (`src/app/moduleHiderIds.ts`); `admin` is hidden in this keeper build, so the route is not shipped. Follow-up walk: `REFLOW-ZOOM-2-2026-12-23.md`. | Not measured; no claim. |
| Hide Module Helper (`hider-helper`) | 1280 x 900 | **Not run** on this page — this module follows `admin` through `MODULE_OWNERS` (`src/app/moduleHiderIds.ts`); `admin` is hidden in this keeper build, so the route is not shipped. Follow-up walk: `REFLOW-ZOOM-2-2026-12-23.md`. | Not measured; no claim. |
| Hide Module Helper (`hider-helper`) | 390 x 844 | **Not run** on this page — this module follows `admin` through `MODULE_OWNERS` (`src/app/moduleHiderIds.ts`); `admin` is hidden in this keeper build, so the route is not shipped. Follow-up walk: `REFLOW-ZOOM-2-2026-12-23.md`. | Not measured; no claim. |
| Workflows (`workflows`) | 1280 x 900 | **Not run** on this page — this module follows `admin` through `MODULE_OWNERS` (`src/app/moduleHiderIds.ts`); `admin` is hidden in this keeper build, so the route is not shipped. Follow-up walk: `REFLOW-ZOOM-2-2026-12-23.md`. | Not measured; no claim. |
| Workflows (`workflows`) | 390 x 844 | **Not run** on this page — this module follows `admin` through `MODULE_OWNERS` (`src/app/moduleHiderIds.ts`); `admin` is hidden in this keeper build, so the route is not shipped. Follow-up walk: `REFLOW-ZOOM-2-2026-12-23.md`. | Not measured; no claim. |

### Worst screen

**Import/Export at 390 x 844, 400%.** It has the most damage: **7 clipped controls**. Five Backup Copy actions (Download, Restore and Delete for the monthly copy; Restore and Delete for the fallback IndexedDB copy) are clipped to a **17 px strip at x 33–65** inside an `overflow-hidden` list wrapper, so their labels and most of each button are gone. The `Default Species (Pick from list or type custom)` input collapses to **14 px wide with 0 px content width**, and `Open species list` sits 5 px past the 98 px viewport. The page body does not scroll sideways, so no scrollbar tells the keeper that controls are hidden.

Runner-up: **Pedigree** — after the restored canvas, 11 clipped controls at 390 x 844 / 200% and 400%, 10 at 1280 x 900 / 400%, and 8 Gen-4 branch expand buttons plus the `Link missing Doe for slot 1-2` overlap with bottom-nav `Herd` at 1280 x 900 / 200%. The clipped controls are inside `.pedigree-pinch-viewport` and reachable by scrolling the canvas, so this is less severe than Import/Export's clipped strip.

### What the keeper loses, by screen

- **Pedigree:** at 1280 x 900 / 200%, the 8 Gen-4 expand buttons are cut off right and need a sideways canvas scroll, the `+ Link` button and mobile bottom-nav `Herd` item overlap, and `Fit` leaves 8 px overflow. At 390 x 844 / 200%, 11 controls start off the 169 px canvas scrollport (`Reflow Buck` 2 px, 2 Link, 8 branch buttons) and `Fit` leaves 95 px overflow. At 1280 x 900 / 400%, 10 controls start off the 294 px scrollport (2 Link, 8 branch buttons). At 390 x 844 / 400%, 11 controls start off the 72 px scrollport (`Reflow Buck` 50 px cut, 2 Link, 8 branch buttons) and `Fit` leaves 192 px overflow. All canvas controls are reachable by panning.
- **Bench Mode, 390 x 844 / 400%:** the `Custom (1–9)` score input starts 27 px off the right edge and is clipped away.
- **Breeding Record, 390 x 844 / 400%:** the ledger filter input loses its right edge and clear control; `Record births / counts` overlaps the bottom-nav `Pedigree` button.
- **Import/Export, 390 x 844 / 400%:** Backup Copy Download/Restore/Delete actions are cut to a narrow strip, the Default Species input has no typing width, and the species-list button loses its right edge.
- **Every other reached screen and zoom step:** no clipped control, no overlap, no page-body horizontal scroll and no unreachable control was measured. This is a pass only for the default route state measured, at the geometry stated.

## PART 2 — FOR AI / DEVELOPERS

### Reading summary

| Geometry (window / zoom) | CSS viewport | Readings (Getting Started steps 1–3 + 11 routes) | Screens with clipped controls or overlaps | Page-body horizontal scroll |
| --- | --- | ---: | --- | ---: |
| 1280 x 900 / 200% | 640 x 450 | 14 | Pedigree (8 clipped, 1 overlap) | 0 |
| 1280 x 900 / 400% | 320 x 225 | 14 | Pedigree (10 clipped) | 0 |
| 390 x 844 / 200% | 195 x 422 | 14 | Pedigree (11 clipped) | 0 |
| 390 x 844 / 400% | 98 x 211 | 14 | Pedigree (11 clipped), Bench Mode (1), Breeding Record (1 + 1 overlap), Import/Export (7) | 0 |

- **Pedigree clipped coordinates:** the eight 1280 x 900 / 200% buttons are the four Gen-4 branch toggles per line (Sire Line and Dam Line, Great-Grandsire and Great-Granddam); `aria-label` is rendered at `src/components/pedigree/PedigreeCanvas.tsx:417` (button at `:398`). The clipping wrapper is `div.bg-[var(--workspace-surface)].border.border-[var(--workspace-border)]` at x 24–616; the scroll ancestor is `div.pedigree-pinch-viewport` with `scrollWidth 1082`, `clientWidth 590`, `scrollLeft 0`. The overlap is `src/components/pedigree/PedigreeCanvas.tsx:375` (button at `:362`) with `src/components/MobileBottomNav.tsx:20,54` (x 426–477 / y 1511.9–1541.9 against x 426.7–640 / y 1522.9–1557.5; 50.3 × 19 px = 956 px², 62.5% of the Link button). At these zoom widths the canvas opens at 100%: 390 x 844 / 200% chart 169 px wide, `scrollLeft` 43, 11 clipped (subject name at `PedigreeCanvas.tsx:193`, 2 Link at `:375`, 8 branch at `:417`); 1280 x 900 / 400% chart 294 px wide, `scrollLeft` 0, 10 clipped (2 Link, 8 branch); 390 x 844 / 400% chart 72 px wide, `scrollLeft` 91, 11 clipped (subject name at `:193` with 50 px cut, 2 Link, 8 branch). All are inside `.pedigree-pinch-viewport` and reachable by panning. `Fit` (`src/components/pedigree/usePedigreeScreenBindings.tsx:937,940`, 240 px width floor) leaves `scrollWidth`/`clientWidth` 598/590 at 1280 x 900 / 200%, 264/169 at 390 x 844 / 200%, and 264/72 at 390 x 844 / 400%; it fits at 1280 x 900 / 400% (294/294).
- **Bench Mode clipped coordinates:** `Custom (1–9)` input is rendered at `src/components/BenchScreen.tsx:1088,1091`; rect x 125–147, clipped by the root `min-h-dvh overflow-x-clip` at x 0–98.
- **Breeding Record clipped coordinates:** `Filter breeding ledger` is at `src/components/breeding/BreedingLedgerSection.tsx:99`; rect x 37–103, clipped by the root `overflow-x-clip` at x 0–98. `Record births / counts` is at `src/components/breeding/BreedingLedgerSection.tsx:338`; it overlaps `Pedigree` at `src/components/MobileBottomNav.tsx:22,54` by ~720 px² (y 4370–4662 against 4350–4394).
- **Import/Export clipped coordinates:** the five Backup Copy buttons are at `src/components/UnifiedBackupVaultPanel.tsx:516,524,544,618,638`; all are inside a `divide-y ... overflow-hidden` wrapper whose visible strip is x 33–65 (no scroll ancestor). `Default Species (Pick from list or type custom)` is at `src/components/external-importer/PlatformSpeciesSelector.tsx:90,94` (x 37–51, 14 px wide, content client width 0); `Open species list` is at `src/components/external-importer/PlatformSpeciesSelector.tsx:166` (x 59–103 against 98 px).
- **Hidden screens:** the 16 hidden routes were not measured and are not passes. For the 11 route content modules, `defaultStatus: 'hidden'` is in `src/app/contentPluginManifest.ts` and `src/app/moduleHiderIds.ts` spreads that manifest into `MODULE_STATUS` (`growth`, `genetics`, `shows`, `e-legs`, `calendar`, `feed`, `economics`, `crm`, `reports`, `journal`, `judge`). `Admin` is hidden through `MODULE_STATUS.admin` in this keeper build. `Prompts Directory`, `Suggestions Backlog`, `Hide Module Helper` and `Workflows` follow `admin` through `MODULE_OWNERS` in `src/app/moduleHiderIds.ts`, so their own `active` status does not open their route while `admin` is hidden.
- **No page-body horizontal scroll:** every reading had `document.documentElement.scrollWidth` equal to `clientWidth` (and body scroll width no larger) at all four geometries; the app's `overflow-x-clip` root hides overflow rather than scrolling it, which is why clipped controls can exist without a page scrollbar.

### Changed-file map (all 520 changed paths, as recorded by `git log` at `f80b47111`)

The fenced history list below maps every changed path under `src/components/` and `src/features/` to its screen by the one-line rule above. `Shell (all screens)` paths are mounted on every screen; `Print preview overlay` paths map to the route screens that open the shared preview. Shared files appear under each screen that mounts them. Paths are frozen at the scan base; files later moved into `packages/engine` are shown where git recorded them.

```text
Getting Started (8 files):
  src/components/DeviceCapabilityCard.tsx
  src/components/GettingStartedScreen.tsx
  src/components/WelcomeBackPanel.tsx
  src/components/__tests__/DeviceCapabilityCard.test.tsx
  src/components/__tests__/componentsScreenResiduals.test.tsx
  src/components/__tests__/gettingStarted.render.test.tsx
  src/components/__tests__/homeBannerCalm.render.test.tsx
  src/components/__tests__/welcomeBack.render.test.tsx

All Species (11 files):
  src/components/HomeSpeciesScreen.tsx
  src/components/SampleDataNotice.tsx
  src/components/SampleDataNudges.tsx
  src/components/__tests__/componentsBindingResiduals.test.tsx
  src/components/__tests__/componentsScreenPanelsResiduals.test.tsx
  src/components/__tests__/homeBannerCalm.render.test.tsx
  src/components/__tests__/homeSpeciesScreenFlows.render.test.tsx
  src/components/__tests__/photoHomeMigration.render.test.tsx
  src/components/__tests__/sampleDataNudges.render.test.tsx
  src/components/__tests__/sampleParentReminder.render.test.tsx
  src/components/routes/home.tsx

Species Hub (44 files):
  src/components/FacilityPenBoard.tsx
  src/components/SchedulerGantt.tsx
  src/components/SpeciesDashboardScreen.tsx
  src/components/SpeciesHubBlocks.tsx
  src/components/SpeciesMigrationModal.tsx
  src/components/__tests__/cagesHiddenModule.render.test.tsx
  src/components/__tests__/componentsBindingBacklogResiduals.test.tsx
  src/components/__tests__/componentsModalBacklogResiduals.test.tsx
  src/components/__tests__/componentsScreenPanelsResiduals.test.tsx
  src/components/__tests__/componentsScreenResiduals.test.tsx
  src/components/__tests__/facilityPenBoardFlows.render.test.tsx
  src/components/__tests__/moduleGating.render.test.tsx
  src/components/__tests__/moduleSeams.render.test.tsx
  src/components/__tests__/pairingEditFlow.render.test.tsx
  src/components/__tests__/photoHomeMigration.render.test.tsx
  src/components/__tests__/schedulerGantt.render.test.tsx
  src/components/__tests__/schedulerGanttResiduals.render.test.tsx
  src/components/__tests__/screensSmoke.render.test.tsx
  src/components/__tests__/speciesDashboardCageAndShow.render.test.tsx
  src/components/__tests__/speciesDashboardHub.render.test.tsx
  src/components/__tests__/speciesDashboardResiduals.render.test.tsx
  src/components/__tests__/speciesDashboardScreenFlows.render.test.tsx
  src/components/__tests__/speciesPulseStrip.render.test.tsx
  src/components/__tests__/speciesTaskListPrintButton.render.test.tsx
  src/components/facility/FacilityPenAssignment.tsx
  src/components/facility/FacilityPenCard.tsx
  src/components/facility/FacilityPenEditDraft.tsx
  src/components/routes/dashboard.tsx
  src/components/speciesDashboard/CertificateLightbox.tsx
  src/components/speciesDashboard/NewTaskForm.tsx
  src/components/speciesDashboard/SpeciesBreedingsBlock.tsx
  src/components/speciesDashboard/SpeciesCagesList.tsx
  src/components/speciesDashboard/SpeciesDashboardOverlays.tsx
  src/components/speciesDashboard/SpeciesPulseStrip.tsx
  src/components/speciesDashboard/SpeciesShowEditorHeader.tsx
  src/components/speciesDashboard/SpeciesShowFieldsGrid.tsx
  src/components/speciesDashboard/SpeciesShowFooter.tsx
  src/components/speciesDashboard/SpeciesShowResultsEditor.tsx
  src/components/speciesDashboard/SpeciesShowsHeader.tsx
  src/components/speciesDashboard/SpeciesShowsList.tsx
  src/components/speciesDashboard/SpeciesTaskListPrintButton.tsx
  src/components/speciesDashboard/TaskCheckoffTray.tsx
  src/components/speciesDashboard/TaskRowChrome.tsx
  src/components/speciesDashboardStoreProps.ts

Herd (78 files):
  src/components/AnimalEditorModal.tsx
  src/components/AnimalPhotoGallery.tsx
  src/components/BreedPicker.tsx
  src/components/CarrierTraitCombobox.tsx
  src/components/ColdStoreModal.tsx
  src/components/HerdScreen.tsx
  src/components/SearchableParentPicker.tsx
  src/components/SpeciesMigrationModal.tsx
  src/components/WeightUnitSelect.tsx
  src/components/WoolHarvestPanel.tsx
  src/components/__tests__/adminQuickAdd.render.test.tsx
  src/components/__tests__/animalEditor.deep.render.test.tsx
  src/components/__tests__/animalEditor.render.test.tsx
  src/components/__tests__/animalEditorBlankBreed.render.test.tsx
  src/components/__tests__/animalEditorBreedDefault.render.test.tsx
  src/components/__tests__/animalEditorFocusOrder.render.test.tsx
  src/components/__tests__/animalEditorGeneticsSection.states.render.test.tsx
  src/components/__tests__/animalEditorModal.render.test.tsx
  src/components/__tests__/animalEditorModalRefusals.render.test.tsx
  src/components/__tests__/animalEditorSpeciesFields.render.test.tsx
  src/components/__tests__/animalPhotoGalleryBacklog.render.test.tsx
  src/components/__tests__/animalPhotoGalleryEdges.render.test.tsx
  src/components/__tests__/animalPhotoGalleryHydrationFailure.render.test.tsx
  src/components/__tests__/animalProfileView.render.test.tsx
  src/components/__tests__/breedPicker.test.tsx
  src/components/__tests__/breedPickerArms.render.test.tsx
  src/components/__tests__/breedPickerFocusOrder.test.tsx
  src/components/__tests__/cagesHiddenModule.render.test.tsx
  src/components/__tests__/componentsEditorAndModalResiduals.test.tsx
  src/components/__tests__/componentsModalBacklogResiduals.test.tsx
  src/components/__tests__/componentsScreenPanelsResiduals.test.tsx
  src/components/__tests__/crossbreedHidden.render.test.tsx
  src/components/__tests__/earNumberCollisionDialog.render.test.tsx
  src/components/__tests__/herdBulkActionBar.test.tsx
  src/components/__tests__/herdCarrierFilter.test.tsx
  src/components/__tests__/herdLightboxes.render.test.tsx
  src/components/__tests__/herdOverlays.render.test.tsx
  src/components/__tests__/herdPanels.render.test.tsx
  src/components/__tests__/herdRegistry.render.test.tsx
  src/components/__tests__/herdScreenBulkAndFilters.render.test.tsx
  src/components/__tests__/herdScreenModalsAndBatchPrint.render.test.tsx
  src/components/__tests__/herdScreenPrintAndColdStore.render.test.tsx
  src/components/__tests__/herdScreenResidualBranches.render.test.tsx
  src/components/__tests__/herdScreenResiduals.render.test.tsx
  src/components/__tests__/herdScreenStoreProps.test.ts
  src/components/__tests__/herdSelectors.test.ts
  src/components/__tests__/moduleGating.render.test.tsx
  src/components/__tests__/moduleSeams.render.test.tsx
  src/components/__tests__/parentPickerAndMemory.test.ts
  src/components/__tests__/parentPickerCases.render.test.tsx
  src/components/__tests__/photoHomeMigration.render.test.tsx
  src/components/__tests__/sampleParentReminder.render.test.tsx
  src/components/__tests__/screensSmoke.render.test.tsx
  src/components/__tests__/speciesAgeBounds.render.test.tsx
  src/components/__tests__/speciesPanels.render.test.tsx
  src/components/__tests__/support/herdStoreStub.ts
  src/components/__tests__/tierARecoveryAndEditor.render.test.tsx
  src/components/__tests__/weightFieldLayout.test.tsx
  src/components/__tests__/woolHarvestPanel.render.test.tsx
  src/components/__tests__/woolHiddenModule.render.test.tsx
  src/components/animalEditor/AnimalEditorOffloadPrompt.tsx
  src/components/animalEditor/AnimalEditorPhotoSection.tsx
  src/components/animalEditor/AnimalEditorSpeciesFields.tsx
  src/components/animalEditor/DeleteAnimalDialog.tsx
  src/components/animalEditor/EarNumberCollisionDialog.tsx
  src/components/animalEditor/useAnimalEditorForm.ts
  src/components/herd/AnimalEditorSections.tsx
  src/components/herd/AnimalProfileView.tsx
  src/components/herd/HerdBulkActionBar.tsx
  src/components/herd/HerdCareJournal.tsx
  src/components/herd/HerdLegLightbox.tsx
  src/components/herd/HerdListCard.tsx
  src/components/herd/HerdModalSuspenseBoundary.tsx
  src/components/herd/HerdOverlays.tsx
  src/components/herd/__tests__/keeperWalkFixes.test.ts
  src/components/herd/herdSelectors.ts
  src/components/herdScreenStoreProps.ts
  src/components/routes/herd.tsx

Bench Mode (14 files):
  src/components/BenchScreen.tsx
  src/components/BreedPicker.tsx
  src/components/WeightUnitSelect.tsx
  src/components/__tests__/benchQuickAddModal.render.test.tsx
  src/components/__tests__/benchScreenFlows.render.test.tsx
  src/components/__tests__/breedPicker.test.tsx
  src/components/__tests__/breedPickerArms.render.test.tsx
  src/components/__tests__/breedPickerFocusOrder.test.tsx
  src/components/__tests__/cagesHiddenModule.render.test.tsx
  src/components/__tests__/componentsScreenResiduals.test.tsx
  src/components/__tests__/reportsJournalBench.render.test.tsx
  src/components/__tests__/sampleParentReminder.render.test.tsx
  src/components/bench/BenchQuickAddModal.tsx
  src/components/routes/bench.tsx

Breeding Record (40 files):
  src/components/BreedingCalendarPanel.tsx
  src/components/BreedingScreen.tsx
  src/components/CoatExplorerSandbox.tsx
  src/components/FounderAndHeritabilityPanel.tsx
  src/components/PairingComparisonMatrix.tsx
  src/components/SearchableParentPicker.tsx
  src/components/WeightUnitSelect.tsx
  src/components/__tests__/breedingCalendarPanelFlows.render.test.tsx
  src/components/__tests__/breedingDateValidation.test.ts
  src/components/__tests__/breedingScreen.deep.render.test.tsx
  src/components/__tests__/breedingScreenResiduals.render.test.tsx
  src/components/__tests__/componentsBindingBacklogResiduals.test.tsx
  src/components/__tests__/componentsBindingResiduals.test.tsx
  src/components/__tests__/componentsEditorAndModalResiduals.test.tsx
  src/components/__tests__/componentsModalBacklogResiduals.test.tsx
  src/components/__tests__/componentsScreenPanelsResiduals.test.tsx
  src/components/__tests__/pairingEditFlow.render.test.tsx
  src/components/__tests__/parentPickerAndMemory.test.ts
  src/components/__tests__/parentPickerCases.render.test.tsx
  src/components/__tests__/saveFailureNotice.breedingTasks.render.test.tsx
  src/components/__tests__/screensSmoke.render.test.tsx
  src/components/__tests__/speciesPanels.render.test.tsx
  src/components/__tests__/weatherDrawer.render.test.tsx
  src/components/breeding/BreedingCalendarModal.tsx
  src/components/breeding/BreedingLabsPanels.tsx
  src/components/breeding/BreedingLedgerSection.tsx
  src/components/breeding/BreedingTickSheetPrintButton.tsx
  src/components/breeding/GrowthSurvivalPanels.tsx
  src/components/breeding/KindlingCsvImportCard.tsx
  src/components/breeding/LitterOutcomeModal.tsx
  src/components/breeding/PairingLoggerSection.tsx
  src/components/breeding/__tests__/kindlingCsvImportCard.render.test.tsx
  src/components/breeding/__tests__/kindlingCsvImportCard.test.ts
  src/components/breeding/useBreedingBindings.tsx
  src/components/routes/breeding.tsx
  src/features/ics-calendar/__tests__/icsLineFolding.test.ts
  src/features/ics-calendar/__tests__/icsReader.test.ts
  src/features/ics-calendar/icsBuilder.ts
  src/features/ics-calendar/icsReader.ts
  src/features/ics-calendar/index.ts

Pedigree (23 files):
  src/components/FounderAndHeritabilityPanel.tsx
  src/components/PedigreeScreen.tsx
  src/components/SearchableParentPicker.tsx
  src/components/__tests__/componentsBindingBacklogResiduals.test.tsx
  src/components/__tests__/componentsBindingResiduals.test.tsx
  src/components/__tests__/componentsEditorAndModalResiduals.test.tsx
  src/components/__tests__/componentsModalBacklogResiduals.test.tsx
  src/components/__tests__/parentPickerAndMemory.test.ts
  src/components/__tests__/parentPickerCases.render.test.tsx
  src/components/__tests__/pedigreeExplorer.render.test.tsx
  src/components/__tests__/pedigreeScreenModes.render.test.tsx
  src/components/__tests__/screensSmoke.render.test.tsx
  src/components/__tests__/speciesPanels.render.test.tsx
  src/components/pedigree/BlankTemplatePrintPreview.tsx
  src/components/pedigree/PedigreeCanvas.tsx
  src/components/pedigree/PedigreeControlsPanel.tsx
  src/components/pedigree/PedigreeEmptyState.tsx
  src/components/pedigree/PedigreeFounderAnalytics.tsx
  src/components/pedigree/PedigreeLinkParentDialog.tsx
  src/components/pedigree/PedigreeOffspringStrip.tsx
  src/components/pedigree/pedigreeTypes.ts
  src/components/pedigree/usePedigreeScreenBindings.tsx
  src/components/routes/pedigree.tsx

Memo Pad (4 files):
  src/components/SpeciesMemoScreen.tsx
  src/components/__tests__/speciesMemoScreenFlows.render.test.tsx
  src/components/__tests__/speciesPanels.render.test.tsx
  src/components/routes/memo.tsx

Tasks (9 files):
  src/components/TasksScreen.tsx
  src/components/__tests__/saveFailureNotice.breedingTasks.render.test.tsx
  src/components/__tests__/tasksScreen.render.test.tsx
  src/components/__tests__/tasksScreenPrintButton.render.test.tsx
  src/components/routes/tasks.tsx
  src/components/tasks/TasksPrintButton.tsx
  src/features/reminders/__tests__/reminderSchedule.test.ts
  src/features/reminders/index.ts
  src/features/reminders/reminderSchedule.ts

Import/Export (77 files):
  src/components/CalendarImportModal.tsx
  src/components/ColdStoreModal.tsx
  src/components/ExternalImporterPanel.tsx
  src/components/ImportExportHubScreen.tsx
  src/components/PedigreeOcrScannerPanel.tsx
  src/components/SampleDataNudges.tsx
  src/components/SyncConflictHarnessPanel.tsx
  src/components/UnifiedBackupVaultPanel.tsx
  src/components/__tests__/backupExportSurfaces.render.test.tsx
  src/components/__tests__/calendarImportHubApply.render.test.tsx
  src/components/__tests__/calendarImportMessy6.render.test.tsx
  src/components/__tests__/calendarImportModal.render.test.tsx
  src/components/__tests__/calendarImportModalArms.render.test.tsx
  src/components/__tests__/calendarImportWrite.test.ts
  src/components/__tests__/componentsBindingBacklogResiduals.test.tsx
  src/components/__tests__/componentsBindingResiduals.test.tsx
  src/components/__tests__/componentsModalBacklogResiduals.test.tsx
  src/components/__tests__/componentsScreenPanelsResiduals.test.tsx
  src/components/__tests__/evansXmlEntry.render.test.tsx
  src/components/__tests__/externalImporterHookResiduals.test.tsx
  src/components/__tests__/externalImporterPanel.deep.render.test.tsx
  src/components/__tests__/externalImporterPanel.render.test.tsx
  src/components/__tests__/externalImporterPanelDateWindow.render.test.tsx
  src/components/__tests__/hubBackupPanel.render.test.tsx
  src/components/__tests__/hubHeader.render.test.tsx
  src/components/__tests__/hubImportsPanel.states.render.test.tsx
  src/components/__tests__/hubPanelsAndActions.render.test.tsx
  src/components/__tests__/importCommitSectionCounts.test.tsx
  src/components/__tests__/importExportHubBackupRestore.render.test.tsx
  src/components/__tests__/importExportHubInspectionWords.render.test.tsx
  src/components/__tests__/importExportHubModes.render.test.tsx
  src/components/__tests__/importOutcomeMessages.test.tsx
  src/components/__tests__/importRestorePlainSentences.test.tsx
  src/components/__tests__/sampleDataNudges.render.test.tsx
  src/components/__tests__/sampleParentReminder.render.test.tsx
  src/components/__tests__/syncConflictHarnessPanel.render.test.tsx
  src/components/__tests__/tierARecoveryAndEditor.render.test.tsx
  src/components/__tests__/transferPreviewSentence.test.ts
  src/components/external-importer/ArchiveStagingSection.tsx
  src/components/external-importer/ExternalImporterHeader.tsx
  src/components/external-importer/ImportCommitSection.tsx
  src/components/external-importer/ImportMappingSection.tsx
  src/components/external-importer/ImportPreviewSection.tsx
  src/components/external-importer/ImportReviewSection.tsx
  src/components/external-importer/PlatformSpeciesSelector.tsx
  src/components/external-importer/externalImporterTypes.ts
  src/components/external-importer/ownHerdRosterExport.ts
  src/components/external-importer/useExternalImporterBindings.tsx
  src/components/hub/HubBackupPanel.tsx
  src/components/hub/HubHeader.tsx
  src/components/hub/HubImportsPanel.tsx
  src/components/hub/HubSyncPanel.tsx
  src/components/hub/PrintableReportsButton.tsx
  src/components/hub/TidyPanel.tsx
  src/components/hub/backupSentences.ts
  src/components/hub/transferPreviewSentence.ts
  src/components/hub/useHubBackupActions.ts
  src/components/hub/useHubImportActions.ts
  src/components/importExport/ExportersSection.tsx
  src/components/importExportHubStoreProps.ts
  src/components/routes/importExport.tsx
  src/features/backup-vault/index.ts
  src/features/backup-vault/portableVault.ts
  src/features/csv-exporter/csvExporter.ts
  src/features/csv-exporter/index.ts
  src/features/csv-exporter/types.ts
  src/features/csv-importer/__tests__/csvDateReading.test.ts
  src/features/csv-importer/__tests__/csvImportQuotingAndNumbers.test.ts
  src/features/csv-importer/__tests__/csvImporterArms.test.ts
  src/features/csv-importer/__tests__/csvNumericAndTruncation.test.ts
  src/features/csv-importer/csvImporter.ts
  src/features/csv-importer/csvParser.ts
  src/features/csv-importer/index.ts
  src/features/csv-importer/types.ts
  src/features/ocr-parser/__tests__/ocrTextPipelineArms.test.ts
  src/features/ocr-parser/index.ts
  src/features/ocr-parser/ocrTextPipeline.ts

Settings (53 files):
  src/components/AboutModal.tsx
  src/components/CalendarImportModal.tsx
  src/components/CalendarIntegrationModals.tsx
  src/components/CloudAppFolderSyncPanel.tsx
  src/components/DiagnosticsAndSupportPanel.tsx
  src/components/FactoryResetPanel.tsx
  src/components/SampleDataNotice.tsx
  src/components/SettingsAndSyncScreen.tsx
  src/components/SpeciesEditorModal.tsx
  src/components/__tests__/CloudAppFolderSyncPanel.test.tsx
  src/components/__tests__/aboutModal.render.test.tsx
  src/components/__tests__/backupExportSurfaces.render.test.tsx
  src/components/__tests__/calendarImportMessy6.render.test.tsx
  src/components/__tests__/calendarImportModal.render.test.tsx
  src/components/__tests__/calendarImportModalArms.render.test.tsx
  src/components/__tests__/calendarImportWrite.test.ts
  src/components/__tests__/componentsBindingBacklogResiduals.test.tsx
  src/components/__tests__/componentsBindingResiduals.test.tsx
  src/components/__tests__/componentsScreenPanelsResiduals.test.tsx
  src/components/__tests__/crossbreedHidden.render.test.tsx
  src/components/__tests__/desktopSandboxSection.render.test.tsx
  src/components/__tests__/desktopTauriInstallPrompts.render.test.tsx
  src/components/__tests__/diagnosticsAndSupportPanel.deep.render.test.tsx
  src/components/__tests__/factoryResetPanel.test.tsx
  src/components/__tests__/healthAndSettingsPanels.render.test.tsx
  src/components/__tests__/identitySection.render.test.tsx
  src/components/__tests__/moduleGating.render.test.tsx
  src/components/__tests__/sampleDataNudges.render.test.tsx
  src/components/__tests__/sampleParentReminder.render.test.tsx
  src/components/__tests__/saveFailureNotice.settingsPanels.render.test.tsx
  src/components/__tests__/settingsAndSyncScreenFlows.render.test.tsx
  src/components/__tests__/settingsEraseAllPosition.test.tsx
  src/components/__tests__/speciesEditorModal.deep.render.test.tsx
  src/components/__tests__/storageEstimateTruth.render.test.tsx
  src/components/diagnostics/DiagnosticsCacheRecoveryCard.tsx
  src/components/diagnostics/DiagnosticsDatabaseHealthCard.tsx
  src/components/diagnostics/DiagnosticsPhotoPrunerCard.tsx
  src/components/diagnostics/DiagnosticsSupportExportCard.tsx
  src/components/diagnostics/useDiagnosticsBindings.ts
  src/components/routes/settings.tsx
  src/components/settings-sync/AppearanceSection.tsx
  src/components/settings-sync/BackupInstallShortcutsSection.tsx
  src/components/settings-sync/CalendarSection.tsx
  src/components/settings-sync/DesktopSandboxSection.tsx
  src/components/settings-sync/IdentitySection.tsx
  src/components/settings-sync/SettingsOverviewPanel.tsx
  src/components/settings-sync/SpeciesStandardsSection.tsx
  src/components/settings-sync/StorageMemorySection.tsx
  src/components/settings-sync/settingsSyncTypes.tsx
  src/components/settings-sync/useSettingsSyncBindings.tsx
  src/components/settingsScreenStoreProps.ts
  src/features/google-calendar/googleCalendarTransport.ts
  src/features/google-calendar/index.ts

Development (23 files):
  src/components/BootLogPanel.tsx
  src/components/DevelopmentErrorBoundary.tsx
  src/components/DevelopmentScreen.tsx
  src/components/DiagnosticsAndSupportPanel.tsx
  src/components/__tests__/DevelopmentErrorBoundary.render.test.tsx
  src/components/__tests__/backupExportSurfaces.render.test.tsx
  src/components/__tests__/componentsScreenPanelsResiduals.test.tsx
  src/components/__tests__/developmentPanels.render.test.tsx
  src/components/__tests__/developmentScreen.deep.render.test.tsx
  src/components/__tests__/diagnosticsAndSupportPanel.deep.render.test.tsx
  src/components/__tests__/saveFailureNotice.settingsPanels.render.test.tsx
  src/components/__tests__/simulateErrorsPage.render.test.tsx
  src/components/development/CapabilityMatrix.tsx
  src/components/development/ConsoleWorkspaceTabs.tsx
  src/components/development/DestructiveResetLab.tsx
  src/components/development/DevelopmentHeader.tsx
  src/components/development/HostTelemetryStrip.tsx
  src/components/development/LogsSupportWorkspace.tsx
  src/components/development/MaintenanceWorkspace.tsx
  src/components/development/RuntimeSyncWorkspace.tsx
  src/components/development/StorageWorkspace.tsx
  src/components/routeViews/DevelopmentRouteView.tsx
  src/components/routes/development.tsx

Growth & Survival Lab (7 files):
  src/components/GrowthAndSurvivalLab.tsx
  src/components/WeightUnitSelect.tsx
  src/components/__tests__/breedingScreen.deep.render.test.tsx
  src/components/__tests__/growthAndSurvivalLab.deep.render.test.tsx
  src/components/__tests__/growthAndSurvivalLabResiduals.render.test.tsx
  src/components/__tests__/growthHiddenModule.render.test.tsx
  src/components/routes/growth.tsx

Genetics Lab (10 files):
  src/components/CoatExplorerSandbox.tsx
  src/components/FounderAndHeritabilityPanel.tsx
  src/components/PairingComparisonMatrix.tsx
  src/components/__tests__/componentsBindingResiduals.test.tsx
  src/components/__tests__/componentsEditorAndModalResiduals.test.tsx
  src/components/__tests__/componentsScreenPanelsResiduals.test.tsx
  src/components/__tests__/componentsScreenResiduals.test.tsx
  src/components/__tests__/geneticsScreen.render.test.tsx
  src/components/__tests__/speciesPanels.render.test.tsx
  src/components/routes/genetics.tsx

Shows & Events (4 files):
  src/components/ShowsScreen.tsx
  src/components/__tests__/judgeShowsTab.render.test.tsx
  src/components/__tests__/showsScreen.render.test.tsx
  src/components/routes/shows.tsx

E-Legs (5 files):
  src/components/ELegsScreen.tsx
  src/components/__tests__/componentsScreenResiduals.test.tsx
  src/components/__tests__/eLegsScreen.render.test.tsx
  src/components/__tests__/moduleSeams.render.test.tsx
  src/components/routes/e-legs.tsx

Calendar (8 files):
  src/components/CalendarScreen.tsx
  src/components/__tests__/calendarImportWrite.test.ts
  src/components/__tests__/calendarScreen.render.test.tsx
  src/components/__tests__/componentsScreenResiduals.test.tsx
  src/components/__tests__/monthGridLayout.render.test.tsx
  src/components/calendar/MonthGrid.tsx
  src/components/calendarImportWrite.ts
  src/components/routes/calendar.tsx

Feed Ledger (13 files):
  src/components/__tests__/componentsBindingResiduals.test.tsx
  src/components/__tests__/feedLedger.render.test.tsx
  src/components/__tests__/feedLedgerWorkflows.render.test.tsx
  src/components/__tests__/screensSmoke.render.test.tsx
  src/components/feed-ledger/FeedLedgerAllocationsTab.tsx
  src/components/feed-ledger/FeedLedgerBatchModal.tsx
  src/components/feed-ledger/FeedLedgerBiosecurityTab.tsx
  src/components/feed-ledger/FeedLedgerHeader.tsx
  src/components/feed-ledger/FeedLedgerInventoryTab.tsx
  src/components/feed-ledger/FeedLedgerTagPhotoLightbox.tsx
  src/components/feed-ledger/feedLedgerTypes.ts
  src/components/feed-ledger/useFeedLedgerBindings.tsx
  src/components/routes/feed.tsx

Economics (18 files):
  src/components/EconomicsLedgerScreen.tsx
  src/components/MileageTaxPanel.tsx
  src/components/WeightUnitSelect.tsx
  src/components/__tests__/componentsEditorAndModalResiduals.test.tsx
  src/components/__tests__/componentsScreenResiduals.test.tsx
  src/components/__tests__/economicsLedger.render.test.tsx
  src/components/__tests__/economicsYouthBooksLabel.test.ts
  src/components/__tests__/mileageTaxPanelWorkflows.render.test.tsx
  src/components/__tests__/screensSmoke.render.test.tsx
  src/components/__tests__/speciesPanels.render.test.tsx
  src/components/__tests__/support/economicsFixture.tsx
  src/components/economics/EconomicsHeaderBar.tsx
  src/components/economics/EconomicsModals.tsx
  src/components/economics/LedgerTab.tsx
  src/components/economics/ProcessingTab.tsx
  src/components/economics/ProjectsTab.tsx
  src/components/economics/ledgerDrafts.ts
  src/components/routes/economics.tsx

Client CRM (12 files):
  src/components/ClientCrmScreen.tsx
  src/components/__tests__/clientCrm.deep.render.test.tsx
  src/components/__tests__/clientCrmWorkflows.render.test.tsx
  src/components/client-crm/ClientsTab.tsx
  src/components/client-crm/CrmOptionList.tsx
  src/components/client-crm/ReservationFormDialog.tsx
  src/components/client-crm/ReservationsTab.tsx
  src/components/client-crm/WaitlistFormDialog.tsx
  src/components/client-crm/WaitlistTab.tsx
  src/components/client-crm/__tests__/crmOptionList.render.test.tsx
  src/components/client-crm/crmTypes.ts
  src/components/routes/crm.tsx

Reports (4 files):
  src/components/ReportsScreen.tsx
  src/components/__tests__/componentsScreenResiduals.test.tsx
  src/components/__tests__/reportsJournalBench.render.test.tsx
  src/components/routes/reports.tsx

Personal Journal (5 files):
  src/components/JournalScreen.tsx
  src/components/__tests__/componentsScreenResiduals.test.tsx
  src/components/__tests__/journalScreen.deep.render.test.tsx
  src/components/__tests__/reportsJournalBench.render.test.tsx
  src/components/routes/journal.tsx

Judge's Notebook (21 files):
  src/components/JudgeNotebookScreen.tsx
  src/components/__tests__/componentsModalBacklogResiduals.test.tsx
  src/components/__tests__/judgeAssignmentModal.render.test.tsx
  src/components/__tests__/judgeClubModal.render.test.tsx
  src/components/__tests__/judgeClubsTab.render.test.tsx
  src/components/__tests__/judgeContractsTab.render.test.tsx
  src/components/__tests__/judgeExpenseModal.render.test.tsx
  src/components/__tests__/judgeExpensesTab.render.test.tsx
  src/components/__tests__/judgeNotebookScreenFlows.render.test.tsx
  src/components/__tests__/judgePrintPreviews.render.test.tsx
  src/components/__tests__/screensSmoke.render.test.tsx
  src/components/judge/JudgeAssignmentModal.tsx
  src/components/judge/JudgeClubModal.tsx
  src/components/judge/JudgeClubsTab.tsx
  src/components/judge/JudgeExpenseModal.tsx
  src/components/judge/JudgeExpensesTab.tsx
  src/components/judge/JudgeHeader.tsx
  src/components/judge/JudgeModalNotesField.tsx
  src/components/judge/JudgeShowsTab.tsx
  src/components/judge/__tests__/judgeModalNotesField.render.test.tsx
  src/components/routes/judge.tsx

Admin (40 files):
  src/components/AdminBuildStamp.tsx
  src/components/AdminInstallerBuildsPage.tsx
  src/components/AdminQuickAddPanel.tsx
  src/components/AdminScreen.tsx
  src/components/EngineExtractionSection.tsx
  src/components/FactoryResetPanel.tsx
  src/components/HumanAttentionRegisterPage.tsx
  src/components/LostAndFoundPage.tsx
  src/components/ModuleMaintenanceSection.tsx
  src/components/ModuleOwnershipInventory.tsx
  src/components/ModuleReferenceScreen.tsx
  src/components/RunPage.tsx
  src/components/SimulateErrorsPage.tsx
  src/components/StorageStressPage.tsx
  src/components/TeamworkViewerPage.tsx
  src/components/__tests__/adminBackupNow.render.test.tsx
  src/components/__tests__/adminBuildStamp.render.test.tsx
  src/components/__tests__/adminBuildStamp.updateCheck.test.tsx
  src/components/__tests__/adminClusterIcons.test.ts
  src/components/__tests__/adminInstallerBuildsPage.render.test.tsx
  src/components/__tests__/adminInstallerBuildsQuickAddPack.test.tsx
  src/components/__tests__/adminQuickAdd.render.test.tsx
  src/components/__tests__/adminRescueBackupNow.render.test.tsx
  src/components/__tests__/adminRescueRestore.render.test.tsx
  src/components/__tests__/adminScreen.render.test.tsx
  src/components/__tests__/componentsScreenResiduals.test.tsx
  src/components/__tests__/engineExtractionSection.render.test.tsx
  src/components/__tests__/factoryResetPanel.test.tsx
  src/components/__tests__/humanAttentionRegisterPage.render.test.tsx
  src/components/__tests__/lostAndFoundPage.render.test.tsx
  src/components/__tests__/lostAndFoundPageRepoLog.render.test.tsx
  src/components/__tests__/moduleReferenceScreen.render.test.tsx
  src/components/__tests__/simulateErrorsPage.render.test.tsx
  src/components/__tests__/storageStressPage.confirm.test.tsx
  src/components/__tests__/storageStressPage.edge.test.tsx
  src/components/__tests__/storageStressPage.export.test.tsx
  src/components/__tests__/storageStressPage.markedCount.test.tsx
  src/components/__tests__/storageStressPage.refusals.test.tsx
  src/components/__tests__/storageStressPage.safety.test.tsx
  src/components/routes/admin.tsx

Prompts Directory (3 files):
  src/components/PromptsDirectoryScreen.tsx
  src/components/__tests__/promptsDirectoryScreenFlows.render.test.tsx
  src/components/routes/prompts.tsx

Suggestions Backlog (5 files):
  src/components/SuggestionsBacklogScreen.tsx
  src/components/__tests__/componentsScreenResiduals.test.tsx
  src/components/__tests__/suggestionsBacklogWorkflows.render.test.tsx
  src/components/__tests__/suggestionsIdeasPort.render.test.tsx
  src/components/routes/suggestions.tsx

Hide Module Helper (4 files):
  src/components/HideModuleHelperPage.tsx
  src/components/UiItemSwitchesSection.tsx
  src/components/__tests__/engineExtractionSection.render.test.tsx
  src/components/routes/hider-helper.tsx

Workflows (2 files):
  src/components/AdminWorkflowsScreen.tsx
  src/components/routes/workflows.tsx

Shell (all screens) (73 files):
  src/components/ActionNotice.tsx
  src/components/ActiveSpeciesSwitcher.tsx
  src/components/AsyncErrorToastHost.tsx
  src/components/CrashErrorBoundary.tsx
  src/components/DevBuildBanner.tsx
  src/components/DialogShell.tsx
  src/components/EmptyWorkspaceNotice.tsx
  src/components/HealthReferencePanel.tsx
  src/components/HelpDocumentationModal.tsx
  src/components/InstallTapNotice.tsx
  src/components/KeeperActionField.tsx
  src/components/MobileBottomNav.tsx
  src/components/ModuleBadgeInspector.tsx
  src/components/PWAInstallButton.tsx
  src/components/PrimaryNav.tsx
  src/components/PwaInstallBanner.tsx
  src/components/README.md
  src/components/ShellModals.tsx
  src/components/ShortcutsHelpDialog.tsx
  src/components/StorageWarningBanner.tsx
  src/components/WipedStorageRecoveryModal.tsx
  src/components/__tests__/HelpDocumentationModal.test.tsx
  src/components/__tests__/actionNotice.render.test.tsx
  src/components/__tests__/activeSpeciesSwitcher.render.test.tsx
  src/components/__tests__/backControl.render.test.tsx
  src/components/__tests__/cagesHiddenModule.render.test.tsx
  src/components/__tests__/coloredGenotypeDisplay.render.test.tsx
  src/components/__tests__/componentsEditorAndModalResiduals.test.tsx
  src/components/__tests__/componentsModalBacklogResiduals.test.tsx
  src/components/__tests__/componentsScreenPanelsResiduals.test.tsx
  src/components/__tests__/crashErrorBoundaryBundleFailure.render.test.tsx
  src/components/__tests__/crashErrorBoundarySupportSnapshot.render.test.tsx
  src/components/__tests__/desktopSandboxChooser.test.ts
  src/components/__tests__/desktopTargetSizes.test.ts
  src/components/__tests__/desktopTauriInstallPrompts.render.test.tsx
  src/components/__tests__/devBuildBanner.test.tsx
  src/components/__tests__/exporterModuleMap.test.ts
  src/components/__tests__/facilityPenCard.render.test.tsx
  src/components/__tests__/firstRunDeepLinks.render.test.tsx
  src/components/__tests__/healthAndSettingsPanels.render.test.tsx
  src/components/__tests__/healthReferencePanel.deep.render.test.tsx
  src/components/__tests__/hiddenModuleDoors.render.test.tsx
  src/components/__tests__/hubImportsPanel.render.test.tsx
  src/components/__tests__/importExportHubSqliteWords.render.test.tsx
  src/components/__tests__/importRestorePlainSentences.test.tsx
  src/components/__tests__/lostAndFoundPage.render.test.tsx
  src/components/__tests__/navBars.render.test.tsx
  src/components/__tests__/navigationLandmarks.test.tsx
  src/components/__tests__/offlineBanner.render.test.tsx
  src/components/__tests__/offlineHelperSentence.render.test.tsx
  src/components/__tests__/phoneTapAndContrastFix.test.tsx
  src/components/__tests__/processingTab.render.test.tsx
  src/components/__tests__/pwaInstallDialog.render.test.tsx
  src/components/__tests__/pwaInstallPort.render.test.tsx
  src/components/__tests__/restoreResultCard.render.test.tsx
  src/components/__tests__/routeErrorReport.render.test.tsx
  src/components/__tests__/routeHeading.test.tsx
  src/components/__tests__/routeTable.test.tsx
  src/components/__tests__/saveFailureNoticeLine.test.tsx
  src/components/__tests__/simulateErrorsPage.render.test.tsx
  src/components/__tests__/storageWarningBanner.render.test.tsx
  src/components/__tests__/tidyPanel.render.test.tsx
  src/components/__tests__/tierARecoveryAndEditor.render.test.tsx
  src/components/__tests__/wipedStorageRecoveryReport.render.test.tsx
  src/components/herd/__tests__/archivedCullKind.test.ts
  src/components/herd/__tests__/editorValidation.test.ts
  src/components/routes/index.tsx
  src/features/README.md
  src/features/backup-vault/__tests__/portableVaultCaps.test.ts
  src/features/featureModule.interface.ts
  src/features/index.ts
  src/features/viewport/index.ts
  src/features/viewport/zoomFocalPoint.ts

Print preview overlay (shared; opened from Herd, Pedigree, Breeding Record, Tasks, Species Hub, Import/Export, Economics, Reports, Personal Journal, Shows & Events, Client CRM and Judge's Notebook) (20 files):
  src/components/PdfPrintWarningDialog.tsx
  src/components/PrintPreviewModal.tsx
  src/components/__tests__/desktopPrintScript.test.ts
  src/components/__tests__/printPreview.controls.render.test.tsx
  src/components/__tests__/printPreviewCoverage.render.test.tsx
  src/components/__tests__/printPreviewFileActions.test.ts
  src/components/__tests__/printPreviewHelpers.test.ts
  src/components/__tests__/printPreviewModalRefusals.render.test.tsx
  src/components/__tests__/printPreviewModes.render.test.tsx
  src/components/__tests__/woolHiddenModule.render.test.tsx
  src/components/print-preview/PedigreeStylePanel.tsx
  src/components/print-preview/PreviewNotices.tsx
  src/components/print-preview/PreviewStage.tsx
  src/components/print-preview/PreviewToolbar.tsx
  src/components/printPreviewGestures.ts
  src/features/document-export/__tests__/htmlPrintPackageArms.test.ts
  src/features/document-export/__tests__/printPreviewHelpers.test.ts
  src/features/document-export/htmlPrintPackage.ts
  src/features/document-export/index.ts
  src/features/document-export/printStagePresenters.ts
```

### Checks

Required branch checks before landing: `npm run verify:live-docs`, `npm run verify:agent-doc-links`, `npm run check:doc-claims`, `npm run verify:wire`, `npm run verify:wire-index`. Results and landing timings are recorded in the wire entry and final report for this job.
