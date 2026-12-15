SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# Keeper walk, 2026-12-15: Pedigree, with the parent-path sentence and ARBA note on `main`

**Last-Edited Timestamp:** 2026-12-15

## PART 1 — FOR HUMANS

I walked the Pedigree screen as a keeper at 390 × 844 and 1280 × 900 on the dev build at `main` tip
`4bd14acb` (the page reported `repo 4bd14acba · page 4bd14acb`). No app code changed: every item
below is a finding for Kim.

**The short version.** The two copy changes that landed today agree with the record and the editor.
On a fresh Rabbit workspace with one doe (`Willow`, `PW-001`) and one buck (`Flint`, `PW-002`) and
no parents typed, the parent-path sentence is visible above the ARBA note at 1280, and after one
page scroll at 390. It names the exact route (`Herd → the animal → Edit → Parents → Sire (Buck) /
Dam (Doe) → Save Rabbit`) and quotes the collapsed box beside it in the editor's own words:
`"More details (optional) — genetics, registry numbers and notes"`. The ARBA note is a neutral
card (sage shield, `role=status`), not a red error, and it says what still works. After parents
were typed on the animal records, the sentence still read true and the ARBA note's subject line and
counts changed honestly (`4/14 ancestors`, `5 recorded animals missing ARBA fields · 10 empty Gen
1–3 ancestor slots`). The tree draws 5, 6, 7 and 8 generations with no 9 offered anywhere; zoom and
pan work; at 390 there is no sideways scroll of the page (only scroll inside the tree). The blank
write-in sheet opens at 3 generations and its Save PDF and the formal pedigree Save PDF both
download real PDF files.

**What I would ask Kim to look at (all design or copy choices, none fixed at the time of the walk):**

**Follow-up, 2026-12-15:** findings 1–5 are fixed; each numbered finding below carries its
owner-supplied pointer and proof. Finding 6 stays as walked. State page:
[`docs/agent/state/fix-pedigree-walk-findings-2026-12-15.md`](../state/fix-pedigree-walk-findings-2026-12-15.md).

1. **At 390 the first Pedigree screen is mostly empty dark chart; the subject card is off the
   chart's visible window.** The phone layout deliberately puts the tree above the controls, and
   the chart starts at y = 525 with a 473 px tall viewport. At 100% zoom the top-left slice shows
   empty canvas and one clipped `Unknown` card at the right edge; `Flint` (and later `Willow`,
   `Flint`, `Hazel`) only appears after scrolling the page down and then scrolling or dragging
   inside the chart. The parent-path sentence and ARBA note are below the tree for the same reason,
   one page scroll down. Design question: open the 390 chart already scrolled to the subject, or
   revisit the phone order.
2. **At 390 the Blank Template toolbar hides Save PDF and Print past the right edge.** The export
   buttons sit in a horizontal scroll strip (`scrollWidth 610` inside `348 px`); the screen shows
   `Share Web Page` and a clipped `Save W…`. `Save PDF` and `Print` are reachable by swiping
   sideways in that strip (I did click `Save PDF` there and it downloaded the PDF), but nothing
   says the strip scrolls. Layout decision: wrap or stack the toolbar at 390.
3. **The pan hint says `Drag inside chart to pan` at both widths, but a mouse drag at 1280 does
   nothing.** Touch drag pans at 390 (moved 80 × 40 px), wheel/scroll pans (moved 150 × 120 px),
   and arrow keys pan when the chart region has focus; a mouse press-and-drag at 1280 left
   `scrollLeft`/`scrollTop` at 0. Decide whether desktop mouse drag should pan or the hint should
   name touch drag and scroll. (The existing test pins the current wording.)
4. **Low copy — `below` in the ARBA note when the tree is above it at 390.** The line reads
   `10 empty Gen 1–3 ancestor slots below`. On a phone the tree is above the controls panel, so
   `below` only works if it means deeper generations, not page position.
