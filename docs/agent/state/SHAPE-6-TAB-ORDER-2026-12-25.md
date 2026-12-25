SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# Shape 6 — tab order and focus on the longest form (2026-12-25)

**Last-Edited Timestamp:** 2026-12-25

**Job:** idle work shape 6 from `AskKim/buffy` `agent/IDLE_WORK_SHAPES.md`: "Tab order and focus on the longest form. Done when the file names every stop that is out of order or invisible." Look, measure and write one page only: no app code, no new test, no gate, no new ceiling, no prompt, no workflow file, no `AGENTS.md`, no Pedigree file.

**Base and build stamp:** clean `main` on `AskKim/A3-5` at **`26464639`** (`264646392`), keeper build from `npm run build` at **`builtAt` `2026-12-25T22:18:44.779Z`**, entry **`assets/index-AET9N7YE.js`** (`sha256` prefix `c850eb5fe5a4`), `appVersion` `0.1.0-alpha.4`, `commit` `26464639`, `dev: false`, served locally on port 3022 with Playwright Chromium 1255 in headless mode at **390 × 844** and **1280 × 900**.

## PART 1 — FOR HUMANS

### Verdict

**The longest keeper form on this build stamp is Add Rabbit (`AnimalEditorModal`): 23 Tab stops with both optional sections folded, 33 with both open, on `assets/index-AET9N7YE.js` (`builtAt` `2026-12-25T22:18:44.779Z`). One stop breaks: at 1280 × 900, forward Tab stop 17 of 23, `Search Sire (Buck)`, is partly cut off and covered by the `More below` scroll cue.**

**Fix (2026-12-25):** fixed in this commit — `DialogScrollBody` now keeps 2 rem of scroll padding top and bottom, so the focused field scrolls fully into view clear of the cue; the rebuilt keeper build `assets/index-DYnriT81.js` (`builtAt` `2026-12-25T22:35:47.964Z`, `dev: false`) walks clean at 1280 × 900 and 390 × 844 in both directions.

No stop is out of order. Tab order matches the visual reading order at both widths, and Shift+Tab walks the same 23 stops in exact reverse. No stop sits inside a closed panel, a closed dialog, or off-screen at either width, with the optional sections closed or open. Every stop draws a visible 2 px outline focus ring.

The one breaking stop, worst first:

| # | Stop (Tab position) | Width | What has focus | What a keeper sees |
| --- | --- | --- | --- | --- |
| 1 | 17 of 23, forward Tab | 1280 × 900 | `Search Sire (Buck)` search box in the Parents block | Only the top 18 px of the 44 px box is visible at the bottom edge of the scrolling form (box y 729–773, scroll pane ends at y 747). The `More below` cue pill sits over the box's center, and `elementFromPoint` at the box center returns the cue. The 2 px focus ring is drawn, but half the box and its typing area are cut off. |

The same stop is fully visible when reached in the Shift+Tab reverse pass at 1280 × 900, at 390 × 844 in both directions, and in the 33-stop pass with both optional sections open. It is a scroll-position slip, not a hidden control.

### The form walked and the runner-up

**Add Rabbit** (`Herd` → `Add Rabbit` → sample-data warning → `Keep both`), the keeper build's `AnimalEditorModal` form. Default state: 23 stops (Name through Close modal). Both `More details (optional)` sections open: 33 stops. The other close form is **Record births / counts** (`Breeding` → `Record births / counts`, the Update Kindling `LitterOutcomeModal`): about 20 Tab stops on the same sample herd, fewer than Add Rabbit, so it was named and not walked.

### Focus when the dialog opens and closes

| Moment | Where focus lands | What a keeper sees |
| --- | --- | --- |
| `Add Rabbit` with the fresh sample herd | Sample-data warning opens with focus on `Keep both`; pressing it opens Add Rabbit with focus on `Animal Name *` | Focus ring on the button, then on the name field |
| Add Rabbit opens directly (no sample warning remaining) | `Animal Name *` | 2 px green outline on the name field |
| Close via `Close modal` (X), Escape with no typed changes, or `Cancel` | Add Rabbit dialog closes; focus returns to the `Add Rabbit` button on Herd | Focus is back on the opener button, not lost to the page |
| Escape, X or `Cancel` after typing | Dialog stays open with the inline `Close without saving?` row; focus lands on that row (`tabindex="-1"`), and Tab next reaches `Discard changes`, then `Keep editing` | Row text names the typed animal; `Keep editing` returns focus to the last edited field (`Animal Name *`); `Discard changes` closes and returns focus to `Add Rabbit` |
| Save with a name and no breed | Dialog closes; focus returns to the `Add Rabbit` button on Herd | Saved animal added to the herd; no stray focus on the page |
| Validation error: Save with an empty name | Focus stays on `Animal Name *`; alert reads `Enter a name for this animal before saving. An ear tattoo is optional and can be added later.` | Field keeps focus beside the alert |
| Validation error: birth date `12 / 31 / 2099` | Focus moves to `Birth month`; alert reads `Birth date cannot be in the future.` | Month part focused beside the alert |

