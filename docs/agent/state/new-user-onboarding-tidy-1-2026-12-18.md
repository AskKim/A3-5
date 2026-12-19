SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# State page — `NEW-USER-ONBOARDING-TIDY-1` fixed (2026-12-18)

**Last-Edited Timestamp:** 2026-12-18

## PART 1 — FOR HUMANS

WO `NEW-USER-ONBOARDING-TIDY-1` from Bea's Dev chat box at 2026-12-17 21:32, from Kim's 18:27
notes: the new-user onboarding was tidied with layout, order, wording and flow changes only. Seven
faults were listed on a clean first-run walk at 390 × 844 and 1280 × 900, then fixed. No feature, no
Settings redesign, no change to what the first-run gate blocks, and no gate, ceiling, budget number
or master prompt changed.

Findings page: `NEW_USER_ONBOARDING_TIDY_1_2026-12-18.md` — retired 2026-12-18; see docs/agent/state/new-user-onboarding-tidy-1-2026-12-18.md.
Walk screenshots: `docs/agent/state/new-user-onboarding-tidy-1-2026-12-18/` (`before/` five images
from main `2246ccc1a`, `after/` nine images from this tree's keeper build `assets/index-B2whkTGK.js`).

The seven faults and fixes:

1. Steps 2–3 repeated the welcome title, intro, clear-data notice and `Been here before?`; they now
   show only the compact wizard header and step bar, and the shared `h1` is `sr-only` there.
2. Shell nav and `Settings` were dead doors during setup; CSS keyed on the wizard's `data-g`
   attribute hides both until setup finishes (`src/App.tsx` is boot-entry locked and untouched).
3. Accept-default labels did not say what pressing does: `Keep My Workspace`, `Keep Rabbit`,
   `Finish with sample herd`, `Finish with empty workspace`.
4. Step label `3. Records` changed to `3. Start`.
5. Step 2 copy now says the sample herd "you can load next", not "if you ask for one".
6. `Open backup file` changed to `Finish and open Import`; accident and new-phone answers say
   "open it in Import / Export". It still finishes setup and opens the Import / Export hub.
7. Empty Home heading changed from `Register your first animal` to `Start your herd`; the button is
   unchanged.

What a new keeper sees now: at 390 × 844 step 3 is one screen tall (844 px, was 1,091) and
`Finish setup` sits at 595–639 without scrolling (step 2 is 1,247 px, was 1,496). At 1280 × 900
`Finish setup` sits at 499–543 on the first screen and step 3 is 1,355 px (was 1,540). Sample
finish lands on Home with `Workspace ready — sample herds loaded for Rabbit.`, reload stays in the
workspace; empty finish lands on Home with the heading `Start your herd` and one `Register your
first animal` button that opens `/herd/` with the dialog; import finish lands on `/import-export/`;
clearing site data brings step 1 setup back. Zero console and page errors in all walks at both
sizes. Nothing waits on Kim.

## PART 2 — FOR AI / DEVELOPERS

- **Base:** fresh `origin/main` `47a52e1f6` for the walk and measurements; rebased onto `4a2ef90e7`
  for landing after a wire-file conflict in the queue attempts, and `verify:bundle-budget`
  passed again on the rebased tree (keeper entry `assets/index-Bn3kZlD1.js`, 378,918 B, `dev: false`).
- **Code:** `src/components/GettingStartedScreen.tsx` (compact header on steps 2–3, `data-g`,
  `h1` className, `3. Start`, labels, step 2 copy), `src/components/WelcomeBackPanel.tsx` (button
  `Finish and open Import`, `Saving…`, accident/new-phone copy), `src/components/HomeSpeciesScreen.tsx`
  (heading `Start your herd`), `src/index.css`
  (`body:has([data-g]) nav, body:has([data-g]) [aria-label='Settings'] { display: none; }`), plus
  regenerated `KNOWLEDGE_BASE.md` (line-count inventory only).
- **Tests:** modified `src/components/__tests__/gettingStarted.render.test.tsx`,
  `src/components/__tests__/welcomeBack.render.test.tsx`,
  `src/components/__tests__/homeSpeciesScreenFlows.render.test.tsx`. Red-first: 3 focused files
  failed 19 tests / 50 passed on unmodified source (3 new tests plus updated label, welcome-back
  and empty-Home assertions); after the fix 12 focused suites / 159 tests pass (`gettingStarted`,
  `welcomeBack`, `homeSpeciesScreenFlows`, `firstRunWizard`, `firstRunDeepLinks`, `factoryWipe`,
  `wipedStorageFreshStart`, `speciesDataActions`, `speciesDataActionsResiduals`, `navBars`,
  `navigationLandmarks`, `homeBannerCalm`), covering the first-run gate, finish step, empty and
  sample finish paths, welcome-back panel, re-onboarding after wipe and shell nav landmarks.
- **Checks:** `npx tsc --noEmit` exit 0; `npm run verify:gates` PASS (after
  `npm run knowledge:write`); `npm run verify:bundle-budget` PASS for dev preview (base `/A3-5/`)
  and keeper (base `/`) and both directions; `npm run verify:chunks` PASS: 108 chunks, 630 static
  edges, largest code chunk 371 KiB (walked build `assets/index-B2whkTGK.js`, rebased `assets/index-Bn3kZlD1.js`;
  both 378,918 B), keeper precache 129
  entries / 4,574 KiB, data prompts-prose 0 KiB, boot 25 chunks / 1,213 KiB (ceilings unchanged).
  Dev preview precache 4,939 KiB (5,057,509 B) against the landing tree's 4,949 KiB ceiling
  (5,067,776 B), 10,267 B spare; the tip ceiling is 4,955 KiB. The first draft was 341 B over;
  `:is()` was dropped for `body:has([data-g])`, copy tightened and step 1/2 labels shortened to
  `Keep ...`. This job raised no budget. `npm run audit:docs -- --check`, `npm run verify:agent-doc-links`, `npm run verify:wire`,
  `npm run verify:wire-index` and `git diff --check` pass; `npm run check:doc-claims` still reports
  two pre-existing `COVERAGE_DARK_LINES.md` path claims in `docs/agent/rules/COVERAGE.md`, untouched
  by this job.
- **Walk evidence:** after-walk at 390 × 844 and 1280 × 900 on the keeper build: step 1 nav, mobile
  nav and Settings hidden (all bounding boxes 0); step 2/3 welcome intro, clear notice and
  `Been here before?` absent; step 3 scroll height 844 at 390 and 1,355 at 1280; `Finish setup`
  visible at 595–639 and 499–543; sample finish restores nav and Settings and reload stays in the
  workspace; empty finish heading only `Start your herd` with one `Register your first animal`
  button opening `/herd/` with one dialog; import finish URL `/import-export/`; CDP
  `Storage.clearDataForOrigin` + reload shows wizard again; zero console/page errors.
- **Docs:** `AskKim/buffy` `agent/PHONE_TEST_LIST.md` new first-run row and walk section plus refreshed step
  1A wording; findings and state pages above; screenshots folder above; README rows in
  `docs/README.md` and `docs/agent/README.md`; one `chats` wire entry; `KNOWLEDGE_BASE.md`.
- **Not touched:** live repo, gates, ceilings, budget, master prompt, boot-locked files
  (`src/main.tsx`, `src/App.tsx`, `index.html`), Import / Export hub wording, device tier card.

## Landing

Three queue attempts hit wire-file conflicts (`chats.md`/`INDEX.md`) because other chats appended
wire entries after this branch's base: `queue-1797567297442-47a52e1f6`, `queue-1797568160677-3176d9195`
and `queue-1797568716539-66dc58078`, quarantined as the matching `failed-*` branches. Each time this
branch was rebased onto the newest main with main's wire files, a fresh `chats` wire entry was added
on top, and the tree was pushed again. The onboarding branch landed as queue branch
`queue-1797569333055-4a2ef90e7`, merged as `24f5a30fa` on 2026-12-18. The fresh-eyes read that
checked this page landed as queue branch `queue-1797645378329-5dfb7774d`, merged as `9284aa5fc` on
2026-12-19.

## Housekeeping

- Scratch files to remove after landing: `/tmp/walk-shots`, `/tmp/walk-after-shots`,
  `/tmp/walk-onboarding.ts`, `/tmp/walk-after.ts`, `/tmp/walk-result.json`,
  `/tmp/walk-after-result.json`, `/tmp/base-dev-dist`, `/tmp/probe*`, `/tmp/cur-devbuild.log`.
- Local branch `fix/new-user-onboarding-tidy-1` to delete after the queue branch lands; queue branch
  deleted by the Merge Train. No worktree other than this chat's was created or removed.
- No claim file was created by this job. `scratch/bulk-3000.csv` and `scratch/goats-3000.csv` and
  the two claim files present at start (`workorder-android-sign-in-return.json`,
  `workorder-windows-installer.json`) belong to other jobs and were left untouched.
- Kept: source and test edits, `KNOWLEDGE_BASE.md`, the findings/state pages and the 14 proof
  screenshots (5 before, 9 after, each named in the findings page), README rows, PHONE_TEST_LIST row
  and section, wire entry. Kept files (AGENTS.md, rules, ceilings, `src/App.tsx`, `src/main.tsx`,
  `index.html`, master prompt, live repo) were not touched.

## Next exact step

No landing step waits. The onboarding branch landed as queue branch
`queue-1797569333055-4a2ef90e7`, merged as `24f5a30fa`; the fresh-eyes read that checked this page
landed as queue branch `queue-1797645378329-5dfb7774d`, merged as `9284aa5fc`. Local branch and
`/tmp` cleanup cannot be checked from this clone. Nothing is waiting on Kim.
