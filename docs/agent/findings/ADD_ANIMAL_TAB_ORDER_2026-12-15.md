SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# Add-animal form — tab order and focus (idle job 6)

**Last-Edited Timestamp:** 2026-12-15

## PART 1 — FOR HUMANS

**The short answer so far (Row 1):** the form has **82 unique Tab stops** at 1280 × 900. Every stop is visible when focused and none is off-screen, zero-size or inside a hidden panel. One problem is out of order: focusing the `Breed` field opens the breed list and puts all **57 breed option buttons** into the Tab order, so a keyboard user presses Tab **59 times** to get from `Breed` to `Variety / Color`.

**Row 2 — focus after an action:** no keyboard user is stranded. Closing the add form by Escape, Cancel or the X returns focus to `Add Rabbit` (or `Register First Rabbit` on an empty herd). A failed save puts focus on the `Animal Name *` box, with the error attached to that field. After adding an animal, focus returns to `Add Rabbit`, and the next Tab reaches `Select All Shown (12)`. One problem: the `Register Rabbit` dialog opens with focus on `Close modal` (the X), not `Animal Name *`; a keyboard user who starts typing types nothing, and Enter or Space on the focused X closes the empty dialog. The focus ring is visible when the dialog was opened by keyboard.

Row 3 is added below when measured.

### How this was checked

- **Build:** production keeper build from `npm run build` on `origin/main` `4ed85b869` (merged into the working branch before building), served from a static copy of `dist/` on `http://127.0.0.1:3011`.
- **Browser:** real headless Chromium 159.0.8154.6 through Playwright 1.65.2, viewport **1280 × 900**. No axe or other library was used, and no dependency was added.
- **Workspace:** a fresh Rabbit workspace with the sample herd: the wizard listed 11 species checkboxes, Rabbit was ticked, sample mode seeded 327 sample records (11 active rows shown on Herd), then Herd → `Add Rabbit` → the sample-before-add dialog → `Keep both` → the `Register Rabbit` dialog.
- **Tab walk:** press Tab repeatedly from the initial focus until the same control repeats. The walk closed its cycle at stop 82, which repeats stop 0 (`Close modal`). The 82 unique stops are listed in Part 2. At each stop the script recorded the focused tag, type, visible label or accessible name, bounding box, computed visibility, closed-`<details>` ancestry, scroll container, `:focus-visible`, outline and top element at the centre point.
- **Row 2 method:** the same production build, browser and 1280 × 900 viewport. Two fresh profiles: a sample Rabbit workspace (327 sample records) and an empty Rabbit workspace. Focus was read from `document.activeElement` after opening, closing, a blank save and a successful save; a keyboard-only pass reached `Add Rabbit` with 24 real Tab presses and opened it with Enter. The add form used the sample flow (`Add Rabbit` → `Keep both`) on the sample workspace.
- **Not proved in this row:** phone width and an on-screen keyboard (Row 3), a real screen reader (only the Chromium accessibility tree is measured in Row 3), and the audit build with the hidden modules turned on.

### The one tab-order defect in Row 1

- **Form:** Add Rabbit Record (`Register Rabbit` dialog), `Breed` field.
- **Exact words:** label `Breed`; toggle button `Close Breed options` (it reads `Open Breed options` before the list opens); listbox label `Breed options`; 57 options starting `American`, `American Fuzzy Lop`, `American Sable`, … and ending `Mutt - Meat Type`, `Mutt - Pet Type`, `Mutt - Giant Type`, `Mutt - Wool Type`.
- **What happens:** Tab into `Breed` opens the listbox on focus. Tab then goes to `Close Breed options`, then to **all 57 `role="option"` buttons**, then to `Variety / Color` — 59 Tab presses to leave one field. All 57 options have `tabIndex=0`. Only 6 options fit in the 351 × 224 px list box at 1280 × 900, so the rest appear one at a time as focus scrolls the box. The open list also covers the `Birth Date` and `Weight (decimal lbs)` area below it (screenshot `row1-breed-list-open-1280.png`).
- **Keyboard user:** must press Tab 59 times to get past `Breed` (and Shift+Tab 59 times to go back); while the list is open it hides the fields underneath.
- **Screen-reader user:** hears 57 separate option buttons in the Tab order in addition to the combobox. A standard combobox pattern keeps options out of the Tab order and moves through them with arrow keys.
- **Source anchor:** `src/components/animalEditor/AnimalEditorSpeciesFields.tsx`, the `breedListOpen` listbox renders one `<button type="button" role="option">` per breed with no roving `tabIndex`, and the input opens the list on `onFocus`.

