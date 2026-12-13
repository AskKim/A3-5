/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The rest of the allele-provenance answers a breeder reads — which parent a
 * half-filled locus came from, which allele an offspring proved, and what "uncommitted" means.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Behavioural suite for the arms of `analyzeAlleleProvenance` in `src/domain/geneticsEngine.ts`
 * that the IMP-524 suite left dark: the female X-linked "neither slot is the sire's X" arms, the
 * autosomal single-slot guarantees (homozygous sire/dam/both, the one-parent-does-not-carry
 * wording), the homozygous-pair split, the heterozygous pair assignment in both directions, the
 * offspring-proof fallback, and the `includeInferred` uncommitted flag.
 *
 * Every expectation below was read from the real function first and then checked against the
 * species' inheritance rules — the source (`sire` / `dam` / `offspring` / `manual` / `unknown`)
 * plus the sentence the UI prints for it, never a private helper.
 */

import { describe, expect, it } from 'vitest';
import {
  analyzeAlleleProvenance,
  type AnnotatedAllele,
} from '../genetics/alleleInference';

import { makeAnimal } from './testFixtures';

type Spec = Parameters<typeof makeAnimal>[1];

function provenance(
  subjectSpec: Spec,
  sireSpec: Spec | null,
  damSpec: Spec | null,
  kits: Spec[] = [],
  options?: { includeInferred?: boolean },
  species = 'Rabbit'
) {
  const subject = makeAnimal('subject', { species, ...subjectSpec });
  const sire = sireSpec ? makeAnimal('sire', { species, ...sireSpec }) : null;
  const dam = damSpec ? makeAnimal('dam', { species, ...damSpec }) : null;
  const litter = kits.map((kit, i) =>
    makeAnimal(`kit${i}`, { species, sireId: subject.sex === 'Male' ? subject.id : undefined, damId: subject.sex === 'Male' ? undefined : subject.id, ...kit })
  );
  const all = [subject, ...(sire ? [sire] : []), ...(dam ? [dam] : []), ...litter];
  const herd = new Map(all.map((animal) => [animal.id, animal] as const));
  return analyzeAlleleProvenance(subject, herd, all, species, options);
}

function pairAt(result: ReturnType<typeof provenance>, locus: string) {
  const row = result.loci.find((l) => l.locus === locus);
  if (!row) throw new Error(`No provenance row for ${locus}`);
  return row;
}

function sourcePair(result: ReturnType<typeof provenance>, locus: string): string {
  const row = pairAt(result, locus);
  return `${row.allele1.source}/${row.allele2.source}`;
}

function allele(result: ReturnType<typeof provenance>, locus: string, slot: 1 | 2): AnnotatedAllele {
  const row = pairAt(result, locus);
  return slot === 1 ? row.allele1 : row.allele2;
}

describe('autosomal single-slot provenance', () => {
  it('credits a lone allele to a homozygous sire', () => {
    const result = provenance({ genotypeRaw: 'B_', sireId: 'sire' }, { genotypeRaw: 'BB' }, null);

    expect(sourcePair(result, 'B')).toBe('sire/unknown');
    expect(allele(result, 'B', 1).detail).toContain('Inherited from homozygous Sire');
    expect(result.counts.sire).toBe(1);
    expect(result.hasAnyProvenance).toBe(true);
  });

  it('credits a lone allele to a homozygous dam', () => {
    const result = provenance({ genotypeRaw: 'B_', damId: 'dam' }, null, { genotypeRaw: 'BB' });

    expect(sourcePair(result, 'B')).toBe('dam/unknown');
    expect(allele(result, 'B', 1).detail).toContain('Inherited from homozygous Dam');
  });

  it('names both homozygous parents when either could pass the allele', () => {
    const result = provenance(
      { genotypeRaw: 'B_', sireId: 'sire', damId: 'dam' },
      { genotypeRaw: 'BB' },
      { genotypeRaw: 'BB' }
    );

    expect(allele(result, 'B', 1).source).toBe('sire');
    expect(allele(result, 'B', 1).detail).toContain('& Dam');
  });

  it('says the other parent does not carry an allele only one parent has', () => {
    const fromSire = provenance(
      { genotypeRaw: 'b_', sireId: 'sire', damId: 'dam' },
      { genotypeRaw: 'Bb' },
      { genotypeRaw: 'BB' }
    );
    expect(allele(fromSire, 'B', 1).detail).toContain('Sire (Animal sire); Dam (Animal dam) does not carry');

    const fromDam = provenance(
      { genotypeRaw: 'b_', sireId: 'sire', damId: 'dam' },
      { genotypeRaw: 'BB' },
      { genotypeRaw: 'Bb' }
    );
    expect(allele(fromDam, 'B', 1).detail).toContain('Dam (Animal dam); Sire (Animal sire) does not carry');
  });

  it('proves a recessive allele from a homozygous offspring', () => {
    const result = provenance({ genotypeRaw: 'b_' }, null, null, [{ genotypeRaw: 'bb' }]);

    expect(allele(result, 'B', 1).source).toBe('offspring');
    expect(allele(result, 'B', 1).detail).toContain('kit0 (bb)');
  });
});

