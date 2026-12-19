SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# State page — HERD-BREED-MENU-NAV-OVERLAP-1, 2026-12-18

**Last-Edited Timestamp:** 2026-12-18
**Job:** fix HERD-BREED-MENU-NAV-OVERLAP-1 from Shape 22 walk failure 1 in `docs/agent/state/one-record-among-thousands-2026-12-18.md`; from Bea, 2026-12-18 22:24 CST.
**Base:** fresh `origin/main` `9a98b9505a00cfc446fcd3b3083bf51909ccecf2` (`9a98b9505`). `origin/main` moved to `165096d1e` (docs only) during the fix and was merged before landing. Code and test commit: `af348a12e`.
**Files changed:** `src/components/HerdScreen.tsx`, `src/components/__tests__/herdRegistry.render.test.tsx`, this state page, README rows, wire entry, generated `docs/agent/team/wire/INDEX.md` and generated `KNOWLEDGE_BASE.md`.

## PART 1 — FOR HUMANS

### The defect and failing check

At **390 × 844** on Herd, with `Herd breed view` set to `One breed at a time`, opening the breed picker showed the menu below the trigger under the fixed bottom navigation. From the Shape 22 walk with 3,000 animals:

- options sat at rows `All breeds (3000)` 723–759, `Californian (1500)` 759–795, `New Zealand (1500)` 795–831;
- `nav[aria-label="Mobile Bottom Navigation"]` covered rows 788–844;
- a tap on the centre of `New Zealand (1500)` hit-tested the nav button `Dashboard`, so the keeper could not pick that breed, and the tap left Herd for Dashboard.

### Red first

- New test `HERD-BREED-MENU-NAV-OVERLAP-1` in `src/components/__tests__/herdRegistry.render.test.tsx` checks the breed listbox opens upward on phones and stays below the control on desktop. It failed on the old class (`expected 'absolute left-0 z-30 mt-1 min-w-full …' to contain 'max-sm:bottom-full'`).
- A Playwright check at 390 × 844 on the old build, with a 2-animal Rabbit fixture (one New Zealand, one Californian), opened the picker below the trigger at rows 789–921; the first option was under the nav (nav top 788) and the `New Zealand (1)` option was off the bottom of the viewport. Clicking `New Zealand (1)` timed out, the menu stayed open, and clicking did not choose the breed.

### Fix

In `src/components/HerdScreen.tsx`, the breed listbox now uses `max-sm:bottom-full max-sm:mb-1 sm:mt-1` instead of `mt-1`. On phone widths (below `sm`) the menu opens upward above the trigger and above the fixed bottom nav; from `sm` up it stays below the trigger on desktop with the same top margin as before. Option names, counts, filter meaning, option order and the bottom navigation are unchanged.

### Green look and geometry

Playwright checks at the phone heights below opened the picker, verified each option's centre hit-tests its own option button (not the nav), clicked `New Zealand (1)`, and confirmed the menu closed and the list showed only the New Zealand animal (`Reflow Buck`):

| Viewport | Trigger rows | Option rows | Bottom nav rows | Result |
| --- | --- | --- | --- | --- |
| 390 × 844 | 736–780 | 595–727 | 788–844 | PASS — all options above nav; `New Zealand (1)` click works |
| 390 × 667 | 559–603 | 418–550 | 611–667 | PASS |
| 360 × 640 | 532–576 | 391–523 | 584–640 | PASS |
| 320 × 568 | 418–462 | 277–409 | 512–568 | PASS |
| 1280 × 900 (desktop) | 294–336 | 345–453 | hidden | PASS — menu stays below trigger as before |

Screenshots were looked at for 390 × 844 and 1280 × 900: the phone menu opens upward with all three options clear of the bottom nav; the desktop menu is unchanged below the breed button. No console errors were seen in the browser checks.

### Checks

