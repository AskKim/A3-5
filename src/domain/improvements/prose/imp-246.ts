/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The written explanation for IMP-246, kept out of the boot payload.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Lazily resolved prose for one frozen-part entry: `loadImprovementsProse()` dynamic-imports the
 * generated `./index.ts` beside this file, so the ledger renders the same words without them
 * riding in the data chunk.
 */
import type { ImprovementProse } from '../types';

export const PROSE_IMP_246: ImprovementProse = {
  summary: 'Adds growthAndSurvivalLab.deep.render.test.tsx (13 renders) with a real snapshot slice. Covered: the default most-weighed selection, both chart modes with the comparative table, point inspection by focus and its clear control, candidate search and sex filtering with the archived toggle, the multi-weighed and clear presets, the missing-birth-date and no-weigh-in warnings, a preselected comparison that drops ids outside the species, goal-curve editing with add/remove/save (parsed days, trimmed label, grams) and a refused save that stays open, the overlay toggles and an editor prefilled from an existing curve, the survival KPIs and seasonal point readout, season filtering with its reset, the dam ranking drilldown with milestone badges, the no-milestones fallback and the litter outcome callback, and the empty dam and sire states. GrowthAndSurvivalLab goes 49.5% to 84.9% statements (branches 78.7%, functions 79.1%, lines 85.2%); components rise to 61.96/53.76/52.80/63.69, so component floors move to 60/52/51/62. Totals 71.58/61.50/62.37/73.36 sit above the global floors. Not walked: the eight-animal selection cap rotation, the negative-ADG zero reference line, the single-point cohort and target circle variants, and the survival table’s conception-rate fallbacks.',
  userIntent: 'The growth lab is the only screen that charts rate of gain across animals and reports dam and sire litter survival, and it writes the species goal curve. Nothing executed it, so a selection preset that stopped preselecting, a goal-curve save that silently dropped every point, a seasonal filter that ignored its season, or a drilldown that opened the wrong litter would all have shipped unnoticed.',
  restorePlaybook: [
    'The lab takes an ActiveSpeciesData slice, not a snapshot. Reuse the breeding screen test’s builder shape, including the herd and photo maps and the three record counts.',
    'Default selection is data-driven: only animals with a birth date and a weigh-in or profile weight are preselected, so a fixture without care logs renders an empty chart instead of failing.',
    'In ADG mode the first point of each series has a null segment and is not drawn; inspect a later point when asserting the readout.',
    'The "No … records match this filter" line splits its interpolated species name across text nodes, so match document.body.textContent rather than a single text node.',
    'Animal names repeat in the picker, the chart and the table; use getAllByText or the labelled point buttons instead of getByText.',
    'The goal-curve save is awaited behind useAsyncSubmitLock, so assert the callback with waitFor and a typed two-argument mock.',
  ],
};
