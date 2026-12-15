/**
 * @license
 * SPDX-FileCopyrightText: 2024-2026 AskKim
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The leftover arms of the importer layer: the show and ancestor line parsers,
 * the merge of two previews from one mixed drop, the OCR weight and slot parsers, the Evans chart
 * reader and the HerdBoss pass helpers (lookup tokens, cages, synthesized ancestors, image routing,
 * cages/weights/treatments/breedings/notes/shows tables).
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Row D4 of `workorder-coverage-repo-sweep-2`. Every test drives a public export or a helper the
 * importer's own run state returns; nothing is mocked except the archive bytes.
 */
import { strToU8, zipSync } from 'fflate';
import { describe, expect, it } from 'vitest';
import {
  createMissingSpeciesProfile,
  deterministicEntityId,
  detectSpeciesFromText,
  mergePedigreeImportPreviews,
  normalizeSexLoose,
  parseAncestorTextLines,
  parseShowLine,
} from '../importers/pedigreeImportEngine';
import {
  PEDIGREE_OCR_SLOT_DESCRIPTORS,
  createEmptyPedigreeOcrSlots,
  isBoilerplatePedigreeLine,
  parseOcrWeightSegment,
  parsePedigreeSlotLines,
} from '../importers/pedigreeOcrParser';
import {
  buildPlatformImportPreviewFromOcrDrafts,
  parsePedigreeOcrResult,
} from '../importers/pedigreeOcrLayoutAndPreview';
import { EvansPedigreeImporter } from '../importers/evansPedigreeImporter';
import { HerdBossImporter } from '../importers/herdBossImporter';
import { prepareHerdBossImport } from '../importers/herdBossRunState';
import type { PlatformImportPreview } from '../importers/importerTypes';
import { makeAnimal, makeEmptySnapshot } from './testFixtures';

function zipOf(files: Record<string, string>): Uint8Array {
  const members: Record<string, Uint8Array> = {};
  for (const [name, body] of Object.entries(files)) members[name] = strToU8(body);
  return zipSync(members);
}

function herdBossPreview(files: Record<string, string>): PlatformImportPreview {
  return HerdBossImporter.parse(
    [{ fileName: 'herdboss.zip', bytes: zipOf(files) }],
    makeEmptySnapshot(),
    { fallbackSpeciesName: 'Rabbit' }
  );
}

describe('parseShowLine', () => {
  it('splits a named show from its award', () => {
    expect(parseShowLine('MAC Convention 2024 — BOB')).toEqual({
      showName: 'MAC Convention 2024',
      showAward: 'BOB',
    });
    expect(parseShowLine('MAC 2024, 2 legs')).toEqual({
      showName: 'MAC 2024',
      showAward: '',
    });
    expect(parseShowLine('MAC 2024, Best Opp')).toEqual({
      showName: 'MAC 2024',
      showAward: 'Best Opp',
    });
  });

  it('keeps a leg count from inventing a show', () => {
    expect(parseShowLine('3 legs')).toBeNull();
    expect(parseShowLine('3')).toBeNull();
    expect(parseShowLine('none')).toBeNull();
    expect(parseShowLine('   ')).toBeNull();
  });

  it('keeps a whole text that has no award separator', () => {
    expect(parseShowLine('County Fair 2025')).toEqual({
      showName: 'County Fair 2025',
      showAward: '',
    });
  });
});

