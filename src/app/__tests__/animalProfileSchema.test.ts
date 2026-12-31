/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The animal profile record's own rules: sex spellings, trimming and rounding,
 * genotype parsing, the validation errors and the two accepted archive shapes.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * `@app/animalProfileSchema` alone. The repository and CSV workflows exercise the serialise/parse
 * round trip; this suite pins the arms those callers leave: every sex alias, blank fallback species,
 * a bad birth date, the plain-array archive and the refusal for an unrecognised JSON shape.
 */

import { describe, expect, it } from 'vitest';
import { parseGenotypeString } from '../../domain/geneticsEngine';
import {
  ANIMAL_PROFILE_SCHEMA_VERSION,
  deserializeAnimalProfiles,
  normalizeAnimalProfileRecord,
  normalizeAnimalSex,
  serializeAnimalProfiles,
  validateAnimalProfile,
} from '../animalProfileSchema';

describe('normalizeAnimalSex', () => {
  it('accepts every male and female spelling and rejects anything else', () => {
    for (const male of ['m', 'male', 'buck', 'ram', 'bull', 'boar', 'stallion', 'rooster', 'sire', ' BUCK ']) {
      expect(normalizeAnimalSex(male)).toBe('Male');
    }
    for (const female of ['f', 'female', 'doe', 'ewe', 'cow', 'sow', 'mare', 'hen', 'dam', ' DOe ']) {
      expect(normalizeAnimalSex(female)).toBe('Female');
    }
    expect(normalizeAnimalSex('unknown')).toBe('Unknown');
    expect(normalizeAnimalSex(null)).toBe('Unknown');
    expect(normalizeAnimalSex(42)).toBe('Unknown');
  });
});

describe('normalizeAnimalProfileRecord', () => {
  it('trims text, drops a blank species to the fallback, and rounds weight and legs', () => {
    const record = normalizeAnimalProfileRecord(
      {
        id: '  a-1  ',
        name: '  Clover  ',
        tattoo: ' CL-1 ',
        species: '   ',
        sex: 'Male',
        status: 'Active',
        birthDateIso: ' 2025-04-12 ',
        weightGrams: 1200.6,
        legsCount: 2.4,
        cageLocation: ' Hutch B1 ',
        notes: ' Quiet ',
        archived: false,
        ownershipType: 'Owned',
        _rev: 3,
      },
      'Rabbit'
    );

    expect(record.id).toBe('a-1');
    expect(record.name).toBe('Clover');
    expect(record.tattoo).toBe('CL-1');
    expect(record.species).toBe('Rabbit');
    expect(record.sex).toBe('Male');
    expect(record.status).toBe('Active');
    expect(record.birthDateIso).toBe('2025-04-12');
    expect(record.weightGrams).toBe(1201);
    expect(record.legsCount).toBe(2);
    expect(record.cageLocation).toBe('Hutch B1');
    expect(record.notes).toBe('Quiet');
    expect(record.archived).toBe(false);
    expect(record.ownershipType).toBe('Owned');
    expect(record._rev).toBe(3);
  });

  it('turns a negative weight, a non-finite legs count and missing timestamps into safe defaults', () => {
    const record = normalizeAnimalProfileRecord({
      name: 'Hazel',
      weightGrams: -5,
      legsCount: Number.NaN,
    });

    expect(record.species).toBe('');
    expect(record.weightGrams).toBe(0);
    expect(record.legsCount).toBe(0);
    expect(record.createdAt).not.toBe('');
    expect(record.updatedAt).not.toBe('');
    expect(record).not.toHaveProperty('archived');
    expect(record).not.toHaveProperty('ownershipType');
    expect(record).not.toHaveProperty('_rev');
  });

  it('parses genotypeRaw only when no genotype array is already present', () => {
    const raw = 'aa B_ C_ Dd ee';
    const parsed = parseGenotypeString(raw, 'Rabbit');
    const fromRaw = normalizeAnimalProfileRecord({ name: 'Maple', species: 'Rabbit', genotypeRaw: ` ${raw} ` });
    expect(fromRaw.genotype).toEqual(parsed);
    expect(fromRaw.genotypeRaw).toBe(raw);

    const supplied = parseGenotypeString('AA BB CC DD ee', 'Rabbit');
    const fromArray = normalizeAnimalProfileRecord({
      name: 'Maple',
      species: 'Rabbit',
      genotype: supplied,
      genotypeRaw: raw,
    });
    expect(fromArray.genotype).toEqual(supplied);
  });
});

