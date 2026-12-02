/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The written explanation for IMP-549, kept out of the boot payload.
 * PART 2 — FOR AI / DEVELOPERS: Lazily resolved prose for one entry.
 */
import type { ImprovementProse } from '../types';

export const PROSE_IMP_549: ImprovementProse = {
  summary:
    '`src/domain/__tests__/geneticsEngineSpeciesVarieties.test.ts` (32 tests) covers the `classifyPhenotype` arms the earlier taxonomy suite left dark, driving every genotype through `parseGenotypeString` and the spec `getGeneticsSpecForSpecies` hands the UI. Rabbit: Smoke Pearl, `Seal / Siamese Sable`, Chocolate Orange / Amber, non-wide-band Red, the dilute chinchilla trio (Blue Self Chinchilla, Blue Silver Marten, `Squirrel (Blue Chinchilla)`), plain self Black and Chocolate Otter / Tan. Swine: dominant white, red, black-spotted red, the belt+roan stack and the wild agouti fallback. Alpaca: white/light fawn, true black, dark brown/bay black and the grey+pinto modifier tail. Guinea pig: Himalayan point, pink-eyed Saffron/Gold, Cream, Tortoiseshell/Brindle, pink-eyed Self Beige, Chocolate Solid Ticked Agouti and the lethal-white-first roan wording. Chinchilla: both embryonic lethals, the albino, the stacked White Velvet / TOV Beige Violet Sapphire Ebony list and Standard Grey. Ferret: albino, panda, blaze+roan, chocolate/mitts and the plain sable fallback. Measured on the same tree with this suite excluded and included (full `vitest run --coverage`, same exclusion set): `geneticsEngine.ts` moved from 92.89% statements / 81.58% branches / 100% functions / 95.71% lines with 73 uncovered (954/1027) to 95.22 / 84.57 / 100 / 96.72 with 49 uncovered (978/1027); the suite grew from 3216 to 3248 tests and whole-tree totals moved 82.63 / 70.80 / 74.65 / 84.68 to 82.68 / 70.88 / 74.65 / 84.70. No floor, threshold, include-list or exclusion was touched.',
  userIntent:
    'A goat breeder, a pig breeder and a chinchilla breeder all read the same variety label the rabbit breeder sees; before this, five species and several rabbit colours had no test at all, so a rename or a reordered branch could mislabel an animal silently.',
  restorePlaybook: [
    'Keep the assertions on the public result (`spec.classifyPhenotype(loci)` through the species spec and `parseGenotypeString`), never on the classifier functions directly.',
    'Keep the genotypes positional: these specs index loci by position, so a shortened genotype silently classifies as the wrong species locus.',
    'Keep the chinchilla lethals and the guinea-pig roan wording first in their blocks: both put the health verdict in front of the coat name, which is the part a breeder must not miss.',
    'Still dark after this slice: the parser/preset path (1009-1113), `inferHiddenAlleles` arms (1337-1387), the provenance uncommitted arms (1757-1973) and the sandbox alert branches (2162-2542) — separate pots, not gaps this entry claims.',
  ],
};