### What already passes in Row 1

- **No invisible stops:** all 82 unique stops had non-zero boxes, `display` not `none`, `visibility: visible`, opacity 1, were inside the viewport after the browser scrolled them into view, had no `aria-hidden` or `inert` ancestor, and were not inside a closed `<details>`.
- **Closed panels are skipped:** the two closed panels — `More details (optional) — ownership, cost, sale and cull` (6 controls behind it) and `More details (optional) — genetics, registry numbers and notes` (5 controls behind it) — kept their 11 controls out of the Tab order. The hidden photo file input (`display: none`, 0 × 0) was not a Tab stop either. Opening both panels shows those 11 controls in DOM and visual order.
- **Order matches the screen apart from Breed:** the stops run `Close modal` (header) → `Animal Name *` → `Ear Tattoo / Tag ID` → `Buck` / `Doe` / `Unknown` → `Herd Status` → `More details (optional) — ownership, cost, sale and cull` → `Breed` → breed options → `Variety / Color` → `Cage / Pen Location` → `Birth Date` → `Weight (decimal lbs)` → `Weight unit` → `Include Archived (282)` → `Sire (Buck)` → `Dam (Doe)` → `More details (optional) — genetics, registry numbers and notes` → `+ Select Photo(s)` → `Cancel` → `Save Rabbit`.
- **One focus outline everywhere:** every stop reached by Tab showed the 2 px sage `:focus-visible` outline, except the native calendar-picker sub-stop of the date field and the programmatic initial focus on `Close modal` (both covered in the notes below).
- **Birth Date is one visible field with 4 browser sub-stops:** Chromium gives `<input type="date">` four consecutive Tab stops (month, day, year, picker). All four are the same `Birth Date` input (229 × 42 px, AX role `Date`, name `Birth Date`). This is browser behaviour, not a hidden or out-of-order app control, but a keyboard user presses Tab four times inside one date box.

## PART 2 — FOR AI / DEVELOPERS

### Row 1 — every Tab stop in order (1280 × 900)

Cycle: 82 unique stops; stop 82 repeats stop 0. `Close modal` is the programmatic initial focus when the dialog opens. Each line is `step. tag — exact visible label / control name`.

