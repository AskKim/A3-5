SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# State — Pedigree keeper walk, 2026-12-15

**Last-Edited Timestamp:** 2026-12-15

## PART 1 — FOR HUMANS

I walked the Pedigree screen as a keeper at 390 × 844 and 1280 × 900 on `main` tip `4bd14acb`,
after today's parent-path sentence and ARBA eligibility note landed. Findings are in
`KEEPER_WALK_PEDIGREE_2026-12-15.md` — retired 2026-12-18; carried by owner register row decision-blank-print-six-generations.

**No app code changed.** Nothing was plainly wrong in the copy changes: the parent-path sentence
names real controls and the collapsed box in the editor's own words; the ARBA note reads as
information and updates honestly once parents are typed. The six items left for Kim are design or
low copy choices (phone first view empty chart, blank toolbar clipped at 390, desktop mouse drag
vs the hint, `below` wording on phone, the ARBA heading after partial 3-gen data, and the 6G
small-print warning note). This is a findings-only landing.

**What passed:** fresh two-animal herd → parent-path sentence above the ARBA note (on first screen
at 1280, one page scroll down at 390) and wording matches the editor; parents typed via Herd →
Edit → Parents → Sire/Dam → Save Rabbit → sentence still true and ARBA counts change honestly
(`4/14 ancestors`, `5 recorded animals missing ARBA fields · 10 empty Gen 1–3 ancestor slots`);
5/6/7/8-Gen modes, zoom (`100% → 115% → 85% → Fit 46%`) and pan (touch drag, wheel, arrow keys)
work; at 390 no sideways page scroll (`docScrollWidth 390 = innerWidth`), only internal tree
scroll (`clientWidth 364`, `scrollWidth 926/830/766`); Blank Template opens at 3G with the
`Three generations is what ARBA registration needs...` sentence and no fit warning (the 6G
warning shows `At 6 generations this sheet prints at 38% ...`), Save PDF downloads a real 3G PDF
and the formal 5G export downloads a real PDF; no 9-generation option is offered anywhere.

**Required proof (findings-only tree, no fix):**

- `npx tsc --noEmit` — exit 0
- `npm run build` — exit 0
- `npm run verify:chunks` — PASS
- `npm run verify:gates` — PASS

## PART 2 — FOR AI / DEVELOPERS

### Activity

- Branch: `freebuff/7455d8b28f115bf8bdcdd40a` (cut from `main` tip `4bd14acba`).
- Walked: Vite dev server on port 3006 (`PREVIEW_ALLOWED_HOSTS` set to the chat sandbox host)
  served at `http://127.0.0.1:3006/` in headless Chromium 159 via Playwright persistent profile
  (`/tmp/pw-profile-pedigree`), viewports 390 × 844 and 1280 × 900. `main`/page label in the dev
  banner: `repo 4bd14acba · page 4bd14acb`.
- Workspace: `Pedigree Walk`, Rabbit only, empty start. Added `Willow` (`PW-001`, Doe) and `Flint`
  (`PW-002`, Buck) first (fresh two-animal step), later `Hazel` (`PW-003`, Doe), `Cedar`
  (`PW-004`, Buck), `Ivy` (`PW-005`, Doe); set Flint Sire Cedar / Dam Ivy and Willow Sire Flint /
  Dam Hazel through the animal editor's `Parents` section.
- Screenshots (16 PNG files) under
  [`docs/agent/state/keeper-walk-pedigree-2026-12-15/`](./keeper-walk-pedigree-2026-12-15/),
  named in the findings page.

### Source anchors

- `src/components/pedigree/PedigreeControlsPanel.tsx` — parent-path sentence (line ~383), ARBA
  note (~394–447), `([5, 6, 7, 8] as const)` depth buttons (~214).
- `src/components/pedigree/PedigreeCanvas.tsx` — hint line (~230), chart viewport classes
  (~245), `Expand All Gen 4+` / `+6` branch controls.
- `src/components/pedigree/usePedigreeScreenBindings.tsx` — `MAX_DRAWN_PEDIGREE_GENERATIONS = 8`,
  `MIN_DRAWN_PEDIGREE_GENERATIONS = 5`, `isArbaFlagOverlayActive` (~507), touch pan handlers
  (~775–930), keyboard pan `handleViewportKeyDown` (~1181).
- `src/components/pedigree/pedigreeTypes.ts` — `MIN_TREE_ZOOM = 0.2`, `MAX_TREE_ZOOM = 2.0`,
  `resolveOpeningTreeZoom`.
- `src/components/pedigree/BlankTemplatePrintPreview.tsx` — blank modal picker
  `([3, 4, 5, 6] as const)` (~96), `Three generations is what ARBA registration needs...`
  (~115–117).
- `src/components/PrintPreviewModal.tsx` — `handlePrint` (~646), `window.print()` (~862),
  `printFitNotice` (~920); `src/components/print-preview/PreviewNotices.tsx` status row.
- `src/domain/syncExportBuilders.ts` — `generateBlankPedigreeHtml` (~660),
  `buildBlankPedigreeTemplateFileName` (~637).
- `src/domain/pedigreeDepthRules.ts` — `PEDIGREE_QR_GENERATIONS = 3`,
  `PEDIGREE_BLANK_WRITE_IN_GENERATIONS = 3`, `PEDIGREE_DOCUMENT_TARGET_GENERATIONS = 8`.
- `src/domain/models/settingsAndSpecies.ts` — `PedigreeGenerationDepth = 3 | 4 | 5 | 6 | 7 | 8`.
- `src/components/AnimalEditorModal.tsx` — `Parents` section (~1327) above collapsed `More
  details (optional) — genetics, registry numbers and notes` (~1351).

### Proof and landing

- No source edit; findings-only change. Checks run on the working tree before landing:

  | Command | Result |
  | --- | --- |
  | `npx tsc --noEmit` | exit 0 |
  | `npm run build` | exit 0 |
  | `npm run verify:chunks` | PASS |
  | `npm run verify:gates` | PASS |

- Wire entry appended with `npm run wire:append -- --author bo ...` (index rebuilt by the script;
  never hand-edited).
- Landing: see the commit/merge record below and the `bo` wire entry for the SHA; landed through
  the Merge Train from this `freebuff/...` branch as a findings-only change.

### What this walk does not prove

- Real device touch pinch-zoom/inertia and a real system print dialog (headless Chromium shows
  no print dialog; the Print click produced no error banner and the modal stayed open).
- Screen-reader output.
- The production keeper build (the walk used the Vite dev server at the same `main` tip; the
  build was run separately as proof).
