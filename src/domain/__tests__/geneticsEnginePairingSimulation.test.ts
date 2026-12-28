/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: What the Breeding Lab promises a pairing can throw — the odds per locus, the
 * unverified-slot warnings, the sex-split for the cat's X-linked red, and the lethal/health alerts.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Behavioural suite for `simulatePairingGenetics` in `src/domain/geneticsEngine.ts`: autosomal and
 * X-linked Punnett breakdowns, the unverified `_` handling (notes plus display labels), the
 * "recorded on one parent only" note, custom-species fallback, the empty case, and the
 * species-specific lethal/sensory alerts. Every expected percentage and sentence was read from the
 * real function and checked against the locus rules before being pinned here.
 */

import { describe, expect, it } from 'vitest';
import {
  evaluateSingleGenotypeSandbox,
  simulatePairingGenetics,
} from '../genetics/pairingSimulation';

import { makeAnimal } from './testFixtures';

function simulate(
  sireSpec: Parameters<typeof makeAnimal>[1],
  damSpec: Parameters<typeof makeAnimal>[1],
  species = 'Rabbit'
) {
  const sire = makeAnimal('sire', { species, ...sireSpec });
  const dam = makeAnimal('dam', { species, ...damSpec });
  return simulatePairingGenetics(sire, dam, species);
}

function locus(result: ReturnType<typeof simulate>, code: string) {
  const row = result.locusBreakdowns.find((b) => b.locus === code);
  if (!row) throw new Error(`No breakdown for ${code}`);
  return row;
}

describe('autosomal pairing probabilities', () => {
  it('splits a carrier cross 50/50 at the locus, with no false homozygotes', () => {
    const result = simulate({ genotypeRaw: 'B_' }, { genotypeRaw: 'bb' });

    const b = locus(result, 'B');
    expect(b.sirePair).toBe('B_');
    expect(b.damPair).toBe('bb');
    expect(b.outcomes.map((o) => [o.genotype, o.probabilityPercent])).toEqual([
      ['Bb', 50],
      ['b_', 50],
    ]);
    expect(b.outcomes[1].hasUnknownCarrier).toBe(true);
    expect(b.outcomes[1].displayLabel).toBe('b_ (known b; could be B carrier)');
  });

  it('warns that an unverified slot cannot confirm homozygosity', () => {
    const result = simulate({ genotypeRaw: 'B_' }, { genotypeRaw: 'bb' });

    expect(result.hasUnknownAlleles).toBe(true);
    expect(result.uncertainLociNotes[0]).toContain('carrier outcomes cannot confirm homozygosity');
    expect(locus(result, 'B').uncertaintyNote).toContain('dashed outcomes');
  });

  it('computes a fully known locus without a locus warning', () => {
    const result = simulate({ genotypeRaw: 'Bb' }, { genotypeRaw: 'Bb' });

    const b = locus(result, 'B');
    expect(b.outcomes.map((o) => [o.genotype, o.probabilityPercent])).toEqual([
      ['Bb', 50],
      ['BB', 25],
      ['bb', 25],
    ]);
    expect(b.uncertaintyNote).toBeUndefined();
    // The B locus itself is fully known, but unrecorded core loci keep the
    // overall variety prediction uncertain.
    expect(result.hasUnknownAlleles).toBe(true);
    expect(result.uncertainLociNotes.some((n) => n.includes('not recorded'))).toBe(true);
  });

  it('names the parent that has not had the locus entered instead of simulating it', () => {
    const result = simulate({ genotypeRaw: 'A_' }, { genotypeRaw: 'B_' });

    expect(result.locusBreakdowns).toEqual([]);
    expect(result.predictedPhenotypes).toEqual([]);
    expect(result.uncertainLociNotes).toEqual([
      'Agouti (A): Recorded on Animal sire only — enter A on Animal dam to simulate this locus.',
      'Black / Brown (B): Recorded on Animal dam only — enter B on Animal sire to simulate this locus.',
    ]);
  });
});

describe('X-linked pairing probabilities', () => {
  it('splits the red locus by sex and doubles the shared genotype', () => {
    const result = simulate(
      { sex: 'Male', genotypeRaw: 'OY' },
      { sex: 'Female', genotypeRaw: 'Oo' },
      'Cat'
    );

    const o = locus(result, 'O');
    expect(o.inheritanceMode).toBe('x_linked');
    expect(o.outcomes.map((row) => [row.genotype, row.probabilityPercent])).toEqual([
      ['OY', 25],
      ['oY', 25],
      ['OO', 25],
      ['Oo', 25],
    ]);
    expect(o.sexSplitOutcomes?.male.map((row) => [row.genotype, row.probabilityPercent])).toEqual([
      ['OY', 50],
      ['oY', 50],
    ]);
    expect(o.sexSplitOutcomes?.female.map((row) => [row.genotype, row.probabilityPercent])).toEqual([
      ['OO', 50],
      ['Oo', 50],
    ]);
    expect(o.uncertaintyNote).toBeUndefined();
  });

  it('keeps the sex-stratified answer for a pairing and labels the sexes it can produce', () => {
    const result = simulate(
      { sex: 'Male', genotypeRaw: 'OY' },
      { sex: 'Female', genotypeRaw: 'Oo' },
      'Cat'
    );

    expect(result.predictedPhenotypes.map((p) => [p.label, p.probabilityPercent])).toEqual([
      ['Female Red / Orange Tabby', 25],
      ['Female Tortoiseshell', 25],
      ['Male Red / Orange Tabby', 25],
      ['Male Black Tabby', 25],
    ]);
  });
});

