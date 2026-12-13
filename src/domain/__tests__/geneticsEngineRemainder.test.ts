/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The last unverified genetics answers a breeder can read — the shorthand a saved
 * genotype is written in, what a parent's own genotype proves about a half-filled pair, and the
 * lethal-white / deafness warnings the Coat Explorer shows before anyone breeds two animals.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Behavioural suite for the `src/domain/geneticsEngine.ts` arms the earlier genetics suites left dark:
 * `getGeneticsSpecForSpecies` without a name, `formatGenotypeArray`'s unknown-first slot,
 * `setLocusInGenotypeString`'s refusals (unknown species, unknown locus, an allele the locus does not
 * list, the male X/Y slot), the chinchilla and ferret lethal/health alerts in
 * `evaluateSingleGenotypeSandbox`, and `inferHiddenAlleles`' custom-species and X-linked arms.
 *
 * Every expectation was read from the real exported function before it was asserted; genotypes are
 * built with `setLocusInGenotypeString` so the suite never guesses a species' positional locus order.
 */

import { describe, expect, it } from 'vitest';
import {
  formatGenotypeArray,
  getGeneticsSpecForSpecies,
  setLocusInGenotypeString,
} from '../geneticsEngine';
import {
  analyzeAlleleProvenance,
  inferHiddenAlleles,
} from '../genetics/alleleInference';
import {
  evaluateSingleGenotypeSandbox,
} from '../genetics/pairingSimulation';

import { makeAnimal } from './testFixtures';

function build(species: string, pairs: Array<[string, string, string]>): string {
  return pairs.reduce(
    (raw, [locus, allele1, allele2]) => setLocusInGenotypeString(raw, locus, allele1, allele2, species),
    ''
  );
}

describe('the genetics spec lookup and shorthand formatter', () => {
  it('treats a missing or blank species name as the rabbit ruleset', () => {
    expect(getGeneticsSpecForSpecies()?.speciesKey).toBe('rabbit');
    expect(getGeneticsSpecForSpecies('  ')?.speciesKey).toBe('rabbit');
  });

  it('writes an unknown-first slot as `allele_`, and drops pairs with no allele at all', () => {
    expect(
      formatGenotypeArray([
        { locus: 'A', allele1: '_', allele2: 'b' },
        { locus: 'B', allele1: '', allele2: '' },
        { locus: 'C', allele1: 'ch', allele2: 'ch' },
      ])
    ).toBe('b_ chch');
    expect(formatGenotypeArray([])).toBe('');
  });

  it('leaves the stored shorthand alone for a species or a locus the engine does not know', () => {
    expect(setLocusInGenotypeString('A_ B_', 'B', 'b', 'b', 'Dragon')).toBe('A_ B_');
    expect(setLocusInGenotypeString('A_ B_', 'Z', 'b', 'b', 'Rabbit')).toBe('A_ B_');
  });

  it('keeps an allele the locus does not list instead of silently reordering it', () => {
    expect(setLocusInGenotypeString('A_ B_', 'B', 'Q', 'Z', 'Rabbit')).toBe('A_ QZ');
  });

  it('records a male cat X-linked allele against the Y slot', () => {
    expect(setLocusInGenotypeString('', 'O', 'O', '_', 'Cat', 'Male')).toBe('__ __ __ __ OY');
  });
});

describe('evaluateSingleGenotypeSandbox — lethal and health warnings', () => {
  it('flags a homozygous Wilson White chinchilla as an embryonic lethal', () => {
    const raw = build('Chinchilla', [['Wh', 'Wh', 'Wh']]);
    const result = evaluateSingleGenotypeSandbox(raw, 'Chinchilla');

    expect(result.healthAlerts).toEqual([
      expect.objectContaining({
        severity: 'danger',
        locus: 'Wh',
        title: 'Homozygous Wilson White Lethal Factor (WhWh)',
        detail: 'WhWh is an embryonic lethal combination in chinchillas.',
      }),
    ]);
  });

  it('flags a homozygous Black Velvet chinchilla as an embryonic lethal too', () => {
    const raw = build('Chinchilla', [['TO', 'TO', 'TO']]);
    const result = evaluateSingleGenotypeSandbox(raw, 'Chinchilla');

    expect(result.healthAlerts).toEqual([
      expect.objectContaining({
        severity: 'danger',
        locus: 'TO',
        title: 'Homozygous Black Velvet / TOV Lethal Factor (TOTO)',
      }),
    ]);
  });

  it('warns about the Waardenburg deafness marker for a blaze ferret', () => {
    const raw = build('Ferret', [['Bl', 'Bl', 'bl']]);
    const result = evaluateSingleGenotypeSandbox(raw, 'Ferret');

    expect(result.healthAlerts).toEqual([
      expect.objectContaining({
        severity: 'warning',
        title: 'Waardenburg Syndrome / Deafness Marker (Blaze / Panda)',
      }),
    ]);
  });

  it('says nothing about lethals for a chinchilla that carries neither factor', () => {
    const raw = build('Chinchilla', [['Wh', 'Wh', '_'], ['TO', 'TO', '_']]);
    expect(evaluateSingleGenotypeSandbox(raw, 'Chinchilla').healthAlerts).toEqual([]);
  });
});

