SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# State — Focus and Tab fixes in Add Rabbit / Edit Rabbit (2026-12-21)

**Last-Edited Timestamp:** 2026-12-21
**Job:** Defect set from `docs/agent/findings/FOCUS-TAB-ORDER-2026-12-21.md`, rule `FOCUS-ADD-RABBIT-1`, from Bea on 2026-12-21.
**Base:** fresh `origin/main` `f53822653` in `AskKim/A3-5`.

## PART 1 — FOR HUMANS

All five fixes are in `AnimalEditorModal` and `BreedPicker`. No keeper-facing wording changed. This is behaviour, focus and scroll only. No gate, ceiling, budget, master prompt, `release.yml`, live deploy, `AskKim/Pedigree` or `AskKim/A3-6` was touched. No `AskKim/staging` row was claimed.

**1. Duplicate ear-number warning (`FOCUS-ADD-RABBIT-1`).** When the warning appears, the form scrolls it into view and puts focus on its `Save anyway` button. Pressing `Save Rabbit` again while the warning is open runs the duplicate check again and asks again; it does not save. `Save anyway` still saves.

**2. Blank-breed warning (`FOCUS-ADD-RABBIT-4`).** When the warning appears, focus moves to `Go Back`. The warning now sits after the action row in DOM order (with flex order keeping it above the row on screen), so forward Tab from `Save Rabbit` reaches `Go Back`, then `Save Anyway`.

**3. Unsaved-changes ask (`FOCUS-ADD-RABBIT-3`).** The ask row takes focus when it opens, outside the form's Tab order. `Keep editing` returns focus to the field the keeper was typing in. The typed value is kept.

**4. Breed and Variety lists (`FOCUS-ADD-RABBIT-2`).** A listbox closes on blur when focus moves to another control. Only one listbox is open at a time, including opening another picker with its arrow. Escape closes the topmost open list first and stops there; the dialog only sees Escape after no list is open.

**5. Already-working items checked.** The same dialog still passes: the main focus trap (Tab from `Save Rabbit` wraps to `Close modal`, then `Animal Name`; Shift+Tab from `Animal Name` goes to `Close modal`), focus restore to the `Add Rabbit` button after Escape, missing-name refusal focusing `Animal Name` with its sentence, blank-breed `Go Back` focusing `Breed`, birth-date month/day/year stops with the hidden date input out of Tab order, and the `+ Choose photos` button as the photo picker stop (the hidden file input is `display: none`).

**Not proven:** real phone on-screen keyboard, native OS date picker, conditional Sold/Deceased/Cull fields and the nested ear-collision dialog focus trap were still not driven. No keeper wording was changed.

## PART 2 — FOR AI / DEVELOPERS

- **Root causes and fixes:**
  - `src/components/AnimalEditorModal.tsx`: refs and effects for the duplicate warning (`scrollIntoView` plus focus `Save anyway`), the blank-breed warning (focus `Go Back` via `EditorWarningAction.buttonRef`), and the discard ask row (`tabIndex={-1}` focus on open); the duplicate check no longer skips when `pendingDuplicateTattoo` is already set; `onFocusCapture` on the form records the last edited field for `Keep editing`; the blank-breed `EditorWarning` moved after the action row in DOM order with flex `order` styles so visual order stays above the row and forward Tab order is `Cancel`, `Save Rabbit`, `Go Back`, `Save Anyway`.
  - `src/components/BreedPicker.tsx`: input `onBlur` closes the list when focus leaves the picker; a module-level open-picker registry closes other open lists when one opens; a capture-phase document `keydown` listener closes only the topmost open list on Escape and stops the event before the dialog handler.
  - `KNOWLEDGE_BASE.md`: regenerated with `npm run knowledge:write`.
- **Tests added:** `src/components/__tests__/animalEditorFocusOrder.render.test.tsx` (4 tests: duplicate warning scroll/focus/second Enter, blank-breed focus and DOM order, discard ask focus and Keep editing restore, Breed list Escape before dialog) and `src/components/__tests__/breedPickerFocusOrder.test.tsx` (2 tests: blur close, one listbox at a time). All 6 failed on the old code (red-first) and pass after the fix. Focused suite: 7 files, 57 tests pass.
- **Checks:** `npx tsc --noEmit` PASS; `npm run verify:gates -- --skip-build` PASS; `npm run preflight:lint` PASS; `npm run build` PASS; docs/wire checks run before landing.
- **Browser walk (keeper build `dist/`, `vite preview` port 3025):** at 390×844 and 1280×900. Duplicate warning: body scrolled into view from the bottom, alert visible (390: top 373; 1280: top 269), focus on `Save anyway`; at 390 a second Enter on `Save Rabbit` kept the alert and dialog open; Enter on `Save anyway` saved with keyboard only. Blank-breed: focus `Go Back`; Shift+Tab reached `Save Rabbit`, Tab reached `Go Back` then `Save Anyway`; Enter on `Go Back` focused `Breed` and closed the warning. Keep editing: Escape moved focus into the ask row, Tab reached `Discard changes`, then `Keep editing`; Enter returned focus to `Animal Name` with the typed value intact. Breed/Variety: focusing Breed gave 1 listbox, focusing Variety gave 1 listbox with Breed closed, focusing `Animal Name` gave 0. Already-working checks at 1280: trap both directions, focus restore to `Add Rabbit`, missing-name refusal focus, birth-date and photo stops, no page errors seen.
- **Not changed:** gate list, ceilings, budget, master prompt, `release.yml`, `deploy-pages.yml`, live deploy, `AskKim/Pedigree`, `AskKim/A3-6`. No `AskKim/staging` row.
