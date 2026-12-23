SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# PEDIGREE-PICKER-SEARCH-1 — Pedigree picker search on a 1,500-animal herd — 2026-12-22

**Last-Edited Timestamp:** 2026-12-22
**Job:** `PEDIGREE-PICKER-SEARCH-1` from shape 22 (`AskKim/staging` `plans/workorder-pedigree-picker-search.yaml` at `0eeadeb4a9`).
**Base:** fresh `AskKim/A3-5` `origin/main` `0deee8e66`.
**Code commit:** `24445160e` (code and tests); docs commit carries this state page, its index rows and the wire entry; landed through the Merge Train.
**Build walked:** local keeper build (`npm run build`, base `/`), entry `assets/index-BotZkb4v.js`, `builtAt` `2026-12-22T17:13:41.747Z`, `commit` `0deee8e6`, `appVersion` `0.1.0-alpha.4`, `dev` `false`, PWA precache 125 entries / 4637.68 KiB (budget 125 entries / 4640 KiB of the unchanged 4643 KiB ceiling). The walk ran on commit `0deee8e6` before merge `4a5036f13`.
**Herd walked:** **1,500 animals** (1,035 active, 465 archived) from `docs/fixtures/mock-herds/stonebridge-rabbitry-large.json` (Stonebridge Rabbitry, 3,716,286 B), loaded into a fresh browser profile with the seed shape from `docs/agent/memory-map/seed.mjs` (fixture JSON written to IndexedDB `pedigree_local_db` → `sqlite_files` → `pedigree_fallback_json` with scripts blocked, then the keeper boot built its own SQLite image).
**Browser:** Playwright 1.65.2, headless Chromium 159, served on loopback `http://127.0.0.1:3001/`. At 390 × 844: Android phone UA, touch on, mobile on, DPR 2. At 1280 × 900: desktop viewport. Fresh persistent profile seeded per width; 0 app console errors or page errors after seeding.

## PART 1 — FOR HUMANS

### Result

**The Pedigree `Choose a rabbit` picker is now a search field, not a 1,500-option native select.** One animal among 1,500 is chosen by typing part of its name or its Ear Number / ID. The Active Herd and Archived / Pedigree Ancestors groups stay, the chosen animal shows by name and ID, and the same Pedigree chart opens for it.

| Picker route | 2026-12-22 before | Now, 390 × 844 touch | Now, 1280 × 900 keyboard |
| --- | --- | --- | --- |
| `SB-0205` → Stonebridge Rabbitry Alder Breezy (Active) | 2 taps + 33 keypresses (or scroll 1,500 options) | **3 taps + 7 keys** (Pedigree nav, field, 7 characters, option) | **2 taps + 8 keypresses** (Pedigree nav, field, 7 characters, Enter) |
| `Alder Breezy` (name filter) | same | 1 filtered option; 12 typed characters, same taps (3 taps + 12 keys) | 1 filtered option; 12 typed characters + Enter (2 taps + 13 keypresses) |
| `SB-0099` → Stonebridge Rabbitry Alder Cinder (Archived) | 2 taps + 33 keypresses | same search flow; Archived / Pedigree Ancestors group shown, option has `Archived` badge, chart opens Alder Cinder | same flow; group shown, chart opens Alder Cinder |

### What was seen in the app

- On the 1,500-animal herd, the picker is an `<input type="search" role="combobox" id="pedigree-subject-select">` with accessible name `Choose a rabbit` and placeholder `Search rabbit by name or Ear Number / ID...`.
- Typing `SB-0205` filtered the open list to 1 option: `Stonebridge Rabbitry Alder Breezy (SB-0205) · Rex`. Choosing it kept the URL on `/pedigree/`, showed the full summary chip `Stonebridge Rabbitry Alder Breezy (SB-0205)`, and opened the chart `Stonebridge Rabbitry Alder Breezy 4-generation pedigree chart...`.
- Typing `SB-0099` filtered to 1 option under the `Archived / Pedigree Ancestors` group header with the `Archived` badge: `Stonebridge Rabbitry Alder Cinder (SB-0099) · Mini Rex — Archived`. Choosing it opened the chart `Stonebridge Rabbitry Alder Cinder 4-generation pedigree chart...`.
- Typing `Alder Breezy` filtered to 1 option in the desktop profile.
- After choosing, the list closes and the chosen chip wraps the full name at 390 wide. No console errors or page errors after seeding.

