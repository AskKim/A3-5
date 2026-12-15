SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# Phone width on the Pedigree screen, the certificate and the print preview, 2026-12-15

**Last-Edited Timestamp:** 2026-12-15

## PART 1 — FOR HUMANS

Job 3 of the idle list, Tier A: look, measure, record. No app code changed and no fix is proposed.
I opened the Pedigree screen, the formal certificate dialog (`Export .HTM / Print PDF`) and the
blank-template print preview dialog (`Blank Template`) at **390 × 844** on a fresh local production
build (`dist/build.json`: commit `bafa7ada`, `dev: false`, built
`2026-12-15T15:45:30.995Z`). The workspace was the Getting Started sample herd (Rabbit, 327
records); the default subject was `Cinnamon Hollow Ember (NZR-104) — Doe`.

**The short answer.** At 390 the page itself never scrolls sideways
(`document.documentElement.scrollWidth` 390 = `innerWidth` 390). No whole control disappears from
the Pedigree page or the two dialogs: the Pedigree controls wrap, and both dialog toolbars wrap to
two rows with their right edges at x = 369. What a keeper loses is words and legibility: the
subject picker clips the sex word (`Doe`), both dialog titles clip the last word of their
headings, the chart opens on 3 of its 15 cards, the previews fit a ~976 px sheet at 36% so the
smallest text renders at about 3 px, and most buttons and chart cards are shorter than the 44 px
tap target. **The certificate and the default 3G blank template both print one page** (US Letter
landscape, 792 × 612 pt), and the 6G blank template also prints one page by shrinking the sheet to
38%, as its own warning says.

### Findings table

Every defect row is **OPEN**; this job names no fix. Design calls are marked as such.

