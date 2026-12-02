/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The written explanation for IMP-530, kept out of the boot payload.
 * PART 2 — FOR AI / DEVELOPERS: Lazily resolved prose for one entry.
 */
import type { ImprovementProse } from '../types';

export const PROSE_IMP_530: ImprovementProse = {
  summary:
    'The per-species variety classifiers, the variety-preset builder and the conflict arms of hidden-allele inference in `src/domain/geneticsEngine.ts` now have a behavioural suite, `src/domain/__tests__/geneticsEngineTaxonomy.test.ts` (78 tests). Every genotype is parsed with `parseGenotypeString` and classified through the spec `getGeneticsSpecForSpecies` returns, so the assertions are the variety string the UI prints. Rabbit: Charlie vs Broken, the four Himalayans, sable vs sable marten vs sable point, harlequin vs tricolour, the four tortoise colours, New Zealand Red only on a confirmed `ww` with an unconfirmed wide band staying honest, steel tipped by chinchilla vs dilute, self chinchilla, silver marten, and the chocolate/dilute agouti family (Lilac, Blue, Lynx, Chocolate Agouti, Opal). Cat: the point/Sepia/Mink suffixes, sex-tagged reds, Tortoiseshell vs Calico, cinnamon/fawn/chocolate/lilac, Smoke vs Silver and the bicolour tag. Dog: recessive red epistatic over K and A, the liver nose and piebald notes, Irish trim, recessive black, tan point, wolf sable and the Double Merle warning prefix. Goat: codominant agouti merges that need two alleles, the modifier tail for moonspots/roan/spotting. Sheep and cattle: mouflon vs self, moorit, roan-white and the whiteface/belted/spotted marks. Presets: the species list, the conservative `__` held until the breeder confirms `W`, an unrelated confirmation changing nothing, and a spec-less species returned untouched. Inference: a queen\'s X-linked slot filled from a sire who must have passed it, proven by a son who expresses it, and the three contradictions it must report rather than absorb — a queen whose pair cannot come from her sire, a son whose X the dam cannot carry, and a tom whose X contradicts a homozygous dam. Measured on the same tree with this suite excluded and included, `geneticsEngine.ts` moved from 84.71% statements / 69.57% branches / 98.91% functions / 89.61% lines and 157 uncovered statements (870/1027) to 89.48 / 76.71 / 100 / 91.98 with 108 uncovered (919/1027); whole-tree totals moved 82.13 / 70.14 / 74.41 / 84.21 to 82.22 / 70.34 / 74.42 / 84.26. No floor, threshold, include-list or exclusion was touched.',
  userIntent:
    'These strings are what the app tells a breeder an animal looks like, and the conflict lines are what stop a contradictory pedigree from being recorded as fact. A classifier regression mislabels stock, and a missing conflict lets a bad pairing look valid; both now fail a test if the answer changes.',
  restorePlaybook: [
    'Keep the assertions on the public answers (`classifyPhenotype` through the species spec, `formatted`/`notes`/`conflicts` from `inferHiddenAlleles`, the preset string): private predicates are free to change, the words a user reads are not.',
    'Keep the per-species tables grouped as they are, so a change to one species points at the row that broke instead of a wall of expectations.',
    'The inference block depends on the X-linked rules only: if autosomal inference changes, extend this suite rather than loosening these four cases.',
    'Still dark after this slice: the autosomal (`inferHiddenAlleles` 1413+) inference arms, swine/alpaca/guinea-pig/chinchilla/ferret classification arms and the remaining genetics engine sub-branches — separate pots, not gaps this entry claims.',
  ],
};
