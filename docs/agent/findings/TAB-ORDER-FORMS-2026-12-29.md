SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# Tab order and focus on the longest form: Add/Edit Rabbit

Form walked: **Add/Edit Rabbit** — production keeper build **2f5465cc / index-CSmPYBH_.js**,
`builtAt` `2026-12-29T10:38:27.068Z` (`dist/build.json`, `dev false`). The original walk used the
keyboard only at desktop size 1280 × 800, from `/herd/` page load to the `Save Rabbit` button.
Rows 30, 31 and 47 were fixed and re-walked on **ee5f3914 / index-Beq7ncwR.js** at 390 px and
320 px; see the fix re-walk below.

## PART 1 — FOR HUMANS

I started at `/herd/` with one saved Rabbit and pressed Tab with no mouse clicks. I opened the form
with Enter on `Add Rabbit`, then continued to `Save Rabbit`. The form was the longer of the two
candidates: the Breeding Record pairing form has only 10 Tab stops here (11 controls including its
disabled submit), so it was not walked as the longest form. The Edit state uses the same form; its
footer swaps `Save & Add Littermate` for `Delete Animal` before `Cancel`.

### Numbered rows — Add/Edit Rabbit form (production keeper build 2f5465cc / index-CSmPYBH_.js)

1. **Skip to main content** — page link; first stop; skips the site header for a keeper. Good.
2. **The Free Pedigree Project** — home link; header order starts left to right. Good.
3. **All Species** — nav link; follows the home link. Good.
4. **Dashboard** — nav link; next in the top row. Good.
5. **Herd** — nav link; current screen, marked current. Good.
6. **Breeding Record** — nav link; next in the top row. Good.
7. **Pedigree** — nav link; last normal top nav link. Good.
8. **More** — menu button; opens the extra screens menu. Good.
9. **Quick jump search** — labelled icon button; sits at the right of the header. Good.
10. **Keyboard shortcuts help** — labelled icon button; next to search. Good.
11. **Menu** — labelled menu button; last header control. Good.
12. **Species:** — page select (`Rabbit`); first control under the header. Good.
13. **Search Rabbit by name, Ear Number, registration, GC number, breed, variety, notes** —
    search box; follows the species select. Good.
14. **Save View** — button; sits beside the search. Good.
15. **Herd Status** — filter select; starts the filter block. Good.
16. **Sex** — filter select; next filter. Good.
17. **Age** — filter select; next filter. Good.
18. **Sort herd list** — select; passes the removed sample-only buttons cleanly. Good.
19. **Herd breed view** — select; next in the same row. Good.
20. **Bench** — button; last control before the main action. Good.
21. **Add Rabbit** — primary button; Enter opens the Add Rabbit dialog. Good.
22. **Animal Name \*** — initial focus when the form opens. **The one control skipped by the
    forward walk:** the `Close modal` (X) button sits at the top right of the dialog header above
    this field; Shift+Tab from Animal Name reaches it, and Tab wraps to it after Save Rabbit. Not
    BAD: Escape closes the untouched form and returns focus to Add Rabbit.
23. **Ear Number** — text field; reads straight after Animal Name. Good.
24. **Set ID pattern** — chip button; sits directly under Ear Number. Good.
25. **Buck** — sex button; starts the three-choice sex group. Good.
26. **Doe** — sex button; middle choice. Good.
27. **Unknown** — sex button; last choice in the group. Good.
28. **Herd Status** — select; follows sex, matches the screen. Good.
29. **More details (optional) — owner, cost and sale** — folded summary; appears above Breed on
    screen, so the stop does not jump. Good.
30. **Breed** — combobox; opens the suggestion list on focus, arrows and Enter choose. **FIXED —
    keyboard arrow:** the chevron at the right edge is now a 32 px button named `Show Breed choices`
    immediately after this stop. Enter/Space opens or closes the list; ArrowDown/ArrowUp/Home/End
    moves focus back to the Breed box with the matching option highlighted; Escape closes the list
    and leaves focus on the button. Same chevron, same place, same pointer handlers.
31. **Variety / Color** — combobox; same screen order and same keyboard path. **FIXED — keyboard
    arrow:** the chevron is now a 32 px button named `Show Variety / Color choices` immediately
    after this stop, with the same keyboard behavior and the same look, place and pointer handlers.
32. **Birth month** — first part of the Birth Date group; has a visible ring. Good.
33. **Birth day** — second part; has a visible ring. Good.
34. **Birth year** — third part; has a visible ring. Good.
35. **Choose a birth date** — calendar button; fourth Birth Date stop, has a visible 2 px ring.
    Good.
36. **Weight** — text field; follows Birth Date. Good.
37. **Weight unit** — select; sits under Weight. Good.
38. **Search Sire (Buck)** — parent combobox; starts Parents. Good.
39. **Search Dam (Doe)** — parent combobox; follows Sire. Good.
40. **More details (optional) — genetics, registry numbers and notes** — folded summary; sits
    below Parents. Good.