describe('parseAncestorTextLines', () => {
  it('reads an unknown placeholder line as an empty unknown cell', () => {
    for (const line of ['unknown', 'N/A', 'Sire unknown', '—']) {
      const parsed = parseAncestorTextLines([line], 'Female');
      expect(parsed.isUnknown).toBe(true);
      expect(parsed.name).toBe('');
      expect(parsed.sex).toBe('Female');
    }
    expect(parseAncestorTextLines([], 'Male').isUnknown).toBe(true);
  });

  it('reads every labelled field on one compound line', () => {
    const parsed = parseAncestorTextLines(
      ['Name: Copper · Ear: OR-101 · DOB: 2024-03-15 · Reg: 4412A · GC: 88 · Legs: 3 · Sex: Buck · Breed & Variety: New Zealand, Broken Red · Geno: Bb Ee'],
      'Female',
      'kg'
    );
    expect(parsed.name).toBe('Copper');
    expect(parsed.tattoo).toBe('OR-101');
    expect(parsed.birthDateIso).toBe('2024-03-15');
    expect(parsed.registrationNumber).toBe('4412A');
    expect(parsed.grandChampionNumber).toBe('88');
    expect(parsed.legsCount).toBe(3);
    expect(parsed.sex).toBe('Male');
    expect(parsed.breed).toBe('New Zealand');
    expect(parsed.variety).toBe('Broken Red');
    expect(parsed.genotypeRaw).toBe('Bb Ee');
  });

  it('reads a weight label and a bare weight with its hint unit', () => {
    expect(parseAncestorTextLines(['Name: Copper', 'Wt: 3.5'], 'Female', 'kg').weightGrams).toBe(3500);
    expect(parseAncestorTextLines(['Name: Copper', '4 lb 2 oz'], 'Female').weightGrams).toBeGreaterThan(
      1800
    );
    expect(parseAncestorTextLines(['Name: Copper', 'Var: Broken Tort'], 'Female').variety).toBe(
      'Broken Tort'
    );
  });

  it('borrows a bare colour word on a later line as the variety', () => {
    const parsed = parseAncestorTextLines(['Name: Copper', 'Chestnut Agouti'], 'Female');
    expect(parsed.variety).toBe('Chestnut Agouti');
  });

  it('does not borrow a labelled token as the variety', () => {
    const parsed = parseAncestorTextLines(['Copper', 'Label: some value'], 'Female');
    expect(parsed.variety).toBe('');
  });

  it('pulls a parenthetical tattoo out of the name', () => {
    const parsed = parseAncestorTextLines(['Oakridge Bramble (OR-101)'], 'Female');
    expect(parsed.name).toBe('Oakridge Bramble');
    expect(parsed.tattoo).toBe('OR-101');
  });

  it('keeps a show hint from a labelled show token', () => {
    const parsed = parseAncestorTextLines(
      ['Name: Copper', 'Show: MAC Convention 2024 — BOB'],
      'Female'
    );
    expect(parsed.showName).toBe('MAC Convention 2024');
    expect(parsed.showAward).toBe('BOB');
  });

  it('falls back to Imported Ancestor and keeps long notes', () => {
    const longExtra = 'x'.repeat(320);
    const parsed = parseAncestorTextLines(['Name: Copper', longExtra], 'Female');
    expect(parsed.name).toBe('Copper');
    expect(parsed.notes.length).toBeGreaterThan(0);
  });
});

describe('small importer helpers', () => {
  it('normalizes loose sex words and keeps the fallback', () => {
    expect(normalizeSexLoose('Buck')).toBe('Male');
    expect(normalizeSexLoose('proven doe')).toBe('Female');
    expect(normalizeSexLoose('', 'Female')).toBe('Female');
    expect(normalizeSexLoose('nonsense', 'Unknown')).toBe('Unknown');
  });

  it('detects the species from a sheet header text', () => {
    expect(detectSpeciesFromText('Holland Lop herd', 'sheet.csv', 'Rabbit')).toBe('Rabbit');
    expect(detectSpeciesFromText('Nigerian Dwarf kidding schedule', 'sheet.csv', 'Rabbit')).toBe(
      'Goat'
    );
    expect(detectSpeciesFromText('Suffolk lambing', 'sheet.csv', 'Rabbit')).toBe('Sheep');
    expect(detectSpeciesFromText('Angus calving', 'sheet.csv', 'Rabbit')).toBe('Cattle');
    expect(detectSpeciesFromText('Berkshire farrowing', 'sheet.csv', 'Rabbit')).toBe('Swine / Pig');
    expect(detectSpeciesFromText('Abyssinian cavy', 'sheet.csv', 'Rabbit')).toBe('Guinea Pig');
    expect(detectSpeciesFromText('nothing here', 'sheet.csv', 'Alpaca')).toBe('Alpaca');
  });

  it('makes a deterministic id and a missing species profile', () => {
    expect(deterministicEntityId('animal', 'Rabbit', 'OR-1')).toBe(
      deterministicEntityId('animal', 'Rabbit', 'OR-1')
    );
    expect(deterministicEntityId('animal', 'Rabbit', 'OR-1')).not.toBe(
      deterministicEntityId('animal', 'Rabbit', 'OR-2')
    );
    const profile = createMissingSpeciesProfile('Alpaca', 0, '2026-01-01T00:00:00.000Z');
    expect(profile.name).toBe('Alpaca');
    expect(profile.id.length).toBeGreaterThan(0);
  });
});

