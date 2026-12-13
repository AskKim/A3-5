/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The last genetics answers a breeder reads — the remaining coat names, the
 * tentative X-linked percentage note, and the parent/offspring proofs that fill a half-recorded pair.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Behavioural suite for the `src/domain/geneticsEngine.ts` arms IMP-554 left dark: the rabbit Lilac
 * Himalayan and self-chocolate names, the dog brindle name, the cattle dun/palomino dilution, the
 * X-linked uncertainty note `simulatePairingGenetics` prints, `inferHiddenAlleles`' genotype-array
 * input and its skip/conflict arms, and `analyzeAlleleProvenance`'s parent-without-that-locus answer.
 *
 * Every expectation was read from the real exported function first; genotypes are built through
 * `setLocusInGenotypeString` so no species' positional locus order is guessed.
 */

import { describe, expect, it } from 'vitest';
import {
  getGeneticsSpecForSpecies,
  parseGenotypeString,
  setLocusInGenotypeString,
} from '../geneticsEngine';
import {
  analyzeAlleleProvenance,
  inferHiddenAlleles,
} from '../genetics/alleleInference';
import {
  simulatePairingGenetics,
} from '../genetics/pairingSimulation';

import { makeAnimal } from './testFixtures';

function build(species: string, pairs: Array<[string, string, string]>): string {
  return pairs.reduce(
    (raw, [locus, allele1, allele2]) => setLocusInGenotypeString(raw, locus, allele1, allele2, species),
    ''
  );
}

function classify(species: string, pairs: Array<[string, string, string]>): string {
  const raw = build(species, pairs);
  const spec = getGeneticsSpecForSpecies(species)!;
  const loci: Record<string, string> = {};
  for (const pair of parseGenotypeString(raw, species)) {
    loci[pair.locus] = `${pair.allele1}${pair.allele2}`;
  }
  return spec.classifyPhenotype(loci);
}

describe('the last coat names the classifiers owe a breeder', () => {
  it('names a chocolate dilute point rabbit “Lilac Himalayan / Pointed White”', () => {
    expect(classify('Rabbit', [['B', 'b', 'b'], ['C', 'ch', 'ch'], ['D', 'd', 'd']])).toBe(
      'Lilac Himalayan / Pointed White'
    );
  });

  it('names a black-based chocolate rabbit simply “Chocolate”', () => {
    expect(classify('Rabbit', [['A', 'a', 'a'], ['B', 'b', 'b']])).toBe('Chocolate');
  });

  it('names a brindle dog “Black Brindle”', () => {
    expect(classify('Dog', [['K', 'kbr', 'kbr']])).toBe('Black Brindle');
  });

  it('names a black dun calf “Dun”, and a red one “Yellow / Palomino”', () => {
    expect(classify('Cattle', [['E', 'ED', 'ED'], ['D', 'D', '_']])).toBe('Dun');
    expect(classify('Cattle', [['E', 'e', 'e'], ['D', 'D', '_']])).toBe('Yellow / Palomino');
  });
});

describe('simulatePairingGenetics — the tentative X-linked note', () => {
  it('says the sex-linked percentages are tentative when the queen’s X slot is unverified', () => {
    const sire = makeAnimal('sire', { species: 'Cat', sex: 'Male', genotypeRaw: '__ __ __ __ oY' });
    const dam = makeAnimal('dam', { species: 'Cat', sex: 'Female', genotypeRaw: '__ __ __ __ __' });

    const result = simulatePairingGenetics(sire, dam, 'Cat');

    expect(result.uncertainLociNotes).toContain(
      "Red / Orange (X-Linked) (O): Unverified X-linked slot ('_') leaves sex-linked percentages tentative."
    );
    expect(result.hasUnknownAlleles).toBe(true);
  });
});

