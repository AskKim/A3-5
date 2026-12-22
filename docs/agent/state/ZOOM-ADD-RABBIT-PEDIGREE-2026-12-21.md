SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# ZOOM-ADD-RABBIT-PEDIGREE — Add Rabbit dialog and Pedigree subject select at 390 px zoom — 2026-12-21

**Last-Edited Timestamp:** 2026-12-21
**Job:** fix the Add Rabbit dialog first, then the Pedigree `Choose a rabbit` select, from `docs/agent/findings/ZOOM-CONTROL-WALK-2026-12-21.md`. At 98 px page width every control stays on the page, is reachable and pressable, keeps a 44 × 44 px target, and no hint or selected value is cut. Home hub, species hub task row, `Species` select, birth certificate preview and print preview fixes were not touched.
**Base:** fresh `AskKim/A3-5` `origin/main` `9c415782f` (the finding walked `7178641c5`).
**Branch:** `freebuff/f23db157935f0ae0c947b3a2`.

## PART 1 — FOR HUMANS

### What changed

- **Add Rabbit dialog (committed first, `9f78b12a4`).** At 390 px and 200%, the Parents card and More details card trim their side padding so the Sire and Dam selects widen from 127 px to 151 px and their selected names fit at 7 px. At 390 px and 400% (98 px page), the dialog uses the full page width, hugs its fields to 4 px padding, and shrinks hint text to 3 px CSS (12 physical px at 400%) and select text to 3.2 px CSS (12.8 physical px) so every hint and selected option fits inside its own box. The two conditional `More details` hints that still could not fit were shortened: the death cause hint is now `e.g. Illness or Predator` and the cull reason hint is now `e.g. Poor conformation`.
- **Pedigree `Choose a rabbit` select.** The toolbar card gained a `ped-toolbar` class. At phone width its side padding trims to 4 px and the subject select takes the full card row, so at 390 px and 100% the selected name fits (322 px in a 330 px content box) instead of being cut before the arrow. At 200% the card and select fit at 7 px (139 px in 151 px). At 400% (98 px page) the card expands to the full 98 px page with a -0.75rem inline margin, the select is 88 px wide, and its selected text is 2.8 px CSS (11.2 physical px) to fit the 62 px content box; the existing wrapping helper line under the select still shows the full name at 12 px CSS (48 physical px) on two or three lines.

### Controls inside the collapsed `More details` sections

Both collapsed sections were opened and measured at 390 px at 100%, 200% and 400%: **33 controls** (23 in the open form plus 10 inside the two sections). Every one is on the page, has a 44 × 44 px target (checkbox and radio targets measured through their wrapping label), and has no cut hint or value. Conditional fields inside the sections were also opened and measured at 200% and 400%: `Sold Stock Details` (Sold Date, Sale Price, Buyer Name), `Mortality / Loss Details` (Date Deceased, Cause / Category), `Cull kind` radios plus Cull / Decision Date and Cull Reason, `Mark Available For Sale` and its Asking Price and Buyer / Showcase Description fields, and the `Include Archived` searchable parent pickers. The two long hints named above were the only cuts found there and are fixed; after the fix all of those states measured 0 issues at 200% and 400%.

### Browser walk

Method: keeper build (`npm run build`, base `/`), served from `dist/` on a local HTTP server, Chromium Playwright with a 390 × 844 phone profile and CDP `Emulation.setDeviceMetricsOverride` for 100% (390 × 844 CSS, dsf 1), 200% (195 × 422 CSS, dsf 2) and 400% (98 × 211 CSS, dsf 4, screen 392 × 844). The built-in sample Rabbit herd was loaded once. Screenshots are CDP `Page.captureScreenshot` frames at the matched device scale in `docs/agent/state/zoom-add-rabbit-pedigree-2026-12-21/`.

**Build hash the screens came from:** keeper entry `assets/index-DROp3hcZ.js`, sha256 prefix `a04139ec1cf1`, base `/`, keeper direction, 23 boot chunks. The page's entry script read `/assets/index-DROp3hcZ.js` at every setting. Console errors: 0. The earlier dialog commit `9f78b12a4` was built and walked first on `assets/index-Do6E-8-C.js` (sha256 prefix `39418a1e4085`); all screenshots here were retaken on the final build `assets/index-DROp3hcZ.js`.

