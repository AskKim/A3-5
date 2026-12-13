/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: What the app tells a breeder their animal looks like, species by species, plus
 * the variety presets and the contradictions inference refuses to record.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Behavioural suite for the per-species `classifyPhenotype` results, `getSpeciesVarietyPresets` /
 * `buildPresetGenotypeWithConfirmations`, and the X-linked conflict arms of `inferHiddenAlleles`
 * in `src/domain/geneticsEngine.ts`.
 *
 * The genotypes below are parsed with `parseGenotypeString` and classified through the same spec
 * `getGeneticsSpecForSpecies` hands the UI, so every assertion is the variety string a user reads.
 * Each was checked against the species' published locus rules: a Charlie vs Broken rabbit, a
 * Himalayan in its four colour variants, the sable/sable-marten/sable-point split, harlequin and
 * tricolour, the four tortoise variants, wide-band Red vs unverified Wide-Band, steel tipped by
 * chinchilla vs dilute, self chinchilla, the chocolate/dilute agouti family, the cat point/Mink/
 * Sepia suffixes, cat tortie vs calico, cinnamon/fawn/chocolate/lilac, the dog's recessive red over
 * K/A, liver and piebald notes, double merle, the goat's codominant agouti merges and its modifier
 * tail, the sheep's mouflon/self split, and the cattle roan/dun/whiteface/belted marks.
 */

import { describe, expect, it } from 'vitest';
import {
  buildPresetGenotypeWithConfirmations,
  getGeneticsSpecForSpecies,
  getSpeciesVarietyPresets,
  parseGenotypeString,
} from '../geneticsEngine';
import {
  inferHiddenAlleles,
} from '../genetics/alleleInference';

import type { BiologicalSex } from '../models';
import { makeAnimal } from './testFixtures';

function lociFrom(genotype: string, species: string): Record<string, string> {
  const loci: Record<string, string> = {};
  for (const pair of parseGenotypeString(genotype, species)) {
    loci[pair.locus] = `${pair.allele1}${pair.allele2}`;
  }
  return loci;
}

function classify(species: string, genotype: string, sex?: BiologicalSex): string {
  const spec = getGeneticsSpecForSpecies(species);
  if (!spec) throw new Error(`No genetics spec for ${species}`);
  return spec.classifyPhenotype(lociFrom(genotype, species), sex);
}

function herd(...animals: ReturnType<typeof makeAnimal>[]) {
  return new Map(animals.map((a) => [a.id, a] as const));
}

