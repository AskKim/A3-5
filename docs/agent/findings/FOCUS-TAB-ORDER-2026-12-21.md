SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# Focus and tab order on the longest keeper form — 2026-12-21

**Last-Edited Timestamp:** 2026-12-21
**Job:** `FOCUS-TAB-ORDER-1`, idle shape 6 from `AskKim/buffy` `agent/IDLE_WORK_SHAPES.md`: "Tab order and focus on the longest form." Report only. No app code, copy, test, gate, ceiling, budget, master prompt, `release.yml`, live deploy or `AskKim/Pedigree` changed.
**Base:** fresh `origin/main` `12f3e06bf` from `AskKim/A3-5`.
**Build walked:** keeper `dist/` built with `npm run build` from this tree (base `/`, entry `/assets/index-nrBL5N5M.js`), served by `vite preview` on port 3025 through the chat preview host. Seeded once with the built-in sample herd (`327 records`, Rabbit).

## PART 1 — FOR HUMANS

### The form picked and why it is the longest

The walk used **Add Rabbit** (`AnimalEditorModal`, opened from Herd → `Add Rabbit`, route `/herd/`). The same form is **Edit Rabbit**. It is the longest keeper form because:

- `useAnimalEditorForm.ts` holds **41 fields** for this one form.
- With both optional folds open and the 327 sample records present, the form has **33 focus stops**: close button, 8 identity/status controls, 10 controls inside the two `More details (optional)` folds, breed, variety, 4 birth-date controls, weight and unit, Include Archived, Sire, Dam, photo button, Cancel and Save. With both folds closed it has 23.
- Sold, Deceased and Cull conditional fields add more stops; this walk used the default Add Rabbit state with both folds open. No other keeper form has more controls.

### What was driven

Keyboard only: Tab and Shift+Tab through the whole form, once each, at **390×844** and **1280×900**. Both `More details (optional)` folds were opened with Enter on their summaries before the full walk; the closed state was also walked once at 1280×900. The sample-data question (`Keep both`) was accepted. Every stop, its label, its position and the active element after each key press were recorded.

No stop was out of the visual reading order: tab order matched top-to-bottom and left-to-right order at both widths, with folds closed and open.

### Findings, worst first

#### FOCUS-ADD-RABBIT-1 — duplicate ear number warning is off screen and skipped

- **Form / route / controls:** Add Rabbit, `/herd/`; `ID` (`Ear number, e.g. NZR-301`), `Save Rabbit`, warning `Tattoo NZR-302 is already used by Copper Creek Blaze. Save anyway?` and its `Save anyway` button.
- **What happens:** At 390×844, fill in a name and a breed, type the existing ear number `NZR-302`, scroll the form body to the bottom, focus `Save Rabbit` and press Enter. The warning is inserted near the top, after the ID field. The body stays at the bottom (`scrollTop` 903 = max 903), so the warning renders at y = -503 to -405, **above the visible area**. Focus stays on `Save Rabbit`. The next Tab goes to `Close modal` at the top of the dialog, not to `Save anyway`. Pressing Enter again on `Save Rabbit` saves anyway, because the second pass skips the warning check once it is set.
- **What a keyboard or switch keeper loses:** They press Save, see no change where they are looking, and a second press saves the duplicate without the warning ever being seen. The new `Save anyway` control is before the current focus in DOM order, so forward Tab never lands on it until the full form is cycled. Only `submitGuardError` scrolls into view; this warning has no scroll or focus call.
- **Source lines:** `src/components/AnimalEditorModal.tsx:1135-1144` sets the warning; `src/components/AnimalEditorModal.tsx:1279-1291` renders it; no focus or scroll call there (compare `:431-435` which scrolls `submitGuardError`).
- **Width seen:** 390×844 (off screen). Focus stays on `Save Rabbit` and Tab goes to `Close modal` at 1280×900 too; at 1280 with the body at the top the warning was visible at y = 259.

#### FOCUS-ADD-RABBIT-2 — Breed and Variety lists stay open after focus leaves and stack

- **Form / route / controls:** Add Rabbit, `/herd/`; `Breed` and `Variety / Color` comboboxes and their suggestion listboxes.
- **What happens:** Focusing `Breed` opens its listbox (`aria-expanded="true"`, 57 options). Press Tab to `Variety / Color`: its own listbox opens, and **both listboxes stay open at once** (`Breed` listbox y = 456 to 678, `Variety / Color` listbox y = 426 to 484 at 390×844). Tab on through the rest of the form and both stay in the page with `aria-expanded="true"` on the unfocused comboboxes. An empty `Breed` list covers 222 px of the fields below the field. Pressing Escape while a stale list is open closes that list first, not the dialog; a second Escape is needed.
- **What a keyboard or switch keeper loses:** The list they left open covers the fields they tab to next, and a screen reader still meets listboxes whose combobox no longer has focus. The list is only closed by an outside pointer press, Escape, Enter or a choice, never by blur.
- **Source lines:** `src/components/BreedPicker.tsx:317` opens the list on `onFocus`; the only outside close is `pointerdown` at `:155-159`; keyboard close is in `:326-349`; listbox renders at `:375-435` with options `tabIndex={-1}` at `:409-410`.
- **Width seen:** 390×844 (full Tab walk). Same component and same focus code runs at 1280×900.

