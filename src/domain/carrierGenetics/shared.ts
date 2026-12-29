/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Shared carrier-trait matching, coat-clear rules and disclosure helpers.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Trait/rule matching, proof badges, `COAT_LOCUS_CLEAR_RULES` and `getAnimalCarrierDisclosures`.
 */

import {
  Animal,
  CLEARED_CARRIER_PROOF_LABELS,
  ClearedCarrierRecord,
  normalizeCarrierTraitList,
  reconcileCarrierTraitLists,
} from '../models';

// Re-exported for the screens that already read carrier risks through this module.
export { analyzeAlleleProvenance, inferHiddenAlleles } from '../genetics/alleleInference';
export type { AnimalAlleleProvenanceResult } from '../genetics/alleleInference';

export {
  normalizeCarrierTraitList,
  reconcileCarrierTraitLists,
};

// ─── Coat-Locus Homozygous Clearance Detection ─────────────────────────────────

interface CoatLocusClearRule {
  speciesKey: string;
  traitLabel: string;
  locus: string;
  excludedAlleles: string[];
  matchKeywords: string[];
}

export const COAT_LOCUS_CLEAR_RULES: CoatLocusClearRule[] = [
  // Rabbit
  {
    speciesKey: 'rabbit',
    traitLabel: 'Wide Band (ww)',
    locus: 'W',
    excludedAlleles: ['w'],
    matchKeywords: ['(ww)', 'wide band', 'wideband', 'wide-band'],
  },
  {
    speciesKey: 'rabbit',
    traitLabel: 'Dilute / Blue-Lilac-Fawn (dd)',
    locus: 'D',
    excludedAlleles: ['d'],
    matchKeywords: ['(dd)', 'dilute'],
  },
  {
    speciesKey: 'rabbit',
    traitLabel: 'REW / Ruby-Eyed White (cc)',
    locus: 'C',
    excludedAlleles: ['c'],
    matchKeywords: ['(cc)', 'rew', 'ruby-eyed white', 'albino'],
  },
  {
    speciesKey: 'rabbit',
    traitLabel: 'Chocolate / Brown (bb)',
    locus: 'B',
    excludedAlleles: ['b'],
    matchKeywords: ['(bb)', 'chocolate'],
  },
  {
    speciesKey: 'rabbit',
    traitLabel: 'BEW / Vienna (vv)',
    locus: 'V',
    excludedAlleles: ['v'],
    matchKeywords: ['(vv)', 'vienna', 'bew'],
  },
  {
    speciesKey: 'rabbit',
    traitLabel: 'Self (aa)',
    locus: 'A',
    excludedAlleles: ['a'],
    matchKeywords: ['(aa)', 'self (aa)', 'recessive black'],
  },
  {
    speciesKey: 'rabbit',
    traitLabel: 'Non-Extension / Red-Tort (ee)',
    locus: 'E',
    excludedAlleles: ['e'],
    matchKeywords: ['(ee)', 'non-extension', 'red factor'],
  },
  {
    speciesKey: 'rabbit',
    traitLabel: 'Dutch Pattern (du)',
    locus: 'Du',
    excludedAlleles: ['du'],
    matchKeywords: ['(du)', '(dudu)', 'dutch pattern'],
  },
  // Cat
  {
    speciesKey: 'cat',
    traitLabel: 'Dilute (dd)',
    locus: 'D',
    excludedAlleles: ['d'],
    matchKeywords: ['(dd)', 'dilute'],
  },
  {
    speciesKey: 'cat',
    traitLabel: 'Chocolate / Cinnamon (b / bl)',
    locus: 'B',
    excludedAlleles: ['b', 'b1'],
    matchKeywords: ['(bb)', 'chocolate', 'cinnamon'],
  },
  {
    speciesKey: 'cat',
    traitLabel: 'Colorpoint / Siamese (cs)',
    locus: 'C',
    excludedAlleles: ['cb', 'cs', 'c'],
    matchKeywords: ['(cs)', 'colorpoint', 'siamese', 'burmese', 'albino', '(cc)'],
  },
  // Dog
  {
    speciesKey: 'dog',
    traitLabel: 'Dilute (dd)',
    locus: 'D',
    excludedAlleles: ['d'],
    matchKeywords: ['(dd)', 'dilute'],
  },
  {
    speciesKey: 'dog',
    traitLabel: 'Chocolate / Liver (bb)',
    locus: 'B',
    excludedAlleles: ['b'],
    matchKeywords: ['(bb)', 'chocolate', 'liver'],
  },
  {
    speciesKey: 'dog',
    traitLabel: 'Recessive Red / Cream (ee)',
    locus: 'E',
    excludedAlleles: ['e'],
    matchKeywords: ['(ee)', 'recessive red'],
  },
  {
    speciesKey: 'dog',
    traitLabel: 'Merle (M)',
    locus: 'M',
    excludedAlleles: ['M'],
    matchKeywords: ['merle'],
  },
  // Guinea Pig
  {
    speciesKey: 'guinea pig',
    traitLabel: 'Chocolate (bb)',
    locus: 'B',
    excludedAlleles: ['b'],
    matchKeywords: ['(bb)', 'chocolate'],
  },
  {
    speciesKey: 'guinea pig',
    traitLabel: 'Self / PEW (cc)',
    locus: 'C',
    excludedAlleles: ['cr', 'ca'],
    matchKeywords: ['(cc)', 'pew', 'albino', 'himalayan'],
  },
  {
    speciesKey: 'guinea pig',
    traitLabel: 'Dilute / Lilac (pp / dd)',
    locus: 'P',
    excludedAlleles: ['p'],
    matchKeywords: ['lilac', '(pp', 'dilute'],
  },
  {
    speciesKey: 'guinea pig',
    traitLabel: 'Lethal White / Roan (Wh)',
    locus: 'Rn',
    excludedAlleles: ['Rn'],
    matchKeywords: ['roan', 'dalmatian', 'lethal white'],
  },
  // Chinchilla
  {
    speciesKey: 'chinchilla',
    traitLabel: 'Violet (vv)',
    locus: 'V',
    excludedAlleles: ['v'],
    matchKeywords: ['(vv)', 'violet'],
  },
  {
    speciesKey: 'chinchilla',
    traitLabel: 'Sapphire (ss)',
    locus: 'S',
    excludedAlleles: ['s'],
    matchKeywords: ['(ss)', 'sapphire'],
  },
  {
    speciesKey: 'chinchilla',
    traitLabel: 'Lethal White Factor',
    locus: 'Wh',
    excludedAlleles: ['Wh'],
    matchKeywords: ['lethal white', 'wilson white'],
  },
  // Ferret
  {
    speciesKey: 'ferret',
    traitLabel: 'Albino (cc)',
    locus: 'C',
    excludedAlleles: ['c'],
    matchKeywords: ['(cc)', 'albino'],
  },
  {
    speciesKey: 'ferret',
    traitLabel: 'Cinnamon / Chocolate',
    locus: 'B',
    excludedAlleles: ['b'],
    matchKeywords: ['chocolate', 'cinnamon'],
  },
  // Cattle
  {
    speciesKey: 'cattle',
    traitLabel: 'Red Factor (e)',
    locus: 'E',
    excludedAlleles: ['e'],
    matchKeywords: ['red factor', '(e)'],
  },
  // Sheep
  {
    speciesKey: 'sheep',
    traitLabel: 'Black / Moorit Recessive',
    locus: 'B',
    excludedAlleles: ['b'],
    matchKeywords: ['moorit'],
  },
  // Swine / Pig
  {
    speciesKey: 'swine / pig',
    traitLabel: 'Red / Duroc Recessive',
    locus: 'E',
    excludedAlleles: ['e'],
    matchKeywords: ['duroc', 'red / duroc'],
  },
];
export function matchesTraitOrRule(traitA: string, traitB: string, speciesKey?: string): boolean {
  const a = traitA.trim().toLowerCase();
  const b = traitB.trim().toLowerCase();
  if (a === b) return true;
  const rules = speciesKey
    ? COAT_LOCUS_CLEAR_RULES.filter((r) => r.speciesKey === speciesKey.toLowerCase())
    : COAT_LOCUS_CLEAR_RULES;
  for (const rule of rules) {
    const aHits = rule.matchKeywords.some((kw) => a.includes(kw));
    const bHits = rule.matchKeywords.some((kw) => b.includes(kw));
    if (aHits && bHits) return true;
  }
  return false;
}


