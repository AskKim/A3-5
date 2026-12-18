SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# State — a focused lower field stays visible when the keyboard shrinks the viewport

**Last-Edited Timestamp:** 2026-12-17
**Chat:** Freebuff (this chat)
**Branch:** `freebuff/0235c0d7f343d1fc039b9708`
**Base:** fresh `origin/main` `8b7374e56`, merged into the branch 2026-12-17
**Job:** idle-work Tier B fix from job 6 finding `R3-1` in
`ADD_ANIMAL_TAB_ORDER_2026-12-15.md` — retired 2026-12-18; carried by docs/agent/state/add-animal-focus-2026-12-17.md, docs/agent/state/breed-list-tab-order-2026-12-17.md and docs/agent/state/keyboard-lower-field-2026-12-17.md
**Images:** [`./keyboard-lower-field-2026-12-17/`](./keyboard-lower-field-2026-12-17/)

## PART 1 — FOR HUMANS

Idle-work job 6 proved that when the phone keyboard opens while a lower field on the Add Rabbit
Record form has focus, the form gets shorter but does not scroll the field back into view. `Dam
(Doe)` ended behind the footer, and `Sire (Buck)` and `Weight (decimal lbs)` were partly behind it.
This Tier B job fixes that defect with a failing check first.

### Red first, then green

- The new hook test `R3-1 reveals the focused field when the layout viewport shrinks with the
  keyboard and the inset stays zero` in `src/hooks/__tests__/useKeyboardInset.test.ts` failed on the
  unmodified tree: `scrollIntoView` was called 0 times. Result: 1 failed | 14 passed (15 tests).
- After the first hook change, the new select test `R3-1 reveals a focused select when the layout
  viewport shrinks with the keyboard` failed on the partial fix (1 failed | 1 passed with `-t R3-1`)
  because `Dam (Doe)` and `Sire (Buck)` are `<select>` controls and were still skipped.
- After the complete fix the focused files passed: 3 files, 147 tests (`useKeyboardInset`,
  `startupAndShellResiduals`, `utilsFeaturesAppResiduals`).

### What changed

- `src/hooks/useKeyboardInset.ts` now remembers the previous layout height (`lastLayoutHeight`,
  compared with `innerHeight` in each `apply()`). Its existing `visualViewport` `resize` listener
  already runs `apply()` when the keyboard shrinks the layout viewport; when the layout height is
  smaller than the previous value, `apply()` clears the once-per-focus `revealed` guard and calls
  `revealFocusedField()`. That scrolls a focused `input`, `select` or `textarea` with
  `scrollIntoView({ block: 'nearest', inline: 'nearest' })`. This covers the
  `interactive-widget=resizes-content` case where the layout and visual viewport shrink together, so
  `--kb-inset` stays `0px` and the old `inset > 0` check never ran.
- The Safari path (visual viewport shrinks while the layout height stays the same) still reveals a
  focused field once per focus, keeping the `BREED-NOTES-FLICKER-1` loop fixed. Focusout still drops
  `--kb-inset` to zero (`KINDLE-SHEET-STUCK-1`).
- The first queue run (`queue-1797487543773-2e7e644`) failed the dev-preview boot cap at 1218 KiB
  against the 1217 KiB budget. The same hook was tightened to reuse its existing `visualViewport`
  `resize` listener (no new window listener) and to drop extra bytes in the same file
  (`innerHeight`, combined element guard, bare `requestAnimationFrame`/`cancelAnimationFrame`, split
  `visualViewport` guard). The dev-preview boot closure now measures 1,246,197 bytes = 1216.989 KiB,
  11 bytes under the 1217 KiB cap, and the keeper direction passes too. No ceiling or budget was
  raised.
- `docs/agent/findings/ADD_ANIMAL_TAB_ORDER_2026-12-15.md` records the answer under `R3-1`.
- No wording, control, gate, ceiling or budget changed.

### Browser look at 390 × 844 → 390 × 514

Local dev preview served from this branch on port 3003, opened in the chat browser, then
`Register First Rabbit` opened the `Add Rabbit Record` dialog at 390 × 844. For each field the
field was focused and scrolled into view, then the viewport was shrunk to 390 × 514 (330 px
keyboard):

| Focused field | scrollTop before → after | Field y after | Footer top | Visible height above footer |
| --- | --- | --- | ---: | ---: |
| `Dam (Doe)` | 624 → 673 | 371–413 | 412 | 42 of 42 px |
| `Sire (Buck)` | 572 → 595 | 371–413 | 412 | 42 of 42 px |
| `Weight (decimal lbs)` | 412 → 435 | 371–413 | 412 | 42 of 42 px |
| `Breed` | 174 → 197 | 371–413 | 412 | 42 of 42 px |

