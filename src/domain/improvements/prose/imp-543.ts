/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The written explanation for IMP-543, kept out of the boot payload.
 * PART 2 — FOR AI / DEVELOPERS: Lazily resolved prose for one entry.
 */
import type { ImprovementProse } from '../types';

export const PROSE_IMP_543: ImprovementProse = {
  summary:
    'Two suites pin the remaining dark answers of `src/domain/geneticsEngine.ts`. `geneticsEngineProvenanceAutosomal.test.ts` (22 tests) drives `analyzeAlleleProvenance` through the arms the earlier provenance suite left dark: a lone allele credited to a homozygous sire, dam or both (with the "& Dam" wording), the one-parent-does-not-carry sentences, recessive proof from a homozygous offspring, the homozygous pair split between both carriers and the single-carrier wording, heterozygous assignment in both directions and through an unknown slot, the single-recorded-parent placement, the offspring-proof fallback, the female X-linked arms (sire X, dam homozygous for either slot, a son proving the other slot, and both-manual when nothing explains it), the tom’s Y and X wording, and the `includeInferred` flags that mark an inferred allele uncommitted without inventing a homozygous-dominant proof. `geneticsEnginePairingSimulation.test.ts` (16 tests) drives `simulatePairingGenetics` and `evaluateSingleGenotypeSandbox`: the carrier-cross percentages and unverified display label, the homozygosity warning, a fully known cross with no warning, the "recorded on one parent only" note, the X-linked red split by sex with the tortoiseshell phenotypes behind it, the custom-species raw fallback and the empty simulation, the Charlie megacolon danger, the guinea-pig lethal-white danger, the dominant-white sensory warning, no alert for an ordinary cross, plus the sandbox’s lethal-white, double-merle and dominant-white alerts, its carrier line and its unverified roan slot. Measured on the same tree with both suites excluded and included, `geneticsEngine.ts` moved from 89.48% statements / 76.71% branches / 100% functions / 91.98% lines with 108 uncovered (919/1027) to 92.89 / 81.58 / 100 / 95.71 with 73 uncovered (954/1027); the suite grew from 3154 to 3192 tests and whole-tree totals moved 82.53 / 70.64 / 74.65 / 84.59 to 82.60 / 70.77 / 74.65 / 84.66. No floor, threshold, include-list or exclusion was touched.',
  userIntent:
    'These are the sentences a breeder acts on: which parent an allele came from decides whether a pedigree is believed, and the pairing odds decide whether a mating is worth doing. The lethal and sensory alerts exist to stop a risky pairing or a deaf kitten, so they are pinned at the severity and wording the screen shows.',
  restorePlaybook: [
    'Keep the assertions on the public answers (`loci[].alleleN.source/detail`, `locusBreakdowns[].outcomes`, `predictedPhenotypes`, `lethalOrHealthAlerts`, `healthAlerts`), never on the private `parentHasAllele` / `parentFullyKnownWithout` predicates.',
    'Keep one describe block per surface (single-slot, pair, female X, male X, includeInferred, simulation, sandbox alerts) so a regression names the surface instead of a wall of expectations.',
    'The X-linked block must keep a tom as sire and a queen as dam: swapping the roles produces `YY`/`OO` rows that are artefacts of bad data, not cat genetics.',
    'Still dark after this slice: the species-classification leftovers (statements 274-330), the parser arms (577-705), the preset path (1009-1113) and `inferHiddenAlleles`’ remaining autosomal arms (1337-1387) — separate pots, not gaps this entry claims.',
  ],
};