5. **Low copy — the ARBA heading does not change once three generations are partly named.** After
   typing `Flint`/`Hazel` as parents and `Cedar`/`Ivy` as `Flint`'s parents, the heading still says
   `Not eligible for ARBA show registration yet — needs three named generations` while the lines
   under it honestly say `Incomplete 3-gen lineage (4/14 ancestors)` and `10 empty Gen 1–3
   ancestor slots below`. It is not false (4 of 14 are named), but a keeper    who has just named
   three generations may read the heading as ignoring that work.
   **Fixed (2026-12-15, copy only):** The heading now names the count from
   `treeAnalysis.subjectKnown3Gen`: `Not eligible for ARBA show registration yet — 4/14 Gen 1–3
   ancestors named`, matching `Incomplete 3-gen lineage (4/14 ancestors)` below it. Tests in
   `pedigreeScreenModes.render.test.tsx` and `pedigreeExplorer.render.test.tsx` were updated red
   first. Seen at 390 and 1280 with Willow, Flint, Hazel, Cedar and Ivy: `4/14 Gen 1–3 ancestors
   named` above `Incomplete 3-gen lineage (4/14 ancestors)` in
   `390-pedigree-controls-arba.png` and `1280-pedigree-controls-arba.png`.
6. **Note — the blank sheet's small-print warning only appears at 6G.** At 3G the modal shows the
   picker sentence `Three generations is what ARBA registration needs, and a fourth is hard to
   hand-write.` and no fit warning, which is right. Choosing `6G` brings the warning `At 6
   generations this sheet prints at 38% to fit on one page. The writing lines are very small;
   choose 3 generations for more room.` The picker still offers 6G; this overlaps the existing
   register row `decision-blank-print-six-generations`.

### What passed, step by step

**1. Fresh workspace, one doe and one buck, no parents typed.**

Set up through Getting Started: workspace `Pedigree Walk`, Rabbit only, empty workspace (not the
sample herd). Added `Willow` (`PW-001`, Doe) and `Flint` (`PW-002`, Buck) through `Add Rabbit` /
`Register First Rabbit`; both showed `Doe · · Active` at first, and `Flint` was corrected to `Buck`
with the editor's `Buck` button. Profile of `Flint` showed `Sire (Buck) Unknown / Foundation` and
`Dam (Doe) Unknown / Foundation`.

Open `/pedigree/` → subject `Flint (PW-002) — Buck`.

- **1280 × 900:** the whole controls panel is on the first screen. Order, top to bottom: subject
  picker and COI line, `5 Gen 6 Gen 7 Gen 8 Gen`, `Export .HTM / Print PDF`, `Blank Template`,
  `Set an animal's own parents in Herd → the animal → Edit → Parents → Sire (Buck) / Dam (Doe) →
  Save Rabbit (above "More details (optional) — genetics, registry numbers and notes"); a logged
  breeding fills the parents of the kits it creates at kindling, never the adult's own.`, then the
  ARBA card. Tree below.
- **390 × 844:** tree first, then the controls panel below it (both sentences one page scroll
  down, still parent-path above ARBA). No sideways page scroll (`innerWidth 390`,
  `documentElement.scrollWidth 390`).
- **The sentence names real controls.** Opened `Herd` → `Flint` → `Edit`: the editor has the
  heading `Parents`, the section `Parents (Rabbit Only)`, selects `Sire (Buck)` and `Dam (Doe)`,
  the button `Save Rabbit`, and below `Parents` the collapsed
  `More details (optional) — genetics, registry numbers and notes`. Breed, Variety, Cage, Birth
  Date and Weight are on the open form (not inside a collapsed box).
- **The ARBA note reads as information.** Neutral bordered card with a sage shield, `role=status`:
  - `Not eligible for ARBA show registration yet — needs three named generations`
  - `Type Sire (Buck), Dam (Doe) and their parents back 3 generations. It blocks nothing else:
    herd records, weights, breedings and backups still work.`
  - `Subject (Flint): Missing breed · Missing variety / color · Missing weight · Missing date of
    birth · Incomplete 3-gen lineage (0/14 ancestors)`
  - `15 still needed: 1 recorded animal missing ARBA fields · 14 empty Gen 1–3 ancestor slots
    below`
  - button `Edit Subject Fields`.
  No red error styling, no "fix" demand; the ARBA overlay button reads `ARBA Reg (15)` and toggles
  the flag overlay off (with it off the note is hidden, as designed).

