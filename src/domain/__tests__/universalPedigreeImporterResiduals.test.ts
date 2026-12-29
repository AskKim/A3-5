/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: A pedigree spreadsheet that arrived inside a folder of archives still
 * produces a named animal instead of an empty preview.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * `src/domain/__tests__/universalPedigreeImporterResiduals.test.ts` (IMP-601)
 *
 * `universalPedigreeImporterFlows.test.ts` and `resilienceAndUniversalImport.test.ts` cover the
 * flat/CSV/JSON happy paths; this suite covers the arms they leave dark: the nested `.zip` payload
 * and the bounded JSON tree. Assertions are the animals a keeper reads back, never internals.
 */

import { describe, expect, it } from 'vitest';
import { strToU8, zipSync } from 'fflate';
import { UniversalPedigreeImporter } from '../importers/universalPedigreeImporter';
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
