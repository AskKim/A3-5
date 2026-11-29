/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Proves a HerdBoss JSON export and its side tables (weights, breedings,
 * treatments, notes, shows, photos, cages) land in the right place — and that a broken export says
 * so instead of importing half a herd.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * HerdBoss JSON + table-family coverage (`src/domain/__tests__/herdBossImporterTables.test.ts`).
 *
 * The existing `herdBossImporter.test.ts` drives CSV animal rows end to end. This suite covers what
 * it cannot reach: the JSON collection path (`buildNormalizedTablesFromEntry`), the classifier's
 * non-animal families (`classifyHerdBossTable`), and how each family is materialised — weight and
 * treatment care logs, breeding records, show events, cages, media manifests — plus the QA column
 * report the diagnostics panel copies. The row that sent me here expected an "XLSX worksheet
 * branch"; there is none in this importer (binary spreadsheets are deferred with a message pointing
 * at the universal importer), so the coverage went where the uncovered statements actually are.
 *
 * Two facts worth knowing before editing a fixture: HerdBoss weights are read as **pounds** unless
 * the cell carries a unit (`9.7 lb`, `4400 g`, bare `4400` → 4,400 lb ≈ 1,995,806 g), and an animal
 * whose `Notes` is an object is stored as the JSON text of that object rather than dropped.
 */

import { describe, expect, it } from 'vitest';
import { HerdBossImporter } from '../importers/herdBossImporter';
import { makeEmptySnapshot } from './testFixtures';

const enc = (text: string): Uint8Array => new TextEncoder().encode(text);

function parseCsv(csv: string) {
  return HerdBossImporter.parse([{ fileName: 'animals.csv', bytes: enc(csv) }], makeEmptySnapshot(), {
    fallbackSpeciesName: 'Rabbit',
  });
}

function parseJson(payload: unknown) {
  return HerdBossImporter.parse(
    [{ fileName: 'export.json', bytes: enc(JSON.stringify(payload)) }],
    makeEmptySnapshot(),
    { fallbackSpeciesName: 'Rabbit' }
  );
}

const COLLECTIONS = {
  Animals: [
    {
      ID: 'A1',
      Species: 'Rabbit',
      Name: 'Alpha Doe',
      Tag: 'AD1',
      Sex: 'Doe',
      Birth_Date: '2024-01-05',
      Weight: 9.7,
      Sire: 'A0',
      Dam: 'B0',
      Breed: 'New Zealand',
      Notes: { owner: 'Kim', tags: ['show', 'keeper'] },
    },
  ],
  Weights: [{ AnimalID: 'A1', Weight: 4500, Weigh_Date: '2025-01-01' }],
  Breedings: [{ Sire: 'A0', Dam: 'A1', Bred_Date: '2025-02-01', Due_Date: '2025-03-02' }],
  Treatments: [
    {
      AnimalID: 'A1',
      Medication: 'Ivermectin',
      Dosage: '0.2ml',
      Treatment_Date: '2025-01-10',
      Withdrawal_Date: '2025-02-10',
    },
  ],
  Notes: [{ AnimalID: 'A1', Note: 'Nest box check', Due_Date: '2025-02-20' }],
  Show: [{ Show_Name: 'County Fair', Show_Date: '2025-06-01', Placing: '1st', Judge: 'Smith' }],
  Photos: [{ AnimalID: 'A1', FileName: 'a1.jpg', Caption: 'front' }],
};