**2. Parents typed on the animal record, then the same screen again.**

The parent selects only offer existing animals of the right sex, so I added `Hazel` (`PW-003`,
Doe), `Cedar` (`PW-004`, Buck) and `Ivy` (`PW-005`, Doe) through `Add Rabbit`. Then:

- `Herd` → `Flint` → `Edit` → `Parents` → `Sire (Buck) = Cedar (PW-004)`, `Dam (Doe) = Ivy
  (PW-005)` → `Save Rabbit` → toast `Flint (PW-002) saved.`
- `Herd` → `Willow` → `Edit` → `Parents` → `Sire (Buck) = Flint (PW-002)`, `Dam (Doe) = Hazel
  (PW-003)` → `Save Rabbit` → toast `Willow (PW-001) saved.`

Back on `/pedigree/`, subject `Willow (PW-001) — Doe`:

- **Parent-path sentence:** still shown and still true (same path, same quoted collapsed box). No
  part of it became false once parents existed.
- **ARBA note:** heading unchanged, but the lines under it update honestly:
  - `Subject (Willow): Missing breed · Missing variety / color · Missing weight · Missing date of
    birth · Incomplete 3-gen lineage (4/14 ancestors)`
  - `15 still needed: 5 recorded animals missing ARBA fields · 10 empty Gen 1–3 ancestor slots
    below`
- **COI line:** `Known 3-Gen: 4/14 (29%)`, `Incomplete pedigree (4/14 3-gen ancestors recorded) —
  0.00% reflects missing ancestry.`
- **Tree:** `Willow · 5-Gen`, cards `Flint Reg! PW-002`, `Hazel Reg! PW-003`, `Cedar Reg! PW-004`,
  `Ivy Reg! PW-005`, `Willow Reg! PW-001 Missing: Breed, Variety, Weight, DOB, 3-Gen 4/14`.
  Three named generations are drawn (Willow; Flint and Hazel; Cedar and Ivy), with the 10 untyped
  Gen 1–3 slots still empty. No 1280 or 390 page sideways scroll (`scrollWidth 390`).

**3. The tree: generation modes, zoom, pan, and 390 width.**

- **Generation modes (at 390):**

  | Clicked | Chart label | Cards | Mode note |
  | --- | --- | --- | --- |
  | `5 Gen` | `Flint · 5-Gen` | `(15/63 cards rendered)` | none |
  | `6 Gen` | `Flint · 6-Gen` | `(15/127 cards rendered)` | `On-Demand 6-Gen Mode: Gen 4–6 branches expand lazily inside the tree to keep mobile memory light. Save PDF builds a legible multi-page US Letter chart (2 sheets: Sire & Dam lines).` |
  | `7 Gen` | `Flint · 7-Gen` | `(15/255 cards rendered)` | same sentence with `7-Gen`, `Gen 4–7`, `2 sheets` |
  | `8 Gen` | `Flint · 8-Gen` | `(15/511 cards rendered)` | same sentence with `8-Gen`, `Gen 4–8`, `4 sheets: one per Grandparent quadrant` |

  The pressed button follows the chosen mode (`aria-pressed`), and `(15/63 cards rendered)` with
  `Expand All Gen 4+` / `+6` branch buttons is the same lazy drawing at each depth. The
  `Five generations is the floor` note did not show because the screen starts at 5 Gen.
- **Zoom (`Flint`, 390, 8 Gen):** `100%` → `Zoom in pedigree` `115%` → `Zoom out pedigree` twice
  `85%` → `Fit` `46%`; clicking the percentage resets to `100%`. The hint reads `20%–200%`, which
  matches `MIN_TREE_ZOOM = 0.2` / `MAX_TREE_ZOOM = 2.0`.
