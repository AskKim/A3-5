SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# Add-animal form — tab order and focus (idle job 6)

**Last-Edited Timestamp:** 2026-12-15

## PART 1 — FOR HUMANS

**The short answer (Row 1):** the form has **82 unique Tab stops** at 1280 × 900. Every stop is visible when focused and none is off-screen, zero-size or inside a hidden panel. One problem is out of order: focusing the `Breed` field opens the breed list and puts all **57 breed option buttons** into the Tab order, so a keyboard user presses Tab **59 times** to get from `Breed` to `Variety / Color`.

**Row 2 — focus after an action:** no keyboard user is stranded. Closing the add form by Escape, Cancel or the X returns focus to `Add Rabbit` (or `Register First Rabbit` on an empty herd). A failed save puts focus on the `Animal Name *` box, with the error attached to that field. After adding an animal, focus returns to `Add Rabbit`, and the next Tab reaches `Select All Shown (12)`. One problem: the `Register Rabbit` dialog opens with focus on `Close modal` (the X), not `Animal Name *`; a keyboard user who starts typing types nothing, and Enter or Space on the focused X closes the empty dialog. The focus ring is visible when the dialog was opened by keyboard.

**Row 3 — phone width, open keyboard and screen-reader order:** at 390 × 844 the form has the same **82 unique Tab stops** in the same order as at 1280 × 900, and every stop is visible when focused. The `Breed` defect is unchanged: focus opens the breed list and puts all 57 option buttons in the Tab order. With an emulated on-screen keyboard (viewport height 514, 330 px of keyboard), the sheet shrinks and keeps `Cancel` and `Save Rabbit` on screen; when `Animal Name *` is focused, that field stays visible. One problem: when the keyboard opens while a lower field is focused, the form does not scroll it back into view. `Dam (Doe)` lands at y 410–452, exactly behind the footer (footer starts y 410), and `Sire (Buck)`, `Weight (decimal lbs)` and `Cage / Pen Location` land at y 393–435, with 17 px above the footer and 25 px behind it. The user types into a field they cannot see.

The Chromium accessibility tree (not a real screen reader) puts the controls in the same order as the screen. Three problems: the dialog's accessible name is `Register Rabbit` while its visible heading is `Add Rabbit Record`; `Breed` is read as two controls (`combobox "Breed"` followed by `button "Open Breed options"`), plus 57 option nodes; and `Birth Date` is read as `Date "Birth Date"` with four focusable children whose names repeat the word twice — `spinbutton "Month Month"`, `spinbutton "Day Day"`, `spinbutton "Year Year"` and `button "Show date picker Show date picker"`.

### How this was checked

- **Build:** production keeper build from `npm run build` on `origin/main` `4ed85b869` (merged into the working branch before building), served from a static copy of `dist/` on `http://127.0.0.1:3011`. Later `origin/main` moved to `c6eb81e8a` and was merged into the branch as `c9d8a021b`; `git diff 4ed85b869..c6eb81e8a` changes no Add Rabbit form, dialog shell, keyboard inset hook, `index.css` or `index.html` file (the moved files are the sample-data chooser, the service-worker test, docs and tests).
- **Browser:** real headless Chromium 159.0.8154.6 through Playwright 1.65.2, viewport **1280 × 900**. No axe or other library was used, and no dependency was added.
- **Workspace:** a fresh Rabbit workspace with the sample herd: the wizard listed 11 species checkboxes, Rabbit was ticked, sample mode seeded 327 sample records (11 active rows shown on Herd), then Herd → `Add Rabbit` → the sample-before-add dialog → `Keep both` → the `Register Rabbit` dialog.
- **Tab walk:** press Tab repeatedly from the initial focus until the same control repeats. The walk closed its cycle at stop 82, which repeats stop 0 (`Close modal`). The 82 unique stops are listed in Part 2. At each stop the script recorded the focused tag, type, visible label or accessible name, bounding box, computed visibility, closed-`<details>` ancestry, scroll container, `:focus-visible`, outline and top element at the centre point.
- **Row 2 method:** the same production build, browser and 1280 × 900 viewport. Two fresh profiles: a sample Rabbit workspace (327 sample records) and an empty Rabbit workspace. Focus was read from `document.activeElement` after opening, closing, a blank save and a successful save; a keyboard-only pass reached `Add Rabbit` with 24 real Tab presses and opened it with Enter. The add form used the sample flow (`Add Rabbit` → `Keep both`) on the sample workspace.
- **Row 3 method:** the same production build, browser and sample Rabbit workspace at **390 × 844** with touch/mobile flags. The keyboard-open part emulates the on-screen keyboard by shrinking the viewport from 390 × 844 to **390 × 514** (a 330 px keyboard) after a field has focus, which is what `interactive-widget=resizes-content` in `index.html` asks a real Android Chrome keyboard to do. Headless Chromium has no virtual keyboard and CDP `Emulation.setVirtualKeyboardMode` is unsupported, so `--kb-inset` stays `0px` and `data-kb-open` is absent during the emulation. The screen-reader order is read from Chromium's accessibility tree (Playwright `ariaSnapshot` plus the full CDP accessibility tree, 176 nodes in the dialog), not from a real screen reader.
- **Not proved:** a real phone or OS keyboard (the keyboard is a viewport shrink, not a phone keyboard; iOS Safari's overlay-keyboard path and Chrome's native scroll-on-keyboard are not tested), a real screen reader (only the Chromium accessibility tree is measured), and the audit build with the hidden modules turned on.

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