describe('inferHiddenAlleles — what a parent proves', () => {
  const catX = (pair: [string, string]): string =>
    build('Cat', [['O', pair[0], pair[1]]]);

  it('returns the recorded shorthand unchanged for a species with no genetics spec', () => {
    const subject = makeAnimal('subject', { species: 'Dragon', genotypeRaw: 'A_' });
    const result = inferHiddenAlleles(subject, new Map(), [], 'Dragon');

    expect(result).toEqual({ updatedPairs: [], formatted: 'A_', notes: [], conflicts: [] });
  });

  it('reports a male whose recorded X contradicts a homozygous dam instead of overwriting it', () => {
    const dam = makeAnimal('dam', { species: 'Cat', sex: 'Female', genotypeRaw: catX(['O', 'O']) });
    const sire = makeAnimal('sire', { species: 'Cat', sex: 'Male', genotypeRaw: catX(['o', 'Y']) });
    const male = makeAnimal('male', {
      species: 'Cat',
      sex: 'Male',
      genotypeRaw: catX(['o', 'Y']),
      sireId: 'sire',
      damId: 'dam',
    });

    const result = inferHiddenAlleles(male, new Map([[dam.id, dam], [sire.id, sire]]), [sire, dam, male], 'Cat');

    expect(result.conflicts).toEqual([
      "Red / Orange (X-Linked) (O): Dam Animal dam is OO, conflicting with male Animal male's recorded oY.",
    ]);
  });

  it('fills a queen’s second X from the son who carries it, and explains why', () => {
    const queen = makeAnimal('queen', { species: 'Cat', sex: 'Female', genotypeRaw: catX(['O', '_']) });
    const son = makeAnimal('son', {
      species: 'Cat',
      sex: 'Male',
      genotypeRaw: catX(['o', 'Y']),
      damId: 'queen',
    });

    const result = inferHiddenAlleles(queen, new Map([[queen.id, queen]]), [queen, son], 'Cat');

    expect(result.formatted).toContain('Oo');
    expect(result.notes).toEqual([
      expect.objectContaining({
        locus: 'O',
        before: 'O_',
        after: 'Oo',
        reason: "Son Animal son expresses oY, proving Dam Animal queen carries 'o'.",
      }),
    ]);
  });

  it('fills a male’s empty X from a homozygous dam, since he can only get an X from her', () => {
    const dam = makeAnimal('dam', { species: 'Cat', sex: 'Female', genotypeRaw: '__ __ __ __ OO' });
    const sire = makeAnimal('sire', { species: 'Cat', sex: 'Male', genotypeRaw: '__ __ __ __ oY' });
    const male = makeAnimal('male', {
      species: 'Cat',
      sex: 'Male',
      genotypeRaw: '__ __ __ __ __',
      sireId: 'sire',
      damId: 'dam',
    });

    const result = inferHiddenAlleles(male, new Map([[dam.id, dam], [sire.id, sire]]), [sire, dam, male], 'Cat');

    expect(result.formatted).toContain('O_');
    expect(result.notes).toEqual([
      expect.objectContaining({
        locus: 'O',
        before: '__',
        after: 'O_',
        reason: "Dam (Animal dam) is homozygous OO and must pass 'O' to male offspring.",
      }),
    ]);
  });

  it('credits a homozygous dam’s X and the son who proves the other, in one locus', () => {
    const dam = makeAnimal('dam', { species: 'Cat', sex: 'Female', genotypeRaw: '__ __ __ __ OO' });
    const queen = makeAnimal('queen', {
      species: 'Cat',
      sex: 'Female',
      genotypeRaw: '__ __ __ __ Oo',
      damId: 'dam',
    });
    const son = makeAnimal('son', {
      species: 'Cat',
      sex: 'Male',
      genotypeRaw: '__ __ __ __ oY',
      damId: 'queen',
    });

    const result = analyzeAlleleProvenance(queen, new Map([[dam.id, dam]]), [dam, queen, son], 'Cat');
    const orange = result.loci.find((locus) => locus.locus === 'O');

    expect(orange?.allele1).toMatchObject({
      allele: 'O',
      source: 'dam',
      detail: "Dam (Animal dam) is homozygous OO and passes 'O'",
    });
    expect(orange?.allele2).toMatchObject({
      allele: 'o',
      source: 'offspring',
      detail: 'Inferred from son Animal son (oY)',
    });
  });

  it('credits the sire’s X to the opposite slot when a queen’s pair splits between parents', () => {
    const sire = makeAnimal('sire', { species: 'Cat', sex: 'Male', genotypeRaw: catX(['o', 'Y']) });
    const queen = makeAnimal('queen', {
      species: 'Cat',
      sex: 'Female',
      genotypeRaw: catX(['O', 'o']),
      sireId: 'sire',
    });

    const result = analyzeAlleleProvenance(queen, new Map([[sire.id, sire]]), [sire, queen], 'Cat');
    const orange = result.loci.find((locus) => locus.locus === 'O');

    expect(orange?.allele2).toMatchObject({
      allele: 'o',
      source: 'sire',
      detail: "X-linked 'o' inherited from Sire (Animal sire)",
    });
  });
});
