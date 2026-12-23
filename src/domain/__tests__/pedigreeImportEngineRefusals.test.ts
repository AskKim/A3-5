/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: what the shared pedigree-import core does when the same animal arrives twice,
 * when a chart line links an animal to itself, and when one half of a mixed drop carries the records
 * the other half does not. The happy path lives in `universalPedigreeImporterFlows.test.ts`; this file
 * is the second sighting and the refusal.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Row D1 of `workorder-coverage-repo-sweep-3`. The module is driven through its own exported surface —
 * `createPedigreeImportState`, `buildPedigreeImportPreview` and `mergePedigreeImportPreviews` — with no
 * mock of the module under test. The two arms that stay dark on purpose are recorded in
 * `docs/agent/rules/COVERAGE.md`: `parseShowLine`'s empty-name return, and the `if (!inc) continue`
 * guard that needs a match map pointing at an animal that is not in the import.
 */

import { describe, expect, it } from 'vitest';
import {
  buildPedigreeImportPreview,
  createPedigreeImportState,
  mergePedigreeImportPreviews,
  type ParsedCellMeta,
} from '../importers/pedigreeImportEngine';
import type {
  CsvTableMappingSummary,
  PlatformImportPreview,
  UnresolvedParentLink,
} from '../importers/importerTypes';
import { resolveAnimalsWithConflictChoices } from '../importers/conflictResolver';
import { makeAnimal, makeEmptySnapshot, makeSpeciesProfile } from './testFixtures';

function emptyMeta(over: Partial<ParsedCellMeta> = {}): ParsedCellMeta {
  return {
    name: '',
    tattoo: '',
    variety: '',
    breed: '',
    weightGrams: 0,
    birthDateIso: '',
    registrationNumber: '',
    grandChampionNumber: '',
    legsCount: 0,
    genotypeRaw: '',
    sex: 'Unknown',
    notes: '',
    showName: '',
    showAward: '',
    isUnknown: false,
    ...over,
  };
}

function preview(over: Partial<PlatformImportPreview> = {}): PlatformImportPreview {
  return {
    platformId: 'universal-pedigree',
    platformName: 'Universal',
    archiveNames: ['herd.csv'],
    diagnostics: [],
    stagedPhotos: [],
    stagedPhotosRawBytes: 0,
    missingPhotoZipRefsCount: 0,
    deferredMediaCount: 0,
    deferredMediaBytes: 0,
    deferredMediaSampleNames: [],
    deferredManifestRowCount: 0,
    animalsWithMultipleImagesCount: 0,
    warnings: [],
    speciesDetected: ['Rabbit'],
    newSpeciesProfiles: [],
    animals: [],
    matchedExistingAnimalsCount: 0,
    conflicts: [],
    parentLinksResolved: 0,
    placeholderAncestorsCreated: 0,
    cages: [],
    breedings: [],
    tasks: [],
    careLogs: [],
    shows: [],
    schemaDiagnosticReport: 'report',
    ...over,
  };
}

const stagedPhoto = (id: string) => ({
  id,
  species: 'Rabbit',
  animalId: 'a-1',
  animalName: 'Copper',
  isPrimary: true,
  sortOrder: 0,
  caption: '',
  originalFileName: `${id}.jpg`,
  entryPath: `photos/${id}.jpg`,
  mimeHint: 'image/jpeg',
  bytes: new Uint8Array([1, 2, 3]),
});

const csvTable = (entryPath: string): CsvTableMappingSummary => ({
  archiveName: 'herd.csv',
  entryPath,
  rowCount: 1,
  columns: [
    {
      header: 'Name',
      normalizedKey: 'name',
      assignedField: 'name',
      autoMatchedField: 'name',
      isUserOverride: false,
      sampleValues: ['Copper'],
    },
  ],
});

const unresolvedLink = (childAnimalId: string): UnresolvedParentLink => ({
  entryPath: 'herd.csv',
  rowNumber: 2,
  childAnimalId,
  childName: 'Copper',
  childTattoo: 'OR-1',
  species: 'Rabbit',
  role: 'sire',
  rawReference: 'UNKNOWN SIRE',
  placeholderCreated: false,
});