41. **+ Choose photos** — button; last content control before the footer. Good.
42. **Cancel** — footer button; first of the sticky footer actions. Visible, not covered. Good.
43. **Save & Add Littermate** — footer button; second action. Visible, not covered. Good.
44. **Save Rabbit** — submit button; last stop, visible and focused with a ring. Tab then wraps to
    Close modal and back to Animal Name, so the form does not leak. Good.

### Form actions after the walk

45. **Escape** — with no changes it closes the form, says nothing, and focus lands on `Add Rabbit`.
    With typed changes it stays open, says `Close without saving? The changes to "..." will be
    lost.` in the ask row, and focus lands on the ask row (`tabindex="-1"`). Tab then moves
    `Discard changes` → `Keep editing`. `Keep editing` returns focus to the edited field;
    `Discard changes` closes with no extra message and returns focus to `Add Rabbit`.
46. **Cancel** — with no changes it closes, says nothing, and focus lands on `Add Rabbit`. With
    changes it opens the same ask row and focus lands there; `Discard changes` closes and returns
    focus to `Add Rabbit`.
47. **Save** — with `Tab Order Doe` typed and Enter on `Save Rabbit`, the form closes and the toast
    says `Tab Order Doe (No ID) saved.` **FIXED — focus after save:** focus now lands on the saved
    animal's `Open <name>` row in the herd list (visible 2 px outline), so the next Tab continues
    from the saved row instead of restarting at `Skip to main content`. If a filter hides the
    row, focus falls back to the `#hl` herd list heading. The toast wording is unchanged.

### Fix re-walk — production keeper build ee5f3914 / index-Beq7ncwR.js

Walked the Add Rabbit form with the keyboard only at **390 × 800** and **320 × 800**. Both
widths gave the same **25 form stops** (was 23: two new chevron buttons). All 25 stops showed a
visible 2 px outline. The new order is:

1. **Animal Name \*** → `Ear Number` → `Set ID pattern` → `Buck` → `Doe` → `Unknown` → `Herd Status`
   → `More details (optional) — owner, cost and sale` → **9. Breed**.
2. **10. Show Breed choices** — new button at the right edge of the Breed box (32 × 32 px, same
   position and chevron); Enter/Space opens or closes the list; ArrowDown/ArrowUp/Home/End moves
   focus to the Breed box with the first matching option highlighted; Escape closes the list and
   keeps focus on the button.
3. **11. Variety / Color** — unchanged stop after the Breed arrow.
4. **12. Show Variety / Color choices** — new button at the right edge of the Variety box, same
   keyboard behavior and same look, position and pointer handlers.
5. **13. Birth month** → `Birth day` → `Birth year` → `Choose a birth date` → `Weight` →
   `Weight unit` → `Search Sire (Buck)` → `Search Dam (Doe)` →
   `More details (optional) — genetics, registry numbers and notes` → `+ Choose photos` → `Cancel`
   → `Save & Add Littermate` → **25. Save Rabbit**.

At 320 px, ArrowDown on the Breed arrow followed by Enter selected `Mutt - Meat Type`; choosing
`Holland Lop` and then using ArrowDown and Enter on the Variety arrow selected `Chestnut Agouti`.
At both widths, Enter on `Save Rabbit` closed the form, kept the saved toast wording
(`... (No ID) saved.`), and put focus on the new saved animal's `Open <name>` row in the herd list
with a visible 2 px outline. No stop fell back to `<body>`.

### Count

- Original walk stops: **44** (rows 1–21 page path from page load; rows 22–44 inside the form).
- Original BAD stop rows: **2** (row 30 Breed, row 31 Variety / Color — pointer-only chevron arrows).
- Form action rows: **3** (rows 45–47); original BAD: **1** (row 47 save focus lands on body).
- Original total BAD rows: **3**; fixed in `ee5f3914`: rows **30, 31 and 47** (3 of 3; none open).
- Fix re-walk form stops: **25** at both 390 px and 320 px (was 23 inside the form).
- Skipped control named: **Close modal (X)**, top right of the dialog header; reached by Shift+Tab
  from Animal Name and by Tab after Save Rabbit wraps.
- Focus ring: visible on all 44 stops; no stop hidden behind the modal header or sticky footer.
- Focus trap: closed; Tab goes Save Rabbit → Close modal → Animal Name, and Shift+Tab goes Animal
  Name → Close modal → Save Rabbit.
- Breeding Record pairing form: **10** visible Tab stops (11 controls with disabled submit), shorter
  than this form's 23 stops, so not walked.

## PART 2 — FOR AI / DEVELOPERS

### Walk method

- Build: `npm run build` on local `main` at `2f5465ccb`; `dist/build.json` recorded entry
  `assets/index-CSmPYBH_.js`, commit `2f5465cc`, `builtAt` `2026-12-29T10:38:27.068Z`, `dev false`.
  Served from the chat's local static server on port 3009 through the preview hostname.
