SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# Pedigree desktop 8 Gen layout fix — 2026-12-20

**Last-Edited Timestamp:** 2026-12-20
**Base:** fresh `origin/main` from `AskKim/A3-5`, branch `freebuff/1ceab0714d33d628e371da36`.
**Build:** `assets/index-BYJ_wG40.js`, `builtAt` `2026-12-20T01:31:23.433Z`, `commit` `c051f268`, `dev: false`.
**Job:** one wide-screen layout fix on the Pedigree canvas. Wide-screen `8 Gen` cards clipped because the fixed card height was 38 px; the compact card holds three text lines (title, ear/breed/weight line, and the ARBA or carrier line) and needs more height.

## PART 1 — FOR HUMANS

On a wide screen, the pedigree tree at `8 Gen` drew cards only 38 px tall. The text inside was cut off. `3 Gen` and `4 Gen` were already readable. The phone path (below 640 px) stacks one generation per row and was already fine, so it was left alone.

The wide-screen `8 Gen` cards are now larger: 170 × 68 px instead of 138 × 38 px. Cards, names, ear numbers and ARBA lines are readable at both 1280 × 900 and 1920 × 1080. The generation headings, Sire/Dam marks on the phone path, `+ Gen 4+` expand buttons and depth labels are unchanged.

Clipped cards before the fix: 15 of 15 at 8 Gen on both widths. After the fix: 0 of 15 at 8 Gen, and 0 of 15 at 3 Gen and 4 Gen, on both widths.

## PART 2 — FOR AI / DEVELOPERS

## What changed

- `src/components/pedigree/usePedigreeScreenBindings.tsx`: the `drawnGenerations >= 7` layout config changed from `{ colWidth: 158, cardWidth: 138, cardHeight: 38, rowPitch: 44, compact: true }` to `{ colWidth: 198, cardWidth: 170, cardHeight: 68, rowPitch: 76, compact: true }`.
- No keeper-facing wording changed. Depth labels (`3 Gen`, `4 Gen`, `8 Gen`), `+ Gen 4+` labels, generation headings and Sire/Dam marks are unchanged.
- The stacked phone path (below 640 px) is untouched: it uses `compact` and auto-height cards, and only the wide-canvas widths/heights/pitches changed.
- No budget, ceiling or print code changed.

## Clipped-card counts

Measured in headless Chromium from the built app (fresh profile, built-in Rabbit sample herd, subject `Cinnamon Hollow Ember (NZR-104)`), 15 cards drawn at every depth and width. A card counts as clipped when any element inside it has `scrollHeight > clientHeight + 1` or reaches outside the card box.

| Width × height | Depth | Before clipped | After clipped | Card size after |
| --- | --- | --- | --- | --- |
| 1280 × 900 | 3 Gen | 0 / 15 | 0 / 15 | 222 × 104 |
| 1280 × 900 | 4 Gen | 0 / 15 | 0 / 15 | 198 × 88 |
| 1280 × 900 | 8 Gen | 15 / 15 | 0 / 15 | 170 × 68 |
| 1920 × 1080 | 3 Gen | 0 / 15 | 0 / 15 | 222 × 104 |
| 1920 × 1080 | 4 Gen | 0 / 15 | 0 / 15 | 198 × 88 |
| 1920 × 1080 | 8 Gen | 15 / 15 | 0 / 15 | 170 × 68 |

No card was clipped after the fix at any width or depth.

## Other browser checks on the built app

- 8 Gen at 1280: eight `+ Gen 4+` buttons render; clicking one expanded 15 cards to 77 cards.
- 390 × 844 phone: the stacked layout still renders one generation per row with headings `Subject (Gen 0)`, `Parents (Gen 1)`, `Grandparents (Gen 2)`, `Great-Grandparents (Gen 3)`, and ancestor cards still carry `Sire` / `Dam` marks.

## Screenshots

All in `docs/agent/findings/pedigree-desktop-8gen-2026-12-20/`, taken from the built app with the built-in sample herd.

| File | What it shows |
| --- | --- |
| [before-3gen-1280.png](./pedigree-desktop-8gen-2026-12-20/before-3gen-1280.png) | Before fix, 3 Gen at 1280 × 900. |
| [after-3gen-1280.png](./pedigree-desktop-8gen-2026-12-20/after-3gen-1280.png) | After fix, 3 Gen at 1280 × 900. |
| [before-3gen-1920.png](./pedigree-desktop-8gen-2026-12-20/before-3gen-1920.png) | Before fix, 3 Gen at 1920 × 1080. |
| [after-3gen-1920.png](./pedigree-desktop-8gen-2026-12-20/after-3gen-1920.png) | After fix, 3 Gen at 1920 × 1080. |
| [before-4gen-1280.png](./pedigree-desktop-8gen-2026-12-20/before-4gen-1280.png) | Before fix, 4 Gen at 1280 × 900. |
| [after-4gen-1280.png](./pedigree-desktop-8gen-2026-12-20/after-4gen-1280.png) | After fix, 4 Gen at 1280 × 900. |
| [before-4gen-1920.png](./pedigree-desktop-8gen-2026-12-20/before-4gen-1920.png) | Before fix, 4 Gen at 1920 × 1080. |
| [after-4gen-1920.png](./pedigree-desktop-8gen-2026-12-20/after-4gen-1920.png) | After fix, 4 Gen at 1920 × 1080. |
| [before-8gen-1280.png](./pedigree-desktop-8gen-2026-12-20/before-8gen-1280.png) | Before fix, 8 Gen at 1280 × 900: all 15 cards clipped at 138 × 38. |
| [after-8gen-1280.png](./pedigree-desktop-8gen-2026-12-20/after-8gen-1280.png) | After fix, 8 Gen at 1280 × 900: 170 × 68 cards, no clipping. |
| [before-8gen-1920.png](./pedigree-desktop-8gen-2026-12-20/before-8gen-1920.png) | Before fix, 8 Gen at 1920 × 1080: all 15 cards clipped. |
| [after-8gen-1920.png](./pedigree-desktop-8gen-2026-12-20/after-8gen-1920.png) | After fix, 8 Gen at 1920 × 1080: 170 × 68 cards, no clipping. |

## Checks

- `npx tsc --noEmit` — PASS.
- `npx vitest run src/components/__tests__/usePedigreeScreenBindings.test.tsx src/components/__tests__/pedigreeExplorer.render.test.tsx src/components/__tests__/pedigreeScreenModes.render.test.tsx src/components/__tests__/pedigreeScreenResiduals.render.test.tsx` — PASS, 4 files / 85 tests.
- `npx vitest run src/domain/__tests__/verifyLiveDocs.test.ts` — PASS, 4 tests.
- `npm run build` — PASS; final build `assets/index-BYJ_wG40.js`, `builtAt` `2026-12-20T01:31:23.433Z`.
- `npm run verify:gates` — PASS (61 gates).
- `npm run verify:chunks` — PASS, 105 chunks, 615 static edges, 0 cycles, budgets held.
- Browser checks — Chromium 159 headless against the built app, built-in Rabbit sample herd, 12 before/after screenshots committed in `docs/agent/findings/pedigree-desktop-8gen-2026-12-20/`.
- `verify:coverage` — not run locally; CI-owned.
- Landed through the Merge Train; check `origin/main` for the landed tip.
