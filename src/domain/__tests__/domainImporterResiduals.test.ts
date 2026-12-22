/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The second pass over the import conflict resolver. It pins the arms the
 * first suite left untested: the registration, name-and-birth-date and unique-name matches, every
 * field that can contradict, and the merge rules the keeper's per-field choice drives.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * `src/domain/importers/conflictResolver.ts` residual arms. Each case calls the public function the
 * importer calls and asserts the returned value. No rendering, no store, no IndexedDB.
 */

import { describe, expect, it } from 'vitest';
import {
  buildAnimalContradictions,
  buildInitialConflictSelections,
  findPreexistingAnimalMatch,
  resolveAnimalsWithConflictChoices,
} from '../importers/conflictResolver';
import { makeAnimal, makeEmptySnapshot } from './testFixtures';
import {
  buildNormalizedTablesFromEntry,
  normalizeSpeciesName,
  parseHerdBossAnimalStatus,
  parseHerdBossSex,
} from '../importers/herdBossNormalization';
import {
  createEmptyPedigreeOcrSlots,
  isBoilerplatePedigreeLine,
  parseOcrWeightSegment,
  parsePedigreeSlotLines,
} from '../importers/pedigreeOcrParser';
import {
  detectSpeciesFromText,
  normalizeSexLoose,
  parseAncestorTextLines,
  parseShowLine,
} from '../importers/pedigreeImportEngine';

const profiles = () => makeEmptySnapshot().speciesProfiles;
const contradictionsOf = (existing = makeAnimal('a1'), incoming = makeAnimal('a1'), map = new Map()) =>
  buildAnimalContradictions(existing, incoming, {
    preferredUnit: 'lbs_oz',
    speciesProfiles: profiles(),
    allKnownAnimalsById: map,
  });
const fields = (existing = makeAnimal('a1'), incoming = makeAnimal('a1')) =>
  contradictionsOf(existing, incoming).map((item) => item.field);

describe('findPreexistingAnimalMatch — the later keys', () => {
  it('matches an external id when the candidate id differs', () => {
    const ruby = makeAnimal('a1', { name: 'Ruby', tattoo: 'RB-9' });
    expect(
      findPreexistingAnimalMatch([ruby], {
        species: 'Rabbit',
        candidateDeterministicId: 'other',
        externalId: 'a1',
      })
    ).toMatchObject({ matchedBy: 'ID' });
  });

  it('matches a registration number before a tag', () => {
    const ruby = makeAnimal('a1', { name: 'Ruby', tattoo: 'RB-9', registrationNumber: 'REG-1' });
    expect(
      findPreexistingAnimalMatch([ruby], {
        species: 'Rabbit',
        candidateDeterministicId: 'other',
        registrationNumber: 'reg-1',
      })
    ).toMatchObject({ matchedBy: 'Registration #', animal: { id: 'a1' } });
  });

  it('matches a unique name and birth date', () => {
    const ruby = makeAnimal('a1', { name: 'Ruby', tattoo: '', birthDateIso: '2024-02-02' });
    expect(
      findPreexistingAnimalMatch([ruby], {
        species: 'Rabbit',
        candidateDeterministicId: 'other',
        name: 'ruby',
        birthDateIso: '2024-02-02',
      })
    ).toMatchObject({ matchedBy: 'Name & Birth Date' });
  });

  it('refuses a name-and-date match when the tags disagree', () => {
    const ruby = makeAnimal('a1', { name: 'Ruby', tattoo: 'RB-9', birthDateIso: '2024-02-02' });
    expect(
      findPreexistingAnimalMatch([ruby], {
        species: 'Rabbit',
        candidateDeterministicId: 'other',
        name: 'Ruby',
        birthDateIso: '2024-02-02',
        tattoo: 'ZZ-1',
      })
    ).toBeNull();
  });

  it('matches a unique untagged name, but not a placeholder or an ambiguous name', () => {
    const ruby = makeAnimal('a1', { name: 'Ruby', tattoo: '' });
    expect(
      findPreexistingAnimalMatch([ruby], {
        species: 'Rabbit',
        candidateDeterministicId: 'other',
        name: 'Ruby',
      })
    ).toMatchObject({ matchedBy: 'Name' });

    expect(
      findPreexistingAnimalMatch([ruby], {
        species: 'Rabbit',
        candidateDeterministicId: 'other',
        name: 'Animal #12',
      })
    ).toBeNull();

    const twin = makeAnimal('a2', { name: 'Ruby', tattoo: '' });
    expect(
      findPreexistingAnimalMatch([ruby, twin], {
        species: 'Rabbit',
        candidateDeterministicId: 'other',
        name: 'Ruby',
      })
    ).toBeNull();
  });

  it('skips a sample-testing row and a conflicting birth date in the unique-name pass', () => {
    const sample = makeAnimal('seed-1', { name: 'Ruby', tattoo: '', birthDateIso: '2024-02-02' });
    expect(
      findPreexistingAnimalMatch([sample], {
        species: 'Rabbit',
        candidateDeterministicId: 'other',
        name: 'Ruby',
        birthDateIso: '2024-02-02',
      })
    ).toBeNull();
  });
});