- Browser: Cloud browser Playwright tab at 1280 × 800. Page `/herd/`, workspace Rabbit with 1 animal
  and 0 breedings after Getting Started and removing sample records. All navigation and activation
  used `page.keyboard.press` (`Tab`, `Shift+Tab`, `Enter`, `Escape`) and `page.keyboard.type`.
- Stop capture: for each focus target, recorded tag, type, id, associated label or `aria-label`,
  rect, `:focus-visible`, computed outline/box-shadow with non-zero width/alpha, `elementFromPoint`
  hit test at the centre, and whether it sat inside the dialog, scroll body, header or footer.
- Ring/coverage results: all 44 stops reported a 2 px outline/ring; all form controls were inside
  the scroll body or footer hit areas and none was covered by header, footer or scroll edge.
- Trap check: from initial focus, Shift+Tab reached `Close modal`, then `Save Rabbit`; from
  `Save Rabbit`, Tab reached `Close modal`, then `Animal Name`.
- Action checks: opened the form repeatedly by keyboard; typed a name for the edited and saved
  cases; checked `role="alert"`, `role="status"`, dialog presence and `document.activeElement`
  after Escape, Cancel, Discard changes, Keep editing and Save.
- Fix build/re-walk: `npm run build` on the queue branch from `ee5f39145`; `dist/build.json`
  recorded entry `assets/index-Beq7ncwR.js`, commit `ee5f3914`, `builtAt` `2026-12-29T11:00:13.894Z`,
  `dev false`. Cloud browser Playwright at 390 × 800 and 320 × 800 on `/herd/` in a fresh empty
  Rabbit workspace; all form navigation used `Tab`, and arrow/Enter/Space/Escape tested the two
  chevron buttons. Focus after save was read from `document.activeElement` and its `data-animal-open-id`, outline and
  accessible name.
- Breeding form length: counted visible, enabled, non-negative-tabindex controls inside
  `section` containing `h2#pl` on `/breeding/`: 10 tabbable (11 total including the disabled
  `Log Rabbit Breeding` submit).

### Source anchors

- Dialog shell and initial focus: `src/components/animalEditor/useAnimalEditorModalUnits.ts`
  (`useAccessibleDialog({ initialFocusRef: nameInputRef })`), `src/components/DialogShell.tsx`.
- Close modal header button: `src/components/AnimalEditorModal.tsx` header button with
  `aria-label="Close modal"`.
- Field order: `src/components/animalEditor/AnimalEditorModalSections.tsx`,
  `AnimalEditorSpeciesFields.tsx`, `AnimalEditorBasicFields.tsx`,
  `AnimalEditorDetailsFields.tsx`, `AnimalEditorFooter.tsx`.
- Birth date fourth stop: `AnimalEditorBasicFields.tsx` `Choose a birth date` button; the hidden
  native date input is `tabIndex={-1}` and `aria-hidden="true"`.
- Arrow buttons (fixed): `src/components/BreedPicker.tsx` chevron is a `<button type="button">`
  with `aria-label="Show <label> choices"`, `aria-expanded` and `aria-controls` beside each
  combobox input; Enter/Space toggles the list, arrow keys focus the combobox with the active
  option, Escape closes the list; `onPointerDown`/`onMouseDown` still call `preventDefault` so
  pointer/touch behavior is unchanged.
- Unsaved ask row: `useAnimalEditorModalUnits.ts` `requestClose`/`confirmDiscard` and
  `AnimalEditorFooter.tsx` ask row `tabIndex={-1}`; `Discard changes` and `Keep editing`.
- Save focus (fixed): `animalEditorSaveHandlers.ts` passes the saved id to `onClose(savedId)`;
  `HerdOverlays.tsx` `closeAnimalEditor(savedAnimalId?)` waits two animation frames, focuses the
  row with matching `data-animal-open-id` in `HerdListCard.tsx`, and falls back to `#hl` if the
  row is not shown. Cancel and Escape still return focus through `useAccessibleDialog` to `Add Rabbit`.

### Limits

- The two folded `<details>` groups (`More details (optional)`) stayed closed; stops inside them
  were not walked. The record's visible default tab order is rows 1–44.
- Only the Add state was walked in the browser. The Edit state has the same field order; source
  shows it replaces `Save & Add Littermate` with `Delete Animal` before `Cancel` and keeps the
  same stop count.
- Phone width was re-walked for the Add form at 390 × 800 and 320 × 800 only; the Edit form was
  not separately re-walked at phone width (it shares the same save handler and focus path). Touch,
  screen reader, Safari and Firefox were not walked; the walks are Chromium.
- Dynamic rows such as a duplicate ear warning `Save anyway`, duplicate-name `Open existing ...`
  hint buttons, the unsaved-changes ask row, deleted notice and collision dialog were only checked
  where named in rows 45–46.
