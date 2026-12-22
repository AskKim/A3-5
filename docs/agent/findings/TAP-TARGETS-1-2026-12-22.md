SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# TAP-TARGETS-1 — phone tap target measurement at 390 x 844 — 2026-12-22

**Order:** TAP-TARGETS-1
**Last-Edited Timestamp:** 2026-12-22
**Base:** `origin/main` `cd01cf687` from `AskKim/A3-5`, merged forward to `75f1c3707` (then `1dc79ca6`) before landing.
**Build walked:** local keeper build, `npm run build` (default base `/`), entry `assets/index-CvJ7EjPi.js`, `dist/build.json` commit `cd01cf68`, served on loopback from `dist/` in headless Chromium at 390 x 844 with touch on. The chat preview host was not used; the walk ran on the local build. After merging `origin/main` `75f1c3707` into the branch, the tree was rebuilt (`dist/build.json` commit `1dc79ca6`, entry `assets/index-BJXmvZQ9.js`) and the main screens were re-measured at 390 x 844 touch: the same state counts, 0 controls under 44 x 44.
**Screenshots:** `docs/agent/findings/tap-targets-1-2026-12-22/` — 9 screens at 390 x 844.
**Commits:** none. The walk found 0 controls under 44 x 44, so no CSS, row, test or landing for a fix was made. This findings page, its screenshots and README rows land in one docs landing.

## PART 1 — FOR HUMANS

### Counts at a glance

Every interactive control on the nine keeper phone screens measured at least 44 x 44 CSS px at 390 x 844 with touch on. No control was under 44 by 44 before the walk and none after it.

| Measure | Before | After |
| --- | --- | --- |
| Controls under 44 x 44 | 0 | 0 |
| Fixed rows | 0 | 0 |
| Owner notes from a layout trade-off | 0 | 0 |

### Per-screen count at 390 x 844 touch

| Screen | Route | Controls measured | Smallest box | Under 44 x 44 | Fixed or noted |
| --- | --- | --- | --- | --- | --- |
| Home | `/` | 29 | 44 x 44 | 0 | — |
| Herd list | `/herd/` | 41 | 44 x 44 | 0 | — |
| Animal page (Cinnamon Hollow Ember) | opened from `/herd/` | 23 | 44 x 44 | 0 | — |
| Tasks | `/tasks/` | 38 | 44 x 44 | 0 | — |
| Tasks, Add Task form and Edit form | `/tasks/` | 45 each | 44 x 44 | 0 | — |
| Breeding | `/breeding/` | 32 | 44 x 44 | 0 | — |
| Notes / Memo Pad, Rabbit scope | `/memo/` | 39 | 44 x 44 | 0 | — |
| Memo, All Species scope and Formatted View | `/memo/` | 38 each | 44 x 44 | 0 | — |
| Bench | `/bench/` | 53 | 44 x 44 | 0 | — |
| Settings, six sections closed | `/settings/` | 30 | 44 x 44 | 0 | — |
| Settings, Open All six sections | `/settings/` | 98 | 44 x 44 | 0 | — |

“Notes” and “Memo” are the same keeper screen: the Memo Pad route `/memo/`. Both scopes, Rabbit and All Species, and both Write and Formatted View were measured. Home's species memo reminder buttons (Open Memo Pad, Open All species Memo Pad, Close Rabbit memo reminder) were included on the Home screen.

![Home at 390 x 844](tap-targets-1-2026-12-22/01-home-390.webp)
![Herd list at 390 x 844](tap-targets-1-2026-12-22/02-herd-390.webp)
![Animal page at 390 x 844](tap-targets-1-2026-12-22/03-animal-390.webp)
![Tasks at 390 x 844](tap-targets-1-2026-12-22/04-tasks-390.webp)
![Breeding at 390 x 844](tap-targets-1-2026-12-22/05-breeding-390.webp)
![Memo Pad, Rabbit scope, at 390 x 844](tap-targets-1-2026-12-22/06-memo-rabbit-390.webp)
![Memo Pad, All Species scope, at 390 x 844](tap-targets-1-2026-12-22/07-memo-all-species-390.webp)
![Bench at 390 x 844](tap-targets-1-2026-12-22/08-bench-390.webp)
![Settings with all six sections open at 390 x 844](tap-targets-1-2026-12-22/09-settings-open-all-390.webp)

