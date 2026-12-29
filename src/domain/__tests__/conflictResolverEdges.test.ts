/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * Edge-case behaviour tests for the conflict resolver: match precedence, every contradiction
 * field, the row-fold path, sample-parent choices and pedigree-link sanitising.
 */

import { describe, expect, it } from 'vitest';
import {
  applySampleParentImportChoice,
  buildAnimalContradictions,
  findPreexistingAnimalMatch,
  findSameNameHerdAnimals,
  makeConflictSelectionKey,
  mergeSampleParentImpacts,
  resolveAnimalsWithConflictChoices,
  rowFoldConflict,
  sampleParentImpactFor,
  sanitizeImportedPedigreeLinks,
} from '../importers/conflictResolver';
import type { AnimalImportConflict } from '../importers/conflictResolver';
import { makeAnimal, makeEmptySnapshot } from './testFixtures';
import type { Animal, BreedingRecord } from '../models';

const options = () => ({
  preferredUnit: 'lbs_oz' as const,
  speciesProfiles: makeEmptySnapshot().speciesProfiles,
});

function breeding(overrides: Partial<BreedingRecord> = {}): BreedingRecord {
  return {
    id: 'b1',
    species: 'Rabbit',
    sireId: '',
    damId: '',
    sireName: '',
    damName: '',
    bredDateIso: '2026-01-01',
    expectedDueDateIso: '',
    actualBirthDateIso: '',
    projectedCoiPercent: 0,
    liveCount: 0,
    stillbornCount: 0,
    fosteredCount: 0,
    weanedCount: 0,
    offspringCreated: false,
    status: 'Bred',
    notes: '',
    createdAt: '2026-01-01T00:00:00.000Z',
    updatedAt: '2026-01-01T00:00:00.000Z',
    ...overrides,
  };
}

describe('findSameNameHerdAnimals', () => {
  it('matches a name in the same species and leaves out sample animals', () => {
    const herd = [
      makeAnimal('a1', { name: 'Clover' }),
      makeAnimal('seed-1', { name: 'Clover' }),
      makeAnimal('a2', { name: 'Clover', species: 'Sheep' }),
    ];
    expect(findSameNameHerdAnimals(herd, 'rabbit', ' clover ').map((a) => a.id)).toEqual(['a1']);
    expect(findSameNameHerdAnimals(herd, 'Rabbit', '')).toEqual([]);
    expect(findSameNameHerdAnimals(herd, 'Goat', 'Clover')).toEqual([]);
  });
});

