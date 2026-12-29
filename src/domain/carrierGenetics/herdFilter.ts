/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Filters the herd by carrier status and searches carrier traits.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * `HerdCarrierFilterMode` and `doesAnimalMatchCarrierFilter` over lineage analyses.
 */

import { foldSearchText } from '../inputSanitization';
import { AnimalCarrierLineageAnalysis } from './lineage';

// ─── Herd Carrier Filter / Finder Helper ───────────────────────────────────────

/** Ways the herd can be filtered by carrier status. */
export type HerdCarrierFilterMode =
  | 'all'
  | 'any_risk'
  | 'confirmed'
  | 'suspected'
  | 'lineage_potential'
  | 'cleared';

/** True when an animal matches the selected carrier filter. */
export function doesAnimalMatchCarrierFilter(
  analysis: AnimalCarrierLineageAnalysis,
  mode: HerdCarrierFilterMode,
  traitQuery = ''
): boolean {
  const q = foldSearchText(traitQuery);

  const matchesQ = (list: string[]): boolean =>
    !q || list.some((item) => foldSearchText(item).includes(q));

  if (mode === 'all') {
    if (!q) return true;
    return (
      matchesQ(analysis.confirmed) ||
      matchesQ(analysis.suspected) ||
      matchesQ(analysis.lineagePotential.map((l) => l.trait)) ||
      matchesQ(analysis.cleared.map((c) => c.trait)) ||
      matchesQ(analysis.genotypeCleared.map((g) => g.trait))
    );
  }
  if (mode === 'confirmed') {
    return analysis.confirmed.length > 0 && matchesQ(analysis.confirmed);
  }
  if (mode === 'suspected') {
    return analysis.suspected.length > 0 && matchesQ(analysis.suspected);
  }
  if (mode === 'lineage_potential') {
    return (
      analysis.lineagePotential.length > 0 &&
      matchesQ(analysis.lineagePotential.map((l) => l.trait))
    );
  }
  if (mode === 'cleared') {
    const allCleared = [
      ...analysis.cleared.map((c) => c.trait),
      ...analysis.genotypeCleared.map((g) => g.trait),
    ];
    return allCleared.length > 0 && matchesQ(allCleared);
  }
  // any_risk = Confirmed OR Suspected OR Lineage Potential
  const allRisk = [
    ...analysis.confirmed,
    ...analysis.suspected,
    ...analysis.lineagePotential.map((l) => l.trait),
  ];
  return allRisk.length > 0 && matchesQ(allRisk);
}

