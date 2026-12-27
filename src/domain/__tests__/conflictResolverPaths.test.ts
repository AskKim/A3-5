/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Tests for the remaining conflict-resolver paths: matching ties, parent
 * links, combine choices, row-fold choices, sample-parent impact warnings and pedigree cleanup.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Covers the uncovered branches of `src/domain/importers/conflictResolver.ts` beside the existing
 * `conflictResolver.test.ts` and `sampleParentImportDoors.test.ts`. Pure functions only.
 */

import { describe, expect, it } from 'vitest';
import {
  applySampleParentImportChoice,
  rowFoldConflict,
  buildAnimalContradictions,
  findPreexistingAnimalMatch,
  findSameNameHerdAnimals,
  mergeSampleParentImpacts,
  resolveAnimalsWithConflictChoices,
  sampleParentImpactFor,
  sanitizeImportedPedigreeLinks,
  type AnimalImportConflict,
  type SampleParentImportImpact,
} from '../importers/conflictResolver';
import type { Animal, BreedingRecord } from '../models';
import { makeAnimal, makeEmptySnapshot } from './testFixtures';

function makeBreeding(id: string, overrides: Partial<BreedingRecord> = {}): BreedingRecord {
  return {
    id,
    species: 'Rabbit',
    sireId: 's1',
    damId: 'd1',
    sireName: 'Buck One',
    damName: 'Doe One',
    bredDateIso: '2026-10-16',
    expectedDueDateIso: '2026-11-16',
    actualBirthDateIso: '',
    projectedCoiPercent: 0,
    liveCount: 0,
    stillbornCount: 0,
    fosteredCount: 0,
    weanedCount: 0,
    offspringCreated: false,
    status: 'Bred',
    notes: '',
    createdAt: '2026-10-16T10:00:00.000Z',
    updatedAt: '2026-10-16T10:00:00.000Z',
    ...overrides,
  };
}

const profileOptions = () => ({
  preferredUnit: 'lbs_oz' as const,
  speciesProfiles: makeEmptySnapshot().speciesProfiles,
});

