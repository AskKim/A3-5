/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * T5 of the round-trip order: a photo that travels in the same ZIP as the CSV must not be dropped
 * in silence. The filename carries the animal's ear tag, so the reader can stage it on that animal.
 */

import { describe, expect, it } from 'vitest';
import { strToU8, zipSync } from 'fflate';
import { UniversalPedigreeImporter } from '../importers/universalPedigreeImporter';
import { makeEmptySnapshot } from './testFixtures';

/** A 1x1 JPEG header is enough: the reader moves bytes and never decodes them. */
const JPEG_BYTES = Uint8Array.from([
  0xff, 0xd8, 0xff, 0xe0, 0x00, 0x10, 0x4a, 0x46, 0x49, 0x46, 0x00, 0x01, 0x01, 0x00, 0x00, 0x01,
  0x00, 0x01, 0x00, 0x00, 0xff, 0xd9,
]);

const CSV = ['Name,Tattoo', 'Comet,C-9'].join('\r\n');

function parseZip(): ReturnType<typeof UniversalPedigreeImporter.parse> {
  const zip = zipSync({
    'herd.csv': strToU8(CSV),
    'photos/IMG_2043_C-9.jpg': JPEG_BYTES,
  });
  return UniversalPedigreeImporter.parse(
    [{ fileName: 'import-audit-csv-with-photo.zip', bytes: zip }],
    makeEmptySnapshot(),
    { fallbackSpeciesName: 'Rabbit' }
  );
}

describe('a CSV and its photos in one ZIP', () => {
  const preview = parseZip();

  it('imports the row', () => {
    expect(preview.animals).toHaveLength(1);
    expect(preview.animals[0].tattoo).toBe('C-9');
  });

  it('stages the photo on the animal whose ear tag the filename carries', () => {
    expect(preview.stagedPhotos).toHaveLength(1);
    expect(preview.stagedPhotos[0].animalId).toBe(preview.animals[0].id);
    expect(preview.stagedPhotos[0].originalFileName).toBe('IMG_2043_C-9.jpg');
    expect(preview.stagedPhotos[0].mimeHint).toBe('image/jpeg');
    expect(preview.stagedPhotosRawBytes).toBe(JPEG_BYTES.byteLength);
  });

  it('says nothing about photos left behind, because none were', () => {
    expect(preview.warnings.join(' ')).not.toMatch(/left in the ZIP/i);
  });
});