describe('species variety classification', () => {
  it.each([
    ['__ __ __ __ __ __ EnEn', 'Charlie Chestnut Agouti'],
    ['__ __ __ __ __ __ Enen', 'Broken Chestnut Agouti'],
    ['__ __ chch __ __ __ enen', 'Black Himalayan / Californian Pointed'],
    ['__ bb chch __ __ __ enen', 'Chocolate Himalayan / Pointed White'],
    ['__ __ chch dd __ __ enen', 'Blue Himalayan / Pointed White'],
    ['__ __ chl_ __ __ __ enen', 'Sable Chinchilla'],
    ['at_ __ chl_ __ __ __ enen', 'Sable Marten'],
    ['__ __ chl_ __ ee __ enen', 'Sable Point'],
    ['__ __ __ __ ejej __ enen', 'Harlequin'],
    ['__ __ __ __ ejej __ Enen', 'Broken Tricolor'],
    ['__ __ __ __ ee ww enen', 'New Zealand Red (Wide-Band ww)'],
    ['__ __ __ __ ee __ enen', 'Red / Orange (Wide-Band Unverified)'],
  ])('classifies a rabbit genotype %s as "%s"', (genotype, expected) => {
    expect(classify('Rabbit', genotype)).toBe(expected);
  });

  it.each([
    ['aa __ __ __ ee __ enen', 'Black Tortoise'],
    ['aa bb __ __ ee __ enen', 'Chocolate Tortoise'],
    ['aa __ __ dd ee __ enen', 'Blue Tortoise'],
    ['aa bb __ dd ee __ enen', 'Lilac Tortoise'],
    ['__ __ __ dd ee __ enen', 'Fawn / Cream'],
    ['__ __ __ __ Es_ __ enen', 'Gold-Tipped Steel'],
    ['__ __ chd_ __ Es_ __ enen', 'Silver-Tipped Steel'],
    ['__ __ __ dd Es_ __ enen', 'Blue Steel'],
    ['aa __ chd_ __ __ __ enen', 'Black Self Chinchilla'],
    ['__ __ chd_ __ __ __ enen', 'Chinchilla'],
    ['at_ __ chd_ __ __ __ enen', 'Black Silver Marten'],
    ['aa bb __ dd __ __ enen', 'Lilac'],
    ['aa __ __ dd __ __ enen', 'Blue'],
    ['__ bb __ dd __ __ enen', 'Lynx'],
    ['__ bb __ __ __ __ enen', 'Chocolate Agouti'],
    ['__ __ __ dd __ __ enen', 'Opal'],
  ])('keeps the rabbit self/marten/agouti split for %s as "%s"', (genotype, expected) => {
    expect(classify('Rabbit', genotype)).toBe(expected);
  });

  it.each([
    ['__ __ cs_ __ oY __ __ __', 'Male', 'Male Black Tabby Point'],
    ['__ __ cscs __ oo __ __ __', 'Female', 'Female Black Tabby Point'],
    ['__ __ cb_ __ oo __ __ __', 'Female', 'Female Black Tabby Sepia'],
    ['__ __ cbcs __ oo __ __ __', 'Female', 'Female Black Tabby Mink'],
    ['__ b1b1 __ __ oo __ __ __', 'Female', 'Female Cinnamon Tabby'],
    ['__ b1b1 __ dd __ __ __ __', 'Female', 'Female Fawn Tabby'],
    ['__ __ __ dd oo __ __ __', 'Female', 'Female Blue Tabby'],
    ['__ __ __ __ OY __ __ __', 'Male', 'Male Red / Orange Tabby'],
    ['__ __ __ dd Oo __ __ __', 'Female', 'Female Dilute Tortoiseshell'],
    ['__ __ __ __ OO Ws_ __ __', 'Female', 'Female Red / Orange Tabby & White'],
    ['aa __ __ __ oo __ I_ __', 'Female', 'Female Black'],
    ['__ __ __ __ oo Ws_ __ __', 'Female', 'Female Black Tabby & White Bicolor'],
  ])('names a cat %s (%s) as "%s"', (genotype, sex, expected) => {
    expect(classify('Cat', genotype, sex as BiologicalSex)).toBe(expected);
  });

  it.each([
    ['__ __ ee __ __ __ __ __ ii', 'Cream'],
    ['__ __ ee __ bb __ __ __ __', 'Red / Gold (Liver Nose)'],
    ['__ __ ee __ __ __ __ spsp __', 'Red / Gold Piebald'],
    ['__ KB_ __ __ __ __ __ __ __', 'Solid Black'],
    ['__ KB_ __ bb __ __ __ sisi __', 'Solid Chocolate / Liver (Irish Trim)'],
    ['aa __ __ __ __ __ __ __ __', 'Recessive Black'],
    ['atat __ __ __ __ __ __ __ __', 'Black & Tan Point'],
    ['awaw __ __ __ __ __ __ __ __', 'Black Wolf Sable / Agouti'],
    ['A_ __ __ __ __ MM spsp __', 'Double Merle Black & Tan Point Piebald'],
    ['__ __ E_ __ __ Mm __ __ __', 'Merle Fawn / Red Sable'],
  ])('names a dog %s as "%s" (recessive red is epistatic)', (genotype, expected) => {
    expect(classify('Dog', genotype)).toBe(expected);
  });

  it.each([
    ['__ __ ee __ __ __ __', 'Red / Tan Goat'],
    ['__ __ ED_ __ __ __ __', 'Dominant Black'],
    ['aa __ __ __ __ __ __', 'Recessive Solid Black'],
    ['AwtAb __ __ __ __ __ __', 'White / Buckskin Tan'],
    ['AbAs __ __ __ __ __ __', 'Codominant Badgerface + Swiss Markings'],
    ['Ab_ __ __ __ __ __ __', 'Badgerface (Black)'],
    ['As_ __ __ __ __ __ __', 'Swiss Marked / Sundgau (Black)'],
    ['At_ __ bb __ __ __ __', 'Chocolate / Brown & Tan'],
    ['__ __ __ __ Ms_ __ __', 'Wild Bezoar / Chamoisee (with Moonspots)'],
    ['__ __ __ __ __ Rn_ __', 'Wild Bezoar / Chamoisee (Roan)'],
  ])('merges the goat codominant agouti for %s into "%s"', (genotype, expected) => {
    expect(classify('Goat', genotype)).toBe(expected);
  });

  it.each([
    ['Sheep', '__ __ ED_ __', 'Dominant Black'],
    ['Sheep', 'Awt_ __ __ __', 'White / Tan Fleece'],
    ['Sheep', 'Ab_ __ bb __', 'Badgerface (Moorit Brown)'],
    ['Sheep', 'At_ __ __ ss', 'Mouflon / Black & Tan Piebald / Spotted'],
    ['Sheep', 'AaAa __ __ __', 'Solid Black'],
    ['Cattle', '__ __ RR SH_', 'Roan-White Whiteface'],
    ['Cattle', '__ __ Rr __', 'Wild Red/Brown Roan'],
    ['Cattle', 'ee __ rr SH_', 'Red Whiteface'],
    ['Cattle', 'E_ dd rr SB_', 'Wild Red/Brown Belted'],
    ['Cattle', 'E_ rr ss', 'Wild Red/Brown Spotted'],
  ])('names a %s genotype %s as "%s"', (species, genotype, expected) => {
    expect(classify(species, genotype)).toBe(expected);
  });
});