### Every control under 44 x 44

| # | Screen | Control | Measured box (w x h) | Fixed or noted |
| --- | --- | --- | --- | --- |
| — | All nine screens and 20 extra open states | None | — | — |

The smallest measured control box in every state was 44 x 44 CSS px. Checkboxes and radio buttons were measured through their wrapping or `for`-linked label, which is the real tap target; for example, the Herd select-all checkbox had a 13 x 13 px dot inside a 141 x 44 px label, and the animal record checkbox rows were 44 x 44 px or wider.

### Extra open states checked at 390 x 844 touch

Beyond the landing state of each screen, the main forms and dialogs reached from those screens were opened and measured. None had a control under 44 x 44, and page width stayed 390 px with no sideways scroll.

| Open state | Controls measured | Under 44 x 44 |
| --- | --- | --- |
| Memo Pad, All Species scope | 38 | 0 |
| Memo Pad, Formatted View | 38 | 0 |
| Herd, Add Rabbit dialog | 43 | 0 |
| Animal page, Edit dialog | 49 | 0 |
| Animal page, Log weight or care dialog | 31 | 0 |
| Animal page, Move to Archived confirm | 32 | 0 |
| Animal page, Birth Certificate dialog | 43 | 0 |
| Animal page, Print or save PDF dialog | 42 | 0 |
| Animal page, Start a breeding dialog | 33 | 0 |
| Tasks, Edit form | 45 | 0 |
| Breeding, Or type a new name fields | 32 | 0 |
| Breeding, Record births / counts dialog | 46 | 0 |
| Bench, Add Rabbit dialog | 64 | 0 |
| Bench, Open Profile | 25 | 0 |
| Bench, Pedigree / Print dialog | 45 | 0 |
| Settings, Open All six sections | 98 | 0 |
| Settings, extra browser-paths row | 98 | 0 |
| Home, Details disclosure | 30 | 0 |
| Home, Remove sample data | 30 | 0 |
| Dashboard (Rabbit hub) | 39 | 0 |

### Owner notes

- **No layout trade-off was needed.** No touch target on these screens was under 44 x 44, so nothing was enlarged and nothing was left for a later design call.
- **FYI only, not changed: pointer-fine devices at 390 px.** The 44 px floor is the shared touch rule in `src/index.css` at `@media (hover: none)`. When the same 390 px width is opened with a mouse or pointer-fine setting (`hover: hover`), controls fall back to their smaller desktop sizes: Home 18 controls under 44, Herd 19, Tasks 29, Breeding 13, Memo 29, Bench 10, Settings 13 collapsed and 62 open, Animal 5, Tasks Add form 36. Raising those would change layout, and the keeper phone uses touch, so this walk left them alone. If a keeper phone is used with a Bluetooth mouse or stylus, that is a separate decision.

### What this walk did not check

- **Preview host.** The preview host was not opened; the walk ran on the local keeper build served from `dist/` on loopback.
- **Hidden modules.** Reports, Shows, Calendar, Journal, Growth, Genetics and the other modules hidden in the keeper build were not shown.
- **Non-keeper shells.** The Android WebView wrapper and Apple/desktop shells were not run.
- **Screen reader and real finger on hardware.** Box sizes were measured in Chromium with touch emulation at 390 x 844; no physical phone was used.
- **Very high zoom.** 200% and 400% zoom reflow on these screens is covered by the separate zoom pages, not this size walk.

## PART 2 — FOR AI / DEVELOPERS

### Method

