/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Which carrier traits an animal has, how they pass down and what a pairing risks.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Facade re-exporting carrier disclosures, coat clearances, lineage analysis, pairing risk, herd filter and pedigree subject genetics from `carrierGenetics/`.
 */

// Re-exported for the screens that already read carrier risks through this module: they get allele
// inference from the same lazy chunk instead of a second import edge, and the boot closure is not
// involved (nothing on the boot path imports this module).
export { analyzeAlleleProvenance, inferHiddenAlleles } from './genetics/alleleInference';
export type { AnimalAlleleProvenanceResult } from './genetics/alleleInference';

export {
  getCarrierTraitSuggestionsForSpecies,
  formatClearedProofBadge,
  getAnimalCarrierDisclosures,
  formatCompactCarrierDisclosure,
} from './carrierGenetics/carrierDisclosures';
export { extractHomozygousCoatClearances } from './carrierGenetics/coatClearances';
export type { AnimalCarrierLineageAnalysis } from './carrierGenetics/lineage';
export { analyzeAnimalCarrierLineage } from './carrierGenetics/lineage';
export type { PairingCarrierRisk } from './carrierGenetics/pairingRisk';
export {
  analyzePairingCarrierRisksFromAnalyses,
  analyzePairingCarrierRisks,
} from './carrierGenetics/pairingRisk';
export type { HerdCarrierFilterMode } from './carrierGenetics/herdFilter';
export { doesAnimalMatchCarrierFilter } from './carrierGenetics/herdFilter';
export { buildPedigreeSubjectGenetics } from './carrierGenetics/pedigreeSubjectGenetics';
export { normalizeCarrierTraitList, reconcileCarrierTraitLists } from './carrierGenetics/shared';