describe('autosomal pair provenance', () => {
  it('splits a homozygous pair between the parents who both carry it', () => {
    const result = provenance(
      { genotypeRaw: 'bb', sireId: 'sire', damId: 'dam' },
      { genotypeRaw: 'Bb' },
      { genotypeRaw: 'Bb' }
    );

    expect(sourcePair(result, 'B')).toBe('sire/dam');
    expect(result.counts).toMatchObject({ sire: 1, dam: 1, manual: 0, unknown: 0 });
  });

  it('credits the only parent that can carry a homozygous pair', () => {
    const sireOnly = provenance(
      { genotypeRaw: 'bb', sireId: 'sire', damId: 'dam' },
      { genotypeRaw: 'Bb' },
      { genotypeRaw: 'B_' }
    );
    expect(allele(sireOnly, 'B', 1).source).toBe('sire');
    expect(allele(sireOnly, 'B', 2).source).toBe('manual');

    const damOnly = provenance(
      { genotypeRaw: 'bb', sireId: 'sire', damId: 'dam' },
      { genotypeRaw: 'B_' },
      { genotypeRaw: 'Bb' }
    );
    expect(allele(damOnly, 'B', 1).source).toBe('dam');
    expect(allele(damOnly, 'B', 2).source).toBe('manual');
  });

  it('assigns each heterozygous allele to the parent that can supply it, both ways round', () => {
    const sireDominant = provenance(
      { genotypeRaw: 'Bb', sireId: 'sire', damId: 'dam' },
      { genotypeRaw: 'BB' },
      { genotypeRaw: 'bb' }
    );
    expect(allele(sireDominant, 'B', 1).source).toBe('sire');
    expect(allele(sireDominant, 'B', 2).source).toBe('dam');

    const damDominant = provenance(
      { genotypeRaw: 'Bb', sireId: 'sire', damId: 'dam' },
      { genotypeRaw: 'bb' },
      { genotypeRaw: 'BB' }
    );
    expect(allele(damDominant, 'B', 1).source).toBe('dam');
    expect(allele(damDominant, 'B', 2).source).toBe('sire');
  });

  it('assigns through an unknown slot on the other parent', () => {
    const result = provenance(
      { genotypeRaw: 'Bb', sireId: 'sire', damId: 'dam' },
      { genotypeRaw: 'BB' },
      { genotypeRaw: 'B_' }
    );

    expect(sourcePair(result, 'B')).toBe('sire/dam');
  });

  it('uses a single recorded parent to place one half of a heterozygous pair', () => {
    const fromSire = provenance(
      { genotypeRaw: 'Bb', sireId: 'sire' },
      { genotypeRaw: 'bb' },
      null
    );
    expect(allele(fromSire, 'B', 1).source).toBe('manual');
    expect(allele(fromSire, 'B', 2).source).toBe('sire');
    expect(allele(fromSire, 'B', 2).detail).toBe('Inherited from Sire (Animal sire)');

    const fromDam = provenance(
      { genotypeRaw: 'Bb', damId: 'dam' },
      null,
      { genotypeRaw: 'bb' }
    );
    expect(allele(fromDam, 'B', 1).source).toBe('manual');
    expect(allele(fromDam, 'B', 2).source).toBe('dam');
    expect(allele(fromDam, 'B', 2).detail).toBe('Inherited from Dam (Animal dam)');
  });

  it('falls back to an offspring proof for a heterozygous allele no parent explains', () => {
    const result = provenance({ genotypeRaw: 'Bb' }, null, null, [{ genotypeRaw: 'bb' }]);

    expect(allele(result, 'B', 1).source).toBe('manual');
    expect(allele(result, 'B', 2).source).toBe('offspring');
    expect(allele(result, 'B', 2).detail).toContain('(bb)');
  });
});