describe('findPreexistingAnimalMatch precedence', () => {
  it('matches by registration number, tag, name+birth date, then unique name', () => {
    const herd = [
      makeAnimal('a1', { name: 'Clover', registrationNumber: 'REG-7', tattoo: 'T-7' }),
      makeAnimal('a2', { name: 'Ruby', birthDateIso: '2024-02-02' }),
      makeAnimal('a3', { name: 'Willow' }),
      makeAnimal('Animal #4', { name: 'Animal #4' }),
    ];
    expect(
      findPreexistingAnimalMatch(herd, {
        species: 'Rabbit',
        candidateDeterministicId: 'nope',
        registrationNumber: 'reg-7',
      })
    ).toEqual({ animal: herd[0], matchedBy: 'Registration #' });
    expect(
      findPreexistingAnimalMatch(herd, {
        species: 'Rabbit',
        candidateDeterministicId: 'nope',
        tattoo: 't-7',
      })
    ).toEqual({ animal: herd[0], matchedBy: 'Tag / Tattoo' });
    expect(
      findPreexistingAnimalMatch(herd, {
        species: 'Rabbit',
        candidateDeterministicId: 'nope',
        name: 'ruby',
        birthDateIso: '2024-02-02',
      })
    ).toEqual({ animal: herd[1], matchedBy: 'Name & Birth Date' });
    expect(
      findPreexistingAnimalMatch(herd, {
        species: 'Rabbit',
        candidateDeterministicId: 'nope',
        name: 'willow',
      })
    ).toEqual({ animal: herd[2], matchedBy: 'Name' });
    expect(
      findPreexistingAnimalMatch(herd, {
        species: 'Rabbit',
        candidateDeterministicId: 'nope',
        name: 'Animal #4',
      })
    ).toBeNull();
  });

  it('uses a narrower name to resolve an ambiguous shared tag and rejects a conflicting tag', () => {
    const herd = [
      makeAnimal('a1', { name: 'Clover', tattoo: 'SHARED', birthDateIso: '2024-01-01' }),
      makeAnimal('a2', { name: 'Ruby', tattoo: 'SHARED', birthDateIso: '2024-01-01' }),
    ];
    expect(
      findPreexistingAnimalMatch(herd, {
        species: 'Rabbit',
        candidateDeterministicId: 'nope',
        tattoo: 'shared',
        name: 'Ruby',
      })
    ).toEqual({ animal: herd[1], matchedBy: 'Tag / Tattoo' });
    expect(
      findPreexistingAnimalMatch(herd, {
        species: 'Rabbit',
        candidateDeterministicId: 'nope',
        tattoo: 'shared',
      })
    ).toBeNull();
    expect(
      findPreexistingAnimalMatch(herd, {
        species: 'Rabbit',
        candidateDeterministicId: 'nope',
        name: 'clover',
        birthDateIso: '2024-01-01',
        tattoo: 'OTHER',
      })
    ).toBeNull();
  });

  it('picks the earliest herd animal when two id keys hit and matches an external id', () => {
    const herd = [
      makeAnimal('x1', { name: 'First' }),
      makeAnimal('x2', { name: 'Second' }),
    ];
    expect(
      findPreexistingAnimalMatch(herd, {
        species: 'Rabbit',
        candidateDeterministicId: 'x2',
        externalId: 'x1',
      })
    ).toEqual({ animal: herd[0], matchedBy: 'ID' });
    expect(
      findPreexistingAnimalMatch(herd, {
        species: 'Rabbit',
        candidateDeterministicId: 'nope',
        externalId: 'X2',
      })
    ).toEqual({ animal: herd[1], matchedBy: 'ID' });
    expect(
      findPreexistingAnimalMatch(herd, {
        species: 'Goat',
        candidateDeterministicId: 'x1',
      })
    ).toBeNull();
  });
});

