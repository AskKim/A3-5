SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# TAP_AND_CONTRAST_PHONE state page fresh-eyes read — 2026-12-18

**Last-Edited Timestamp:** 2026-12-19

## PART 1 — FOR HUMANS

This is a read-only fresh-eyes check of
[`docs/agent/state/tap-and-contrast-phone-2026-12-18.md`](../state/tap-and-contrast-phone-2026-12-18.md)
on fresh `origin/main` `3c04debb3e7b6d16e39cd295c650aec3be822512` (`3c04debb3`), fetched 2026-12-19.
All 102 lines (70 non-blank, 1,473 words, 9,384 bytes, blob
`8d66f5ac60a0207e57498c89e76af65a1651a7ef`) were read. The page names no test names or line numbers;
every commit, path, count, size and quoted wording it names was checked against the A3-5 tree and git
history. The source state page was not edited; only this findings page, one findings row in each
README and one `chats` wire entry are added.

**Result: 3 breaks.**

| # | Lines | What the page says | What the tree has now | Proof |
| ---: | --- | --- | --- | --- |
| 1 | 66–67 | Settings has checkboxes `Include chores auto-generated from new breeding events` and `Include manually created chores`. | Current labels are `Include tasks auto-generated from new breeding events` and `Include manually created tasks`. Commit `184ffd89a` (`Use Task wording instead of Chore across keeper copy`, 2026-12-19 07:11:09 UTC) changed both labels from chores to tasks. They were correct at build `629ddbf38`, but the page quotes them as current exact accessible names and records no rename. | `src/components/settings-sync/CalendarSection.tsx:652,664`; `git show 184ffd89a -- src/components/settings-sync/CalendarSection.tsx`; `git merge-base --is-ancestor 184ffd89a HEAD` exits 0. |
| 2 | 91 | `npm run check:doc-index -- --dry-run` reports "its 5 missing `docs/agent/README.md` rows and 8 `COVERAGE_DARK_LINES.md` rule links". | At the tip the dry run reports **4** missing `docs/agent/README.md` state rows (for `findings-second-pass-2-2026-12-18.md`, `m4-c5-hub-imports-panel-2026-12-18.md`, `m4-c8-animal-editor-genetics-section-2026-12-18.md` and `main-deploy-domain-scan-2026-12-18.md`) and still 8 missing rule-named `COVERAGE_DARK_LINES.md` links. It still shows no missing row for this page. The count 5 was the old tree's count and is stale here. | `npm run check:doc-index -- --dry-run` on `3c04debb3`: `Missing docs/agent/README.md rows: 4`, `Missing rule-named pages: 8`, followed by the four state-row names and eight `COVERAGE.md` line hits; target page line 91. |
| 3 | 10, 16, 100–102 | The page says 68 controls are under 44 px and 1 contrast item fails, and **Next job** is "A fix job for the 68 tap-target misses and the selected-card `Doe` contrast pair". | That fix job has already landed. Commit `61e4b7425` (`fix(phone): meet 44 px touch floor and selected Doe contrast`) changes `src/index.css`, `src/components/SettingsAndSyncScreen.tsx` and `src/components/pedigree/PedigreeCanvas.tsx`, adds `src/components/__tests__/phoneTapAndContrastFix.test.tsx`, and adds `docs/agent/findings/TAP_AND_CONTRAST_PHONE_FIX_2026-12-18.md`. The fix page says both defects are closed and its fresh 390 × 844 re-walk found 0 enabled controls under 44 px and 0 contrast failures, with the seven unselected `Doe` labels unchanged at 5.98:1. The look page's numbers remain valid for build `629ddbf3` (the fix page repeats 68 and 3.83:1 as the before state), but the look page still presents the fix as the next job and its present-tense failure sentences have no post-fix note. | `git show -s --format='%H %ad %s' --date=iso 61e4b7425`; `git show --name-status --format= 61e4b7425`; `docs/agent/findings/TAP_AND_CONTRAST_PHONE_FIX_2026-12-18.md:10-25,31-38,61-74`; `src/components/__tests__/phoneTapAndContrastFix.test.tsx:5-18`; `src/index.css:280-310`; `src/components/pedigree/PedigreeCanvas.tsx:503-509`. |

### Claims checked

