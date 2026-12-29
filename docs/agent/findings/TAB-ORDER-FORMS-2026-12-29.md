SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# Tab order and focus on the longest form: Add/Edit Rabbit

Form walked: **Add/Edit Rabbit** — production keeper build **2f5465cc / index-CSmPYBH_.js**,
`builtAt` `2026-12-29T10:38:27.068Z` (`dist/build.json`, `dev false`). Walked with the keyboard
only at desktop size 1280 × 800, from `/herd/` page load to the `Save Rabbit` button. This page
reports only; no app code changed.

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
30. **Breed** — combobox; opens the suggestion list on focus, arrows and Enter choose. **BAD —
    mouse-only arrow:** the chevron span at the right edge opens the list by mouse but cannot
    receive Tab focus. The text box itself gives the same action by keyboard.
31. **Variety / Color** — combobox; same screen order and same keyboard path. **BAD — mouse-only
    arrow:** the chevron span at the right edge cannot receive Tab focus.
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
    says `Tab Order Doe (No ID) saved.` **BAD — focus is lost after save:** active element is
    `<body>`, so the next Tab restarts at `Skip to main content` instead of the saved row or
    `Add Rabbit`.

### Count

- Stops walked: **44** (rows 1–21 page path from page load; rows 22–44 inside the form).
- BAD stop rows: **2** (row 30 Breed, row 31 Variety / Color — pointer-only chevron arrows).
- Form action rows: **3** (rows 45–47); BAD: **1** (row 47 save focus lands on body).
- Total BAD rows: **3**.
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
- Pointer-only arrows: `src/components/BreedPicker.tsx` chevron `<span aria-hidden="true"
  onClick={...}>` beside each combobox input; the input opens on focus and handles ArrowUp,
  ArrowDown, Home, End, Enter and Escape.
- Unsaved ask row: `useAnimalEditorModalUnits.ts` `requestClose`/`confirmDiscard` and
  `AnimalEditorFooter.tsx` ask row `tabIndex={-1}`; `Discard changes` and `Keep editing`.
- Save focus loss: save handler calls `onClose()` and the modal unmounts without a focus-return
  target (`src/components/animalEditor/animalEditorSaveHandlers.ts`, `useAnimalEditorModalUnits.ts`);
  `Add Rabbit` remains the trigger but is not refocused.

### Limits

- The two folded `<details>` groups (`More details (optional)`) stayed closed; stops inside them
  were not walked. The record's visible default tab order is rows 1–44.
- Only the Add state was walked in the browser. The Edit state has the same field order; source
  shows it replaces `Save & Add Littermate` with `Delete Animal` before `Cancel` and keeps the
  same stop count.
- Phone width, touch, screen reader, Safari and Firefox were not walked; the walk is Chromium at
  1280 × 800.
- Dynamic rows such as a duplicate ear warning `Save anyway`, the unsaved-changes ask row, deleted
  notice and collision dialog were only checked where named in rows 45–46.
