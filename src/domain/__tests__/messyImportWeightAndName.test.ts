/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The messy-import fixtures for a date in Weight, text in Weight and a blank
 * Name now give every import door the same clean result and the same plain warnings.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * M1 of `workorder-messy-import-1`: run the four fixture files through the real readers
 * (`UniversalPedigreeImporter.parse` for CSV, own CSV and JSON; `HerdBossImporter.parse`) and pin
 * the shared weight and name reader's output.
 */
import fs from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import { isHerdRosterCsvText } from '../csvExport';
import { HerdBossImporter } from '../importers/herdBossImporter';
import { UniversalPedigreeImporter } from '../importers/universalPedigreeImporter';
import { makeEmptySnapshot } from './testFixtures';

const FIXTURE_DIR = path.join(
  process.cwd(),
  'docs/agent/findings/messy-imports-2026-12-21/inputs'
);

function file(name: string) {
  return {
    fileName: name,
    bytes: new Uint8Array(fs.readFileSync(path.join(FIXTURE_DIR, name))),
  };
}

function parseUniversal(name: string) {
  return UniversalPedigreeImporter.parse([file(name)], makeEmptySnapshot(), {
    fallbackSpeciesName: 'Rabbit',
  });
}

function parseHerdBoss(name: string) {
  return HerdBossImporter.parse([file(name)], makeEmptySnapshot(), {
    fallbackSpeciesName: 'Rabbit',
  });
}

const WEIGHT_WARNING = '2 weight value(s) were not numbers and were set to 0.';
const NAME_WARNING = 'The file had no name for 1 animal(s), so the ear tag was used.';
const DATE_WEIGHT_GRAMS = Math.round(2000 * 453.59237);

describe('M1 shared weight and name reader over the four messy fixtures', () => {
  it('cleans the external spreadsheet CSV', () => {
    const preview = parseUniversal('external-spreadsheet-messy.csv');

    expect(preview.animals.some((animal) => animal.weightGrams === DATE_WEIGHT_GRAMS)).toBe(false);
    expect(preview.animals.find((animal) => animal.tattoo === 'F-4')?.weightGrams).toBe(0);
    expect(preview.animals.find((animal) => animal.tattoo === 'H-5')?.weightGrams).toBe(0);
    expect(preview.animals.find((animal) => animal.tattoo === 'BLANK-1')?.name).toBe('BLANK-1');
    expect(preview.warnings).toContain(WEIGHT_WARNING);
    expect(preview.warnings).toContain(NAME_WARNING);
  });

  it('cleans the own-herd roster CSV the same way', () => {
    const raw = fs.readFileSync(path.join(FIXTURE_DIR, 'own-herd-roster-messy.csv'), 'utf8');
    expect(isHerdRosterCsvText(raw)).toBe(true);

    const preview = parseUniversal('own-herd-roster-messy.csv');

    expect(preview.animals.some((animal) => animal.weightGrams === DATE_WEIGHT_GRAMS)).toBe(false);
    expect(preview.animals.find((animal) => animal.tattoo === 'F-4')?.weightGrams).toBe(0);
    expect(preview.animals.find((animal) => animal.tattoo === 'H-5')?.weightGrams).toBe(0);
    expect(preview.animals.find((animal) => animal.tattoo === 'BLANK-1')?.name).toBe('BLANK-1');
    expect(preview.warnings).toContain(WEIGHT_WARNING);
    expect(preview.warnings).toContain(NAME_WARNING);
  });

  it('cleans the JSON tree the same way', () => {
    const preview = parseUniversal('external-animals-messy.json');

    expect(preview.animals.some((animal) => animal.weightGrams === DATE_WEIGHT_GRAMS)).toBe(false);
    expect(preview.animals.find((animal) => animal.tattoo === 'F-4')?.weightGrams).toBe(0);
    expect(preview.animals.find((animal) => animal.tattoo === 'H-5')?.weightGrams).toBe(0);
    expect(preview.animals.find((animal) => animal.tattoo === 'BLANK-1')?.name).toBe('BLANK-1');
    expect(preview.warnings).toContain(WEIGHT_WARNING);
    expect(preview.warnings).toContain(NAME_WARNING);
  });

  it('cleans the HerdBoss CSV and prints the same weight sentence', () => {
    const preview = parseHerdBoss('herdboss-messy.csv');

    expect(preview.animals.some((animal) => animal.weightGrams === DATE_WEIGHT_GRAMS)).toBe(false);
    expect(preview.animals.find((animal) => animal.tattoo === 'F-4')?.weightGrams).toBe(0);
    expect(preview.animals.find((animal) => animal.tattoo === 'D-3')?.weightGrams).toBe(0);
    expect(preview.animals.find((animal) => animal.tattoo === 'BLANK-1')?.name).toBe('BLANK-1');
    expect(preview.warnings).toContain(WEIGHT_WARNING);
    expect(preview.warnings).toContain(NAME_WARNING);
  });

  it('prints the same weight sentence on CSV, own CSV and JSON', () => {
    const weightWarnings = [
      parseUniversal('external-spreadsheet-messy.csv'),
      parseUniversal('own-herd-roster-messy.csv'),
      parseUniversal('external-animals-messy.json'),
    ].map((preview) => preview.warnings.filter((line) => line.includes('weight')));

    expect(weightWarnings).toEqual([[WEIGHT_WARNING], [WEIGHT_WARNING], [WEIGHT_WARNING]]);
  });
});
