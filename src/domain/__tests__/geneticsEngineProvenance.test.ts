/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Where did each coat-colour allele come from? These tests read the engine's
 * answer the way the pedigree screen shows it: sire, dam, offspring, manual entry or unknown.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Behavioural suite for `analyzeAlleleProvenance`, `evaluateSingleGenotypeSandbox` and
 * `buildSandboxHypotheticalAnimal` in `src/domain/geneticsEngine.ts`. Every assertion is on the
 * public result — the annotated loci a user is shown and the counts behind them — never on the
 * private helper predicates that decide it.
 *
 * What each block pins:
 * - an allele only one parent could have passed is credited to that parent;
 * - a pair split cleanly between the two parents is split, not guessed;
 * - a genotype neither parent can explain stays "manual", and the result says no provenance exists;
 * - a locus with no recorded genotype, and a species with no genetics spec, degrade to empty/fallback;
 * - X-linked loci follow the chromosome: a tom's Y comes from the sire, his X from the dam, and a
 *   queen's second X can be proven by a son who carries it;
 * - an autosomal recessive is proven by a homozygous recessive offspring;
 * - the Coat Explorer sandbox says "insufficient loci" rather than inventing a variety, treats a
 *   male's X-linked pair as X/Y, names the hidden recessive a carrier carries, and falls back to a
 *   plain-text answer for a species with no spec.
 */

import { describe, expect, it } from 'vitest';
import {
  getGeneticsSpecForSpecies,
} from '../geneticsEngine';
import {
  analyzeAlleleProvenance,
} from '../genetics/alleleInference';
import {
  buildSandboxHypotheticalAnimal,
  evaluateSingleGenotypeSandbox,
  simulatePairingGenetics,
} from '../genetics/pairingSimulation';

import type { Animal } from '../models';
import { makeAnimal } from './testFixtures';

function herd(...animals: Animal[]): Map<string, Animal> {
  return new Map(animals.map((a) => [a.id, a] as const));
}