describe('HerdBoss JSON collections and table families', () => {
  it('classifies every collection in one JSON export and reports each in the QA column report', () => {
    const preview = parseJson(COLLECTIONS);
    const byPath = new Map(preview.diagnostics.map((d) => [d.entryPath, d]));

    expect(byPath.get('export.json#Animals')?.classification).toBe('animals');
    expect(byPath.get('export.json#Weights')?.classification).toBe('weights');
    expect(byPath.get('export.json#Breedings')?.classification).toBe('breedings');
    expect(byPath.get('export.json#Treatments')?.classification).toBe('treatments_care');
    expect(byPath.get('export.json#Notes')?.classification).toBe('notes_tasks');
    expect(byPath.get('export.json#Show')?.classification).toBe('shows');
    expect(byPath.get('export.json#Photos')?.classification).toBe('media_manifest');

    const report = preview.schemaDiagnosticReport;
    expect(report).toContain('Tables Detected (7)');
    expect(report).toContain('- [animals] export.json :: export.json#Animals (1 rows)');
    expect(report).toContain('Headers: ID, Species, Name, Tag, Sex, Birth_Date, Weight');
    expect(preview.warnings.join('\n')).toContain('photo reference');
  });

  it('imports a JSON animal with its nested Notes_ object kept as text and parents stubbed', () => {
    const preview = parseJson(COLLECTIONS);
    const doe = preview.animals.find((animal) => animal.name === 'Alpha Doe');

    expect(doe).toBeDefined();
    expect(doe?.sex).toBe('Female');
    expect(doe?.birthDateIso).toBe('2024-01-05');
    expect(doe?.breed).toBe('New Zealand');
    expect(doe?.notes).toContain('"owner":"Kim"');
    expect(doe?.notes).toContain('"tags":["show","keeper"]');

    const sire = preview.animals.find((animal) => animal.id === doe?.sireId);
    const dam = preview.animals.find((animal) => animal.id === doe?.damId);
    expect(sire?.name).toBe('A0');
    expect(dam?.name).toBe('B0');
    expect(preview.parentLinksResolved).toBeGreaterThanOrEqual(2);
    expect(preview.placeholderAncestorsCreated).toBeGreaterThanOrEqual(1);
  });

  it('materialises weight rows as Weight Check care logs on the referenced animal', () => {
    const preview = parseJson(COLLECTIONS);
    const weightLog = preview.careLogs.find((log) => log.type === 'Weight Check');

    expect(weightLog).toBeDefined();
    expect(weightLog?.animalId).toBe(preview.animals.find((a) => a.name === 'Alpha Doe')?.id);
    expect(weightLog?.dateIso).toBe('2025-01-01');
    expect(weightLog?.weightGrams).toBe(2041166);
  });

  it('materialises treatment rows as Health / Vet care logs carrying the dose and withdrawal date', () => {
    const preview = parseJson(COLLECTIONS);
    const treatment = preview.careLogs.find((log) => log.type === 'Health / Vet');

    expect(treatment).toBeDefined();
    expect(treatment?.title).toBe('Ivermectin');
    expect(treatment?.dateIso).toBe('2025-01-10');
    expect(treatment?.notes).toContain('Dose: 0.2ml');
    expect(treatment?.notes).toContain('Withdrawal: 2025-02-10');
  });

  it('materialises breeding rows with both parents named and the expected due date', () => {
    const preview = parseJson(COLLECTIONS);
    const [breeding] = preview.breedings;

    expect(preview.breedings).toHaveLength(1);
    expect(breeding.sireName).toBe('A0');
    expect(breeding.damName).toBe('Alpha Doe');
    expect(breeding.bredDateIso).toBe('2025-02-01');
    expect(breeding.expectedDueDateIso).toBe('2025-03-02');
    expect(breeding.status).toBe('Bred');
  });

  it('keeps note rows as journal entries rather than inventing a task', () => {
    const preview = parseJson(COLLECTIONS);
    const note = preview.careLogs.find((log) => log.type === 'Journal Note');

    expect(note?.notes).toBe('Nest box check');
    expect(note?.dateIso).toBe('2025-02-20');
    expect(preview.tasks).toHaveLength(0);
  });

  it('creates one show event per show row and leaves the placing in its notes', () => {
    const preview = parseJson(COLLECTIONS);
    const [show] = preview.shows;

    expect(preview.shows).toHaveLength(1);
    expect(show.name).toBe('County Fair');
    expect(show.eventDateIso).toBe('2025-06-01');
    expect(show.notes).toBe('1st');
    expect(show.sanctioningBody).toBe('Imported');
  });

  it('turns a group table into a cage and does not invent animals from it', () => {
    // The file name decides the family here: `animals.csv` with these headers would be read as
    // animals (it has a Name column), while `cages.csv` is classified as a group table.
    const preview = HerdBossImporter.parse(
      [{ fileName: 'cages.csv', bytes: enc('Cage,Name,AnimalID\nHutch 1,Gram Doe,1\n') }],
      makeEmptySnapshot(),
      { fallbackSpeciesName: 'Rabbit' }
    );

    expect(preview.diagnostics.map((d) => d.classification)).toEqual(['cages_groups']);
    expect(preview.cages).toHaveLength(1);
    expect(preview.cages[0].label).toBe('Gram Doe');
    expect(preview.cages[0].section).toBe('HerdBoss Group');
    expect(preview.cages[0].capacity).toBe(10);
    expect(preview.animals).toHaveLength(0);
  });

  it('reads a unit-bearing weight as stated and a bare weight as pounds', () => {
    const preview = parseCsv(
      [
        'ID,Species,Name,Sex,Weight',
        '1,Rabbit,Gram Doe,Doe,4400 g',
        '2,Rabbit,Pound Doe,Doe,9.7 lb',
        '3,Rabbit,Bare Doe,Doe,4400',
      ].join('\n')
    );
    const byName = new Map(preview.animals.map((animal) => [animal.name, animal.weightGrams]));

    expect(byName.get('Gram Doe')).toBe(4400);
    expect(byName.get('Pound Doe')).toBe(4400);
    expect(byName.get('Bare Doe')).toBe(1995806);
  });

  it('accepts a tab-separated table like a CSV one', () => {
    const preview = HerdBossImporter.parse(
      [{ fileName: 'animals.tsv', bytes: enc('Name\tTag\tSex\nTab Doe\tT1\tDoe\n') }],
      makeEmptySnapshot(),
      { fallbackSpeciesName: 'Rabbit' }
    );

    expect(preview.animals).toHaveLength(1);
    expect(preview.animals[0].name).toBe('Tab Doe');
    expect(preview.animals[0].tattoo).toBe('T1');
  });

  it('returns an empty preview and the guidance warning when the JSON will not parse', () => {
    const preview = HerdBossImporter.parse(
      [{ fileName: 'broken.json', bytes: enc('{"Animals": [') }],
      makeEmptySnapshot(),
      { fallbackSpeciesName: 'Rabbit' }
    );

    expect(preview.animals).toHaveLength(0);
    expect(preview.diagnostics).toHaveLength(0);
    expect(preview.warnings.join('\n')).toContain('No animal, breeding, or care rows matched yet');
  });

  it('creates a species profile for an unknown species but not for a preset', () => {
    const custom = parseCsv('ID,Species,Name,Sex\n1,Silver Fox,Custom Doe,Doe\n');
    expect(custom.speciesDetected).toEqual(['Silver Fox']);
    expect(custom.newSpeciesProfiles.map((profile) => profile.id)).toEqual(['species-silver-fox']);

    const preset = parseCsv('ID,Species,Name,Sex\n1,Rabbit,Preset Doe,Doe\n');
    expect(preset.speciesDetected).toEqual(['Rabbit']);
    expect(preset.newSpeciesProfiles).toHaveLength(0);
  });
});