describe('findSameNameHerdAnimals and findPreexistingAnimalMatch', () => {
  it('returns no same-name animals for a blank name and matches names without sample rows', () => {
    const animals = [
      makeAnimal('seed-rabbit-1', { name: 'Clover' }),
      makeAnimal('a1', { name: 'Clover' }),
      makeAnimal('sheep-1', { name: 'Clover', species: 'Sheep' }),
    ];
    expect(findSameNameHerdAnimals(animals, 'Rabbit', undefined)).toEqual([]);
    expect(findSameNameHerdAnimals(animals, 'Rabbit', '  ')).toEqual([]);
    expect(findSameNameHerdAnimals(animals, 'Rabbit', 'clover').map((a) => a.id)).toEqual(['a1']);
    expect(findSameNameHerdAnimals(animals, 'Goat', 'Clover')).toEqual([]);
  });

  it('picks the first herd position when two records share the same exact id and accepts external ids', () => {
    const first = makeAnimal('A1', { species: 'Rabbit' });
    const second = makeAnimal('a1', { species: 'Rabbit' });
    expect(
      findPreexistingAnimalMatch([first, second], {
        species: 'Rabbit',
        candidateDeterministicId: 'a1',
      })
    ).toEqual({ animal: first, matchedBy: 'ID' });

    const external = makeAnimal('ext-9');
    expect(
      findPreexistingAnimalMatch([external], {
        species: 'Rabbit',
        candidateDeterministicId: 'not-here',
        externalId: 'EXT-9',
      })
    ).toEqual({ animal: external, matchedBy: 'ID' });
  });

  it('matches a unique registration, and narrows duplicate registrations only by a single name', () => {
    const unique = makeAnimal('u1', { registrationNumber: 'REG-UNIQUE' });
    expect(
      findPreexistingAnimalMatch([unique], {
        species: 'Rabbit',
        candidateDeterministicId: 'nope',
        registrationNumber: 'reg-unique',
      })
    ).toEqual({ animal: unique, matchedBy: 'Registration #' });

    const alpha = makeAnimal('r1', { name: 'Alpha', registrationNumber: 'REG-1', tattoo: '' });
    const beta = makeAnimal('r2', { name: 'Beta', registrationNumber: 'reg-1', tattoo: '' });
    expect(
      findPreexistingAnimalMatch([alpha, beta], {
        species: 'Rabbit',
        candidateDeterministicId: 'nope',
        registrationNumber: 'REG-1',
        name: 'alpha',
      })
    ).toEqual({ animal: alpha, matchedBy: 'Registration #' });
    expect(
      findPreexistingAnimalMatch([alpha, beta], {
        species: 'Rabbit',
        candidateDeterministicId: 'nope',
        registrationNumber: 'REG-1',
      })
    ).toBeNull();
    expect(
      findPreexistingAnimalMatch([alpha, beta], {
        species: 'Rabbit',
        candidateDeterministicId: 'nope',
        registrationNumber: 'REG-1',
        name: 'Unknown Name',
      })
    ).toBeNull();
  });

  it('matches Name & Birth Date only when the row is unique and the tags do not disagree', () => {
    const kid = makeAnimal('k1', {
      name: 'Clover',
      tattoo: 'T1',
      birthDateIso: '2025-03-01',
    });
    expect(
      findPreexistingAnimalMatch([kid], {
        species: 'Rabbit',
        candidateDeterministicId: 'new-id',
        name: 'clover',
        birthDateIso: '2025-03-01',
      })
    ).toEqual({ animal: kid, matchedBy: 'Name & Birth Date' });

    expect(
      findPreexistingAnimalMatch([kid], {
        species: 'Rabbit',
        candidateDeterministicId: 'new-id',
        name: 'clover',
        birthDateIso: '2025-03-02',
      })
    ).toBeNull();

    expect(
      findPreexistingAnimalMatch([kid], {
        species: 'Rabbit',
        candidateDeterministicId: 'new-id',
        name: 'clover',
        birthDateIso: '2025-03-01',
        tattoo: 'T2',
      })
    ).toBeNull();

    const seed = makeAnimal('seed-rabbit-9', {
      name: 'Clover',
      birthDateIso: '2025-03-01',
      tattoo: '',
    });
    expect(
      findPreexistingAnimalMatch([seed], {
        species: 'Rabbit',
        candidateDeterministicId: 'new-id',
        name: 'Clover',
        birthDateIso: '2025-03-01',
      })
    ).toBeNull();
  });

  it('matches a unique name with tag and birth-date conflict checks, but not placeholder names', () => {
    const clover = makeAnimal('c1', {
      name: 'Clover',
      tattoo: 'T1',
      birthDateIso: '2025-03-01',
    });
    expect(
      findPreexistingAnimalMatch([clover], {
        species: 'Rabbit',
        candidateDeterministicId: 'new-id',
        name: 'clover',
      })
    ).toEqual({ animal: clover, matchedBy: 'Name' });
    expect(
      findPreexistingAnimalMatch([clover], {
        species: 'Rabbit',
        candidateDeterministicId: 'new-id',
        name: 'clover',
        tattoo: 'OTHER',
      })
    ).toBeNull();
    expect(
      findPreexistingAnimalMatch([clover], {
        species: 'Rabbit',
        candidateDeterministicId: 'new-id',
        name: 'clover',
        birthDateIso: '2025-04-04',
      })
    ).toBeNull();

    const placeholder = makeAnimal('p1', { name: 'Animal #123', tattoo: '' });
    expect(
      findPreexistingAnimalMatch([placeholder], {
        species: 'Rabbit',
        candidateDeterministicId: 'new-id',
        name: 'animal #123',
      })
    ).toBeNull();

    const twinA = makeAnimal('t1', { name: 'Twin', tattoo: '' });
    const twinB = makeAnimal('t2', { name: 'Twin', tattoo: '' });
    expect(
      findPreexistingAnimalMatch([twinA, twinB], {
        species: 'Rabbit',
        candidateDeterministicId: 'new-id',
        name: 'Twin',
      })
    ).toBeNull();
  });
});

