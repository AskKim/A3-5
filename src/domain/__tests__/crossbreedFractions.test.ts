/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Proves the crossbreed split and the three-generation pedigree window.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Unit coverage for `src/domain/crossbreedFractions.ts`. The rule under test is the owner's: an
 * outcross ancestor on the third generation is 1/8 and the animal is still a cross; one generation
 * further (1/16) has left the pedigree, so the animal registers as the breed again.
 */

import { describe, expect, it } from 'vitest';
import { Animal, type SpeciesProfile } from '../models';
import {
  crossbreedAnimalName,
  describeCrossbreed,
  evaluateCrossbreedPair,
  isOutsidePedigreeWindow,
  resolveCrossbreedBreedName,
  shareToFractionLabel,
} from '../crossbreedFractions';

function animal(id: string, breed: string, overrides: Partial<Animal> = {}): Animal {
  return {
    id,
    tattoo: id.toUpperCase(),
    name: `Animal ${id}`,
    species: 'Rabbit',
    breed,
    variety: 'Red',
    sex: 'Unknown',
    status: 'Active',
    birthDateIso: '2025-01-01',
    weightGrams: 4000,
    genotype: [],
    genotypeRaw: '',
    registrationNumber: '',
    grandChampionNumber: '',
    legsCount: 0,
    cageLocation: 'R-1',
    breederName: 'Breeder',
    ownerName: 'Owner',
    sireId: '',
    damId: '',
    notes: '',
    createdAt: '2026-01-15T12:00:00.000Z',
    updatedAt: '2026-01-15T12:00:00.000Z',
    ...overrides,
  };
}

/**
 * A New Zealand line with one Rex ancestor, bred back to New Zealand each generation:
 * `f1` is 1/2 Rex, `b1` is 1/4 Rex and `b2` is 1/8 Rex.
 */
function rexLine() {
  const animals: Animal[] = [
    animal('nzA', 'New Zealand'),
    animal('nzB', 'New Zealand'),
    animal('rex', 'Rex'),
    animal('q1', 'New Zealand', { sireId: 'nzA', damId: 'nzB' }),
    animal('f1', 'New Zealand x Rex', { sireId: 'q1', damId: 'rex' }),
    animal('nz1', 'New Zealand'),
    animal('b1', 'New Zealand', { sireId: 'f1', damId: 'nz1' }),
    animal('nz2', 'New Zealand'),
    animal('b2', 'New Zealand', { sireId: 'b1', damId: 'nz2' }),
  ];
  return animals;
}

describe('shareToFractionLabel', () => {
  it('returns an empty label for a whole animal', () => {
    expect(shareToFractionLabel(0)).toBe('');
    expect(shareToFractionLabel(1)).toBe('');
  });

  it('reduces a share to the smallest fraction', () => {
    expect(shareToFractionLabel(0.5)).toBe('1/2');
    expect(shareToFractionLabel(0.25)).toBe('1/4');
    expect(shareToFractionLabel(0.75)).toBe('3/4');
    expect(shareToFractionLabel(0.125)).toBe('1/8');
  });
});

