SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# Keeper walk — Growth & Survival Lab state page (2026-12-26)

**Last-Edited Timestamp:** 2026-12-26

**Base:** `AskKim/A3-5` `origin/main` `4bdd9be80`, submodule `packages/engine` at `c169fd13`. **Keeper build:** `npm run build` (base `/`, `dev: false`) with `growth` flipped to `active` for the walk only; after fixes entry `assets/index-CdxINj5c.js`, sha256 `f8069bc84247`, `builtAt` `2026-12-26T09:35:18.447Z`, `commit` `a0ea6dfa`, precache 122 entries / 4748.85 KiB. Stock keeper build on the fixed tree: entry `assets/index-7OmXQTQC.js`, sha256 `abbbcb6a4d12`, precache 121 entries / 4682.21 KiB.

## PART 1 — FOR HUMANS

### What this page records

The first keeper walk of the Growth & Survival Lab screen, which ships hidden by its module switch. The numbered findings and their screenshots live in [`../findings/KEEPER_WALK_GROWTH_2026-12-26.md`](../findings/KEEPER_WALK_GROWTH_2026-12-26.md); screenshots are in [`growth-keeper-walk-2026-12-26/`](./growth-keeper-walk-2026-12-26/).

### Outcome

- 4 cheap rows fixed, one commit each: `4b9ad8950` (empty survival copy names the Breeding Record screen), `1987bba20` (empty chart copy names Reference Curve Overlays, not "on the left"), `88dc98935` (preset buttons say why they found nothing instead of failing silently), `a0ea6dfa8` (swipe hint above the survival ranking table on phones). Each has a red-first test in `src/components/__tests__/growthAndSurvivalLab.deep.render.test.tsx`.
- 6 rows left open with their reason (rows 5–10): survival phone cards, the unwired litter-weight button, blank-save goal curve, 44 px floor on a 1280 mouse, phone chart axis labels, and the dev sandbox switch on a stock keeper build.
- Walked at 390 × 844 and 1280 × 800 with a sample herd and an empty workspace from the Breeding button, the Herd bulk compare, the 1280 top-nav link and the published `/growth/` address; 0 console errors on the fixed build.

### Switch note

No Settings control turns the Growth module on. The real switch is the build-time `MODULE_STATUS` word; the dev sandbox override can show the doors in a stock keeper build but cannot load the omitted screen chunk (row 10).

## PART 2 — FOR AI / DEVELOPERS

- Findings page: `docs/agent/findings/KEEPER_WALK_GROWTH_2026-12-26.md`.
- Screenshots: `docs/agent/state/growth-keeper-walk-2026-12-26/` (48 PNG files at 390 × 844 and 1280 × 800).
- Fixed source files: `src/components/breeding/GrowthSurvivalTab.tsx`, `src/components/breeding/GrowthChartPlot.tsx`, `src/components/GrowthAndSurvivalLab.tsx`, `src/components/breeding/GrowthSurvivalPanels.tsx`, plus the shared test file. No gate, budget, prompt, scorecard, deploy file, keep-off list or engine file changed.
- Checks reported on the landed tip: `npx tsc --noEmit`, `npm run build`, `npm run verify:gates`.