describe('analyzeAlleleProvenance — where a recorded allele came from', () => {
  it('credits a single known allele to the only parent that could pass it', () => {
    const sire = makeAnimal('sire', { genotypeRaw: 'BB', sex: 'Male' });
    const dam = makeAnimal('dam', { genotypeRaw: 'bb', sex: 'Female' });
    const subject = makeAnimal('subject', { genotypeRaw: 'B_', sireId: 'sire', damId: 'dam' });

    const result = analyzeAlleleProvenance(subject, herd(sire, dam), [sire, dam, subject]);

    expect(result.isCustomSpeciesFallback).toBe(false);
    expect(result.loci).toHaveLength(1);
    expect(result.loci[0].locus).toBe('B');
    expect(result.loci[0].allele1).toMatchObject({ allele: 'B', source: 'sire' });
    expect(result.loci[0].allele1.detail).toContain('homozygous Sire');
    expect(result.loci[0].allele2).toMatchObject({ allele: '_', source: 'unknown' });
    expect(result.counts).toEqual({ sire: 1, dam: 0, offspring: 0, manual: 0, unknown: 1 });
    expect(result.hasAnyProvenance).toBe(true);
  });

  it('credits the dam when only she carries the recorded allele', () => {
    const sire = makeAnimal('sire', { genotypeRaw: 'BB', sex: 'Male' });
    const dam = makeAnimal('dam', { genotypeRaw: 'bb', sex: 'Female' });
    const subject = makeAnimal('subject', { genotypeRaw: 'b_', sireId: 'sire', damId: 'dam' });

    const result = analyzeAlleleProvenance(subject, herd(sire, dam), [sire, dam, subject]);

    expect(result.loci[0].allele1).toMatchObject({ allele: 'b', source: 'dam' });
    expect(result.loci[0].allele1.detail).toContain('homozygous Dam');
    expect(result.counts.dam).toBe(1);
  });

  it('says both parents are homozygous when both could have passed the allele', () => {
    const sire = makeAnimal('sire', { genotypeRaw: 'BB', sex: 'Male' });
    const dam = makeAnimal('dam', { genotypeRaw: 'BB', sex: 'Female' });
    const subject = makeAnimal('subject', { genotypeRaw: 'B_', sireId: 'sire', damId: 'dam' });

    const result = analyzeAlleleProvenance(subject, herd(sire, dam), [sire, dam, subject]);

    expect(result.loci[0].allele1).toMatchObject({ allele: 'B', source: 'sire' });
    expect(result.loci[0].allele1.detail).toContain('& Dam');
  });

  it('splits a heterozygous pair between the two parents instead of guessing', () => {
    const sire = makeAnimal('sire', { genotypeRaw: 'BB', sex: 'Male' });
    const dam = makeAnimal('dam', { genotypeRaw: 'bb', sex: 'Female' });
    const subject = makeAnimal('subject', { genotypeRaw: 'Bb', sireId: 'sire', damId: 'dam' });

    const result = analyzeAlleleProvenance(subject, herd(sire, dam), [sire, dam, subject]);

    expect(result.loci[0].allele1).toMatchObject({ allele: 'B', source: 'sire' });
    expect(result.loci[0].allele2).toMatchObject({ allele: 'b', source: 'dam' });
    expect(result.counts).toMatchObject({ sire: 1, dam: 1, manual: 0, unknown: 0 });
  });

  it('leaves a genotype no parent can explain as manual, with no provenance claimed', () => {
    const sire = makeAnimal('sire', { genotypeRaw: 'bb', sex: 'Male' });
    const dam = makeAnimal('dam', { genotypeRaw: 'bb', sex: 'Female' });
    const subject = makeAnimal('subject', { genotypeRaw: 'Bb', sireId: 'sire', damId: 'dam' });

    const result = analyzeAlleleProvenance(subject, herd(sire, dam), [sire, dam, subject]);

    expect(result.loci[0].allele1).toMatchObject({ allele: 'B', source: 'manual' });
    expect(result.loci[0].allele2).toMatchObject({ allele: 'b', source: 'manual' });
    expect(result.hasAnyProvenance).toBe(false);
    expect(result.counts).toEqual({ sire: 0, dam: 0, offspring: 0, manual: 2, unknown: 0 });
  });

  it('proves a recessive allele from a homozygous recessive offspring', () => {
    const subject = makeAnimal('subject', { genotypeRaw: 'Bb', sex: 'Male' });
    const kid = makeAnimal('kid', { genotypeRaw: 'bb', sireId: 'subject', sex: 'Female' });

    const result = analyzeAlleleProvenance(subject, herd(subject, kid), [subject, kid]);

    expect(result.loci[0].allele1).toMatchObject({ allele: 'B', source: 'manual' });
    expect(result.loci[0].allele2).toMatchObject({ allele: 'b', source: 'offspring' });
    expect(result.loci[0].allele2.detail).toContain('kid');
    expect(result.counts.offspring).toBe(1);
  });

  it('returns an empty result for an animal with no recorded genotype', () => {
    const subject = makeAnimal('subject', { genotypeRaw: '' });

    const result = analyzeAlleleProvenance(subject, herd(subject), [subject]);

    expect(result.loci).toEqual([]);
    expect(result.hasAnyProvenance).toBe(false);
    expect(result.counts).toEqual({ sire: 0, dam: 0, offspring: 0, manual: 0, unknown: 0 });
  });

  it('falls back to the raw string for a species with no genetics spec', () => {
    const subject = makeAnimal('subject', { species: 'Dragon', genotypeRaw: '  Xy Zz  ' });

    const result = analyzeAlleleProvenance(subject, herd(subject), [subject]);

    expect(result.isCustomSpeciesFallback).toBe(true);
    expect(result.rawFallback).toBe('Xy Zz');
    expect(result.loci).toEqual([]);
  });

  it('follows the X chromosome: a tom inherits his X from the dam and his Y from the sire', () => {
    const sire = makeAnimal('sire', { species: 'Cat', genotypeRaw: 'oY', sex: 'Male' });
    const dam = makeAnimal('dam', { species: 'Cat', genotypeRaw: 'Oo', sex: 'Female' });
    const tom = makeAnimal('tom', {
      species: 'Cat',
      genotypeRaw: 'OY',
      sex: 'Male',
      sireId: 'sire',
      damId: 'dam',
    });

    const result = analyzeAlleleProvenance(tom, herd(sire, dam), [sire, dam, tom], 'Cat');

    const oLocus = result.loci.find((l) => l.locus === 'O');
    expect(oLocus?.allele1).toMatchObject({ allele: 'O', source: 'dam' });
    expect(oLocus?.allele2).toMatchObject({ allele: 'Y', source: 'sire' });
    expect(oLocus?.allele2.detail).toContain('Y chromosome');
  });

  it('gives a queen the sire X she shares with him and the dam X she must have got elsewhere', () => {
    const sire = makeAnimal('sire', { species: 'Cat', genotypeRaw: 'OY', sex: 'Male' });
    const dam = makeAnimal('dam', { species: 'Cat', genotypeRaw: 'Oo', sex: 'Female' });
    const queen = makeAnimal('queen', {
      species: 'Cat',
      genotypeRaw: 'Oo',
      sex: 'Female',
      sireId: 'sire',
      damId: 'dam',
    });

    const result = analyzeAlleleProvenance(queen, herd(sire, dam), [sire, dam, queen], 'Cat');

    const oLocus = result.loci.find((l) => l.locus === 'O');
    expect(oLocus?.allele1).toMatchObject({ allele: 'O', source: 'sire' });
    expect(oLocus?.allele1.detail).toContain('inherited from Sire');
    expect(oLocus?.allele2).toMatchObject({ allele: 'o', source: 'dam' });
  });

  it('proves a queen allele from the son who must have inherited it', () => {
    const queen = makeAnimal('queen', { species: 'Cat', genotypeRaw: 'Oo', sex: 'Female' });
    const son = makeAnimal('son', {
      species: 'Cat',
      genotypeRaw: 'OY',
      sex: 'Male',
      damId: 'queen',
    });

    const result = analyzeAlleleProvenance(queen, herd(queen, son), [queen, son], 'Cat');

    const oLocus = result.loci.find((l) => l.locus === 'O');
    expect(oLocus?.allele1).toMatchObject({ allele: 'O', source: 'offspring' });
    expect(oLocus?.allele1.detail).toContain('son');
    expect(oLocus?.allele2).toMatchObject({ allele: 'o', source: 'manual' });
    expect(result.counts.offspring).toBe(1);
  });
});