- **Pan:** inside the chart viewport, wheel scroll moved `scrollLeft` 0 → 150 and `scrollTop` 0 →
  120; arrow keys moved it further; touch drag moved 80 × 40 px. A mouse press-and-drag at 1280
  did not move the chart (finding 3).
- **Width at 390:** across all four modes `documentElement.scrollWidth` stayed `390` against
  `innerWidth 390`, while the chart's own viewport scrolled inside itself (`clientWidth 364`,
  `scrollWidth 926` at 5 Gen, `830` at 6 Gen, `766` at 7 and 8 Gen). No sideways scroll of the
  whole page; internal tree scroll is the only sideways movement.

**4. Blank write-in pedigree at 3 generations, and the print/PDF path.**

`Blank Template` opens the modal `Blank 3-Generation Pedigree Template — Rabbit` with `3G` pressed
and the picker row `Generations: 3G 4G 5G 6G` plus `Three generations is what ARBA registration
needs, and a fourth is hard to hand-write.` and `Include farm / breeder header` checked.

- **Small-print warning:** none at 3G (correct — the sheet fits): the preview sheet's own line is
  `This document holds 3 generations.` and its header is `3-Generation Rabbit Blank Pedigree
  Certificate`. Choosing `6G` shows the warning in a status row:
  `At 6 generations this sheet prints at 38% to fit on one page. The writing lines are very small;
  choose 3 generations for more room.` Returning to `3G` removes it.
- **Save PDF:** at 1280 `Save PDF` downloaded `blank-pedigree-template-rabbit-3gen.pdf` (9,240
  bytes, `%PDF-1.4`). At 390 the same button is past the right edge of the toolbar strip but
  works when scrolled into view (finding 2).
- **Formal pedigree export:** `Export .HTM / Print PDF` opens `5-Generation Pedigree — Willow`
  with preview starting `Pedigree Walk Official 5-Generation Rabbit Pedigree Certificate · This
  document holds 5 generations.` `Save PDF` downloaded `pedigree-PW-001-5gen.pdf` (13,740 bytes,
  `%PDF-1.4`).
- **Print:** the `Print` button calls the browser print path with a fallback banner if blocked; in
  the headless browser no system dialog appears and no error banner showed, so the modal is not a
  dead end (`Save Web Page` and `Save PDF` are both there) but the real system print dialog is not
  proved here.
- **At 390 the modal fits the screen:** `innerWidth 390`, `documentElement.scrollWidth 390`,
  modal `scrollWidth 390`; only the toolbar strip scrolls horizontally (finding 2).

**5. The drawing cap — 8 target, 5 floor, 3 for QR only; no 9 anywhere.**

- The depth buttons on the screen are exactly `5 Gen`, `6 Gen`, `7 Gen`, `8 Gen`; the blank
  template picker is exactly `3G`, `4G`, `5G`, `6G`.
- No `9 Gen`, `9G`, `9-Gen` or `9-generation` option or text appeared on the Pedigree page, in the
  formal export modal, or in the blank template modal. The deepest layout preset named is
  `Deep 8-Gen Ledger`.
- Source agrees: `PedigreeGenerationDepth = 3 | 4 | 5 | 6 | 7 | 8` in
  `src/domain/models/settingsAndSpecies.ts`; `MAX_DRAWN_PEDIGREE_GENERATIONS = 8` and
  `MIN_DRAWN_PEDIGREE_GENERATIONS = 5` in `usePedigreeScreenBindings.tsx`;
  `PEDIGREE_QR_GENERATIONS = 3` and `PEDIGREE_BLANK_WRITE_IN_GENERATIONS = 3` in
  `src/domain/pedigreeDepthRules.ts`. No 9-generation option is offered.

### Findings, numbered — what I saw and where

