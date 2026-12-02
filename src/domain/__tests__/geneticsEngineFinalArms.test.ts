/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The last provenance answers — who gets credit when only one parent carries the
 * allele, when a kit proves it instead, and when the only offspring on record is a daughter.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Behavioural suite for the `src/domain/geneticsEngine.ts` provenance arms the earlier suites left dark:
 * the inferred (uncommitted) second allele credited to the parent who carries it or to the kit who
 * proves it, the “neither parent carries it” answer, and the female X-linked branches for a queen whose
 * only recorded offspring is a daughter and for a queen proven by a son.
 *
 * Every case below was exercised through `analyzeAlleleProvenance` before it was asserted; the
 * `includeInferred` flag is what makes the inferred allele visible, exactly as the editor asks for it.
 */

import { describe, expect, it } from 'vitest';
import { analyzeAlleleProvenance, setLocusInGenotypeString } from '../geneticsEngine';
import { makeAnimal } from './testFixtures';

type AnimalSpec = Parameters<typeof makeAnimal>[1];

function provenance(
  subject: AnimalSpec,
  parents: AnimalSpec[],
  kits: AnimalSpec[],
  species = 'Rabbit',
  includeInferred = true
) {
  const subjectAnimal = makeAnimal('subject', { species, ...subject });
  const parentAnimals = parents.map((spec, index) => makeAnimal(`parent${index}`, { species, ...spec }));
  const kitAnimals = kits.map((spec, index) =>
    makeAnimal(`kit${index}`, { species, damId: subjectAnimal.id, ...spec })
  );
  const all = [subjectAnimal, ...parentAnimals, ...kitAnimals];
  const herd = new Map(all.map((animal) => [animal.id, animal] as const));
  return analyzeAlleleProvenance(subjectAnimal, herd, all, species, { includeInferred });
}

describe('analyzeAlleleProvenance — the inferred allele', () => {
  it('credits the sire who carries it and the dam who passed it when a kit proves the pair', () => {
    const sire = { genotypeRaw: 'BB' };
    const dam = { genotypeRaw: 'B_' };
    const subject = { genotypeRaw: 'B_', sireId: 'parent0', damId: 'parent1' };
    const kit = { genotypeRaw: 'bb', sireId: 'subject', damId: undefined };

    const black = provenance(subject, [sire, dam], [kit]).loci.find((locus) => locus.locus === 'B');

    expect(black?.allele1).toMatchObject({ allele: 'B', source: 'sire' });
    expect(black?.allele2).toMatchObject({ allele: 'b', source: 'dam', isInferredUncommitted: true });
  });

  it('credits the dam with the first allele and the sire with the inferred second', () => {
    const sire = { genotypeRaw: 'B_' };
    const dam = { genotypeRaw: 'BB' };
    const subject = { genotypeRaw: 'B_', sireId: 'parent0', damId: 'parent1' };
    // A kit fathered by this animal proves the second allele it must carry.
    const kit = { genotypeRaw: 'bb', sireId: 'subject', damId: undefined };

    const black = provenance(subject, [sire, dam], [kit]).loci.find((locus) => locus.locus === 'B');

    expect(black?.allele1).toMatchObject({ allele: 'B', source: 'dam' });
    expect(black?.allele2).toMatchObject({ allele: 'b', source: 'sire', isInferredUncommitted: true });
  });

  it('credits the kit when neither parent carries the inferred allele', () => {
    const sire = { genotypeRaw: 'B_' };
    const dam = { genotypeRaw: 'B_' };
    const subject = { genotypeRaw: 'B_', sireId: 'parent0', damId: 'parent1' };
    const kit = { genotypeRaw: 'bb', sireId: 'subject', damId: undefined };

    const black = provenance(subject, [sire, dam], [kit]).loci.find((locus) => locus.locus === 'B');

    expect(black?.allele1).toMatchObject({ allele: 'B', source: 'manual' });
    expect(black?.allele2).toMatchObject({ allele: 'b', source: 'offspring', isInferredUncommitted: true });
  });
});

describe('analyzeAlleleProvenance — a queen’s X-linked alleles', () => {
  const queenO = (raw: string, extra: Record<string, unknown> = {}) => ({
    species: 'Cat' as const,
    sex: 'Female' as const,
    genotypeRaw: raw,
    ...extra,
  });

  it('leaves an unverified slot unknown when the only recorded offspring is a daughter', () => {
    const queen = queenO('__ __ __ __ O_');
    const daughter = { species: 'Cat', sex: 'Female' as const, genotypeRaw: '__ __ __ __ oY', damId: 'subject' };

    const orange = provenance(
      { ...queen },
      [],
      [daughter as never],
      'Cat'
    ).loci.find((locus) => locus.locus === 'O');

    expect(orange?.allele1).toMatchObject({ allele: 'O', source: 'manual' });
    expect(orange?.allele2).toMatchObject({ allele: '_', source: 'unknown' });
  });

  it('credits a son as proof of the queen’s second X', () => {
    const queen = queenO('__ __ __ __ O_');
    const son = { species: 'Cat', sex: 'Male' as const, genotypeRaw: '__ __ __ __ oY', damId: 'subject' };

    const orange = provenance({ ...queen }, [], [son as never], 'Cat').loci.find(
      (locus) => locus.locus === 'O'
    );

    expect(orange?.allele2).toMatchObject({
      allele: 'o',
      source: 'offspring',
      detail: 'Inferred from son Animal kit0 (oY)',
    });
  });

  it('credits a homozygous dam the X and the son the proof, in one locus', () => {
    const dam = { species: 'Cat', sex: 'Female' as const, genotypeRaw: '__ __ __ __ OO' };
    const queen = queenO('__ __ __ __ Oo', { damId: 'parent0' });
    const son = { species: 'Cat', sex: 'Male' as const, genotypeRaw: '__ __ __ __ oY', damId: 'subject' };

    const orange = provenance({ ...queen }, [dam as never], [son as never], 'Cat').loci.find(
      (locus) => locus.locus === 'O'
    );

    expect(orange?.allele1).toMatchObject({
      allele: 'O',
      source: 'dam',
      detail: "Dam (Animal parent0) is homozygous OO and passes 'O'",
    });
    expect(orange?.allele2).toMatchObject({ allele: 'o', source: 'offspring' });
  });
});

describe('setLocusInGenotypeString — the Y written first', () => {
  it('stores a male cat X-linked pair with Y in the second slot whatever order it arrives in', () => {
    expect(setLocusInGenotypeString('', 'O', 'Y', 'O', 'Cat', 'Female')).toBe('__ __ __ __ OY');
  });
});