| # | Screen | What the keeper loses | Measurement at 390 × 844 | Class |
| --- | --- | --- | --- | --- |
| 1 | Pedigree screen — subject picker | The sex word `Doe` at the end of the selected subject label | `#pedigree-subject-select` is 332 × 42 at x 29, y 161; `clientWidth` 330 minus 14 + 14 px padding leaves 302 px for text. The selected label `Cinnamon Hollow Ember (NZR-104) — Doe` measures 322 px, so 20 px is clipped. The screen shows `Cinnamon Hollow Ember (NZR-104) —` with no `Doe` (no ellipsis). | Defect — **OPEN** |
| 2 | Pedigree screen — chart first view | 12 of the 15 ancestor cards and all 8 `+ Gen 4+` branch controls are outside the chart window | Chart viewport 364 × 473 at x 13–377, y 701–1174; content 926 × 656 (2.54× wide), opening at `scrollLeft` 0 / `scrollTop` 88. In view: 3 of 15 cards (subject `Cinnamon Hollow Ember`, 126 × 24 at x 50, y 914; Gen 1 parents at x 248). Off-screen: 4 Gen 2 cards at x 446, 8 Gen 3 cards at x 644, and all 8 `+ Gen 4+` buttons at x 813 (436 px beyond the viewport right edge 377). They are reachable by panning inside the chart; the page does not scroll sideways (390 = 390). | Design call (100% opening with internal panning) |
| 3 | Pedigree screen — tap targets | Thumb-sized misses on controls and tree cards | 16 of 16 page controls are under 44 px in height or width: `3 Gen`–`8 Gen` 53–54 × 34 at y 250; `Export .HTM / Print PDF` 180 × 38 at x 29, y 295; `Blank Template` 133 × 38 at x 217, y 295; `Expand Known Gen 4+ (8)` 155 × 30 and `Expand All Gen 4+` 116 × 30 at y 517; `Dim Unique` 87 × 34, `ARBA Reg` 79 × 34, `Fit` 37 × 34, zoom out 34 × 34, `100%` 46 × 34 at y 555; zoom in 34 × 34 at x 25, y 595. Tree buttons: 15 card name buttons 113–145 × 24 (cards are 170 × 56), 8 `+ Gen 4+` 62 × 28. `Settings` 91 × 44 and bottom nav cells 78 × 55 meet 44 px. | Defect — **OPEN** |
| 4 | Certificate dialog (`Export .HTM / Print PDF`) — title | The subject's last word `Ember` in the dialog title | `h2` box 302 × 20 at x 21, y 26; text `5-Generation Pedigree — Cinnamon Hollow Ember` measures 337 px, so 35 px is clipped by `truncate`. The screen shows `5-Generation Pedigree — Cinnamon Hollow…`. | Defect — **OPEN** |
| 5 | Certificate dialog — preview sheet | Readable small print in the preview at open | Preview iframe 348 × 278 at x 21, y 247 shows a 976 CSS-px-wide sheet through `transform: matrix(0.355828, …)` (36% label). The smallest sheet text is 8 px (`ID: NZR-N101`, `ID: NZR-N201`, …), which renders at 8 × 0.355828 = **2.85 px** on screen; the 20 px heading renders at 7.1 px. Zoom out / 36% / zoom in controls are present, so zooming restores the text. | Design call (Fit on open; zoom restores it) |
| 6 | Certificate dialog — tap targets | Thumb-sized misses on the toolbar | 8 buttons are 38 px tall or 38 × 38: `Close preview` 38 × 38 at x 331, y 17; zoom out 38 × 38 at x 93, y 99; `36%` 44 × 38 at x 135, y 99; zoom in 38 × 38 at x 183, y 99; `Share Web Page` 142 × 38 at x 227, y 99; `Save Web Page` 137 × 38 at x 41, y 143; `Save PDF` 102 × 38 at x 184, y 143; `Print` 77 × 38 at x 292, y 143. The style row is 372 × 44 at x 9, y 190 (meets). All buttons stay inside the screen (right edge 369). | Defect — **OPEN** |
| 7 | Certificate dialog — print length | Nothing lost; it prints as one page | `Print` path: 1 page, 792 × 612 pt (US Letter landscape, 11 × 8.5 in); no fit zoom needed; no element past the right page edge; smallest printed text 8 px. `Save PDF` (`pedigree-NZR-104-5gen.pdf`): 1 page, 792 × 612 pt, 18,026 B. The raw generated HTML also paginates to 1 page. | Not a defect (one page) |
| 8 | Blank template print preview — title | The species word `Rabbit` at the end of the dialog title | `h2` box 302 × 20 at x 21, y 26; `Blank 3-Generation Pedigree Template — Rabbit` measures 323 px, so 21 px is clipped (`… — R…`). At 6G the title `Blank 6-Generation Pedigree Template — Rabbit` measures 322 px, so 20 px is clipped. | Defect — **OPEN** |
| 9 | Blank template print preview — preview sheet | Readable writing lines in the preview at open | Preview iframe 348 × 278 at x 21, y 346 shows the 944 CSS-px-wide sheet at 0.3568 scale (36% label). The smallest sheet text is 10.5 px (`Buck Name: …`, `Tattoo / ID: …`), which renders at 10.5 × 0.3568 = **3.75 px** on screen; the 20 px heading renders at 7.1 px. Zoom controls are present. | Design call (Fit on open) |
| 10 | Blank template print preview — tap targets | Thumb-sized misses on the toolbar and generation picker | `Close preview` 38 × 38 at x 331, y 17; zoom out 38 × 38 at x 93, y 63, `36%` 44 × 38 at x 135, zoom in 38 × 38 at x 183; `Share Web Page` 142 × 38 at x 227, y 63; `Save Web Page` 137 × 38 at x 41, y 107, `Save PDF` 102 × 38 at x 184, `Print` 77 × 38 at x 292; generation picker `3G` 33 × 28, `4G` 34 × 28, `5G` 33 × 28, `6G` 33 × 28 at y 212. All controls stay inside the screen (right edge 369). | Defect — **OPEN** |
| 11 | Blank template print preview — default 3G print length | Nothing lost; it prints as one page | `Print` path: 1 page, 792 × 612 pt, sheet zoom 0.866713 (87%, inline width 1080 px); smallest printed text 10.5 px. `Save PDF` (`blank-pedigree-template-rabbit-3gen.pdf`): 1 page, 792 × 612 pt, 9,239 B. The raw generated HTML also paginates to 1 page. | Not a defect (one page) |
| 12 | Blank template print preview — 6G option | Writing lines shrink to very small print; the warning says so | `Print` path with 6G selected: 1 page, 792 × 612 pt, sheet zoom 0.377705 (38%, inline width 1080 px); smallest sheet text 7.5 px × 0.3777 = **2.83 px** effective. The status row reads `At 6 generations this sheet prints at 38% to fit on one page. The writing lines are very small; choose 3 generations for more room.` The raw HTML without the fit zoom paginates to 5 pages. Overlaps register row `decision-blank-print-six-generations`. | Design call (matches the warning; already registered) |

### What passed at 390 × 844

- No sideways page scroll on the Pedigree screen or in either dialog
  (`documentElement.scrollWidth` 390 = `innerWidth` 390; dialog `scrollWidth` 390 = `clientWidth`
  390; no horizontally scrolling strip inside either dialog).
- Both dialog toolbars wrap instead of hiding controls: certificate `Save Web Page` / `Save PDF` /
  `Print` sit at y 143 with the right edge at 369; blank template `Save Web Page` / `Save PDF` /
  `Print` sit at y 107 with the right edge at 369.
- Pedigree controls wrap into four rows; the zoom-in button moves to its own row at y 595 and is
  still visible. The parent-path sentence wraps to 4 lines (332 px wide at x 29, y 345, height 83)
  and loses no words. The bottom `Kit (1): ♀ Copper Creek Crimson Clover (NZR-202)` strip fits.
- Blank template extra options fit at 390: `Generations: 3G 4G 5G 6G` at y 212, the two-line helper
  sentence, and `Include farm / breeder header` are all inside the screen.

### Screenshots

