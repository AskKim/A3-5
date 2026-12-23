SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# FIRST-RUN-WALK-1 — First-run setup wizard keeper walk at 390 × 844 and 1280 × 900 — 2026-12-22

**Last-Edited Timestamp:** 2026-12-22
**Job:** `FIRST-RUN-WALK-1`, a keeper walk of the first run on `AskKim/A3-5` current `main` at 390 × 844 touch and 1280 × 900. The keeper installs the app for the first time, goes through the setup wizard as a keeper would (name, rabbitry, species), lands on the first screen, checks the install prompt, closes the tab, reopens, and checks the app remembers the keeper.
**Base:** `origin/main` `437348fce` (the checkout carried its auto-claim commit `e0de835ac` on top).
**Keeper build walked:** `npm run build` with `DEV_PAGES_REPO` unset (base `/`, no preview identity). `dist/build.json`: `commit e0de835a`, `entry assets/index-o4dFj3n3.js`, `appVersion 0.1.0-alpha.4`, `builtAt 2026-12-22T10:59:50.884Z`, `dev false`. Served from `/tmp/serve` on `http://127.0.0.1:3000/` with `python3 -m http.server --bind 0.0.0.0`, and driven in headless Chromium from a fresh profile (new browser context, no storage) at 390 × 844 (Android Phone UA, touch, DPR 2) and 1280 × 900 (desktop, DPR 1). The page answered 200 and its entry script matched `node scripts/check-bundle-hash.mjs` (`assets/index-o4dFj3n3.js sha256 60cf20b45d5f`).
**After-fix keeper build:** the same `npm run build` on fix commit `10257b55c` (entry `assets/index-gqp9TaMQ.js`, precache 126 entries / 4631.24 KiB). Step 1 was re-checked at 390 and 1280; the full wizard, reopen and console checks were re-run at both sizes on that build.
**Screenshots:** `docs/agent/findings/first-run-walk-1-2026-12-22/` (before from the base build `e0de835ac`, after from `10257b55c`).
**Commits:** fix 1 `10257b55c`, landed in merge `4137ccfd2`; this findings page, screenshots, README rows and wire entry in a later docs landing.

## Before and after at a glance

| # | Before (base `e0de835ac`) | After (`10257b55c` keeper build) |
| --- | --- | --- |
| 1 | ![First-run step 1 with a sage focus box around the title at 390](first-run-walk-1-2026-12-22/390-01-step1-before.webp) | ![First-run step 1 without the focus box at 390](first-run-walk-1-2026-12-22/390-01-step1-after.webp) |
| 1 | ![First-run step 1 with a sage focus box around the title at 1280](first-run-walk-1-2026-12-22/1280-01-step1-before.webp) | ![First-run step 1 without the focus box at 1280](first-run-walk-1-2026-12-22/1280-01-step1-after.webp) |

## PART 1 — FOR HUMANS

### Findings

| # | Finding | 390 / 1280 | Evidence | Status |
| --- | --- | --- | --- | --- |
| 1 | **FIRST-RUN-FOCUS-RING** — The first-run welcome title (`h1#page-title`, “Welcome to The Free Pedigree Project”) was focused on first paint. That matched `:focus-visible`, so the global sage focus rule drew a 2 px green box around the whole title as soon as a new keeper opened the app. The heading is not interactive; it stays focused for screen readers and should not draw a box. | Both. Measured at 390: `document.activeElement === h1`, `outline solid 2px rgb(141, 214, 163)`. At 1280: same. After: `active false`, `outline none`, and moving to step 2 still focuses `Choose your species`. | Before `390-01-step1-before.webp`, `1280-01-step1-before.webp`; after `390-01-step1-after.webp`, `1280-01-step1-after.webp` | **Fixed** in `10257b55c`, landed in merge `4137ccfd2`. Seen in the local keeper browser at 390 and 1280. |

### What changed

- **Fix 1 — no focus ring on the welcome title.** In `src/components/GettingStartedScreen.tsx`, the step effect now returns on step 1 and focuses the heading plus scrolls the section to its top only when the wizard moves to step 2 or 3 (the `STEP OPENS AT THE BOTTOM` behaviour stays). A red-first test in `src/components/__tests__/gettingStarted.render.test.tsx` (“does not focus the step 1 heading on first paint, but focuses it when the wizard moves on”) failed before the change and passes after. `KNOWLEDGE_BASE.md` was regenerated. No wording changed.