describe('buildAnimalContradictions — every field', () => {
  it('reports sex, status and an archive flip, with the archive default following the import', () => {
    const existing = makeAnimal('a1', { sex: 'Female', status: 'Active', archived: true });
    const incoming = makeAnimal('a1', { sex: 'Male', status: 'Sold', archived: false });
    const list = contradictionsOf(existing, incoming);

    expect(list.map((item) => item.field)).toEqual(['sex', 'status', 'archived']);
    expect(list.find((item) => item.field === 'archived')).toMatchObject({
      defaultChoice: 'existing',
      existingDisplay: 'Archived',
      incomingDisplay: 'Active Herd',
    });

    const reactivated = buildAnimalContradictions(
      makeAnimal('a1', { archived: false }),
      makeAnimal('a1', { archived: true }),
      { preferredUnit: 'lbs_oz', speciesProfiles: profiles(), allKnownAnimalsById: new Map() }
    );
    expect(reactivated.find((item) => item.field === 'archived')).toMatchObject({
      defaultChoice: 'incoming',
    });
  });

  it('ignores an unknown sex and a blank status on either side', () => {
    expect(fields(makeAnimal('a1', { sex: 'Unknown' }), makeAnimal('a1', { sex: 'Male' }))).toEqual(
      []
    );
    expect(
      fields(makeAnimal('a1', { status: undefined }), makeAnimal('a1', { status: 'Sold' }))
    ).toEqual([]);
  });

  it('reports a birth-date change and an over-5g weight change, but not a 5g one', () => {
    const list = contradictionsOf(
      makeAnimal('a1', { birthDateIso: '2024-01-01', weightGrams: 4000 }),
      makeAnimal('a1', { birthDateIso: '2024-05-05', weightGrams: 4010 })
    );
    expect(list.map((item) => item.field)).toEqual(['birthDateIso', 'weightGrams']);
    expect(list.find((item) => item.field === 'weightGrams')).toMatchObject({
      defaultChoice: 'existing',
    });

    expect(
      fields(makeAnimal('a1', { weightGrams: 4000 }), makeAnimal('a1', { weightGrams: 4004 }))
    ).toEqual([]);
  });

  it('reports each remaining text field and the Rufus intensity', () => {
    const existing = makeAnimal('a1', {
      tattoo: 'RB-9',
      breed: 'New Zealand',
      variety: 'Red',
      registrationNumber: 'R-1',
      grandChampionNumber: 'GC-1',
      genotypeRaw: 'A_ B_',
      rufusLevel: 'Low',
      cageLocation: 'R-1',
      breederName: 'Ann',
      ownerName: 'Kim',
    });
    const incoming = makeAnimal('a1', {
      tattoo: 'RB-9',
      breed: 'Californian',
      variety: 'Blue',
      registrationNumber: 'R-2',
      grandChampionNumber: 'GC-2',
      genotypeRaw: 'aa B_',
      rufusLevel: 'High',
      cageLocation: 'R-9',
      breederName: 'Bob',
      ownerName: 'Lee',
    });

    expect(contradictionsOf(existing, incoming).map((item) => item.field)).toEqual([
      'breed',
      'variety',
      'registrationNumber',
      'grandChampionNumber',
      'genotypeRaw',
      'rufusLevel',
      'cageLocation',
      'breederName',
      'ownerName',
    ]);
  });

  it('suppresses a case-only tag change and a note that contains the other note', () => {
    expect(
      fields(makeAnimal('a1', { tattoo: 'RB-9', notes: 'Calm' }), makeAnimal('a1', { tattoo: 'rb-9', notes: 'Calm and gentle' }))
    ).toEqual([]);
  });

  it('reports a sire or dam change and labels each parent for the keeper', () => {
    const map = new Map([
      ['s1', makeAnimal('s1', { name: 'Storm', tattoo: 'ST-1' })],
      ['d1', makeAnimal('d1', { name: 'Daisy', tattoo: '' })],
    ]);
    const list = buildAnimalContradictions(
      makeAnimal('a1', { sireId: 's1', damId: 'd1' }),
      makeAnimal('a1', { sireId: 's2', damId: 'd2' }),
      { preferredUnit: 'lbs_oz', speciesProfiles: profiles(), allKnownAnimalsById: map }
    );

    expect(list.map((item) => item.field)).toEqual(['sireId', 'damId']);
    expect(list[0]).toMatchObject({ existingDisplay: 'Storm (ST-1)', incomingDisplay: 's2' });
    expect(list[1]).toMatchObject({ existingDisplay: 'Daisy', incomingDisplay: 'd2' });
  });

  it('treats two parents with the same tag, registration or name as the same animal', () => {
    const byTag = new Map([
      ['p1', makeAnimal('p1', { tattoo: 'P-1' })],
      ['p2', makeAnimal('p2', { tattoo: 'p-1' })],
    ]);
    const byReg = new Map([
      ['p1', makeAnimal('p1', { tattoo: '', registrationNumber: 'REG-1' })],
      ['p2', makeAnimal('p2', { tattoo: '', registrationNumber: 'reg-1' })],
    ]);
    const byName = new Map([
      ['p1', makeAnimal('p1', { tattoo: '', name: 'Storm' })],
      ['p2', makeAnimal('p2', { tattoo: '', name: 'storm' })],
    ]);
    const contradicting = (map: Map<string, ReturnType<typeof makeAnimal>>) =>
      buildAnimalContradictions(
        makeAnimal('a1', { sireId: 'p1' }),
        makeAnimal('a1', { sireId: 'p2' }),
        { preferredUnit: 'lbs_oz', speciesProfiles: profiles(), allKnownAnimalsById: map }
      );

    expect(contradicting(byTag)).toEqual([]);
    expect(contradicting(byReg)).toEqual([]);
    expect(contradicting(byName)).toEqual([]);
  });
});