| # | Page line(s) | Claim checked | Result at tip |
| ---: | --- | --- | --- |
| 1 | 1–6 | Header, title date 2026-12-18, **Last-Edited Timestamp:** 2026-12-18 and page size. | Match: 102 lines, 70 non-blank, 1,473 words, 9,384 bytes, blob `8d66f5ac60a0207e57498c89e76af65a1651a7ef`; only commit `460c8e7b2`; unchanged at `3c04debb3`. |
| 2 | 10, 20 | Build stamp `assets/index-FBTcXqBv.js`, commit `629ddbf3` (`629ddbf38`), `appVersion` `0.1.0-alpha.3`, `dev: false`. | Commit and version match: `629ddbf38f4bf43052c65ed8286b7bc25c076c7d` is an ancestor of `460c8e7b2` and HEAD; `package.json` version at `629ddbf38` is `0.1.0-alpha.3`. `dist/build.json` and the old bundle are untracked, so the hash entry cannot be read from the tree; the fix page lines 13–19 corroborate the measured numbers for that build. |
| 3 | 12 | Production keeper build method, 390 × 844, dpr 2, mobile/touch, service workers blocked, sample Rabbit herd 293 animals / 327 records / 11 active / 7 shown, six Settings sections, five screens, no sideways scroll. | Matches the fix page method/workspace lines 49–59, which repeats the same sample counts and `Open All (6 closed)`; current Settings has the six closed sections and current herd/sample sources support the counts. Historical browser walk was not replayed. |
| 4 | 10, 14 | 68 controls under 44 px split Settings 36, Tasks 13, Herd 12, Pedigree 5, Home 2; most are inputs/selects, 24–32 px checkbox labels, 32–36 px icon-only buttons and one 110 × 13 px link. | Arithmetic matches (`2 + 12 + 5 + 13 + 36 = 68`) and the named shapes/classes match the source method; the fixed build was later walked again at a different base in the fix page, not a contradiction. Old rendered sizes were not remeasured here. |
| 5 | 16, 77–80 | Selected subject card `Cinnamon Hollow Ember` `Doe` label is `#c88265` on `#293c2e`, 3.83:1 at 10 px / 500 weight, floor 4.5:1; seven unselected `Doe` labels are 5.98:1; placeholder 4.54:1; no other text/placeholder/icon failures. | Match for the before-fix build: fix page lines 18–21 and test comment lines 13–14 repeat `#c88265`, `#293c2e`, 3.83:1 and 10 px / 500; fix page lines 73–74 records the post-fix selected label `#efece4` on `#293d2e` at 9.88:1 and unselected `#c88265` on `#0f1611` at 5.98:1 unchanged. `#293d2e` is the post-fix value, not a disagreement in this page. |
| 6 | 20, 22 | Totals: 233 visible enabled controls, 750 text nodes, 8 shown placeholders (9 placeholder inputs), 97 icons; 1 text contrast failure, 0 placeholder failures, 0 icon failures. | Tied to the untracked `629ddbf3` build; not independently reconstructable from the tree. The fix page re-walk on later base `0ceac9e4a` records 231 controls, 745 text nodes, 9 placeholders and 123 icons with 0/0/0 failures; that is a different base, so it is not proof the old totals are wrong. |
| 7 | 21 | Method selector list, wrapping-label measurement, skip link/`.sr-only` exclusion, disabled controls excluded, two Home disabled controls `Move Rabbit up`/`Move Rabbit down` at 28 × 44 px, contrast floors. | Method matches fix page lines 54–59. Home source has the dynamic `Move Rabbit up` / `Move Rabbit down` labels (`HomeSpeciesScreen.tsx:943-944` and the sibling control); the historical count/size was not replayed. |
| 8 | 30–33 | Home controls `Close device capability notice` (36 × 44) and `Close Rabbit memo reminder` (28 × 44). | Labels match source: `aria-label={\`Close ${sp.name} memo reminder\`}` at `src/components/HomeSpeciesScreen.tsx:1235`; the capability-notice dismiss control exists. Sizes are historical; fix page lines 70–72 names both as present and passing after the fix. |
| 9 | 35–41 | Herd controls `Species:`, `Search Rabbit by name, Ear Tattoo, breed, variety`, `Sort herd list`, `Herd breed view`, `Select All Shown (7)`, and seven `Select <name>` row labels. | Labels match source: `Species:` at `ActiveSpeciesSwitcher.tsx:76`; dynamic search aria-label at `HerdScreen.tsx:1335` (keeper build hides cages, so no `, or cage` suffix); `Sort herd list` at `HerdScreen.tsx:1450`; `Herd breed view` at `HerdScreen.tsx:1465-1469`; row/select-all labels are dynamic. Sizes are historical. |
| 10 | 44–48 | Pedigree controls `Species:`, `Select Rabbit Subject`, `Fit`, `Zoom out pedigree` and `Zoom in pedigree`. | Labels match source: subject label is `Select {speciesProfile.name} Subject` at `PedigreeControlsPanel.tsx:134-135`; `Fit` and zoom labels exist; sizes are historical. |
| 11 | 51–55 | Tasks controls `Species:`, `Last 35 days 60 days`, `All`, and the ten Complete/Delete task labels including `Pre-Kindling Health & Bedding Check`. | Labels match source: tick-sheet label composes `Last` plus the 35/60-day select (`BreedingTickSheetPrintButton.tsx:63-82`); sample task titles come from `sampleData.ts:1233` and the task presets; `All` and `Species:` exist. Sizes are historical. |
| 12 | 58–64, 68–72 | Settings labels for identity/address fields, select fields, appearance checkboxes, colour inputs, pairing selects, calendar time/alarm/lead checkboxes and `Privacy and data map` link. | Match source labels, including `Show show-breeder terms (ARBA)` at `AppearanceSection.tsx:220`, `Calendar event with an alarm` at `CalendarSection.tsx:704`, and `Privacy and data map` at `SettingsAndSyncScreen.tsx:309`. Sizes are historical; fix page lines 70–72 names the privacy link passing after the fix. The two chore labels are separately **Break 1**. |
| 13 | 66–67 | Settings labels `Include chores auto-generated from new breeding events` and `Include manually created chores`. | **Break 1**: the tip labels are `Include tasks auto-generated from new breeding events` and `Include manually created tasks` at `CalendarSection.tsx:652,664` after `184ffd89a`. |
| 14 | 78–80 | Contrast failure table and the statement that no other text/placeholder/icon contrast failure was found; seven unselected `Doe` labels pass. | Matches fix page lines 18–21 and 73–74 and the test comment; post-fix selected label changes to ink, while the unselected value stays 5.98:1. No contradiction found. |
| 15 | 84 | **Not proved:** real phone/thumb, screen reader, other themes, focus/hover/active colours, hidden modules, Tasks add form, other screens. | Not replayable from the tree; scope matches the fix page's same limits. No contradiction found. |
| 16 | 88–90, 92 | Checks: `verify:gates` PASS; docs, link, wire, wire-index, landing-tree and diff checks PASS; preflight generation PASS with 31 steps and preflight lint PASS; no source/test/gate/ceiling/budget/prompt/live-repo changed; build and browser gates not re-run. | Current preflight generation prints `Preflight manifest valid (31 steps); generated files in sync` and lint prints `PREFLIGHT_LINT_OK`; current docs checks and `verify:gates` pass in this read. Commit `460c8e7b2` changed five docs paths only (`+112/-1`), no source/test/gate/ceiling/budget/prompt/live-repo file. The old branch's check run was not replayed. |
| 17 | 91 | `check:doc-index -- --dry-run` shows no missing row for this page; 5 missing `docs/agent/README.md` rows and 8 `COVERAGE_DARK_LINES.md` rule links are pre-existing and untouched. | **Break 2**: current dry run shows no missing row for this page and 8 missing rule links, but 4 missing `docs/agent/README.md` state rows, not 5. |
| 18 | 96–98 | Housekeeping removed `/tmp/measure-a35.cjs`, `/tmp/probe-*.cjs`, `/tmp/tap-contrast-result.json`, `/tmp/pedigree.png`, `/tmp/serve-a35.mjs`, `/tmp/serve-a35.log`, `/tmp/serve-a35.pid`, local server, temporary queue branch and Playwright home-cache downloads; kept page, README rows and wire entry; no closeable test data. | All named `/tmp` paths are absent now. Kept page, README rows (`docs/README.md:72`, `docs/agent/README.md:47`) and wire entry (`docs/agent/team/wire/chats.md:632-637`) exist; commit `460c8e7b2` changed five docs files only, including the rebuilt wire `INDEX.md`. Server/cache/branch cleanup is not reconstructable from the tree. |
| 19 | 100–102 | **Next job:** a fix job for the 68 tap-target misses and selected-card `Doe` contrast pair. | **Break 3**: the fix job landed in `61e4b7425`; its findings page says 0 controls under 44 px and 0 contrast failures after the fix, while this page still lists it as the next job. |