- **R2-1 — the add form opens with focus on `Close modal`, not `Animal Name *`.** Form: `Add Rabbit Record` dialog (`role="dialog"` accessible name `Register Rabbit`). The header X button named `Close modal` receives initial focus because `useAccessibleDialog` focuses the first visible focusable in the dialog. A keyboard user who starts typing a name gets no text; pressing Enter or Space on the focused X runs `requestClose` and closes an empty form with no warning. A screen-reader user hears `Close modal` first instead of the form heading or `Animal Name *`. Not stranded: one Tab reaches `Animal Name *`. The visible ring appears when the dialog was opened by keyboard. **Answered 2026-12-17:** fixed in `docs/agent/state/add-animal-focus-2026-12-17.md` — `AnimalEditorModal` now passes its existing `nameInputRef` as `initialFocusRef` to `useAccessibleDialog`; the red-first test `opens the add form with focus on Animal Name, not Close modal` failed before the fix (active element was the header X) and passes after it.
- **R2-2 — focus returns without a ring after a pointer close/add.** Form: Herd and `Register Rabbit`. Closing the form by clicking Cancel or the X, and saving an animal by clicking `Save Rabbit`, put focus back on `Add Rabbit` with `:focus-visible` false and no outline, because the last input was a pointer. The focus position is correct; only the ring is absent after a pointer action. Keyboard Escape/Cancel paths keep the 2 px sage ring.

#### What passes in Row 2

- **Failed save:** the blank `Save Rabbit` press keeps the dialog open, focuses `_r_3_-name` (`Animal Name *`) with the 2 px sage outline, sets `aria-invalid="true"` and `aria-describedby="_r_3_-name-error"`, and shows the `role="alert"` text: `Enter a name for this animal before saving. An ear tattoo is optional and can be added later.` The screen-reader user hears the refusal with the field.
- **Close returns the opener:** Escape, keyboard Cancel and keyboard X all return focus to `Add Rabbit` with the visible ring; on the empty herd Escape returns focus to `Register First Rabbit` with the visible ring. Opening the dialog from `Add Rabbit` then `Keep both` does not lose the opener when the sample dialog closes.
- **After adding an animal:** with `Animal Name *` set to `Tab Order Test Rabbit 2026-12-15` and `Save Rabbit` clicked, the dialog closes, the toast reads `Tab Order Test Rabbit 2026-12-15 (No ID) saved.` and has a `Dismiss` button, the herd chip reads `Active (12)`, the animal name is in the page text, and focus is on `Add Rabbit`. The next Tab lands on the `Select All Shown (12)` checkbox with the 2 px sage outline.

#### Row 2 source anchors

