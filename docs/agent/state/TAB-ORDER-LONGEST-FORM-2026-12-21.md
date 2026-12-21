SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# State page — tab order and focus on the longest form (TAB-ORDER-LONGEST-FORM-1), 2026-12-21

**Last-Edited Timestamp:** 2026-12-21
**Job:** `TAB-ORDER-LONGEST-FORM-1`, idle work shape 6 from `AskKim/buffy` `agent/IDLE_WORK_SHAPES.md`: walk the longest keeper form with Tab and Shift+Tab, name every stop that is out of order or invisible, fix only a stop that is invisible or unreachable.
**Base:** fresh `AskKim/A3-5` `origin/main` `3ac61009a` (`3ac61009a`), branch `freebuff/tab-order-longest-form-1`.
**Build stamp (walk):** keeper build served from `dist/` at base `/`: `assets/index-Cns7XKCz.js`, `commit: 3ac61009`, `builtAt: 2026-12-21T13:41:18.582Z`, `appVersion: 0.1.0-alpha.4`, `dev: false`. Walked in headless Chromium through Playwright at 390 × 844 and again at 1280 × 900, keyboard only for every stop after setup.
**Code changed:** none. No fix was needed. Docs only.

## PART 1 — FOR HUMANS

### The form

**Edit animal / Add Rabbit dialog (`AnimalEditorModal`), opened as `Edit animal` from Herd → `Copper Creek Crimson Clover` → `Edit`.** It is the longest single form a keeper fills and submits:

- 36 visible focusable stops at rest: 20 form fields and 16 buttons, summaries, checkboxes and actions, ending at the submit button `Save Rabbit`.
- 328 Tab stops in total with both `<details>` folds open (`owner, cost and sale`; `genetics, registry numbers and notes`), because the Sire and Dam pickers each add 146 option buttons while open (stops 26–171 and 174–319).
- For comparison, Settings with every section open has more stops (97) and more form controls (43), but Settings is a list of auto-saving sections with no Save button. The Edit animal dialog is one form with one `Save Rabbit` button, so it is the longest form in the shape 6 sense.

### Stop list at 390 × 844 (build `assets/index-Cns7XKCz.js`, `3ac61009`)

Both optional folds were open before the walk. Setup clicks (onboarding, opening the record, expanding the second fold) are not stops. Every stop below was reached with Tab only; the reverse walk was Shift+Tab only.

| # | Stop (label) | Kind · note |
| --- | --- | --- |
| 1 | Close modal | button, 40 × 40; first stop; dialog trap start |
| 2 | Animal Name * | text input; initial focus when the dialog opens |
| 3 | ID | text input (placeholder `ID, e.g. NZR-301`) |
| 4 | Buck | sex button, 36 high |
| 5 | Doe | sex button, 36 high |
| 6 | Unknown | sex button, 36 high |
| 7 | Herd Status | select, 44 high |
| 8 | More details (optional) — owner, cost and sale | `<summary>`, 40 high |
| 9 | Owned | ownership button, 36 high |
| 10 | Reference | ownership button, 36 high |
| 11 | Outside | ownership button, 36 high |
| 12 | Archived (storage box for records) | checkbox, 13 × 13, label wraps |
| 13 | Needs review (finish record details) | checkbox, 13 × 13, label wraps |
| 14 | Cull flag — remove from breeding | checkbox, 13 × 13, label wraps |
| 15 | Breed | combobox text input (listbox stays closed on focus after the earlier fix) |
| 16 | Variety / Color | combobox text input |
| 17 | Birth Date | text input, `aria-label="Birth month"`, 20 × 23 |
| 18 | Birth day | text input, 20 × 23 |
| 19 | Birth year | text input, 36 × 23 |
| 20 | Choose a birth date | button, 32 × 32 (the hidden `input[type="date"]` is `tabindex="-1"`, 1 px high; this button is its keyboard route) |
| 21 | Weight | text input, 48 high |
| 22 | Weight unit | select, 48 high |
| 23 | Include Archived (282) | checkbox, 13 × 13, label wraps |
| 24 | Sire (Buck) | search combobox input; focusing it opens the listbox |
| 25 | Clear | chip button for the selected sire, 29 × 15 |
| 26–171 | Sire (Buck) search results | 146 option buttons, 33–34 high: `Unknown or outside herd Buck`, then candidates from `Briarwood Baron N3-1 (NZR-N301)` through `Timberline Sterling T5-29 (NZR-T529)`; each stop scrolls the listbox, the dialog keeps the row in view |
| 172 | Dam (Doe) | search combobox input; focusing it opens its listbox |
| 173 | Clear | chip button for the selected dam, 29 × 15 |
| 174–319 | Dam (Doe) search results | 146 option buttons, 33–34 high: `Unknown or outside herd Doe`, then candidates from `Briarwood Dahlia …` through `Timberline Velvet T4-14 (NZR-T414)` |
| 320 | More details (optional) — genetics, registry numbers and notes | `<summary>`, 56 high |
| 321 | Registration # | text input, 42 high |
| 322 | Breeder | text input, 42 high |
| 323 | Owner | text input, 42 high |
| 324 | Memo Pad | textarea, 64 high (the animal note) |
| 325 | + Choose photos | button, 36 high |
| 326 | Delete Animal | button, 42 high |
| 327 | Cancel | button, 48 high |
| 328 | Save Rabbit | submit button, 48 high; last stop |
| — | (wrap) | Tab from `Save Rabbit` lands on `Close modal` (stop 1) |