1. **Phone first view is mostly empty chart; subject is off the chart window.** 390 × 844, first
   open of `/pedigree/` on a 5-Gen tree: chart starts at y = 525, viewport 473 px tall; top-left of
   the 926 × 656 canvas is empty dark area with one clipped `Unknown` card at the right edge. The
   subject card (`Flint`, later `Willow`) sits lower in the canvas and appears only after a page
   scroll plus an inner-chart scroll/drag. Same reason puts the parent-path sentence and ARBA note
   below the tree (one page scroll down; still in the right order). Structural/design question for
   Kim, not changed. See `02-pedigree-390-first-open.png`, `13-pedigree-with-parents-390-chart.png`.
   **Fixed (2026-12-15):** At phone and tablet widths (below 1024 px) the chart now opens scrolled
   so the subject card is centered in the chart window; desktop keeps the top-left opening. The
   helper is `resolveOpeningTreeScroll` in `src/components/pedigree/pedigreeTypes.ts`, called by
   the opening effect in `usePedigreeScreenBindings.tsx`. Red-first test:
   `usePedigreeScreenBindings — zoom and keyboard panning > opens a phone-width tree with the
   subject card in view instead of empty canvas`. Seen at 390 × 844: `scrollTop 95`, the Willow
   card fully on the first screen; see `390-pedigree-first-open.png` in the follow-up folder.
2. **Blank Template toolbar at 390 hides Save PDF and Print past the right edge.** Modal at 390:
   toolbar strip `scrollWidth 610`, `clientWidth 348`, `overflow-x auto`; buttons measured at
   x = 303 (`Save Web Page`), x = 446 (`Save PDF`), x = 554 (`Print`) outside the 390 view. Swiping
   the strip sideways reaches them and `Save PDF` downloaded the 3G PDF, so not a dead end; no
   visual hint that the strip scrolls. Layout decision for Kim. See
   `12-blank-template-3gen-390.png`.
   **Fixed (2026-12-15):** On phone widths the preview toolbar buttons now wrap instead of sitting
   in a sideways scroll strip (`src/components/print-preview/PreviewToolbar.tsx`); desktop keeps
   the single row. Seen at 390 × 844: `Save PDF` at x 184–286 and `Print` at x 292–369, both
   inside the 390 px screen; the strip has `scrollWidth 348` and `clientWidth 348` (no horizontal
   scroll). Red-first test: `PrintPreviewModal phone toolbar > wraps the toolbar buttons on a
   phone so Save PDF and Print stay inside the screen`. Screenshot: `390-blank-template.png`.
3. **Pan hint claims drag at desktop; mouse drag does nothing.** `Pinch to zoom or use +/- buttons
   (20%–200%) · Drag inside chart to pan` shows at 1280 and 390. Touch drag (390), wheel scroll
   and arrow keys pan; mouse drag at 1280 left `scrollLeft`/`scrollTop` at 0. Decide between mouse
   drag support and hint wording; existing test `pedigreeExplorer.render.test.tsx` pins the
   sentence. Not changed.
   **Fixed (2026-12-15, copy only):** The hint now reads `Pinch to zoom or use +/- buttons
   (20%–200%) · Pan: drag with one finger on a touch screen, scroll with a mouse wheel or scroll
   bar, or use the arrow keys`, so it no longer promises mouse drag. Red-first test:
   `PedigreeScreen > shows one zoom hint beside the chart with the real range`. Seen at 390 and
   1280: `390-pedigree-first-open.png` and `1280-pedigree-chart-hint.png`.
4. **Low copy: `ancestor slots below` on phone.** ARBA note line at 390 reads `10 empty Gen 1–3
   ancestor slots below` while the tree is above the controls panel on phone; `below` only holds
   for deeper generations, not page position.
   **Fixed (2026-12-15, copy only):** The line now says `10 empty Gen 1–3 ancestor slots in the
   tree`, which is true at both widths. The test
   `PedigreeScreen ARBA show registration eligibility > names the two parts of the readiness total
   so 15 and 14 read as one sum` asserts the new words and that `slots below` is gone. Seen at 390
   and 1280 in `390-pedigree-controls-arba.png` and `1280-pedigree-controls-arba.png`.