describe('validateAnimalProfile', () => {
  it('reports a missing name or tattoo, a blank fallback species and a bad birth date', () => {
    const result = validateAnimalProfile({ tattoo: '  ', birthDateIso: '2026-2-3' }, '');

    expect(result.ok).toBe(false);
    expect(result.errors).toEqual([
      'Animal profile requires at least a name or ID/tag/tattoo.',
      'Animal profile requires a species.',
      'Birth date must use YYYY-MM-DD format.',
    ]);
  });

  it('accepts a record with a name, species, date and weight', () => {
    const result = validateAnimalProfile({
      name: 'Clover',
      species: 'Rabbit',
      birthDateIso: '2026-02-03',
      weightGrams: 1588,
    });
    expect(result.ok).toBe(true);
    expect(result.errors).toEqual([]);
  });
});

describe('serializeAnimalProfiles and deserializeAnimalProfiles', () => {
  it('reads a plain array archive and skips entries that are not objects', () => {
    const json = JSON.stringify([
      { name: 'Bramble', species: 'Rabbit', sex: 'Male' },
      null,
      'not a record',
      { name: 'Clover', species: 'Rabbit', sex: 'Female', weightGrams: 1300 },
    ]);

    const profiles = deserializeAnimalProfiles(json);

    expect(profiles.map((profile) => profile.name)).toEqual(['Bramble', 'Clover']);
    expect(profiles[1].weightGrams).toBe(1300);
  });

  it('writes the current schema version and reads its envelope back', () => {
    const json = serializeAnimalProfiles([
      normalizeAnimalProfileRecord({ name: 'Willow', species: 'Rabbit' }),
    ]);
    const envelope = JSON.parse(json) as { format: string; schemaVersion: number };
    expect(envelope.format).toBe('pedigree-animal-profiles');
    expect(envelope.schemaVersion).toBe(ANIMAL_PROFILE_SCHEMA_VERSION);
    expect(deserializeAnimalProfiles(json).map((profile) => profile.name)).toEqual(['Willow']);
  });

  it('refuses an envelope for another format, a JSON scalar and malformed input', () => {
    expect(() =>
      deserializeAnimalProfiles(JSON.stringify({ format: 'something-else', profiles: [] }))
    ).toThrow('Unrecognized animal profile archive format');
    expect(() => deserializeAnimalProfiles(JSON.stringify(42))).toThrow(
      'Unrecognized animal profile archive format'
    );
    expect(() => deserializeAnimalProfiles('{not json')).toThrow(SyntaxError);
  });
});

describe('lossless animal profile round trip', () => {
  it('keeps every optional Animal field through serialize and deserialize', () => {
    const full = {
      id: 'a-full',
      tattoo: 'T12',
      name: 'Juniper',
      species: 'Goat',
      breed: 'Nigerian Dwarf',
      variety: 'Brown',
      sex: 'Female' as const,
      status: 'Active' as const,
      archived: false,
      needsAttention: true,
      needsFixLater: true,
      pedigreePending: true,
      pedigreeRequestedDate: '2026-01-02',
      birthDateIso: '2025-03-01',
      weanedDateIso: '2025-05-01',
      weightGrams: 23456,
      genotype: [],
      genotypeRaw: '',
      rufusLevel: 'Medium' as const,
      suspectedCarrierOf: ['N'],
      confirmedCarrierOf: ['E'],
      clearedCarrierOf: [{ trait: 'E', proofType: 'dna_tested' as const, recordedAt: '2026-02-02' }],
      registrationNumber: 'REG-1',
      grandChampionNumber: 'GC-1',
      legsCount: 4,
      cageLocation: 'Pasture A',
      breederName: 'Breeder',
      ownerName: 'Owner',
      ownershipType: 'Owned' as const,
      ownershipPartnerName: 'Partner',
      ownershipReturnDateIso: '2026-12-01',
      ownershipAttributionLine: 'Owned by Owner',
      culled: false,
      cullKind: 'Soft' as const,
      cullDateIso: '2026-03-03',
      cullReason: 'Reason',
      deceasedDateIso: '2026-04-04',
      deathCause: 'Cause',
      soldDateIso: '2026-05-05',
      salePriceCents: 25000,
      purchaseCostCents: 12000,
      buyerName: 'Buyer',
      forSale: true,
      askingPriceCents: 30000,
      saleNotes: 'Sale note',
      sireId: 'sire-1',
      damId: 'dam-1',
      notes: 'Notes here',
      importShowName: 'Show name',
      importShowAward: 'Grand',
      importBatchId: 'batch-9',
      customFields: { coat: 'brown' },
      offloadedColdKey: 'cold-key',
      offloadedAtIso: '2026-06-06T00:00:00.000Z',
      _rev: 7,
      createdAt: '2026-01-01T00:00:00.000Z',
      updatedAt: '2026-06-06T00:00:00.000Z',
    };
    const back = deserializeAnimalProfiles(serializeAnimalProfiles([full]))[0];
    expect(back).toEqual(full);
  });
});