const conflictFor = (animalId: string, species: string) => ({
  animalId,
  species,
  displayName: 'Copper',
  displayTag: 'OR-1',
  matchedBy: 'Tag / Tattoo' as const,
  existingAnimal: makeAnimal(animalId, { name: 'Copper', tattoo: 'OR-1' }),
  incomingAnimal: makeAnimal(animalId, { name: 'Copper', tattoo: 'OR-1', weightGrams: 1800 }),
  contradictions: [],
});

describe('mergePedigreeImportPreviews — the half that carries records', () => {
  it('keeps the second half’s staged photos and one profile per species name', () => {
    const sheep = makeSpeciesProfile('Sheep');
    const merged = mergePedigreeImportPreviews(
      preview({ stagedPhotos: [stagedPhoto('p-1'), stagedPhoto('p-2')], newSpeciesProfiles: [sheep] }),
      preview({
        archiveNames: ['chart.htm'],
        stagedPhotos: [stagedPhoto('p-2'), stagedPhoto('p-3')],
        newSpeciesProfiles: [makeSpeciesProfile('Sheep'), makeSpeciesProfile('Goat')],
      })
    );

    // A photo both halves staged is listed once; the ids keep the first half's order.
    expect(merged.stagedPhotos.map((photo) => photo.id)).toEqual(['p-1', 'p-2', 'p-3']);
    // Two profiles with the same name are one row, and the new species still arrives.
    expect(merged.newSpeciesProfiles.map((profile) => profile.name)).toEqual(['Sheep', 'Goat']);
    expect(merged.archiveNames).toEqual(['herd.csv', 'chart.htm']);
  });

  it('keeps the first report for an animal both halves flag and adds the second animal', () => {
    const first = conflictFor('a-1', 'Rabbit');
    const second = conflictFor('a-2', 'Sheep');

    const merged = mergePedigreeImportPreviews(
      preview({ conflicts: [first] }),
      preview({ conflicts: [conflictFor('a-1', 'Rabbit'), second] })
    );

    expect(merged.conflicts).toHaveLength(2);
    // The first half's report wins for the shared animal: the panel already showed it.
    expect(merged.conflicts[0]).toBe(first);
    expect(merged.conflicts[1].animalId).toBe('a-2');
  });

  it('unions the table and unlinked-parent lists, and omits both when neither half has one', () => {
    const withLists = mergePedigreeImportPreviews(
      preview({ csvTables: [csvTable('herd.csv')], unresolvedParentLinks: [unresolvedLink('a-1')] }),
      preview({ csvTables: [csvTable('kids.csv')], unresolvedParentLinks: [unresolvedLink('a-2')] })
    );
    expect(withLists.csvTables?.map((table) => table.entryPath)).toEqual(['herd.csv', 'kids.csv']);
    expect(withLists.unresolvedParentLinks?.map((link) => link.childAnimalId)).toEqual(['a-1', 'a-2']);

    // Neither half mapped a table, so the review panel is not given two empty lists to draw.
    const without = mergePedigreeImportPreviews(preview(), preview());
    expect('csvTables' in without).toBe(false);
    expect('unresolvedParentLinks' in without).toBe(false);
  });

  it('fills an animal both halves carry from the half that has the value', () => {
    const table = makeAnimal('a-1', { name: 'Copper', tattoo: 'OR-1', sex: 'Unknown', genotypeRaw: '' });
    const chart = makeAnimal('a-1', {
      name: 'Copper',
      tattoo: 'OR-1',
      sex: 'Female',
      genotypeRaw: 'bb',
      genotype: [{ locus: 'B', allele1: 'b', allele2: 'b' }],
      damId: 'a-dam',
      legsCount: 2,
    });

    const merged = mergePedigreeImportPreviews(preview({ animals: [table] }), preview({ animals: [chart] }));

    expect(merged.animals).toHaveLength(1);
    const copper = merged.animals[0];
    expect(copper.sex).toBe('Female');
    expect(copper.damId).toBe('a-dam');
    expect(copper.legsCount).toBe(2);
    // The half with no genotype keeps the other half's parsed alleles.
    expect(copper.genotypeRaw).toBe('bb');
    expect(copper.genotype).toHaveLength(1);
  });

  it('reports a real fact the two halves disagree on, and lets the keeper pick the second half', () => {
    const table = makeAnimal('a-1', { name: 'Copper', tattoo: 'OR-1', breed: 'New Zealand' });
    const chart = makeAnimal('a-1', {
      name: 'Copper',
      tattoo: 'OR-1',
      breed: 'Californian',
      archived: true,
    });

    const merged = mergePedigreeImportPreviews(preview({ animals: [table] }), preview({ animals: [chart] }));

    expect(merged.animals).toHaveLength(1);
    expect(merged.conflicts).toHaveLength(1);
    expect(merged.conflicts[0]).toMatchObject({ animalId: 'a-1', rowFold: true });
    expect(merged.conflicts[0].contradictions.map((item) => item.field)).toEqual(['breed']);

    const keptFirst = resolveAnimalsWithConflictChoices(merged.animals, makeEmptySnapshot(), {}, merged.conflicts);
    expect(keptFirst[0].breed).toBe('New Zealand');

    const pickedSecond = resolveAnimalsWithConflictChoices(
      merged.animals,
      makeEmptySnapshot(),
      { 'a-1::breed': 'incoming' },
      merged.conflicts
    );
    expect(pickedSecond[0].breed).toBe('Californian');
  });
});

