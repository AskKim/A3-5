SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# State — one Tab stop per Sire / Dam listbox (LISTBOX-ONE-TAB-1), 2026-12-21

**Last-Edited Timestamp:** 2026-12-21
**Job:** `LISTBOX-ONE-TAB-1`, work order from Dana (Buffy D) at 2026-12-21 08:58 CST, row in `AskKim/staging` `plans/workorder-siredam-listbox-1.yaml`. The `TAB-ORDER-LONGEST-FORM-1` walk (2026-12-21) found 328 Tab stops on the Edit animal form, 292 of them Sire and Dam option buttons.
**Base:** fresh `AskKim/A3-5` `origin/main` `1b8c9d95c` (includes landed fix commit `3de1c1bba`).
**Build stamp (walk):** keeper build served from `dist/` at base `/`: `assets/index-C1VBheuy.js`, `commit: 1b8c9d95`, `builtAt: 2026-12-21T15:19:20.861Z`, `appVersion: 0.1.0-alpha.4`, `dev: false`. Walked in headless Chromium at 390 × 844 and 1280 × 900, keyboard only after setup.

## PART 1 — FOR HUMANS

### What changed

On the Edit animal form, the Sire list and the Dam list are each one Tab stop instead of 146. The 292 option buttons left the Tab order, so the form drops from 328 Tab stops to 36. The keeper uses ArrowDown and ArrowUp inside each list and Enter or Space to pick the focused option.

- Sire stays the first Tab stop and Dam the second, so Tab still moves between the two fields in order.
- The option text, the labels, the list look, the screen reader roles and labels are unchanged at 390 and 1280.
- No modal, button, route or new component was added.

### Red-first test

`src/components/__tests__/parentPickerCases.render.test.tsx`, suite `SearchableParentPicker tab stop`: every option button has `tabIndex` of -1, the input keeps `tabIndex` 0, ArrowDown and ArrowUp move the active option, and Enter and Space each pick the highlighted option. It failed before the change (option buttons were tabbable) and passes after.

### Browser look

Walked the Edit animal dialog on the keeper build at 390 × 844 and 1280 × 900 with the sample herd:

- 36 Tab stops forward and 36 in reverse (was 328; 328 minus the 292 option buttons); no invisible, out-of-order, skipped, lost or off-screen stops.
- Sire is stop 23 and Dam is stop 26, so Sire stays first and Dam second.
- Each open list shows its option buttons with `tabIndex` -1 and `role="option"`; Tab leaves the field for the `Clear` chip, not an option row.
- ArrowDown, ArrowDown and ArrowUp move the highlight through the options; Enter and Space each pick the highlighted option.
- A real Sire (`Redwood Sterling N3-7`) and a real Dam (`Timberline Velvet N4-14`) were picked by keyboard and saved; both chips stayed after reopening the dialog and after a full page reload, so the picked values save.
- The Sire list stayed open with the same option text, labels and look as before; screenshots `/tmp/listbox-390.png` and `/tmp/listbox-1280.png` were taken with the list open.
- No page or console errors. `scrollWidth` equalled `innerWidth` at both widths (390 and 1280).

### Not proven

Real phone on-screen keyboard, native screen reader and voice control were not driven.

## PART 2 — FOR AI / DEVELOPERS

- **Source change:** `src/components/SearchableParentPicker.tsx` — both option buttons (the `Unknown or outside herd` row and each animal row) now carry `tabIndex={-1}`; Enter and Space both pick the highlighted option (Space was added to the existing Enter path). No change to option text, labels, look, roles or virtualisation.
- **Test:** `src/components/__tests__/parentPickerCases.render.test.tsx` extended in the existing `SearchableParentPicker tab stop` suite; `src/components/__tests__/parentPickerAndMemory.test.ts` already covered arrow/Enter keyboard behaviour and still passes.
- **Checks:** `npx tsc --noEmit` PASS; focused tests (`parentPickerCases.render.test.tsx`, `parentPickerAndMemory.test.ts`) 7/7 PASS; `npm run verify:gates` PASS; `npm run build` PASS (keeper build `assets/index-C1VBheuy.js`, 127 precache entries, 4617.75 KiB); `git diff --check` clean.
- **Re-walk 2026-12-22 (fresh `origin/main` `765f40b49`, keeper build `dist/`):** both folds open, fresh profile, sample herd: 36 Tab stops forward at 390 × 844 and 36 at 1280 × 900; 0 option buttons in the Tab order. Sire and Dam picked by keyboard (ArrowDown then Enter for Sire `Redwood Sterling N3-7`, ArrowDown then Space for Dam `Timberline Velvet N4-14`) and saved; both parents stayed after a full page reload. `npx tsc --noEmit`, the 2 focused test files (7/7), `npm run verify:gates`, `npm run build` and `git diff --check` all pass.
- **Staging / wire:** plan moved to `plans/completed/` in `AskKim/staging`; dana wire line appended.
- **Not changed:** no gate, ceiling, budget, master prompt, `release.yml`, `deploy-pages.yml`, live deploy, `AskKim/Pedigree` or `AskKim/A3-6` change. No new component, modal, button or route.