### What I saw in the browser

**First run, clean profile, 390 × 844 touch (Android Chrome UA):**

1. Step 1 opened on “Welcome to The Free Pedigree Project” with the step line `GETTING STARTED · STEP 1 OF 3`, the one plain sentence, `Been here before?`, and the clear-data notice. Typed `Willow Bend Rabbitry` into `Name` and pressed `Continue`.
2. Step 2 “Choose your species” listed all 11 species with sample counts filling in (Rabbit `Sample herd: 293 animals · 327 records`), Rabbit ticked, `1 of 11 selected. At least one species is required.` Pressed `Continue`.
3. Step 3 “Choose how to start” showed `Explore with a sample herd` marked `RECOMMENDED` with `293 sample animals · 327 sample records across 1 species.` The `Finish setup` button stayed disabled while the count was pending, then enabled; pressed it.
4. Landed on the first screen: `Willow Bend Rabbitry — All Species` (Home), sample-data banner `Sample data: 327 records across 1 species`, `Open Rabbit herd` and `Remove sample data — choose a species or all`, the Rabbit card with `Open Hub`, the sample due-soon task, `Open Import / Export` and the Week Ahead strip.
5. **Install prompt:** the bar above the title reads `Menu → Install app` (the Android menu fallback; headless Chromium has no `beforeinstallprompt`). The 44 px button's `title` and the note shown when it is tapped read: “Open the browser menu and choose Install app (or Add to Home screen → Install). Installing helps Chrome keep your herd and works offline. The browser can still clear its storage, so keep an exported backup.” **So the prompt does not say installing keeps the herd safe when the browser clears its data — it says the opposite, that the browser can still clear its storage and the keeper should keep an exported backup.** That is honest and matches the first-run clear notice; no false promise was found and nothing was changed. Screenshots `390-04-first-screen.webp` (bar) and `390-05-install-tap.webp` (note).
6. Closed the tab and opened a new tab in the same profile at `/`: the app opened on `Willow Bend Rabbitry — All Species` with no setup screen (`setupVisible 0`), same sample banner and cards. Screenshot `390-06-reopen.webp`.
7. Also opened `Been here before?` at 390: the Welcome back panel with three 44 px answers and `I'm new — set me up`; that link returned to step 1 with focus back on `Been here before?` (`390-07-been-here-before.webp`).
8. Also finished setup once with `Add your first animal` at 390 (farm `Bluebell Farm`): landed on an empty Home with `Workspace ready. Register your first animal when you are.`, the optional `Load a sample herd` card and `Start your herd`; reopening showed `Bluebell Farm — All Species` with no setup screen (`390-08-empty-workspace.webp`).

**First run, clean profile, 1280 × 900 desktop:**

1. Same wizard steps with the same labels and counts; the first screen is `Willow Bend Rabbitry — All Species`.
2. No install banner appeared at 1280 in headless Chromium desktop (the shell only offers it when the browser can prompt, or on iOS/Android), so there is no desktop install prompt to read in this walk.
3. Closed the tab and reopened: same first screen, setup not shown. Screenshot `1280-06-reopen.webp`.

**Console and layout:** 0 console errors or warnings and 0 page errors at both sizes across the wizard and the reopen. No sideways page scroll (`documentElement.scrollWidth` 390 at 390 and 1280 at 1280). The only element whose `scrollWidth` exceeded its box was the visually hidden `.skip-link`; the Home sort hint `Use ↑ ↓ arrows (or drag a card) to sort` fits (right edge 378 of 390). All wizard buttons and fields are at least 44 px tall at 390. No step failed to advance and no button was dead.

### Checked and clean (no defect reported)

- Step 1 → 2 → 3 advances with name, species and start mode; `Back` returns to the previous step with the typed name kept; `Keep My Workspace` advances to step 2.
- `Finish setup` waits for the sample count, then saves; the sample herd lands on Home with the right totals.
- Close tab → reopen remembers the keeper at 390 and 1280, both for the sample workspace and the empty workspace.
- Install prompt at 390: 44 px controls, tapping it swaps the bar for the in-flow note under the header (never two install panels); the note is the honest “browser can still clear its storage” sentence (see finding area above).
- No clipped text in the wizard at 390 or 1280 apart from the single-line `Name` placeholder (below).

### Notes for the owner (left alone)