describe('createPedigreeImportState — the second sighting and the refused link', () => {
  it('finds a stored parent by its registration number and fills the second sighting’s blanks', () => {
    const existing = makeAnimal('ex-1', {
      name: 'Ex Ample',
      tattoo: 'EX-1',
      registrationNumber: 'R-9',
      status: 'Active',
      archived: undefined,
    });
    const state = createPedigreeImportState(makeEmptySnapshot({ animals: [existing] }), {
      fallbackSpeciesName: 'Rabbit',
    });

    // The keeper's herd already holds this animal, so a chart reference to R-9 is not a new animal.
    expect(state.findExistingWorkspaceParent('Rabbit', ['R-9'])?.id).toBe('ex-1');

    const first = state.resolveOrInsertAnimal(
      'Rabbit',
      emptyMeta({ name: 'Copper', sex: 'Unknown' }),
      'seed-row-1'
    );
    expect(first.tattoo).toBe('');
    expect(first.registrationNumber).toBe('');

    // The same animal, second sighting on a later row: every value the first row lacked arrives here.
    const second = state.resolveOrInsertAnimal(
      'Rabbit',
      {
        ...emptyMeta({
          name: 'Copper',
          tattoo: 'OR-1',
          registrationNumber: 'R-77',
          breed: 'New Zealand',
          variety: 'Broken Red',
          birthDateIso: '2025-03-04',
          weightGrams: 1800,
          grandChampionNumber: 'GC-4',
          legsCount: 2,
          genotypeRaw: 'bb',
          sex: 'Female',
        }),
        breederName: 'A Breeder',
        ownerName: 'An Owner',
        cageLocation: 'B-2',
        rufusLevel: 'High',
        ownershipType: 'Owned',
        archived: false,
        needsAttention: true,
        culled: true,
        cullDateIso: '2026-02-01',
        cullReason: 'Hard cull — temperament',
        soldDateIso: '2026-02-02',
        salePriceCents: 4500,
        buyerName: 'A Buyer',
        deceasedDateIso: '2026-02-03',
        deathCause: 'Unknown',
      },
      'seed-row-2'
    );

    // One animal, not two: the registration number was already the key.
    expect(state.animalsById.size).toBe(1);
    expect(second.id).toBe(first.id);
    expect(second.tattoo).toBe('OR-1');
    expect(second.grandChampionNumber).toBe('GC-4');
    expect(second.rufusLevel).toBe('High');
    expect(second.ownershipType).toBe('Owned');
    expect(second.archived).toBe(false);
    expect(second.needsAttention).toBe(true);
    expect(second.culled).toBe(true);
    expect(second.cullDateIso).toBe('2026-02-01');
    expect(second.cullReason).toBe('Hard cull — temperament');
    expect(second.soldDateIso).toBe('2026-02-02');
    expect(second.salePriceCents).toBe(4500);
    expect(second.buyerName).toBe('A Buyer');
    expect(second.deceasedDateIso).toBe('2026-02-03');
    expect(second.deathCause).toBe('Unknown');
    expect(second.legsCount).toBe(2);
    expect(second.cageLocation).toBe('B-2');
    expect(second.breederName).toBe('A Breeder');
    expect(second.ownerName).toBe('An Owner');
    expect(second.genotypeRaw).toBe('bb');
    expect(second.genotype.length).toBeGreaterThan(0);
    expect(second.sex).toBe('Female');
  });

  it('refuses to link an animal as its own parent and counts each real link once', () => {
    const state = createPedigreeImportState(makeEmptySnapshot(), { fallbackSpeciesName: 'Rabbit' });
    const child = makeAnimal('child', { sireId: '', damId: '' });
    const sire = makeAnimal('sire', { sex: 'Male' });
    const dam = makeAnimal('dam', { sex: 'Female' });

    state.linkParentSafe(child, 'sire', child);
    expect(child.sireId).toBe('');
    expect(state.parentLinksResolved).toBe(0);

    state.linkParentSafe(child, 'sire', sire);
    state.linkParentSafe(child, 'sire', sire);
    expect(child.sireId).toBe('sire');
    expect(state.parentLinksResolved).toBe(1);

    state.linkParentSafe(child, 'dam', dam);
    expect(child.damId).toBe('dam');
    expect(state.parentLinksResolved).toBe(2);
  });

  it('reports the link count it is handed back', () => {
    const state = createPedigreeImportState(makeEmptySnapshot(), { fallbackSpeciesName: 'Rabbit' });
    state.parentLinksResolved = 7;
    expect(state.parentLinksResolved).toBe(7);
    state.placeholderAncestorsCreated = 3;
    expect(state.placeholderAncestorsCreated).toBe(3);
  });
});

