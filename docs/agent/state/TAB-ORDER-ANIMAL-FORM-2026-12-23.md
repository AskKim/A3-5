SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# State — Tab order and focus on the longest keeper form (idle shape 6) (2026-12-23)

**Last-Edited Timestamp:** 2026-12-23
**Job:** idle work shape 6 from `AskKim/buffy` `agent/IDLE_WORK_SHAPES.md`: *Tab order and focus on the longest form. Done when the file names every stop that is out of order or invisible.* Read-only look; no work order and no claim. No app code, keeper word, test, gate, cap, ceiling, deploy file, prompt, `AGENTS.md` or `AskKim/Pedigree` changed. A finding that needs a fix is named below with its file and line; no fix was worked in this job.
**Base:** fresh `AskKim/A3-5` `origin/main` `4429af76bc4738b269aed3a5b6de24026e8c45e9`. Branch `freebuff/34633767ad918e1ce28feee4`.
**Build walked:** keeper `npm run build` on fresh `origin/main` `4429af76`; base `/`; `dist/build.json` → `commit: 4429af76`, `entry: assets/index-bMsstAXD.js`, `builtAt: 2026-12-23T02:23:36.351Z`, `appVersion: 0.1.0-alpha.4`, `dev: false`; precache 125 entries (4651.15 KiB). **The walk used the pre-merge build:** the walk ran on commit `4429af76` before merge `2cd24569a`; the landing commit is docs-only and does not change this bundle.
**Browser:** Playwright headless Chromium (Chrome headless shell 159) on the keeper `dist/` served on loopback, one fresh browser context per width: 390 × 844 touch, Android phone UA, DPR 2; and 1280 × 900 desktop, DPR 1. Each context finished Getting Started with the Rabbit sample workspace (293 sample animals · 327 sample records across 1 species), opened Herd → `Copper Creek Blaze` → `Edit`, and walked the form by keyboard only. Console: 0 page errors and 0 app console errors (one blocked external Cloudflare beacon script from the preview host, CSP).
**Form walked:** the animal add/edit form, in its longest state: `Edit Copper Creek Blaze` (the Edit form has `Delete Animal`, so it is one stop longer than `Add Rabbit`; `Add Rabbit` was also walked on desktop and gave the same order with 33 stops). Both `More details (optional)` sections were opened for the full order; the closed state was walked separately. No other keeper form has as many stops: `Edit Rabbit` / `Add Rabbit` is the longest keeper form.

## PART 1 — FOR HUMANS

## Start of the look

I finished Getting Started with the Rabbit sample workspace in a fresh context. From Herd I opened `Copper Creek Blaze` and pressed `Edit`. The dialog `Edit Copper Creek Blaze` opened with focus in `Animal Name *`. I opened both `More details (optional)` sections so every keeper field was reachable, put focus back in `Animal Name *`, and pressed Tab until focus returned to `Animal Name *`. I did this at 390 × 844 and at 1280 × 900. I then repeated the walk with both sections closed, tested Shift+Tab and Tab at both ends, and tested Enter in several fields and Escape with and without typed text.

## What the walk found

**Outcome:** 34 tab stops at 390 × 844 and 34 at 1280 × 900 with both optional sections open (the same order at both widths). With both sections closed: 24 stops at both widths; 10 stops are skipped until a summary is opened. **3 findings.** **0 stops with no visible focus ring.** **0 places where focus escaped the dialog or landed on a hidden or offscreen element.** Enter in a single-line field submits and saves the animal; Escape never loses typed text.

## PART 2 — FOR AI / DEVELOPERS

### The exact Tab order (both widths, both optional sections open)

Every stop is visible and in view when focused. All 34 stops show a visible focus ring: computed `outline: solid 2px rgb(141, 214, 163)` with `outline-offset: 2px` and `box-shadow: none`. Stops 14 and 15 (`Breed`, `Variety / Color`) also show `box-shadow: rgba(0, 0, 0, 0) 0px 0px 0px 0px, rgba(0, 0, 0, 0) 0px 0px 0px 0px, rgba(0, 0, 0, 0) 0px 0px 0px 0px, rgb(141, 214, 163) 0px 0px 0px 2px, rgba(0, 0, 0, 0) 0px 0px 0px 0px` beside the outline. No stop had `outline: none` or `box-shadow: none` without an outline. The unsaved-changes row (not a Tab stop; focused on Escape) also gets the 2 px sage outline.