| # | Control | Exact visible label or control name | Notes |
| ---: | --- | --- | --- |
| 0 | `button` | `Close modal` | Initial focus; header X button; 40 × 40 |
| 1 | `input[type=text]` | `Animal Name *` | |
| 2 | `input[type=text]` | `Ear Tattoo / Tag ID` | |
| 3 | `button` | `Buck` | Sex group |
| 4 | `button` | `Doe` | Sex group |
| 5 | `button` | `Unknown` | Sex group |
| 6 | `select` | `Herd Status` | |
| 7 | `summary` | `More details (optional) — ownership, cost, sale and cull` | Panel closed; 6 inner controls skipped |
| 8 | `input[type=text][role=combobox]` | `Breed` | Focus opens the 57-option listbox |
| 9 | `button` | `Close Breed options` | 32 × 32 chevron button |
| 10 | `button[role=option]` | `American` | Breed option 1 of 57 |
| 11 | `button[role=option]` | `American Fuzzy Lop` | 2 of 57 |
| 12 | `button[role=option]` | `American Sable` | 3 of 57 |
| 13 | `button[role=option]` | `English Angora` | 4 of 57 |
| 14 | `button[role=option]` | `French Angora` | 5 of 57 |
| 15 | `button[role=option]` | `Satin Angora` | 6 of 57 |
| 16 | `button[role=option]` | `Giant Angora` | 7 of 57 |
| 17 | `button[role=option]` | `Argente Brun` | 8 of 57 |
| 18 | `button[role=option]` | `Belgian Hare` | 9 of 57 |
| 19 | `button[role=option]` | `Beveren` | 10 of 57 |
| 20 | `button[role=option]` | `Blanc de Hotot` | 11 of 57 |
| 21 | `button[role=option]` | `Blue Holicer` | 12 of 57 |
| 22 | `button[role=option]` | `Britannia Petite` | 13 of 57 |
| 23 | `button[role=option]` | `Californian` | 14 of 57 |
| 24 | `button[role=option]` | `Champagne d'Argent` | 15 of 57 |
| 25 | `button[role=option]` | `Checkered Giant` | 16 of 57 |
| 26 | `button[role=option]` | `American Chinchilla` | 17 of 57 |
| 27 | `button[role=option]` | `Giant Chinchilla` | 18 of 57 |
| 28 | `button[role=option]` | `Standard Chinchilla` | 19 of 57 |
| 29 | `button[role=option]` | `Cinnamon` | 20 of 57 |
| 30 | `button[role=option]` | `Creme d'Argent` | 21 of 57 |
| 31 | `button[role=option]` | `Czech Frosty` | 22 of 57 |
| 32 | `button[role=option]` | `Dutch` | 23 of 57 |
| 33 | `button[role=option]` | `Dwarf Hotot` | 24 of 57 |
| 34 | `button[role=option]` | `Dwarf Papillon` | 25 of 57 |
| 35 | `button[role=option]` | `English Spot` | 26 of 57 |
| 36 | `button[role=option]` | `Flemish Giant` | 27 of 57 |
| 37 | `button[role=option]` | `Florida White` | 28 of 57 |
| 38 | `button[role=option]` | `Harlequin` | 29 of 57 |
| 39 | `button[role=option]` | `Havana` | 30 of 57 |
| 40 | `button[role=option]` | `Himalayan` | 31 of 57 |
| 41 | `button[role=option]` | `Holland Lop` | 32 of 57 |
| 42 | `button[role=option]` | `Jersey Wooly` | 33 of 57 |
| 43 | `button[role=option]` | `Lilac` | 34 of 57 |
| 44 | `button[role=option]` | `Lionhead` | 35 of 57 |
| 45 | `button[role=option]` | `English Lop` | 36 of 57 |
| 46 | `button[role=option]` | `French Lop` | 37 of 57 |
| 47 | `button[role=option]` | `Mini Lop` | 38 of 57 |
| 48 | `button[role=option]` | `Mini Californian` | 39 of 57 |
| 49 | `button[role=option]` | `Mini Rex` | 40 of 57 |
| 50 | `button[role=option]` | `Mini Satin` | 41 of 57 |
| 51 | `button[role=option]` | `Netherland Dwarf` | 42 of 57 |
| 52 | `button[role=option]` | `New Zealand` | 43 of 57 |
| 53 | `button[role=option]` | `Palomino` | 44 of 57 |
| 54 | `button[role=option]` | `Polish` | 45 of 57 |
| 55 | `button[role=option]` | `Rex` | 46 of 57 |
| 56 | `button[role=option]` | `Rhinelander` | 47 of 57 |
| 57 | `button[role=option]` | `Satin` | 48 of 57 |
| 58 | `button[role=option]` | `Silver` | 49 of 57 |
| 59 | `button[role=option]` | `Silver Fox` | 50 of 57 |
| 60 | `button[role=option]` | `Silver Marten` | 51 of 57 |
| 61 | `button[role=option]` | `Tan` | 52 of 57 |
| 62 | `button[role=option]` | `Thrianta` | 53 of 57 |
| 63 | `button[role=option]` | `Mutt - Meat Type` | 54 of 57 |
| 64 | `button[role=option]` | `Mutt - Pet Type` | 55 of 57 |
| 65 | `button[role=option]` | `Mutt - Giant Type` | 56 of 57 |
| 66 | `button[role=option]` | `Mutt - Wool Type` | 57 of 57; list closes on the next Tab |
| 67 | `input[type=text]` | `Variety / Color` | |
| 68 | `input[type=text]` | `Cage / Pen Location` | |
| 69 | `input[type=date]` | `Birth Date` | Sub-stop 1 of 4 on the same visible input |
| 70 | `input[type=date]` | `Birth Date` | Sub-stop 2 of 4 |
| 71 | `input[type=date]` | `Birth Date` | Sub-stop 3 of 4 |
| 72 | `input[type=date]` | `Birth Date` | Sub-stop 4 of 4 (picker); `:focus-visible` false |
| 73 | `input[type=number]` | `Weight (decimal lbs)` | Visible label `Weight (decimal lbs)`; placeholder `e.g. 10.25` |
| 74 | `select` | `Weight unit` | Accessible name `Weight unit`; visible selected value `lbs / oz` |
| 75 | `input[type=checkbox]` | `Include Archived (282)` | 13 × 13 box; full text is the wrapping label |
| 76 | `select` | `Sire (Buck)` | |
| 77 | `select` | `Dam (Doe)` | |
| 78 | `summary` | `More details (optional) — genetics, registry numbers and notes` | Panel closed; 5 inner controls skipped |
| 79 | `button` | `+ Select Photo(s)` | Below the first scroll fold; Tab scrolls it into view |
| 80 | `button` | `Cancel` | Footer |
| 81 | `button[type=submit]` | `Save Rabbit` | Footer |
| 82 | `button` | `Close modal` | Cycle closes; repeats stop 0 |