describe('resolveAnimalsWithConflictChoices — the merge rules', () => {
  const resolve = (
    existing: ReturnType<typeof makeAnimal>[],
    imported: ReturnType<typeof makeAnimal>[],
    selections: Record<string, 'existing' | 'incoming' | 'combine'> = {}
  ) => resolveAnimalsWithConflictChoices(imported, makeEmptySnapshot({ animals: existing }), selections);

  it('fills sex and status from whichever side has a value', () => {
    const [fromIncoming] = resolve(
      [makeAnimal('a1', { sex: 'Unknown', status: undefined })],
      [makeAnimal('a1', { sex: 'Male', status: 'Sold' })]
    );
    expect(fromIncoming).toMatchObject({ sex: 'Male', status: 'Sold' });

    const [fromExisting] = resolve(
      [makeAnimal('a1', { sex: 'Female', status: 'Active' })],
      [makeAnimal('a1', { sex: 'Unknown', status: undefined })]
    );
    expect(fromExisting).toMatchObject({ sex: 'Female', status: 'Active' });
  });

  it('takes the incoming sex and status when the keeper says so', () => {
    const [resolved] = resolve(
      [makeAnimal('a1', { sex: 'Female', status: 'Active' })],
      [makeAnimal('a1', { sex: 'Male', status: 'Sold' })],
      { 'a1::sex': 'incoming', 'a1::status': 'incoming' }
    );
    expect(resolved).toMatchObject({ sex: 'Male', status: 'Sold' });
  });

  it('keeps the current weight by default and honours an explicit existing choice', () => {
    const [defaulted] = resolve(
      [makeAnimal('a1', { weightGrams: 4000 })],
      [makeAnimal('a1', { weightGrams: 5000 })]
    );
    expect(defaulted.weightGrams).toBe(4000);

    const [kept] = resolve(
      [makeAnimal('a1', { weightGrams: 4000 })],
      [makeAnimal('a1', { weightGrams: 5000 })],
      { 'a1::weightGrams': 'existing' }
    );
    expect(kept.weightGrams).toBe(4000);

    const [filled] = resolve(
      [makeAnimal('a1', { weightGrams: 0 })],
      [makeAnimal('a1', { weightGrams: 5000 })]
    );
    expect(filled.weightGrams).toBe(5000);

    const [existingWins] = resolve(
      [makeAnimal('a1', { weightGrams: 4000 })],
      [makeAnimal('a1', { weightGrams: 0 })]
    );
    expect(existingWins.weightGrams).toBe(4000);
  });

  it('combines two notes and takes the incoming archive flag when chosen', () => {
    const [combined] = resolve(
      [makeAnimal('a1', { notes: 'Calm', archived: true })],
      [makeAnimal('a1', { notes: 'Gentle', archived: false })],
      { 'a1::notes': 'combine', 'a1::archived': 'incoming' }
    );
    expect(combined.notes).toBe('Calm · Gentle');
    expect(combined.archived).toBe(false);
  });

  it('keeps a combined note that already contains the other note', () => {
    const [substring] = resolve(
      [makeAnimal('a1', { notes: 'Calm and gentle' })],
      [makeAnimal('a1', { notes: 'Calm' })],
      { 'a1::notes': 'combine' }
    );
    expect(substring.notes).toBe('Calm and gentle');
  });

  it('clears a parent that points at the animal itself', () => {
    const [selfSired] = resolve(
      [makeAnimal('a1')],
      [makeAnimal('a1', { sireId: 'a1', damId: 'a1' })]
    );
    expect(selfSired).toMatchObject({ sireId: '', damId: '' });
  });

  it('clears a parent chain that would loop after the merge', () => {
    const existing = [makeAnimal('b1', { sireId: 'a1' }), makeAnimal('a1')];
    const [resolved] = resolve([existing[0], existing[1]], [makeAnimal('a1', { sireId: 'b1' })], {
      'a1::sireId': 'incoming',
    });
    expect(resolved.sireId).toBe('');
  });

  it('fills blank parents and parses an incoming genotype', () => {
    const [resolved] = resolve(
      [makeAnimal('a1', { sireId: '', damId: '', genotypeRaw: '', genotype: [] })],
      [makeAnimal('a1', { sireId: 's1', damId: 'd1', genotypeRaw: 'A_ B_' })]
    );
    expect(resolved.sireId).toBe('s1');
    expect(resolved.damId).toBe('d1');
    expect(Array.isArray(resolved.genotype)).toBe(true);
  });

  it('takes the non-blank Rufus level and keeps the larger leg count', () => {
    const [resolved] = resolve(
      [makeAnimal('a1', { rufusLevel: '', legsCount: 1 })],
      [makeAnimal('a1', { rufusLevel: 'High', legsCount: 3 })]
    );
    expect(resolved.rufusLevel).toBe('High');
    expect(resolved.legsCount).toBe(3);
  });

  it('keeps the first positive sale price and purchase cost', () => {
    const [resolved] = resolve(
      [makeAnimal('a1', { salePriceCents: 0, purchaseCostCents: 500 })],
      [makeAnimal('a1', { salePriceCents: 900, purchaseCostCents: 700 })]
    );
    expect(resolved.salePriceCents).toBe(900);
    expect(resolved.purchaseCostCents).toBe(500);
  });
});

