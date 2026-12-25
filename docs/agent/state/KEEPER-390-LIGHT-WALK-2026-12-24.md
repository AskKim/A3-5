SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# State — Keeper 390 light layout walk (2026-12-24)

**Last-Edited Timestamp:** 2026-12-24
**Job:** Read-only look job (a walk, not a fix). No app code, test, keeper wording, gate, cap, ceiling, budget, `AGENTS.md`, `scripts/gates.json`, `packages/engine` source or live repo changed.
**Base:** `AskKim/A3-5` workspace base `7ada8e19f` (fetched `origin/main` `1f7879611` is an ancestor); branch `walk/keeper-390-light-2026-12-24`.
**Keeper build walked:** `rm -rf dist` then `npm run build` on `7ada8e19f`; base `/`; `dist/build.json` → entry `assets/index-Dnuee1gX.js`, 378,475 B (369.60 KiB), sha256 `226323f7a0a8f2d9e48d6a95071fc51ddeb79683ee561c2063ebf2fb58ed9805`, `builtAt` `2026-12-24T08:05:56.863Z`, `commit` `7ada8e19`, `appVersion` `0.1.0-alpha.4`, `dev` false; PWA precache 123 entries / 4,642.29 KiB. `packages/engine` was initialized at `9dc381f4097b8e0c9c87b8b1193c84784a83f319` so the build resolved `@engine/*`; no engine file was edited.
**Browser and server:** Playwright 1.65.2 headless Chromium 159.0.8154.6 (headless shell build 1255), a fresh persistent profile, `serviceWorkers: 'block'`, viewport `390 × 844` (DPR 2, mobile, touch, coarse pointer), and a loopback static server on `127.0.0.1:3002` serving `dist/` with SPA fallback to `dist/index.html`. **0 console errors, 0 page errors.**
**Seed and theme:** fresh Rabbit sample workspace (`327 records across 1 species`; Hub counts `293 animals · 3 breedings · 1 species · 7 tasks`, 1 photo 313 B). The sample seeds dark mode, so the walk switched the theme first in `Settings → Appearance & Custom Color Studio → Warm Parchment Light`. Light mode held on every state: `html.dark` absent, body background `rgb(242, 233, 218)` (luminance 0.822).
**Screenshots:** `docs/agent/state/keeper-390-light-2026-12-24/` — **20 PNG files** (19 viewport shots, one per screen, plus one evidence shot for finding 1), every one shown on this page.

## PART 1 — FOR HUMANS

### Result in one line

**One clipped control label found on the Add Rabbit dialog's optional section.** All 19 opened states stayed at 390 px in light mode with no page horizontal scrollbar, no control outside the screen, no thumb target under 44 × 44 px, no mid-word text breaks, no text over an image, no low-contrast text node, no dark-mode surface leftover, and every tested Back or Close control reached the place it claims. **One finding:** inside `Add Rabbit → More details (optional) → Ownership Classification`, the `Reference` button draws as `Referen…`. No fix was made.

### Findings — one row per finding

| # | Finding | Width | What I saw | Measure | Screenshot(s) | Status / your call |
| --- | --- | --- | --- | --- | --- | --- |
| 1 | **Add Rabbit `Reference` ownership button label clips to `Referen…`** | 390 | In `Add Rabbit → More details (optional) — owner, cost and sale`, the `Ownership Classification` segmented control shows `Owned`, `Referen…`, `Outside`. The section is closed by default; the label clips only after the keeper opens it. The button stays tappable and 44 px high, but 8 px of the word is cut with an ellipsis. The dark walk did not open this optional section, so this row is new. | Button box `89` px wide, text needs `97` px, `8` px clipped (`truncate`, `text-overflow: ellipsis`); height `44` px; hit test on its center passes. | `05b-add-rabbit-reference.png` | Not fixed (walk only). Anchor: `src/components/herd/AnimalEditorSections.tsx:374` (heading) and the `OWNERSHIP_TYPES` buttons below it. |

**No other findings.** The Pedigree pan canvas (existing behavior recorded in the dark walk) is not repeated as a new row: at 390 light it is still a 364 px viewport over a 1074 px chart, and this build shows 5 clipped card name buttons (worst `Oakridge Commodore N2-3` by 17 px). No row is left for a fix.

### What I opened (all at 390 × 844, light)