| # | Visible word / accessible name | Control | Notes |
| --- | --- | --- | --- |
| 1 | Animal Name * | text input | initial focus; `required` |
| 2 | Ear Number | text input | Rabbit identifier label |
| 3 | Buck | button, sex group | `aria-pressed` |
| 4 | Doe | button, sex group | `aria-pressed` |
| 5 | Unknown | button, sex group | `aria-pressed` |
| 6 | Herd Status | select | 7 options |
| 7 | More details (optional) — owner, cost and sale | summary | opens first optional section |
| 8 | Owned | button, ownership group | `aria-pressed` |
| 9 | Reference | button, ownership group | `aria-pressed` |
| 10 | Outside | button, ownership group | `aria-pressed` |
| 11 | Archived (storage box for records) | checkbox | screen reader also reads its hint |
| 12 | Needs review (finish record details) | checkbox | screen reader also reads its hint |
| 13 | Cull flag — remove from breeding | checkbox | screen reader also reads its hint |
| 14 | Breed | combobox text input | list opens on focus |
| 15 | Variety / Color | combobox text input | list opens on focus |
| 16 | Birth month | text input, `aria-label` | 24 × 24 at 1280; 44 × 44 at 390 |
| 17 | Birth day | text input, `aria-label` | 24 × 24 at 1280; 44 × 44 at 390 |
| 18 | Birth year | text input, `aria-label` | 38 × 24 at 1280; 44 × 44 at 390 |
| 19 | Choose a birth date | button, `aria-label` | opens native date picker |
| 20 | Weight | text input | |
| 21 | Weight unit | select | |
| 22 | Include Archived (282) | checkbox | count is the sample workspace count |
| 23 | Sire (Buck) | select | |
| 24 | Dam (Doe) | select | |
| 25 | More details (optional) — genetics, registry numbers and notes | summary | opens second optional section |
| 26 | Registration # | text input | |
| 27 | Breeder | text input | |
| 28 | Owner | text input | |
| 29 | Memo Pad | textarea | 2 rows |
| 30 | + Choose photos | button | opens the hidden file input |
| 31 | Delete Animal | button | Edit only; Add Rabbit goes straight to Cancel |
| 32 | Cancel | button | |
| 33 | Save Rabbit | submit button | `aria-label="Save Rabbit"` |
| 34 | Close modal | button, header | after Save Rabbit, then Tab wraps to stop 1 |

**Closed sections (default opening state).** With both `More details (optional)` sections closed the Tab order is stops 1–7, then 14–24, then 25, then 29–34 (24 stops; Add Rabbit 23). Focus goes from stop 7 (`More details (optional) — owner, cost and sale`) to stop 14 (`Breed`), and from stop 25 (`More details (optional) — genetics, registry numbers and notes`) to stop 29 (`+ Choose photos`). The 10 skipped stops (8–13 and 26–28) are reachable by opening their summary with Enter or Space, or by click. They are not dead, only closed.

**Skipped or unreachable stops, and where focus goes instead (both widths):**

- Hidden native birth-date input `input[type="date"]`, `tabIndex={-1}`, `aria-hidden="true"`, `sr-only` (`src/components/AnimalEditorModal.tsx:1533-1539`). Tab from `Choose a birth date` goes to `Weight`. The `Choose a birth date` button opens the picker.
- Hidden file input `input[type="file"]`, `display: none` (`src/components/animalEditor/AnimalEditorPhotoSection.tsx:53-60`). Tab from `+ Choose photos` goes to `Delete Animal` in Edit (to `Cancel` in Add). The `+ Choose photos` button opens the picker.
- The 10 stops inside the two closed `More details (optional)` sections, as above.

**Focus traps and escapes (both widths):**

- Tab from `Save Rabbit` goes to `Close modal`, then to `Animal Name *`. Shift+Tab from `Animal Name *` goes to `Close modal`, then `Save Rabbit`. Focus never reaches the page behind the dialog and never lands on a hidden or offscreen element.
- On `Save Rabbit` with a blank name, focus goes to `Animal Name *` with its refusal sentence. Focus returns to `Edit` after Escape with no typed change.

### Findings (not fixed in this job)

