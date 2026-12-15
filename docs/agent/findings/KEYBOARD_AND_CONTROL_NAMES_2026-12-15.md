SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# Keyboard and control names — Herd, animal record, Tasks

**Last-Edited Timestamp:** 2026-12-15

## PART 1 — FOR HUMANS

**The short answer:** no visible button or link on Herd, the animal record or Tasks is nameless, no
icon-only control is named by a glyph or just "button", the Tab order does not skip or trap a
visible control, and every stop shows a visible focus outline. Five clear defects were fixed. One
is the skip link sitting last in the Tab order instead of first (it lives in the protected
`src/App.tsx`, so it is a finding only). The rest are controls with a screen-reader name but no
visible label, plus one dialog that purposely ignores Escape. Those need Kim's design call.

### How this was checked

- Real headless Chromium (Playwright's bundled Chromium), production build, served on
  `http://127.0.0.1:3011`. Sample Rabbit workspace: 11 active animals, one animal
  (`Copper Creek Firestorm`, NZR-201) with one photo, 5 open and 2 done chores.
- Widths: **390x844** and **1280x900** for Herd, animal record and Tasks.
- **Not a real screen reader.** No VoiceOver, NVDA, JAWS or TalkBack run was made, and no claim
  about a screen reader is made here. Names came from the Chromium accessibility tree
  (CDP `Accessibility.getPartialAXTree`) for every visible, non-inert control. Keyboard checks
  used real Tab / Shift+Tab / Enter / Escape key events and read `document.activeElement`,
  focus visibility, and the 2 px sage `:focus-visible` outline.
- Dialogs were checked for focus moving in, Tab staying inside, Escape closing, and focus
  returning to the opener. `inert` background elements were excluded from the control count.
- No axe or other library was used, and no dependency was added.

### What was fixed (details and selectors in Part 2)

- Tasks inline delete confirmation no longer drops focus to `<body>`.
- Photo delete confirmation in the animal record no longer drops focus to `<body>`.
- The second step of Delete Animal now puts focus on `Keep it`.
- The care-journal weight refusal is now attached to the weight field with `aria-describedby`.
- The sex-change refusal in the animal editor is now attached to the sex group.

### Open findings for Kim

Numbers 6 to 28. Numbers 6 and 7 are keyboard behaviour; 8 to 28 are fields that have an
accessible name but no visible label (so sighted keyboard and cognitive users see only a
placeholder or nothing). Adding visible labels changes form height and layout, so these were
left as findings rather than redesigned here.

### What already passes

- **Names:** 0 nameless visible controls and 0 glyph-only names. Measured after the fixes:
  Herd 50 controls at 1280 and 48 at 390; animal record 36 at 1280 and 34 at 390; Tasks 36 at
  1280 and 34 at 390; Tasks add form 43 at 1280 and 41 at 390. Icon-only names are real words:
  `Clear herd search`, `Delete photo`, `Inspect full size`, `Previous photo`, `Next photo`,
  `Close photo viewer`, `Delete <chore title>`, `Complete <chore title>`, `Close modal`,
  `Zoom out preview`, `Inspect photo full size`.
- **Tab order:** every visible control in tab order was reached, nothing inert was focused,
  0 stops lacked a visible outline, and no screen had a focus trap loop outside a dialog.
  Collapsed `<details>` sections in the animal editor are hidden, not skipped.
- **Dialogs:** animal editor, batch print preview, species migration and the photo lightbox
  all moved focus in, trapped Tab inside, closed on Escape, and returned focus to the opener.
  The sample-before-add dialog (finding 7) traps focus but does not close on Escape.
- **Error messages:** animal name and birth date errors in the editor are attached with
  `aria-describedby`; the weight error is attached after the fix (finding 4); the sex-change
  error is attached after the fix (finding 5).

## PART 2 — FOR AI / DEVELOPERS

### Method and evidence

- Browser tooling: `playwright` (already a devDependency), headless Chromium, persistent profile
  `/tmp/bo-a11y/profile-audit`; origin port 3011 is required because OPFS storage is port-scoped.
- For names, each visible, non-inert element matching
  `button, a[href], input:not([type="hidden"]):not([type="file"]), select, textarea, [role="button"], [role="link"], [role="tab"], [role="switch"], [role="checkbox"], [role="radio"], [tabindex]:not([tabindex="-1"])`
  was queried through CDP `DOM.querySelector` and `Accessibility.getPartialAXTree`. A control
  failed when its AX name was empty, or matched a glyph-only regex or `^button$`.
- Tab walk: blur, click empty page corner, press Tab up to 200 times, record each
  `document.activeElement` identity, `:focus-visible`, outline width/style and `[inert]` ancestry.
  Convergence when a stop repeats; report loop index. Every fixed-state walk ended in a
  single cycle (loop index = stops + 1) with `no-outline=0` and `inert=0`.
- Dialog check: click opener, confirm `[role="dialog"]` exists and focus is inside, press Tab up
  to 80 times checking containment, press Escape, confirm dialog gone and record focus.
- Testing was done with a local static server for `dist/` (SPA fallback to `index.html`). The
  before-state screenshots were captured from the pre-fix build; `before-tasks-1280.png` was
  recaptured from a detached worktree of `4bd14acb` with the same sample profile. After-state
  screenshots come from the fixed build. All screenshots are in
  `docs/agent/state/a11y-names-2026-12-15/`.

### Fixed findings (red test first)

1. **Focus loss after opening a task's inline delete confirmation.** Screen: Tasks, `390x844`
   and `1280x900`. Selector: `section[aria-label="Task list"] button[aria-label^="Delete "]`.
   Before: activating Delete moved focus to `<body>`. Fix in `src/components/TasksScreen.tsx`:
   focus `Keep` on open; Escape or Keep restores focus to that row's Delete button; `Yes, delete`
   moves focus to the `section[aria-label="Task list"]` (`tabIndex={-1}`). Test:
   `src/components/__tests__/tasksScreen.render.test.tsx` — "moves focus into the delete
   confirmation, and back to Delete on Keep or Escape" (failed before the fix).
2. **Focus loss after opening a photo's delete confirmation.** Screen: animal record photo
   gallery, `390x844` and `1280x900`. Selector: `button[aria-label="Delete photo"]`. Before:
   activating Delete moved focus to `<body>`. Fix in `src/components/AnimalPhotoGallery.tsx`:
   focus `Cancel` on open; Cancel or Escape restores focus to the Delete photo button, or to
   `+ Add Photos` when the last photo was removed. Test:
   `src/components/__tests__/animalPhotoGalleryEdges.render.test.tsx` — "moves focus to Cancel
   when the confirmation opens, and back to Delete photo on Cancel or Escape" (failed before).
3. **Focus loss on the second step of Delete Animal.** Screen: animal editor dialog opened from
   the animal record, `390x844` and `1280x900`. Selector: `[role="dialog"]` button
   `Delete anyway` then `Keep it`. Before: clicking `Delete anyway` moved focus to `<body>`.
   Fix in `src/components/animalEditor/DeleteAnimalDialog.tsx`: `autoFocus` on `Keep it` in the
   confirming branch. Test: `src/hooks/__tests__/deleteAnimalInUse.test.tsx` — "moves focus to
   Keep it when the delete confirmation step opens" (failed before).
4. **Weight refusal not attached to the weight field.** Screen: animal record care journal,
   `390x844` and `1280x900`. Selector: `input[aria-label^="Weight ("]` with error
   `#care-log-weight-error`. Before: `aria-invalid="true"` but no `aria-describedby`. Fix in
   `src/components/herd/HerdCareJournal.tsx`: `aria-describedby="care-log-weight-error"` while
   the refusal shows. Test: `src/components/__tests__/herdScreenResiduals.render.test.tsx`
   weight refusal test now asserts the attribute is set and cleared (failed before). Browser
   after-fix check: `aria-describedby="care-log-weight-error"` resolves to
   "Type pounds (0.42) or ounces (7 oz). Nothing saved." at 1280.
5. **Sex-change refusal not attached to the sex group.** Screen: animal editor dialog opened
   from the animal record, `390x844` and `1280x900`. Selector:
   `[role="group"][aria-labelledby$="-sex-label"]` with error `#<baseId>-sex-error`. Before: the
   error had `role="alert"` but no id and the group had no `aria-describedby`. Fix in
   `src/components/herd/AnimalEditorSections.tsx`. Test:
   `src/components/__tests__/animalEditorModal.render.test.tsx` — "ties a sex-change refusal
   message to the sex group" (failed before).

### Open findings (for Kim — design decision)

6. **Skip link is last in the Tab order.** Screens: Herd, animal record, Tasks. Widths:
   `390x844`, `1280x900`. Selector: `a[href="#main-content"]` ("Skip to main content", rendered
   last in the DOM in protected `src/App.tsx` around line 733). A keyboard user tabs through the
   whole header and bottom nav before reaching it. Not changed because `src/App.tsx` is on the
   protected list.
7. **Sample-before-add dialog ignores Escape.** Screen: Herd (Add animal while sample records
   exist). Widths: `390x844`, `1280x900`. Selector: the `[role="dialog"]` titled "Sample rabbit
   data is still here" (opened from Add Rabbit). Focus moves in and Tab stays inside, but Escape
   does not close it because `closeOnEscape: false` is set deliberately in
   `src/components/herd/HerdOverlays.tsx`. Left as a finding because the choice of a forced
   choice is a design decision.
8. **Herd search field has no visible label.** Screen: Herd. Widths: `390x844`, `1280x900`.
   Selector: `input[placeholder="Name, ID, breed…"]` (aria-label "Search Rabbit by name, ID,
   breed, variety, or cage"). Has an accessible name; only the placeholder is visible.
9. **Tasks add form — Chore title.** Screen: Tasks add form. Widths: `390x844`, `1280x900`.
   Selector: `form input[aria-label="Chore title"]`.
10. **Tasks add form — Chore due date.** Screen: Tasks add form. Widths: `390x844`, `1280x900`.
    Selector: `form input[aria-label="Chore due date"]`.
11. **Tasks add form — Chore category.** Screen: Tasks add form. Widths: `390x844`,
    `1280x900`. Selector: `form select[aria-label="Chore category"]`.
12. **Tasks add form — Chore priority.** Screen: Tasks add form. Widths: `390x844`,
    `1280x900`. Selector: `form select[aria-label="Chore priority"]`.
13. **Tasks add form — Linked animal.** Screen: Tasks add form. Widths: `390x844`,
    `1280x900`. Selector: `form select[aria-label="Linked animal"]`.
14. **Care journal — entry type.** Screen: animal record care journal. Widths: `390x844`,
    `1280x900`. Selector: `select[aria-label="Care or weight log entry type"]`.
15. **Care journal — entry date.** Screen: animal record care journal. Widths: `390x844`,
    `1280x900`. Selector: `input[aria-label="Entry date"]` (type=date, no visible label).
16. **Care journal — weight.** Screen: animal record care journal. Widths: `390x844`,
    `1280x900`. Selector: `input[aria-label^="Weight ("]` (placeholder is the only visible text).
17. **Care journal — short summary.** Screen: animal record care journal. Widths: `390x844`,
    `1280x900`. Selector: `input[aria-label="Short summary"]`.
18. **Care journal — optional notes.** Screen: animal record care journal. Widths: `390x844`,
    `1280x900`. Selector: `input[aria-label="Optional notes"]`.
19. **Care journal — medication or vaccine name.** Screen: animal record care journal, shown
    for Health / Vet. Widths: `390x844`, `1280x900`. Selector:
    `input[aria-label="Medication or vaccine name"]`.
20. **Care journal — dosage.** Screen: animal record care journal, shown for Health / Vet.
    Widths: `390x844`, `1280x900`. Selector: `input[aria-label="Dosage"]`.
21. **Care journal — administration route.** Screen: animal record care journal, shown for
    Health / Vet. Widths: `390x844`, `1280x900`. Selector:
    `input[aria-label="Administration route"]`.
22. **Care journal — withdrawal days.** Screen: animal record care journal, shown for
    Health / Vet. Widths: `390x844`, `1280x900`. Selector:
    `input[aria-label="Withdrawal days"]`.
23. **Care journal — body condition score.** Screen: animal record care journal, shown for
    Health Score / BCS. Widths: `390x844`, `1280x900`. Selector:
    `input[aria-label="Body condition score"]`.
24. **Care journal — FAMACHA eye score.** Screen: animal record care journal, shown for
    Health Score / BCS. Widths: `390x844`, `1280x900`. Selector:
    `input[aria-label="FAMACHA eye score"]`.
25. **Care journal — fecal egg count.** Screen: animal record care journal, shown for
    Health Score / BCS. Widths: `390x844`, `1280x900`. Selector:
    `input[aria-label="Fecal egg count (EPG)"]`.
26. **Care journal — scan or palpation result.** Screen: animal record care journal, shown for
    Palpation / Ultrasound. Widths: `390x844`, `1280x900`. Selector:
    `select[aria-label="Scan or palpation result"]`.
27. **Care journal — estimated offspring count.** Screen: animal record care journal, shown
    for Palpation / Ultrasound. Widths: `390x844`, `1280x900`. Selector:
    `input[aria-label="Estimated offspring count"]`.
28. **Photo caption has no visible label.** Screen: animal record photo gallery. Widths:
    `390x844`, `1280x900`. Selector: `input[aria-label="Photo caption"]` (placeholder only).

Notes on the unlabelled-field findings: all of them have a real accessible name
(`aria-label`); the defect is that no visible `<label>` or text is tied to the control, so a
sighted user with a keyboard or cognitive load must rely on placeholder text or guess. The care
journal checkbox "Earned Official Show Leg" is wrapped with visible text and does pass. The
conditional care journal fields (19–27) were browser-checked at 1280 across every entry type and
the markup is the same at 390. No control was found that exists only on hover on these screens;
hover classes only change colour. No screen-reader run was made.
