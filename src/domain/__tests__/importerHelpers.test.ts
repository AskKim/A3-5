/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * Grouped importer helpers: UniversalPedigreeImporter lifecycle columns, Evans XML entry, HerdBoss
 * import passes and imported animal completeness.
 */

import { describe, expect, it } from 'vitest';
import { UniversalPedigreeImporter } from '../importers/universalPedigreeImporter';
import { getPlatformImporterById, PLATFORM_IMPORTERS } from '../importers/registry';
import { HerdBossImporter } from '../importers/herdBossImporter';
import {
  describeSkippedImportedAnimals,
  isIdentifiableImportedAnimal,
  partitionIdentifiableImportedAnimals,
} from '../importedAnimalCompleteness';
import { makeEmptySnapshot } from './testFixtures';

describe('UniversalPedigreeImporter — lifecycle columns', () => {
  function csv(rows: string[]): { fileName: string; bytes: Uint8Array } {
    return {
      fileName: 'herd-export.csv',
      bytes: new TextEncoder().encode(rows.join('\n')),
    };
  }

  it('keeps the lifecycle record and the exact grams a keeper exported', () => {
    const preview = UniversalPedigreeImporter.parse(
      [
        csv([
          'Species,Name,Ear_Tag,Sex,Birth_Date,Weight,Weight_Grams,Rufus_Intensity,Ownership,Attention,Culled,Cull_Date,Cull_Reason,Sold_Date,Sale_Price,Buyer,Deceased_Date,Death_Cause',
          'Rabbit,Maple,MP-1,Doe,2025-03-04,10 lb 4 oz,4650,High,Owned,Yes,No,,,2026-01-10,125.50,Ada Lovelace,,',
        ]),
      ],
      makeEmptySnapshot(),
      { fallbackSpeciesName: 'Rabbit' }
    );

    expect(preview.animals).toHaveLength(1);
    const maple = preview.animals[0];
    expect(maple.name).toBe('Maple');
    expect(maple.weightGrams).toBe(4650);
    expect(maple.rufusLevel).toBe('High');
    expect(maple.ownershipType).toBe('Owned');
    expect(maple.needsAttention).toBe(true);
    expect(maple.culled).toBe(false);
    expect(maple.soldDateIso).toContain('2026-01-10');
    expect(maple.salePriceCents).toBe(12550);
    expect(maple.buyerName).toBe('Ada Lovelace');
  });

  it('records a culled and a deceased animal with their dates, reasons and causes', () => {
    const preview = UniversalPedigreeImporter.parse(
      [
        csv([
          'Species,Name,Ear_Tag,Sex,Culled,Cull_Date,Cull_Reason,Deceased_Date,Death_Cause',
          'Rabbit,Clover,CL-2,Buck,Yes,2026-02-01,Injury,,',
          'Rabbit,Star,ST-3,Doe,No,,,2026-02-14,Illness',
        ]),
      ],
      makeEmptySnapshot(),
      { fallbackSpeciesName: 'Rabbit' }
    );

    const clover = preview.animals.find((animal) => animal.name === 'Clover');
    expect(clover?.culled).toBe(true);
    expect(clover?.cullDateIso).toContain('2026-02-01');
    expect(clover?.cullReason).toBe('Injury');

    const star = preview.animals.find((animal) => animal.name === 'Star');
    expect(star?.deceasedDateIso).toContain('2026-02-14');
    expect(star?.deathCause).toBe('Illness');
  });

  it('falls back to the human weight label when no grams column is present', () => {
    const preview = UniversalPedigreeImporter.parse(
      [
        csv([
          'Species,Name,Ear_Tag,Sex,Weight,Weight_Unit',
          'Rabbit,Willow,WL-4,Doe,2 kg,kg',
        ]),
      ],
      makeEmptySnapshot(),
      { fallbackSpeciesName: 'Rabbit' }
    );

    expect(preview.animals[0].weightGrams).toBe(2000);
  });
});

describe('Evans XML import entry', () => {
  const MALFORMED_XML = '<ExportedData><Animals><Record><CID>1</CID></Animals></ExportedData>';

  function xmlInput(fileName: string, text: string) {
    return { fileName, bytes: new TextEncoder().encode(text) };
  }

  it('is registered as an XML-only import format with a plain name', () => {
    const importer = getPlatformImporterById('evans-xml');
    expect(importer.id).toBe('evans-xml');
    expect(importer.acceptedExtensions).toEqual(['.xml']);
    expect(importer.name).toMatch(/Evans XML/i);
    expect(PLATFORM_IMPORTERS.some((entry) => entry.id === 'evans-xml')).toBe(true);
  });

  it('reports a broken XML file as a plain warning and writes nothing', () => {
    const importer = getPlatformImporterById('evans-xml');
    const preview = importer.parse(
      [xmlInput('broken.xml', MALFORMED_XML)],
      makeEmptySnapshot(),
      { fallbackSpeciesName: 'Rabbit' }
    );

    expect(preview.platformId).toBe('evans-xml');
    expect(preview.archiveNames).toEqual(['broken.xml']);
    expect(preview.animals).toEqual([]);
    expect(preview.warnings.join(' ')).toMatch(/not well-formed XML/i);
  });
});

