SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# WALK-BEHAVIOUR-1 — early Breed Enter, pedigree picker order, Herd nav record — 2026-12-22

**Last-Edited Timestamp:** 2026-12-22
**Job:** `WALK-BEHAVIOUR-1`, the other three findings from the V3 gate rehearsal walk (chat 3a2afb67, turn ebad5445 section 3).
**Base:** fresh `origin/main` `992d2160e`.
**Commit:** `192392e5a` (code and tests); docs commit carries this state page and the index rows. Landing through the Merge Train.

## PART 1 — FOR HUMANS

### The three problems, in the walk's own words

1. **B1 — Enter in the Breed field saves the whole form early.** "In `BreedPicker.tsx`, Enter only calls `preventDefault()` when an option is highlighted with the arrow keys. Type 'New Zealand' with one filtered match and press Enter, and the Add Rabbit form submits before Variety, Weight or Parents are filled. Fix: when the list is open and Enter is pressed with a single match, or with no highlighted option and an exact or single match, call `preventDefault()` and choose that match. Enter must not submit the form while the picker list is open. Enter on an empty or closed picker keeps today's behaviour. Check at 390 x 844: type 'New Zealand', Enter, and confirm the form is still open, the breed is set, and no animal was saved."
2. **B2 — Pedigree "Choose a rabbit" lists all 294 animals, with the 282 archived mixed in.** "Kim's herd order is Active, then Archived, then Retired as a flag on an active animal. Smallest fix: group the options, Active animals first, then Archived animals at the end under an optgroup label. Do not remove archived animals from the list. Keep the current default selection. If the native select still scrolls too long, say so in the state page; do not rebuild it into a new component now."
3. **B3 — Tapping Herd in the bottom nav after Import/Export reopens the last animal record.** "The same happens after switching tabs. Fix: tapping Herd always clears the open animal record and shows the list. Back from a record still returns to the list as today."

Not touched: anything WALK-WORDS-1 changed, the Tag/Tattoo merge, the likely-match block, the choice labels.

### Measurements before

Measured in the dev app at 390 × 844 with the sample Rabbit herd, after adding a baseline test animal (`Baseline Early Save`, no ID) to fill the required Name field.

| Check | 390 × 844 before |
| --- | --- |
| B1 Breed list | `New Zealand` list open with 1 option (`New Zealand`) |
| B1 after Enter | Add Rabbit dialog closed; toast `Baseline Early Save (No ID) saved.`; Herd Active count 11 → 12 (animal saved) |
| B2 Choose a rabbit | Native select had 294 options: optgroup `Active Herd` (12) first, optgroup `Archived / Pedigree Ancestors` (282) last; default selected first active animal. Grouping is already present on fresh `992d2160e` (from `fb1e42726`), so no B2 code change is needed. The native select still carries 294 rows and scrolls long; not rebuilt now. |
| B3 record → Import/Export → Herd nav | URL `/herd/`, but the open record `Baseline Early Save` reopened (`No ID · Rabbit · Active`, `Birth Date Unset`) instead of the herd list |

### Measurements after

Measured in the dev app at 390 × 844 with the same sample Rabbit herd and baseline test animal, on the code commit `192392e5a`. The walk ran on commit `192392e5a` before merge `44b967569`.

| Check | 390 × 844 after |
| --- | --- |
| B1 Breed list | `New Zealand` list open with 1 option (`New Zealand`) |
| B1 after Enter | Add Rabbit dialog stayed open; Breed value `New Zealand`; list closed; no save toast; Herd Active count stayed 12 (no animal saved) |
| B2 Choose a rabbit | Unchanged from before: native select 294 options, optgroup `Active Herd` (12) first and `Archived / Pedigree Ancestors` (282) last, default selected first active animal. The native select still holds 294 rows and scrolls long; no rebuild now. |
| B3 record → All Species → Open Import / Export → Herd nav | URL `/import-export/` then Herd bottom nav → `/herd/`; the record did not reopen; Herd list controls shown (`Sort Herd Animals`), Active (12) |
| B3 Back from record | Opened `Cinnamon Hollow Ember` (`NZR-104`), pressed Back, returned to the herd list |

### New sentences

None. No keeper sentence was added or changed, so nothing is waiting on Bea.

### Checks and commit

- Focused tests: 5 files / 86 tests PASS (`breedPicker.test.tsx`, `breedPickerArms.render.test.tsx`, `breedPickerFocusOrder.test.tsx`, `moduleGating.render.test.tsx`, `pedigreeExplorer.render.test.tsx`).
- `npm run lint`: PASS.
- `npm run verify:gates`: PASS.
- `npm run verify:bundle-budget`: PASS both directions, no ceiling raised (measured on commit `192392e5a` before merge `44b967569`).
  - Dev preview build, base `/A3-5/`: 115 chunks / 673 edges / 134 entries / 4955 KiB precache, boot 23 chunks / 1203 KiB.
  - Keeper build, base `/`: 107 chunks / 627 edges / 127 entries / 4642 KiB precache of the unchanged 4643 KiB ceiling (1 KiB under), boot 23 chunks / 1200 KiB. No ceiling was raised.
- Code commit `192392e5a`, with the docs commit carrying this page, the index rows and the wire entry.
- Browser checks: B1 at 390 × 844 stays open with the breed set and no save; B3 at 390 × 844 after Import/Export shows the herd list and Back still returns to the list; B2 at 390 × 844 shows the two optgroups with archived options last.

## PART 2 — FOR AI / DEVELOPERS

- **B1 file:** `src/components/BreedPicker.tsx`, inside the input `onKeyDown` Enter branch. With `listOpen`: a highlighted option still wins; otherwise when `query` is non-empty, an exact case-insensitive match or the only filtered match is chosen and `preventDefault()` runs; several matches with no highlight only prevent the submit; an empty query (empty picker) or closed list keeps the old behaviour. Tests in `src/components/__tests__/breedPicker.test.tsx` cover single match, exact match among several, ambiguous non-submit and empty picker.
- **B2 files:** none changed. `src/components/pedigree/PedigreeControlsPanel.tsx` already renders `Active Herd` and `Archived / Pedigree Ancestors` optgroups from `isAnimalArchived`, and `pedigreeExplorer.render.test.tsx` already pins the grouping. Verified on fresh `992d2160e`; retained as is.
- **B3 file:** `src/App.tsx`, `handlePrimaryNavClick` calls `store.setSelectedAnimalId(null)` whenever the target is `ROUTES.herd` before the existing home/species and `setRoute` paths. Both PrimaryNav and MobileBottomNav share this handler, and Back from a record still clears the selection through its existing path. Test in `src/components/__tests__/moduleGating.render.test.tsx`.
- **Not touched:** WALK-WORDS-1 changes, the Tag/Tattoo merge, `findLikelyNameMatch`, the choice labels.
