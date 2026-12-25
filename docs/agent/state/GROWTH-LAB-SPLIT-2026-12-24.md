SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# GrowthAndSurvivalLab split — 2026-12-24

**Last-Edited Timestamp:** 2026-12-25
**Job:** second split plan in `docs/agent/findings/BIG-FUNCTION-SPLITS-2026-12-24.md` on fresh `origin/main` `a0a1899d0`, branch `spaghetti/growth-lab-split-2026-12-24`, `packages/engine` at `b0d65fc8`. No wording or layout change; four extracts are verbatim and one moves the survival tab state (see Behaviour moved).

## PART 1 — FOR HUMANS

`GrowthAndSurvivalLab` lost five closed blocks to five sibling files in `src/components/breeding/`:

| File | Lines now | What it holds | Commit |
| --- | ---: | --- | --- |
| `src/components/GrowthAndSurvivalLab.tsx` | 738 (was 2,000; body 655, was 1,738) | the lab shell, tabs, selection and goal-curve state, geometry and handlers | — |
| `src/components/breeding/growthChartHits.ts` | 155 | `nearestChartHit`, `spreadChartHitPoints`, `useSpreadChartHits` and the 44 px chart hit constants | `0fa2604ce` |
| `src/components/breeding/GrowthChartPlot.tsx` | 413 | the SVG plot, the 44 px point buttons and the point inspection readout, plus `ChartMetricMode` and `InspectedChartPoint` | `73fe97309` |
| `src/components/breeding/GrowthTargetCurveEditor.tsx` | 241 | the overlay controls and the inline goal-curve editor | `fd8c41759` |
| `src/components/breeding/GrowthAnimalPicker.tsx` | 230 | the multi-select animal picker with filters and quick presets | `29eda092e` |
| `src/components/breeding/GrowthSurvivalTab.tsx` | 548 | the litter survival tab: survival state, evaluations, seasonal curve and parent ranking | `56c484c95` |
| Fix `2026-12-25`: survival tab state — fixed: `survivalRole`, `seasonFilter`, `expandedParentKey` and `inspectedSeason` lifted back into `GrowthAndSurvivalLab.tsx` and passed as props and setters, same defaults and species reset, so the role and season filter survive a tab switch; tsc, 3 focused growth test files / 46 tests, `verify:gates` and `verify:bundle-budget` pass (dev preview 131 / 4,981 KiB, keeper 123 / 4,649 KiB, unchanged); Chromium 390 × 844 at 200% (195 × 422 CSS, DPR 2) kept Sire and Fall 2026 after switching to Growth and back; screenshot `docs/agent/walks/img/growth-survival-tab-state-390-200.png`. | — |

A follow-up docs commit `a9acd0c03` added the PART 1 / PART 2 headers and the `src/components/README.md` rows for the five new files.

## PART 2 — FOR AI / DEVELOPERS

**Module edges:** all five files land in `components/breeding/` beside the lab, so the same-layer graph is unchanged.

**Props kept as the plan named them, plus what the moved JSX needed:** `GrowthChartPlot` also takes `showTargetCurve` and `cohortBenchmarkOn`; `GrowthTargetCurveEditor` also takes `baseId` and `onSaveTargetWeightCurve`; `GrowthSurvivalTab` also takes `baseId`. `GrowthSurvivalTab` owns `useSpeciesReset(speciesProfile.name, ...)` for its three survival setters; the lab keeps its own reset for growth state.

**Behaviour moved:** the four survival state values (`survivalRole`, `seasonFilter`, `expandedParentKey`, `inspectedSeason`) now live inside `GrowthSurvivalTab`, which the lab mounts only while the Survival tab is active. Switching to Growth and back now resets those values to their defaults. Before the split they lived in the lab and persisted across tab switches. The other four extracts move no behaviour.

**New test:** none; the two existing focused growth test files already drive both tabs, the picker, the goal editor, the chart points and the survival readout.

**Wire entry (signed `chats`):** appended to `docs/agent/team/wire/chats.md` with `npm run wire:append -- --author chats --chat "chat id freebuff/f7a0100527a1272f3e6636b6"`; `INDEX.md` rebuilt in the same run.

**Checks (re-run 2026-12-25 on `origin/main` `40cd8132b`):** `npx tsc --noEmit` PASS; focused growth tests 2 files / 39 tests PASS; `npm run verify:gates` PASS; `npm run verify:bundle-budget` PASS both directions, no budget number edited.

**Bundle budget (measured before and after with `verify:bundle-budget`):**

| Direction | Before | After | Ceiling |
| --- | --- | --- | --- |
| dev preview (base `/A3-5/`) | 131 entries / 4,981 KiB, largest 370 KiB | 131 entries / 4,981 KiB, largest 370 KiB | 4,982 KiB |
| keeper (base `/`) | 123 entries / 4,649 KiB, largest 369 KiB | 123 entries / 4,649 KiB, largest 369 KiB | 4,655 KiB |

Re-measured on 2026-12-25 at `origin/main` `40cd8132b`: dev preview 131 entries / 4,974 KiB of 4,982 KiB, keeper 123 entries / 4,642 KiB of 4,655 KiB.

**Browser proof (re-run 2026-12-25 with real headless Chromium 159 via Playwright, audit build with every hidden module shipped, base `/`, entry `assets/index-BTFGiZ2U.js`, `builtAt` `2026-12-25T03:42:32.654Z`, commit `40cd8132`, loopback `127.0.0.1:3122` serving `dist/`):** persistent browser profile at 195 × 422 CSS, DPR 2 = 390 × 844 at 200% zoom, touch, `serviceWorkers: 'block'`; `growth` module switched on through the browser-local module override `pedigree.dev.moduleStatusOverrides.v1`; fresh sample Rabbit herd seeded through Getting Started. Growth & Survival Lab opened at `/growth/`: the comparative weight chart drew 7 SVG circles and 7 hit buttons; first point label `Copper Creek Ruby Rose at 42 days: 4 lb 1 oz`. A point was clicked; the inspection readout opened with `Copper Creek Ruby Rose`, `Day 42 · Nov 2, 2026`, `4 lb 1 oz`, `6-Week Weaning Weight` and the clear button. Body and document width 195 of 195 CSS px; 0 console errors and 0 page errors. Screenshot: `docs/agent/walks/img/growth-lab-split-390-200.png` (390 × 844 PNG).

**Landing:** branch `spaghetti/growth-lab-split-2026-12-24` head `bda3f37fd812ad9bd5302cb917f1457c4e9e4241` landed through the Merge Train at `a135a7f4df0c636d8a095544fdc0f990d5193228` (merge of `queue-1798164983605-bda3f37fd`). This verification follow-up lands as its own docs commit.
