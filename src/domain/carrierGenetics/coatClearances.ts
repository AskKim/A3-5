/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Reads homozygous coat genotypes as proof that an animal is clear of a trait.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Extracts homozygous coat clearances from genotype strings using the species coat-clear rules.
 */

import { getGeneticsSpecForSpecies, parseGenotypeString } from '../geneticsEngine';
import { Animal } from '../models';
import { COAT_LOCUS_CLEAR_RULES } from './shared';
import { getAnimalCarrierDisclosures } from './shared';

export function extractHomozygousCoatClearances(
  animal: Partial<Animal> | null | undefined
): Array<{ trait: string; locus: string; pair: string }> {
  if (!animal) return [];
  const speciesName = animal.species || 'Rabbit';
  const spec = getGeneticsSpecForSpecies(speciesName);
  if (!spec) return [];

  const parsed =
    animal.genotype && animal.genotype.length > 0 && !animal.genotypeRaw
      ? animal.genotype
      : animal.genotypeRaw
      ? parseGenotypeString(animal.genotypeRaw, speciesName)
      : animal.genotype || [];

  if (parsed.length === 0) return [];
  const byLocus = new Map(parsed.map((p) => [p.locus, p]));
  const direct = getAnimalCarrierDisclosures(animal);
  const directRiskKeys = new Set([
    ...direct.confirmed.map((t) => t.toLowerCase()),
    ...direct.suspected.map((t) => t.toLowerCase()),
  ]);

  const specKeyLower = spec.speciesKey.toLowerCase();
  const speciesRules = COAT_LOCUS_CLEAR_RULES.filter((r) => r.speciesKey === specKeyLower);

  const cleared: Array<{ trait: string; locus: string; pair: string }> = [];
  for (const rule of speciesRules) {
    const pair = byLocus.get(rule.locus);
    if (!pair) continue;
    // CRITICAL: '_' or empty NEVER qualifies as homozygous non-carrier!
    if (!pair.allele1 || !pair.allele2 || pair.allele1 === '_' || pair.allele2 === '_') continue;
    if (
      rule.excludedAlleles.includes(pair.allele1) ||
      rule.excludedAlleles.includes(pair.allele2)
    ) {
      continue;
    }
    // Never auto-clear if user directly marked Confirmed or Suspected for this trait
    if (
      Array.from(directRiskKeys).some((k) =>
        rule.matchKeywords.some((kw) => k === kw || k.includes(kw))
      )
    ) {
      continue;
    }

    cleared.push({
      trait: rule.traitLabel,
      locus: rule.locus,
      pair: `${pair.allele1}${pair.allele2}`,
    });
  }
  return cleared;
}