| # | Screen / state | How opened | Screenshot(s) | Result |
| --- | --- | --- | --- | --- |
| 1 | Home — All Species | `/` after sample workspace loaded and theme switched to light | `01-home.png` | No right cut-off; 28 controls, 0 under 44 px thumb target; no low contrast or dark leftover. |
| 2 | Species Hub (Dashboard module) | `/dashboard/` | `02-dashboard-hub.png` | No right cut-off; 68 controls, 0 under 44 px thumb target. |
| 3 | Herd | `/herd/` | `03-herd.png` | No right cut-off; 41 controls; 12 checkboxes are 16 × 16 px inside labels at least 44 × 44 px. |
| 4 | Animal record — Copper Creek Firestorm | Herd row tap | `04-animal-record.png` | No right cut-off; 26 controls, 0 under 44 px; `Back` returns to Herd. |
| 5 | Add Rabbit dialog | Herd `Add Rabbit` → sample-data prompt → `Keep both` | `05-add-rabbit-dialog.png`, `05b-add-rabbit-reference.png` | Dialog fills the 390 × 844 screen and scrolls inside; footer `Close modal` 44 × 44, `Cancel` 88 × 44 and `Save Rabbit` 132 × 44 stay visible; `Close modal` and `Cancel` close it. Finding 1 in the opened `More details` section. |
| 6 | Edit Rabbit dialog | Animal record → `Edit` | `06-edit-rabbit-dialog.png` | Dialog fills the 390 × 844 screen, scrolls inside; footer `Delete Animal` 113 × 44, `Cancel` 74 × 44 and `Save Rabbit` 110 × 44 stay visible; `Close modal` and `Cancel` close it. Four 13 × 13 px checkboxes sit inside labels at least 145 × 44 px. |
| 7 | Bench | `/bench/` | `07-bench.png` | No right cut-off; 53 controls; one 16 × 16 px checkbox inside a 247 × 44 px label; `Back to Rabbit Hub` lands on Species Hub `/dashboard/`. |
| 8 | Breeding Record | `/breeding/` | `08-breeding.png` | No right cut-off; 33 controls; two 13 × 13 px checkboxes inside large labels. |
| 9 | Pedigree | `/pedigree/` | `09-pedigree.png` | No page horizontal scroll; pan canvas 364 / 1074 px inside its box; 5 card names ellipsized by 2–17 px (existing behavior, see dark walk); 50 controls, 0 under 44 px. |
| 10 | Memo Pad | `/memo/` | `10-memo.png` | No right cut-off; 38 controls, 0 under 44 px; `Back to Rabbit Hub` lands on `/dashboard/`. Emoji buttons show `?` boxes because the headless host has no emoji font (same in the dark walk shot). |
| 11 | Tasks — Rabbit | `/tasks/` | `11-tasks.png` | No right cut-off; 38 controls, 0 under 44 px; `Back to Rabbit Hub` lands on `/dashboard/`. |
| 12 | Import/Export — All Sections | `/import-export/`, tab `All Sections` | `12-import-export-all.png` | No right cut-off; 57 controls; two 13 × 13 px checkboxes inside large labels; `Back to Settings` lands on `/settings/`. |
| 13 | Import/Export — `01 · System Backup` | Tab `01 · System Backup` selected (`aria-selected="true"`) | `13-hub-backup.png` | No right cut-off; 34 controls; same two checkboxes inside large labels. |
| 14 | Import/Export — `02 · Imports` | Tab `02 · Imports` selected | `14-hub-imports.png` | No right cut-off; 26 controls, 0 under 44 px. |
| 15 | Import/Export — `03 · Exporters` | Tab `03 · Exporters` selected | `15-hub-exporters.png` | No right cut-off; 27 controls, 0 under 44 px; `Back to Settings` tested here lands on `/settings/`. |
| 16 | Settings — closed | `/settings/` | `16-settings-top.png` | No right cut-off; 30 controls, 0 under 44 px; `Back to All Species` lands on `/` All Species. |
| 17 | Settings — all sections open | `Open All (6 closed)` | `17-settings-open-top.png` | No right cut-off; 101 controls, 0 under 44 px; no low contrast or dark leftover. |
| 18 | Settings — Backup, Install & Shortcuts | Scrolled to that section with all sections open | `18-settings-backup-sync.png` | No right cut-off; light surfaces and readable text. |
| 19 | Settings — Appearance & Custom Color Studio | Scrolled to that section with all sections open | `19-settings-appearance.png` | No right cut-off; reads `Light · Warm Parchment`, `Warm Parchment Light` pressed (`aria-pressed="true"`), `Original Woodland Dark` not pressed. |

