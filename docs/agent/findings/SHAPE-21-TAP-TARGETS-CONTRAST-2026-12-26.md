SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# Shape 21 — tap targets and contrast at phone width (2026-12-26)

**Last-Edited Timestamp:** 2026-12-26

**Job:** idle work shape 21 from `AskKim/buffy` `agent/IDLE_WORK_SHAPES.md`: "Tap targets and contrast at phone width. Done when every control a thumb would miss is named with its size." Look only: no app code, no test, no gate, no budget, no ceiling, no workflow, no `AGENTS.md`, no deploy file and no engine pin changed.

**Base and build stamp:** clean `main` on `AskKim/A3-5` at `e5bb1d61d`, keeper build from `npm run build` at **`builtAt` `2026-12-26T09:22:00.498Z`**, entry **`assets/index-Cy8mPDX5.js`**, `appVersion` `0.1.0-alpha.4`, `dev: false`, `commit` `e5bb1d61`, served from `dist/` on port 3023, measured in headless Chromium 159.0.8154.6 with Playwright at **390 × 844, touch on, mobile on**, fresh sample Rabbit herd (11 active animals).

## PART 1 — FOR HUMANS

All numbers in this page carry the keeper build stamp above: `assets/index-Cy8mPDX5.js`, `builtAt` `2026-12-26T09:22:00.498Z`, `commit` `e5bb1d61`, `dev: false`.

### Count line

**240 control appearances checked across 8 screens on build `assets/index-Cy8mPDX5.js` (`builtAt` `2026-12-26T09:22:00.498Z`, `commit` `e5bb1d61`): 0 controls under 44 × 44 px, 21 spacing findings under 8 px involving 24 control appearances, 0 contrast pairs under the line (815 text and button-label runs; lowest 4.56:1).**

Screens covered: Herd list, Animal profile (`Copper Creek Firestorm`), Add animal form, Breeding, Settings, Import, Backup and Restore, and the Birth Certificate preview.

### Worst three (build `assets/index-Cy8mPDX5.js`, `builtAt` `2026-12-26T09:22:00.498Z`, `commit` `e5bb1d61`)

1. **Animal profile** — `Edit Weight Check entry from Dec 7, 2026` (48 × 48) and `Delete Weight Check entry from Dec 7, 2026` (48 × 48) sit **2 px** apart.
2. **Birth Certificate preview** — toolbar controls `Zoom out preview` (44 × 48), `36%` (52 × 48) and `Zoom in preview` (44 × 48) sit **4 px** apart.
3. **Backup and Restore** — checkbox cards `Leave sample animals and sample data out of backups …` (324 × 148) and `Include printable Binder pages in the complete backup …` (324 × 148) sit **4 px** apart.

### What is fine

- **No control is under 44 × 44 px** on build `assets/index-Cy8mPDX5.js` (`builtAt` `2026-12-26T09:22:00.498Z`, `commit` `e5bb1d61`). Every button, link, input, select, summary and tab is at least 44 px high. Native checkboxes and radios sit inside clickable labels whose boxes are at least 44 × 44 px: for example `Include primary photo` is 212 × 44 on the certificate preview, `Select All Shown` is 169 × 44 on Herd, and the two Backup option cards are 324 × 148 each.
- **No text or button-label contrast pair is under the line** on any of the 8 screens on build `assets/index-Cy8mPDX5.js` (`builtAt` `2026-12-26T09:22:00.498Z`, `commit` `e5bb1d61`). All 815 text and button-label runs pass 4.5:1 normal and 3:1 large. The lowest ratio is **4.56:1** on Settings (`Last backup:`) and on Backup and Restore (`Local Backup Copies stay in this browser. Download a complete .ZIP backup (Import/Export → …)`).

### Findings: spacing under 8 px on build `assets/index-Cy8mPDX5.js` (`builtAt` `2026-12-26T09:22:00.498Z`, `commit` `e5bb1d61`, `dev: false`)

Every pair below is a control whose spacing to its neighbour is under 8 px. Sizes are the measured touch-target box in CSS pixels.

