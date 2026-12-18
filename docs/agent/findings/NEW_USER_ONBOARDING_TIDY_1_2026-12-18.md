SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# New-user onboarding tidy — `NEW-USER-ONBOARDING-TIDY-1` (2026-12-18)

**Last-Edited Timestamp:** 2026-12-18

## PART 1 — FOR HUMANS

### The short answer

Kim said the new-user onboarding had become a minor train wreck and was mostly a matter of moving a
couple of things around. I walked the whole first-run flow as a brand-new keeper on a clean
workspace at 390 × 844 and 1280 × 900, wrote down each concrete fault before editing anything, and
fixed seven small faults with layout, order, wording and flow changes only. No feature, no Settings
redesign, no change to what the first-run gate blocks; after site data is cleared, setup still
comes back and holds every screen.

The fix was built and walked on fresh `origin/main` `47a52e1f6` (keeper build
`assets/index-B2whkTGK.js`, `builtAt` `2026-12-18T04:05:31.407Z`, `dev: false`), then rebased onto
`3176d9195` for landing after a wire-file conflict; both bundle directions passed again on the
rebased tree (keeper entry `assets/index-Bn3kZlD1.js`, 378,918 B). No gate, ceiling, budget number or master
prompt changed. The keeper boot stays at 25 chunks / 1,213 KiB and the dev preview precache stays
under its unchanged 4,939 KiB ceiling (27 B to spare on this tree).

### Faults found before any change

Walked on main `47a52e1f6` (first-run files identical to the before-walk build `2246ccc1a`,
keeper build `assets/index-D9wPeL51.js`), clean browser context each time, steps pressed in order,
including the `Been here before?` panel and every answer.

1. **Steps 2 and 3 repeat step 1's welcome block.** The big title, the "Everything stays on this
   device" intro, the clear-data notice and the `Been here before?` button showed again on steps 2
   and 3, above the step card. On 390 × 844 step 3 was 1,091 px high against an 844 px screen, and
   the first card sat behind the bottom bar; `Finish setup` was only reachable after scrolling to
   the bottom (max scroll y 247).
2. **The shell nav and Settings are dead doors during setup.** The bottom bar (`All Species`,
   `Dashboard`, `Herd`, `Breeding`, `Pedigree`) and the `Settings` button stayed live while the
   wizard was locked on screen. Tapping `Herd` snapped the URL back to `/` and the wizard stayed;
   tapping `Settings` changed the URL to `/settings/` and marked it `aria-current` while the wizard
   still held the screen. A new keeper sees doors that promise a way out and do nothing.
3. **Accept-default buttons do not say what happens next.** Step 1 offered `Use My Workspace` under
   the heading `Name`; step 2 offered `Use Rabbit`; step 3 offered `Use sample herd` and `Use empty
   workspace`. The last two finish setup and save the workspace on one press, but the words read
   like choosing an option, not finishing.
4. **Step label does not match the step.** The step bar said `3. Records` while the heading on that
   step is `Choose how to start` (the choices are sample herd, first animal or import — no records
   are edited there).
5. **Step 2 copy points at a question that never comes.** It said `each row shows the sample herd
   you can explore if you ask for one.` Step 3 is a choice card; nothing is "asked" on the way.
6. **`Open backup file` does not open a file picker.** In `Been here before?` → `I have a backup
   file`, the button `Open backup file` finished setup and landed on the Import / Export hub (URL
   `/import-export/`, scrolled to SECTION 02 · Imports), with no file chooser and no warning that
   pressing it leaves setup. The accident and new-phone answers also said `open it below`, though
   the next step is the hub's Import section.
7. **Empty Home shows the same words twice.** After `Finish with empty workspace` + `Add your first
   animal`, the Home card heading and its only button both read `Register your first animal`.

### What changed

All edits are in four source files plus the three test files and the regenerated
`KNOWLEDGE_BASE.md`.

- **`src/components/GettingStartedScreen.tsx`**
  - Steps 2 and 3 show only the compact wizard header: `GETTING STARTED · STEP n OF 3` and the step
    bar (`1. Farm`, `2. Species`, `3. Start`). The welcome title, the "Everything stays on this
    device" intro, the clear-data notice and `Been here before?` show on step 1 only. On steps 2
    and 3 the shared `h1` stays in the DOM for screen readers and harnesses as `sr-only`.
  - The wizard section carries `data-g="..."` so CSS can hide the shell doors while setup holds
    the screen.
  - Step 3 label changed from `3. Records` to `3. Start`.
  - Step 2 copy now reads `...and each row shows the sample herd you can load next.`
  - Accept-default labels say what pressing does: step 1 `Keep My Workspace`, step 2
    `Keep Rabbit`, step 3 `Finish with sample herd` / `Finish with empty workspace`. The button
    text is still derived from the current default, so a different species or name keeps working.
- **`src/index.css`**
  - Added `body:has([data-g]) nav, body:has([data-g]) [aria-label='Settings'] { display: none; }`.
    The shell nav and Settings button are hidden only while a wizard section with `data-g` is on
    the page; they return on every other screen. `src/App.tsx` is boot-entry locked and was not
    touched.
