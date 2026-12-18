SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# Tap targets and selected-card Doe contrast fix — phone keeper build, 2026-12-18

**Last-Edited Timestamp:** 2026-12-18

## PART 1 — FOR HUMANS

Fix job `TAP-AND-CONTRAST-PHONE-FIX-1` closes the two defects from the Shape 21 look page
[`tap-and-contrast-phone-2026-12-18.md`](../state/tap-and-contrast-phone-2026-12-18.md):

- **`TAP-UNDER-44-1`** — 68 enabled controls were under 44 px at 390 × 844 on the keeper build:
  Home 2, Herd 12, Pedigree 5, Tasks 13, Settings 36 with all six sections open. The failing check
  was rendered width or height < 44 px. The touch floor now covers both sides for buttons, links,
  summaries, form fields and checkbox labels, so every named control reaches at least 44 px without
  changing the visible layout order.
- **`CONTRAST-DOE-1`** — the `Doe` sex label on the selected Pedigree subject card
  `Cinnamon Hollow Ember` was `#c88265` on effective `#293c2e`, **3.83:1** at 10 px / 500 weight.
  The failing check was the 4.5:1 normal-text floor. Tinted selected cards now use ink for that
  label; the seven unselected `Doe` labels stay terracotta.

After the fix, a fresh production keeper build walked again at 390 × 844 on Home, Herd, Pedigree,
Tasks and Settings (all sections open) shows **0 enabled controls under 44 px and 0 contrast
failures**. Keeper boot is 25 chunks / 1213 KiB, under the unchanged ceiling.

## PART 2 — FOR AI / DEVELOPERS

### Defects, fixes and red-first tests

| Defect | Failing check | Fix |
| --- | --- | --- |
| `TAP-UNDER-44-1` | Rendered control width or height < 44 px at 390 × 844. | `src/index.css`: an unlayered `@media (hover: none)` floor sets `min-height: 44px; min-width: 44px` on checkbox wrapping labels, buttons, `[role=button|tab|option|menuitem]`, summaries, `a[href][class]`, text inputs, selects and textareas (checkbox, radio and range dots keep the label measurement). Unlayered so it beats layered smaller utilities and the `.flex-wrap` containment guard that resets `min-width: 0`. `SettingsAndSyncScreen.tsx` footer `Privacy and data map` link is now `inline-flex items-center min-h-[44px]` so its hit area is not an inline 13 px box. |
| `CONTRAST-DOE-1` | Normal-text contrast floor 4.5:1; selected-card `Doe` was 3.83:1. | `PedigreeCanvas.tsx`: the female label uses `text-[var(--workspace-ink)]` on tinted selected cards (`isSubject \|\| isLinebred`) and keeps `text-[var(--workspace-terracotta)]` on unselected cards. Measured after: selected `#efece4` on `#293d2e` = 9.88:1; unselected `#c88265` on `#0f1611` = 5.98:1 (unchanged). |

Red-first test file: `src/components/__tests__/phoneTapAndContrastFix.test.tsx`.

- `TAP-UNDER-44-1: touch floor gives widths and heights of 44 px to buttons, fields and checkbox labels`
  failed before the CSS and Settings-link edits and passed after.
- `CONTRAST-DOE-1: selected Pedigree subject card Doe label reaches 4.5:1 in both themes` failed
  before the PedigreeCanvas edit and passed after. It pins the selected-card token and computes the
  composited tinted-card contrast in both themes from `resolveThemeCssVariables`.

### Re-walk at 390 × 844 — fresh production keeper build

- **Build:** `npm run build` on fresh `origin/main` `0ceac9e4a` plus this fix; `dist/build.json`
  entry `assets/index-DwZWl_g_.js`, commit `0ceac9e4`, `appVersion` `0.1.0-alpha.3`, `dev: false`.
  Served from a fresh copy of `dist/` on `127.0.0.1` with SPA fallback.
- **Browser and workspace:** headless Chromium through Playwright, viewport 390 × 844,
  `deviceScaleFactor: 2`, `isMobile: true`, `hasTouch: true`, service workers blocked; fresh Rabbit
  workspace with the sample herd (293 sample animals, 327 records, 11 active rabbits on Herd, 7
  shown); Pedigree subject set to `Cinnamon Hollow Ember`; Settings opened with `Open All (6
  closed)`.
- **Method:** same as the look page — rendered controls matching `button, a[href], input, select,
  textarea, summary, [role=button|link|tab|switch|checkbox|radio|menuitem|option],
  [contenteditable=true]`, visible and enabled; checkbox/radio measured by its wrapping label when
  larger; skip link and `.sr-only` excluded; disabled controls excluded; fails when width or height
  is < 44 px. Contrast from computed colours composited over the ancestor background chain with
  sRGB conversion for `oklab()` colours; normal text 4.5:1, large text 3:1, icons 3:1.

| Screen | Enabled controls | Under 44 px | Text nodes | Placeholders | Icons | Text / placeholder / icon failures | Page width |
| --- | ---: | ---: | ---: | ---: | ---: | --- | --- |
| Home — All Species | 25 | 0 | 67 | 0 | 25 | 0 / 0 / 0 | 390 / 390 |
| Herd — list | 32 | 0 | 128 | 1 | 9 | 0 / 0 / 0 | 390 / 390 |
| Pedigree — tree and controls | 49 | 0 | 193 | 0 | 11 | 0 / 0 / 0 | 390 / 390 |
| Tasks — list | 31 | 0 | 45 | 0 | 19 | 0 / 0 / 0 | 390 / 390 |
| Settings — all sections open | 94 | 0 | 312 | 8 | 59 | 0 / 0 / 0 | 390 / 390 |
| **Total** | **231** | **0** | **745** | **9** | **123** | **0 / 0 / 0** | — |

Zero console or page errors. The named controls now measure at least 44 px on both sides; the
`Close device capability notice`, `Close Rabbit memo reminder`, `Fit`, `All`, row checkbox labels,
Settings inputs, colour pickers and `Privacy and data map` link were all present and passing. The
selected subject card `Doe` label is `#efece4` on `#293d2e` at 9.88:1; the seven unselected `Doe`
labels are `#c88265` on `#0f1611` at 5.98:1.

### Boot and checks

- `npm run build && npm run verify:chunks` — PASS; keeper boot 25 chunks / 1213 KiB, under the
  unchanged ceiling. `scripts/chunk-budget.json` not edited.
- `npx tsc --noEmit` — PASS.
- `npx vitest run src/components/__tests__/phoneTapAndContrastFix.test.tsx
  src/domain/__tests__/themeContrastPins.test.ts src/components/__tests__/privacyLinks.render.test.tsx
  src/components/__tests__/tasksScreen.render.test.tsx` — PASS (24 tests).
- `npm run verify:a11y-targets` — PASS; `npm run verify:contrast` — PASS.
- `npm run verify:gates` — PASS. `verify:coverage` not run locally (CI-owned).

### Not proved

A real phone or thumb, a screen reader, other themes, focus/hover/active colours, the hidden
modules omitted from the keeper build, Tasks with the add form open, and screens outside the five
named here.

### Housekeeping

- **Removed:** scratch measurement script, copied build, Playwright install log, library setup log
  and result JSON under `$HOME/scratch` (outside the repo), the local static server used for the
  re-walk, the temporary queue branch after landing, and the downloaded Playwright browser/libraries
  in the home cache (outside the repo).
- **Retained:** this findings page, its README rows in `docs/README.md` and `docs/agent/README.md`,
  and the `chats` wire entry. No claim file, worktree or test data was created inside the repo.
- **Why:** the record stays; the scratch and temporary transport around the re-walk does not.