describe('buildAnimalContradictions covers every contested field', () => {
  it('lists sex, status, archive, dates, text fields, weight, parents and notes combine', () => {
    const sireA = makeAnimal('s1', { name: 'Buck A', tattoo: 'BA-1' });
    const sireB = makeAnimal('s2', { name: 'Buck B', tattoo: '' });
    const damA = makeAnimal('d1', { name: 'Doe A', tattoo: 'DA-1' });
    const damB = makeAnimal('d2', { name: 'Doe B' });
    const existing = makeAnimal('e1', {
      name: 'Clover',
      tattoo: 'OLD',
      sex: 'Female',
      status: 'Active',
      archived: false,
      birthDateIso: '2024-01-01',
      breed: 'New Zealand',
      variety: 'Red',
      weightGrams: 4000,
      registrationNumber: 'R1',
      grandChampionNumber: 'GC-1',
      genotypeRaw: 'A_ B_',
      rufusLevel: 'High',
      cageLocation: 'R-1',
      breederName: 'Breeder A',
      ownerName: 'Owner A',
      sireId: 's1',
      damId: 'd1',
      notes: 'Calm and gentle',
    });
    const incoming = makeAnimal('e1', {
      name: 'ruby',
      tattoo: 'NEW',
      sex: 'Male',
      status: 'Sold',
      archived: true,
      birthDateIso: '2024-02-02',
      breed: 'Californian',
      variety: 'Black',
      weightGrams: 4100,
      registrationNumber: 'R2',
      grandChampionNumber: 'GC-2',
      genotypeRaw: 'b_ c_',
      rufusLevel: 'Low',
      cageLocation: 'R-2',
      breederName: 'Breeder B',
      ownerName: 'Owner B',
      sireId: 's2',
      damId: 'd2',
      notes: 'Gentle at shows',
    });
    const allKnown = new Map<string, Animal>([
      ['s1', sireA],
      ['s2', sireB],
      ['d1', damA],
      ['d2', damB],
    ]);

    const conflicts = buildAnimalContradictions(existing, incoming, {
      ...options(),
      allKnownAnimalsById: allKnown,
    });
    expect(conflicts.map((c) => c.field)).toEqual([
      'name',
      'tattoo',
      'sex',
      'status',
      'archived',
      'birthDateIso',
      'breed',
      'variety',
      'weightGrams',
      'registrationNumber',
      'grandChampionNumber',
      'genotypeRaw',
      'rufusLevel',
      'cageLocation',
      'breederName',
      'ownerName',
      'sireId',
      'damId',
      'notes',
    ]);
    expect(conflicts.find((c) => c.field === 'archived')).toMatchObject({
      existingDisplay: 'Active Herd',
      incomingDisplay: 'Archived',
      defaultChoice: 'incoming',
    });
    expect(conflicts.find((c) => c.field === 'sireId')).toMatchObject({
      label: 'Buck / Sire',
      existingDisplay: 'Buck A (BA-1)',
      incomingDisplay: 'Buck B',
    });
    expect(conflicts.find((c) => c.field === 'damId')?.label).toBe('Doe / Dam');
    expect(conflicts.find((c) => c.field === 'notes')).toMatchObject({
      supportsCombine: true,
      defaultChoice: 'combine',
    });
  });

  it('treats the same parent by id, tag, registration or name as agreeing and labels unknown ids', () => {
    const parentA = makeAnimal('p1', {
      name: 'Shared Name',
      tattoo: 'TAG',
      registrationNumber: 'REG',
    });
    const byTag = makeAnimal('p2', { name: 'Other', tattoo: 'tag' });
    const byReg = makeAnimal('p3', { name: 'Another', registrationNumber: 'reg' });
    const byName = makeAnimal('p4', { name: 'shared name' });
    const unrelated = makeAnimal('p5', { name: 'Stranger', tattoo: 'Z' });
    const allKnown = new Map<string, Animal>([
      ['p1', parentA],
      ['p2', byTag],
      ['p3', byReg],
      ['p4', byName],
      ['p5', unrelated],
    ]);
    const base = makeAnimal('a1', { sireId: 'p1', damId: 'missing-dam' });
    const clean = makeAnimal('a1', { sireId: 'p2', damId: 'p3' });
    expect(
      buildAnimalContradictions(base, clean, { ...options(), allKnownAnimalsById: allKnown }).map(
        (c) => c.field
      )
    ).toEqual(['damId']);
    const conflict = buildAnimalContradictions(
      base,
      makeAnimal('a1', { sireId: 'p4', damId: 'missing-dam' }),
      { ...options(), allKnownAnimalsById: allKnown }
    );
    expect(conflict).toEqual([]);
    const labels = buildAnimalContradictions(
      makeAnimal('a1', { sireId: 'p5', damId: 'ghost-a' }),
      makeAnimal('a1', { sireId: 'p1', damId: 'ghost-b' }),
      { ...options(), allKnownAnimalsById: allKnown }
    );
    expect(labels.map((c) => c.field)).toEqual(['sireId', 'damId']);
    expect(labels[0]).toMatchObject({ existingDisplay: 'Stranger (Z)', incomingDisplay: 'Shared Name (TAG)' });
    expect(labels[1]).toMatchObject({ existingDisplay: 'ghost-a', incomingDisplay: 'ghost-b' });
    const unknownId = buildAnimalContradictions(
      makeAnimal('a1', { sireId: 'ghost-a' }),
      makeAnimal('a1', { sireId: 'ghost-b' }),
      options()
    );
    expect(unknownId[0]).toMatchObject({ existingDisplay: 'ghost-a', incomingDisplay: 'ghost-b' });
  });

  it('ignores case-only text differences, small weights and combined notes that contain each other', () => {
    const existing = makeAnimal('a1', {
      name: 'Clover',
      tattoo: 'T-1',
      breed: 'New Zealand',
      weightGrams: 4000,
      notes: 'Calm and friendly',
    });
    const incoming = makeAnimal('a1', {
      name: 'clover',
      tattoo: 't-1',
      breed: 'new zealand',
      weightGrams: 4003,
      notes: 'Calm',
    });
    expect(buildAnimalContradictions(existing, incoming, options()).map((c) => c.field)).toEqual(['name']);
    expect(
      buildAnimalContradictions(
        existing,
        makeAnimal('a1', { name: 'Clover', tattoo: 'T-1', notes: 'Calm and friendly and playful' }),
        options()
      )
    ).toEqual([]);
  });

  it('rowFold conflicts only block on real facts, and rowFoldConflict returns null when they agree', () => {
    const existing = makeAnimal('a1', {
      name: 'Clover',
      tattoo: 'T-1',
      status: 'Active',
      breed: 'New Zealand',
      weightGrams: 4000,
      notes: 'one',
    });
    const incoming = makeAnimal('a1', {
      name: 'clover',
      tattoo: 'T-2',
      status: 'Sold',
      archived: true,
      breed: 'Californian',
      weightGrams: 4200,
      notes: 'two',
    });
    const fields = buildAnimalContradictions(existing, incoming, options(), true).map((c) => c.field);
    expect(fields).toEqual(['tattoo', 'breed', 'weightGrams']);

    expect(
      rowFoldConflict(existing, makeAnimal('a1', { name: 'clover', tattoo: 'T-1', breed: 'New Zealand', weightGrams: 4000 }), 'ID', options())
    ).toBeNull();
    const fold = rowFoldConflict(existing, incoming, 'Tag / Tattoo', options());
    expect(fold).toMatchObject({
      animalId: 'a1',
      rowFold: true,
      matchedBy: 'Tag / Tattoo',
      displayName: 'Clover',
      displayTag: 'T-1',
    });
  });
});

