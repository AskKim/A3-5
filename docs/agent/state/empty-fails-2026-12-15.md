SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# State page — three keeper-reachable empty-state fixes, 2026-12-15

**Last-Edited Timestamp:** 2026-12-15
**Branch:** `fix/empty-state-fails-2026-12-15`, cut from `origin/main` `cd85e6ed8`
(after the 12:20 `74421d9ad`; `origin/main` was fetched on 2026-12-15 and was at 18:17 UTC)
**Finding page:** `docs/agent/findings/EMPTY_STATES_2026-12-15.md`, rows 7, 18 and 26
**Code fix commit:** `c21c7643e` — `fix(empty-states): say why parent slots, reports and 4-H books are empty`

## PART 1 — FOR HUMANS

Three empty states on the 2026-12-15 walk said the wrong thing. Each now says why it is empty and
what to do next, in the same plain wording the surrounding screen already uses.

| Row | Screen | New words |
| --- | --- | --- |
| 7 | Animal record, under `Sire (Buck)` and `Dam (Doe)` in `Direct Lineage` | `No sire is recorded yet. One parent is missing — use Edit Details or Pedigree Tree to add or link one.` and `No dam is recorded yet. One parent is missing — use Edit Details or Pedigree Tree to add or link one.` |
| 18 | Empty report table on an empty herd | `The rabbit herd is empty. Use Register First Rabbit in Herd to add the first record.` On a non-empty herd with no report rows: `This report has nothing to list yet. Add rabbit records in the workspace, then check this report again.` |
| 26 | Youth books tab with only 4-H active | Tab `4-H Project Books (0)`, header button `New Project Book`, empty card `No 4-H Project Record Books Yet` with `Create 4-H Project Book`. No `FFA` appears on screen. |

The parent slots now use the inbreeding line's `missing` wording instead of the mixed
`Unknown / Foundation` label, and name the two controls already on the record (`Edit Details` and
`Pedigree Tree`). The pedigree tree's `Unknown` cards (row 29) were not changed.

The youth books naming uses the active youth switches. With both on it reads `4-H / FFA`; with
only one on it names only that organisation. The tab carries the name and the header button
carries the action (`New Project Book`) so the header no longer repeats `4-H / FFA`.

### Browser look

Built with `npm run build:audit` (hidden-audit modules shipped) and served from `dist/` with the
chat's `serveDist` harness. Two fresh profiles (390 × 844 and 1280 × 900) finished Getting Started
as an empty Rabbit workspace, with browser-local module overrides `reports`, `economics` and
`youth-4h-books` active and `youth-ffa-books` left hidden. Rows were reached through the app's
client-side router; no full reload of a hidden route was used.

Both widths showed the exact sentences above. Row 7 showed both parent slots and zero
`Unknown / Foundation` labels; row 18 showed the empty-herd report sentence; row 26 showed the
4-H-only tab, header button, empty heading, body copy and create button with zero `FFA` mentions
in the page text.

| Row | 390 × 844 | 1280 × 900 |
| --- | --- | --- |
| 7 | [07-animal-parents-390.png](./empty-fails-2026-12-15/07-animal-parents-390.png) | [07-animal-parents-1280.png](./empty-fails-2026-12-15/07-animal-parents-1280.png) |
| 18 | [18-reports-empty-390.png](./empty-fails-2026-12-15/18-reports-empty-390.png) | [18-reports-empty-1280.png](./empty-fails-2026-12-15/18-reports-empty-1280.png) |
| 26 | [26-economics-youth-books-390.png](./empty-fails-2026-12-15/26-economics-youth-books-390.png) | [26-economics-youth-books-1280.png](./empty-fails-2026-12-15/26-economics-youth-books-1280.png) |

Rows 23 and 24 (economics margins) were not touched. The two unreachable sentences recorded at
the end of the findings page were left in place as asked; they should be removed in a separate
dead-code cleanup.

### Entry chunk after the change

On the keeper `npm run build` followed by `npm run verify:chunks` on the merged tree:

- Entry chunk `index-Dz13wgRf.js` is 376,748 B = 367.92 KiB against the 372 KiB ceiling:
  **4,180 B = 4.08 KiB of room**.
- Boot closure is 25 chunks / 1,202 KiB against 1,213 KiB (29-chunk ceiling): 11 KiB room.
- Precache 129 entries / 4,318 KiB; 109 chunks, 628 static edges, 0 cycles. `verify:chunks`
  passed with no budget raise.

## PART 2 — FOR AI / DEVELOPERS

### The change

| File | Change |
| --- | --- |
| `src/components/herd/AnimalProfileView.tsx` | Missing sire/dam slot text replaces `Unknown / Foundation`; status only, no routing or pedigree change. |
| `src/domain/reportGenerators.ts` | Default `emptyMessage` branches on `speciesAnimals.length === 0`: empty herd names `Register First {species} in Herd`; otherwise says the report has nothing to list yet and names adding records in the workspace (keeps the active audience filter in the sentence). |
| `src/components/economics/EconomicsHeaderBar.tsx` | Youth tab uses `youthBooksLabel` (active organisations only); header action button reads `New Project Book`. |
| `src/components/economics/ProjectsTab.tsx` | Computes `youthBooksLabel` from the two switches; empty heading, body and create button name only the active organisation(s). |

Tests were changed first and failed before the source edits (17 failures across the seven
touched test files).

| Test | What it holds |
| --- | --- |
| `animalProfileView.render.test.tsx` — no parents test | Red on old `Unknown / Foundation`; now expects both new slot sentences and zero old labels. |
| `reportModules.test.ts` — default message parity plus empty herd / no rows tests | Pins the new empty-herd and nothing-to-list sentences. |
| `reportsJournalBench.render.test.tsx` — empty report table | Renders Reports on an empty herd and checks the empty-herd sentence on screen. |
| `economicsHiddenYouthCopy.render.test.tsx` — only 4-H active | Checks 4-H-only tab, `New Project Book`, empty heading/button and zero `FFA`; both-off test still passes. |
| `economicsLedger.render.test.tsx`, `projectsTab.render.test.tsx`, `componentsScreenResiduals.test.tsx`, `support/economicsFixture.tsx` | Updated both-organisations expectations and fixture override for empty youth books. |

### Checks

- Focused vitest on the six target test files: 90/90 pass. (`componentsScreenResiduals.test.tsx`
  has one unrelated BenchScreen commit-banner test failure that existed outside these changes;
  its youth-tab assertion passes.)
- `npx tsc --noEmit`: exit 0.
- `npm run build`: exit 0.
- `npm run verify:chunks`: exit 0 with the figures above.
- `npm run verify:gates`: PASS.
- `npm run audit:docs -- --check`: 0 findings, 3524 files scanned, 320 pages.

### Not touched

No wire folder file, ask folder file, deploy file, live repo, budget/ceiling file, rows 23–24
copy, pedigree tree card, or the two unreachable sentences.
