SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# State — Keeper 390 dark layout walk (2026-12-24)

**Last-Edited Timestamp:** 2026-12-24
**Job:** Read-only look job (a walk, not a fix). No app code, test, keeper wording, gate, cap, ceiling, budget, `AGENTS.md`, `scripts/gates.json`, `packages/engine` source or live repo changed.
**Base:** `AskKim/A3-5` `origin/main` `9b91d92ebe88cc14265c1da6064d620a8596026a`; branch `walk/keeper-390-dark-2026-12-24`.
**Keeper build walked:** `rm -rf dist` then `npm run build` on `9b91d92eb`; base `/`; `dist/build.json` → entry `assets/index-Daruirr3.js`, 377,398 B (368.55 KiB), sha256 `9584b1b91bc9c5c08fb7f16d5e68478c1f996ca884f5436549dd6ba73f2f2ac7`, `builtAt` `2026-12-24T06:49:25.557Z`, `commit` `9b91d92e`, `appVersion` `0.1.0-alpha.4`, `dev` false; PWA precache 122 entries / 4,640.78 KiB. The `packages/engine` submodule was checked out at `54dd577aa` so the build could resolve `@engine/*`; no engine file was edited.
**Browser and server:** the chat preview host answered `Sign-in required — This page requires an authorized link`, so the walk used local Playwright 1.65.2 headless Chromium 159.0.8154.6 (build 1255), a fresh persistent profile, `serviceWorkers: 'block'`, viewport `390 × 844` (DPR 2, mobile, touch, coarse pointer), and a loopback static server on `127.0.0.1:3002` serving `dist/`. **0 console errors, 0 page errors.**
**Seed and theme:** fresh Rabbit sample workspace (`327 records across 1 species`; Hub counts `293 animals · 3 breedings · 1 species · 7 tasks`, 1 photo 313 B). Dark mode was on (`themeMode: 'dark'`, `html.dark`, body background `rgb(15, 22, 17)`).
**Screenshots:** `docs/agent/state/keeper-390-dark-2026-12-24/` — **33 PNG files** (19 viewport shots and 14 full-page shots), every one shown on this page.

## PART 1 — FOR HUMANS

### Result in one line

**No new layout damage found.** All 19 opened states stayed at 390 px with no page horizontal scrollbar, no thumb target under 44 × 44 px, no mid-word text breaks, no text over an image, no light-mode surface or border, no low-contrast text node, and every tested Back or Close control reached the place it claims. **One existing behavior is recorded:** the Pedigree chart is a pan canvas wider than the phone screen (1074 px inside a 364 px box) and 21 card labels truncate with an ellipsis. No fix was made.

### Findings — one row per finding

| # | Finding | Width | What I saw | Measure | Screenshot(s) | Status / your call |
| --- | --- | --- | --- | --- | --- | --- |
| 1 | **Pedigree pan canvas is wider than the phone viewport and 21 card labels truncate with an ellipsis (existing behavior, not page damage)** | 390 | The page itself has no horizontal scroll (`docScrollWidth 390 / 390`). Inside the `Pedigree` screen the chart viewport is 364 px wide with 1074 px of chart content, and the legend says to pinch, use `+/-`, pan by drag or use the arrow keys. 134 chart children extend past the right edge inside that scroll box; 21 text nodes are clipped inside cards, worst `NZR-N301 · Broken Red · 10 lb 4 oz` by 66 px, and names truncate (for example `Cloverdale Duchess N3-2` by 4 px). | Pan viewport `364` client / `1074` scroll px; `21` clipped card labels; worst clip `66` px. | `09-pedigree.png`, `09-pedigree-full.png` | Existing behavior recorded in `PEDIGREE-BACK-BEFORE-BOXES-2026-12-23.md` (canvas cards keep truncation); no new defect. Decide if card labels should change. |

**No other findings.** No row is left for a fix.

### What I opened (all at 390 × 844, dark)