### Row 1 hidden and panel counts

- Focusable elements found inside the dialog at rest: 34 including both `<summary>` elements, the 11 controls inside the two closed panels, and the hidden file input.
- Closed panel 1 (`More details (optional) — ownership, cost, sale and cull`): 6 controls behind it — `Owned`, `Reference`, `Outside`, and the three checkbox labels starting `Archived / Non-Active (Retain for Pedigrees Only)`, `Needs Attention (Review / Complete Record)`, and `Cull — remove from breeding`. Opened at default `Active` status they are all visible; the acquisition-cost input is absent because `economics` is hidden in the keeper build.
- Closed panel 2 (`More details (optional) — genetics, registry numbers and notes`): 5 controls behind it — `Registration #`, `Grand Champion #`, `Breeder`, `Owner`, `Animal Notes`. The genetics section is absent because `genetics` is hidden in the keeper build.
- Hidden file input: `input[type=file]` with `display: none`, 0 × 0, class `hidden` — not a Tab stop.
- Invisible, zero-size, off-screen or hidden-panel stops in the Tab cycle: **0**.

### Row 2 — focus after an action (1280 × 900)

#### Where focus lands

| Action | Where focus lands | Visible ring? | Stranded? |
| --- | --- | --- | --- |
| Open `Add Rabbit` with sample records (sample-before-add dialog) | Button `Remove 327 sample records, then add` | Yes when opened by keyboard (2 px sage); no when opened by mouse click | No — Tab reaches `Keep both`; Escape returns to `Add Rabbit` |
| Open the form (`Add Rabbit` → `Keep both`, or `Register First Rabbit` on empty herd) | Button `Close modal` (the header X), not `Animal Name *` | Yes when opened by keyboard; no when opened by mouse click | No — one Tab reaches `Animal Name *` |
| Close the form with Escape | `Add Rabbit` (`Register First Rabbit` on the empty herd) | Yes — solid 2 px sage | No |
| Close the form with Cancel or the X (keyboard Enter) | `Add Rabbit` | Yes — solid 2 px sage | No |
| Close the sample-before-add dialog with Escape | `Add Rabbit` | Yes — solid 2 px sage | No |
| Failed save: click `Save Rabbit` on the blank form | `Animal Name *` input, inside the still-open dialog | Yes — solid 2 px sage | No — focus is on the field to fix |
| Add an animal: name filled, click `Save Rabbit` | `Add Rabbit` | No ring after a pointer click; focus is on the visible button | No — the next Tab reaches `Select All Shown (12)` |

#### Row 2 findings