describe('buildAnimalContradictions extra fields and parent labels', () => {
  it('reports status and archived changes with the incoming default for an archived row', () => {
    const existing = makeAnimal('a1', {
      name: 'Ruby',
      status: 'Active',
      archived: false,
      notes: 'Calm',
    });
    const incoming = makeAnimal('a1', {
      name: 'Ruby',
      status: 'Sold',
      archived: true,
      notes: 'Calm and friendly',
    });
    const rows = buildAnimalContradictions(existing, incoming, profileOptions());
    expect(rows.map((row) => row.field)).toEqual(['status', 'archived']);
    expect(rows[1]).toMatchObject({
      existingDisplay: 'Active Herd',
      incomingDisplay: 'Archived',
      defaultChoice: 'incoming',
    });

    const back = buildAnimalContradictions(
      makeAnimal('a1', { archived: true }),
      makeAnimal('a1', { archived: false }),
      profileOptions()
    ).find((row) => row.field === 'archived');
    expect(back).toMatchObject({ defaultChoice: 'existing', existingDisplay: 'Archived' });
  });

  it('reports parent contradictions with formatted labels and treats same-parent aliases as equal', () => {
    const sireA = makeAnimal('p1', { name: 'Sire One', tattoo: 'S-1', sex: 'Male' });
    const sireB = makeAnimal('p2', { name: 'Sire Two', tattoo: '', sex: 'Male' });
    const known = new Map<string, Animal>([
      ['p1', sireA],
      ['p2', sireB],
      ['p3', makeAnimal('p3', { name: 'Same Tag', tattoo: 's-1', sex: 'Male' })],
      ['p4', makeAnimal('p4', { name: 'Same Reg', tattoo: '', registrationNumber: 'R-9', sex: 'Male' })],
      ['p5', makeAnimal('p5', { name: 'Same Reg', tattoo: '', registrationNumber: 'r-9', sex: 'Male' })],
      ['p6', makeAnimal('p6', { name: 'Same Name', tattoo: '', sex: 'Male' })],
      ['p7', makeAnimal('p7', { name: 'same name', tattoo: '', sex: 'Male' })],
      ['p8', makeAnimal('p8', { name: '', tattoo: '', sex: 'Male' })],
      ['p9', makeAnimal('p9', { name: '', tattoo: '', sex: 'Male' })],
    ]);
    const existing = makeAnimal('a1', { name: 'Kid', sireId: 'p1', damId: 'missing-parent' });
    const incoming = makeAnimal('a1', { name: 'Kid', sireId: 'p2', damId: 'p2' });
    const rows = buildAnimalContradictions(existing, incoming, {
      ...profileOptions(),
      allKnownAnimalsById: known,
    });
    expect(rows.find((row) => row.field === 'sireId')).toMatchObject({
      label: 'Buck / Sire',
      existingDisplay: 'Sire One (S-1)',
      incomingDisplay: 'Sire Two',
    });
    expect(rows.find((row) => row.field === 'damId')).toMatchObject({
      existingDisplay: 'missing-parent',
      incomingDisplay: 'Sire Two',
    });

    const sameAlias = (existingId: string, incomingId: string) =>
      buildAnimalContradictions(
        makeAnimal('kid', { name: 'Kid', sireId: existingId }),
        makeAnimal('kid', { name: 'Kid', sireId: incomingId }),
        { ...profileOptions(), allKnownAnimalsById: known }
      );
    expect(sameAlias('p1', 'p1')).toEqual([]);
    expect(sameAlias('p1', 'p3')).toEqual([]);
    expect(sameAlias('p4', 'p5')).toEqual([]);
    expect(sameAlias('p6', 'p7')).toEqual([]);
    expect(sameAlias('p8', 'p9').map((row) => row.field)).toEqual(['sireId']);
  });
});