describe('variety presets', () => {
  it('lists the presets a species offers and none for a species with no spec', () => {
    const rabbit = getSpeciesVarietyPresets('Rabbit').map((p) => p.variety);
    expect(rabbit).toContain('New Zealand Red');
    expect(rabbit.length).toBeGreaterThan(3);
    expect(getSpeciesVarietyPresets('Dragon')).toEqual([]);
  });

  it('keeps a conservative preset open until the breeder confirms the uncertain locus', () => {
    const preset = getSpeciesVarietyPresets('Rabbit').find((p) => p.variety === 'New Zealand Red');
    if (!preset) throw new Error('New Zealand Red preset missing');

    expect(buildPresetGenotypeWithConfirmations(preset, [], 'Rabbit')).toBe('A_ B_ C_ D_ ee __');
    expect(buildPresetGenotypeWithConfirmations(preset, ['W'], 'Rabbit')).toBe('A_ B_ C_ D_ ee ww');
    // A confirmation for a locus the preset does not offer changes nothing.
    expect(buildPresetGenotypeWithConfirmations(preset, ['A'], 'Rabbit')).toBe('A_ B_ C_ D_ ee __');
  });

  it('returns the preset unchanged for a species with no spec', () => {
    const preset = getSpeciesVarietyPresets('Rabbit').find((p) => p.variety === 'New Zealand Red');
    if (!preset) throw new Error('New Zealand Red preset missing');

    expect(buildPresetGenotypeWithConfirmations(preset, ['W'], 'Dragon')).toBe(
      preset.conservativeGenotype
    );
  });
});

describe('hidden-allele inference refuses contradictions', () => {
  it('fills a queen X-linked slot from a sire who must have passed it', () => {
    const sire = makeAnimal('sireO', { species: 'Cat', sex: 'Male', genotypeRaw: 'OY' });
    const queen = makeAnimal('queen', {
      species: 'Cat',
      sex: 'Female',
      genotypeRaw: 'o_',
      sireId: 'sireO',
    });

    const result = inferHiddenAlleles(queen, herd(sire, queen), [sire, queen], 'Cat');

    expect(result.formatted).toBe('Oo');
    expect(result.notes).toHaveLength(1);
    expect(result.notes[0]).toMatchObject({ locus: 'O', before: 'o_', after: 'Oo' });
    expect(result.notes[0].reason).toContain("must pass 'O' to female offspring");
    expect(result.conflicts).toEqual([]);
  });

  it('flags a queen whose recorded pair cannot come from her sire', () => {
    const sire = makeAnimal('sireO', { species: 'Cat', sex: 'Male', genotypeRaw: 'OY' });
    const queen = makeAnimal('queen', {
      species: 'Cat',
      sex: 'Female',
      genotypeRaw: 'oo',
      sireId: 'sireO',
    });

    const result = inferHiddenAlleles(queen, herd(sire, queen), [sire, queen], 'Cat');

    expect(result.conflicts).toHaveLength(1);
    expect(result.conflicts[0]).toContain('Red / Orange (X-Linked)');
    expect(result.conflicts[0]).toContain("conflicting with female Animal queen's recorded oo");
  });

  it('proves a queen allele from the son who expresses it', () => {
    const queen = makeAnimal('queen', { species: 'Cat', sex: 'Female', genotypeRaw: 'O_' });
    const son = makeAnimal('son', { species: 'Cat', sex: 'Male', genotypeRaw: 'oY', damId: 'queen' });

    const result = inferHiddenAlleles(queen, herd(queen, son), [queen, son], 'Cat');

    expect(result.formatted).toBe('Oo');
    expect(result.notes[0].reason).toContain("proving Dam Animal queen carries 'o'");
  });

  it('flags a son whose X allele the dam cannot carry', () => {
    const queen = makeAnimal('queen', { species: 'Cat', sex: 'Female', genotypeRaw: 'OO' });
    const son = makeAnimal('son', { species: 'Cat', sex: 'Male', genotypeRaw: 'oY', damId: 'queen' });

    const result = inferHiddenAlleles(queen, herd(queen, son), [queen, son], 'Cat');

    expect(result.conflicts[0]).toContain('impossible if Dam Animal queen is OO');
  });

  it('flags a tom whose X allele contradicts a homozygous dam', () => {
    const dam = makeAnimal('damO', { species: 'Cat', sex: 'Female', genotypeRaw: 'OO' });
    const tom = makeAnimal('tom', { species: 'Cat', sex: 'Male', genotypeRaw: 'oY', damId: 'damO' });

    const result = inferHiddenAlleles(tom, herd(dam, tom), [dam, tom], 'Cat');

    expect(result.conflicts[0]).toContain("conflicting with male Animal tom's recorded oY");
  });
});
