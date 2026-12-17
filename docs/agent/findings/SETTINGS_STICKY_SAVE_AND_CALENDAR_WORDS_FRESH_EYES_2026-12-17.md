SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# Settings sticky-save and calendar-words state page fresh-eyes read — 2026-12-17

**Last-Edited Timestamp:** 2026-12-17

## PART 1 — FOR HUMANS

This is a read-only check of
[`docs/agent/state/settings-sticky-save-and-calendar-words-2026-12-17.md`](../state/settings-sticky-save-and-calendar-words-2026-12-17.md)
on fresh `origin/main` `fa4286f84` (`fa4286f84c1397bb60afbffeee75eeda8af0b7c4`), fetched on
2026-12-17. All 98 lines (80 non-blank; 5,657 bytes) were read in one pass; no part was skipped.
Every path, count, command, gate, quoted word, defect claim and test claim was checked against the
current tree, the parent and fix commits, the source files, the focused tests, the gate list and
the README rows. The source page was not edited; docs only. No code, copy, gate, script, test or
workflow file changed.

**Result: 4 breaks.**

| Lines | What the page says | What the tree shows | Fix in one sentence | Fix status |
| --- | --- | --- | --- | --- |
| 41-42 | The three `SETTINGS-STICKY-SAVE-1` red tests "failed on the `Save App Preferences` button". | Running the fix test file against unchanged parent `f74def5ae` gives **4 failed \| 43 skipped**. Two tests fail on the Save button (`expected <button type="submit" …> to be null`), but the third fails on `expected undefined to deeply equal { preferredUnit: 'kg' }` because unit, depth and currency changes did not save; only the fourth fails because `Two-way` was not rendered. | Say two tests failed on the Save button, the third failed because unit/depth/currency did not save on change, and the calendar test failed because `Two-way` was absent. Fixed in `dd750cc23`. |
| 54 | Typed `Willow Bend Phone Check` "in Farm & Rabbitry Name". | The field label in `src/components/settings-sync/IdentitySection.tsx:135` is **`Farm / Rabbitry Name`**; all tests read that label, and no `Farm & Rabbitry Name` exists. | Change the field name to `Farm / Rabbitry Name`. Fixed in `dd750cc23`. |
| 62 | `npm run verify:gates` — "PASS (56 gates after `npm run knowledge:write`)". | `scripts/gates.json` had **56** entries at fix commit `2da8dd582`, but fresh `origin/main` has **57** entries; the extra entry is `verify:hands-off`. `npm run verify:gates` still exits 0 with PASS. | Say 56 gates at the fix commit and 57 now, or refresh the count to 57. Fixed in `dd750cc23`. |
| 64 | `npm run audit:docs -- --check` — "PASS (4,511 files, 70 READMEs, 0 findings)". | On fresh `origin/main` `fa4286f84` before this findings page and its README rows, `npm run audit:docs -- --check` exits 0 with **4,784 files scanned, 71 README(s), 0 finding(s)**. The check still passes with 0 findings. | Label the count as the fix-time measurement or refresh it to the current tree; keep PASS and 0 findings. Fixed in `dd750cc23`. |

### What matched

- Page shape and history: 98 lines, 80 non-blank, 5,657 bytes; `**Last-Edited Timestamp:** 2026-12-17`;
  one commit `2da8dd582` (2026-12-17T00:30:24Z), parent `f74def5ae`. Landing merge `c490fe152`
  (2026-12-17T00:31:29Z) names branch `queue-settings-sticky-save-and-calendar-words-2026-12-17`
  with parents `f74def5ae` and `2da8dd582`, matching line 7.
- Scope and files: `2da8dd582` changes 11 files: `KNOWLEDGE_BASE.md`, `docs/README.md`, the state
  page, four source files (`SettingsAndSyncScreen.tsx`, `useSettingsSyncBindings.tsx`,
  `IdentitySection.tsx`, `CalendarSection.tsx`), and four tests under `src/components/__tests__/`
  (`settingsAndSyncScreenFlows.render.test.tsx`, `healthAndSettingsPanels.render.test.tsx`,
  `saveFailureNotice.settingsPanels.render.test.tsx`, `identitySection.render.test.tsx`). The Files
  touched list matches. No budget, ceiling, gate, prompt, scorecard, deploy file, `AskKim/Pedigree`
  file or keep file changed.