#### FOCUS-ADD-RABBIT-3 — unsaved-changes ask is skipped and `Keep editing` loses focus

- **Form / route / controls:** Add Rabbit, `/herd/`; `Animal Name *`, then Escape, and the ask row `Discard changes` / `Keep editing`.
- **What happens:** Type in `Animal Name` and press Escape (or press `Cancel`). The ask row appears in the footer (y = 540 to 572 at 1280×900). Focus stays in `Animal Name`. The next Tab moves to `ID`, so forward Tab skips both `Discard changes` and `Keep editing`. Move focus to `Keep editing` and press Enter: the row unmounts and focus falls to `BODY`, outside the dialog. The next Tab is caught by the trap and goes to `Close modal` at the top, not back to the field the keeper was editing.
- **What a keyboard or switch keeper loses:** They press Escape and nothing closes; Tab carries on through the form away from the choices. Choosing `Keep editing` throws their place away, so the next Tab restarts at the top of the long form.
- **Source lines:** `src/components/AnimalEditorModal.tsx:556-568` sets `confirmDiscard`; the row is `:1963-1987`; `Keep editing` at `:1982` only calls `setConfirmDiscard(false)` with no focus target.
- **Width seen:** 1280×900. The same code runs at 390×844.

#### FOCUS-ADD-RABBIT-4 — blank-breed warning buttons sit before the focused Save button

- **Form / route / controls:** Add Rabbit, `/herd/`; `Animal Name *`, `Save Rabbit`, and the warning `No breed or variety/color — save without a breed?` with `Go Back` / `Save Anyway`.
- **What happens:** Fill `Animal Name`, leave `Breed` and `Variety / Color` empty, focus `Save Rabbit` and press Enter. The warning appears in the footer above Cancel and Save (y = 528), and focus stays on `Save Rabbit`. The next Tab goes to `Close modal` (wrap), skipping `Go Back` and `Save Anyway`. Shift+Tab reaches `Cancel`, then `Save Anyway`. Pressing Enter again on `Save Rabbit` stays on the warning.
- **What a keyboard or switch keeper loses:** To save with a blank breed using a keyboard or switch, the keeper must Shift+Tab twice in the right place or Tab through the whole form again; forward Tab from Save does not offer the two choices the warning just added.
- **Source lines:** `src/components/AnimalEditorModal.tsx:1132` sets the warning; `:1889-1913` renders it before the actions row; `Cancel` and `Save Rabbit` are `:1989-2009`; `Go Back` refocuses Breed at `:1901`.
- **Width seen:** 1280×900. Same DOM order at 390×844.

#### FOCUS-ADD-RABBIT-5 — visible chevron arrows with no focus stop (named, works by design)

- **Form / route / controls:** Add Rabbit, `/herd/`; the chevron at the right of `Breed` and `Variety / Color` (`span id="…-toggle"`).
- **What happens:** Each chevron is a visible `span` with `onClick`, `aria-hidden="true"` and no `tabIndex`; it has no focus stop. It is the only visible control found with no focus stop at all.
- **Why it is not counted as a defect:** The same list opens from the focused combobox with ArrowDown/ArrowUp and closes with Escape, and the pointer-only arrow keeps the phone keyboard down by design (rule R3-3). Keyboard keepers get the list from the input.
- **Source lines:** `src/components/BreedPicker.tsx:352-372` (span toggle, `aria-hidden="true"`); keyboard handling at `:326-349`; options `tabIndex={-1}` at `:409-410`.
- **Width seen:** 390×844 and 1280×900.

### What already works (do not redo)