describe('resolveAnimalsWithConflictChoices merges row folds, selections and cycle safety', () => {
  it('combines text with a separator, honours incoming/existing, and defaults archived sensibly', () => {
    const existing = makeAnimal('a1', {
      name: 'Clover',
      notes: 'Calm',
      status: 'Active',
      archived: true,
      sireId: 'sire',
      damId: 'dam',
    });
    const incoming = makeAnimal('a1', {
      name: 'Clover Two',
      notes: 'Playful',
      status: 'Sold',
      archived: false,
      sireId: '',
      damId: 'dam',
      weightGrams: 5000,
    });
    const snapshot = makeEmptySnapshot({ animals: [existing] });
    const [resolved] = resolveAnimalsWithConflictChoices([incoming], snapshot, {
      [makeConflictSelectionKey('a1', 'name')]: 'incoming',
      [makeConflictSelectionKey('a1', 'notes')]: 'combine',
      [makeConflictSelectionKey('a1', 'status')]: 'incoming',
      [makeConflictSelectionKey('a1', 'sireId')]: 'existing',
      [makeConflictSelectionKey('a1', 'weightGrams')]: 'incoming',
    });
    expect(resolved).toMatchObject({
      id: 'a1',
      name: 'Clover Two',
      notes: 'Calm · Playful',
      status: 'Sold',
      archived: true,
      sireId: 'sire',
      damId: 'dam',
      weightGrams: 5000,
    });
  });

  it('copies a second row’s value for a row-fold Incoming choice and keeps incoming stamps', () => {
    const incomingSecond = makeAnimal('new-1', {
      name: 'Second Row Name',
      tattoo: 'SECOND',
      updatedAt: '2026-01-01T00:00:00.000Z',
    });
    const fold: AnimalImportConflict = {
      animalId: 'new-1',
      species: 'Rabbit',
      displayName: 'First',
      displayTag: 'FIRST',
      matchedBy: 'Name',
      existingAnimal: makeAnimal('new-1', { name: 'First', tattoo: 'FIRST' }),
      incomingAnimal: incomingSecond,
      contradictions: [
        {
          field: 'name',
          label: 'Name',
          existingDisplay: 'First',
          incomingDisplay: 'Second Row Name',
          supportsCombine: false,
          defaultChoice: 'existing',
        },
      ],
      rowFold: true,
    };
    const snapshot = makeEmptySnapshot();
    const [resolved] = resolveAnimalsWithConflictChoices(
      [makeAnimal('new-1', { name: 'First', tattoo: 'FIRST', updatedAt: '2025-01-01T00:00:00.000Z' })],
      snapshot,
      { [makeConflictSelectionKey('new-1', 'name')]: 'incoming' },
      [fold]
    );
    expect(resolved.name).toBe('Second Row Name');
    expect(resolved.updatedAt).toBe('2025-01-01T00:00:00.000Z');
    const [stamped] = resolveAnimalsWithConflictChoices(
      [makeAnimal('brand-new', { updatedAt: '' })],
      snapshot,
      {}
    );
    expect(stamped.id).toBe('brand-new');
    expect(stamped.updatedAt).toMatch(/^\d{4}-\d{2}-\d{2}T/);
  });

  it('clears self and same-parent links and breaks pedigree cycles after combining', () => {
    const existing = makeAnimal('parent', { name: 'Parent', sireId: '' });
    const child = makeAnimal('child', { name: 'Child', sireId: '', damId: '' });
    const snapshot = makeEmptySnapshot({ animals: [existing] });
    const incoming = makeAnimal('child', {
      name: 'Child',
      sireId: 'child',
      damId: 'parent',
    });
    const [resolved] = resolveAnimalsWithConflictChoices([incoming], snapshot, {
      [makeConflictSelectionKey('child', 'sireId')]: 'incoming',
      [makeConflictSelectionKey('child', 'damId')]: 'incoming',
    });
    expect(resolved.sireId).toBe('');
    expect(resolved.damId).toBe('parent');

    // parent -> child cycle created by setting child's parent as the existing parent's parent.
    const withCycle = resolveAnimalsWithConflictChoices(
      [makeAnimal('parent', { sireId: 'child' })],
      makeEmptySnapshot({ animals: [makeAnimal('parent', {}), makeAnimal('child', { sireId: 'parent' })] }),
      { [makeConflictSelectionKey('parent', 'sireId')]: 'incoming' }
    );
    expect(withCycle[0].sireId).toBe('');
  });

  it('drops a dam link that equals the sire, a self-sire link, and parses genotype text', () => {
    const existing = makeAnimal('a1', { sireId: '', damId: '', genotypeRaw: '' });
    const incoming = makeAnimal('a1', {
      sireId: 'stallion',
      damId: 'stallion',
      genotypeRaw: 'A_ Bb',
      legsCount: 3,
    });
    const [resolved] = resolveAnimalsWithConflictChoices(
      [incoming],
      makeEmptySnapshot({ animals: [existing] }),
      {
        [makeConflictSelectionKey('a1', 'sireId')]: 'incoming',
        [makeConflictSelectionKey('a1', 'damId')]: 'incoming',
        [makeConflictSelectionKey('a1', 'genotypeRaw')]: 'incoming',
      }
    );
    expect(resolved.sireId).toBe('stallion');
    expect(resolved.damId).toBe('');
    expect(resolved.genotype.length).toBeGreaterThan(0);
    expect(resolved.legsCount).toBe(3);
  });
});