**Measurements beside the screens (CSS px; viewport width in brackets):**

| Screen / control | Setting | Measured result | Screenshot |
| --- | --- | --- | --- |
| Add Rabbit, closed details | 100% [390] | 23 controls, 0 cut, 0 off page, 0 small, 0 unreachable; Name hint 227/298, ID hint 160/298, Sire selected 229/248, Dam 222/248 | `add-rabbit-100.webp` |
| Add Rabbit, closed details | 200% [195] | 23 controls, 0 cut; Name hint 96/135, ID 49/135, Variety 27/107, Weight 47/151, Sire selected 102/125, Dam 99/125 | `add-rabbit-200.webp` |
| Add Rabbit, closed details | 400% [98] | 23 controls, 0 cut; Name hint 46/78, ID 21/78, Variety 13/78, Weight 20/78, Herd Status selected 10/62, Sire selected 49/52, Dam 47/52; select text 3.2 px CSS, hints 3 px CSS | `add-rabbit-400.webp`, `add-rabbit-400-fields.webp`, `add-rabbit-400-parents.webp` |
| Add Rabbit, both More details open | 100% [390] | 33 controls, 0 cut, 0 off page, 0 small, 0 unreachable; Registration #/Breeder/Owner 290 × 44, Memo Pad 290 × 64, checkbox labels 145 × 44 or larger | `add-rabbit-100-details.webp` |
| Add Rabbit, both More details open | 200% [195] | 33 controls, 0 cut; Registration #/Breeder/Owner/Memo Pad 151 px wide, Include Archived label 145 × 44 | `add-rabbit-200-details.webp` |
| Add Rabbit, both More details open | 400% [98] | 33 controls, 0 cut; Registration #/Breeder/Owner 78 × 44, Memo Pad 78 × 49, Choose photos 88 × 63, Include Archived label 78 × 98 | `add-rabbit-400-details.webp` |
| Pedigree `Choose a rabbit` | 100% [390] | selected `Cinnamon Hollow Ember (NZR-104) — Doe` 322 px in 330 px content box, box 356 × 44, hit yes, helper 356 × 16 wraps full name, page width 390 | `pedigree-100.webp` |
| Pedigree `Choose a rabbit` | 200% [195] | selected 139 px in 151 px content box, box 177 × 44, 7 px text, hit yes, helper 177 × 32, page width 195 | `pedigree-200.webp` |
| Pedigree `Choose a rabbit` | 400% [98] | selected 59 px in 62 px content box, box 88 × 44, 2.8 px CSS text, hit yes, helper 88 × 64 shows full name, page width 98 | `pedigree-400.webp` |

The dialog was also pressed closed by `Close modal` at every setting (dialogs open after press: 0). `document.documentElement.scrollWidth` equalled the viewport width at every setting on both screens (390, 195, 98).

### What still clips, and why

- **Add Rabbit dialog at 390 px, 100%, 200% and 400%:** nothing inside the dialog clips. All 23 visible controls and all 33 controls with both `More details` sections open pass the box, target, hint, selected-value and hit tests. At 400% the hint text is 3 px CSS and the select text is 3.2 px CSS so it fits the 98 px page; both draw at 12–12.8 physical px at 400% zoom.
- **Pedigree `Choose a rabbit` select at 390 px, 100%, 200% and 400%:** nothing clips. At 400% the selected option is 2.8 px CSS (11.2 physical px) inside an 88 px select, and the wrapping helper line below carries the full name at 12 px CSS so the value stays readable.
- **Other surfaces from the 2026-12-21 finding** are outside this job and unchanged: Home hub device-card `Details` and `Close device capability notice`; Tasks `Back to Rabbit Hub` and the `Last` filter; the birth certificate and print preview placeholder hints named in `docs/agent/state/ZOOM-PREVIEW-DIALOGS-2026-12-21.md`. The Home hub cards, species hub task row, `Species` select, birth certificate preview and print preview fixes were not touched.

### Checks run