5. **Low copy: ARBA heading after three generations are partly named.** With Willow, Flint, Hazel,
   Cedar and Ivy named (4/14 ancestors), heading still reads `Not eligible for ARBA show
   registration yet — needs three named generations`; detail lines are true (`Incomplete 3-gen
   lineage (4/14 ancestors)`, `10 empty Gen 1–3 ancestor slots below`). Decide whether the heading
   should name the remaining count instead of the blanket requirement.
6. **Note: small-print warning only at 6G.** 3G blank sheet has no fit warning (right); `6G` shows
   `At 6 generations this sheet prints at 38% ... The writing lines are very small; choose 3
   generations for more room.` while 6G stays selectable; overlaps existing register row
   `decision-blank-print-six-generations`. See `16-blank-template-6gen-warning-1280.png`.
   **Not fixed (2026-12-15):** Left as walked; it overlaps the existing register row
   `decision-blank-print-six-generations` and was outside the fix brief.

### Screenshots

All under [`docs/agent/state/keeper-walk-pedigree-2026-12-15/`](../state/keeper-walk-pedigree-2026-12-15/):

- 1280 × 900:
  [first open, fresh two-animal herd](../state/keeper-walk-pedigree-2026-12-15/01-pedigree-1280-first-open.png),
  [with parents typed (Willow)](../state/keeper-walk-pedigree-2026-12-15/05-pedigree-with-parents-1280.png),
  [8-Gen mode](../state/keeper-walk-pedigree-2026-12-15/10-pedigree-8gen-1280.png),
  [Animal Editor Parents section](../state/keeper-walk-pedigree-2026-12-15/14-animal-editor-parents-1280.png),
  [Blank Template 3G](../state/keeper-walk-pedigree-2026-12-15/08-blank-template-3gen-1280.png),
  [Blank Template 6G warning](../state/keeper-walk-pedigree-2026-12-15/16-blank-template-6gen-warning-1280.png),
  [blank modal after Print click](../state/keeper-walk-pedigree-2026-12-15/09-blank-template-print-after-click-1280.png),
  [formal preview after Print click](../state/keeper-walk-pedigree-2026-12-15/11-print-after-click-1280.png).
- 390 × 844:
  [first open](../state/keeper-walk-pedigree-2026-12-15/02-pedigree-390-first-open.png),
  [controls panel (gen 8)](../state/keeper-walk-pedigree-2026-12-15/03-pedigree-390-controls.png),
  [8-Gen chart top](../state/keeper-walk-pedigree-2026-12-15/04-pedigree-390-gen8-chart.png),
  [with parents, top](../state/keeper-walk-pedigree-2026-12-15/06-pedigree-with-parents-390-top.png),
  [with parents, controls](../state/keeper-walk-pedigree-2026-12-15/07-pedigree-with-parents-390-controls.png),
  [with parents, chart scrolled to Willow](../state/keeper-walk-pedigree-2026-12-15/13-pedigree-with-parents-390-chart.png),
  [Animal Editor Parents section](../state/keeper-walk-pedigree-2026-12-15/15-animal-editor-parents-390.png),
  [Blank Template 3G](../state/keeper-walk-pedigree-2026-12-15/12-blank-template-3gen-390.png).

## PART 2 — FOR AI / DEVELOPERS