- Defect and fix: parent `f74def5ae` has the `sticky bottom-4 z-20` bar and `Save App Preferences`
  button; theme, colour, logo and low-memory handlers already call `onUpdateSettings`. Current
  `SettingsAndSyncScreen.tsx` has no sticky bar or Save button, and `SaveFailureNotice
  scope="settings"` sits after `AdminBuildStamp` and before the overview and form. All identity
  text inputs in `IdentitySection.tsx` have `onBlur={saveIdentityPreferences}`; its patch trims the
  fields, falls back to `My Workspace` and keeps `workspaceNameOnboarded: true`. The returned
  setters for units, currency, both species picks, generations, image preset, display checkboxes,
  OPFS offload, Judge's Notebook and print photo are all wrapped in save handlers with saved
  feedback.
- Calendar words: `CalendarSection.tsx:144` renders `Two-way` and lines 155-156 render the exact
  two-way sentence quoted at lines 34-35; no `Outgoing` text remains in the card, and the test
  checks `Two-way`, the sentence and no `Outgoing` wording.
- Tests and checks: the stated 9 focused files pass with **272 tests passed** (9 files) on current
  main. The red command reproduces **4 failed | 43 skipped** on unchanged parent source; the test
  file has 47 tests and the four defect-id titles claimed in Part 2. `npx tsc --noEmit` exits 0 on
  current main, and `npm run verify:gates` passes. The `saveFailureNotice` test checks the settings
  short line is above the form, not in a sticky bottom bar, and no Save button exists.
- Rows: the source page row exists at `docs/README.md:150` (added by `2da8dd582`) and
  `docs/agent/README.md:305`. The page makes no landing-record or next-step claim.

### Notes

- The red failure count and skip count were checked with the fix test file on a temporary worktree
  at `f74def5ae`; the third `SETTINGS-STICKY-SAVE-1` failure is the missing auto-save, not the Save
  button. This is a wording break, not a code defect.
- The gate count was 56 at `2da8dd582`; `scripts/gates.json` later gained `verify:hands-off`, giving
  57 entries on fresh main. The source page's PASS status still holds.
- The source page's historical browser look at 390 × 844 and 1280 × 900 was not rerun. The code and
  tests support the absence of the Save bar/button, the saved notice, the saved value on blur and
  the `Two-way` card; the field name at line 54 is the mismatch found there.

## PART 2 — FOR AI / DEVELOPERS

**Basis.** Fresh `origin/main` `fa4286f84c1397bb60afbffeee75eeda8af0b7c4` (`fa4286f84`), fetched
2026-12-17. The source page is 98 lines (80 non-blank), 5,657 bytes, last committed in
`2da8dd58262aee6acb9084f67e69553421497bdc` (2026-12-17T00:30:24Z) on branch
`queue-settings-sticky-save-and-calendar-words-2026-12-17` from parent `f74def5ae`. Read-only on the
source page; docs only.

**Evidence read.**
- `docs/agent/state/settings-sticky-save-and-calendar-words-2026-12-17.md` (98 lines),
  `docs/README.md`, `docs/agent/README.md`.
- `src/components/SettingsAndSyncScreen.tsx`, `src/components/SaveFailureNotice.tsx`,
  `src/components/settings-sync/useSettingsSyncBindings.tsx`,
  `src/components/settings-sync/IdentitySection.tsx`,
  `src/components/settings-sync/CalendarSection.tsx`,
  `src/components/settings-sync/SpeciesStandardsSection.tsx`,
  `src/components/settings-sync/AppearanceSection.tsx`,
  `src/components/settings-sync/StorageMemorySection.tsx`,
  `src/components/settings-sync/SettingsOverviewPanel.tsx`.
- Tests: `src/components/__tests__/settingsAndSyncScreenFlows.render.test.tsx`,
  `healthAndSettingsPanels.render.test.tsx`,
  `saveFailureNotice.settingsPanels.render.test.tsx`,
  `identitySection.render.test.tsx`, plus the five focused files listed at lines 46-47.
- `scripts/gates.json`, `scripts/run-gates.ts`, git history, parent `f74def5ae`, fix `2da8dd582`
  and landing merge `c490fe152`.

**Probes run.**