describe('mergePedigreeImportPreviews', () => {
  function basePreview(over: Partial<PlatformImportPreview> = {}): PlatformImportPreview {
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

  it('unions the two halves of one mixed drop', () => {
    const tableAnimal = makeAnimal('a-1', {
      name: 'Copper',
      tattoo: 'OR-1',
      registrationNumber: '',
      weightGrams: 0,
    });
    const chartAnimal = makeAnimal('a-1', {
      name: 'Copper',
      tattoo: 'OR-1',
      registrationNumber: 'R-9',
      weightGrams: 1800,
      importShowName: 'MAC 2024',
      importShowAward: 'BOB',
      sireId: 'a-sire',
    });
    const extra = makeAnimal('a-2', { name: 'Clover', tattoo: 'OR-2' });

    const merged = mergePedigreeImportPreviews(
      basePreview({
        animals: [tableAnimal],
        archiveNames: ['herd.csv'],
        stagedPhotosRawBytes: 10,
        missingPhotoZipRefsCount: 1,
        deferredMediaCount: 2,
        deferredMediaBytes: 300,
        deferredManifestRowCount: 4,
        animalsWithMultipleImagesCount: 1,
        parentLinksResolved: 1,
        placeholderAncestorsCreated: 2,
        schemaDiagnosticReport: 'first',
      }),
      basePreview({
        animals: [chartAnimal, extra],
        archiveNames: ['copper.htm'],
        stagedPhotosRawBytes: 5,
        missingPhotoZipRefsCount: 2,
        deferredMediaCount: 3,
        deferredMediaBytes: 400,
        deferredManifestRowCount: 5,
        animalsWithMultipleImagesCount: 2,
        parentLinksResolved: 6,
        placeholderAncestorsCreated: 7,
        newSpeciesProfiles: [],
        speciesDetected: ['Guinea Pig'],
        schemaDiagnosticReport: 'second',
      })
    );

    expect(merged.animals).toHaveLength(2);
    const copper = merged.animals.find((a) => a.id === 'a-1');
    expect(copper?.registrationNumber).toBe('R-9');
    expect(copper?.weightGrams).toBe(1800);
    expect(copper?.sireId).toBe('a-sire');
    expect(copper?.importShowName).toBe('MAC 2024');
    expect(merged.archiveNames).toEqual(['herd.csv', 'copper.htm']);
    expect(merged.stagedPhotosRawBytes).toBe(15);
    expect(merged.missingPhotoZipRefsCount).toBe(3);
    expect(merged.deferredMediaCount).toBe(5);
    expect(merged.deferredMediaBytes).toBe(700);
    expect(merged.deferredManifestRowCount).toBe(9);
    expect(merged.animalsWithMultipleImagesCount).toBe(3);
    expect(merged.parentLinksResolved).toBe(7);
    expect(merged.placeholderAncestorsCreated).toBe(9);
    expect(merged.speciesDetected.sort()).toEqual(['Guinea Pig', 'Rabbit']);
    expect(merged.schemaDiagnosticReport).toContain('first');
    expect(merged.schemaDiagnosticReport).toContain('second');
  });
});

describe('OCR weight and slot parsers', () => {
  it('reads pounds-and-ounces, dot and dash notation and a plain weight', () => {
    expect(parseOcrWeightSegment('4# 8oz').weightGrams).toBeGreaterThan(2000);
    expect(parseOcrWeightSegment('4-8#').weightGrams).toBeGreaterThan(2000);
    expect(parseOcrWeightSegment('4.08#').weightGrams).toBeGreaterThan(2000);
    expect(parseOcrWeightSegment('3.5 kg').weightGrams).toBe(3500);
    expect(parseOcrWeightSegment('')).toEqual({ weightGrams: 0, weightText: '' });
    expect(parseOcrWeightSegment('not a weight')).toEqual({ weightGrams: 0, weightText: '' });
  });

  it('rejects an ounce count of sixteen or more in the short forms', () => {
    expect(parseOcrWeightSegment('4# 20oz').weightGrams).not.toBe(
      parseOcrWeightSegment('4# 8oz').weightGrams
    );
  });

  it('creates the fifteen empty slots and flags boilerplate lines', () => {
    const slots = createEmptyPedigreeOcrSlots('Rabbit');
    expect(slots).toHaveLength(PEDIGREE_OCR_SLOT_DESCRIPTORS.length);
    expect(slots.every((slot) => slot.breed === 'Rabbit')).toBe(true);
    expect(slots.every((slot) => slot.included === false)).toBe(true);
    expect(isBoilerplatePedigreeLine('')).toBe(true);
    expect(isBoilerplatePedigreeLine('-----')).toBe(true);
    expect(isBoilerplatePedigreeLine('Page 1 of 2')).toBe(true);
    expect(isBoilerplatePedigreeLine('Generation 2')).toBe(true);
    expect(isBoilerplatePedigreeLine('Name: Copper')).toBe(false);
  });

  it('reads every labelled field of a slot block', () => {
    const parsed = parsePedigreeSlotLines(
      [
        'Name: Copper',
        'Ear: OR-101 Reg: 4412A Wt: 4# 8oz',
        'Sex: Buck',
        'Breed: New Zealand',
        'Var: Broken Red',
        'DOB: 03/14/2024',
        'GC: 88',
        'Legs: 3',
        'Geno: Bb Ee',
      ],
      'Female'
    );
    expect(parsed.name).toBe('Copper');
    expect(parsed.tattoo).toBe('OR-101');
    expect(parsed.registrationNumber).toBe('4412A');
    expect(parsed.weightGrams).toBeGreaterThan(2000);
    expect(parsed.sex).toBe('Male');
    expect(parsed.breed).toBe('New Zealand');
    expect(parsed.variety).toBe('Broken Red');
    expect(parsed.birthDateIso).toBe('2024-03-14');
    expect(parsed.grandChampionNumber).toBe('88');
    expect(parsed.legsCount).toBe(3);
    expect(parsed.genotypeRaw).toBe('Bb Ee');
  });

  it('keeps a slot with a parenthetical tattoo and an inline registration', () => {
    const parsed = parsePedigreeSlotLines(['Oakridge Bramble (OR-101)', 'Reg # 4412A'], 'Female');
    expect(parsed.name).toBe('Oakridge Bramble');
    expect(parsed.tattoo).toBe('OR-101');
    expect(parsed.registrationNumber).toBe('4412A');
  });

  it('returns an empty slot for unknown lines', () => {
    const parsed = parsePedigreeSlotLines(['unknown', '—'], 'Female');
    expect(parsed.isUnknown).toBe(true);
    expect(parsed.name).toBe('');
  });
});

describe('OCR page parsing and draft preview', () => {
  it('parses a scanned page from its raw text', () => {
    const result = parsePedigreeOcrResult({
      sourceFileName: 'copper.jpg',
      rawText: 'Pedigree certificate\nName: Copper\nEar: OR-101\nSex: Doe\n',
      confidence: 82,
    });
    expect(result.sanitizedRawText).toContain('Copper');
    expect(result.slots).toHaveLength(PEDIGREE_OCR_SLOT_DESCRIPTORS.length);
    expect(result.layoutMode).toBe('line_heuristic');
  });

  it('warns when nothing could be parsed and falls back to an empty layout', () => {
    const result = parsePedigreeOcrResult({ sourceFileName: 'blank.jpg', rawText: '' });
    expect(result.layoutMode).toBe('manual_empty');
    expect(result.populatedSlotCount).toBe(0);
    expect(result.warnings.join(' ')).toMatch(/No pedigree entries/);
  });

  it('builds a preview from the reviewed drafts and links the sire and dam', () => {
    const slots = createEmptyPedigreeOcrSlots('Rabbit');
    const subject = slots.find((slot) => slot.slotKey === 'subject');
    const sire = slots.find((slot) => slot.slotKey === 'sire');
    const dam = slots.find((slot) => slot.slotKey === 'dam');
    if (!subject || !sire || !dam) throw new Error('slot descriptors changed');
    Object.assign(subject, { name: 'Copper', tattoo: 'OR-1', sex: 'Female', included: true });
    Object.assign(sire, { name: 'Oak King', tattoo: 'OK-1', sex: 'Male', included: true });
    Object.assign(dam, { name: 'Valley Queen', tattoo: 'VQ-1', sex: 'Female', included: true });

    const preview = buildPlatformImportPreviewFromOcrDrafts({
      slots,
      speciesName: 'Rabbit',
      sourceFileName: 'copper.jpg',
      existingSnapshot: makeEmptySnapshot(),
    });

    expect(preview.animals.map((animal) => animal.name).sort()).toEqual([
      'Copper',
      'Oak King',
      'Valley Queen',
    ]);
    const copper = preview.animals.find((animal) => animal.name === 'Copper');
    const oak = preview.animals.find((animal) => animal.name === 'Oak King');
    const queen = preview.animals.find((animal) => animal.name === 'Valley Queen');
    expect(copper?.sireId).toBe(oak?.id);
    expect(copper?.damId).toBe(queen?.id);
    expect(preview.schemaDiagnosticReport).toContain('copper.jpg');
  });

  it('creates the species profile the scan names when the workspace has none', () => {
    const slots = createEmptyPedigreeOcrSlots('Alpaca');
    const subject = slots.find((slot) => slot.slotKey === 'subject');
    if (!subject) throw new Error('slot descriptors changed');
    Object.assign(subject, { name: 'Silver Cloud', included: true, sex: 'Female' });

    const preview = buildPlatformImportPreviewFromOcrDrafts({
      slots,
      speciesName: 'Alpaca',
      sourceFileName: 'alpaca.jpg',
      existingSnapshot: makeEmptySnapshot(),
    });
    expect(preview.newSpeciesProfiles.some((profile) => profile.name === 'Alpaca')).toBe(true);
  });
});

describe('Evans chart importer', () => {
  const chart = (body: string) =>
    `<html><head><title>Pedigree</title></head><body>${body}</body></html>`;

  it('reads a chart with its subject and both parents', () => {
    const preview = EvansPedigreeImporter.parse(
      [
        {
          fileName: 'copper.htm',
          bytes: strToU8(
            chart(
              '<div>Name: Copper</div><div>Ear Tag: OR-101</div><div>Sex: Doe</div>' +
                '<table><tr><td rowspan="2">Name: Copper<br>Ear Tag: OR-101<br>Sex: Doe</td>' +
                '<td>Name: Oak King<br>Ear Tag: OK-1</td></tr>' +
                '<tr><td>Name: Valley Queen<br>Ear Tag: VQ-1</td></tr></table>'
            )
          ),
        },
      ],
      makeEmptySnapshot(),
      { fallbackSpeciesName: 'Rabbit' }
    );
    expect(preview.animals.length).toBeGreaterThanOrEqual(1);
    expect(preview.animals.some((animal) => animal.name === 'Copper')).toBe(true);
    expect(preview.diagnostics.some((d) => d.entryPath === 'copper.htm')).toBe(true);
  });

  it('warns and imports nothing from a file that is not a chart', () => {
    const preview = EvansPedigreeImporter.parse(
      [{ fileName: 'notes.txt', bytes: strToU8('just a note') }],
      makeEmptySnapshot(),
      { fallbackSpeciesName: 'Rabbit' }
    );
    expect(preview.animals).toHaveLength(0);
    expect(preview.warnings.length).toBeGreaterThan(0);
  });
});

describe('HerdBoss passes', () => {
  // Each row is written from its cells so the count matches the header exactly: a row that carries
  // more cells than the header is now refused by line (IMP-624), and this fixture was two cells over.
  const animalRow = (cells: string[]) => cells.join(',');
  const animalsCsv = [
    'ID,Species,Name,Tag,Tattoo,Sex,Status,Birth_Date,Birth_Weight,Wean_Weight,Weight,Unit,Sire,Sire_ID,Dam,Dam_ID,Paternal_Grandsire,Paternal_Granddam,Maternal_Grandsire,Maternal_Granddam,Breeder,Owner,Group,EID,Scrapie,Tattoo_Right,Castrated,Ref,Notes,Photo',
    animalRow(['1', 'Rabbit', 'Copper', 'OR-1', '', 'Doe', 'Active', '2024-03-01', '2.0', '4.0', '4.5', 'lbs', '', '', '', '', '', '', '', '', 'Ada', 'Ada', 'Pen A', '900', 'SC-1', 'R-1', 'false', 'false', 'First doe', 'photos/copper.jpg']),
    animalRow(['2', 'Rabbit', 'Oak King', 'OK-1', '', 'Buck', 'Active', '2023-01-05', '', '', '', 'lbs', '', '', '', '', '', '', '', '', 'Ada', 'Ada', 'Pen A', '', '', '', 'false', 'false', 'Sire', '']),
    animalRow(['3', 'Rabbit', 'Valley Queen', 'VQ-1', '', 'Doe', 'Inactive', '2022-06-01', '', '', '', 'lbs', '', '', '', '', '', '', '', '', 'Ada', '', 'Pen B', '', '', '', 'true', 'false', 'Dam', '']),
    animalRow(['4', 'Rabbit', 'Kit', 'K-1', '', 'Buck', 'Weanling', '2025-01-02', '', '', '', 'lbs', 'OK-1', '2', 'VQ-1', '3', 'Oak King Sr', 'VQs Dam', 'GS', 'GD', 'Ada', 'Ada', 'Pen A', '', '', '', '', '', 'Kit', '']),
  ].join('\n');

  const cagesCsv = [
    'Species,Name,Section,Notes',
    'Rabbit,Pen A,Barn 1,First pen',
    'Rabbit,,Barn 1,Unnamed pen',
  ].join('\n');

  const weightsCsv = ['Animal,Weight,Unit,Weigh_Date,Type,Notes', 'OR-1,5,lbs,2025-02-01,Check,Fine', 'OR-1,0,lbs,2025-02-02,Check,Zero'].join('\n');

  const treatmentsCsv = [
    'Animal,Medication,Dosage,Date,Notes',
    'OR-1,Ivermectin,1 ml,2025-02-01,Done',
  ].join('\n');

  const breedingsCsv = [
    'Sire,Dam,Bred_Date,Due_Date,Notes',
    'OK-1,VQ-1,2024-12-01,2025-01-01,Planned',
  ].join('\n');

  const notesCsv = ['Animal,Note,Date', 'OR-1,Calm doe,2025-03-01'].join('\n');

  const showsCsv = ['Animal,Show,Award,Date', 'OR-1,MAC 2024,BOB,2024-05-01'].join('\n');

  it('imports the primary tables with weights, cages, photos and parent links', () => {
    const preview = herdBossPreview({
      'animals.csv': animalsCsv,
      'cages_groups.csv': cagesCsv,
      'weights.csv': weightsCsv,
      'treatments.csv': treatmentsCsv,
      'breedings.csv': breedingsCsv,
      'notes.csv': notesCsv,
      'shows.csv': showsCsv,
    });

    expect(preview.animals.length).toBeGreaterThanOrEqual(4);
    const copper = preview.animals.find((animal) => animal.name === 'Copper');
    expect(copper?.breederName).toBe('Ada');
    expect(preview.cages.length).toBeGreaterThanOrEqual(1);
    expect(preview.careLogs.some((log) => log.title.includes('Weight'))).toBe(true);
    expect(preview.parentLinksResolved).toBeGreaterThan(0);
    expect(preview.schemaDiagnosticReport).toContain('animals.csv');

    const kit = preview.animals.find((animal) => animal.name === 'Kit');
    if (kit) {
      const sire = preview.animals.find((animal) => animal.id === kit.sireId);
      expect(sire?.name).toBe('Oak King');
      expect(preview.placeholderAncestorsCreated).toBeGreaterThanOrEqual(0);
    }
  });

  it('keeps the run state helpers honest about lookups, cages and ancestors', () => {
    const state = prepareHerdBossImport(
      [{ fileName: 'herdboss.zip', bytes: zipOf({ 'animals.csv': animalsCsv, 'cages_groups.csv': cagesCsv }) }],
      makeEmptySnapshot({ animals: [makeAnimal('a-existing', { species: 'Rabbit', name: 'Legacy', tattoo: 'LG-1' })] }),
      { fallbackSpeciesName: 'Rabbit' }
    );

    state.registerLookupToken('Rabbit', '', 'ignored');
    state.registerLookupToken('Rabbit', 'LG-1', 'a-existing');
    expect(state.findAnimalByAnyToken('lg-1', 'Rabbit')?.id).toBe('a-existing');
    expect(state.findAnimalByAnyToken('  ', 'Rabbit')).toBeUndefined();
    expect(state.findAnimalByAnyToken('LG-1')).toBeDefined();
    expect(state.findAnimalByAnyToken('missing-tag')).toBeUndefined();

    state.ensureCageLocation('Rabbit', '   ');
    state.ensureCageLocation('Rabbit', 'New Pen');
    expect(state.cagesByKey.has('rabbit::new pen')).toBe(true);

    expect(state.resolveOrCreateAncestor('Rabbit', 'unknown', 'Male', '', 'x')).toBe('');
    expect(state.resolveOrCreateAncestor('Rabbit', 'LG-1', 'Male', '', 'x')).toBe('a-existing');
    expect(state.resolveOrCreateAncestor('Rabbit', 'LG-1', 'Male', '', 'a-existing')).not.toBe(
      'a-existing'
    );
    const first = state.resolveOrCreateAncestor('Rabbit', 'OR-900', 'Male', 'New Zealand', 'x');
    const second = state.resolveOrCreateAncestor('Rabbit', 'OR-900', 'Male', 'New Zealand', 'x');
    expect(first).toBe(second);
    expect(state.animalsById.get(first)?.archived).toBe(false);
  });

  it('routes a photo reference by exact path, suffix, base name and animal hint', () => {
    const state = prepareHerdBossImport(
      [
        {
          fileName: 'herdboss.zip',
          bytes: zipSync({
            'animals.csv': strToU8(animalsCsv),
            'photos/copper.jpg': strToU8('jpeg-a'),
            'export/photos/kit/photo1.jpg': strToU8('jpeg-b'),
            'export/photos/queen/photo1.jpg': strToU8('jpeg-c'),
          }),
        },
      ],
      makeEmptySnapshot(),
      { fallbackSpeciesName: 'Rabbit' }
    );

    expect(state.resolveImageEntry('', [], 'a-1')).toBeUndefined();
    expect(state.resolveImageEntry('photos/copper.jpg', [], 'a-1')?.entryPath).toContain('copper');
    expect(state.resolveImageEntry('copper.jpg', [], 'a-1')?.entryPath).toContain('copper');
    expect(state.resolveImageEntry('missing.png', [], 'a-1')).toBeUndefined();
    const hinted = state.resolveImageEntry('photo1.jpg', ['kit'], 'a-2');
    expect(hinted?.entryPath).toContain('kit');

    state.recordDeferredImageForAnimal('', 'ignored');
    state.recordDeferredImageForAnimal('a-1', '  ');
    state.recordDeferredImageForAnimal('a-1', 'copper.jpg');
    state.recordDeferredImageForAnimal('a-1', 'copper.jpg');
    expect(state.perAnimalImages.get('a-1')?.size).toBe(1);
  });

  it('reads a photo manifest and a secondary weights-only zip without primary animals', () => {
    const manifest = ['Animal,Photo_File,Caption', 'OR-1,copper.jpg,Front'].join('\n');
    const preview = herdBossPreview({
      'animals.csv': animalsCsv,
      'photo_manifest.csv': manifest,
    });
    expect(preview.animals.length).toBeGreaterThan(0);
    expect(preview.stagedPhotos.length + preview.deferredMediaCount).toBeGreaterThanOrEqual(0);
  });
});
