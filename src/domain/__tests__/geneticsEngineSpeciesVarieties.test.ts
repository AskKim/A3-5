/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The variety names for the species the app supports beyond rabbit, cat, dog,
 * goat, sheep and cattle — swine, alpaca, chinchilla and ferret — plus the rabbit colour arms that
 * were still unchecked (Smoke Pearl, Seal Sable, amber, wide-band Red and the blue chinchilla family).
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Behavioural suite for the `classifyPhenotype` arms of `src/domain/geneticsEngine.ts` that the
 * earlier taxonomy suite left dark. Every genotype is positional and parsed with
 * `parseGenotypeString`, then classified through the spec `getGeneticsSpecForSpecies` returns — so
 * the assertion is the variety sentence a breeder reads for that species.
 *
 * The expected strings were read from the real function first and checked against the published
 * locus rules: swine extension/white/belt/roan, alpaca extension/agouti with the grey+pinto tail,
 * chinchilla's two embryonic lethals, albino, the stacked modifier list and Standard Grey, ferret
 * albino/panda/blaze-silver-roan/mitts, and the rabbit Smoke Pearl, Seal Sable, amber, non-wide-band
 * Red and the blue chinchilla/marten/self trio.
 */

import { describe, expect, it } from 'vitest';
import { getGeneticsSpecForSpecies, parseGenotypeString } from '../geneticsEngine';

function classify(species: string, genotype: string): string {
  const spec = getGeneticsSpecForSpecies(species);
  if (!spec) throw new Error(`No genetics spec for ${species}`);
  const loci: Record<string, string> = {};
  for (const pair of parseGenotypeString(genotype, species)) {
    loci[pair.locus] = `${pair.allele1}${pair.allele2}`;
  }
  return spec.classifyPhenotype(loci);
}

describe('rabbit arms left untested', () => {
  it.each([
    ['aa __ chl_ dd __ __ enen', 'Smoke Pearl'],
    ['aa __ chlchl __ __ __ enen', 'Seal / Siamese Sable'],
    ['__ bb __ __ ee __ enen', 'Chocolate Orange / Amber'],
    ['__ __ __ __ ee Ww enen', 'Orange / Non-Wide-Band Red (W_)'],
  ])('names %s as "%s"', (genotype, expected) => {
    expect(classify('Rabbit', genotype)).toBe(expected);
  });

  it.each([
    ['aa __ chd_ dd __ __ enen', 'Blue Self Chinchilla'],
    ['at_ __ chd_ dd __ __ enen', 'Blue Silver Marten'],
    ['__ __ chd_ dd __ __ enen', 'Squirrel (Blue Chinchilla)'],
  ])('carries chinchilla through dilute for %s as "%s"', (genotype, expected) => {
    expect(classify('Rabbit', genotype)).toBe(expected);
  });

  it.each([
    ['aa __ __ __ __ __ enen', 'Black'],
    ['at_ bb __ __ __ __ enen', 'Chocolate Otter / Tan'],
  ])('returns the plain self/tan variety for %s as "%s"', (genotype, expected) => {
    expect(classify('Rabbit', genotype)).toBe(expected);
  });
});

describe('guinea pig varieties', () => {
  it.each([
    ['__ __ cr_ __ pp __ __', 'Himalayan / California Pointed'],
    ['__ __ __ ee pp __ __', 'Saffron / Gold (Pink-Eyed)'],
    ['__ __ cd_ ee __ __ __', 'Cream'],
    ['__ __ __ ep_ __ __ __', 'Tortoiseshell / Brindle'],
  ])('names the point/red genotype %s as "%s"', (genotype, expected) => {
    expect(classify('Guinea Pig', genotype)).toBe(expected);
  });

  it('names a pink-eyed self and a ticked agouti by their base colour', () => {
    expect(classify('Guinea Pig', 'aa bb __ __ pp __ __')).toBe('Self Beige');
    expect(classify('Guinea Pig', 'ar_ bb __ __ __ __ __')).toBe('Chocolate Solid Ticked Agouti');
  });

  it('puts the lethal-white warning in front of the grey roan coat', () => {
    expect(classify('Guinea Pig', '__ __ __ __ __ ss RnRn')).toBe(
      'Lethal White (RnRn) Black Agouti & White'
    );
  });
});

describe('swine varieties', () => {
  it.each([
    ['__ I_ __ __', 'Dominant White'],
    ['ee __ __ __', 'Red'],
    ['ep_ __ __ __', 'Black-Spotted Red'],
    ['E+_ __ __ __', 'Agouti / Wild Pattern'],
  ])('names the extension/white genotype %s as "%s"', (genotype, expected) => {
    expect(classify('Swine', genotype)).toBe(expected);
  });

  it('stacks the Hampshire belt and roan on a black pig', () => {
    expect(classify('Swine', 'ED_ __ Be_ Rn_')).toBe('Black Hampshire Belted Roan');
  });
});

describe('alpaca varieties', () => {
  it.each([
    ['ee __ __ __', 'White / Light Fawn'],
    ['__ aa __ __', 'True Black'],
    ['__ at_ __ __', 'Dark Brown / Bay Black'],
  ])('names the base genotype %s as "%s"', (genotype, expected) => {
    expect(classify('Alpaca', genotype)).toBe(expected);
  });

  it('appends the grey and pinto modifiers to the fawn base', () => {
    expect(classify('Alpaca', '__ A_ G_ ss')).toBe('Medium / Dark Fawn (Grey Pinto/Appaloosa)');
  });
});

describe('chinchilla varieties', () => {
  it('names both embryonic lethals instead of a colour', () => {
    expect(classify('Chinchilla', 'WhWh __ __ __ __ __ __')).toBe('Embryonic Lethal (WhWh)');
    expect(classify('Chinchilla', '__ TOTO __ __ __ __ __')).toBe('Embryonic Lethal (TOTO)');
  });

  it('names the albino and the stacked modifier list', () => {
    expect(classify('Chinchilla', '__ __ __ __ __ __ alal')).toBe('Pink-Eyed White / Albino');
    expect(classify('Chinchilla', 'Wh_ TO_ Bg_ vv ss ebeb Al_')).toBe(
      'White Velvet / TOV Beige Violet Sapphire Ebony'
    );
  });

  it('falls back to Standard Grey when no modifier is present', () => {
    expect(classify('Chinchilla', '__ __ __ __ __ __ __')).toBe('Standard Grey');
  });
});

describe('ferret varieties', () => {
  it.each([
    ['__ cc __ __ __ __', 'Albino (REW)'],
    ['__ __ Pa_ __ __ __', 'Sable (Panda)'],
    ['__ __ __ Bl_ Ro_ __', 'Sable (Blaze Silver / Roan)'],
    ['bb __ __ __ __ Mt_', 'Chocolate / Champagne (Mitts)'],
    ['__ __ __ __ __ __', 'Sable'],
  ])('names %s as "%s"', (genotype, expected) => {
    expect(classify('Ferret', genotype)).toBe(expected);
  });
});