- Focused `HERD-BREED-MENU-NAV-OVERLAP-1`: failed on old code, passes on fixed code.
- Full `src/components/__tests__/herdRegistry.render.test.tsx`: 50 passed on current main (49 passed at landing; `dde8b9d4d` later added the `BREED-VARIETY-DASH-1` test).
- `npx tsc --noEmit`: PASS.
- `npm run build`: PASS; `dist/build.json` at the tip has `entry: assets/index-ul5RHxiN.js`, `commit: 57e7eb4e`, `dev: false`.
- `npm run knowledge:write` regenerated `KNOWLEDGE_BASE.md` for the changed source; `npm run verify:gates`: PASS (58 gates; coverage floor not run by that command).
- `npm run audit:docs -- --check`: PASS; `npm run verify:landing-tree`: PASS.
- `verify:coverage` skipped locally (CI-owned); `verify:reflow-browser` not run locally. The phone/desktop browser look and Playwright hit-test/click check above stand in for this layout change.
- No app meaning, option name or count changed; no gate, ceiling, budget, `release.yml`, live deploy, master prompt or `AskKim/Pedigree` file touched.

### Housekeeping

- Removed `/tmp/herd-menu-*` seed, test script, build copies, profiles, logs, screenshots and server pid; stopped the local port 3006 server. Removed Playwright browser/profile downloads made for the check.
- Kept the chat branch and the code, test and docs commits; no temporary branch or worktree was kept.

## PART 2 — FOR AI / DEVELOPERS

- **Defect id:** `HERD-BREED-MENU-NAV-OVERLAP-1`.
- **Source change:** `src/components/HerdScreen.tsx` breed filter listbox class: `absolute left-0 z-30 mt-1 …` → `absolute left-0 z-30 max-sm:bottom-full max-sm:mb-1 … sm:mt-1`. The `sm:mt-1` keeps the desktop gap; `max-sm:bottom-full max-sm:mb-1` anchors the listbox bottom to the trigger top on phones. `max-h-56 overflow-y-auto` still scrolls a long breed list inside the menu. The mobile bottom nav `nav[aria-label="Mobile Bottom Navigation"]` is untouched.
- **Regression test:** `src/components/__tests__/herdRegistry.render.test.tsx` — `HERD-BREED-MENU-NAV-OVERLAP-1` renders the breed picker on `by-breed` and asserts the listbox has `max-sm:bottom-full`, `max-sm:mb-1` and `sm:mt-1`. Red on old code, green on fixed code.
- **Browser check:** throwaway Playwright script at 390 × 844, 390 × 667, 360 × 640, 320 × 568 and 1280 × 900 using a copy of `scripts/fixtures/reflow-seed.json` with one animal changed to Californian, seeded into `pedigree_local_db → sqlite_files → pedigree_fallback_json`; it scrolled to the bottom of Herd, chose `Herd view: One breed at a time`, opened `All breeds (2)`, checked `elementFromPoint` on every option centre, clicked `New Zealand (1)`, and asserted the listbox closed and the filtered list held only `Reflow Buck`. Exit 0 on the fixed build.
- **Original failing geometry (3,000-animal walk):** options `723–759`, `759–795`, `795–831`; nav `788–844`; `New Zealand (1500)` centre hit the nav button `Dashboard`. **Fixed geometry (2-animal fixture):** 390 × 844 trigger `736–780`, options `595–727`, nav `788–844`; 390 × 667 trigger `559–603`, options `418–550`, nav `611–667`; 360 × 640 trigger `532–576`, options `391–523`, nav `584–640`; 320 × 568 trigger `418–462`, options `277–409`, nav `512–568`; desktop 1280 × 900 trigger `294–336`, options `345–453`.
- **Checks run:** `npx vitest run src/components/__tests__/herdRegistry.render.test.tsx` (49 passed at landing; 50 tests pass on current main after `dde8b9d4d`), `npx tsc --noEmit`, `npm run build`, `npm run knowledge:write`, `npm run verify:gates` (PASS), `npm run audit:docs -- --check` and `npm run verify:landing-tree` (PASS); `verify:coverage` skipped locally (CI-owned).
- **Landing:** code/test/docs commit `af348a12e`, merge of `origin/main` `165096d1e` as `57e7eb4e9`, then the Merge Train queue branch and the final checks note commit.
