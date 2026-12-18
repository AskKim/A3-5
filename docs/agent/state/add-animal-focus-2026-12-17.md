SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# State — the Add Rabbit Record form opens on Animal Name

**Last-Edited Timestamp:** 2026-12-17
**Chat:** Freebuff (this chat)
**Branch:** `freebuff/0235c0d7f343d1fc039b9708`
**Base:** fresh `origin/main` `c62346436`, fetched 2026-12-17
**Job:** idle-work Tier B fix from job 6 finding `R2-1` in
`ADD_ANIMAL_TAB_ORDER_2026-12-15.md` — retired 2026-12-18; carried by docs/agent/state/add-animal-focus-2026-12-17.md, docs/agent/state/breed-list-tab-order-2026-12-17.md and docs/agent/state/keyboard-lower-field-2026-12-17.md
**Images:** [`./add-animal-focus-2026-12-17/`](./add-animal-focus-2026-12-17/)

## PART 1 — FOR HUMANS

Idle-work job 6 proved a focus defect on the Add Rabbit Record form: it opened with focus on the
header X button `Close modal`, not the `Animal Name *` field. A keyboard user who started typing
got no text, and Enter or Space on the focused X closed the empty form. This Tier B job fixes that
defect with a failing check first.

### Red first, then green

- The new test `opens the add form with focus on Animal Name, not Close modal` in
  `src/components/__tests__/animalEditor.render.test.tsx` failed on the unmodified tree:
  `document.activeElement` was the `Close modal` button (the header X), not the name input.
  Result: 1 failed | 7 passed (8 tests).
- After the fix the same file passed: 8 passed of 8.

### What changed

- `src/components/AnimalEditorModal.tsx` now passes its existing `nameInputRef` as
  `initialFocusRef` to `useAccessibleDialog`. The hook already focuses that ref when a dialog
  opens, so the `Add Rabbit Record` dialog now opens with focus on `Animal Name *` and the
  keeper can type immediately. The edit form uses the same dialog and also opens on the name
  field.
- `docs/agent/findings/ADD_ANIMAL_TAB_ORDER_2026-12-15.md` records the answer under `R2-1`.
- No other wording, control, focus trap, gate, ceiling or budget changed.

### Browser look at 390 × 844 and 1280 × 900

Local dev preview served from this branch on port 3003, opened in the chat browser at 390 × 844
and 1280 × 900 after an empty Rabbit workspace setup:

- At both widths `Register First Rabbit` opened `Add Rabbit Record` with focus and the visible
  focus ring on `Animal Name *`; typing on the keyboard entered `Focus Check` / `Focus Check 1280`
  in that field with no click first.
- Console errors: 0. No sideways overflow at either width (`innerWidth === scrollWidth`).
- Screenshots:
  [`add-form-focus-390.png`](./add-animal-focus-2026-12-17/add-form-focus-390.png) and
  [`add-form-focus-1280.png`](./add-animal-focus-2026-12-17/add-form-focus-1280.png).

### Checks

- `npx vitest run src/components/__tests__/animalEditor.render.test.tsx` — red before the fix
  (1 failed | 7 passed), green after (8 passed).
- `npx tsc --noEmit` — exit 0.
- `npm run verify:gates` — PASS.
- `npm run audit:docs -- --check` — PASS.
- `npm run build` — PASS.
- `npm run verify:chunks` and `npm run verify:hidden-omission` — PASS.
- Recorded before landing: `npm run verify:coverage` stays CI-owned for this routine change.

### Files touched

- `src/components/AnimalEditorModal.tsx` (initial focus ref on the dialog)
- `src/components/__tests__/animalEditor.render.test.tsx` (red-first focus test)
- `KNOWLEDGE_BASE.md` (regenerated when the source line count moved)
- `docs/agent/findings/ADD_ANIMAL_TAB_ORDER_2026-12-15.md` (R2-1 answer note)
- `docs/agent/state/add-animal-focus-2026-12-17.md` (this page)
- `docs/agent/state/add-animal-focus-2026-12-17/` (two screenshots)
- `docs/README.md` (state page row)
- `docs/agent/team/wire/chats.md` and `docs/agent/team/wire/INDEX.md` (one chat wire entry)

### Next job revealed

The remaining open defects from job 6 are the Row 1 `Breed` list defect (focus opens the list and
puts all 57 option buttons in the Tab order, 59 Tab presses to leave `Breed`) and `R3-1` (an
opened phone keyboard with a lower field focused leaves that field behind the footer). The next
Tier B job is the `Breed` list Tab order.

## PART 2 — FOR AI / DEVELOPERS

- **Defect:** `R2-1` in `docs/agent/findings/ADD_ANIMAL_TAB_ORDER_2026-12-15.md` — the `Register
  Rabbit` dialog (heading `Add Rabbit Record`) received initial focus on `Close modal` because
  `useAccessibleDialog` picks the first visible focusable when no `initialFocusRef` is given.
- **Fix:** `src/components/AnimalEditorModal.tsx` line ~462:
  `useAccessibleDialog({ isOpen: true, onClose: requestClose, initialFocusRef: nameInputRef })`.
  `nameInputRef` is the existing ref on the `Animal Name *` input (passed to
  `AnimalEditorSpeciesFields`), and `useAccessibleDialog` already accepts
  `initialFocusRef?: RefObject<HTMLElement | null>`.
- **Test:** `opens the add form with focus on Animal Name, not Close modal` stubs
  `Element.prototype.getClientRects` to a non-empty rect (so the hook sees focusables as a browser
  would), renders `AnimalEditorModal` with `initialAnimal={null}`, waits for focus to move into the
  dialog, and asserts `document.activeElement` is the `Animal Name *` input. On the unmodified
  tree the active element was the `Close modal` button; with the fix it is the name input.
- **Browser evidence:** dev server (`npx vite --host 0.0.0.0 --port 3003 --strictPort`) with the
  chat preview host allowed; Cloud browser tab at 390 × 844 and 1280 × 900; two screenshots under
  `add-animal-focus-2026-12-17/`. The dev banner shows `uncommitted changes` because the fix was
  not committed yet during the look.
- **Commits and landing:** recorded in the chat's wire entry and landed through the `queue-*`
  Merge Train on `main`.