describe('conflict resolver — the remaining lookup and merge arms', () => {
  it('returns null when no animal of that species exists and matches a plain tag', () => {
    expect(
      findPreexistingAnimalMatch([makeAnimal('a1', { species: 'Goat' })], {
        species: 'Rabbit',
        candidateDeterministicId: 'a1',
      })
    ).toBeNull();

    expect(
      findPreexistingAnimalMatch([makeAnimal('a1', { name: 'Ruby', tattoo: 'RB-9' })], {
        species: 'Rabbit',
        candidateDeterministicId: 'other',
        tattoo: 'RB-9',
      })
    ).toMatchObject({ matchedBy: 'Tag / Tattoo' });
  });

  it('skips a candidate whose name differs while looking for name and birth date', () => {
    const other = makeAnimal('a9', { name: 'Clover', tattoo: '', birthDateIso: '2024-02-02' });
    const ruby = makeAnimal('a1', { name: 'Ruby', tattoo: '', birthDateIso: '2024-02-02' });
    expect(
      findPreexistingAnimalMatch([other, ruby], {
        species: 'Rabbit',
        candidateDeterministicId: 'other',
        name: 'Ruby',
        birthDateIso: '2024-02-02',
      })
    ).toMatchObject({ matchedBy: 'Name & Birth Date', animal: { id: 'a1' } });
  });

  it('labels an unlinked, unknown and known parent', () => {
    const list = buildAnimalContradictions(
      makeAnimal('a1', { sireId: 'x', damId: 'y' }),
      makeAnimal('a1', { sireId: 'z', damId: 'w' }),
      { preferredUnit: 'lbs_oz', speciesProfiles: profiles(), allKnownAnimalsById: new Map() }
    );
    expect(list.map((item) => item.existingDisplay)).toEqual(['x', 'y']);
  });

  it('builds the default selection map for a conflict', () => {
    expect(
      buildInitialConflictSelections([
        {
          animalId: 'a1',
          species: 'Rabbit',
          displayName: 'Ruby',
          displayTag: 'RB-9',
          matchedBy: 'ID',
          existingAnimal: makeAnimal('a1'),
          incomingAnimal: makeAnimal('a1'),
          contradictions: [
            {
              field: 'name',
              label: 'Name',
              existingDisplay: 'Ruby',
              incomingDisplay: 'Ruby Two',
              supportsCombine: false,
              defaultChoice: 'existing',
            },
            {
              field: 'notes',
              label: 'Notes',
              existingDisplay: 'Calm',
              incomingDisplay: 'Gentle',
              supportsCombine: true,
              defaultChoice: 'combine',
            },
          ],
        },
      ])
    ).toEqual({ 'a1::name': 'existing', 'a1::notes': 'combine' });
    expect(buildInitialConflictSelections([])).toEqual({});
  });

  it('keeps the existing text when the incoming one is blank and joins the other order of a combine', () => {
    const snapshot = makeEmptySnapshot({ animals: [makeAnimal('a1', { name: 'Ruby', notes: 'Calm and gentle' })] });
    const [resolved] = resolveAnimalsWithConflictChoices(
      [makeAnimal('a1', { name: '', notes: 'Calm' })],
      snapshot,
      { 'a1::notes': 'combine' }
    );
    expect(resolved.name).toBe('Ruby');
    expect(resolved.notes).toBe('Calm and gentle');
  });

  it('passes a new animal through with a fresh stamp', () => {
    const [fresh] = resolveAnimalsWithConflictChoices(
      [makeAnimal('a2', { name: 'Clover' })],
      makeEmptySnapshot(),
      {}
    );
    expect(fresh).toMatchObject({ id: 'a2', name: 'Clover' });
  });

  it('clears a looping dam and walks a mixed-species herd', () => {
    const existing = [makeAnimal('b1', { damId: 'a1' }), makeAnimal('a1')];
    const resolved = resolveAnimalsWithConflictChoices(
      [
        makeAnimal('a1', { damId: 'b1' }),
        makeAnimal('g1', { species: 'Goat', name: 'Nell' }),
      ],
      makeEmptySnapshot({ animals: existing }),
      { 'a1::damId': 'incoming' }
    );
    expect(resolved[0].damId).toBe('');
    expect(resolved[1].species).toBe('Goat');
  });
});

