/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Two import shapes a keeper actually receives — a pedigree spreadsheet that
 * arrived inside a folder of archives, and an Evans chart whose page has no subject box at all —
 * still produce a named animal instead of an empty preview.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * `src/domain/__tests__/universalPedigreeImporterResiduals.test.ts` (IMP-601)
 *
 * `universalPedigreeImporterFlows.test.ts` and `resilienceAndUniversalImport.test.ts` cover the
 * flat/CSV/JSON happy paths and the labelled ancestor blocks; this suite covers the arms they leave
 * dark: the nested `.zip` payload and the degenerate Evans table with neither a subject column nor
 * subject text. Assertions are the animals a keeper reads back, never internals.
 */

import { describe, expect, it } from 'vitest';
import { strToU8, zipSync } from 'fflate';
import {
  EvansPedigreeImporter,
  UniversalPedigreeImporter,
} from '../importers/universalPedigreeImporter';
import { makeEmptySnapshot } from './testFixtures';

function encodeUtf8(str: string): Uint8Array {
  return new TextEncoder().encode(str);
}

function file(fileName: string, body: string | Uint8Array) {
  return {
    fileName,
    bytes: typeof body === 'string' ? encodeUtf8(body) : body,
  };
}

describe('UniversalPedigreeImporter — nested archives', () => {
  it('reads a table that arrived inside a zip inside a zip', () => {
    const inner = zipSync({
      'herd/animals.csv': strToU8(
        ['Species,Name,Ear_Tag,Sex', 'Rabbit,Nested Buck,NB-1,Buck'].join('\n')
      ),
    });
    const outer = zipSync({ 'export/inner.zip': inner });

    const preview = UniversalPedigreeImporter.parse(
      [file('keeper-export.zip', outer)],
      makeEmptySnapshot(),
      { fallbackSpeciesName: 'Rabbit' }
    );

    expect(preview.animals).toHaveLength(1);
    expect(preview.animals[0].name).toBe('Nested Buck');
    expect(preview.animals[0].tattoo).toBe('NB-1');
    expect(preview.animals[0].sex).toBe('Male');
    expect(preview.warnings.some((warning) => warning.includes('keeper-export.zip'))).toBe(false);
  });

  it('counts a nested sheet once even when the outer archive also holds a photo', () => {
    const inner = zipSync({
      'animals.csv': strToU8(['Name,Ear Tag,Sex', 'Inner Doe,ID-2,Doe'].join('\n')),
    });
    const outer = zipSync({
      'inner.zip': inner,
      'photos/inner.JPG': new Uint8Array([0xff, 0xd8, 0xff, 0xe0, 0x00, 0x10]),
    });

    const preview = UniversalPedigreeImporter.parse(
      [file('mixed.zip', outer)],
      makeEmptySnapshot(),
      { fallbackSpeciesName: 'Rabbit' }
    );

    expect(preview.animals).toHaveLength(1);
    expect(preview.animals[0].name).toBe('Inner Doe');
    expect(preview.animals[0].sex).toBe('Female');
  });
});

describe('EvansPedigreeImporter — a chart with no subject cell', () => {
  it('names the subject from the page title when there is neither a subject column nor subject text', () => {
    const html = [
      '<html><head><title>Pedigree - Copper Hollow</title></head><body><table>',
      '<tr><td>Sire Name<br/>Tattoo: SN-1</td><td>Grandsire<br/>Tattoo: G-1</td></tr>',
      '<tr><td>Dam Name<br/>Tattoo: DM-1</td><td>Granddam<br/>Tattoo: G-2</td></tr>',
      '</table></body></html>',
    ].join('');

    const preview = EvansPedigreeImporter.parse(
      [file('copper-hollow.htm', html)],
      makeEmptySnapshot(),
      { fallbackSpeciesName: 'Rabbit' }
    );

    // The title names the subject, so the page never becomes an empty import.
    expect(preview.animals).toHaveLength(1);
    expect(preview.animals[0].name).toContain('Copper Hollow');
    // No sex is written on the page, so none is invented for the record.
    expect(preview.animals[0].sex).toBe('Unknown');
  });

  it('invents nobody from a subject-less chart that carries no title either', () => {
    const html = [
      '<html><body><table>',
      '<tr><td>Sire Two<br/>Tattoo: S2-1</td><td>Grandsire Two<br/>Tattoo: G2-1</td></tr>',
      '<tr><td>Dam Two<br/>Tattoo: D2-1</td><td>Granddam Two<br/>Tattoo: G2-2</td></tr>',
      '</table></body></html>',
    ].join('');

    const preview = EvansPedigreeImporter.parse(
      [file('willow-creek-chart.htm', html)],
      makeEmptySnapshot(),
      { fallbackSpeciesName: 'Rabbit' }
    );

    // A page with neither a subject cell nor a title is reported as empty, not filled with
    // placeholder animals a keeper would have to delete again.
    expect(preview.animals).toHaveLength(0);
  });
});

describe('UniversalPedigreeImporter — bounded pedigree trees', () => {
  it('stops at its depth ceiling instead of following an endless sire chain', () => {
    type JsonNode = { name?: string; sire?: JsonNode };
    let node: JsonNode = { name: 'Generation 0' };
    for (let depth = 1; depth <= 12; depth++) {
      node = { name: `Generation ${depth}`, sire: node };
    }

    const preview = UniversalPedigreeImporter.parse(
      [file('deep-tree.json', JSON.stringify({ animals: [node] }))],
      makeEmptySnapshot(),
      { fallbackSpeciesName: 'Rabbit' }
    );

    // The chain is followed only as far as the importer's ceiling, and it never throws.
    expect(preview.animals.length).toBeGreaterThan(0);
    expect(preview.animals.length).toBeLessThanOrEqual(10);
    expect(preview.animals.some((animal) => animal.name === 'Generation 12')).toBe(true);
  });
});