### Not replayed from the repo

- The old keeper build `assets/index-FBTcXqBv.js` and its 390 × 844 Chromium measurement were not
  rebuilt or replayed; the artifact and `dist/build.json` are untracked. The fix page's recorded
  before/after numbers and the current source were read instead.
- The historical docs/gates/preflight run on the target job's branch was not replayed; the current
  docs checks and `verify:gates` were run on this read's branch instead.
- The target job's local server, Playwright home cache and temporary queue-branch cleanup cannot be
  reconstructed from the tree; only the named `/tmp` paths were checked as absent.
- The post-fix re-walk in `TAP_AND_CONTRAST_PHONE_FIX_2026-12-18.md` was not replayed; its page,
  commit, test and source changes were read.
- No source state page, code, workflow, gate, ceiling, budget, prompt or live repo file was edited.

## PART 2 — FOR AI / DEVELOPERS

- **Basis:** fresh `origin/main` fetched and fast-forwarded at
  `3c04debb3e7b6d16e39cd295c650aec3be822512` (`3c04debb3`). The target state page has only commit
  `460c8e7b2` (`docs(state): record Shape 21 tap targets and contrast at phone width`, 2026-12-18
  23:01:26 UTC; 5 files, `+112/-1`) and is unchanged at the tip: 102 lines, 70 non-blank, 1,473
  words, 9,384 bytes, blob `8d66f5ac60a0207e57498c89e76af65a1651a7ef`.
