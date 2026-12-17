SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# State — the Variety/Color list stays anchored through keyboard close

**Last-Edited Timestamp:** 2026-12-17
**Chat:** Freebuff (this chat)
**Branch:** `freebuff/99dfd7820c1548c9b986bd95`
**Base:** fresh `origin/main` `2a2e7e459`, merged 2026-12-17
**Defect id:** `VARIETY-LIST-KEYBOARD-JUMP-1`
**Images:** [`./variety-list-keyboard-jump-2026-12-17/`](./variety-list-keyboard-jump-2026-12-17/)

## PART 1 — FOR HUMANS

Kim reported on an Android phone that the Variety/Color dropdown jumped when the keyboard closed and
laid its rows over Birth Date, Weight and the top of Cancel / Save Rabbit. On fresh `origin/main`,
Variety/Color was still a native `<datalist>` input, not the shared `BreedPicker` combobox. Android
Chrome paints the native suggestion menu itself: the dialog scroller cannot clip it, it does not use
`comboboxListPlacement.ts`, and it cannot stay clear of `[data-dialog-footer]`. The shared
`BreedPicker` also read raw `visualViewport` numbers after the keyboard had closed, and it called
`list.scrollIntoView()` again whenever only the list height changed, which could move the dialog
body on keyboard close.

The keyboard hook and sheet CSS were checked for double-applied offsets. They use `--kb-inset`,
`--kb-offset-top` and `data-kb-open` once each, so `src/hooks/useKeyboardInset.ts` and the overlay
CSS were left unchanged.

### Red first, then green

- New test `keeps the Variety list anchored to its field and clear of the footer through keyboard close and dialog scroll (VARIETY-LIST-KEYBOARD-JUMP-1)` in
  `src/components/__tests__/animalEditorSpeciesFields.render.test.tsx` failed on the unmodified
  tree: `Unable to find an accessible element with the role "listbox" and name "Variety / Color options"` —
  the field was only a native datalist.
- New test `ignores stale visual viewport numbers after the keyboard closes and keeps the list anchored below its field (VARIETY-LIST-KEYBOARD-JUMP-1)` in
  `src/components/__tests__/breedPickerArms.render.test.tsx` failed on the unmodified tree: it
  expected `bottom` and got `top`, because stale `visualViewport` numbers still capped the band.
- Red result: 2 failed | 15 passed (17 tests). After the fix: 20 passed in the three focused picker
  files, and 76 passed in the six focused picker/editor files.

### What changed

- `src/components/animalEditor/AnimalEditorSpeciesFields.tsx` now renders Variety/Color through the
  shared `BreedPicker`, so the list is app DOM, anchored in the field container, capped to five
  rows, and kept above the dialog scroller and footer.
- `src/components/BreedPicker.tsx` accepts the shared label/id suffix/placeholder/empty wording; it
  reads the published keyboard state (`data-kb-open`, `--kb-inset`, `--kb-offset-top`) instead of
  stale `visualViewport` values after close, re-measures on root style/data changes, `focusout` and
  scroller/footer resize, and scrolls the list into view only when it opens, not on every placement
  height change.
- Tests updated in the two focused test files. No gate, ceiling, budget, copy rule or prompt changed.

### Browser look at 390 × 844 and 1280 × 900

Headless Chromium 159 (`Chrome for Testing`) against the built keeper `dist/` served at
`127.0.0.1:3008`, mobile 390 × 844 with touch and 1280 × 900 desktop. Seeded sample Rabbit, opened
`Add Rabbit`, set Breed to `Holland Lop` and Variety to `Broken Blue`, scrolled the dialog so the
field sat near the top, and opened the six-option Variety list. The headless browser has no real
virtual keyboard, so the overlay keyboard open/close was simulated by applying and clearing the
three published HTML values the hook writes; the `resizes-content` path was simulated by viewport
size 390 × 844 → 390 × 514 → 390 × 844.

| State | Field top–bottom | List top–bottom / height | Footer top | Placement | Anchor gap | Clear of footer |
| --- | --- | --- | --- | --- | --- | --- |
| Phone base 390 × 844 | 148.2–190.2 | 194.2–416.2 / 222 | 723.8 | bottom | 4 px | 307.6 px |
| Overlay keyboard open | 154–196 | 200–422 / 222 | 458 | bottom | 4 px | 36 px |
| Overlay keyboard closed | 148.2–190.2 | 194.2–416.2 / 222 | 723.8 | bottom | 4 px | 307.6 px |
| Dialog scrolled after close | 188.2–230.2 | 234.2–456.2 / 222 | 723.8 | bottom | 4 px | 267.6 px |
| Viewport shrink 390 × 514 | 171.7–213.7 | 217.7–410.3 / 192.6 | 410.3 | bottom | 4 px | 0 px (edge) |
| Viewport back 390 × 844 | 188.2–230.2 | 234.2–456.2 / 222 | 723.8 | bottom | 4 px | 267.6 px |

