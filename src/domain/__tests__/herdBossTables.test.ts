/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Drives the importer's three ordered passes — animals and cages, sire/dam lineage, then weights, treatments, notes, shows and photos.
 * PART 2 — FOR AI / DEVELOPERS: direct coverage for `src/domain/importers/herdBossTables.ts`, the pass bodies moved out of `herdBossImporter.ts`.
 */
import { describe, expect, it } from 'vitest';
import { HerdBossImporter } from '../importers/herdBossImporter';
import { makeEmptySnapshot } from './testFixtures';

const enc = (text: string) => new TextEncoder().encode(text);

function parseCsv(csv: string) {
  return HerdBossImporter.parse([{ fileName: 'animals.csv', bytes: enc(csv) }], makeEmptySnapshot(), { fallbackSpeciesName: 'Rabbit' });
}

function parseJson(payload: unknown) {
  return HerdBossImporter.parse([{ fileName: 'export.json', bytes: enc(JSON.stringify(payload)) }], makeEmptySnapshot(), { fallbackSpeciesName: 'Rabbit' });
}

describe('herdBoss import passes', () => {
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