All under [`docs/agent/state/phone-width-pedigree-certificate-print-2026-12-15/`](../state/phone-width-pedigree-certificate-print-2026-12-15/):

- [Pedigree first screen at 390 × 844](../state/phone-width-pedigree-certificate-print-2026-12-15/01-pedigree-390-first.png)
- [Pedigree full page at 390](../state/phone-width-pedigree-certificate-print-2026-12-15/02-pedigree-390-full.png)
- [Pedigree scrolled to the chart](../state/phone-width-pedigree-certificate-print-2026-12-15/03-pedigree-390-scrolled.png)
- [Pedigree chart scrolled to its right end (Gen 3 cards and `+ Gen 4+`)](../state/phone-width-pedigree-certificate-print-2026-12-15/08-pedigree-390-chart-right-end.png)
- [Formal certificate dialog at 390 (36% preview, clipped title)](../state/phone-width-pedigree-certificate-print-2026-12-15/04-certificate-dialog-390.png)
- [Blank template print preview dialog at 390 (36% preview, clipped title)](../state/phone-width-pedigree-certificate-print-2026-12-15/06-blank-template-dialog-390.png)
- [Blank template dialog at 6G with the 38% warning](../state/phone-width-pedigree-certificate-print-2026-12-15/07-blank-template-6g-dialog-390.png)

## PART 2 — FOR AI / DEVELOPERS

**Build and browser.** Fresh local production build: `npm run build` exited 0; `dist/build.json`
reads `{"entry":"assets/index-Chh37PXg.js","appVersion":"0.1.0-alpha.3","builtAt":"2026-12-15T15:45:30.995Z","commit":"bafa7ada","dev":false}`.
Served with `npm run preview -- --port 3011 --host 0.0.0.0`; opened in headless Chromium
159.0.8154.6 through Playwright 1.65.2 at 390 × 844 (deviceScaleFactor 1), fresh browser context.
Getting Started was finished with the sample herd (`input[name="getting-started-mode"][value="sample"]`),
then `/pedigree/` was opened. No source, test, budget, gate or decision file changed.

**How each number was taken.**

- Element positions and sizes: `getBoundingClientRect()` plus `window.scrollY` inside the page
  (`x`, `y`, `w`, `h`, `right`); page overflow from `document.documentElement.scrollWidth`.
- Text clipping: a hidden inline `span` with the select's computed font measured the selected
  option text width against the select's content box (`clientWidth − paddingLeft − paddingRight`).
  Dialog title clipping is `scrollWidth` vs `clientWidth` on the `h2`.
- Chart window: `.pedigree-pinch-viewport` rect and `scrollWidth` / `scrollHeight` / `scrollLeft` /
  `scrollTop`; every `button` descendant was checked against the viewport rect for full visibility.
- Preview scale: `iframe.getBoundingClientRect().width` and
  `getComputedStyle(iframe).transform` inside the dialog, and the iframe document's
  `documentElement.clientWidth`, plus the smallest and largest computed `fontSize` of leaf elements
  with text inside `contentDocument`.
- Print page count: `window.print` was replaced before load with a stub that dispatches `beforeprint`
  and returns; clicking the dialog's `Print` button mounted `#workspace-print-stage` (including any
  inline `zoom` and width the modal applies for fit), then `page.pdf({ preferCSSPageSize: true,
  printBackground: true })` produced the PDF and pages were counted from `/Type /Page` objects and
  `/MediaBox` entries. `Save PDF` page counts come from the downloaded PDF (`download.path()`); the
  raw HTML figures come from `setContent` + `page.pdf` on a separate page. Chromium reports US
  Letter landscape as `0 0 792 612` pt.

**Source anchors.**

- Subject select: `src/components/pedigree/PedigreeControlsPanel.tsx` line 128
  (`id="pedigree-subject-select"`).
- Dialog title: `src/components/print-preview/PreviewToolbar.tsx` line 76
  (`<h2 className="text-sm sm:text-base font-semibold truncate min-w-0">{title}</h2>`).
- Preview iframe and fit zoom: `src/components/PrintPreviewModal.tsx` (dialog shell, iframe, and the
  `printFitScale` block at line 858–868 for the Print path; notice text at line 960–964).
- Pedigree chart viewport: `src/components/pedigree/PedigreeCanvas.tsx` and the
  `.pedigree-pinch-viewport` class (`h-[56dvh] min-h-[300px] … overflow-auto`).
- Blank template picker and modal: `src/components/pedigree/BlankTemplatePrintPreview.tsx`
  (`([3, 4, 5, 6] as const)`), wrapped in `PrintPreviewModal`.
- Pedigree formal export: `src/components/pedigree/PedigreeLinkParentDialog.tsx` lines 281–345.

**What this does not prove.** Real device touch/keyboard behavior, screen-reader output, a real
system print dialog (headless Chromium; the print stage was measured through `page.pdf`), and the
dev-preview build. Screenshots are Chromium captures of the production build at 390 × 844.
