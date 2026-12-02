/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The written explanation for IMP-556, kept out of the boot payload.
 * PART 2 — FOR AI / DEVELOPERS: Lazily resolved prose for one entry.
 */
import type { ImprovementProse } from '../types';

export const PROSE_IMP_556: ImprovementProse = {
  summary:
    '`src/domain/__tests__/geneticsEngineProvenanceRemainder.test.ts` (13 tests) covers the genetics arms IMP-554 left dark, driven through `setLocusInGenotypeString`, `getGeneticsSpecForSpecies(...).classifyPhenotype`, `simulatePairingGenetics`, `inferHiddenAlleles` and `analyzeAlleleProvenance`. Coat names: rabbit `Lilac Himalayan / Pointed White` (bb + chch + dd), rabbit self `Chocolate`, dog `Black Brindle` (kbrkbr), and cattle `Dun` / `Yellow / Palomino` on the D locus. Simulator: the note that an unverified queen X slot leaves sex-linked percentages tentative. Inference: a stored genotype array is read when there is no raw shorthand, a son with no recorded X and a kit with no B locus are skipped without inventing a note, and a homozygous recessive kit is reported as impossible for a homozygous dominant parent. Provenance: the sire/dam split with the inferred allele flagged uncommitted, a homozygous dam credited the first allele of a fully recorded pair, a kit credited for the allele no parent explained, and an allele left `manual` when the only recorded parent says nothing about that locus. Measured on the same tree with the suite excluded and included (full `vitest run --coverage`, same exclusion set): `geneticsEngine.ts` moved from 97.07% statements / 87.33% branches / 100% functions / 98.30% lines with 30 uncovered (997/1027) to 98.34 / 88.64 / 100 / 98.98 with 17 uncovered (1010/1027); the suite grew from 3284 to 3297 tests and whole-tree totals moved 82.80 / 71.02 / 74.78 / 84.83 to 82.83 / 71.05 / 74.78 / 84.84. No floor, threshold, include-list or exclusion was touched.',
  userIntent:
    'These are the last answers a breeder reads off a recorded pair: which parent an allele came from, which kit proved it, and whether the sex-linked percentages can be trusted yet.',
  restorePlaybook: [
    'Assert on the exported functions only — `simulatePairingGenetics`, `inferHiddenAlleles`, `analyzeAlleleProvenance` — never on the private helper predicates.',
    'Build every genotype with `setLocusInGenotypeString`; the shorthand is positional and a hand-written token string describes a different locus.',
    'Keep the `isInferredUncommitted` assertion: that flag is what tells a breeder the allele was proven rather than recorded.',
    'Still dark after this slice: the uncommitted offspring-proof variants at 1953/1966/1973/2072/2089, the defensive display helper (2162-2165, only reachable with an undefined locus), the formatter corners (1069-1073) and the rabbit red fallback (306) — defensive or duplicate paths, not gaps this entry claims.',
  ],
};