describe('X-linked female provenance', () => {
  it('credits the sire X when it is the first slot, and the dam for the other', () => {
    const result = provenance(
      { sex: 'Female', genotypeRaw: 'Oo', sireId: 'sire', damId: 'dam' },
      { sex: 'Male', genotypeRaw: 'OY' },
      { sex: 'Female', genotypeRaw: 'Oo' },
      [],
      undefined,
      'Cat'
    );

    expect(allele(result, 'O', 1).source).toBe('sire');
    expect(allele(result, 'O', 1).detail).toContain("X-linked 'O' inherited from Sire");
    expect(allele(result, 'O', 2).source).toBe('dam');
  });

  it('credits a dam homozygous for the first allele even when the sire has no X on record', () => {
    const result = provenance(
      { sex: 'Female', genotypeRaw: 'Oo', damId: 'dam' },
      null,
      { sex: 'Female', genotypeRaw: 'OO' },
      [],
      undefined,
      'Cat'
    );

    expect(allele(result, 'O', 1).source).toBe('dam');
    expect(allele(result, 'O', 1).detail).toContain('is homozygous OO and passes');
  });

  it('credits a dam homozygous for the second allele', () => {
    const result = provenance(
      { sex: 'Female', genotypeRaw: 'Oo', damId: 'dam' },
      null,
      { sex: 'Female', genotypeRaw: 'oo' },
      [],
      undefined,
      'Cat'
    );

    expect(allele(result, 'O', 2).source).toBe('dam');
    expect(allele(result, 'O', 2).detail).toContain('is homozygous oo and passes');
  });

  it('proves the other slot from a son when the dam cannot explain it', () => {
    const result = provenance(
      { sex: 'Female', genotypeRaw: 'Oo', damId: 'dam' },
      null,
      { sex: 'Female', genotypeRaw: 'OO' },
      [{ sex: 'Male', genotypeRaw: 'oY' }],
      undefined,
      'Cat'
    );

    expect(allele(result, 'O', 1).source).toBe('dam');
    expect(allele(result, 'O', 2).source).toBe('offspring');
    expect(allele(result, 'O', 2).detail).toContain('Inferred from son Animal kit0');
  });

  it('leaves an unexplained X-linked allele manual rather than guessing', () => {
    const result = provenance(
      { sex: 'Female', genotypeRaw: 'oo', damId: 'dam' },
      null,
      { sex: 'Female', genotypeRaw: 'OO' },
      [{ sex: 'Male', genotypeRaw: 'oY' }],
      undefined,
      'Cat'
    );

    expect(sourcePair(result, 'O')).toBe('manual/manual');
    expect(result.counts.offspring).toBe(0);
  });
});

describe('X-linked male provenance', () => {
  it('marks a tom’s Y as the sire’s and his X as manual without a carrying dam', () => {
    const result = provenance(
      { sex: 'Male', genotypeRaw: 'OY', sireId: 'sire' },
      { sex: 'Male', genotypeRaw: 'oY' },
      null,
      [],
      undefined,
      'Cat'
    );

    expect(allele(result, 'O', 1).source).toBe('manual');
    expect(allele(result, 'O', 2).source).toBe('sire');
    expect(allele(result, 'O', 2).detail).toContain('Y chromosome inherited from Sire');
  });

  it('credits a tom’s X to a dam that carries it and his Y to the sire line', () => {
    const result = provenance(
      { sex: 'Male', genotypeRaw: 'oY', damId: 'dam' },
      null,
      { sex: 'Female', genotypeRaw: 'oo' },
      [],
      undefined,
      'Cat'
    );

    expect(allele(result, 'O', 1).source).toBe('dam');
    expect(allele(result, 'O', 2).source).toBe('sire');
    expect(allele(result, 'O', 2).detail).toBe('Y chromosome (inherited from Sire)');
  });
});

describe('includeInferred marks uncommitted alleles', () => {
  it('flags a son-proven X allele the recorded genotype did not have', () => {
    const result = provenance(
      { sex: 'Female', genotypeRaw: 'O_' },
      null,
      null,
      [{ sex: 'Male', genotypeRaw: 'oY' }],
      { includeInferred: true },
      'Cat'
    );

    expect(allele(result, 'O', 1).source).toBe('manual');
    expect(allele(result, 'O', 2).source).toBe('offspring');
    expect(allele(result, 'O', 2).isInferredUncommitted).toBe(true);
  });

  it('flags a sire-filled X allele as uncommitted', () => {
    const result = provenance(
      { sex: 'Female', genotypeRaw: 'O_', sireId: 'sire' },
      { sex: 'Male', genotypeRaw: 'oY' },
      null,
      [],
      { includeInferred: true },
      'Cat'
    );

    expect(allele(result, 'O', 2).source).toBe('sire');
    expect(allele(result, 'O', 2).isInferredUncommitted).toBe(true);
  });

  it('does not invent a homozygous dominant proof from an offspring', () => {
    const result = provenance(
      { genotypeRaw: 'B_' },
      null,
      null,
      [{ genotypeRaw: 'BB' }],
      { includeInferred: true }
    );

    expect(allele(result, 'B', 1).source).toBe('manual');
    expect(allele(result, 'B', 1).isInferredUncommitted).not.toBe(true);
  });

  it('keeps the recorded pair’s provenance when inference confirms it', () => {
    const result = provenance(
      { genotypeRaw: 'bb', sireId: 'sire', damId: 'dam' },
      { genotypeRaw: 'Bb' },
      { genotypeRaw: 'bb' },
      [],
      { includeInferred: true }
    );

    expect(sourcePair(result, 'B')).toBe('sire/dam');
    expect(allele(result, 'B', 1).isInferredUncommitted).not.toBe(true);
  });
});