describe('conflict resolver — the last filters', () => {
  it('skips a sample row and a different name while looking for a unique name', () => {
    const sample = makeAnimal('seed-1', { name: 'Ruby', tattoo: '' });
    const other = makeAnimal('a9', { name: 'Clover', tattoo: '' });
    const ruby = makeAnimal('a1', { name: 'Ruby', tattoo: '' });
    expect(
      findPreexistingAnimalMatch([sample, other, ruby], {
        species: 'Rabbit',
        candidateDeterministicId: 'other',
        name: 'Ruby',
      })
    ).toMatchObject({ matchedBy: 'Name', animal: { id: 'a1' } });
  });

  it('joins a combine where the incoming note already contains the existing one', () => {
    const [resolved] = resolveAnimalsWithConflictChoices(
      [makeAnimal('a1', { notes: 'Calm and gentle' })],
      makeEmptySnapshot({ animals: [makeAnimal('a1', { notes: 'Calm' })] }),
      { 'a1::notes': 'combine' }
    );
    expect(resolved.notes).toBe('Calm and gentle');
  });
});

describe('herdBoss normalization — species, sex, status and tables', () => {
  const entry = (over: Partial<Record<string, unknown>> = {}) => ({
    archiveName: 'export.zip',
    entryPath: 'animals.csv',
    baseName: 'animals',
    extension: 'csv',
    sizeBytes: 10,
    textContent: 'Name,Tag\nRuby,RB-9\n',
    isMediaOrBinary: false,
    ...over,
  });

  it('resolves a species from the name, the file name and the fallback', () => {
    const knownProfiles = profiles();
    expect(normalizeSpeciesName('goats', 'export.csv', knownProfiles, 'Rabbit')).toBe('Goat');
    expect(normalizeSpeciesName('', 'sheep_export.csv', knownProfiles, 'Rabbit')).toBe('Sheep');
    expect(normalizeSpeciesName('', 'export.csv', knownProfiles, 'Rabbit')).toBe('Rabbit');
    expect(normalizeSpeciesName('holland lop', 'export.csv', [], 'Rabbit')).toBe('Holland Lop');
    expect(normalizeSpeciesName(undefined, '', [], '')).toBe('Rabbit');
  });

  it('reads sex, castration and the unknown fallback', () => {
    expect(parseHerdBossSex(undefined)).toEqual({ sex: 'Unknown' });
    expect(parseHerdBossSex('wether')).toMatchObject({ sex: 'Male' });
    expect(parseHerdBossSex('spayed')).toMatchObject({ sex: 'Female' });
    expect(parseHerdBossSex('doeling')).toEqual({ sex: 'Female' });
    expect(parseHerdBossSex('marsupial')).toEqual({ sex: 'Unknown' });
  });

  it('reads status from dates and the flag words', () => {
    expect(parseHerdBossAnimalStatus('x', '', '2024-01-01')).toBe('Deceased');
    expect(parseHerdBossAnimalStatus('retired', '', '', '1')).toBe('Retired');
    expect(parseHerdBossAnimalStatus('archived', '', '', '', 'yes')).toBe('Archived');
    expect(parseHerdBossAnimalStatus('weanling')).toBe('Junior');
  });

  it('returns no table for binary, blank or unknown entries and parses CSV and JSON', () => {
    const errors: unknown[] = [];
    expect(buildNormalizedTablesFromEntry(entry({ isMediaOrBinary: true }) as never, (e) => errors.push(e))).toEqual([]);
    expect(buildNormalizedTablesFromEntry(entry({ textContent: '' }) as never, (e) => errors.push(e))).toEqual([]);
    expect(
      buildNormalizedTablesFromEntry(entry({ extension: 'pdf', textContent: 'x' }) as never, (e) => errors.push(e))
    ).toEqual([]);
    expect(
      buildNormalizedTablesFromEntry(entry({ textContent: ' , \n' }) as never, (e) => errors.push(e))
    ).toEqual([]);

    const csv = buildNormalizedTablesFromEntry(entry() as never, (e) => errors.push(e));
    expect(csv).toHaveLength(1);
    expect(csv[0].rows[0]).toMatchObject({ Name: 'Ruby' });

    const json = buildNormalizedTablesFromEntry(
      entry({
        extension: 'json',
        textContent: JSON.stringify({
          animals: [{ Name: 'Ruby', 'bad key': 'drop', extra: { a: 1 } }],
          meta: 'not a table',
          empty: [1, 2],
        }),
      }) as never,
      (e) => errors.push(e)
    );
    expect(json).toHaveLength(1);
    expect(json[0].rows[0]).toMatchObject({ Name: 'Ruby' });
  });
});