- **Desktop Device Setup Check card during onboarding.** At 1280 the Device Setup Check card under step 1 and step 3 opens fully expanded and shows technical wording: `Measured ladder`, `Waiting for the owner row device-real-device-smoke` on five rows, `Browser: Chrome 159 · Linux · Chromium`, and `How to install here — Install from the address bar`. At 390 the same card is the one-row summary until `Details` is tapped. The wording is deliberate and pinned by `src/components/__tests__/DeviceCapabilityCard.test.tsx` and `docs/agent/state/PHOTO-TIERS-LADDER-2026-12-21.md`, so I left it alone. Owner call: is the internal owner-row wording right for a keeper on a desktop first run, or should the card start collapsed at every width during onboarding?
- **Clipped `Name` placeholder at 390.** The placeholder `e.g. Copper Creek Rabbitry or Maple Hill Homestead` is cut at `...Maple Hil` inside the 390-wide input. It is normal input placeholder behaviour and the words are pinned by tests; shortening the example is a wording call, so it was left unchanged.
- **The install prompt wording.** The brief asked whether the prompt says installing keeps the herd safe when the browser clears its data. The app says the opposite, because the browser can still clear storage. That is the safe wording; confirm it stays as written.
- `Keep My Workspace` and `Keep Rabbit` accept the default and move on without the word “Continue”; `docs/agent/findings/FIRST_TEN_MINUTES_FRESH_EYES_2026-12-21.md` already read these labels and left them. Not re-reported.

### Checks run

On the fix commit and the merged tree:

- Focused test file `src/components/__tests__/gettingStarted.render.test.tsx` — 28/28 passed after the fix (27 passed, 1 red before it).
- `npx tsc --noEmit` — PASS.
- `npm run verify:gates` — PASS (53 gates; coverage floor is not part of this command).
- `npm run build` — PASS; keeper build base `/`, precache 126 entries / 4631.24 KiB.
- `npm run knowledge:write` — ran for the regenerated `KNOWLEDGE_BASE.md` inventory.
- `git diff --check` — PASS.

## PART 2 — FOR AI / DEVELOPERS

**Scope:** first-run Getting Started wizard and the first screen it lands on (`GetStartedScreen` → Home). No change to boot-locked files (`src/main.tsx`, `src/App.tsx`, `index.html`), prompts, rule pages, memory ceilings, deploy files or budgets. One finding, one commit, queued through the Merge Train.

**Code anchors:**
- `src/components/GettingStartedScreen.tsx`: step-change effect now `if (step === 1) return;` before focusing the heading and calling `scrollIntoView({ block: 'start' })`; it still runs for steps 2 and 3.
- `src/components/__tests__/gettingStarted.render.test.tsx`: new test asserts step 1's `h1#page-title` is not `document.activeElement` on first render and that moving to step 2 focuses the `Choose your species` heading.
- The global `:focus-visible` rule in `src/index.css` is unlayered and outranks a Tailwind `focus:outline-none` utility on the heading, so the fix skips the programmatic focus on step 1 rather than trying to hide the outline.

**Reproduction of before state (fresh Chromium context, base build `assets/index-o4dFj3n3.js`, `http://127.0.0.1:3000/`):**
- 390 × 844 touch: `document.activeElement === document.getElementById('page-title')`, computed outline `solid 2px rgb(141, 214, 163)`, `matches(':focus-visible')` true. Screenshot `390-01-step1-before.webp`.
- 1280 × 900: same values. Screenshot `1280-01-step1-before.webp`.

**After state (base build `assets/index-gqp9TaMQ.js` from `10257b55c`, same viewports):**
- 390 × 844 touch and 1280 × 900: `document.activeElement` is not the heading, computed outline `none 3px` (no box drawn). Screenshots `390-01-step1-after.webp`, `1280-01-step1-after.webp`.
- The full wizard re-run on that build advanced step 1 → 2 → 3, finished on `Willow Bend Rabbitry — All Species`, reopened without setup, with 0 console errors at both widths.

**Limits:** The Cloud browser panel's signed host returned the private-preview 403 page from this chat, so the walk ran in local headless Chromium against the local keeper build, with Android Chrome UA + touch emulation at 390 × 844 and desktop Chromium at 1280 × 900. The desktop install prompt was not shown by headless Chromium (no `beforeinstallprompt`), so it was not read; the Android menu fallback prompt and its tap note were read at 390.