- **Build:** `npm ci`, `git submodule update --init --recursive`, `npm run build` (default base `/`). `dist/build.json` recorded entry `assets/index-CvJ7EjPi.js`, commit `cd01cf68`, built `2026-12-22T12:06:45.648Z`. `dist/` was served over loopback by a small static server with `index.html` fallback for routes.
- **Browser:** Playwright headless Chromium `chromium-1255` shell, context `{ viewport: 390 x 844, screen: 390 x 844, deviceScaleFactor: 2, isMobile: true, hasTouch: true, locale: 'en-US' }`. The page reported `matchMedia('(hover: none)').matches === true` and `matchMedia('(pointer: coarse)').matches === true`.
- **Workspace:** fresh profile, Getting Started completed through step 3 with `Explore with a sample herd` and `Finish setup`, Rabbit sample workspace loaded.
- **Controls collected:** `button, a[href], input, select, textarea, summary, [role="button"], [role="tab"], [role="option"], [role="menuitem"], [role="checkbox"], [role="switch"], [role="radio"]`, skipping `input[type="hidden"]`. A control was visible when `display`, `visibility` and `opacity` allowed it, it was not inside `[hidden]`, `.sr-only` or `[aria-hidden="true"]`, it was not inside a closed `<details>` except its `<summary>`, and its box was at least 2 x 2 px. Box sizes are `getBoundingClientRect()` values in CSS px.
- **Checkbox and radio target:** the measured box is the wrapping `<label>` or the `label[for]` target when one is visible; the dot's own box is recorded separately (for example 13 x 13 px inside a 141 x 44 px Herd select-all label).
- **Small rule:** `width < 43.95 || height < 43.95` CSS px. Every measured box was 44 CSS px or larger on both sides.
- **Extended audit:** a second pass also selected `label`, `a:not([href])`, `[tabindex]:not([tabindex="-1"])`, `[contenteditable="true"]`, `[role="link"]`, `[role="combobox"]` and `[aria-haspopup]` across Home, Herd, Tasks, Breeding, Memo, Bench, Settings (open and closed), Dashboard, Pedigree, Import/Export and the animal page. It found 0 non-label controls under 44 and only ordinary field captions (`label[for]`, 16–17 px tall) attached to 44 px inputs; those captions are not controls in the requested list and were not enlarged.
- **Console:** 0 console errors and 0 page errors across the run.

### Why the count is zero

`src/index.css:298-335` carries the shared touch floor: under `@media (hover: none)`, `button[class]`, `[role='button'][class]`, `[role='tab'][class]`, `[role='option'][class]`, `[role='menuitem'][class]`, `summary[class]`, `a[href][class]`, `input`, `select`, `textarea` and checkbox labels all get `min-height: 44px; min-width: 44px` unlayered, so they beat the smaller `min-h-[...]` utilities. This floor landed on 2026-12-18 (`61e4b7425`) and later print-dialog follow-ups closed the remaining dialog controls. This walk confirms the result on the current keeper build at 390 x 844 with touch on.

### Checks

- `npx tsc --noEmit` PASS.
- `npm run build` PASS, keeper precache 126 entries / 4,634.01 KiB, entry `assets/index-CvJ7EjPi.js`; after merging `origin/main` `75f1c3707` the rebuild PASSed with 126 entries / 4,634.91 KiB, entry `assets/index-BJXmvZQ9.js`, and the 390 x 844 touch re-measure still showed 0 controls under 44 x 44 on Home, Herd, animal, Tasks (and its Add form), Breeding, Memo, Bench, Settings (closed and Open All).
- `npm run preflight:lint` PASS; `node prompts/preflight/uni/scripts/gen-preflight.mjs --check` PASS (31 steps); `npm run verify:landing-tree` PASS.
- `npm run verify:gates` PASS (see landing note).
- `node prompts/preflight/uni/scripts/gen-preflight.mjs --check` PASS.
- `npm run verify:landing-tree` PASS.
- Browser measurements before and after: same keeper build, 0 controls under 44 x 44 in every measured state; no CSS or source change was made, so the after measurement is the same build.
- No file in `src/`, `scripts/`, `public/`, `package*.json`, `vite.config.ts` or `tsconfig*.json` changed. No prompt, budget, ceiling, deploy, `AskKim/Pedigree` or register file was touched.