| # | Screen / state | How opened | Screenshot(s) | Result |
| --- | --- | --- | --- | --- |
| 1 | Home — All Species | `/` after sample workspace loaded | `01-home.png`, `01-home-full.png` | No right cut-off; 28 controls, 0 under 44 px thumb target; no light surface or low contrast. |
| 2 | Species Hub (Dashboard module) | `/dashboard/` | `02-dashboard-hub.png`, `02-dashboard-hub-full.png` | No right cut-off; 68 controls, 0 under 44 px thumb target. |
| 3 | Herd | `/herd/` | `03-herd.png`, `03-herd-full.png` | No right cut-off; 41 controls; 12 checkboxes are 16 × 16 px inside labels at least 44 × 44 px. |
| 4 | Animal record — Copper Creek Firestorm | Herd row tap | `04-animal-record.png`, `04-animal-record-full.png` | No right cut-off; 26 controls, 0 under 44 px; `Back` returns to Herd. |
| 5 | Add Rabbit dialog | Herd `Add Rabbit` → sample-data prompt → `Keep both` | `05-add-rabbit-dialog.png` | Dialog fills the 390 × 844 screen, scrolls inside; footer `Cancel` 88 × 44 and `Save Rabbit` 132 × 44 stay visible; `Close modal` 44 × 44 and `Cancel` close it. |
| 6 | Edit Rabbit dialog | Animal record → `Edit` | `06-edit-rabbit-dialog.png` | Dialog fills the 390 × 844 screen, scrolls inside; footer `Delete Animal` 113 × 44, `Cancel` and `Save Rabbit` 110 × 44 stay visible; `Close modal` and `Cancel` close it. Four 13 × 13 px checkboxes sit inside labels at least 145 × 44 px. |
| 7 | Bench | `/bench/` | `07-bench.png`, `07-bench-full.png` | No right cut-off; 53 controls; one 16 × 16 px checkbox inside a 247 × 44 px label; `Back to Rabbit Hub` lands on Species Hub `/dashboard/`. |
| 8 | Breeding Record | `/breeding/` | `08-breeding.png`, `08-breeding-full.png` | No right cut-off; 33 controls; two 13 × 13 px checkboxes inside 145 × 44 and 316 × 44 px labels. |
| 9 | Pedigree | `/pedigree/` | `09-pedigree.png`, `09-pedigree-full.png` | No page horizontal scroll; pan canvas 364 / 1074 px inside its box; 21 card labels ellipsized (finding 1); 50 controls, 0 under 44 px. |
| 10 | Memo Pad | `/memo/` | `10-memo.png`, `10-memo-full.png` | No right cut-off; 38 controls, 0 under 44 px; `Back to Rabbit Hub` lands on `/dashboard/`. |
| 11 | Tasks — Rabbit | `/tasks/` | `11-tasks.png`, `11-tasks-full.png` | No right cut-off; 40 controls, 0 under 44 px; `Back to Rabbit Hub` lands on `/dashboard/`. |
| 12 | Import/Export — All Sections | `/import-export/`, tab `All Sections` | `12-import-export-all.png`, `12-import-export-all-full.png` | No right cut-off; 55 controls; two 13 × 13 px checkboxes inside 294 × 72 and 324 × 148 px labels; `Back to Settings` lands on `/settings/`. |
| 13 | Import/Export — `01 · System Backup` | Tab `01 · System Backup` selected (`aria-selected="true"`) | `13-hub-backup.png` (section view), `13-hub-backup-full.png` | No right cut-off; 32 controls; same two checkboxes inside large labels; `Back to Settings` lands on `/settings/`. |
| 14 | Import/Export — `02 · Imports` | Tab `02 · Imports` selected | `14-hub-imports.png` (section view), `14-hub-imports-full.png` | No right cut-off; 26 controls, 0 under 44 px; `Back to Settings` lands on `/settings/`. |
| 15 | Import/Export — `03 · Exporters` | Tab `03 · Exporters` selected | `15-hub-exporters.png` (section view), `15-hub-exporters-full.png` | No right cut-off; 27 controls, 0 under 44 px; `Back to Settings` lands on `/settings/`. |
| 16 | Settings — closed | `/settings/` | `16-settings-top.png`, `16-settings-top-full.png` | No right cut-off; 30 controls, 0 under 44 px; `Back to All Species` lands on `/` All Species. |
| 17 | Settings — all sections open | `Open All (6 closed)` | `17-settings-open-top.png` | No right cut-off; 101 controls, 0 under 44 px; no light surface or low contrast. |
| 18 | Settings — Backup, Install & Shortcuts | Scrolled to that section with all sections open | `18-settings-backup-sync.png` | No right cut-off; dark surfaces and readable text. |
| 19 | Settings — Appearance & Custom Color Studio | Scrolled to that section with all sections open | `19-settings-appearance.png` | No right cut-off; `Dark · Woodland`, `Original Woodland Dark` pressed, no light-mode leftover. |

