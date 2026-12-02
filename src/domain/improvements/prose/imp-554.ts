/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The written explanation for IMP-554, kept out of the boot payload.
 * PART 2 — FOR AI / DEVELOPERS: Lazily resolved prose for one entry.
 */
import type { ImprovementProse } from '../types';

export const PROSE_IMP_554: ImprovementProse = {
  summary:
    '`src/domain/__tests__/geneticsEngineRemainder.test.ts` (15 tests) drives the last dark arms of `src/domain/geneticsEngine.ts` through its exported functions. The shorthand formatter: a missing or blank species name falls back to the rabbit ruleset, `formatGenotypeArray` writes an unknown-first slot as `allele_` and drops empty pairs, `setLocusInGenotypeString` leaves the stored shorthand alone for an unknown species or locus, keeps an allele the locus does not list (`A_ B_` + `QZ` = `A_ QZ`) instead of reordering it, and writes a male cat X-linked allele against the Y slot. The Coat Explorer sandbox: the two chinchilla embryonic lethals (homozygous Wilson White, homozygous Black Velvet / TOV) and the ferret blaze/panda Waardenburg deafness warning, plus a clean chinchilla that carries neither factor and stays quiet. The inference: a species with no genetics spec returns its recorded shorthand unchanged, a male whose recorded X contradicts a homozygous dam is reported as a conflict rather than overwritten, a male’s empty X is filled from a homozygous dam with the reason a breeder reads, and a queen’s second X is filled from the son who carries it — with provenance crediting the dam’s homozygous X and the son’s proof in the same locus. Measured on the same tree with the suite excluded and included (full `vitest run --coverage`, same exclusion set): `geneticsEngine.ts` moved from 95.22% statements / 84.57% branches / 100% functions / 96.72% lines with 49 uncovered (978/1027) to 97.07 / 87.33 / 100 / 98.30 with 30 uncovered (997/1027); the suite grew from 3258 to 3273 tests and whole-tree totals moved 82.75 / 70.93 / 74.76 / 84.79 to 82.80 / 71.00 / 74.77 / 84.83. No floor, threshold, include-list or exclusion was touched.',
  userIntent:
    'A breeder reads the shorthand genotype and the Coat Explorer verdict before breeding; the chinchilla lethals and the ferret deafness warning are the answers that must never be missing, and a queen’s proven X is what turns a half-filled pair into a usable recording.',
  restorePlaybook: [
    'Keep asserting on the exported functions — `setLocusInGenotypeString`, `formatGenotypeArray`, `evaluateSingleGenotypeSandbox`, `inferHiddenAlleles`, `analyzeAlleleProvenance` — never on the private normaliser or the classifier internals.',
    'Build genotypes with `setLocusInGenotypeString` rather than a hand-written token string: these specs index loci positionally and a guessed order silently describes a different locus.',
    'Keep the lethal/health alert assertions on `severity`, `locus` and `title`: the warning is the deliverable, and a silent downgrade is the failure this suite exists to catch.',
    'Still dark after this slice: the provenance assignments at 1953-2089 (uncommitted-slot proofs), the phenotype display helper (2162-2165), the X-linked uncertainty note (2232-2233) and the remaining classifier corners (274, 306, 318, 459, 562) — separate pots, not gaps this entry claims.',
  ],
};
