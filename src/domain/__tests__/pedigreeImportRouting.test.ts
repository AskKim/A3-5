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

  it('imports one animal when the same tattoo appears in the table and the chart', () => {
    const table = 'Name,Tattoo,Sex\nCopper,CP-1,Doe\nClover,CLV1,Doe\n';
    const preview = runExternalImportParse(
      'universal-pedigree',
      [zip('both.zip', { 'herd.csv': table, 'copper.htm': CHART })],
      makeEmptySnapshot(),
      OPTIONS,
      'evans-pedigree'
    );

    const copper = preview.animals.filter((animal) => animal.tattoo === 'CP-1');
    expect(copper.map((animal) => animal.name)).toEqual(['Copper']);
  });

  it('keeps the chart pedigree links when the table already has the same tattoo', () => {
    const table = 'Name,Tattoo,Sex\nCopper,CP-1,Doe\n';
    const chart =
      '<html><head><title>Pedigree - Copper (CP-1)</title></head><body>' +
      '<div>Name: Copper</div><div>Ear Tag: CP-1</div><div>Sex: Doe</div>' +
      '<table>' +
      '<tr><td rowspan="4">Name: Copper<br>Ear Tag: CP-1<br>Sex: Doe<br>DOB: 2024-03-15</td>' +
      '<td rowspan="2">Name: Oak King<br>Ear Tag: OK-01</td>' +
      '<td>Name: Senior Sire<br>Ear Tag: SS-01</td></tr>' +
      '<tr><td>Name: Senior Dam<br>Ear Tag: SD-01</td></tr>' +
      '<tr><td rowspan="2">Name: Valley Queen<br>Ear Tag: VQ-02</td>' +
      '<td>Name: Maternal Grandsire<br>Ear Tag: MS-01</td></tr>' +
      '<tr><td>Name: Maternal Granddam<br>Ear Tag: MD-01</td></tr>' +
      '</table></body></html>';
    const preview = runExternalImportParse(
      'universal-pedigree',
      [zip('linked.zip', { 'herd.csv': table, 'copper.htm': chart })],
      makeEmptySnapshot(),
      OPTIONS,
      'evans-pedigree'
    );

    const copper = preview.animals.filter((animal) => animal.tattoo === 'CP-1');
    expect(copper).toHaveLength(1);
    const sire = preview.animals.find((animal) => animal.tattoo === 'OK-01');
    const dam = preview.animals.find((animal) => animal.tattoo === 'VQ-02');
    expect(sire).toBeDefined();
    expect(dam).toBeDefined();
    expect(copper[0]?.sireId).toBe(sire?.id);
    expect(copper[0]?.damId).toBe(dam?.id);
    // Fields only the chart carries survive the merge too.
    expect(copper[0]?.birthDateIso).toBe('2024-03-15');
    expect(copper[0]?.sex).toBe('Female');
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