describe('buildPedigreeImportPreview — the names warning tells the truth', () => {
  it('warns only for an animal table that has no name column', () => {
    const state = createPedigreeImportState(makeEmptySnapshot(), { fallbackSpeciesName: 'Rabbit' });
    state.diagnostics.push(
      {
        archiveName: 'herd.csv',
        entryPath: 'herd.csv',
        classification: 'animals',
        rowCount: 2,
        headers: ['Ear Tag', 'Sex'],
        matchedColumns: ['Ear Tag', 'Sex'],
        unmappedColumns: [],
      },
      {
        archiveName: 'herd.csv',
        entryPath: 'breedings.csv',
        classification: 'breedings',
        rowCount: 1,
        headers: ['Dam', 'Sire'],
        matchedColumns: ['Dam', 'Sire'],
        unmappedColumns: [],
      },
      {
        archiveName: 'herd.csv',
        entryPath: 'animals.json',
        classification: 'animals',
        rowCount: 1,
        headers: [],
        matchedColumns: [],
        unmappedColumns: [],
      }
    );

    const built = buildPedigreeImportPreview(
      { id: 'universal-pedigree', name: 'Universal' },
      state,
      makeEmptySnapshot(),
      ['herd.csv']
    );

    const nameWarnings = built.warnings.filter((line) => line.startsWith('No name column was found'));
    // The tag-only animal table is named; the breeding table and the JSON tree are not tables.
    expect(nameWarnings).toHaveLength(1);
    expect(nameWarnings[0]).toContain('herd.csv');
    expect(built.schemaDiagnosticReport).toContain('Importer: Universal');
    expect(built.parentLinksResolved).toBe(state.parentLinksResolved);
  });
});