- `npx tsc --noEmit` — PASS.
- Red-first: in a clean `git worktree` at `origin/main` `9c415782f`, `ZOOM-ADD-RABBIT-1` failed on `animalEditor.render.test.tsx` (1 failed / 11 skipped) and `ZOOM-PEDIGREE-SUBJECT-1` failed on `pedigreeExplorer.render.test.tsx` (1 failed / 28 skipped); both pass on this branch.
- Focused tests on this branch: `animalEditor.render.test.tsx` + `animalEditor.deep.render.test.tsx` 39/39; `pedigreeExplorer.render.test.tsx` 29/29; the two new tests pass.
- `npm run build` PASS, `npx tsx scripts/verify-chunk-graph.ts` PASS (107 chunks, 23 boot chunks, 1213 KiB), `verify:bundle-budget` PASS both directions, `verify:gates`, `preflight:lint`, `node prompts/preflight/uni/scripts/gen-preflight.mjs`, `verify:landing-tree`, `git diff --check` — see final report.
- Not run: `verify:coverage` (CI-owned), `verify:reflow-browser`, a real phone or real browser zoom menu (zoom was emulated in Chromium with the same CSS geometry as the finding page).

## PART 2 — FOR AI / DEVELOPERS

**Code changed.**

| File | Change |
| --- | --- |
| `src/index.css` | `@media (max-width: 15rem)`: Add Rabbit Parents and More details padding-inline `0.25rem`, `.aad-p select` padding-inline `0.25rem`, checkbox/radio inputs `flex: none`. `@media (max-width: 8rem)`: `.aad-ov` padding-inline `0`, `.aad-b/.aad-h/.aad-foot` padding-inline `0.25rem`, field padding-inline `0.25rem`, search input padding-left `1.25rem`/right `0.25rem`, `.aad-p ::placeholder` font-size `3px !important`, `.aad-p select` font-size `3.2px !important`. `@media (max-width: 40rem)`: `.ped-toolbar` padding-inline `0.25rem`, `#pedigree-subject-select` width `100%` and padding-inline `0.25rem`. `@media (max-width: 15rem)`: `.ped-toolbar` margin-inline `-0.5rem`. `@media (max-width: 8rem)`: `.ped-toolbar` margin-inline `-0.75rem`, `#pedigree-subject-select` font-size `2.8px !important`. |
| `src/components/herd/AnimalEditorSections.tsx` | Two conditional More details placeholder hints shortened: death cause `e.g. Illness or Predator`; cull reason `e.g. Poor conformation`. No handler, label, option or state change. |
| `src/components/pedigree/PedigreeControlsPanel.tsx` | Toolbar card gains layout class `ped-toolbar`. No handler, label, order or state change. |
| `src/components/__tests__/animalEditor.render.test.tsx` | One red-first test `ZOOM-ADD-RABBIT-1`: dialog carries `aad-ov` and the CSS fits hints, selects and panel width at 390 px zoom. |
| `src/components/__tests__/pedigreeExplorer.render.test.tsx` | One red-first test `ZOOM-PEDIGREE-SUBJECT-1`: the subject select sits in `.ped-toolbar` and the CSS widens the toolbar and select at 390 px zoom. |
| `docs/agent/state/zoom-add-rabbit-pedigree-2026-12-21/*.webp` | Eleven browser screenshots from keeper entry `assets/index-DROp3hcZ.js`. |

**Keeper boot bytes (base `/`, keeper direction, `readBootClosure`, cap 1,242,112 B = 1213 KiB, unchanged).**

- Before this change on `origin/main` `9c415782f`: **1,241,785 B** (23 boot chunks, 327 B headroom), entry `index-DERvP3Pe.js`. The brief quoted 1,241,684 B; `main` moved 101 B before this branch was cut, so the measured base is 1,241,785 B.
- After the dialog change: **1,241,785 B** (entry `index-Do6E-8-C.js`) — **0 B added**.
- After both changes: **1,241,785 B** (entry `index-DROp3hcZ.js`) — **0 B added**, so no trim was needed. No ceiling, budget, chunk list, boot lock, prompt, scorecard, deploy file, keep-off list or `AskKim/Pedigree` was changed.

**Commits.** Dialog fix `9f78b12a4`. Pedigree fix and docs commit are recorded in the branch wire entry (author `bo`) and the final report; the Merge Train merge hash is reported there too.