- `src/utils/useAccessibleDialog.ts` — initial focus picks the first visible focusable in the container; cleanup restores `previouslyFocused` in a `requestAnimationFrame` if it is still connected.
- `src/components/AnimalEditorModal.tsx` `handleSubmit` — `missingIdentityMessage(name, tattoo)` sets `nameFieldError`, clears `submitGuardError` and calls `nameInputRef.current?.focus()`.
- `src/components/herd/HerdOverlays.tsx` — the sample-before-add dialog is a `DialogShell` with `useAccessibleDialog`; its first button is `Remove … sample records, then add`, the second `Keep both`.

### Row 3 — phone width, emulated on-screen keyboard and accessibility-tree order (390 × 844)

#### Tab walk at 390 × 844 (keyboard closed)

- **Count and order:** 83 recorded stops, **82 unique**; stop 82 repeats stop 0 (`Close modal`). The order and labels are the same as the 1280 × 900 table in Row 1 — including `Close modal` first, then `Animal Name *`, `Ear Tattoo / Tag ID`, `Buck` / `Doe` / `Unknown`, `Herd Status`, the two `More details (optional) — …` summaries, the 57 breed options, `Variety / Color`, `Cage / Pen Location`, the four `Birth Date` sub-stops, `Weight (decimal lbs)`, `Weight unit`, `Include Archived (282)`, `Sire (Buck)`, `Dam (Doe)`, `+ Select Photo(s)`, `Cancel`, `Save Rabbit`.
- **Invisible stops:** **0**. Every one of the 82 stops had a non-zero box, was visible (`display` not `none`, `visibility: visible`, opacity 1), had no `aria-hidden` or `inert` ancestor, was not inside a closed `<details>` panel, and was inside the 390 px width with no sideways page scroll (`innerW` 390, `scrollW` 390). The 11 controls inside the two closed panels and the hidden photo file input stayed out of the Tab order. The two `<summary>` rows (56 px tall) are visible controls even though `closest('details')` is a closed element.
- **Breed at 390:** still `Breed` → `Close Breed options` → 57 option buttons → `Variety / Color` = **59 Tab presses** to leave one field. Each option is 322 × 44 px, and the open list covers the fields below (`Variety / Color` and beyond).

#### On-screen keyboard open (emulated 390 × 514, 330 px keyboard)

With `Animal Name *` focused, shrinking to 390 × 514 gave: viewport 390 × 514; sheet y 26–489 (374 × 463); scroller y 120–410 (height 291, scrollHeight 1316); footer y 410–487; `Cancel` and `Save Rabbit` y 427–471; `--kb-inset` `0px`; `data-kb-open` absent. All of that sits above the keyboard edge at y 514, and the focused `Animal Name *` stayed visible at y 164–206. Console errors were empty.

With focus on a lower field at 390 × 844 and then the same shrink to 390 × 514:

| Focus when keyboard opens | Before (390 × 844) | After (390 × 514) | Visible above footer (starts y 410)? |
| --- | --- | --- | --- |
| `Animal Name *` | y 180–222, scrollTop 0 | y 164–206, scrollTop 0 | Yes — fully visible |
| `Dam (Doe)` | y 426–468, scrollTop 728 | y 410–452, scrollTop 728 | No — 0 px; starts at the footer edge and is clipped by the scroller |
| `Sire (Buck)` | y 409–451, scrollTop 667 | y 393–435, scrollTop 667 | 17 px of 42 px; 25 px behind footer |
| `Weight (decimal lbs)` | y 409–451, scrollTop 499 | y 393–435, scrollTop 499 | 17 px of 42 px; 25 px behind footer |
| `Cage / Pen Location` | y 409–451, scrollTop 339 | y 393–435, scrollTop 339 | 17 px of 42 px; 25 px behind footer |

A Tab walk with the keyboard open from `Animal Name *` recorded 83 stops / 82 unique and the same order; focus changes by Tab scrolled each stop into view (the lowest stop, `Dam (Doe)`, ended at y 369–411 with its bottom 1 px at the footer edge y 410). The scroller still has a 291 px visible band (y 120–410), but the lower focused fields sit past its bottom edge after the resize and the scroller does not move.

#### Row 3 findings