describe('herdBoss import passes', () => {
  const enc = (text: string) => new TextEncoder().encode(text);

  function parseCsv(csv: string) {
    return HerdBossImporter.parse([{ fileName: 'animals.csv', bytes: enc(csv) }], makeEmptySnapshot(), { fallbackSpeciesName: 'Rabbit' });
  }

  function parseJson(payload: unknown) {
    return HerdBossImporter.parse([{ fileName: 'export.json', bytes: enc(JSON.stringify(payload)) }], makeEmptySnapshot(), { fallbackSpeciesName: 'Rabbit' });
  }

  it('indexes primary animals, their cages and their sire/dam lineage', () => {
    const preview = parseCsv(
      [
        'ID,Species,Name,Tag,Sex,Birth_Date,Sire,Dam,Cage,Section',
        '101,Rabbit,Founder Buck,FB1,Buck,2022-03-01,,,A-1,Barn',
        '102,Rabbit,Founder Doe,FD2,Doe,2022-04-10,,,A-1,Barn',
        '103,Rabbit,Kit Three,KT3,Buck,2025-01-12,FB1,FD2,B-2,Barn',
      ].join('\n')
    );
    const byName = new Map(preview.animals.map((a) => [a.name, a]));
    expect(preview.animals).toHaveLength(3);
    expect(byName.get('Kit Three')?.sireId).toBe(byName.get('Founder Buck')?.id);
    expect(byName.get('Kit Three')?.damId).toBe(byName.get('Founder Doe')?.id);
    expect(preview.cages.map((c) => c.label).sort()).toEqual(['A-1', 'B-2']);
    expect(preview.animals.every((a) => a.species === 'Rabbit')).toBe(true);
  });

  it('materialises weights, treatments, notes, breedings and shows as their own records', () => {
    const preview = parseJson({
      Animals: [
        { ID: 'A1', Species: 'Rabbit', Name: 'Alpha Doe', Sex: 'Doe', Birth_Date: '2024-01-05', Sire: 'A0', Dam: 'B0' },
        { ID: 'A0', Species: 'Rabbit', Name: 'Sire Buck', Sex: 'Buck', Birth_Date: '2022-01-01' },
      ],
      Weights: [{ AnimalID: 'A1', Weight: 4500, Weigh_Date: '2025-01-01' }],
      Breedings: [{ Sire: 'A0', Dam: 'A1', Bred_Date: '2025-02-01', Due_Date: '2025-03-02' }],
      Treatments: [{ AnimalID: 'A1', Medication: 'Ivermectin', Dosage: '0.2ml', Treatment_Date: '2025-01-10', Withdrawal_Date: '2025-02-10' }],
      Notes: [{ AnimalID: 'A1', Note: 'Nest box check', Due_Date: '2025-02-20' }],
      Show: [{ Show_Name: 'County Fair', Show_Date: '2025-06-01', Placing: '1st', Judge: 'Smith' }],
    });
    expect(preview.animals.map((a) => a.name)).toEqual(expect.arrayContaining(['Alpha Doe', 'Sire Buck']));
    expect(preview.breedings).toHaveLength(1);
    expect(preview.shows).toHaveLength(1);
    expect(preview.careLogs.some((log) => log.type === 'Health / Vet' && /0\.2ml/.test(log.notes ?? ''))).toBe(true);
    expect(preview.careLogs.some((log) => log.type === 'Journal Note' && /Nest box check/.test(log.notes ?? ''))).toBe(true);
    const weightLog = preview.careLogs.find((log) => log.type === 'Weight Check');
    expect(weightLog?.weightGrams).toBeGreaterThan(0);
  });

  it('stages photo rows without importing binary blobs and keeps the QA report', () => {
    const preview = parseJson({
      Animals: [{ ID: 'A1', Species: 'Rabbit', Name: 'Alpha Doe', Sex: 'Doe' }],
      Photos: [{ AnimalID: 'A1', FileName: 'a1.jpg', Caption: 'front' }],
    });
    expect(preview.animals).toHaveLength(1);
    expect(preview.schemaDiagnosticReport).toContain('Importer: HerdBoss');
    expect(preview.schemaDiagnosticReport).toContain('Tables Detected');
    expect(preview.diagnostics.length).toBeGreaterThanOrEqual(1);
  });

  it('reports a broken archive instead of importing half a herd', () => {
    const preview = HerdBossImporter.parse([{ fileName: 'export.json', bytes: enc('{not json') }], makeEmptySnapshot(), {
      fallbackSpeciesName: 'Rabbit',
    });
    expect(preview.animals).toHaveLength(0);
    expect(preview.warnings.length).toBeGreaterThan(0);
  });
});

describe('importedAnimalCompleteness — an incoming record has to name its animal', () => {
  it('keeps a record with a name or a tattoo and skips the anonymous one', () => {
    expect(isIdentifiableImportedAnimal({ name: 'Clover', tattoo: '' })).toBe(true);
    expect(isIdentifiableImportedAnimal({ name: '   ', tattoo: 'A-12' })).toBe(true);
    // The audit's failing record: `{ id, species }` installed cleanly and rendered as "Unnamed".
    expect(isIdentifiableImportedAnimal({ name: '', tattoo: '' })).toBe(false);
    expect(isIdentifiableImportedAnimal({})).toBe(false);

    const { kept, skipped } = partitionIdentifiableImportedAnimals([
      { id: 'a', name: 'Clover' },
      { id: 'b' },
      { id: 'c', tattoo: 'A-12' },
    ]);
    expect(kept.map((animal) => animal.id)).toEqual(['a', 'c']);
    expect(skipped.map((animal) => animal.id)).toEqual(['b']);
  });

  it('words the skip count once, and not at all when nothing was skipped', () => {
    expect(describeSkippedImportedAnimals(0)).toBeNull();
    expect(describeSkippedImportedAnimals(1)).toContain('1 imported record skipped');
    expect(describeSkippedImportedAnimals(3)).toContain('3 imported records skipped');
  });
});