describe('custom species and empty genotypes', () => {
  it('returns the raw side-by-side for a species with no genetics spec', () => {
    const result = simulate({ genotypeRaw: 'A_ B_' }, { genotypeRaw: 'A_ B_' }, 'Dragon');

    expect(result.isCustomSpeciesFallback).toBe(true);
    expect(result.locusBreakdowns).toEqual([]);
    expect(result.predictedPhenotypes).toEqual([]);
    expect(result.sireRaw).toBe('A_ B_');
  });

  it('returns an empty simulation when neither parent has a genotype', () => {
    const result = simulate({ genotype: [] }, { genotype: [] });

    expect(result.isCustomSpeciesFallback).toBe(false);
    expect(result.locusBreakdowns).toEqual([]);
    expect(result.predictedPhenotypes).toEqual([]);
    expect(result.hasUnknownAlleles).toBe(false);
  });
});

describe('health and lethal alerts', () => {
  it('flags a Charlie × Charlie pairing as a megacolon risk', () => {
    const result = simulate({ genotypeRaw: 'EnEn' }, { genotypeRaw: 'EnEn' });

    const alert = result.lethalOrHealthAlerts.find((a) => a.locus === 'En');
    expect(alert).toMatchObject({ severity: 'danger' });
    expect(alert?.title).toContain('Charlie / Megacolon Risk (100% EnEn)');
  });

  it('flags the guinea pig roan × roan lethal white risk', () => {
    const result = simulate({ genotypeRaw: 'RnRn' }, { genotypeRaw: 'RnRn' }, 'Guinea Pig');

    const alert = result.lethalOrHealthAlerts.find((a) => a.locus === 'Rn');
    expect(alert).toMatchObject({ severity: 'danger' });
    expect(alert?.title).toContain('Lethal White Risk (100% RnRn)');
  });

  it('warns about the dominant-white sensory screening without calling it lethal', () => {
    const result = simulate({ genotypeRaw: 'W_' }, { genotypeRaw: 'Ww' }, 'Cat');

    const alert = result.lethalOrHealthAlerts.find((a) => a.locus === 'W');
    expect(alert).toMatchObject({ severity: 'warning' });
    expect(alert?.title).toContain('Dominant White (W) Sensory Screening Note');
  });

  it('reports no alert for a pairing with no risk locus', () => {
    const result = simulate({ genotypeRaw: 'Bb' }, { genotypeRaw: 'Bb' });

    expect(result.lethalOrHealthAlerts).toEqual([]);
  });
});

describe('single-genotype sandbox health alerts', () => {
  it('flags a homozygous lethal-white guinea pig with the defects it faces', () => {
    const result = evaluateSingleGenotypeSandbox('RnRn', 'Guinea Pig');

    expect(result.healthAlerts).toEqual([
      expect.objectContaining({ severity: 'danger', locus: 'Rn', title: 'Homozygous Lethal White (RnRn)' }),
    ]);
    expect(result.healthAlerts[0].detail).toContain('congenital eye, ear, and dental defects');
  });

  it('flags a double merle dog and a dominant white cat at the severity each deserves', () => {
    const dog = evaluateSingleGenotypeSandbox('MM', 'Dog');
    expect(dog.healthAlerts[0]).toMatchObject({ severity: 'danger', locus: 'M' });
    expect(dog.healthAlerts[0].title).toContain('Deafness / Eye Risk');

    const cat = evaluateSingleGenotypeSandbox('W_', 'Cat');
    expect(cat.healthAlerts[0]).toMatchObject({ severity: 'warning', locus: 'W' });
    expect(cat.healthAlerts[0].detail).toContain('BAER testing recommended');
  });

  it('reports the carrier without inventing an alert when there is no risk', () => {
    const result = evaluateSingleGenotypeSandbox('Bb', 'Rabbit');

    expect(result.healthAlerts).toEqual([]);
    expect(result.recessiveCarriers.map((c) => c.allele)).toEqual(['b']);
  });

  it('leaves an unverified roan slot as unverified rather than lethal', () => {
    const result = evaluateSingleGenotypeSandbox('Rn_', 'Guinea Pig');

    expect(result.healthAlerts).toEqual([]);
    expect(result.unverifiedCoreLoci).toContain('Rn');
  });
});