describe('buildAnimalContradictions sex, birth date and weight', () => {
  it('reports sex, birth date and large weight differences', () => {
    const existing = makeAnimal('a1', {
      name: 'Ruby',
      sex: 'Female',
      birthDateIso: '2024-01-01',
      weightGrams: 4000,
    });
    const incoming = makeAnimal('a1', {
      name: 'Ruby',
      sex: 'Male',
      birthDateIso: '2024-02-02',
      weightGrams: 4100,
    });
    const fields = buildAnimalContradictions(existing, incoming, profileOptions()).map(
      (row) => row.field
    );
    expect(fields).toEqual(['sex', 'birthDateIso', 'weightGrams']);
  });

  it('returns null for a row fold with no real disagreement and a conflict otherwise', () => {
    const same = makeAnimal('a1', { name: 'Ruby', tattoo: 'R1', breed: 'New Zealand' });
    expect(
      rowFoldConflict(
        same,
        {
          name: 'ruby',
          tattoo: 'R1',
          sex: 'Unknown',
          birthDateIso: '2025-01-01',
          breed: 'New Zealand',
          variety: 'Red',
          weightGrams: 4000,
          registrationNumber: '',
        },
        'Name',
        profileOptions()
      )
    ).toBeNull();
    const fold = rowFoldConflict(
      same,
      {
        name: 'Ruby Two',
        tattoo: 'R1',
        sex: 'Unknown',
        birthDateIso: '2025-01-01',
        breed: 'New Zealand',
        variety: 'Red',
        weightGrams: 4000,
        registrationNumber: '',
      },
      'Name',
      profileOptions()
    );
    expect(fold).toMatchObject({
      animalId: 'a1',
      rowFold: true,
      matchedBy: 'Name',
    });
  });
});

describe('resolveAnimalsWithConflictChoices row folds, combines and cycles', () => {
  it('uses incoming text when the incoming value already contains the existing value', () => {
    const snapshot = makeEmptySnapshot({
      animals: [makeAnimal('a1', { name: 'Ruby', notes: 'Calm' })],
    });
    const [resolved] = resolveAnimalsWithConflictChoices(
      [makeAnimal('a1', { name: 'Ruby', notes: 'Calm and gentle' })],
      snapshot,
      { 'a1::notes': 'combine' }
    );
    expect(resolved.notes).toBe('Calm and gentle');
  });
  it('combines notes by containment and by joining when both sides differ', () => {
    const existing = makeAnimal('a1', { name: 'Ruby', notes: 'Calm and gentle' });
    const snapshot = makeEmptySnapshot({ animals: [existing] });
    const result = resolveAnimalsWithConflictChoices(
      [
        makeAnimal('a1', { name: 'Ruby', notes: 'gentle' }),
        makeAnimal('a1', { name: 'Ruby', notes: 'Calm' }),
        makeAnimal('a1', { name: 'Ruby', notes: 'Gentle at shows' }),
      ],
      snapshot,
      { 'a1::notes': 'combine' }
    );
    expect(result.map((animal) => animal.notes)).toEqual([
      'Calm and gentle',
      'Calm and gentle',
      'Calm and gentle · Gentle at shows',
    ]);
  });

  it('applies an incoming row-fold choice from the preview conflict and clears a parent cycle', () => {
    const existing = makeAnimal('a1', { name: 'Saved Name', species: 'Rabbit' });
    const foldIncoming = makeAnimal('a1', { name: 'Second Row' });
    const rowFold: AnimalImportConflict = {
      animalId: 'a1',
      species: 'Rabbit',
      displayName: 'Saved Name',
      displayTag: 'A1',
      matchedBy: 'Name',
      existingAnimal: existing,
      incomingAnimal: foldIncoming,
      contradictions: [
        {
          field: 'name',
          label: 'Name',
          existingDisplay: 'Saved Name',
          incomingDisplay: 'First Row',
          supportsCombine: false,
          defaultChoice: 'existing',
        },
      ],
      rowFold: true,
    };
    const duplicateFold: AnimalImportConflict = {
      ...rowFold,
      incomingAnimal: makeAnimal('a1', { name: 'Ignored Duplicate Row' }),
    };
    const cycleA = makeAnimal('a2', { name: 'A2', species: 'Rabbit', sireId: 'a3' });
    const cycleB = makeAnimal('a3', { name: 'A3', species: 'Rabbit', damId: 'a2' });
    const otherSpecies = makeAnimal('s1', { name: 'Sheep One', species: 'Sheep', sireId: 'a2' });
    const damEqualsSire = makeAnimal('a4', { name: 'A4', species: 'Rabbit', sireId: 'a2', damId: 'a2' });
    const result = resolveAnimalsWithConflictChoices(
      [makeAnimal('a5', { name: 'New', species: 'Rabbit' }), makeAnimal('a1', { name: 'First Row' }), cycleA, cycleB, otherSpecies, damEqualsSire],
      makeEmptySnapshot({ animals: [existing, makeAnimal('a4', { name: 'Existing A4' })] }),
      { 'a1::name': 'incoming' },
      [rowFold, duplicateFold]
    );
    expect(result.find((animal) => animal.id === 'a1')?.name).toBe('Second Row');
    const resolvedA = result.find((animal) => animal.id === 'a2');
    const resolvedB = result.find((animal) => animal.id === 'a3');
    expect(resolvedA?.sireId).toBe('');
    expect(resolvedB?.damId).toBe('a2');
    expect(result.find((animal) => animal.id === 'a4')).toMatchObject({ sireId: 'a2', damId: '' });
  });
});