### Checks by your five points

| Check | What the walk measured | Result |
| --- | --- | --- |
| 1. Content cut off at the right edge, or a horizontal scrollbar | Document `scrollWidth` stayed `390` on all 19 states; 0 elements past the right edge outside a scroll container; 0 page-level horizontal scroll containers. | **Pass** on every screen. Pedigree has one intentional inner pan viewport (existing behavior). |
| 2. Control smaller than 44 × 44 px that a thumb must hit | All page controls measured; effective thumb targets under 44 × 44 px: **0**. Raw small checkboxes/radios smaller than 44 px: Herd 12 (16 × 16), Bench 1 (16 × 16), Breeding 2 (13 × 13), Import/Export All and Backup 2 (13 × 13), Add Rabbit 16 in the dialog DOM (4 visible at the top, the rest in the closed `More details` section), Edit Rabbit 4 (13 × 13) — every one sits inside a clickable label at least 44 px on both axes. All button controls on opened screens are at least 44 px high, including dialog footers. | **Pass** for thumb targets. |
| 3. Text breaks mid-word, or text over an image it cannot be read against | No visible word split mid-word in the screenshots; 0 elements with `break-all`/`anywhere` on text. No text sits on a photographic image; the Bench/Add Rabbit weight-unit select has only a small SVG chevron as its background. Clipped text: the offscreen `Skip to main content` link on each page (112 px overflow, hidden until focus), the 5 Pedigree card names (existing), and finding 1 (`Reference`, 8 px). | **One finding** (row 1). |
| 4. Dark-mode surface, border or shadow that fails contrast or looks like a light-mode leftover | `html.dark` absent on every state; body background `rgb(242, 233, 218)`. Measured 0 visible text nodes below 4.5:1 normal / 3:1 large contrast. Screenshots show light parchment cards, borders and dialogs throughout; the only dark fills are the intended light-theme copper and green accent buttons and the selected Import/Export tab. | **Pass**. |
| 5. A back or close control that does not reach the place it claims | 10 tested controls: `Back` on the animal record → `/herd/` Herd; `Back to Rabbit Hub` on Bench, Memo and Tasks → `/dashboard/` Species Hub; `Back to Settings` on Import/Export (clicked once after the four tab states) → `/settings/` Settings; `Back to All Species` on Settings → `/` All Species; `Close modal` and `Cancel` on both Add Rabbit and Edit Rabbit dialogs closed the dialog. | **Pass**. |

### What worked — short list

- Every keeper module screen opened in light mode at 390 wide and kept its content inside the viewport.
- Dialog footers on Add Rabbit and Edit Rabbit stayed fixed at the bottom with every action at least 44 px high; the scroll body showed its `More below` pill and did not cover the footer.
- The Import/Export hub header and all four section tabs stayed inside 390 px; each tab selected and showed its own section content.
- Settings stayed inside 390 px with all six sections open; Appearance showed `Light · Warm Parchment` and `Warm Parchment Light` pressed.
- No console error and no page error in the whole run.

### What I could not cover

- The cloud preview host was not used; local headless Chromium on the loopback build was used instead (the same choice as the dark walk).
- Only 390 × 844 light mode was walked; no 320, 360 or desktop check was part of this order, and dark mode is covered by the dark walk page.
- Hidden modules (for example Calendar, Shows, Growth, Genetics, E-Legs, Reports, Journal, Feed, CRM, Judge) and hidden sync panels are not in the keeper build and were not opened.
- Only the Add Rabbit and Edit Rabbit dialogs were opened and checked; other dialogs (print preview, task editors, settings modals) were not part of this walk. In Add Rabbit, only the `More details` ownership row was opened for the finding; its other fields and the second optional section were not walked field by field.
- Memo Pad emoji toolbar glyphs show as `?` boxes in the screenshots; the headless Linux host has no emoji font (the dark walk shot shows the same boxes), so this is a host font limit, not a layout finding.

## PART 2 — FOR AI / DEVELOPERS