describe('describeCrossbreed', () => {
  it('is not a cross when both parents are the same breed', () => {
    const animals = [
      animal('sire', 'New Zealand'),
      animal('dam', 'New Zealand'),
      animal('kid', 'New Zealand', { sireId: 'sire', damId: 'dam' }),
    ];
    const summary = describeCrossbreed(animals[2], animals);
    expect(summary.isCross).toBe(false);
    expect(summary.outcrossFraction).toBe('');
    expect(summary.registerAsBreed).toBe('New Zealand');
  });

  it('shows an F1 of two breeds as 1/2', () => {
    const animals = rexLine();
    const summary = describeCrossbreed(animals.find((a) => a.id === 'f1')!, animals);
    expect(summary.isCross).toBe(true);
    expect(summary.outcrossFraction).toBe('1/2');
    expect(summary.isInPedigreeWindow).toBe(true);
  });

  it('shows an F1 bred back to a pure parent as 1/4', () => {
    const animals = rexLine();
    const summary = describeCrossbreed(animals.find((a) => a.id === 'b1')!, animals);
    expect(summary.isCross).toBe(true);
    expect(summary.outcrossFraction).toBe('1/4');
    expect(summary.registerAsBreed).toBe('New Zealand');
  });

  it('keeps an F1 x F1 of the same two breeds at 1/2', () => {
    const animals = rexLine();
    const secondF1 = animal('f1b', 'New Zealand x Rex', { sireId: 'q1', damId: 'rex' });
    const kid = animal('kid', 'New Zealand', { sireId: 'f1', damId: 'f1b' });
    const all = [...animals, secondF1, kid];
    const summary = describeCrossbreed(kid, all);
    expect(summary.isCross).toBe(true);
    expect(summary.outcrossFraction).toBe('1/2');
  });

  it('registers the breed again once the outcross ancestor leaves the third generation', () => {
    const animals = rexLine();
    const pure = animal('nz3', 'New Zealand');
    // b2 is 1/8 Rex; bred to a pure New Zealand it is 1/16 Rex, one generation off the pedigree.
    const kid = animal('kid', 'New Zealand', { sireId: 'b2', damId: 'nz3' });
    const all = [...animals, pure, kid];
    const summary = describeCrossbreed(kid, all);
    expect(summary.outcrossFraction).toBe('');
    expect(summary.isCross).toBe(false);
    expect(summary.registerAsBreed).toBe('New Zealand');
    expect(isOutsidePedigreeWindow(kid, all)).toBe(true);
  });
});

describe('evaluateCrossbreedPair', () => {
  it('allows two 1/8 parents of the same outcross line and still calls it a cross', () => {
    const animals = rexLine();
    const b1b = animal('b1b', 'New Zealand', { sireId: 'f1', damId: 'nz1' });
    const b2b = animal('b2b', 'New Zealand', { sireId: 'b1b', damId: 'nz2' });
    const all = [...animals, b1b, b2b];
    const check = evaluateCrossbreedPair({
      animals: all,
      subjectBreed: 'New Zealand',
      sireId: 'b2',
      damId: 'b2b',
    });
    expect(check.allowed).toBe(true);
    expect(check.isCross).toBe(true);
    expect(check.outcrossFraction).toBe('1/8');
  });

  it('refuses a partial parent whose highest share is a different breed', () => {
    const animals = [
      animal('rexA', 'Rex'),
      animal('rexB', 'Rex'),
      animal('nzA', 'New Zealand'),
      animal('halfRex', 'Rex', { sireId: 'rexA', damId: 'nzA' }),
      animal('rex34', 'Rex', { sireId: 'halfRex', damId: 'rexB' }),
      animal('nzB', 'New Zealand'),
    ];
    const check = evaluateCrossbreedPair({
      animals,
      subjectBreed: 'New Zealand',
      sireId: 'rex34',
      damId: 'nzB',
    });
    expect(check.allowed).toBe(false);
    expect(check.reason).toContain('Rex');
  });

  it('refuses two parents that bring two different outside breeds', () => {
    const animals = [
      animal('rex', 'Rex'),
      animal('cal', 'Californian'),
      animal('nzA', 'New Zealand'),
      animal('nzB', 'New Zealand'),
      animal('f1rex', 'New Zealand', { sireId: 'nzA', damId: 'rex' }),
      animal('qrex', 'New Zealand', { sireId: 'f1rex', damId: 'nzB' }),
      animal('f1cal', 'New Zealand', { sireId: 'nzA', damId: 'cal' }),
      animal('qcal', 'New Zealand', { sireId: 'f1cal', damId: 'nzB' }),
      animal('nzC', 'New Zealand'),
    ];
    const check = evaluateCrossbreedPair({
      animals,
      subjectBreed: 'New Zealand',
      sireId: 'qrex',
      damId: 'qcal',
    });
    expect(check.allowed).toBe(false);
    expect(check.reason).toContain('outside breeds');
  });

  it('allows an empty pair', () => {
    const check = evaluateCrossbreedPair({
      animals: [animal('nz', 'New Zealand')],
      subjectBreed: 'New Zealand',
    });
    expect(check.allowed).toBe(true);
    expect(check.isCross).toBe(false);
  });

  it('allows a pure pair of the same breed', () => {
    const animals = [
      animal('sire', 'New Zealand'),
      animal('dam', 'New Zealand'),
    ];
    const check = evaluateCrossbreedPair({
      animals,
      subjectBreed: 'New Zealand',
      sireId: 'sire',
      damId: 'dam',
    });
    expect(check.allowed).toBe(true);
    expect(check.isCross).toBe(false);
    expect(check.outcrossFraction).toBe('');
  });
});