**Reverse walk (Shift+Tab).** From `Close modal`, Shift+Tab wraps to `Save Rabbit`, then: Cancel → Delete Animal → + Choose photos → More details (optional) — genetics, registry numbers and notes → Clear (dam chip) → Dam (Doe) → Clear (sire chip) → Sire (Buck) → Include Archived (282) → Weight unit → Weight → Choose a birth date → Birth year → Birth day → Birth Date → Variety / Color → Breed → Cull flag — remove from breeding → Needs review (finish record details) → Archived (storage box for records) → Outside → Reference → Owned → More details (optional) — owner, cost and sale → Herd Status → Unknown → Doe → Buck → ID → Animal Name * → Close modal. That is 36 stops: Shift+Tab skips both option lists because the listboxes only open when focus enters the search input and close when focus moves to the previous field. Shift+Tab from the initial focus (`Animal Name *`) goes to `Close modal`.

### Out of order or invisible stops

| Check | Result |
| --- | --- |
| Stop that lands on something invisible | **None.** Every one of the 328 stops passed `checkVisibility({ opacity, CSS })` and had a non-zero rect. |
| Stop that jumps backwards | **None.** Document order matches visual reading order at 390 (single column) and at 1280 (grid rows left to right, top to bottom): Name · ID → Buck · Doe · Unknown · Herd Status → Owned · Reference · Outside → Archived · Needs review → Cull flag → Breed · Variety → Birth month · Birth day · Birth year · Choose a birth date → Weight · Weight unit → Include Archived → Sire picker → Dam picker → Registration # · Breeder · Owner → Memo Pad → + Choose photos → footer actions. No focus stop moved up the page, and no focus stop moved a field off screen. |
| Visible field skipped by Tab | **None.** The 36 visible focusables inside the dialog at rest (same selector as the dialog trap) match the 36 non-option stops one-to-one. The only visible form controls not in the Tab order are the deliberately hidden date input (`tabindex="-1"`, 1 px high) and the photo file inputs (not rendered until `+ Choose photos`), with visible buttons as their keyboard route. |
| Focus lost | **None.** `document.activeElement` stayed inside the dialog for every stop and after the wrap. The page did not take focus. |
| Field scrolled off screen | **None.** Every stop was fully inside the 390 × 844 window when focused (`inWindow = true`), and `elementFromPoint` at the stop's centre hit the stop itself. The dialog body scrolled to follow focus (scrollTop 0 → 2004 at the bottom of the form); window scroll stayed 0 because the dialog locks body scroll. |

### Header, sample banner and dialog: trap or leak

| Region | Stops at 390 | Stops at 1280 | Trap or leak |
| --- | --- | --- | --- |
| Header | 2: `The Free Pedigree Project` link, `Settings` button (both 44 high) | 10: `The Free Pedigree Project`, `All Species`, `Dashboard`, `Herd`, `Bench`, `Breeding Record`, `Pedigree`, `Memo`, `Keyboard shortcuts help`, `Settings` | **No trap.** Focus passes through in DOM order and moves on to the page. In headless Chromium the document wraps at its own ends (Shift+Tab from the first header link lands on the last control on the page); nothing holds focus in the header. |
| Sample banner area on Home | 5: `Dismiss save notice` (15 high), `Open Rabbit herd` (36), `Remove sample data — choose a species or all` (36), `Details` (36), `Close device capability notice` (36) | Same 5 labels (headers at y = 88 / 251 / 317) | **No trap.** Focus goes through them in DOM order into the page content (`Open All species Memo Pad`, `Hide strip`, `Week Ahead — Next 7 Days`, …). None leaks focus or blocks it. |
| Edit animal dialog | 36 base stops + 292 option stops | Same 328 stops on the final run | **Traps focus, no leak.** Initial focus is `Animal Name *`. Tab on `Save Rabbit` wraps to `Close modal`; Shift+Tab on `Close modal` wraps to `Save Rabbit`; Shift+Tab on `Animal Name *` goes to `Close modal`. While the dialog is open, the header and sample banner behind it get `inert` and cannot be reached by Tab. |

### Order notes left for the owner (not fixed)

These are visible, reachable stops. They are order or target-size questions, so this job leaves them to the owner.

