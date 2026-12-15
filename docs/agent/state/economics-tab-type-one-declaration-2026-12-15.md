SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# State — one declaration for the economics tab union, 2026-12-15

## PART 1 — FOR HUMANS

**Standing job:** bo's measured "fewer tokens to read" pass, one area only. No plan file covers it.

The economics screen and its four section files each declared the same one-line union of tab
names. An agent checking which tabs exist, or whether the five copies agree, had to open five
files. The union now has one declaration in `src/components/economics/ledgerDrafts.ts`, and the
five files import it from there through an existing `import type` block. Behaviour is identical:
the type is erased at build and no runtime code changed.

- Done: five local `type EconomicsTab = 'ledger' | 'processing' | 'youth' | 'mileage';`
  declarations became one `export type EconomicsTab` in `ledgerDrafts.ts` plus five type imports.
- Done: `KNOWLEDGE_BASE.md` regenerated (2 lines changed) so `verify:knowledge-base` stays green.
- Waits on whom: nothing.
- Files touched: `src/components/economics/ledgerDrafts.ts`,
  `src/components/EconomicsLedgerScreen.tsx`, `src/components/economics/EconomicsHeaderBar.tsx`,
  `src/components/economics/LedgerTab.tsx`, `src/components/economics/ProcessingTab.tsx`,
  `src/components/economics/ProjectsTab.tsx`, `KNOWLEDGE_BASE.md`, `docs/README.md`, this page,
  and the bo wire entry.
- Next exact step: run `npm run land` when the main tip CI is green, then confirm the commit is in
  `origin/main`.

## PART 2 — FOR AI / DEVELOPERS

### Measurements before the change

| File | Lines | Bytes |
| --- | ---: | ---: |
| `src/components/economics/ledgerDrafts.ts` | 231 | 6,936 |
| `src/components/EconomicsLedgerScreen.tsx` | 745 | 25,954 |
| `src/components/economics/EconomicsHeaderBar.tsx` | 301 | 10,882 |
| `src/components/economics/LedgerTab.tsx` | 624 | 27,949 |
| `src/components/economics/ProcessingTab.tsx` | 370 | 15,973 |
| `src/components/economics/ProjectsTab.tsx` | 414 | 19,570 |
| **Total** | **2,685** | **107,264** |

- The union was declared **5 times across 5 files** (67 B each including the newline, 335 B total).
- Files an agent had to open to check the tab set and that all copies agreed: **5**.
- All five files already imported types from `economics/ledgerDrafts.ts`, so no new import edge was
  needed.

### Measurements after the change

| File | Lines | Bytes |
| --- | ---: | ---: |
| `src/components/economics/ledgerDrafts.ts` | 233 | 7,011 |
| `src/components/EconomicsLedgerScreen.tsx` | 745 | 25,903 |
| `src/components/economics/EconomicsHeaderBar.tsx` | 301 | 10,831 |
| `src/components/economics/LedgerTab.tsx` | 624 | 27,898 |
| `src/components/economics/ProcessingTab.tsx` | 370 | 15,922 |
| `src/components/economics/ProjectsTab.tsx` | 414 | 19,519 |
| **Total** | **2,687** | **107,084** |

- Declarations: **1 line in 1 file** (`ledgerDrafts.ts:28`), referenced by five existing `import type`
  blocks.
- Files an agent had to open to read the tab set and confirm there is one source: **1**.
- Bytes across the six files fell by **180 B** (5 × 51 B removed from the callers, 75 B added to
  `ledgerDrafts.ts`). Lines across the six files rose by 2 because each caller gained one import
  line while losing one declaration line, and `ledgerDrafts.ts` gained the declaration and a blank
  line; each caller's line count is unchanged.

### Files touched

- `src/components/economics/ledgerDrafts.ts`: added `export type EconomicsTab = 'ledger' | 'processing' | 'youth' | 'mileage';`.
- `src/components/EconomicsLedgerScreen.tsx`, `src/components/economics/EconomicsHeaderBar.tsx`,
  `src/components/economics/LedgerTab.tsx`, `src/components/economics/ProcessingTab.tsx`,
  `src/components/economics/ProjectsTab.tsx`: added `EconomicsTab` to the existing
  `import type { … } from './ledgerDrafts'` block and removed the local alias.
- `KNOWLEDGE_BASE.md`: regenerated with `npm run knowledge:write`, only the inventory lines moved.
- No test moved; no test changed.

### Proof

- `npx tsc --noEmit` — exit 0.
- `npm run build` — exit 0.
- `npm run verify:chunks` — exit 0 (108 chunks, 620 static edges, 0 cycles; largest code chunk
  372 KiB; precache 128 entries / 4412 KiB; boot 25 chunks / 1203 KiB).
- `npm run verify:gates` — exit 0 after `npm run knowledge:write` (56 gates; the first run was red
  only on `verify:knowledge-base`, which named the stale inventory).
- `npx vitest run src/components/__tests__/economicsHeaderBar.render.test.tsx src/components/__tests__/economicsLedger.render.test.tsx src/components/__tests__/economicsModals.render.test.tsx`
  — exit 0, 3 files, 26 tests passed.
