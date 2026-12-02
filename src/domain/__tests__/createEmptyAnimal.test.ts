/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * Focused test for `createEmptyAnimal`: the defaults every quick-add / synthesized ancestor record
 * relies on, and the overrides that must win over them.
 */

import { describe, expect, it } from 'vitest';
import { createEmptyAnimal } from '../models';

describe('createEmptyAnimal', () => {
  it('fills every defaulted animal field', () => {
    const animal = createEmptyAnimal({
      id: 'a1',
      name: 'Biscuit',
      species: 'Rabbit',
      sex: 'Female',
    });

    expect(animal).toMatchObject({
      id: 'a1',
      name: 'Biscuit',
      species: 'Rabbit',
      sex: 'Female',
      tattoo: '',
      breed: '',
      variety: '',
      status: 'Active',
      birthDateIso: '',
      weightGrams: 0,
      genotype: [],
      genotypeRaw: '',
      registrationNumber: '',
      grandChampionNumber: '',
      legsCount: 0,
      cageLocation: '',
      breederName: '',
      ownerName: '',
      sireId: '',
      damId: '',
      notes: '',
      createdAt: '',
      updatedAt: '',
    });
    expect(animal.archived).toBeUndefined();
    expect(animal.needsAttention).toBeUndefined();
  });

  it('lets a caller override status, flags, notes and timestamps', () => {
    const animal = createEmptyAnimal({
      id: 'anc-1',
      name: 'Reference Doe',
      species: 'Rabbit',
      sex: 'Male',
      status: 'Retired',
      archived: true,
      needsAttention: true,
      breed: 'Rex',
      notes: 'Reference ancestor synthesized from HerdBoss pedigree link.',
      createdAt: '2026-01-01T00:00:00.000Z',
      updatedAt: '2026-01-01T00:00:00.000Z',
    });

    expect(animal.status).toBe('Retired');
    expect(animal.archived).toBe(true);
    expect(animal.needsAttention).toBe(true);
    expect(animal.breed).toBe('Rex');
    expect(animal.notes).toBe('Reference ancestor synthesized from HerdBoss pedigree link.');
    expect(animal.createdAt).toBe('2026-01-01T00:00:00.000Z');
    expect(animal.weightGrams).toBe(0);
  });

  it('gives each call its own genotype array', () => {
    const first = createEmptyAnimal({ id: 'a', name: 'A', species: 'Rabbit', sex: 'Female' });
    const second = createEmptyAnimal({ id: 'b', name: 'B', species: 'Rabbit', sex: 'Female' });

    first.genotype.push({ locus: 'A', alleles: ['A', 'a'] } as never);

    expect(first.genotype).toHaveLength(1);
    expect(second.genotype).toHaveLength(0);
  });
});