- **R2-1 — the add form opens with focus on `Close modal`, not `Animal Name *`.** Form: `Add Rabbit Record` dialog (`role="dialog"` accessible name `Register Rabbit`). The header X button named `Close modal` receives initial focus because `useAccessibleDialog` focuses the first visible focusable in the dialog. A keyboard user who starts typing a name gets no text; pressing Enter or Space on the focused X runs `requestClose` and closes an empty form with no warning. A screen-reader user hears `Close modal` first instead of the form heading or `Animal Name *`. Not stranded: one Tab reaches `Animal Name *`. The visible ring appears when the dialog was opened by keyboard.
- **R2-2 — focus returns without a ring after a pointer close/add.** Form: Herd and `Register Rabbit`. Closing the form by clicking Cancel or the X, and saving an animal by clicking `Save Rabbit`, put focus back on `Add Rabbit` with `:focus-visible` false and no outline, because the last input was a pointer. The focus position is correct; only the ring is absent after a pointer action. Keyboard Escape/Cancel paths keep the 2 px sage ring.

#### What passes in Row 2

- **Failed save:** the blank `Save Rabbit` press keeps the dialog open, focuses `_r_3_-name` (`Animal Name *`) with the 2 px sage outline, sets `aria-invalid="true"` and `aria-describedby="_r_3_-name-error"`, and shows the `role="alert"` text: `Enter a name for this animal before saving. An ear tattoo is optional and can be added later.` The screen-reader user hears the refusal with the field.
- **Close returns the opener:** Escape, keyboard Cancel and keyboard X all return focus to `Add Rabbit` with the visible ring; on the empty herd Escape returns focus to `Register First Rabbit` with the visible ring. Opening the dialog from `Add Rabbit` then `Keep both` does not lose the opener when the sample dialog closes.
- **After adding an animal:** with `Animal Name *` set to `Tab Order Test Rabbit 2026-12-15` and `Save Rabbit` clicked, the dialog closes, the toast reads `Tab Order Test Rabbit 2026-12-15 (No ID) saved.` and has a `Dismiss` button, the herd chip reads `Active (12)`, the animal name is in the page text, and focus is on `Add Rabbit`. The next Tab lands on the `Select All Shown (12)` checkbox with the 2 px sage outline.

#### Row 2 source anchors

- `src/utils/useAccessibleDialog.ts` — initial focus picks the first visible focusable in the container; cleanup restores `previouslyFocused` in a `requestAnimationFrame` if it is still connected.
- `src/components/AnimalEditorModal.tsx` `handleSubmit` — `missingIdentityMessage(name, tattoo)` sets `nameFieldError`, clears `submitGuardError` and calls `nameInputRef.current?.focus()`.
- `src/components/herd/HerdOverlays.tsx` — the sample-before-add dialog is a `DialogShell` with `useAccessibleDialog`; its first button is `Remove … sample records, then add`, the second `Keep both`.

### Row 1 and Row 2 screenshots

All in [`docs/agent/state/add-animal-tab-order-2026-12-15/`](../state/add-animal-tab-order-2026-12-15/):

- `row1-herd-before-1280.png` — Herd with the sample Rabbit herd before opening the form.
- `row1-add-form-initial-1280.png` — `Add Rabbit Record` / `Register Rabbit` on open, focus on `Close modal`.
- `row1-breed-list-open-1280.png` — `Breed` focused with the `Breed options` listbox open over the fields below.
- `row1-details-open-1280.png` — both optional panels opened.
- `row1-add-form-after-tab-walk-1280.png` — form at the end of the Tab cycle.
- `row2-sample-dialog-open-1280.png` — `Sample rabbit data is still here` dialog with focus on `Remove 327 sample records, then add`.
- `row2-form-open-focus-1280.png` — form just opened, focus on `Close modal`.
- `row2-after-form-escape-1280.png` — form closed by Escape, focus back on `Add Rabbit`.
- `row2-failed-save-1280.png` — blank `Save Rabbit`: focus on `Animal Name *` with the error line below it.
- `row2-after-add-animal-1280.png` — after save: toast, `Active (12)`, focus on `Add Rabbit`.