At 390 × 514 `--kb-inset` stayed `0px` and `data-kb-open` stayed absent, which is the
`resizes-content` path. Console errors: 0. `Cage / Pen Location` is not rendered in this empty
Rabbit form on this build; the hook tests cover both an `input` and a `select`.

Screenshot:
[`dam-visible-390x514.png`](./keyboard-lower-field-2026-12-17/dam-visible-390x514.png) — reviewed:
`Dam (Doe)` shows its focus ring above the `Cancel` / `Save Rabbit` footer.

### Checks

- `npx vitest run src/hooks/__tests__/useKeyboardInset.test.ts` — red before the fix (1 failed |
  14 passed), green after (16 passed).
- `npx vitest run src/hooks/__tests__/useKeyboardInset.test.ts
  src/hooks/__tests__/startupAndShellResiduals.test.ts
  src/hooks/__tests__/utilsFeaturesAppResiduals.test.tsx` — 3 files, 147 tests passed.
- `npx tsc --noEmit` — exit 0.
- `npm run verify:gates` — PASS.
- `npm run audit:docs -- --check` — PASS.
- `npm run build` — PASS.
- `npm run verify:chunks` and `npm run verify:hidden-omission` — PASS.
- `npm run verify:bundle-budget` — PASS in both directions; dev-preview boot closure 1216.989 KiB
  under the 1217 KiB ceiling after the first queue run failed at 1218 KiB.
- Recorded before landing: `npm run verify:coverage` stays CI-owned for this routine change.

### Files touched

- `src/hooks/useKeyboardInset.ts` (layout-height shrink reveal on `window` resize)
- `src/hooks/__tests__/useKeyboardInset.test.ts` (two red-first layout-shrink tests)
- `KNOWLEDGE_BASE.md` (regenerated when source line counts moved)
- `docs/agent/findings/ADD_ANIMAL_TAB_ORDER_2026-12-15.md` (R3-1 answer note)
- `docs/agent/state/keyboard-lower-field-2026-12-17.md` (this page)
- `docs/agent/state/keyboard-lower-field-2026-12-17/dam-visible-390x514.png` (one screenshot)
- `docs/README.md` (state page row)
- `docs/agent/team/wire/chats.md` and `docs/agent/team/wire/INDEX.md` (one chat wire entry)

### Next job revealed

The three named job 6 fixes (focus on `Close modal`, the 57-option `Breed` Tab order, and the
keyboard hiding a lower field) are now done. The separate notes in the same findings page stay open:
`R3-2` (`Register Rabbit` dialog name differs from the `Add Rabbit Record` heading), the separate
`Open` / `Close Breed options` toggle button beside the combobox, and `R3-4` (native date input read
as four controls with doubled words).

## PART 2 — FOR AI / DEVELOPERS

- **Defect:** `R3-1` in `docs/agent/findings/ADD_ANIMAL_TAB_ORDER_2026-12-15.md` — with
  `interactive-widget=resizes-content` the layout and visual viewport shrink together, so
  `keyboardInsetFor` returns 0 and `apply()` never called `revealFocusedField()`. The sheet's `dvh`
  caps shrink automatically, leaving the focused lower field below the scroller's visible band.
- **Fix:** in `src/hooks/useKeyboardInset.ts`, `let lastLayoutHeight = 0` is compared with
  `innerHeight` and updated in `apply()`; `layoutShrank = layoutHeight < lastLayoutHeight` runs
  after the `inset > 0` branch, and when true clears `revealed` and calls `revealFocusedField()` even
  when `inset === 0`. The existing `visualViewport.addEventListener('resize', schedule)` listener
  drives `apply()` on a `resizes-content` shrink, so no new event listener was added. The hook was
  also kept under the boot cap by using `innerHeight` and bare `requestAnimationFrame`/
  `cancelAnimationFrame`, combining the element guards, and splitting the `visualViewport` guard.
- **Tests:** the two `R3-1` tests fake `visualViewport` at 844 and `window.innerHeight` at 844, focus
  a field, then set both heights to 514, call the fake `visualViewport` `resize` listener and await
  one animation frame; they assert `scrollIntoView` is called with
  `{ block: 'nearest', inline: 'nearest' }`, and the first test also asserts `--kb-inset` is `0px`
  and `data-kb-open` is absent.
- **Browser evidence:** dev server (`npx vite --host 0.0.0.0 --port 3003 --strictPort`) with the
  chat preview host allowed; Cloud browser tab at 390 × 844 shrunk to 390 × 514; one screenshot under
  `keyboard-lower-field-2026-12-17/`. The dev banner shows `uncommitted changes` because the fix was
  not committed yet during the look.
- **Commits and landing:** recorded in the chat's wire entry and landed through the `queue-*`
  Merge Train on `main`.