| Check | Result |
| --- | --- |
| `git rev-parse HEAD`, source page `wc -l -c`, non-blank count | `fa4286f84c1397bb60afbffeee75eeda8af0b7c4`; 98 lines, 5,657 bytes, 80 non-blank |
| `git log --follow --format='%H %cI %s'` on the source page | one commit `2da8dd58262aee6acb9084f67e69553421497bdc` (2026-12-17T00:30:24Z), parent `f74def5ae` |
| `git show --name-only 2da8dd582` | 11 files: 4 source, 4 tests, `KNOWLEDGE_BASE.md`, `docs/README.md`, state page |
| `git show -s --format='%h %P %cI %s' c490fe152` | merge of `f74def5ae` and `2da8dd582`, 2026-12-17T00:31:29Z, branch `queue-settings-sticky-save-and-calendar-words-2026-12-17` |
| Parent source search for sticky bar/button | `SettingsAndSyncScreen.tsx:305` has `sticky bottom-4 z-20`; line 319 has `Save App Preferences`; current source has neither |
| Current source checks: `SaveFailureNotice`, identity `onBlur`, wrapped setters, calendar strings | notice after `AdminBuildStamp`; all 10 identity text inputs have `onBlur={saveIdentityPreferences}`; all listed setters wrapped; `Two-way` at `CalendarSection.tsx:144` and sentence at 155-156 |
| `rg -n "Farm & Rabbitry Name\|Farm / Rabbitry Name" src` | only `Farm / Rabbitry Name` exists (`IdentitySection.tsx:135` and tests); no `Farm & Rabbitry Name` |
| Red worktree at `f74def5ae` with `2da8dd582` test file, exact command | exit 1 — 4 failed \| 43 skipped (47); two failures on Save button, one on `expected undefined to deeply equal { preferredUnit: 'kg' }`, one on missing `Two-way` |
| Current focused tests (9 files) | 9 files passed, 272 tests passed |
| Current `npx tsc --noEmit` | exit 0 |
| Current `npm run verify:gates` | exit 0 — PASS |
| `scripts/gates.json` entry counts | 56 at `2da8dd582`; 57 at `fa4286f84`; diff adds `verify:hands-off` |
| Current `npm run audit:docs -- --check` | exit 0 — 4,784 files scanned, 71 README(s), 0 finding(s), before this findings page and its README rows |
| Current `npm run verify:agent-doc-links` | exit 0 — 3,782 links across 599 file(s), 142 fragments, before this findings page and its README rows |
| README rows | `docs/README.md:150` and `docs/agent/README.md:305` |
| Standing checks after edits | `npm run audit:docs -- --check`, `npm run verify:agent-doc-links`, `git diff --check`; results in the landing report |

**Coverage.**

| Lines | Checked | Result |
| --- | --- | --- |
| 1-8 | SPDX header, title, Last-Edited date, branch, defects | match; single fix commit, branch merge, parent and defect ids match |
| 10-20 | Defects: sticky bar/button; calendar Outgoing wording | match parent code; theme/colours/logo/low-memory already saved |
| 22-35 | What changed: bar removed, notice moved, auto-save fields, calendar sentence | match current source; all listed setters wrapped and sentence exact |
| 37-47 | Red-first command and counts; green 9 files / 272 tests | command and counts match; failure reason at 41-42 breaks on the third SETTINGS test |
| 48-56 | Browser look: no Save bar/button, saved notice, field name, Two-way badge | code supports except line 54 names `Farm & Rabbitry Name` instead of `Farm / Rabbitry Name`; historical browser run not repeated |
| 58-64 | Checks: tsc, build, gates, bundle budget, audit | tsc current exit 0; gates PASS current but 56 count is stale (57 now) at 62; audit PASS but 4,511/70 count is stale (4,784/71) at 64; build and bundle budget not rerun |
| 66-82 | Files touched and scope exclusions | 11 commit files match; no excluded area changed |
| 84-98 | Part 2 hook, patch, setters, identity blur, tests, save-failure check | match source and tests |

**Checks for this findings page.** `npm run audit:docs -- --check`,
`npm run verify:agent-doc-links` and `git diff --check` run on this branch before landing; results
are in the landing report. This read changed no source page, code, copy, gate, script, test or
workflow. The next job it reveals is the fix round for these four source-page breaks.
