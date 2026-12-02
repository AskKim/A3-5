/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The written explanation for IMP-524, kept out of the boot payload.
 * PART 2 — FOR AI / DEVELOPERS: Lazily resolved prose for one entry.
 */
import type { ImprovementProse } from '../types';

export const PROSE_IMP_524: ImprovementProse = {
  summary:
    'The allele-provenance and sandbox surfaces of `src/domain/geneticsEngine.ts` now have a behavioural suite, `src/domain/__tests__/geneticsEngineProvenance.test.ts`. It reads the annotations a breeder is shown: a single known allele credited to the only parent that could pass it (homozygous sire or dam, with the detail naming which), both-parents-homozygous worded as such, a heterozygous pair split between sire and dam rather than guessed, a genotype no parent can explain left as manual with `hasAnyProvenance` false, a recessive allele proven by a homozygous recessive offspring, an empty genotype and a species with no genetics spec degrading to empty and raw fallback, and the X chromosome rules — a tom\'s Y credited to the sire and his X to the dam, a queen\'s shared X to the sire and the other to the dam, and a queen allele proven by the son who must have inherited it. On the simulation side it pins the custom-species side-by-side answer, the note that names the parent a locus is missing from instead of silently dropping that locus, and an unverified `_` slot staying tentative with its outcomes marked. The sandbox block pins "Insufficient Loci" instead of an invented variety, the X/Y handling for a male\'s X-linked pair, the hidden recessive named as a carrier, the plain-text answer for a spec-less species, and the throwaway animal `buildSandboxHypotheticalAnimal` builds (parsed genotype, blank tattoo/cage, Active, not archived). Measured on the same tree with this suite excluded and included, `geneticsEngine.ts` moved from 83.34% statements / 66.44% branches / 98.91% functions / 88.14% lines and 171 uncovered statements to 84.71 / 69.57 / 98.91 / 89.61 with 157 uncovered; whole-tree totals moved 82.12 / 70.04 / 74.49 / 84.22 to 82.15 / 70.13 / 74.49 / 84.25. No floor, threshold, include-list or exclusion was touched.',
  userIntent:
    'This is the screen that tells a breeder which parent an allele came from and what a pairing may throw. A wrong provenance line sends someone to the wrong animal; an invented variety in the sandbox sends them to the wrong pairing. Both now fail a test if the answer changes.',
  restorePlaybook: [
    'Keep the assertions on the public result (`loci[].allele1/allele2.source`, `counts`, `predictedVariety`, `normalizedGenotype`): the private predicates are free to change, the answer a user reads is not.',
    'Keep the X-linked block: the tom/queen rules are the easiest to break with an autosomal-style refactor and the hardest to notice in the UI.',
    'If `makeAnimal` defaults change, the sire/dam names in the detail assertions move with them — update the expectation, not the behaviour.',
    'Still dark after this slice: the species classification arms (statements 274-361, 458-562), the preset builder around 1009-1113, `inferHiddenAlleles` conflict arms (1243-1406) and the remaining provenance sub-branches — separate pots, not gaps this entry claims.',
  ],
};
