/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * A photo inside the import ZIP can separate a hyphenated ear tag from the rest of its name.
 */
import { strToU8, zipSync } from 'fflate';
import { describe, expect, it } from 'vitest';
import { UniversalPedigreeImporter } from '../importers/csvPedigreeImporter';
import { makeEmptySnapshot } from './testFixtures';

const PNG = new Uint8Array([
  0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0x00, 0x00, 0x00, 0x0d, 0x49, 0x48, 0x44, 0x52,
  0x00, 0x00, 0x00, 0x01, 0x00, 0x00, 0x00, 0x01, 0x08, 0x06, 0x00, 0x00, 0x00, 0x1f, 0x15, 0xc4,
  0x89, 0x00, 0x00, 0x00, 0x0a, 0x49, 0x44, 0x41, 0x54, 0x78, 0x9c, 0x63, 0x00, 0x01, 0x00, 0x00,
  0x05, 0x00, 0x05, 0x0d, 0x0d, 0x2d, 0x0d, 0x00, 0x00, 0x00, 0x00, 0x49, 0x45, 0x4e, 0x44, 0xae,
  0x42, 0x60, 0x82,
]);

describe('ZIP photo named after a hyphenated tag', () => {
  it('matches T12-side.jpg to the animal tagged T12', () => {
    const zipBytes = zipSync({
      'herd.csv': strToU8('Name,Tattoo\nBella,T12\n'),
      'photos/T12-side.jpg': PNG,
    });
    const preview = UniversalPedigreeImporter.parse(
      [{ fileName: 'export.zip', bytes: zipBytes }],
      makeEmptySnapshot(),
      { fallbackSpeciesName: 'Rabbit' }
    );

    expect(preview.stagedPhotos).toHaveLength(1);
    expect(preview.stagedPhotos[0].animalId).toBe(preview.animals[0].id);
  });
});