- **Focus trap in the main dialog:** Add Rabbit opens with focus in `Animal Name` (`initialFocusRef: nameInputRef`, `AnimalEditorModal.tsx:571-575`). Tab from `Save Rabbit` wraps to `Close modal`, then `Animal Name`; Shift+Tab from `Animal Name` goes to `Close modal` and wraps to `Save Rabbit`. The background is inert while the dialog is open (`useAccessibleDialog.ts:115-140`, `:178-213`). The dialog traps focus correctly.
- **Focus restore:** Escape on an unchanged Add Rabbit closes it and returns focus to the `Add Rabbit` button. `Discard changes` also closes and returns focus to `Add Rabbit`.
- **Missing name refusal:** Saving with a blank name focuses `Animal Name` and shows the error (`AnimalEditorModal.tsx:1091`).
- **Blank-breed `Go Back`:** Pressing Enter on `Go Back` moves focus to the `Breed` field (`AnimalEditorModal.tsx:1901`).
- **Delete prompt inside Edit Rabbit:** It moves focus to `Keep it` (`DeleteAnimalDialog.tsx:77`, `:113`). Tab order is `Keep it` → `Archive it (recommended)` → `Delete anyway` → `Cancel`, then the rest of the dialog.
- **Birth date:** Month, day and year are three labeled stops and auto-advance when full (`AnimalEditorModal.tsx:407-408`); the hidden date input has `tabIndex={-1}` and `aria-hidden="true"` (`:1486-1487`).
- **Photo picker:** `+ Choose photos` is the focus stop; the hidden `input type="file"` is out of the tab order by design (`AnimalEditorPhotoSection.tsx:44-50`).
- **Phone width layout:** At 390×844 the dialog had no horizontal overflow (`scrollWidth` 390 = `clientWidth` 390). Focused fields scroll inside the form body so their bottom sat at or above 694 px with the footer top at 720 px; no focused field sat under the footer.
- **Reading order:** No stop was out of the visual reading order at either width, with folds closed or open.

### What could not be driven

- **Real on-screen keyboard at 390×844:** the headless browser has no phone keyboard. Field positions were measured with the keyboard closed only (`--kb-inset` 0). I could not prove where a field sits under an open keyboard. The dialog uses `kb-sheet-90vh`, and `BreedPicker` reads `--kb-inset` and `data-kb-open`, but that path was not exercised on a real phone.
- **Native birth-date picker:** `Choose a birth date` takes focus, but the OS date picker opened by `showPicker()` cannot be observed in headless Chromium; only the text parts and the focus stop were walked.
- **Conditional fields:** Sold, Deceased and Cull date/reason fields were not opened; the default Add Rabbit form with both folds open was walked.
- **Nested Ear number collision dialog:** the duplicate ear number took the inline warning path (`EarNumberCollisionDialog` was not opened), so its focus trap was not tested.

## PART 2 — FOR AI / DEVELOPERS

- **Finding ids and source lines:**

| Id | Control label | Screen / route | Source line | Width seen |
| --- | --- | --- | --- | --- |
| `FOCUS-ADD-RABBIT-1` | `Save Rabbit` / `Save anyway` (duplicate ear number warning) | Add Rabbit, `/herd/` | `AnimalEditorModal.tsx:1135-1144`, `:1279-1291` | 390×844; focus/Tab same at 1280×900 |
| `FOCUS-ADD-RABBIT-2` | `Breed`, `Variety / Color` listboxes | Add Rabbit, `/herd/` | `BreedPicker.tsx:317`, `:155-159`, `:375-435` | 390×844 |
| `FOCUS-ADD-RABBIT-3` | `Discard changes` / `Keep editing` | Add Rabbit, `/herd/` | `AnimalEditorModal.tsx:556-568`, `:1963-1987` (Keep editing `:1982`) | 1280×900 |
| `FOCUS-ADD-RABBIT-4` | `Go Back` / `Save Anyway` (blank breed) | Add Rabbit, `/herd/` | `AnimalEditorModal.tsx:1132`, `:1889-1913` | 1280×900 |
| `FOCUS-ADD-RABBIT-5` | `Breed` / `Variety / Color` chevron toggle | Add Rabbit, `/herd/` | `BreedPicker.tsx:352-372` | 390×844, 1280×900 |

- **Longest form count:** `AnimalEditorModal` renders 41 form fields from `useAnimalEditorForm.ts`; full Tab cycle with both folds open and 327 sample records = 33 unique stops (23 with folds closed). Walk script collected every `document.activeElement` after real `Tab` and `Shift+Tab` key presses, plus bounding rects, `details` state, `aria-expanded`, listbox rects and footer/body scroll geometry.
- **Trap implementation checked:** `useAccessibleDialog.ts` (`FOCUSABLE_SELECTOR`, `getVisibleFocusableElements`, `handleKeyDown` Tab branch, inert background, focus restore). Main dialog trap passed both directions.
- **Build served:** `npm run build` keeper `dist/` (base `/`, entry `/assets/index-nrBL5N5M.js`), `vite preview --port 3025 --host 0.0.0.0`; walk in Chromium via the preview host at 390×844 and 1280×900. Sample data seeded via Getting Started (`Keep My Workspace` → `Continue`).
- **No app code changed.** Findings page only: `docs/agent/findings/FOCUS-TAB-ORDER-2026-12-21.md`, its rows in `docs/README.md` and `docs/agent/README.md`, and its line in `docs/agent/LIVE_DOCS.txt`. No gate, ceiling, budget, master prompt, `AskKim/Pedigree`, `release.yml`, live deploy or dev Pages workflow touched.
