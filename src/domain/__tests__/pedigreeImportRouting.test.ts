/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * Chart routing for a mixed drop: a spreadsheet `.ZIP` that also carries Evans `.HTM` charts.
 */

import { describe, expect, it } from 'vitest';
import { strToU8, zipSync } from 'fflate';
import {
  runExternalImportParse,
  splitStagedChartEntries,
} from '../importers/pedigreeImportRouting';
import { makeEmptySnapshot } from './testFixtures';

const CHART =
  '<html><head><title>Pedigree - Copper (CP-1)</title></head><body>' +
  '<p>Name: Copper</p><p>Ear Tag: CP-1</p><p>Sex: Doe</p></body></html>';

const TABLE = 'Name,Tattoo,Sex\nClover,CLV1,Doe\n';

const OPTIONS = { fallbackSpeciesName: 'Rabbit' };

function zip(fileName: string, files: Record<string, string>) {
  const members: Record<string, Uint8Array> = {};
  for (const [name, body] of Object.entries(files)) members[name] = strToU8(body);
  return { fileName, bytes: zipSync(members) };
}

describe('pedigree import chart routing', () => {
  it('imports the Evans chart and the table carried by one .ZIP as a single preview', () => {
    const preview = runExternalImportParse(
      'universal-pedigree',
      [zip('mixed.zip', { 'herd.csv': TABLE, 'copper.htm': CHART })],
      makeEmptySnapshot(),
      OPTIONS,
      'evans-pedigree'
    );

    expect(preview.platformId).toBe('universal-pedigree');
    expect(preview.archiveNames).toEqual(['mixed.zip']);
    const names = preview.animals.map((animal) => animal.name);
    expect(names).toContain('Clover');
    expect(names.some((name) => name.includes('Copper'))).toBe(true);
    expect(preview.diagnostics.map((d) => d.entryPath)).toEqual(
      expect.arrayContaining(['herd.csv', 'copper.htm'])
    );
    expect(preview.warnings.join(' ')).not.toContain('not Evans .HTM pedigrees');
  });

  it('leaves a table-only .ZIP to the selected reader', () => {
    const split = splitStagedChartEntries([zip('tables.zip', { 'herd.csv': TABLE })]);

    expect(split.hasChartEntries).toBe(false);
    expect(split.chartInputs).toEqual([]);
    expect(split.tableInputs.map((input) => input.fileName)).toEqual(['tables.zip']);
  });

  it('keeps the chart warning in the spreadsheet reader when no chart reader is routed', () => {
    const preview = runExternalImportParse(
      'universal-pedigree',
      [zip('mixed.zip', { 'herd.csv': TABLE, 'copper.htm': CHART })],
      makeEmptySnapshot(),
      OPTIONS
    );

    expect(preview.animals.map((animal) => animal.name)).toContain('Clover');
    expect(preview.warnings.join(' ')).toContain(
      'this importer reads spreadsheets and JSON, not Evans .HTM pedigrees'
    );
  });
});