### Checks by your five points

| Check | What the walk measured | Result |
| --- | --- | --- |
| 1. Content cut off at the right edge, or a horizontal scrollbar | Document `scrollWidth` stayed `390` on all 19 states; 0 elements past the right edge outside a scroll container; 0 page-level horizontal scroll containers. | **Pass** on every screen. Pedigree has one intentional inner pan viewport (finding 1). |
| 2. Control smaller than 44 × 44 px that a thumb must hit | All visible controls measured; effective thumb targets under 44 × 44 px: **0**. Raw checkboxes smaller than 44 px: Herd 12 (16 × 16), Bench 1 (16 × 16), Breeding 2 (13 × 13), Import/Export All and Backup 2 (13 × 13), Add Rabbit 4 and Edit Rabbit 4 (13 × 13) — every one sits inside a clickable label at least 44 px on both axes (smallest row label 44 × 44, dialog label 145 × 44). All button controls on opened screens are at least 44 px high, including dialog footers. | **Pass** for thumb targets. |
| 3. Text breaks mid-word, or text over an image it cannot be read against | No visible word split mid-word in the screenshots; `break-words` classes exist on cards but did not split a word on screen. Clipped text: only the offscreen `Skip to main content` link on each page (112 px overflow, hidden until focus) and the 21 Pedigree card labels in finding 1. No text sits on a photographic image; the Bench unit select has only a small SVG chevron as its background. | **Pass** apart from the recorded Pedigree truncation. |
| 4. Dark-mode surface, border or shadow that fails contrast or looks like a light-mode leftover | `html.dark` on every state; body background `rgb(15, 22, 17)`. Measured 0 large light backgrounds (luminance over 0.80), 0 light borders, and 0 visible text nodes below 4.5:1 normal / 3:1 large contrast. Screenshots show dark cards, borders and dialogs throughout. | **Pass**. |
| 5. A back or close control that does not reach the place it claims | 13 tested controls: `Back` on the animal record → `/herd/` Herd; `Back to Rabbit Hub` on Bench, Memo and Tasks → `/dashboard/` Species Hub; `Back to Settings` on all four Import/Export tabs → `/settings/` Settings; `Back to All Species` on Settings → `/` All Species; `Close modal` and `Cancel` on both Add Rabbit and Edit Rabbit dialogs closed the dialog. | **Pass**. |

### What worked — short list

- Every keeper module screen opened in dark mode at 390 wide and kept its content inside the viewport.
- Dialog footers on Add Rabbit and Edit Rabbit stayed fixed at the bottom with every action at least 44 px high; the scroll body showed its `More below` pill and did not cover the footer.
- The Import/Export hub header and all four section tabs stayed inside 390 px; each tab selected and showed its own section content.
- Settings stayed inside 390 px with all six sections open; Appearance showed `Dark · Woodland` and `Original Woodland Dark` pressed.
- No console error and no page error in the whole run.

### What I could not cover

- The cloud preview host could not be opened in the cloud browser (`Sign-in required`); local headless Chromium on the same loopback build was used instead.
- Only 390 × 844 dark mode was walked; no light-mode, 320, 360 or desktop check was part of this order.
- Hidden modules (for example Calendar, Shows, Growth, Genetics, E-Legs, Reports, Journal, Feed, CRM, Judge) and hidden sync panels are not in the keeper build and were not opened. Settings' Sync panel names itself only while its hidden module is on, so this walk covered the Settings screen sections present in the keeper build.
- Only the Add Rabbit and Edit Rabbit dialog footers were opened and checked; other dialogs (print preview, task editors, settings modals) were not part of this walk.
- Full-page screenshots capture the fixed bottom nav mid-list; the viewport screenshots show the real fold.

## PART 2 — FOR AI / DEVELOPERS