describe('simulatePairingGenetics — what a pairing can produce', () => {
  it('answers a species with no genetics spec with a side-by-side note, not a prediction', () => {
    const sire = makeAnimal('sire', { species: 'Dragon', genotypeRaw: 'Xx', sex: 'Male' });
    const dam = makeAnimal('dam', { species: 'Dragon', genotypeRaw: 'xx', sex: 'Female' });

    const result = simulatePairingGenetics(sire, dam);

    expect(result.isCustomSpeciesFallback).toBe(true);
    expect(result.speciesName).toBe('Dragon');
    expect(result.sireRaw).toBe('Xx');
    expect(result.damRaw).toBe('xx');
    expect(result.locusBreakdowns).toEqual([]);
    expect(result.predictedPhenotypes).toEqual([]);
    expect(result.hasUnknownAlleles).toBe(false);
  });

  it('names the parent a locus is missing from instead of silently dropping it', () => {
    const sire = makeAnimal('sire', { genotypeRaw: 'Bb Dd', sex: 'Male' });
    const dam = makeAnimal('dam', { genotypeRaw: 'Bb', sex: 'Female' });

    const result = simulatePairingGenetics(sire, dam);

    expect(result.locusBreakdowns.map((b) => b.locus)).toEqual(['B']);
    expect(result.hasUnknownAlleles).toBe(true);
    expect(result.uncertainLociNotes).toHaveLength(2); // missing-parent note + unrecorded core loci
    expect(result.uncertainLociNotes[0]).toContain('Recorded on Animal sire only');
    expect(result.uncertainLociNotes[0]).toContain('enter D on Animal dam to simulate this locus');
  });

  it('keeps an unverified slot tentative and marks the outcomes that depend on it', () => {
    const sire = makeAnimal('sire', { genotypeRaw: 'B_', sex: 'Male' });
    const dam = makeAnimal('dam', { genotypeRaw: 'Bb', sex: 'Female' });

    const result = simulatePairingGenetics(sire, dam);

    const bLocus = result.locusBreakdowns.find((b) => b.locus === 'B');
    expect(bLocus?.uncertaintyNote).toContain('Unverified slot');
    expect(bLocus?.outcomes.some((o) => o.hasUnknownCarrier)).toBe(true);
    expect(result.hasUnknownAlleles).toBe(true);
    expect(
      bLocus?.outcomes.every((o) => o.probabilityPercent > 0 && o.probabilityPercent <= 100)
    ).toBe(true);
  });
});