- **Commit footprint of target job:** `docs/README.md`, `docs/agent/README.md`,
  `docs/agent/state/tap-and-contrast-phone-2026-12-18.md`,
  `docs/agent/team/wire/INDEX.md`, `docs/agent/team/wire/chats.md`; no source, test, gate, ceiling,
  budget, prompt or live-repo file.
- **Break 1 — Task wording rename:** `184ffd89a75655d371e79ba628c04445523fba84` (2026-12-19 07:11:09
  UTC, `Use Task wording instead of Chore across keeper copy`) changed
  `src/components/settings-sync/CalendarSection.tsx:652` to
  `Include tasks auto-generated from new breeding events` and `:664` to
  `Include manually created tasks`. Both old chore labels exist at `629ddbf38`; the page quotes them
  as the current exact accessible names.
- **Break 2 — doc-index count:** `npm run check:doc-index -- --dry-run` on `3c04debb3` reports
  `Missing docs/agent/README.md rows: 4` and lists missing rows for
  `docs/agent/state/findings-second-pass-2-2026-12-18.md`,
  `docs/agent/state/m4-c5-hub-imports-panel-2026-12-18.md`,
  `docs/agent/state/m4-c8-animal-editor-genetics-section-2026-12-18.md` and
  `docs/agent/state/main-deploy-domain-scan-2026-12-18.md`; it reports 8 missing
  `COVERAGE_DARK_LINES.md` rule links, matching the page's second count. It reports no missing row
  for the target page.
- **Break 3 — fix already landed:** `61e4b7425eac64c8584451eea6ed5bf947fe9b51` (2026-12-18 23:37:51
  UTC, `fix(phone): meet 44 px touch floor and selected Doe contrast`) changes
  `src/index.css`, `src/components/SettingsAndSyncScreen.tsx` and
  `src/components/pedigree/PedigreeCanvas.tsx`; it adds
  `src/components/__tests__/phoneTapAndContrastFix.test.tsx` and
  `docs/agent/findings/TAP_AND_CONTRAST_PHONE_FIX_2026-12-18.md`. The fix page lines 10–25 say
  `TAP-UNDER-44-1` and `CONTRAST-DOE-1` are closed and its fresh 390 × 844 re-walk records 0
  controls under 44 px and 0 contrast failures. The target page lines 10, 16 and 100–102 still
  present the fix as the next job and give no post-fix note; its old-build numbers at `629ddbf3`
  match fix page lines 13–19.
- **Other claims:** build commit `629ddbf38` is an ancestor of both `460c8e7b2` and HEAD; package
  version at `629ddbf38` is `0.1.0-alpha.3`; current preflight generation reports 31 steps and lint
  passes; target README rows and wire entry match; current docs checks and `verify:gates` pass.
- **What changed in this read:** only this findings page, one findings row in `docs/README.md`, one
  findings row in `docs/agent/README.md`, one `chats` wire entry and the rebuilt
  `docs/agent/team/wire/INDEX.md`; the target state page and all existing content were left alone.