describe('unknown and looping pedigrees', () => {
  it('never invents an outcross from an unknown parent', () => {
    const kid = animal('kid', 'New Zealand', { sireId: 'ghost-sire' });
    const summary = describeCrossbreed(kid, [kid]);
    expect(summary.isCross).toBe(false);
    expect(summary.outcrossFraction).toBe('');
  });

  it('survives a pedigree cycle', () => {
    const a = animal('a', 'New Zealand', { sireId: 'b' });
    const b = animal('b', 'Rex', { sireId: 'a' });
    const summary = describeCrossbreed(a, [a, b]);
    expect(summary.parts.length).toBeGreaterThan(0);
    expect(Number.isFinite(summary.breedShare)).toBe(true);
  });
});

describe('resolveCrossbreedBreedName', () => {
  const crossProfile = (overrides: Record<string, unknown> = {}) =>
    ({
      name: 'Rabbit',
      crossbreed: {
        naming: 'cross-name',
        muttBreed: '',
        autoPromote: true,
        pedigreeDepth: 3,
        ...overrides,
      },
    }) as unknown as SpeciesProfile;

  const sire = animal('sire', 'New Zealand');
  const dam = animal('dam', 'Rex');
  const kid = animal('kid', 'New Zealand', { sireId: 'sire', damId: 'dam' });
  const herd = [sire, dam, kid];

  it('names a cross as A x B with cross-name naming', () => {
    expect(resolveCrossbreedBreedName(kid, herd, crossProfile())).toBe('New Zealand x Rex');
  });

  it('names a cross as the mutt breed with mutt naming', () => {
    expect(
      resolveCrossbreedBreedName(kid, herd, crossProfile({ naming: 'mutt-type', muttBreed: 'Mutt - Meat Type' }))
    ).toBe('Mutt - Meat Type');
  });

  it('keeps the own breed when the animal is not a cross', () => {
    const pure = animal('pure', 'New Zealand', { sireId: 'sire2', damId: 'dam2' });
    const herd2 = [animal('sire2', 'New Zealand'), animal('dam2', 'New Zealand'), pure];
    expect(resolveCrossbreedBreedName(pure, herd2, crossProfile())).toBe('New Zealand');
  });

  it('keeps the own breed when the outcross ancestor left the pedigree window', () => {
    const great = animal('great', 'Rex');
    const g1 = animal('g1', 'New Zealand', { sireId: 'great' });
    const g2 = animal('g2', 'New Zealand', { sireId: 'g1' });
    const g3 = animal('g3', 'New Zealand', { sireId: 'g2' });
    const g4 = animal('g4', 'New Zealand', { sireId: 'g3' });
    expect(resolveCrossbreedBreedName(g4, [great, g1, g2, g3, g4], crossProfile())).toBe(
      'New Zealand'
    );
  });

  it('applies the default cross-name naming when the profile has no setting', () => {
    expect(resolveCrossbreedBreedName(kid, herd, undefined)).toBe('New Zealand x Rex');
  });
});

describe('crossbreedAnimalName', () => {
  it('joins the two breed names with a cross', () => {
    expect(
      crossbreedAnimalName({
        breed: 'New Zealand',
        otherBreed: 'Rex',
        naming: 'cross-name',
        muttBreed: '',
      })
    ).toBe('New Zealand x Rex');
  });

  it('uses the mutt breed for mutt naming', () => {
    expect(
      crossbreedAnimalName({
        breed: 'New Zealand',
        otherBreed: 'Rex',
        naming: 'mutt-type',
        muttBreed: 'Mutt - Meat Type',
      })
    ).toBe('Mutt - Meat Type');
  });
});