describe('evaluateSingleGenotypeSandbox — the coat explorer what-if', () => {
  it('refuses to name a variety when no allele is selected', () => {
    const result = evaluateSingleGenotypeSandbox('', 'Rabbit');

    expect(result.isCustomSpeciesFallback).toBe(false);
    expect(result.hasInsufficientLoci).toBe(true);
    expect(result.hasUnknownAlleles).toBe(true);
    expect(result.predictedVariety).toContain('Insufficient Loci');
    expect(result.recessiveCarriers).toEqual([]);
    expect(result.healthAlerts).toEqual([]);
    expect(result.unverifiedCoreLoci.length).toBeGreaterThan(0);
  });

  it('treats a male X-linked pair as X/Y and does not call him a carrier', () => {
    const result = evaluateSingleGenotypeSandbox('OY', 'Cat', 'Male');

    const oPair = result.pairs.find((p) => p.locus === 'O');
    expect(oPair).toMatchObject({ allele1: 'O', allele2: 'Y' });
    expect(result.recessiveCarriers.some((c) => c.locus === 'O')).toBe(false);
    expect(result.unverifiedCoreLoci).not.toContain('O');
  });

  it('names the hidden recessive a heterozygous animal carries', () => {
    const result = evaluateSingleGenotypeSandbox('Bb', 'Rabbit', 'Female');

    expect(result.recessiveCarriers).toContainEqual(
      expect.objectContaining({ locus: 'B', allele: 'b', pair: 'Bb' })
    );
    expect(result.hasInsufficientLoci).toBe(false);
  });

  it('answers a species with no spec in plain text instead of inventing loci', () => {
    const result = evaluateSingleGenotypeSandbox('Xx Yy', 'Dragon');

    expect(result.isCustomSpeciesFallback).toBe(true);
    expect(result.speciesName).toBe('Dragon');
    expect(result.normalizedGenotype).toBe('Xx Yy');
    expect(result.pairs).toEqual([]);
    expect(result.predictedVariety).toBe('');
  });

  it('builds a throwaway animal for a what-if cross without touching storage', () => {
    const animal = buildSandboxHypotheticalAnimal({
      id: 'what-if-1',
      name: 'What If Buck',
      speciesName: 'Rabbit',
      sex: 'Male',
      genotypeRaw: '  Bb  ',
    });

    expect(animal).toMatchObject({
      id: 'what-if-1',
      name: 'What If Buck',
      species: 'Rabbit',
      sex: 'Male',
      status: 'Active',
      archived: false,
      genotypeRaw: 'Bb',
      tattoo: '',
      cageLocation: '',
    });
    expect(animal.genotype).toEqual([{ locus: 'B', allele1: 'B', allele2: 'b' }]);
    expect(getGeneticsSpecForSpecies('Rabbit')?.displayName).toBe('Rabbit');
  });
});