describe('sample-parent guard', () => {
  const sampleSire = makeAnimal('seed-sire', { name: 'Sample Sire', sex: 'Male' });
  const sampleDam = makeAnimal('seed-dam', { name: 'Sample Dam', sex: 'Female' });
  const importedChild = makeAnimal('child-1', { name: 'Imported Clover', sireId: 'seed-sire' });
  const unrelated = makeAnimal('other-1', { name: 'Other' });

  it('flags imported animals with a sample parent, matched sample rows, name matches and breedings', () => {
    const impact = sampleParentImpactFor(
      [sampleSire, sampleDam, makeAnimal('already-here', { name: 'Existing Child', sireId: 'seed-sire' })],
      [importedChild, unrelated, makeAnimal('seed-copy', { name: 'Matched' })],
      ['Rabbit'],
      [breeding({ id: 'b-sample', sireId: 'seed-sire', damId: 'child-1' })]
    );
    expect(impact).not.toBeNull();
    expect(impact?.animals.map((a) => a.animalId)).toEqual(['child-1', 'seed-copy']);
    expect(impact?.animals[0]).toMatchObject({
      name: 'Imported Clover',
      matchedSampleItself: false,
      sampleParentNames: ['Sample Sire'],
    });
    expect(impact?.animals[1]).toMatchObject({ matchedSampleItself: true });
    expect(impact?.breedingCount).toBe(1);
    expect(impact?.existingDescendantNames).toEqual(['Existing Child']);
    expect(impact?.warning).toMatch(/Sample parent warning/);

    const nameCollision = sampleParentImpactFor(
      [sampleSire, sampleDam],
      [makeAnimal('name-match', { name: 'Sample Sire' })],
      ['Rabbit']
    );
    expect(nameCollision?.warning).toMatch(/shares a sample name/);

    expect(sampleParentImpactFor([unrelated], [unrelated], ['Rabbit'])).toBeNull();
  });

  it('merges impacts and dedupes animals, descendant names and warnings', () => {
    expect(mergeSampleParentImpacts([null, undefined])).toBeNull();
    const a = sampleParentImpactFor([sampleSire], [importedChild], ['Rabbit']);
    const merged = mergeSampleParentImpacts([a, a]);
    expect(merged?.animals).toHaveLength(1);
    expect(merged?.breedingCount).toBe(0);
    expect(merged?.warning).toBe(a?.warning);
  });

  it('keep-as-sample keeps flagged animals, their sample parent chain and breedings', () => {
    const result = applySampleParentImportChoice({
      existingAnimals: [sampleSire, sampleDam],
      animals: [importedChild, unrelated],
      breedings: [breeding({ id: 'b1', sireId: 'seed-sire', damId: 'child-1' })],
      choice: 'keep-as-sample',
    });
    expect(result.animals.map((a) => a.id)).toEqual(['child-1', 'other-1']);
    expect(result.keepSampleAnimalIds.has('child-1')).toBe(true);
    expect(result.keepSampleAnimalIds.has('seed-sire')).toBe(true);
    expect(result.clearedParentLinks).toBe(0);
    expect(result.droppedBreedings).toBe(0);
    expect(result.idRemap.size).toBe(0);
  });

  it('skip removes flagged animals and their breedings and clears links to flagged rows', () => {
    const flagged = makeAnimal('flagged-1', { name: 'Flagged', sireId: 'seed-sire' });
    const child = makeAnimal('child-2', { name: 'Child', sireId: 'flagged-1', damId: 'seed-dam' });
    const result = applySampleParentImportChoice({
      existingAnimals: [sampleSire, sampleDam],
      animals: [flagged, child, unrelated],
      breedings: [
        breeding({ id: 'b1', sireId: 'seed-sire', damId: 'child-2' }),
        breeding({ id: 'b2', sireId: 'flagged-1', damId: 'child-2' }),
        breeding({ id: 'b3', sireId: 'other-1', damId: 'child-2' }),
      ],
      choice: 'skip',
    });
    expect(result.skippedAnimalIds.has('flagged-1')).toBe(true);
    expect(result.skippedAnimalIds.has('child-2')).toBe(true);
    expect(result.animals.map((a) => a.id)).toEqual(['other-1']);
    expect(result.breedings).toEqual([]);
    expect(result.droppedBreedings).toBe(3);
  });

  it('keep-mine remaps sample ids, clears links to sample animals outside the file and drops those breedings', () => {
    const sampleCopy = makeAnimal('seed-copy', { name: 'Migrated', tattoo: '' });
    const child = makeAnimal('child-3', {
      name: 'Child',
      sireId: 'seed-sire',
      damId: 'seed-copy',
    });
    const result = applySampleParentImportChoice({
      existingAnimals: [sampleSire, sampleDam],
      animals: [sampleCopy, child],
      breedings: [
        breeding({ id: 'b-keep', sireId: 'seed-copy', damId: 'child-3' }),
        breeding({ id: 'b-drop', sireId: 'seed-sire', damId: 'child-3' }),
      ],
      choice: 'keep-mine',
    });
    const remapped = result.idRemap.get('seed-copy');
    expect(remapped).toMatch(/^univ-rabbit-/);
    const kept = result.animals.find((a) => a.name === 'Migrated');
    expect(kept?.id).toBe(remapped);
    const mappedChild = result.animals.find((a) => a.id === 'child-3');
    expect(mappedChild?.sireId).toBe('');
    expect(mappedChild?.damId).toBe(remapped);
    expect(result.clearedParentLinks).toBe(1);
    expect(result.breedings.map((b) => b.id)).toEqual(['b-keep']);
    expect(result.breedings[0].sireId).toBe(remapped);
    expect(result.droppedBreedings).toBe(1);
  });

  it('returns the input unchanged when nothing is sample-managed', () => {
    const result = applySampleParentImportChoice({
      existingAnimals: [unrelated],
      animals: [importedChild],
      breedings: [],
      choice: 'skip',
    });
    expect(result.animals).toEqual([importedChild]);
    expect(result.skippedAnimalIds.size).toBe(0);
  });
});

