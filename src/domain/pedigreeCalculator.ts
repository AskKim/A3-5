/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Walks family trees and calculates inbreeding (COI) and pedigree completeness.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Facade re-exporting COI risk, cycle and ancestor analysis, herd maps, species evaluators and slot/sheet planning from `pedigreeCalculator/`.
 */

export type { CoiRiskDescriptor, AncestorContribution, CoiAnalysis, PedigreeSlot } from './pedigreeCalculator/coiRisk';
export { describeCoiRisk } from './pedigreeCalculator/coiRisk';

export type { PedigreeCompletenessSummary } from './pedigreeCalculator/pedigreeCompletenessAndHerdMap';
export { getPedigreeCompletenessSummary, buildSpeciesHerdMap, wouldCreateCycle } from './pedigreeCalculator/pedigreeCompletenessAndHerdMap';

export { createSpeciesCoiEvaluator, getSpeciesCoiEvaluator, calculatePairingCoi, calculateAnimalCoi } from './pedigreeCalculator/speciesCoiEvaluator';

export type { PedigreeSheetPlan } from './pedigreeCalculator/pedigreeSlotsAndSheet';
export { buildPedigreeSlots, countThreeGenKnownSlots, getGen3BranchIndex, buildPedigreeBranchViewport, buildPedigreeSheetPlan, formatPedigreeSheetNotice, getGen3BranchesWithKnownAncestors } from './pedigreeCalculator/pedigreeSlotsAndSheet';
