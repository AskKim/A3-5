// @vitest-environment node
/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */

import { describe, expect, it } from 'vitest';
import { HerdBossImporter } from '../../domain/importers/herdBossImporter';
import { parseBackupArchiveInput } from '../../domain/backupArchive';
import { exportWorkspaceBackupJson } from '../../domain/syncAndExports';
import { makeEmptySnapshot, makeSettings } from '../../domain/__tests__/testFixtures';
import { parseAndValidateCsv } from '@features/csv-importer/csvImporter';
import { exportRecordsToCsv } from '@features/csv-exporter';
import {
  createAnimalCsvExportSchema,
  createAnimalCsvSchemaConfig,
} from '../animalCsvConfig';
import {
  deserializeAnimalProfiles,
  serializeAnimalProfiles,
} from '../animalProfileSchema';

function encodeCsv(csv: string): Uint8Array {
  return new TextEncoder().encode(csv);
}

const ANIMALS_CSV = [
  'ID,Species,Name,Tag,Sex,Status,Birth_Date,Weight,Rufus,Sire,Dam',
  '1,Goat,Doe One,D1,Doe,Active,2023-01-10,45,High,,',
  '2,Goat,Buck Two,B2,Buck,Active,2022-05-04,60,Low,,',
  '3,Goat,Kid Three,K3,Unknown,Junior,2024-03-01,12,,Buck Two,Doe One',
].join('\n');

const BREEDINGS_CSV = [
  'Sire,Dam,Breeding Date,Live Count,Status',
  'Buck Two,Doe One,2023-09-01,2,Born',
].join('\n');

const WEIGHTS_CSV = [
  'Animal,Weight,Weight Unit,Date',
  'Doe One,46,kg,2024-01-02',
].join('\n');

const TREATMENTS_CSV = [
  'Animal,Medication,Dose,Date',
  'Doe One,Vaccine,2ml,2024-02-03',
].join('\n');

describe('Herd Boss bridge out pipeline', () => {
  it('imports a synthetic fixture with zero lost animals, breedings, weights or treatments', () => {
    const preview = HerdBossImporter.parse(
      [
        { fileName: 'animals.csv', bytes: encodeCsv(ANIMALS_CSV) },
        { fileName: 'breedings.csv', bytes: encodeCsv(BREEDINGS_CSV) },
        { fileName: 'weights.csv', bytes: encodeCsv(WEIGHTS_CSV) },
        { fileName: 'treatments.csv', bytes: encodeCsv(TREATMENTS_CSV) },
      ],
      makeEmptySnapshot(),
      { fallbackSpeciesName: 'Goat' }
    );

    expect(preview.animals).toHaveLength(3);
    expect(preview.breedings).toHaveLength(1);
    expect(preview.careLogs.length).toBeGreaterThanOrEqual(2);

    for (const a of preview.animals) {
      expect(a.species).toBe('Goat');
    }

    const doe = preview.animals.find((a) => a.name === 'Doe One');
    expect(doe?.rufusLevel).toBe('High');
    expect((doe?.weightGrams ?? 0)).toBeGreaterThan(0);

    const kid = preview.animals.find((a) => a.name === 'Kid Three');
    expect(kid?.sireId).toBeTruthy();
    expect(kid?.damId).toBeTruthy();
  });

  it('round-trips animals through serializeAnimalProfiles / deserializeAnimalProfiles', () => {
    const preview = HerdBossImporter.parse(
      [{ fileName: 'animals.csv', bytes: encodeCsv(ANIMALS_CSV) }],
      makeEmptySnapshot(),
      { fallbackSpeciesName: 'Goat' }
    );

    const json = serializeAnimalProfiles(preview.animals);
    const restored = deserializeAnimalProfiles(json);

    expect(restored).toHaveLength(preview.animals.length);
    const byName = new Map(restored.map((a) => [a.name, a]));
    for (const original of preview.animals) {
      const r = byName.get(original.name);
      expect(r, `missing ${original.name}`).toBeTruthy();
      expect(r?.species).toBe(original.species);
      expect(r?.tattoo).toBe(original.tattoo);
      expect(r?.weightGrams).toBe(original.weightGrams);
      expect(r?.rufusLevel).toBe(original.rufusLevel);
    }
  });

  it('round-trips animals through the lossless CSV export and re-import', () => {
    const preview = HerdBossImporter.parse(
      [{ fileName: 'animals.csv', bytes: encodeCsv(ANIMALS_CSV) }],
      makeEmptySnapshot(),
      { fallbackSpeciesName: 'Goat' }
    );

    const byId = new Map(preview.animals.map((a) => [a.id, a]));
    const schema = createAnimalCsvExportSchema({ animalById: byId });
    const exported = exportRecordsToCsv(preview.animals, schema, {
      filePrefix: 'herdboss-bridge',
      dateSlug: '2026-01-01',
    });

    const reimported = parseAndValidateCsv(
      exported.csvText,
      createAnimalCsvSchemaConfig({ fallbackSpecies: 'Goat' })
    );

    expect(reimported.validRecords).toHaveLength(preview.animals.length);
    expect(reimported.issues.filter((i) => i.severity === 'error')).toEqual([]);

    const byName = new Map(reimported.validRecords.map((a) => [a.name, a]));
    for (const original of preview.animals) {
      const r = byName.get(original.name);
      expect(r, `missing ${original.name}`).toBeTruthy();
      expect(r?.species).toBe(original.species);
      expect(r?.tattoo).toBe(original.tattoo);
    }
  });

  it('round-trips animals, breedings and care logs through the JSON backup', () => {
    const preview = HerdBossImporter.parse(
      [
        { fileName: 'animals.csv', bytes: encodeCsv(ANIMALS_CSV) },
        { fileName: 'breedings.csv', bytes: encodeCsv(BREEDINGS_CSV) },
        { fileName: 'weights.csv', bytes: encodeCsv(WEIGHTS_CSV) },
        { fileName: 'treatments.csv', bytes: encodeCsv(TREATMENTS_CSV) },
      ],
      makeEmptySnapshot(),
      { fallbackSpeciesName: 'Goat' }
    );

    const snapshot = makeEmptySnapshot({
      animals: preview.animals,
      breedings: preview.breedings,
      careLogs: preview.careLogs,
      tasks: preview.tasks,
      cages: preview.cages,
      speciesProfiles: [...makeEmptySnapshot().speciesProfiles, ...preview.newSpeciesProfiles],
    });

    const json = exportWorkspaceBackupJson(snapshot);
    const parsed = parseBackupArchiveInput(
      new TextEncoder().encode(json),
      'bridge.json',
      makeSettings()
    ) as { kind: 'full_snapshot'; snapshot: ReturnType<typeof makeEmptySnapshot> };

    expect(parsed.snapshot.animals).toHaveLength(preview.animals.length);
    expect(parsed.snapshot.breedings).toHaveLength(preview.breedings.length);
    expect(parsed.snapshot.careLogs).toHaveLength(preview.careLogs.length);
  });
});
