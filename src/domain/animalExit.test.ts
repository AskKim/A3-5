/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */
import { describe, expect, it } from 'vitest';
import type { Animal } from './models';
import { buildAnimalExitPatch, isAnimalExitReason } from './animalExit';

function makeAnimal(overrides: Partial<Animal> = {}): Animal {
  return {
    id: 'a-1',
    species: 'rabbit',
    name: 'Clover',
    tattoo: 'C1',
    sex: 'Female',
    status: 'Active',
    breed: 'Rex',
    variety: 'Black',
    birthDateIso: '2025-01-01',
    weightGrams: 0,
    genotype: [],
    genotypeRaw: '',
    registrationNumber: '',
    grandChampionNumber: '',
    legsCount: 0,
    cageLocation: 'Hutch R-1',
    breederName: '',
    ownerName: '',
    sireId: 'sire-1',
    damId: 'dam-1',
    notes: 'Existing note',
    createdAt: '2026-01-01T00:00:00.000Z',
    updatedAt: '2026-01-01T00:00:00.000Z',
    ...overrides,
  };
}

const NOW = '2026-12-29T12:00:00.000Z';

describe('animalExit', () => {
  it('archives a sold animal with its sale date, cage clear, price and note line', () => {
    const animal = makeAnimal();
    const patch = buildAnimalExitPatch({
      animal,
      reason: 'Sold',
      exitDateIso: '2026-12-20',
      clearCage: true,
      priceText: '$250',
      note: 'Went to a 4-H family',
      nowIso: NOW,
    });
    expect(patch.status).toBe('Sold');
    expect(patch.archived).toBe(true);
    expect(patch.soldDateIso).toBe('2026-12-20');
    expect(patch.cageLocation).toBe('');
    expect(patch.notes).toContain('Existing note');
    expect(patch.notes).toContain(
      '[Exit 2026-12-29T12:00:00.000Z] Sold on 2026-12-20 · Price: $250 · Note: Went to a 4-H family'
    );
    expect(patch).not.toHaveProperty('salePriceCents');
    expect(patch).not.toHaveProperty('deletedAtIso');
  });

  it('records a death with its cause and keeps an existing cause', () => {
    const blankCause = makeAnimal();
    const first = buildAnimalExitPatch({
      animal: blankCause,
      reason: 'Deceased',
      exitDateIso: '2026-11-02',
      clearCage: true,
      note: 'Age',
      nowIso: NOW,
    });
    expect(first.status).toBe('Deceased');
    expect(first.deceasedDateIso).toBe('2026-11-02');
    expect(first.deathCause).toBe('Age');

    const kept = buildAnimalExitPatch({
      animal: makeAnimal({ deathCause: 'Recorded cause' }),
      reason: 'Deceased',
      exitDateIso: '2026-11-02',
      clearCage: false,
      note: 'Another note',
      nowIso: NOW,
    });
    expect(kept.deathCause).toBeUndefined();
    expect(kept.notes).toContain('Another note');
  });

  it('records a cull as an archived hard cull with its date and reason', () => {
    const patch = buildAnimalExitPatch({
      animal: makeAnimal(),
      reason: 'Culled',
      exitDateIso: '2026-10-15',
      clearCage: true,
      note: 'Health',
      nowIso: NOW,
    });
    expect(patch.status).toBe('Archived');
    expect(patch.archived).toBe(true);
    expect(patch.culled).toBe(true);
    expect(patch.cullKind).toBe('Hard');
    expect(patch.cullDateIso).toBe('2026-10-15');
    expect(patch.cullReason).toBe('Health');
    expect(patch.notes).toContain('Culled on 2026-10-15');
  });

  it('records a rehome as an archived animal with a timestamped note line', () => {
    const patch = buildAnimalExitPatch({
      animal: makeAnimal(),
      reason: 'Rehomed',
      exitDateIso: '2026-12-01',
      clearCage: false,
      note: 'Pet home',
      nowIso: NOW,
    });
    expect(patch.status).toBe('Archived');
    expect(patch.archived).toBe(true);
    expect(patch).not.toHaveProperty('cageLocation');
    expect(patch.notes).toContain('[Exit 2026-12-29T12:00:00.000Z] Rehomed on 2026-12-01 · Note: Pet home');
  });

  it('keeps the cage assignment when the clear toggle is off', () => {
    const patch = buildAnimalExitPatch({
      animal: makeAnimal({ cageLocation: 'Pen A' }),
      reason: 'Sold',
      exitDateIso: '2026-12-20',
      clearCage: false,
      nowIso: NOW,
    });
    expect(patch).not.toHaveProperty('cageLocation');
  });

  it('leaves the animal and its pedigree parent links untouched', () => {
    const animal = makeAnimal();
    const snapshot = { ...animal };
    const patch = buildAnimalExitPatch({
      animal,
      reason: 'Sold',
      exitDateIso: '2026-12-20',
      clearCage: true,
      nowIso: NOW,
    });
    expect(animal).toEqual(snapshot);
    const merged: Animal = { ...animal, ...patch };
    expect(merged.id).toBe('a-1');
    expect(merged.sireId).toBe('sire-1');
    expect(merged.damId).toBe('dam-1');
    expect(patch).not.toHaveProperty('id');
    expect(patch).not.toHaveProperty('sireId');
    expect(patch).not.toHaveProperty('damId');
  });

  it('rejects a blank, malformed or impossible exit date', () => {
    for (const exitDateIso of ['', '2026-2-3', '2026-02-30', '2025-02-29', '2026-13-01', 'today']) {
      expect(() =>
        buildAnimalExitPatch({
          animal: makeAnimal(),
          reason: 'Sold',
          exitDateIso,
          clearCage: true,
          nowIso: NOW,
        })
      ).toThrow(/YYYY-MM-DD/);
    }
  });

  it('accepts leap days and rejects an unknown reason', () => {
    expect(
      buildAnimalExitPatch({
        animal: makeAnimal(),
        reason: 'Deceased',
        exitDateIso: '2024-02-29',
        clearCage: true,
        nowIso: NOW,
      }).deceasedDateIso
    ).toBe('2024-02-29');
    expect(isAnimalExitReason('Sold')).toBe(true);
    expect(isAnimalExitReason('Lost')).toBe(false);
    expect(() =>
      buildAnimalExitPatch({
        animal: makeAnimal(),
        reason: 'Lost' as never,
        exitDateIso: '2026-12-20',
        clearCage: true,
        nowIso: NOW,
      })
    ).toThrow(/exit reason/);
  });
});