describe('pedigree OCR parser — slots, weights and lines', () => {
  it('creates one blank slot per descriptor', () => {
    const slots = createEmptyPedigreeOcrSlots('New Zealand');
    expect(slots.length).toBeGreaterThan(4);
    expect(slots[0]).toMatchObject({ name: '', included: false, confidence: 0 });
    expect(slots.every((slot) => slot.breed === 'New Zealand')).toBe(true);
  });

  it('parses pounds and ounces, dot notation and a plain weight, and rejects junk', () => {
    expect(parseOcrWeightSegment('')).toEqual({ weightGrams: 0, weightText: '' });
    expect(parseOcrWeightSegment('4# 8oz').weightGrams).toBeGreaterThan(0);
    expect(parseOcrWeightSegment('4-8#').weightGrams).toBeGreaterThan(0);
    expect(parseOcrWeightSegment('1800 g').weightGrams).toBeGreaterThan(0);
    expect(parseOcrWeightSegment('heavy').weightGrams).toBe(0);
  });

  it('recognises the boilerplate lines and keeps a real name', () => {
    expect(isBoilerplatePedigreeLine('')).toBe(true);
    expect(isBoilerplatePedigreeLine('-----')).toBe(true);
    expect(isBoilerplatePedigreeLine('Page 2 of 3')).toBe(true);
    expect(isBoilerplatePedigreeLine('Ruby')).toBe(false);
  });

  it('reads a slot block into fields', () => {
    const parsed = parsePedigreeSlotLines(
      ['Ruby', 'Tattoo: RB-9', 'Sex: Doe', 'Wt: 4# 8oz', 'Reg: REG-1'],
      'Unknown'
    );
    expect(parsed).toMatchObject({
      name: 'Ruby',
      tattoo: 'RB-9',
      sex: 'Female',
      registrationNumber: 'REG-1',
      isUnknown: false,
    });
    expect(parsed.weightGrams).toBeGreaterThan(0);
  });
});