describe('inferHiddenAlleles — array input, skips and conflicts', () => {
  it('reads a stored genotype array when the animal has no raw shorthand', () => {
    const subject = makeAnimal('subject', {
      species: 'Rabbit',
      genotype: [{ locus: 'B', allele1: 'B', allele2: 'b' }],
      genotypeRaw: '',
    });

    expect(inferHiddenAlleles(subject, new Map(), [], 'Rabbit').formatted).toBe('Bb');
  });

  it('skips a son whose X-linked locus was never recorded', () => {
    const queen = makeAnimal('queen', { species: 'Cat', sex: 'Female', genotypeRaw: '__ __ __ __ O_' });
    const son = makeAnimal('son', { species: 'Cat', sex: 'Male', genotypeRaw: '', damId: 'queen' });

    expect(inferHiddenAlleles(queen, new Map(), [queen, son], 'Cat').notes).toEqual([]);
  });

  it('skips a kit whose genotype says nothing about the locus being inferred', () => {
    const sire = makeAnimal('sire', { species: 'Rabbit', genotypeRaw: 'B_' });
    const kit = makeAnimal('kit', { species: 'Rabbit', genotypeRaw: 'aa', sireId: 'sire' });

    expect(inferHiddenAlleles(sire, new Map(), [sire, kit], 'Rabbit').notes).toEqual([]);
  });

  it('reports a homozygous recessive kit as impossible for a homozygous dominant parent', () => {
    const parent = makeAnimal('parent', { species: 'Rabbit', genotypeRaw: 'BB' });
    const kit = makeAnimal('kit', { species: 'Rabbit', genotypeRaw: 'bb', sireId: 'parent' });

    expect(inferHiddenAlleles(parent, new Map(), [parent, kit], 'Rabbit').conflicts).toEqual([
      'Black / Brown (B): Offspring Animal kit is bb, impossible if Animal parent is BB.',
    ]);
  });
});

describe('analyzeAlleleProvenance — the inferred-allele proofs', () => {
  function provenance(
    subject: ReturnType<typeof makeAnimal>,
    parents: Array<ReturnType<typeof makeAnimal>>,
    kits: Array<ReturnType<typeof makeAnimal>>
  ) {
    const all = [subject, ...parents, ...kits];
    const herd = new Map(all.map((animal) => [animal.id, animal] as const));
    return analyzeAlleleProvenance(subject, herd, all, 'Rabbit', { includeInferred: true }).loci.find(
      (locus) => locus.locus === 'B'
    );
  }

  it('credits each parent its own allele and flags only the inferred one as uncommitted', () => {
    const sire = makeAnimal('sire', { species: 'Rabbit', genotypeRaw: 'BB' });
    const dam = makeAnimal('dam', { species: 'Rabbit', genotypeRaw: 'B_' });
    const subject = makeAnimal('subject', {
      species: 'Rabbit',
      genotypeRaw: 'B_',
      sireId: 'sire',
      damId: 'dam',
    });
    const kit = makeAnimal('kit', { species: 'Rabbit', genotypeRaw: 'bb', sireId: 'subject' });

    const black = provenance(subject, [sire, dam], [kit]);

    expect(black?.allele1).toMatchObject({ allele: 'B', source: 'sire' });
    expect(black?.allele2).toMatchObject({ allele: 'b', isInferredUncommitted: true });
    expect(black?.allele2.isInferredUncommitted).toBe(true);
  });

  it('credits a homozygous dam the first allele in a fully recorded heterozygous pair', () => {
    const dam = makeAnimal('dam', { species: 'Rabbit', genotypeRaw: 'BB' });
    const subject = makeAnimal('subject', { species: 'Rabbit', genotypeRaw: 'Bb', damId: 'dam' });

    const black = provenance(subject, [dam], []);

    expect(black?.allele1).toMatchObject({
      allele: 'B',
      source: 'dam',
      detail: 'Inherited from Dam (Animal dam)',
    });
    expect(black?.allele2).toMatchObject({ allele: 'b', source: 'manual' });
  });

  it('credits a kit who proves the allele no parent explained', () => {
    const subject = makeAnimal('subject', { species: 'Rabbit', genotypeRaw: 'Bb' });
    const kit = makeAnimal('kit', { species: 'Rabbit', genotypeRaw: 'bb', sireId: 'subject' });

    const black = provenance(subject, [], [kit]);

    expect(black?.allele2).toMatchObject({
      allele: 'b',
      source: 'offspring',
      detail: 'Inferred from offspring Animal kit (bb)',
    });
  });
});

describe('analyzeAlleleProvenance — a parent who never had that locus recorded', () => {
  it('leaves the allele manual when the only recorded parent says nothing about it', () => {
    const subject = makeAnimal('subject', { species: 'Rabbit', genotypeRaw: 'B_', sireId: 'sire' });
    const sire = makeAnimal('sire', { species: 'Rabbit', genotypeRaw: '' });

    const result = analyzeAlleleProvenance(subject, new Map([[sire.id, sire]]), [sire, subject], 'Rabbit');
    const black = result.loci.find((locus) => locus.locus === 'B');

    expect(black?.allele1).toMatchObject({ allele: 'B', source: 'manual', detail: 'Manually recorded allele' });
    expect(black?.allele2).toMatchObject({ allele: '_', source: 'unknown' });
  });
});