- **R3-1 — the keyboard opening while a lower field is focused leaves that field behind the footer.** Form: Add Rabbit Record (`Register Rabbit` dialog). Fields, exact words: `Dam (Doe)`, `Sire (Buck)`, `Weight (decimal lbs)`, `Cage / Pen Location`. What happens: the scroller's `scrollTop` does not change when the sheet shrinks (for example 728 for `Dam (Doe)`), while the scroller's visible band shrinks from y 136–724 to y 120–410 and the fixed footer takes y 410–487. `Dam (Doe)` ends at y 410–452 (0 px above the footer); the other three end at y 393–435 (17 px visible, 25 px hidden). `useKeyboardInset` calls `revealFocusedField()` only when the measured `--kb-inset` becomes greater than 0; with `interactive-widget=resizes-content` the layout and visual viewport shrink together, so `--kb-inset` stays `0px`, `data-kb-open` is not set, and nothing scrolls the focused field back into the band. Keyboard or switch user: taps the field, the keyboard opens, the field moves under the footer and the text typed is unseen until the user scrolls the form by hand or presses Tab. Screen-reader user: the field stays active but is visually hidden; a sighted low-vision keyboard user loses sight of the focus. **Limit:** measured by shrinking the viewport in headless Chromium, not on a real phone; a real Android Chrome keyboard may also run its own scroll-into-view step, which this run cannot prove or rule out. **Answered 2026-12-17:** fixed in `docs/agent/state/keyboard-lower-field-2026-12-17.md` — `useKeyboardInset` now tracks the previous layout height (`innerHeight`) inside its existing `visualViewport` `resize` handler; when the layout viewport shrinks while an `input`, `select` or `textarea` has focus, it clears the once-per-focus guard and calls `scrollIntoView({ block: 'nearest', inline: 'nearest' })` on that field even when `--kb-inset` stays `0px` (the `resizes-content` path). The dev-preview boot closure stayed under its 1217 KiB cap at 1216.989 KiB. The red-first tests `R3-1 reveals the focused field when the layout viewport shrinks with the keyboard and the inset stays zero` and `R3-1 reveals a focused select when the layout viewport shrinks with the keyboard` in `src/hooks/__tests__/useKeyboardInset.test.ts` failed before the fix and pass after it; the 390 × 844 → 390 × 514 browser check showed `Dam (Doe)`, `Sire (Buck)`, `Weight (decimal lbs)` and `Breed` fully visible above the footer after focus and shrink. (`Cage / Pen Location` is not rendered in the empty Rabbit form on this build.)
- **R3-2 — the dialog's accessible name differs from its visible heading.** Form: Add Rabbit Record dialog. Exact words: accessibility-tree dialog name `Register Rabbit`; visible heading `Add Rabbit Record`; Herd door `Add Rabbit` (empty herd `Register First Rabbit`). `AnimalEditorModal.tsx:979` passes `ariaLabel={isEditing ? … : \`Register ${speciesProfile.name}\`}`, the heading at line 990 is `Add ${speciesProfile.name} Record`, and `DialogShell` uses `aria-label` when the call site passes no `ariaLabelledBy`. Screen-reader user hears `Register Rabbit, dialog` and then the heading `Add Rabbit Record` — two names for one form; together with R2-1 the first word in the dialog is instead `Close modal`.
- **R3-3 — `Breed` is two controls in the screen-reader order and its 57 options are in the Tab order.** Form: Add Rabbit Record. Field, exact words: `Breed`; controls `combobox "Breed"` and `button "Open Breed options"` (which becomes `button "Close Breed options"` when open); listbox `Breed options`; options `American` through `Mutt - Wool Type`. In the accessibility tree the combobox is immediately followed by a separate button. Keyboard user: 59 Tab presses to leave `Breed`. Screen-reader user: hears a combobox plus a second button for one field, and when the list is open hears 57 separate option buttons in the Tab order; a standard combobox keeps options out of the Tab order and moves through them with arrow keys. Source anchor: `src/components/animalEditor/AnimalEditorSpeciesFields.tsx`, where the listbox renders one `role="option"` button per breed with no roving `tabIndex`, the `Open` / `Close Breed options` aria-label at line 205, and the input opens the list on focus. **Answered 2026-12-17 (57 options in the Tab order):** fixed in `docs/agent/state/breed-list-tab-order-2026-12-17.md` — `BreedPicker` now gives every `role="option"` button and the scrollable listbox `tabIndex={-1}`, so the 57 options stay out of the Tab order while the combobox keeps focus, arrow-key movement and Enter selection; the red-first test `keeps the open breed options out of the Tab order (R3-3)` failed before the fix and passes after it. Tab from `Breed` now reaches `Close Breed options` and then `Variety / Color` (2 presses, not 59). The separate `Open` / `Close Breed options` toggle button stays a focusable button; the combobox-plus-button split stays open.
- **R3-4 — `Birth Date` reads as four controls with each word doubled.** Form: Add Rabbit Record. Field, exact words: `Birth Date`. Accessibility-tree nodes: `Date "Birth Date"` with children `spinbutton "Month Month"`, `spinbutton "Day Day"`, `spinbutton "Year Year"`, and `button "Show date picker Show date picker"`. This is the browser's native exposure of the app's `<input type="date">` (`src/components/AnimalEditorModal.tsx:1216`) rather than app-supplied labels, but it is what Chromium exposes: keyboard user gets four Tab stops in one box (the fourth, the picker, has `:focus-visible` false); screen-reader user hears `Month Month`, `Day Day`, `Year Year` and `Show date picker Show date picker` — every name twice — as four separate focusable controls.

