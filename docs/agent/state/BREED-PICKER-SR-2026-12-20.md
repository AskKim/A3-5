SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# State — Breed picker one field for screen readers (2026-12-20)

**Last-Edited Timestamp:** 2026-12-20
**Job:** BREED-PICKER-SR-1, from Bea on 2026-12-20: fold the Open / Close Breed options toggle into the Breed combobox so a screen reader meets one field.
**Base:** fresh `origin/main` `692cca3fa` in `AskKim/A3-5`.

## PART 1 — FOR HUMANS

**What the old toggle did.** `BreedPicker` had a text box with `role="combobox"` and a separate
arrow `<button>` beside it. The combobox opened the list on focus, click, typing, or Arrow Up /
Arrow Down. The arrow button opened the list when closed and closed it when open. Both controls
announced the same idea to a screen reader: `combobox "Breed"` and `button "Open Breed options"`
(or `Close Breed options` while open). The arrow button also closed on Escape when focused, and its
pointer-down handlers kept focus off the text box so the phone keyboard stayed down.

A keyboard user still picks an option from the combobox alone: Arrow Up / Arrow Down moves the
active option, Home / End jumps to the ends, Enter picks the highlighted option, and Escape closes
the list. Typing filters the list. The options keep `tabIndex={-1}` and the listbox keeps
`tabIndex={-1}`, so options stay out of the Tab order (R3-3).

**What changed.** The arrow is now a pointer-only visual `<span>` with `aria-hidden="true"` and no
role, label, or Tab stop. The combobox is the one control. Its accessible name comes from its
visible `<label>` (`Breed`, or `Variety / Color` in Add Rabbit), and its `aria-expanded` tells the
screen reader whether the list is open. Pointer taps on the arrow still open and close the list
without focusing the text box. Breed list order, filtering, arrow keys, Enter, Escape, outside-tap
dismissal, placement, and every other public behavior are unchanged.

**Add Rabbit accessibility tree, 390 × 844 and 1280 × 900.** Both widths gave the same field names.
The Breed and Variety / Color fields now read:

- `combobox "Breed"` — `expanded=false`, `hasPopup=listbox` when closed; `expanded=true` while open.
- `combobox "Variety / Color"` — `expanded=false`, `hasPopup=listbox` when closed.
- No `button "Open Breed options"` and no `button "Open Variety / Color options"` in either tree.
- When Breed is open: `combobox "Breed" expanded=true`, `listbox "Breed options"` with 71 options,
  and still no separate options button.

Other Add Rabbit field names are unchanged: comboboxes `Herd Status`, `Weight unit`,
`Sire (Buck)` and `Dam (Doe)`; textboxes `Animal Name *`, `ID`, `Birth month`, `Birth day`,
`Birth year` and `Weight`.

## PART 2 — FOR AI / DEVELOPERS

**Before tree (Breed and Variety / Color controls).**

```text
combobox "Breed" expanded=false
button "Open Breed options" expanded=false hasPopup=listbox
combobox "Variety / Color" expanded=false
button "Open Variety / Color options" expanded=false hasPopup=listbox
```

**After tree (same at 390 × 844 and 1280 × 900).**

```text
combobox "Breed" expanded=false hasPopup=listbox
combobox "Variety / Color" expanded=false hasPopup=listbox
```

**Table — old and new sentence/prop.**

| File | Before | After |
| --- | --- | --- |
| `src/components/BreedPicker.tsx` | Combobox plus `<button aria-label="Open/Close Breed options" aria-haspopup="listbox" aria-expanded=...>` toggle; screen reader met two controls. | Combobox alone (`aria-expanded={listOpen}`, accessible name from its label); pointer-only `<span aria-hidden="true">` arrow has no role, label, or Tab stop. |
| `src/components/__tests__/breedPicker.test.tsx` | Tests clicked the named toggle button; no test asserted one field for a screen reader. | New red-first test `shows a screen reader one combobox field, not a separate options toggle`; pointer tests click the hidden arrow visual by test id. |
| `src/components/__tests__/animalEditor.render.test.tsx` | No Add Rabbit one-field test. | New red-first test `gives a screen reader one Breed combobox and no separate options toggle on Add Rabbit`. |
| `src/components/__tests__/animalEditorSpeciesFields.render.test.tsx` | Opened/closed via `button "Open/Close Breed options"`; R3-3 Tab check expected `['Close Breed options']` between Breed and Variety / Color. | Opens/closes via the hidden arrow visual or combobox events; R3-3 checks zero tabbable controls between the fields and asserts the arrow visual is `aria-hidden="true"`. |
| `src/components/__tests__/benchQuickAddModal.render.test.tsx` | Opened the breed list via `button "Open Breed options"`. | Opens via the hidden arrow visual; listbox and option behavior unchanged. |

**Red first.** Both new tests failed on fresh `692cca3fa` before the source change: the screen-reader
tests found `<button aria-label="Open Breed options">`. After the fold both pass.

**Green.** 78 tests passed across six suites: `breedPicker`, `breedPickerArms.render`,
`animalEditor.render`, `animalEditorSpeciesFields.render`, `benchQuickAddModal.render` and
`animalEditorModal.render`.

**Checks.**

- Browser accessibility tree: checked in the dev server at 390 × 844 and 1280 × 900; field names
  above; no separate options button; open state reads `Breed expanded=true` with `Breed options`.
- `npm run lint`: PASS.
- `npm run verify:gates`: PASS.
- `npm run verify:bundle-budget`: PASS; no ceiling changed.
- `git diff --check`: clean.
