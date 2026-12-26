SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# Settings header buttons at 200% root text — RESIZE-200-1 (2026-12-26)

**Last-Edited Timestamp:** 2026-12-26

**Base:** `AskKim/A3-5` `origin/main` `911642b7e`. **Build:** keeper build `npm run build`; Playwright headless Chromium 159.0.8154.6 at 390 × 844, root font size set to 100%, 150% and 200% (16, 24 and 32 px on `<html>`), fresh profile per font size, Settings route, empty workspace.

## PART 1 — FOR HUMANS

### What was wrong

At 390 × 844 with root font size at 200%, the Settings screen clipped two header buttons past the right viewport edge. The page did not scroll sideways (`scrollWidth` = `clientWidth` = 390). The `Settings` button in the shell header sat at x 324..505 (115 px past 390). The `Back to All Species` button in the Settings screen's own header card sat at x 65..421 (31 px past 390). The Settings screen has no header of its own besides that shared card header, and `SettingsAndSyncScreen.tsx` no longer holds the footer pointer from the stale work-order note.

### The fix

When the root font size is above 150% (computed font size above 24 px), `src/App.tsx` marks `<html data-large-text>`. `src/index.css` then uses the app's existing wrapping header layout: the shell header wraps and its right-hand action group wraps, so the `Settings` button drops under the wordmark; the Settings card's shared `Back to All Species` control lets its label wrap inside the card. The button words are unchanged. No new colour token, button style, test, gate, workflow, prompt or `AGENTS.md` change was made. Because `src/App.tsx` is boot-locked, the boot checksum was re-pinned in `src/domain/bootEntryLocks.ts` and `EXTRACTION_INVENTORY.md` with `npm run relock:boot -- --write`.

### Proof (manual, written down)

Measured on the keeper build, Settings route, 390 × 844:

| Root font size | `data-large-text` | `Settings` button (x left..right, height) | `Back to All Species` (x left..right, height) | Page scrollWidth / clientWidth |
| --- | --- | --- | --- | --- |
| 100% (16 px) | false | 287..378, 48 px — unchanged | 33..209, 48 px — unchanged | 390 / 390 |
| 150% (24 px) | false | 249.8..384.8, 48 px — unchanged | 49..319, 56 px — unchanged | 390 / 390 |
| 200% (32 px) before | false | 324..505, 58 px — 115 px past right edge | 65..421, 74 px — 31 px past right edge | 390 / 390 |
| 200% (32 px) after | true | 24..205, 58 px — fully inside | 65..325, 114 px — fully inside | 390 / 390 |

- At 100% and 150%, every measured box for the shell header, wordmark, right zone, `Settings`, the page `<h1>`, the Settings header card, the Back control and its label is identical before and after the change (0 moved boxes or pixels). The 150% `Settings` right edge is 384.8 px, still inside 390 px.
- At 200%, both target buttons are at least 48 px tall (58 px and 114 px), both pass a hit test at their centre, and the shell header stays sticky at the top (`scrollY` 500, header top 0).
- Reading and tab order is unchanged: skip link → wordmark link → `Settings` → `Back to All Species`; in the DOM `Settings` still comes before the Back control. There is still exactly one `[data-back-control]` element and exactly one Back-named button, named `Back to All Species`.
- `npx vitest run src/components/__tests__/moduleGating.render.test.tsx src/components/__tests__/navBars.render.test.tsx` — 2 files, 54 tests PASS.

### Limits

- Measured only on the keeper build in headless Chromium 159 at 390 × 844; 320, 1280 and audit-build (Admin button shown) layouts were not measured.
- The root font size was changed after the page loaded (`document.documentElement.style.fontSize`); the root-attribute observer also catches a root style/class change, the `<head>` observer catches a child `<style>` change, and the effect reads the computed size on mount.

## PART 2 — FOR AI / DEVELOPERS

**Change:** `src/App.tsx` adds one `useEffect` after `useKeyboardInset()`: it reads `parseFloat(getComputedStyle(document.documentElement).fontSize) > 24` and calls `root.toggleAttribute('data-large-text', …)`, re-checking on root attribute mutations and `<head>` child/subtree mutations, and disconnects the observer on unmount. `src/index.css` adds four rules scoped to `[data-large-text]`: `.safe-area-header { flex-wrap: wrap }`, `.safe-area-header > div:last-child { flex-wrap: wrap; max-width: 100% }`, `.settings-screen [data-back-control] { max-width: 100%; white-space: normal }`, and its `> span { min-width: 0; overflow-wrap: anywhere }`. No component markup or test file changed. Boot lock re-pinned for `src/App.tsx` only. Kept small enough for the dev-preview precache ceiling without changing any budget: measured 5021 KiB after trimming observer and selector bytes.

**How the numbers ran:** `/tmp/proof.mjs` (outside the repo, removed before landing) served `dist/` on a loopback ephemeral port, opened `/?route=settings`, finished the empty-workspace Getting Started steps, set `document.documentElement.style.fontSize` to `16px`, `24px`, `32px`, waited 500 ms, and read `getBoundingClientRect()`, `elementFromPoint()`, `scrollWidth`/`clientWidth`, `[data-back-control]` count, Back-named button count, first six tabbable elements and the sticky header rect after `scrollTo(0, 500)`.