No app code, test, gate, prompt, workflow, `AGENTS.md` or Pedigree file changed.

## PART 2 — FOR AI / DEVELOPERS

**Method.** Two fresh persistent Chromium profiles were created against the served keeper build `dist/` (`npm run build`, entry `assets/index-AET9N7YE.js`, `builtAt` `2026-12-25T22:18:44.779Z`, `dev: false`) at 390 × 844 and 1280 × 900. Each profile finished Getting Started with the sample herd (Rabbit selected, sample mode, `Keep only the smallest sample herd` where shown), then opened `Herd` → `Add Rabbit` → `Keep both`. Each stop was read from `document.activeElement` after a real `Tab` or `Shift+Tab` keypress: name, type, id, focus ring (outline or box-shadow on the element or an ancestor), ancestor `display`/`visibility`/closed `<details>`/`aria-hidden`, viewport bounds, scroll-pane bounds, and `elementFromPoint` at the element center. The walk ran in four passes: default folded form and both optional sections open, each forward (Tab, until the start stop returned) and reverse (Shift+Tab, until the start stop returned). Focus events were read after opening, closing, the inline discard row, save and two validation errors.

**Stop counts (build `assets/index-AET9N7YE.js`, `builtAt` `2026-12-25T22:18:44.779Z`).** Default form: 23 stops at 1280 × 900 and 23 at 390 × 844; reverse pass 23 at each width. Optional sections open: 33 stops at each width. Focus ring present on every one of the 23 and 33 stops at both widths. Starting focus on open is `Animal Name *` (`#_r_•_-name`); the first Tab from it reaches `Ear Number`, and `Close modal` is the wrap stop after `Save Rabbit` (Shift+Tab once from `Animal Name *` reaches `Close modal`).

**Every stop (default, both widths, same order).** 1 `Animal Name *`; 2 `Ear Number`; 3 `Buck`; 4 `Doe`; 5 `Unknown`; 6 `Herd Status`; 7 `More details (optional) — owner, cost and sale`; 8 `Breed`; 9 `Variety / Color`; 10 `Birth month`; 11 `Birth day`; 12 `Birth year`; 13 `Choose a birth date`; 14 `Weight`; 15 `Weight unit`; 16 `Include Archived (282)` (checkbox); 17 `Search Sire (Buck)`; 18 `Search Dam (Doe)`; 19 `More details (optional) — genetics, registry numbers and notes`; 20 `+ Choose photos`; 21 `Cancel`; 22 `Save Rabbit`; 23 `Close modal`. With both optional sections open, the extra ten stops are `Owned`, `Reference`, `Outside`, checkboxes `Archived (storage box for records)`, `Needs review (finish record details)`, `Cull flag — remove from breeding`, `Registration #`, `Breeder`, `Owner`, and `Rabbit Note`.

**Breaking stop details (build `assets/index-AET9N7YE.js`, `builtAt` `2026-12-25T22:18:44.779Z`).** At 1280 × 900, forward pass, stop 17 `Search Sire (Buck)` (`input[type=search]`, id `#_r_0_-sire`): bounding rect x 298, y 729, w 334, h 44 (bottom 773); scroll pane (`.aad-b`) y 129–747; footer top 773; inset scroll 29 px. The element is 26 px below the scroll pane's bottom edge and its center point hits the `data-dialog-scroll-cue="bottom"` `More below` pill (`aria-hidden="true"`). Source: `DialogScrollBody` in `src/components/DialogShell.tsx` draws the cue over the scroll body, and the browser's minimal scroll-into-view leaves the focused `SearchableParentPicker` input at the clipped bottom edge. At 390 × 844 the same stop sits at y 568–612 inside pane 116–694 and is clean; in the expanded 33-stop pass the same input is clean at both widths.

**Focus-event details (build `assets/index-AET9N7YE.js`, `builtAt` `2026-12-25T22:18:44.779Z`).** Sample warning opens with active element `<button>Keep both</button>`; choosing it opens the Add Rabbit dialog with active element `input#_r_0_-name`. Close X, Escape without typed changes, Cancel, and a valid save all leave focus on the Herd `Add Rabbit` button. With typed changes, Escape/Cancel/X shows the inline `Close without saving? The changes to "<name>" will be lost.` row; focus is `div[tabindex="-1"]` with `outline: 2px solid rgb(45, 94, 63)` via keyboard, and Tab from it reaches `Discard changes`, `Keep editing`, then `Cancel`, `Save Rabbit`, `Close modal` and the rest of the form (the row is inline, not a separate dialog); `Keep editing` returns focus to the last edited field, and `Discard changes` closes to `Add Rabbit`. Empty-name save keeps/moves focus to `input#_r_0_-name`; future birth-date save moves focus to `input#_r_0_-birth-date` (`Birth month`). Both alerts appear in `[role="alert"]`.