- **`src/components/WelcomeBackPanel.tsx`**
  - The file answer's button is now `Finish and open Import` (busy label `Saving…`), so it names
    the action and where it goes. The button still finishes setup and opens Import / Export; no new
    picker.
  - The accident answer reads `If you saved a backup file outside this browser, open it in Import /
    Export.` and the new-phone answer reads `...Save it on the new phone, then open it in Import /
    Export.`
- **`src/components/HomeSpeciesScreen.tsx`**
  - Empty-state card heading is now `Start your herd`; the button stays `Register your first animal`.

### Before and after

Screenshots are in `docs/agent/state/new-user-onboarding-tidy-1-2026-12-18/` (`before/` from the
walk on main `2246ccc1a`, `after/` from the walk on this tree's keeper build `assets/index-B2whkTGK.js`).

| View | Before | After |
| --- | --- | --- |
| 390 step 1 | ![before 390 step 1](../state/new-user-onboarding-tidy-1-2026-12-18/before/390-01-step1.png) | ![after 390 step 1](../state/new-user-onboarding-tidy-1-2026-12-18/after/390-01-step1.png) |
| 390 step 2 | ![before 390 step 2](../state/new-user-onboarding-tidy-1-2026-12-18/before/390-04-step2.png) | ![after 390 step 2](../state/new-user-onboarding-tidy-1-2026-12-18/after/390-04-step2.png) |
| 390 step 3 | ![before 390 step 3](../state/new-user-onboarding-tidy-1-2026-12-18/before/390-05-step3.png) | ![after 390 step 3](../state/new-user-onboarding-tidy-1-2026-12-18/after/390-05-step3.png) |
| 390 empty Home | ![before 390 empty Home](../state/new-user-onboarding-tidy-1-2026-12-18/before/390-08-home-after-empty.png) | ![after 390 empty Home](../state/new-user-onboarding-tidy-1-2026-12-18/after/390-07-home-after-empty.png) |
| 390 backup answer | ![before 390 backup answer](../state/new-user-onboarding-tidy-1-2026-12-18/before/390-13-after-open-backup-file.png) | ![after 390 backup answer](../state/new-user-onboarding-tidy-1-2026-12-18/after/390-03-welcomeback-file.png) |
| 1280 step 1 | (same shell as before walk; nav and Settings visible) | ![after 1280 step 1](../state/new-user-onboarding-tidy-1-2026-12-18/after/1280-01-step1.png) |
| 1280 step 2 | — | ![after 1280 step 2](../state/new-user-onboarding-tidy-1-2026-12-18/after/1280-04-step2.png) |
| 1280 step 3 | — | ![after 1280 step 3](../state/new-user-onboarding-tidy-1-2026-12-18/after/1280-05-step3.png) |
| 1280 empty Home | — | ![after 1280 empty Home](../state/new-user-onboarding-tidy-1-2026-12-18/after/1280-07-home-after-empty.png) |

Measured on the keeper build at 390 × 844 and 1280 × 900:

| Check | Before (390 / 1280) | After (390 / 1280) |
| --- | --- | --- |
| Step 1 page height | 850 / not recorded | 850 / 1,384 |
| Step 2 page height | 1,496 / not recorded | 1,247 / 1,849 |
| Step 3 page height | 1,091 / 1,540 (expanded device card) | **844** / 1,355 |
| Step 3 `Finish setup` rect | below the first screen (max scroll y 247; 597–641 only after scrolling to bottom) | **595–639, inside the first screen** / 499–543, inside the first screen |
| Shell nav and `Settings` during setup | visible and clickable (dead doors) | `display: none` on steps 1–3; visible again on Home after finish |
| Step 3 accept-default label | `Use sample herd` | `Finish with sample herd` |
| Step 3 step bar | `3. Records` | `3. Start` |
| Empty Home | heading `Register your first animal`, button `Register your first animal` | heading `Start your herd`, button `Register your first animal` |
| Backup file answer | button `Open backup file` | button `Finish and open Import` |
| Console and page errors across both walks | 0 | 0 |

After-walk flow results, at both sizes unless noted:

- Step 1: `GETTING STARTED · STEP 1 OF 3`, heading `Welcome to The Free Pedigree Project`, `Name`
  field, `Been here before?`, `Continue`. Primary nav, mobile bottom nav and Settings all hidden.
- Step 2: welcome intro, clear notice and `Been here before?` absent; step bar `2. Species`;
  `Keep Rabbit`, `Continue`; sample copy present.
- Step 3: scroll height equals the 844 px screen at 390; step bar `3. Start`; labels
  `Finish with sample herd`; `Finish setup` pressed without scrolling.
- `Finish setup` with the sample herd: Home shows `Workspace ready — sample herds loaded for
  Rabbit.` and the nav and Settings are back; reload stays in the workspace (no wizard).
- `Finish setup` with `Add your first animal`: Home shows `Start your herd` and one
  `Register your first animal` button; pressing it opens `/herd/` with the dialog open.
- `Import my records` → `Finish and open Import` → `/import-export/` top with `Workspace ready.
  Choose a file or platform to import your records.`
- Re-onboarding: `Storage.clearDataForOrigin` on the origin, reload → step 1 wizard returns at both
  sizes (hasWizard = 1).
- Walked dialogs and panels in order: welcome, `Been here before?`, backup-file answer, step 2,
  step 3, sample Home, empty Home, empty Herd dialog, Import / Export hub, cleared-data reload.

### Red-first tests

Before any source edit, the new and changed assertions failed:

- `src/components/__tests__/gettingStarted.render.test.tsx` — 3 new tests failed (welcome block
  only on step 1, no duplicate clear notice with welcome-back, shell nav doors hidden by CSS) and
  the accept-default label tests failed on the old labels; the focused group of 3 files ran 19
  failed / 50 passed.
- `src/components/__tests__/welcomeBack.render.test.tsx` — new tests failed: button
  `Finish and open Import` (not `Open backup file`), accident and new-phone copy naming Import /
  Export, phone copy.
- `src/components/__tests__/homeSpeciesScreenFlows.render.test.tsx` — new tests failed: empty Home
  heading `Start your herd` and no heading/button duplicate.

After the fix, 12 focused suites passed: 159 tests in 12 files
(`gettingStarted.render`, `welcomeBack.render`, `homeSpeciesScreenFlows.render`,
`firstRunWizard`, `firstRunDeepLinks.render`, `factoryWipe`, `wipedStorageFreshStart`,
`speciesDataActions`, `speciesDataActionsResiduals`, `navBars.render`, `navigationLandmarks`,
`homeBannerCalm`). They cover the first-run gate, the finish step, empty and sample finish paths,
the welcome-back panel, re-onboarding after a wipe and the shell nav landmarks.

### Checks

- `npx tsc --noEmit` — exit 0 (also run inside the build before the walk).
- `npm run verify:gates` — PASS, every gate in the verified half green after
  `npm run knowledge:write` refreshed the generated block in `KNOWLEDGE_BASE.md`.
- `npm run verify:bundle-budget` — PASS for the dev preview (base `/A3-5/`), PASS for the keeper
  (base `/`), PASS both directions. Numbers below.
- `npm run verify:chunks` — PASS, no new circular chunk imports, every bundle budget held:
  108 chunks, 630 static edges, largest code chunk 371 KiB (`assets/index-B2whkTGK.js` on the walked
  tree, `assets/index-Bn3kZlD1.js` on the rebased tree, both 378,918 B), precache 129 entries / 4,574 KiB, data prompts-prose 0 KiB, boot 25 chunks /
  1,213 KiB (ceiling unchanged).
- Dev preview precache (base `/A3-5/`): 4,939 KiB against the unchanged 4,939 KiB ceiling
  (5,057,509 B of 5,057,536 B, 27 B spare). The first version of the fix was 341 B over; the
  selectors were shortened to `body:has([data-g])` (no `:is()` autoprefixer growth), two copies were
  tightened and step 1/2 accept labels shortened to `Keep ...` to fit inside the same ceiling. No
  ceiling was raised.
- `npm run audit:docs -- --check`, `npm run verify:agent-doc-links`, `npm run verify:wire`,
  `npm run verify:wire-index`, `npm run check:doc-claims`, `git diff --check` — run after the docs
  edits; see the state page for results.
- Browser walks: both sizes, keeper build, zero console errors and zero page errors.

### Scope and exclusions

- No new feature, no Settings redesign, no change to what the first-run gate blocks, no change to
  `src/App.tsx`, `src/main.tsx` or `index.html` (boot-entry locked).
- No gate, bundle ceiling, budget number or master prompt changed.
- Import / Export hub wording, the device tier card and the welcome-back panel's answers were left
  as they are except for the two button/copy labels named above.

## PART 2 — FOR AI / DEVELOPERS

- Source files: `src/components/GettingStartedScreen.tsx`, `src/components/WelcomeBackPanel.tsx`,
  `src/components/HomeSpeciesScreen.tsx`, `src/index.css`, plus regenerated `KNOWLEDGE_BASE.md`
  (line-count inventory only).
- Tests: `src/components/__tests__/gettingStarted.render.test.tsx`,
  `src/components/__tests__/welcomeBack.render.test.tsx`,
  `src/components/__tests__/homeSpeciesScreenFlows.render.test.tsx`.
- CSS lock: `body:has([data-g]) nav, body:has([data-g]) [aria-label='Settings'] { display: none; }`
  — `:has()` on `body` keyed on the wizard section's `data-g` attribute; the alternative
  `:is(nav, [aria-label='Settings'])` was avoided because autoprefixer expands `:is()` and pushed
  the dev precache over its ceiling.
- The `h1` with `data-getting-started-heading` remains on steps 2 and 3 as `sr-only` so the
  first-run gate's selector and harnesses keep working.
- Before-walk evidence: `/tmp/walk-shots` (copied to `before/`), `/tmp/walk-result.json`;
  after-walk evidence: `/tmp/walk-after-shots` (copied to `after/`),
  `/tmp/walk-after-result.json`. Scratch files are removed after landing.
- No commit of another chat, no live repo file and no kept file was touched.