| # | Screen | Control A (size) | Control B (size) | Gap |
| --- | --- | --- | --- | --- |
| 1 | Animal profile | `Edit Weight Check entry from Dec 7, 2026` (48 × 48) | `Delete Weight Check entry from Dec 7, 2026` (48 × 48) | 2 px |
| 2 | Birth Certificate preview | `Include primary photo` (212 × 44) | `Zoom in preview` (44 × 48) | 6 px |
| 3 | Birth Certificate preview | `Include primary photo` (212 × 44) | `Share HTML File` (168 × 48) | 6 px |
| 4 | Birth Certificate preview | `Zoom out preview` (44 × 48) | `36%` (52 × 48) | 4 px |
| 5 | Birth Certificate preview | `Zoom out preview` (44 × 48) | `Save HTML File` (162 × 48) | 6 px |
| 6 | Birth Certificate preview | `36%` (52 × 48) | `Zoom in preview` (44 × 48) | 4 px |
| 7 | Birth Certificate preview | `36%` (52 × 48) | `Save HTML File` (162 × 48) | 6 px |
| 8 | Birth Certificate preview | `Zoom in preview` (44 × 48) | `Share HTML File` (168 × 48) | 6 px |
| 9 | Birth Certificate preview | `Zoom in preview` (44 × 48) | `Save HTML File` (162 × 48) | 6 px |
| 10 | Birth Certificate preview | `Share HTML File` (168 × 48) | `Save HTML File` (162 × 48) | 6 px |
| 11 | Birth Certificate preview | `Share HTML File` (168 × 48) | `Save PDF` (120 × 48) | 6 px |
| 12 | Birth Certificate preview | `Save HTML File` (162 × 48) | `Save PDF` (120 × 48) | 6 px |
| 13 | Birth Certificate preview | `Save PDF` (120 × 48) | `Print` (85 × 48) | 6 px |
| 14 | Add animal form | `Buck` (100.7 × 48) | `Doe` (100.7 × 48) | 6 px |
| 15 | Add animal form | `Doe` (100.7 × 48) | `Unknown` (100.7 × 48) | 5.9 px |
| 16 | Breeding | `Or type a new name` (Sire row, 127 × 48) | `Search Sire (Buck)` (316 × 48) | 6 px |
| 17 | Breeding | `Or type a new name` (Dam row, 127 × 48) | `Search Dam (Doe)` (316 × 48) | 6 px |
| 18 | Backup and Restore | `Leave sample animals and sample data out of backups Applies to .JSON, .ZIP and .CSV downloads. Sample animals and any animal with a sample parent are left out. Raw .SQLITE keeps the full database.` (324 × 148) | `Include printable Binder pages in the complete backup A readable page per animal in the .ZIP. On a big herd this is the slow, heavy part — uncheck for a faster backup; records and photos stay.` (324 × 148) | 4 px |
| 19 | Backup and Restore | `Download` (122 × 48) | `Restore` (104 × 48) | 6 px |
| 20 | Backup and Restore | `Restore` (104 × 48) | `Delete backup pre-reset-202612260932480-c64595.vault.zip` (48 × 48) | 6 px |
| 21 | Backup and Restore | `Restore` (104 × 48) | `Delete IndexedDB Backup Copy 2026-12-26T09:32:48.148Z` (48 × 48) | 6 px |

**Not checked / limits (build `assets/index-Cy8mPDX5.js`, `builtAt` `2026-12-26T09:22:00.498Z`, `commit` `e5bb1d61`):** one theme only (the default Warm Parchment theme); Settings sections are in their default state; the Add animal form is measured in its default folded state; certificate preview measured with its default toolbar; other modules, open modals other than the add-animal form and certificate preview, and the Accessible High Contrast theme are outside this walk. No screen failed to render and console showed 0 errors.

## PART 2 — FOR AI / DEVELOPERS

**Method.** One headless Chromium 159.0.8154.6 context (Playwright) at 390 × 844, `hasTouch: true`, `isMobile: true`, `deviceScaleFactor: 1`, against the keeper `dist/` served on port 3023 (`npx vite preview --host 0.0.0.0 --port 3023`). Getting Started was finished with the sample mode radio (`getting-started-mode=sample`), then each screen was opened by route (`/herd/`, `/breeding/`, `/settings/`), by click (`Copper Creek Firestorm`, `Birth Certificate`, `Open Import/Export`, `02 · Imports`) or by the Herd `Add Rabbit` + `Keep both` flow. For each screen the script read every visible `button`, `a[href]`, `input`, `select`, `textarea`, `summary` and ARIA button/tab/checkbox/radio/switch/option/menuitem inside the topmost `[role="dialog"]` when a modal was open, otherwise inside `document.body`; checkboxes and radios use the nearest `<label>` box when larger than the input; spacing compares control bounding boxes with overlap on one axis and a gap under 8 px, excluding fixed/sticky layout controls outside dialogs (the bottom nav overlay caused false pairs with Herd rows). Text contrast walks every visible text node in the same root, resolves computed colour over composited ancestor backgrounds (canvas-parsed colour, including `oklab()`), and compares to 4.5:1 normal or 3:1 for font ≥ 24 px or bold ≥ 18.66 px; the Birth Certificate preview `about:srcdoc` iframe was measured too. Counts per screen: Herd 41, Animal profile 26, Birth Certificate preview 11, Add animal form 24, Breeding 32, Settings 44, Backup and Restore 36, Import 26 = 240 control appearances; contrast runs 155 + 138 + 38 + 40 + 98 + 132 + 120 + 94 = 815; spacing pairs 1 + 12 + 2 + 2 + 4 = 21. Console errors: 0. No app code, test, gate, budget, ceiling, prompt, workflow, `AGENTS.md`, deploy file or engine pin changed.