**Method.** Dev server on port 3006 at `main` tip `4bd14acb` (`git status` clean apart from the
untracked screenshots), walked in headless Chromium 159 (Playwright, persistent profile in `/tmp`)
at 390 × 844 and 1280 × 900. Fresh workspace `Pedigree Walk` from Getting Started (Rabbit only,
`empty` mode): `Willow` (`PW-001`, Doe) and `Flint` (`PW-002`, Buck, corrected from the default Doe
via the editor's `Buck` button). Later added `Hazel` (`PW-003`, Doe), `Cedar` (`PW-004`, Buck),
`Ivy` (`PW-005`, Doe) so both parent selects had options, then set `Flint` Sire `Cedar` / Dam
`Ivy` and `Willow` Sire `Flint` / Dam `Hazel` in `Herd → animal → Edit → Parents → Save Rabbit`.
No app source, test, budget or gate file changed.

**Source anchors.**

- Parent-path sentence and ARBA note: `src/components/pedigree/PedigreeControlsPanel.tsx` lines
  383–408; note gated by `settings.showShowBreederTerms !== false && isArbaFlagOverlayActive &&
  treeAnalysis && treeAnalysis.blockingNodeCount > 0`, where
  `isArbaFlagOverlayActive = showRegistrationFlags && treeAnalysis.isArbaSpecies`
  (`usePedigreeScreenBindings.tsx` ~507). Editor: `AnimalEditorModal.tsx` Parents section
  (~1327) above the collapsed `More details (optional) — genetics, registry numbers and notes`
  (~1351); `AnimalEditorLineageParents` in `src/components/herd/AnimalEditorSections.tsx` ~939.
- Phone order (tree before controls): `src/components/PedigreeScreen.tsx` `phoneLayout` at
  `(max-width: 639.98px)`; chart viewport `h-[56dvh] min-h-[300px]` in `PedigreeCanvas.tsx`.
- Zoom/pan: `src/components/pedigree/pedigreeTypes.ts` (`MIN_TREE_ZOOM = 0.2`,
  `MAX_TREE_ZOOM = 2.0`); touch handlers + `onKeyDown={handleViewportKeyDown}` in
  `usePedigreeScreenBindings.tsx` (~775–930, ~1181); hint line in `PedigreeCanvas.tsx` ~230
  (pinned by `src/components/__tests__/pedigreeExplorer.render.test.tsx` ~297–299).
- Depth caps: `PedigreeGenerationDepth = 3 | 4 | 5 | 6 | 7 | 8`
  (`src/domain/models/settingsAndSpecies.ts` ~225); `MAX_DRAWN_PEDIGREE_GENERATIONS = 8`,
  `MIN_DRAWN_PEDIGREE_GENERATIONS = 5`, `resolveDrawnPedigreeGenerations`
  (`usePedigreeScreenBindings.tsx` ~70–87); `src/domain/pedigreeDepthRules.ts`
  (`PEDIGREE_QR_GENERATIONS = 3`, `PEDIGREE_BLANK_WRITE_IN_GENERATIONS = 3`,
  `PEDIGREE_DOCUMENT_TARGET_GENERATIONS = 8`); depth buttons `([5, 6, 7, 8] as const)` in
  `PedigreeControlsPanel.tsx` ~214; blank picker `([3, 4, 5, 6] as const)` in
  `BlankTemplatePrintPreview.tsx` ~96.
- Blank/formal preview and print: `BlankTemplatePrintPreview.tsx` modal; `PrintPreviewModal.tsx`
  `handlePrint` (~646, window.print path ~862), `printFitNotice` (~920), `PreviewNotices.tsx`
  status row; blank HTML `generateBlankPedigreeHtml` in `src/domain/syncExportBuilders.ts` (~660)
  with `describeDocumentDepth` sentence; formal export iframe and `Save PDF` in
  `PedigreeLinkParentDialog.tsx` (~249–345).

**Proof of no code change.** No source file was edited; this is a findings-only change (two
Markdown pages, the screenshot folder and the wire index rebuild). Required checks were run on the
tree before landing: `npx tsc --noEmit` exit 0; `npm run build` exit 0; `npm run verify:chunks`
PASS; `npm run verify:gates` PASS. (See the state page for the exact output and landing record.)

**What this walk does not prove.** Real device touch pinch-zoom or inertia, a screen reader, the
system print dialog (headless Chromium shows no dialog; `Print` produced no error banner), and the
production keeper build (screens walked on the Vite dev server at the `main` tip). The 6G warning
value (`38%`) is the dev-browser measurement, not a paper look.