### Screenshots

One per width, in `docs/agent/state/PEDIGREE-PICKER-SEARCH-1-2026-12-22/`:

| File | Shows |
| --- | --- |
| `pedigree-picker-search-390.webp` | 390 × 844 touch: search field with `SB-0205`, one matching option under `ACTIVE HERD`, summary chip `Stonebridge Rabbitry Alder Breezy (SB-0205)` and the 4-generation chart below. |
| `pedigree-picker-search-1280.webp` | 1280 × 900 desktop: search field with `SB-0205`, one matching option, summary chip and chart. |

## PART 2 — FOR AI / DEVELOPERS

- **Component changed:** `src/components/pedigree/PedigreeControlsPanel.tsx` draws the picker today, as a native `<select id="pedigree-subject-select">`. It now renders the existing `SearchableParentPicker` pattern with `id="pedigree-subject-select"`, `label="rabbit"`, `inputAriaLabel="Choose a rabbit"`, `candidates={animals}`, `groups={subjectGroups}` and the same `onChange={handleSelectRootFromDropdown}` chart path. The old `sm:hidden` label helper is no longer needed because the selected chip wraps the full name.
- **Pattern reuse:** `src/components/SearchableParentPicker.tsx` gained an optional `groups?: Array<{ label: string; candidates: Animal[] }>` prop (group headings in the virtual window, group headers skipped by keyboard navigation) and an optional `inputAriaLabel` prop. With neither prop, existing ParentPicker callers keep the old behaviour and existing tests pass unchanged.
- **Groups:** `Active Herd` from active animals and `Archived / Pedigree Ancestors` from `isAnimalArchived` animals, in that order. The list is virtualized with `useVirtualWindow` and `stepEnabledComboboxIndex` (same as the pattern). Filtering uses the pattern's `matchesParentCandidateQuery`, which includes `name` and `tattoo` (Ear Number / ID), plus breed, variety and registration number.
- **CSS:** `src/index.css` at phone and high-zoom widths now keeps the search input's left/right padding so the magnifier and clear icons do not cover the text.
- **Tests:** `src/components/__tests__/pedigreeExplorer.render.test.tsx` updated the old select/optgroup tests and added one test that filters by Ear Number and name and chooses the match. Focused run: 4 files / 62 tests PASS (`pedigreeExplorer.render.test.tsx`, `parentPickerCases.render.test.tsx`, `parentPickerAndMemory.test.ts`, `pedigreeScreenModes.render.test.tsx`).
- **Checks on the branch tip:** `npx tsc --noEmit` PASS; `npm run build` PASS (keeper precache 125 entries / 4637.68 KiB); `npm run verify:chunks` PASS (106 chunks, 605 static edges, largest 369 KiB, precache 125 entries / 4640 KiB, boot 21 chunks / 1190 KiB); `npm run verify:bundle-budget` PASS both directions (dev preview 132 entries / 4960 KiB of the unchanged 4961 KiB ceiling; keeper 125 entries / 4640 KiB of the unchanged 4643 KiB ceiling, no ceiling raised); `npm run verify:gates` PASS; `npm run verify:landing-tree` PASS; `git diff --check` PASS.
- **Not touched:** no other picker's default behaviour, no route, no stored record, no gate, cap, ceiling, chunk budget, boot lock or deploy file; no keeper-facing text shortened. Claim released on the wire in the same turn.