#### What passes in Row 3

- **Same order at phone width:** the 82 unique stops at 390 × 844 match the 1280 × 900 order and labels; the Breed list is still the only out-of-order stop and no stop is invisible with the keyboard closed.
- **Form fits the phone width:** `innerW` 390, `scrollW` 390; the sheet is 374 px wide inside an 8 px margin at both viewport heights.
- **Keyboard-open shell stays on screen when the top field is focused:** with `Animal Name *` focused, the sheet fits y 26–489 in the 514 px viewport, the footer and both buttons stay above the keyboard edge, and the scroller keeps the top field visible.
- **Controls keep a consistent screen order in the accessibility tree:** the non-static AX nodes run dialog → heading `Add Rabbit Record` → paragraph → `Close modal` → form → `Animal Name *` → `Ear Tattoo / Tag ID` → `Sex` group → `Herd Status` → first details disclosure → `Breed` / `Open Breed options` → `Variety / Color` → `Cage / Pen Location` → `Birth Date` → `Weight (decimal lbs)` → `Weight unit` → `Parents` heading → `Include Archived (282)` → `Sire (Buck)` → `Dam (Doe)` → second details disclosure → `+ Select Photo(s)` → `Cancel` → `Save Rabbit`. That matches the visual order apart from the `Breed` pair and the four `Birth Date` children.
- **Closed panels are out of the accessibility tree as well as the Tab order:** the full tree at rest exposes only the two `DisclosureTriangle` summaries (`More details (optional) — ownership, cost, sale and cull`, `More details (optional) — genetics, registry numbers and notes`), not the 11 controls inside them. The sex buttons carry group name `Sex` and `Doe` is exposed as pressed; `Include Archived (282)` is a named checkbox; `Sire (Buck)` and `Dam (Doe)` are named comboboxes with their options; `Weight unit` is named.
- **No console errors** in the 390 × 844 or keyboard-open runs.

### Row 1, Row 2 and Row 3 screenshots

All 17 in [`docs/agent/state/add-animal-tab-order-2026-12-15/`](../state/add-animal-tab-order-2026-12-15/):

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
- `row3-form-initial-390.png` — `Add Rabbit Record` at 390 × 844 on open, focus on `Close modal`.
- `row3-keyboard-open-390x514.png` — emulated keyboard open with `Animal Name *` focused; sheet, field and footer visible above the keyboard edge.
- `row3-keyboard-open-dam-focus-390x514.png` — emulated keyboard open, `Dam (Doe)` focused after a Tab walk; the browser scrolled it into view with its ring.
- `row3-kb-focus-dam-390x514.png` — keyboard opened while `Dam (Doe)` was focused; the field sits behind the footer and only its label shows.
- `row3-kb-focus-sire-390x514.png` — keyboard opened while `Sire (Buck)` was focused; 25 px of the field behind the footer.
- `row3-kb-focus-weight-390x514.png` — keyboard opened while `Weight (decimal lbs)` was focused; 25 px behind the footer.
- `row3-kb-focus-cage-390x514.png` — keyboard opened while `Cage / Pen Location` was focused; 25 px behind the footer.