- **Scope:** docs only for this walk: this page, its 33 PNG screenshots under `docs/agent/state/keeper-390-dark-2026-12-24/`, short rows in `docs/README.md`, `docs/agent/README.md` and `docs/agent/LIVE_DOCS.txt`. No app source, test, keeper wording, gate (`scripts/gates.json`), cap, ceiling, budget, prompt, `AGENTS.md`, `packages/engine` source or `AskKim/Pedigree` change. No fix was made; no tests or gates were run beyond the build.
- **Build proof:** `rm -rf dist && npm run build` on `9b91d92eb` after `git submodule update --init --recursive` put `packages/engine` at `54dd577aa`; `dist/build.json` entry `assets/index-Daruirr3.js`, 377,398 B, sha256 `9584b1b91bc9c5c08fb7f16d5e68478c1f996ca884f5436549dd6ba73f2f2ac7`; `builtAt` `2026-12-24T06:49:25.557Z`; `commit` `9b91d92e`; `appVersion` `0.1.0-alpha.4`; `dev` false; PWA precache 122 entries / 4,640.78 KiB. The `verify:hidden-omission` check was not run; hidden payload `ocr` was removed by the build plugin.
- **Method:** Playwright 1.65.2 headless Chromium 159.0.8154.6, fresh persistent profile, `serviceWorkers: 'block'`, `390 × 844` DPR 2 mobile/touch, static loopback server on `127.0.0.1:3002` with SPA fallback to `dist/index.html`. Seed: Getting Started → sample herd → `Finish setup`; dark mode came from the sample settings (`themeMode: 'dark'`). Measurements per state: `document.scrollWidth` against `window.innerWidth`; off-right and clipped elements from `getBoundingClientRect()` and `scrollWidth/clientWidth`; every visible `a[href], button, input, select, textarea, summary, [role=button], [role=link]` for size and closest-label hit area; computed color/background stacked contrast and border/background luminance; visible direct-text nodes for clipping and `word-break`/`overflow-wrap`; dialogs measured separately for rect, inner scroll and bottom controls. Back/Close/interactions were clicked and the resulting path/title/h1 or closed-dialog state was recorded.
- **Anchors for the named moved areas:** dialog shell and footer layout — `src/components/DialogShell.tsx`, `src/components/AnimalEditorModal.tsx` (`Close modal`, `Cancel`, `Save Rabbit`, `Delete Animal`); hub header and tabs — `src/components/ImportExportHubScreen.tsx` (`All Sections`, `01 · System Backup`, `02 · Imports`, `03 · Exporters`); record fields — `src/components/AnimalEditorModal.tsx` and the Herd animal record view; settings sync screen — `src/components/SettingsAndSyncScreen.tsx` and `src/components/settings-sync/*`.
- **Measurements behind the verdict:** 19 states all `390/390` document width; `0` off-right elements outside scroll boxes; Pedigree inner viewport `364` client / `1074` scroll and `21` clipped text nodes; `0` effective thumb targets under 44 × 44; raw small inputs `0/12/1/2/2/4/4` split by screen as listed above; `0` light surfaces, `0` light borders, `0` low-contrast direct-text nodes; `0` text-over-image nodes (Bench match is an SVG chevron); 13 Back/Close controls tested, 13 met the claim.
- **Screenshots (33 PNG):** `01-home`, `01-home-full`, `02-dashboard-hub`, `02-dashboard-hub-full`, `03-herd`, `03-herd-full`, `04-animal-record`, `04-animal-record-full`, `05-add-rabbit-dialog`, `06-edit-rabbit-dialog`, `07-bench`, `07-bench-full`, `08-breeding`, `08-breeding-full`, `09-pedigree`, `09-pedigree-full`, `10-memo`, `10-memo-full`, `11-tasks`, `11-tasks-full`, `12-import-export-all`, `12-import-export-all-full`, `13-hub-backup`, `13-hub-backup-full`, `14-hub-imports`, `14-hub-imports-full`, `15-hub-exporters`, `15-hub-exporters-full`, `16-settings-top`, `16-settings-top-full`, `17-settings-open-top`, `18-settings-backup-sync`, `19-settings-appearance`.
- **Console/limits:** 0 console errors, 0 page errors (service-worker registration blocked on purpose by Playwright). Cloud preview host returned `Sign-in required`, so local Chromium was used; one width (390), dark only, keeper build only; hidden modules and unopened dialogs listed above.