describe('sanitizeImportedPedigreeLinks', () => {
  it('clears self, same-parent, cycle and parent links, and warns on sex, dates and bad numbers', () => {
    const parent = makeAnimal('p', {
      name: 'Parent',
      sex: 'Male',
      birthDateIso: '2024-01-01',
      weightGrams: 4000,
    });
    const child = makeAnimal('c', {
      name: 'Child',
      sex: 'Female',
      birthDateIso: '2023-01-01',
      sireId: 'p',
      damId: 'p',
      weightGrams: Number.NaN,
      legsCount: -1,
    });
    const self = makeAnimal('self', { name: 'Self', sireId: 'self' });
    const cycleA = makeAnimal('ca', { name: 'Cycle A', sireId: 'cb' });
    const cycleB = makeAnimal('cb', { name: 'Cycle B', sireId: 'ca' });
    const future = makeAnimal('f', { name: 'Future', birthDateIso: '2999-01-01', weightGrams: 9_000_000 });
    const known = [
      parent,
      makeAnimal('female', { name: 'Female Parent', sex: 'Female' }),
      makeAnimal('unknown', { name: 'Unknown Parent', sex: 'Unknown' }),
    ];
    const wrongSire = makeAnimal('ws', { name: 'Wrong Sire', sireId: 'female', damId: 'unknown' });
    const noDate = makeAnimal('nd', { name: 'No Date', birthDateIso: '' });

    const warnings = sanitizeImportedPedigreeLinks(
      [child, self, cycleA, cycleB, future, wrongSire, noDate],
      known
    );

    expect(child.damId).toBe('');
    expect(child.sireId).toBe('p');
    expect(child.weightGrams).toBe(0);
    expect(child.legsCount).toBe(0);
    expect(self.sireId).toBe('');
    expect(cycleA.sireId === '' || cycleB.sireId === '').toBe(true);
    expect(future.weightGrams).toBe(0);
    expect(wrongSire.sireId).toBe('female');
    expect(warnings).toEqual(
      expect.arrayContaining([
        expect.stringContaining('same animal as sire and dam'),
        expect.stringContaining('names itself as a parent'),
        expect.stringContaining('pedigree cycle'),
        expect.stringContaining('is born before its sire'),
        expect.stringContaining('future birth date'),
        expect.stringContaining('impossible weight'),
        expect.stringContaining('Female Parent is Female but named sire of Wrong Sire'),
      ])
    );
  });
});