export function formatClearedProofBadge(record: ClearedCarrierRecord): string {
  if (record.proofType === 'test_bred') {
    return record.testBreedingCount && record.testBreedingCount > 0
      ? `Test Bred ${record.testBreedingCount}x`
      : 'Test Bred';
  }
  if (record.proofType === 'dna_tested') return 'DNA Clear';
  if (record.proofType === 'homozygous_locus') return 'Homozygous Locus';
  return 'Verified Clear';
}

/** Carrier disclosure split into its display parts. */
export interface CarrierDisclosureParts {
  confirmed: string[];
  suspected: string[];
  cleared: ClearedCarrierRecord[];
  hasAny: boolean;
}

/**
 * Extracts normalized `confirmed`, `suspected`, and `cleared` carrier lists for any `Animal` record.
 */
export function getAnimalCarrierDisclosures(
  animal:
    | Partial<Pick<Animal, 'confirmedCarrierOf' | 'suspectedCarrierOf' | 'clearedCarrierOf'>>
    | null
    | undefined
): CarrierDisclosureParts {
  if (!animal) {
    return { confirmed: [], suspected: [], cleared: [], hasAny: false };
  }
  const { suspectedCarrierOf, confirmedCarrierOf, clearedCarrierOf } =
    reconcileCarrierTraitLists(
      animal.suspectedCarrierOf,
      animal.confirmedCarrierOf,
      animal.clearedCarrierOf
    );
  return {
    confirmed: confirmedCarrierOf,
    suspected: suspectedCarrierOf,
    cleared: clearedCarrierOf,
    hasAny:
      confirmedCarrierOf.length > 0 ||
      suspectedCarrierOf.length > 0 ||
      clearedCarrierOf.length > 0,
  };
}