1. **Sire and Dam listboxes are in the Tab order.** Focusing `Sire (Buck)` opens its listbox; forward Tab then walks `Clear` and all 146 option buttons before `Dam (Doe)`. `Dam (Doe)` does the same with its 146 options before the genetics fold. So 292 of the 328 stops are option rows. Shift+Tab never enters the option lists. One faster 1280 run showed 287 stops (130 Sire + 121 Dam options) because the virtual list had not mounted the tail before Tab left the listbox; the same build gave 328 on the final 1280 run (146 + 146). Owner call: keep the options as Tab stops or make the listbox ArrowDown-only and let Tab leave the field.
2. **Small stops (all visible; not changed).** `Clear` chip 29 × 15; birth month/day 20 × 23 (20 × 20 at 1280); birth year 36 × 23; `Choose a birth date` 32 × 32; the four checkbox inputs 13 × 13 with wrapping labels; `Close modal` 40 × 40; `Buck`/`Doe`/`Unknown`, `Owned`/`Reference`/`Outside` and `+ Choose photos` 36 high. Only the small listbox option rows and the `Clear` chip are under 44 px on their own hit area.

### The one fix

**None.** No stop was invisible or unreachable, and no focus was lost. Per the job rule, no code change and no red-first test were made; the order notes above wait for the owner.

**Next job:** owner call on the Sire/Dam listbox Tab stops (292 option stops at 390 and 1280) and the small stops (`Clear` 29 × 15, birth fields 20 × 23, `Choose a birth date` 32 × 32) inside `AnimalEditorModal`.

## PART 2 — FOR AI / DEVELOPERS

- **Walk method:** fresh browser profile, Getting Started → `Explore with a sample herd` (Rabbit sample, 293 animals / 327 records) → keeper build served from `dist/` at base `/`; 390 × 844 and 1280 × 900, desktop context, headless Chromium via Playwright. Home page walked first with Tab from a blank focus for the header and sample banner. Then `/herd/` → `Open Copper Creek Crimson Clover` → `Edit`; initial focus recorded; both `<details>` opened (first by Enter on its summary, second by click); focus reset to the dialog, then Tab forward recorded every stop until wrap, then Shift+Tab recorded the reverse walk. Each stop logged tag, type, role, label/aria-label, rect, visible rect, nearest scroll container and scrollTop, `checkVisibility`, `inWindow`, `elementFromPoint` hit, and whether it was inside the dialog or a listbox.
- **Files of interest:** `src/components/AnimalEditorModal.tsx` (both folds, lines ~1360 and ~1635), `src/components/herd/AnimalEditorSections.tsx` (lineage picker placement, lines ~940–1045), `src/components/SearchableParentPicker.tsx` (`onFocus={() => setIsOpen(true)}` on the search input; all options are `<button role="option">`; virtual list via `useVirtualWindow`, `max-h-52`), `src/utils/useAccessibleDialog.ts` (focus trap, `getVisibleFocusableElements`, background `inert`, initial focus).
- **Previous related work:** `docs/agent/findings/FOCUS-TAB-ORDER-2026-12-21.md` (`FOCUS-TAB-ORDER-1`) and `docs/agent/state/FOCUS-TAB-ORDER-FIX-2026-12-21.md` (`FOCUS-TAB-ORDER-FIX`) fixed Add Rabbit duplicate-warning focus, blank-breed order and Breed/Variety listbox closing. This walk confirms the Breed and Variety listboxes are no longer Tab stops; the parent search listboxes are a separate picker and remain in the Tab order.
- **Build numbers at 1280:** same 36 base stops and order as 390; 4-column form grid puts Breed/Variety, Sire/Dam and Registration #/Breeder/Owner side by side, and DOM order still matches left-to-right, top-to-bottom reading order. Birth fields are 20 px high (23 at 390) and the Memo Pad textarea 58 px (64 at 390). Header gains the 7 desktop nav links and `Keyboard shortcuts help`; the bottom nav buttons seen at 390 are gone.
- **Targets gate note:** the existing `verify:a11y-targets` gate was not changed; the small stops listed above were present before this job in this dialog and in the earlier `FOCUS-TAB-ORDER` finding.
- **Nothing else changed:** no source, test, route, storage, gate, ceiling, prompt, release file, staging file or deploy change. Temporary walk scripts were deleted before commit.

### Checks

| Check | Exit | Result |
| --- | --- | --- |
| `npm run rules:load` | 0 | PASS |
| `npm run knowledge:write` | 0 | PASS (after docs added) |
| `npm run verify:a11y-targets` | 0 | PASS (no code change; run for the record) |
| `npm run verify:gates` | 0 | PASS |
| `git diff --check` | 0 | clean |
| `npx tsc --noEmit`, changed tests, `npm run build` | — | Not run: no code changed, so there is no changed test and no rebuild; the walk used the keeper build `assets/index-Cns7XKCz.js` (`3ac61009`, built 2026-12-21T13:41:18.582Z) |