describe('sample-parent impact and choices', () => {
  const seedSire = makeAnimal('seed-rabbit-sire', { name: 'Sample Sire', tattoo: 'SMP-1', sex: 'Male' });
  const seedDam = makeAnimal('seed-rabbit-dam', { name: 'Sample Dam', tattoo: 'SMP-2', sex: 'Female' });

  it('returns null when no existing or incoming animal touches sample data', () => {
    expect(
      sampleParentImpactFor(
        [makeAnimal('barn-1', { name: 'Barn One' })],
        [makeAnimal('univ-1', { name: 'Import One' })],
        ['Rabbit']
      )
    ).toBeNull();
  });

  it('describes matched samples, sample parents, sample-name matches, breedings and descendants', () => {
    const existing = [
      seedSire,
      makeAnimal('barn-kid', { name: 'Barn Kid', sireId: 'seed-rabbit-sire' }),
      makeAnimal('barn-sheep', { name: 'Barn Sheep', species: 'Sheep', sireId: 'seed-rabbit-sire' }),
    ];
    const incoming = [
      makeAnimal('seed-rabbit-takeover', { name: 'Takeover', tattoo: 'T-1' }),
      makeAnimal('univ-kid', { name: 'Kid One', sireId: 'seed-rabbit-sire' }),
      makeAnimal('univ-name-match', { name: 'sample sire', tattoo: '' }),
      makeAnimal('univ-two', { name: 'Kid Two', damId: 'seed-rabbit-dam' }),
      makeAnimal('univ-three', { name: 'Kid Three', sireId: 'seed-rabbit-sire' }),
      makeAnimal('univ-four', { name: 'Kid Four', sireId: 'seed-rabbit-sire' }),
      makeAnimal('univ-five', { name: 'Kid Five', sireId: 'seed-rabbit-sire' }),
    ];
    const impact = sampleParentImpactFor(existing, incoming, ['Rabbit'], [
      makeBreeding('b-sample', { sireId: 'seed-rabbit-sire' }),
      makeBreeding('b-plain', { sireId: 'univ-kid', damId: 'other' }),
    ]);
    expect(impact).not.toBeNull();
    expect(impact!.breedingCount).toBe(2);
    expect(impact!.existingDescendantNames).toEqual(['Barn Kid']);
    expect(impact!.animals).toEqual(
      expect.arrayContaining([
        expect.objectContaining({ name: 'Takeover', matchedSampleItself: true }),
        expect.objectContaining({ name: 'Kid One', sampleParentNames: ['Sample Sire'] }),
        expect.objectContaining({ name: 'sample sire', nameMatchesSample: true }),
      ])
    );
    expect(impact!.warning).toContain('imported animal');
    expect(impact!.warning).toContain('and ');
    expect(impact!.warning).toContain('imported breeding');
    expect(impact!.warning).toContain('1 animal already here (Barn Kid)');
    expect(impact!.warning).toContain('Nothing flagged is deleted.');
  });

  it('flags a sample parent name with the missing parent id fallback and warns for breedings only', () => {
    const nameless = makeAnimal('seed-rabbit-noname', { name: '', tattoo: '', sex: 'Male' });
    const existing = [seedSire, seedDam, nameless];
    const impact = sampleParentImpactFor(
      existing,
      [makeAnimal('seed-rabbit-other', { name: 'Other', sireId: 'seed-rabbit-noname' })],
      ['Rabbit']
    );
    expect(impact!.animals[0].sampleParentNames).toEqual(['seed-rabbit-noname']);

    const breedingOnly = sampleParentImpactFor(
      [seedSire, seedDam],
      [],
      ['Rabbit'],
      [makeBreeding('b-only', { damId: 'seed-rabbit-dam' })]
    );
    expect(breedingOnly).toMatchObject({
      animals: [],
      breedingCount: 1,
      existingDescendantNames: [],
    });
    expect(breedingOnly!.warning).toContain('imported breeding');

    const descendantsOnly = sampleParentImpactFor(
      [seedSire, makeAnimal('barn-kid', { name: 'Barn Kid', sireId: 'seed-rabbit-sire' })],
      [],
      ['Rabbit']
    );
    expect(descendantsOnly).toMatchObject({ animals: [], breedingCount: 0 });
    expect(descendantsOnly!.existingDescendantNames).toEqual(['Barn Kid']);
  });

  it('merges sample impacts and dedupes animals, names and warnings', () => {
    expect(mergeSampleParentImpacts([null, undefined])).toBeNull();
    const one: SampleParentImportImpact = {
      animals: [
        {
          animalId: 'a1',
          name: 'Kid',
          tattoo: '',
          matchedSampleItself: false,
          nameMatchesSample: false,
          sampleParentNames: ['Sample Sire'],
        },
      ],
      breedingCount: 1,
      existingDescendantNames: ['Barn Kid'],
      warning: 'Warning one.',
    };
    const two: SampleParentImportImpact = {
      animals: [
        {
          animalId: 'a1',
          name: 'Kid copy',
          tattoo: '',
          matchedSampleItself: false,
          nameMatchesSample: false,
          sampleParentNames: ['Sample Sire'],
        },
      ],
      breedingCount: 2,
      existingDescendantNames: ['Barn Kid', 'Second Kid'],
      warning: 'Warning two.',
    };
    expect(mergeSampleParentImpacts([null, one, two!])).toEqual({
      animals: [two.animals[0]],
      breedingCount: 3,
      existingDescendantNames: ['Barn Kid', 'Second Kid'],
      warning: 'Warning one. Warning two.',
    });
  });

  it('returns the untouched base when there is no sample impact', () => {
    const animal = makeAnimal('univ-plain', { name: 'Plain' });
    const result = applySampleParentImportChoice({
      existingAnimals: [makeAnimal('barn-1', { name: 'Barn' })],
      animals: [animal],
      breedings: [],
      choice: 'keep-mine',
    });
    expect(result.animals).toEqual([animal]);
    expect(result.clearedParentLinks).toBe(0);
  });

  it('keeps mine with a remapped sample row, clears outside sample links and remaps/drops breedings', () => {
    const existing = [seedSire];
    const takeover = makeAnimal('seed-rabbit-takeover', { name: 'Takeover', tattoo: 'T-1' });
    const outsideKid = makeAnimal('univ-outside', { name: 'Outside Kid', sireId: 'seed-rabbit-sire' });
    const child = makeAnimal('univ-child', {
      name: 'Child',
      sireId: 'seed-rabbit-takeover',
      damId: 'univ-parent',
    });
    const parent = makeAnimal('univ-parent', { name: 'Parent', sex: 'Female' });
    const drop = makeBreeding('drop', { sireId: 'seed-rabbit-sire', damId: 'univ-parent' });
    const remap = makeBreeding('remap', { sireId: 'seed-rabbit-takeover', damId: 'univ-parent' });
    const keep = makeBreeding('keep', { sireId: 'univ-parent', damId: 'univ-parent' });
    const result = applySampleParentImportChoice({
      existingAnimals: existing,
      animals: [takeover, outsideKid, child, parent],
      breedings: [drop, remap, keep],
      choice: 'keep-mine',
    });
    const newId = result.idRemap.get('seed-rabbit-takeover');
    expect(newId).toBeDefined();
    expect(result.animals.find((a) => a.id === 'univ-outside')?.sireId).toBe('');
    expect(result.clearedParentLinks).toBe(1);
    expect(result.animals.find((a) => a.id === 'univ-child')).toMatchObject({
      sireId: newId,
      damId: 'univ-parent',
    });
    expect(result.breedings.map((b) => b.id)).toEqual(['remap', 'keep']);
    expect(result.breedings[0]).toMatchObject({ sireId: newId, damId: 'univ-parent' });
    expect(result.breedings[1]).toBe(keep);
    expect(result.droppedBreedings).toBe(1);
  });

  it('keeps as sample walks breeding sample parents and skip removes flagged links and breedings', () => {
    const existing = [seedSire];
    const kid = makeAnimal('univ-kid', { name: 'RealKid', sireId: 'seed-rabbit-sire' });
    const breeding = makeBreeding('b-sample', { sireId: 'seed-rabbit-sire', damId: 'univ-dam' });
    const kept = applySampleParentImportChoice({
      existingAnimals: existing,
      animals: [kid],
      breedings: [breeding],
      choice: 'keep-as-sample',
    });
    expect(kept.keepSampleAnimalIds.has('seed-rabbit-sire')).toBe(true);
    expect(kept.animals[0].sireId).toBe('seed-rabbit-sire');

    const nameMatchParent = makeAnimal('univ-name', { name: 'sample sire', tattoo: '' });
    const childOfFlagged = makeAnimal('univ-child', { name: 'Child', damId: 'univ-name' });
    const skipped = applySampleParentImportChoice({
      existingAnimals: existing,
      animals: [kid, nameMatchParent, childOfFlagged],
      breedings: [
        breeding,
        makeBreeding('b-unrelated', { sireId: 'univ-other', damId: 'univ-dam' }),
      ],
      choice: 'skip',
    });
    expect(skipped.animals.map((a) => a.id)).toEqual(['univ-child']);
    expect(skipped.animals[0].damId).toBe('');
    expect(skipped.breedings.map((b) => b.id)).toEqual(['b-unrelated']);
    expect(skipped.droppedBreedings).toBe(1);
  });
});