- **Scope:** docs only for this walk: this page, its 20 PNG screenshots under `docs/agent/state/keeper-390-light-2026-12-24/`, short rows in `docs/README.md`, `docs/agent/README.md` and `docs/agent/LIVE_DOCS.txt`. No app source, test, keeper wording, gate (`scripts/gates.json`), cap, ceiling, budget, prompt, `AGENTS.md`, `packages/engine` source or `AskKim/Pedigree` change. No fix was made; no tests or gates were run beyond the build and `npm run verify:live-docs`.
- **Build proof:** `rm -rf dist && npm run build` on `7ada8e19f` after `git submodule update --init --recursive` put `packages/engine` at `9dc381f4`; `dist/build.json` entry `assets/index-Dnuee1gX.js`, 378,475 B (369.60 KiB), sha256 `226323f7a0a8f2d9e48d6a95071fc51ddeb79683ee561c2063ebf2fb58ed9805`; `builtAt` `2026-12-24T08:05:56.863Z`; `commit` `7ada8e19`; `appVersion` `0.1.0-alpha.4`; `dev` false; PWA precache 123 entries / 4,642.29 KiB. `verify:hidden-omission` was not run; hidden payload `ocr` was removed by the build plugin.
- **Method:** Playwright 1.65.2 headless Chromium 159.0.8154.6, fresh persistent profile, `serviceWorkers: 'block'`, `390 × 844` DPR 2 mobile/touch, static loopback server on `127.0.0.1:3002` with SPA fallback to `dist/index.html`. Seed: Getting Started → sample herd → `Finish setup`; then `Settings → Open All (6 closed) → Warm Parchment Light` and verified `html.dark` absent and body background `rgb(242, 233, 218)`. Measurements per state: `document.scrollWidth` against `window.innerWidth`; off-right and clipped elements from `getBoundingClientRect()` and `scrollWidth/clientWidth`; every visible `a[href], button, input, select, textarea, summary, [role=button], [role=link], [role=tab], [role=radio], [role=checkbox], [role=switch]` on the page for size and closest-label hit area; computed color/background stacked contrast and background/border luminance; visible text nodes for clipped text and `word-break`/`overflow-wrap`; dialogs measured separately for rect, inner scroll and bottom controls. Back/Close/interactions were clicked and the resulting path/title or closed-dialog state was recorded. Finding 1 was re-probed by opening the closed `<details>`, scrolling the dialog body, hit-testing the button center and clipping a screenshot of the row.
- **Anchors for the named moved areas:** dialog shell and footer layout — `src/components/DialogShell.tsx`, `src/components/AnimalEditorModal.tsx` (`Close modal`, `Cancel`, `Save Rabbit`, `Delete Animal`); ownership segmented control — `src/components/herd/AnimalEditorSections.tsx:374` with `truncate` on the `OWNERSHIP_TYPES` buttons; hub header and tabs — `src/components/ImportExportHubScreen.tsx` (`All Sections`, `01 · System Backup`, `02 · Imports`, `03 · Exporters`); settings — `src/components/SettingsAndSyncScreen.tsx`, `src/components/settings-sync/AppearanceSection.tsx`.
- **Measurements behind the verdict:** 19 states all `390/390` document width; `0` off-right elements outside scroll boxes; Pedigree inner viewport `364` client / `1074` scroll and `5` clipped `ped-name` buttons (worst `Oakridge Commodore N2-3` `17` px); Add Rabbit `Reference` button `89` px box / `97` px text (`8` px clipped); `0` effective thumb targets under 44 × 44; raw small inputs `12/1/2/2/16/4` split by screen as listed above; `0` low-contrast direct-text nodes; `html.dark` absent and body luminance `0.822` on all 19 states; `0` text-over-image nodes (weight-unit select background is an SVG chevron); `10` Back/Close controls tested, 10 met the claim; `0` console errors and `0` page errors.
- **Screenshots (20 PNG):** `01-home`, `02-dashboard-hub`, `03-herd`, `04-animal-record`, `05-add-rabbit-dialog`, `05b-add-rabbit-reference`, `06-edit-rabbit-dialog`, `07-bench`, `08-breeding`, `09-pedigree`, `10-memo`, `11-tasks`, `12-import-export-all`, `13-hub-backup`, `14-hub-imports`, `15-hub-exporters`, `16-settings-top`, `17-settings-open-top`, `18-settings-backup-sync`, `19-settings-appearance`.
- **Console/limits:** 0 console errors, 0 page errors (service-worker registration blocked on purpose by Playwright). Local headless Chromium (system browser libraries unpacked under the home folder); one width (390), light only, keeper build only; hidden modules and unopened dialogs listed above.