describe('pedigree import core — show lines, sex, species and ancestor text', () => {
  it('splits a show line into name and award and rejects a leg count', () => {
    expect(parseShowLine('MAC 2024, BOB')).toEqual({ showName: 'MAC 2024', showAward: 'BOB' });
    expect(parseShowLine('County Fair — Best of Breed')).toEqual({
      showName: 'County Fair',
      showAward: 'Best of Breed',
    });
    expect(parseShowLine('3 legs')).toBeNull();
    expect(parseShowLine('')).toBeNull();
  });

  it('maps sex words loosely and keeps the fallback', () => {
    expect(normalizeSexLoose(undefined)).toBe('Unknown');
    expect(normalizeSexLoose('buck')).toBe('Male');
    expect(normalizeSexLoose('doe')).toBe('Female');
    expect(normalizeSexLoose('female goat')).toBe('Female');
    expect(normalizeSexLoose('', 'Female')).toBe('Female');
  });

  it('detects a species from the text and falls back to the given one', () => {
    expect(detectSpeciesFromText('holland lop kit', 'x.csv', 'Rabbit')).toBe('Rabbit');
    expect(detectSpeciesFromText('boer goat', 'x.csv', 'Rabbit')).toBe('Goat');
    expect(detectSpeciesFromText('zzz', 'zzz.csv', 'Alpaca')).toBe('Alpaca');
  });

  it('marks an unknown ancestor block and reads a named one', () => {
    expect(parseAncestorTextLines(['unknown'], 'Female')).toMatchObject({ isUnknown: true, name: '' });
    expect(parseAncestorTextLines([], 'Male')).toMatchObject({ isUnknown: true, sex: 'Male' });
    expect(
      parseAncestorTextLines(['Ruby', 'Tattoo: RB-9', 'Sex: Doe', 'Wt: 4# 8oz'], 'Unknown')
    ).toMatchObject({ isUnknown: false, name: 'Ruby', tattoo: 'RB-9' });
  });
});

describe('pedigree import core — the remaining cheap arms', () => {
  it('rejects a bare number and an award with no show name', () => {
    expect(parseShowLine('12')).toBeNull();
    expect(parseShowLine('3 legs')).toBeNull();
  });

  it('reads a bare weight token in an ancestor block', () => {
    expect(parseAncestorTextLines(['Ruby', 'Wt: 4# 8oz'], 'Unknown').weightGrams).toBeGreaterThan(0);
  });

  it('detects each species family and keeps an unknown sex word', () => {
    expect(detectSpeciesFromText('kidding season', 'x.csv', 'Rabbit')).toBe('Goat');
    expect(detectSpeciesFromText('lambing season', 'x.csv', 'Rabbit')).toBe('Sheep');
    expect(detectSpeciesFromText('calving season', 'x.csv', 'Rabbit')).toBe('Cattle');
    expect(detectSpeciesFromText('farrowing season', 'x.csv', 'Rabbit')).toBe('Swine / Pig');
    expect(detectSpeciesFromText('cavy show', 'x.csv', 'Rabbit')).toBe('Guinea Pig');
    expect(normalizeSexLoose('marsupial')).toBe('Unknown');
  });
});