describe('sanitizeImportedPedigreeLinks', () => {
  it('clears self-parent, same-parent, bad weight, bad legs and future dates with warnings', () => {
    const parent = makeAnimal('p1', { name: 'Parent', sex: 'Male' });
    const animal = makeAnimal('self', {
      name: '',
      tattoo: '',
      sireId: 'self',
      weightGrams: Number.NaN,
      legsCount: -1,
      birthDateIso: '2999-01-01',
    });
    const warnings = sanitizeImportedPedigreeLinks([animal], [parent]);
    expect(animal.sireId).toBe('');
    expect(animal.weightGrams).toBe(0);
    expect(animal.legsCount).toBe(0);
    expect(warnings.join('\n')).toContain('self: names itself as a parent; link left blank.');
    expect(warnings.join('\n')).toContain('self: future birth date 2999-01-01.');
    expect(warnings.join('\n')).toContain('self: impossible weight left at 0.');

    const heavy = makeAnimal('heavy', { weightGrams: 6_000_000, legsCount: 1000 });
    sanitizeImportedPedigreeLinks([heavy]);
    expect(heavy.weightGrams).toBe(0);
    expect(heavy.legsCount).toBe(0);

    const same = makeAnimal('same', { name: 'Same', sireId: 'p', damId: 'p', birthDateIso: '2025-01-01' });
    const olderParent = makeAnimal('p', {
      name: 'Parent',
      sex: 'Female',
      birthDateIso: '2026-01-01',
    });
    const sameWarnings = sanitizeImportedPedigreeLinks([same], [olderParent]);
    expect(same.damId).toBe('');
    expect(sameWarnings.join('\n')).toContain('same animal as sire and dam; dam link left blank.');
    expect(sameWarnings.join('\n')).toContain('Parent is Female but named sire of Same.');
    expect(sameWarnings.join('\n')).toContain('is born before its sire');
  });

  it('clears a pedigree cycle and ignores a parent that is not in the herd', () => {
    const a = makeAnimal('a', { name: 'A', sireId: 'b' });
    const b = makeAnimal('b', { name: 'B', damId: 'a' });
    const missing = makeAnimal('m', { name: 'M', sireId: 'not-found' });
    const warnings = sanitizeImportedPedigreeLinks([a, b, missing]);
    expect(a.sireId).toBe('');
    expect(b.damId).toBe('a');
    expect(missing.sireId).toBe('not-found');
    expect(warnings.join('\n')).toContain('A: pedigree cycle; sire link left blank.');

    const damCycleA = makeAnimal('ca', { name: 'CA', damId: 'cb' });
    const damCycleB = makeAnimal('cb', { name: 'CB', sireId: 'ca' });
    const damWarnings = sanitizeImportedPedigreeLinks([damCycleA, damCycleB]);
    expect(damCycleA.damId).toBe('');
    expect(damWarnings.join('\n')).toContain('CA: pedigree cycle; dam link left blank.');
  });
});