Dialog `scrollTop` stayed 522 through overlay open/close and 482 through scroll and viewport
shrink/return; the picker did not move the dialog on close. At 1280 × 900 the list stayed 222 px
tall and 4 px below the field, with 224 px clear at rest, 0 px at the footer edge when keyboard
open (height capped to 164 px), and 198 px opening above the field when the viewport shrank to
1280 × 600. Console errors: 0 at both widths. The two phone screenshots are in
[`variety-list-keyboard-jump-2026-12-17/`](./variety-list-keyboard-jump-2026-12-17/).

**Not proved:** a real Android phone or native keyboard was not available to this run. The overlay
state used the hook's published HTML values and the viewport-shrink state used headless viewport
resize, so Kim should recheck on the APK.

### Checks

- `npx tsc --noEmit` — PASS.
- `npx vitest run` on the three focused picker files — 20 passed; on the six picker/editor files — 76 passed.
- `npm run build`, `npm run verify:chunks`, `npm run verify:hidden-omission`, `npm run verify:bundle-budget` — PASS.
- `npm run verify:gates`, `npm run audit:docs -- --check`, `npm run verify:wire`, `npm run verify:wire-index` — run before landing; see the landing report.
- `npm run verify:coverage` remains CI-owned for this routine change.

### Files touched

- `src/components/BreedPicker.tsx`
- `src/components/animalEditor/AnimalEditorSpeciesFields.tsx`
- `src/components/__tests__/animalEditorSpeciesFields.render.test.tsx`
- `src/components/__tests__/breedPickerArms.render.test.tsx`
- `src/components/README.md`
- `docs/agent/state/variety-list-keyboard-jump-2026-12-17.md` (this page)
- `docs/agent/state/variety-list-keyboard-jump-2026-12-17/` (two 390 × 844 screenshots)
- `docs/README.md`, `docs/agent/README.md` (state row)
- `docs/agent/team/wire/chats.md`, `docs/agent/team/wire/INDEX.md` (chat wire entry)
- `KNOWLEDGE_BASE.md` (regenerated render)

## PART 2 — FOR AI / DEVELOPERS

- **Defect:** `VARIETY-LIST-KEYBOARD-JUMP-1`. Variety/Color used `<input list=...>` +
  `<datalist>`, so Android Chrome owned the popup and no shared placement or footer cap applied.
  `BreedPicker.visibleBandFor` also used raw `visualViewport.offsetTop/height` even when the hook had
  cleared `--kb-inset` and `data-kb-open`, and the list effect depended on the whole `placement`
  object, so a height-only change called `scrollIntoView()` again.
- **Fix:** `AnimalEditorSpeciesFields` renders `BreedPicker` with `idSuffix="variety"`,
  `label="Variety / Color"`, `placeholder="e.g. Red"` and `suggestionNoun="variety"`,
  `suggestionNounPlural="varieties"`. `BreedPicker` derives the input/listbox ids and accessible
  option names from the label, uses `publishedPixels()` with `data-kb-open` as the band authority
  (layout viewport when closed, `--kb-offset-top` and `--kb-inset` when open), observes root
  `style`/`data-kb-open`, `focusout`, scroller and footer resize, and keeps `scrollIntoView()` on
  `[listOpen]` only. `src/utils/comboboxListPlacement.ts` needed no geometry change.
- **Tests:** the Variety regression test fakes `--kb-inset: 300px`, `--kb-offset-top: 40px`,
  `data-kb-open="true"`, `visualViewport` 504/40, then clears them to 844/0 while moving the field,
  scroller, footer and `scrollTop`, and asserts the same listbox node stays in the field container,
  flips top → bottom, caps height to the footer and keeps left/right alignment. The BreedPicker
  arms test leaves `visualViewport` at stale 504/0 with no published keyboard state and asserts the
  list stays below the field at 222 px instead of flipping top.
- **Browser method:** built keeper `dist/` served by `python3 -m http.server 3008`, Playwright
  Chromium 159 headless, private browser libs from `scripts/setup-browser-libs.sh`, seeded sample
  Rabbit through Getting Started, opened `Open Rabbit herd` → `Add Rabbit` → `Keep both` → filled
  Breed `Holland Lop` and Variety `Broken Blue`. Overlay open/close was applied by setting and
  removing the root CSS variables/dataset because headless Chromium has no virtual keyboard.
