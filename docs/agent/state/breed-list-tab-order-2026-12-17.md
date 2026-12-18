SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# State — the open Breed list stays out of the Tab order

**Last-Edited Timestamp:** 2026-12-17
**Chat:** Freebuff (this chat)
**Branch:** `freebuff/0235c0d7f343d1fc039b9708`
**Base:** fresh `origin/main` `8af736459`, fetched 2026-12-17
**Job:** idle-work Tier B fix from job 6 Row 1 defect (`R3-3`) in
`ADD_ANIMAL_TAB_ORDER_2026-12-15.md` — retired 2026-12-18; carried by docs/agent/state/add-animal-focus-2026-12-17.md, docs/agent/state/breed-list-tab-order-2026-12-17.md and docs/agent/state/keyboard-lower-field-2026-12-17.md
**Images:** [`./breed-list-tab-order-2026-12-17/`](./breed-list-tab-order-2026-12-17/)

## PART 1 — FOR HUMANS

Idle-work job 6 proved that focusing the `Breed` field on the Add Rabbit Record form opens the
breed list and puts all 57 option buttons into the Tab order. A keyboard user had to press Tab 59
times to get from `Breed` to `Variety / Color`. This Tier B job fixes that Row 1 defect with a
failing check first.

### Red first, then green

- The new test `keeps the open breed options out of the Tab order (R3-3)` in
  `src/components/__tests__/animalEditorSpeciesFields.render.test.tsx` failed on the unmodified
  tree: the open list had 57 option buttons whose `tabIndex` was `0`, so
  `options.every((option) => option.tabIndex === -1)` was false. Result: 1 failed | 11 passed
  (12 tests).
- After the fix the focused files passed: 3 files, 18 tests passed (`animalEditorSpeciesFields`,
  `breedPicker`, `breedPickerArms`).

### What changed

- `src/components/BreedPicker.tsx` now gives each `role="option"` button and the scrollable
  listbox `tabIndex={-1}`. The 57 options stay out of the Tab order while the combobox keeps
  focus, moves the active option with ArrowUp / ArrowDown / Home / End and picks it with Enter.
- The listbox also gets explicit `tabIndex={-1}` because Chromium adds scrollable containers to
  the Tab order by default; without it, Tab from the toggle button landed on the listbox itself.
- `docs/agent/findings/ADD_ANIMAL_TAB_ORDER_2026-12-15.md` records the answer under `R3-3`.
- No other wording, control, focus trap, gate, ceiling or budget changed. The separate
  `Open` / `Close Breed options` toggle button stays a focusable button, so the combobox-plus-button
  split stays open.

### Browser look at 390 × 844 and 1280 × 900

Local dev preview served from this branch on port 3003, opened in the chat browser at 1280 × 900
and 390 × 844 after an empty Rabbit workspace setup, then `Register First Rabbit` opened the
`Add Rabbit Record` dialog:

- At both widths, clicking `Breed` opened the list with 57 `role="option"` buttons; every option
  and the listbox reported `tabIndex = -1`.
- At 1280 × 900, two real Tab presses from the `Breed` combobox went to `Close Breed options`,
  then to the `Variety / Color` input. The 57 options were skipped. At 390 × 844 with the list
  open, all 57 options reported `tabIndex = -1`, and Tab from the combobox went through the
  toggle button to `Variety / Color` with no option stop.
- ArrowDown twice highlighted `American Fuzzy Lop`, and Enter picked it, filled the combobox and
  closed the list.
- Console errors: 0.
- Screenshots:
  [`breed-list-390.png`](./breed-list-tab-order-2026-12-17/breed-list-390.png) and
  [`breed-list-1280.png`](./breed-list-tab-order-2026-12-17/breed-list-1280.png) show the open
  list with a keyboard-highlighted option.

### Checks

- `npx vitest run src/components/__tests__/animalEditorSpeciesFields.render.test.tsx` — red
  before the fix (1 failed | 11 passed), green after with the two BreedPicker files (18 passed).
- `npx tsc --noEmit` — exit 0.
- `npm run verify:gates` — PASS.
- `npm run audit:docs -- --check` — PASS.
- `npm run build` — PASS.
- `npm run verify:chunks` and `npm run verify:hidden-omission` — PASS.
- Recorded before landing: `npm run verify:coverage` stays CI-owned for this routine change.

### Files touched

- `src/components/BreedPicker.tsx` (`tabIndex={-1}` on the listbox and each option)
- `src/components/__tests__/animalEditorSpeciesFields.render.test.tsx` (red-first Tab-order test)
- `KNOWLEDGE_BASE.md` (if regenerated when source line counts moved)
- `docs/agent/findings/ADD_ANIMAL_TAB_ORDER_2026-12-15.md` (R3-3 answer note)
- `docs/agent/state/breed-list-tab-order-2026-12-17.md` (this page)
- `docs/agent/state/breed-list-tab-order-2026-12-17/` (two screenshots)
- `docs/README.md` (state page row)
- `docs/agent/team/wire/chats.md` and `docs/agent/team/wire/INDEX.md` (one chat wire entry)

### Next job revealed

The remaining open job 6 defect is `R3-1`: an opened phone keyboard with a lower field focused
leaves that field behind the footer.

## PART 2 — FOR AI / DEVELOPERS

- **Defect:** `R3-3` in `docs/agent/findings/ADD_ANIMAL_TAB_ORDER_2026-12-15.md` — the Breed
  combobox opened its list on focus and rendered 57 `role="option"` buttons in the Tab order
  (`tabIndex=0`), so Tab took 59 presses from `Breed` to `Variety / Color`.
- **Source:** the listbox markup lives in `src/components/BreedPicker.tsx` (rendered by
  `AnimalEditorSpeciesFields.tsx`). The fix adds `tabIndex={-1}` to the listbox container and to
  each option button. The listbox uses the `aria-activedescendant` pattern, where the combobox
  input keeps DOM focus and `aria-activedescendant` names the highlighted option.
- **Test:** `keeps the open breed options out of the Tab order (R3-3)` focuses the `Breed`
  combobox in `AnimalEditorSpeciesFields`, asserts 57 options, asserts the listbox has
  `tabindex="-1"`, asserts every option has `tabIndex === -1`, and collects the tabbable controls
  between `Breed` and `Variety / Color` to assert the only stop between them is the
  `Close Breed options` button. On the unmodified tree it failed at the option `tabIndex` check.
- **Extra browser finding:** Chromium makes scrollable containers keyboard-focusable, so the
  `overflow-y-auto` listbox was an implicit Tab stop even before the option fix; explicit
  `tabIndex={-1}` on the listbox removes that stop.
- **Browser evidence:** dev server (`npx vite --host 0.0.0.0 --port 3003 --strictPort`) with the
  chat preview host allowed; Cloud browser tab at 1280 × 900 and 390 × 844; two screenshots under
  `breed-list-tab-order-2026-12-17/`. The dev banner shows `uncommitted changes` because the fix
  was not committed yet during the look.
- **Commits and landing:** recorded in the chat's wire entry and landed through the `queue-*`
  Merge Train on `main`.