1. **The optional owner/cost/sale block sits before the basic fields in Tab order** — `src/components/AnimalEditorModal.tsx:1367-1450`, before `<AnimalEditorSpeciesFields>` at `:1450`. After `Herd Status` (stop 6), Tab goes through the summary and six optional controls (`Owned`, `Reference`, `Outside`, `Archived`, `Needs review`, `Cull flag`) before `Breed` (stop 14), `Variety / Color`, `Birth Date` and `Weight`. With the section closed the summary itself is still a stop before `Breed`. If `Herd Status` is `Sold`, `Sold Date`, `Sale Price (USD)` and `Buyer Name` also appear there, before `Breed`; if `Cull flag` is checked, the cull controls appear there too. **What a keyboard or screen-reader keeper hits:** after Sex and Herd Status they expect the basic animal fields, but Tab drops them into optional ownership, archive and cull controls; a screen reader reads `More details (optional) — owner, cost and sale` and six optional controls before `Breed`.
2. **Enter in a single-line field submits the form and saves** — `src/components/AnimalEditorModal.tsx:1203-1207` (`handleSubmit`), `:1279-1281` (`noValidate`, `onSubmit`), and the birth-date auto-advance at `:1487-1524`; `BreedPicker.tsx:355` and `:386-397` (list opens on focus; Enter only prevented while the list is open). In both widths: Enter in `Animal Name *`, `Weight`, or a birth-date part saves and closes the dialog with the toast `Copper Creek Blaze (NZR-302) saved.` In `Add Rabbit`, Enter in `Animal Name *` saved a new rabbit with only the name typed. Enter in `Breed` after Escape closes its list also submits and saves. **What a keyboard or screen-reader keeper hits:** pressing Enter to move or dismiss a field saves the record at once and closes the form; the keeper hears the save toast and is back on the profile/Edit button, not on the next field.
3. **Native date fields take four Tab presses and the ring stays around the whole field** — `src/components/herd/AnimalEditorSections.tsx:463` (`Sold Date`), `:536` (`Date Deceased`), `:848` (`Cull / Decision Date`), with the host ring rule at `src/index.css:210-219`. In Edit with `Herd Status` set to `Sold`, Tab stopped four times on `Sold Date` (month, day, year, calendar-picker button) while the focused element stayed the same `input[type="date"]` and the computed outline stayed `solid 2px rgb(141, 214, 163)`. **What a keyboard or screen-reader keeper hits:** four Tab presses stay on one visible field; the ring does not move, so a sighted keyboard keeper cannot tell which part (month, day, year, picker) has focus, while a screen reader announces the date segments.

### Enter and Escape at both widths

| Input / action | Enter | Escape |
| --- | --- | --- |
| `Animal Name *`, `Ear Number`, `Weight` | submits and saves; dialog closes (Add Rabbit saved with only Name); focus returns to `Edit` / `Add Rabbit` | with typed change: does not close; shows the ask below |
| `Birth month` / `Birth day` / `Birth year` | typing two digits auto-advances month → day; Enter in `Birth day` submits and saves | with typed change: asks before closing; value kept |
| `Memo Pad` (textarea, section open) | inserts a newline at the caret; does not submit; dialog stays open | with typed change: asks before closing; value kept |
| `Herd Status` / `Weight unit` (select) | does nothing; dialog stays open, value unchanged | with typed change: asks before closing |
| `Breed` (combobox) | list opens on focus; Enter with the list open closes/chooses the highlighted option and stays open; after Escape closes the list, Enter submits and saves | with the list open: closes the list first, dialog stays open, no ask; with typed change no list: asks before closing |
| Escape with no typed change | — | closes the dialog at once; focus returns to `Edit` |
| Escape with a typed change | — | shows `Close without saving? The changes to "…" will be lost.` in the footer row; focus moves to that row (`tabIndex={-1}`, visible 2 px sage outline); typed text is kept. A second Escape hides the row and returns focus to the edited field; a third Escape shows the row again. Tab from the row reaches `Discard changes`, then `Keep editing`. Escape never loses typed text. |

`Enter` in a field does not renew or re-render a section; the only section re-open action is Enter or Space on a `More details (optional)` summary.

## End of the look

- **Form walked:** `Edit Copper Creek Blaze` (the animal add/edit form, longest state of the longest keeper form); `Add Rabbit` same order minus `Delete Animal`.
- **Tab stops:** 34 at 390 × 844 and 34 at 1280 × 900 with both optional sections open; 24 at both widths with both sections closed (10 skipped until a summary is opened). No stop lacked a visible focus ring; no focus escape; no hidden or offscreen focus.
- **Findings:** 3 (optional owner/cost/sale block before basic fields; Enter in a single-line field submits and saves; native date fields take four Tab presses on one visible field). No fix worked here.
- **Build walked:** keeper pre-merge build at `4429af76` — `dist/build.json` entry `assets/index-bMsstAXD.js`, `builtAt` `2026-12-23T02:23:36.351Z`, commit `4429af76`, precache 125 entries / 4651.15 KiB. The landing commit is docs-only.
- **Checks:** `npm run verify:gates`, `npm run verify:agent-index`, `npm run verify:wire`, `npm run verify:wire-index` — PASS (docs-only; coverage half not run). No app code, keeper word, test, gate, cap, ceiling, deploy file, prompt, `AGENTS.md` or `AskKim/Pedigree` changed. No screenshots were saved; the source of every number is the browser walk and the named files.
- **Next job revealed:** decide whether Enter in a single-line field should save the animal, and whether the first `More details (optional)` block belongs after the basic fields; both are behaviour/copy decisions for the owner.
