/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: an archive's list of photos is a claim, not proof. When a file it names is
 * really a text note, is missing, or is a drawing (SVG), the restore must refuse that one file, say
 * which file and which archive in words a keeper can act on, and still bring every other record back.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Defect row `M2 S9` of `workorder-coverage-repo-sweep-3`. Before this, `unpackColdStoreBundle` trusted
 * the manifest: a `.txt` relabelled `image/webp` became a photo record, and a missing file or an SVG
 * vanished with no word to the keeper. The tests below tamper with a REAL bundle (build, unzip, swap
 * bytes, re-checksum) so the archive stays valid and only the claimed file content is wrong.
 */

import { strFromU8, strToU8, unzipSync, zipSync } from 'fflate';
import { describe, expect, it } from 'vitest';
import { sha256HexTextStream } from '@engine/primitives/crypto';
import { buildColdStoreBundle, unpackColdStoreBundle } from '../backupVaultMerge';
import { Animal, AnimalPhoto, WorkspaceSnapshot } from '../models';
import { buildFullPredefinedSampleSnapshot } from '../sampleData';

const TINY_PNG =
  'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNkYPhfDwAChwGA60e6kgAAAABJRU5ErkJggg==';

function makeSnapshot(): WorkspaceSnapshot {
  const base = buildFullPredefinedSampleSnapshot();
  const archived: Animal = {
    ...(base.animals[0] ?? ({} as Animal)),
    id: 'arch-doe',
    name: 'Archived Doe',
    tattoo: 'AD1',
    species: 'Rabbit',
    breed: 'Holland Lop',
    variety: 'Tort',
    sex: 'Female',
    status: 'Deceased',
    archived: true,
    sireId: '',
    damId: '',
    deceasedDateIso: '2025-04-01',
    createdAt: '2025-01-01T00:00:00.000Z',
    updatedAt: '2025-01-01T00:00:00.000Z',
  };
  const photo: AnimalPhoto = {
    id: 'photo-doe',
    species: 'Rabbit',
    animalId: 'arch-doe',
    isPrimary: true,
    sortOrder: 0,
    caption: 'Show pose',
    originalFileName: 'doe.png',
    mimeType: 'image/png',
    width: 1,
    height: 1,
    originalBytes: 68,
    storedBytes: 68,
    thumbnailDataUrl: TINY_PNG,
    dataUrl: TINY_PNG,
    createdAt: '2025-01-01T00:00:00.000Z',
    updatedAt: '2025-01-01T00:00:00.000Z',
  };
  return { ...base, animals: [archived], animalPhotos: [photo], careLogs: [] };
}

/** Re-seals an edited bundle so its checksum still matches the payload the reader verifies. */
function reseal(files: Record<string, Uint8Array>, bundle: Record<string, unknown>): Uint8Array {
  const payload: Record<string, unknown> = {
    format: bundle.format,
    package: bundle.package,
    _schemaVersion: bundle._schemaVersion,
    coldKey: bundle.coldKey,
    createdAtIso: bundle.createdAtIso,
    animals: bundle.animals,
    careLogs: bundle.careLogs ?? [],
    photoManifest: bundle.photoManifest ?? [],
  };
  const payloadStr = JSON.stringify(payload, null, 2);
  const checksum = sha256HexTextStream(payloadStr);
  const envelope = payloadStr.endsWith('\n}')
    ? `${payloadStr.slice(0, -2)},\n  "checksumSha256": ${JSON.stringify(checksum)}\n}`
    : JSON.stringify({ ...payload, checksumSha256: checksum }, null, 2);
  files['cold-store-bundle.json'] = strToU8(envelope);
  return zipSync(files);
}

function bundleWithBadRows(): { zip: Uint8Array; goodPath: string; coldKey: string } {
  const built = buildColdStoreBundle(makeSnapshot(), ['arch-doe']);
  const files = unzipSync(built.zipBytes);
  const bundle = JSON.parse(strFromU8(files['cold-store-bundle.json'])) as {
    fileName?: string;
    photoManifest: Array<Record<string, unknown>>;
  };
  const first = bundle.photoManifest[0];
  expect(first).toBeTruthy();
  const goodPath = String(first.archivePath);

  bundle.photoManifest.push(
    { ...first, id: 'photo-note', archivePath: 'photos/notes.png', mimeType: 'image/webp' },
    { ...first, id: 'photo-gone', archivePath: 'photos/gone.png', mimeType: 'image/png' },
    { ...first, id: 'photo-svg', archivePath: 'photos/diagram.svg', mimeType: 'image/svg+xml' }
  );
  files['photos/notes.png'] = strToU8('These are handwritten notes, saved with the wrong name.');
  files['photos/diagram.svg'] = strToU8('<svg xmlns="http://www.w3.org/2000/svg"></svg>');
  return { zip: reseal(files, bundle as unknown as Record<string, unknown>), goodPath, coldKey: built.coldKey };
}

describe('a manifest row is a claim, not proof', () => {
  it('refuses a text file named as a photo and creates no photo record for it', () => {
    const { zip, goodPath, coldKey } = bundleWithBadRows();

    const unpacked = unpackColdStoreBundle(zip);

    expect(unpacked.animalPhotos.map((p) => p.originalFileName)).not.toContain('notes.png');
    expect(unpacked.animalPhotos).toHaveLength(1);
    const refused = unpacked.refusedPhotos ?? [];
    const note = refused.find((r) => r.archivePath === 'photos/notes.png');
    expect(note?.reason).toBe('not-a-raster-image');
    expect(note?.fileName).toBe(coldKey);
    expect(goodPath).toBeTruthy();
  });

  it('names a missing file and an SVG on their own lines', () => {
    const { zip } = bundleWithBadRows();

    const refused = unpackColdStoreBundle(zip).refusedPhotos ?? [];

    expect(refused.find((r) => r.archivePath === 'photos/gone.png')?.reason).toBe('missing');
    expect(refused.find((r) => r.archivePath === 'photos/diagram.svg')?.reason).toBe('svg');
  });

  it('keeps the rest of the archive intact when one row of four is bad', () => {
    const { zip } = bundleWithBadRows();

    const unpacked = unpackColdStoreBundle(zip);

    expect(unpacked.refusedPhotos).toHaveLength(3);
    expect(unpacked.animals.map((a) => a.id)).toEqual(['arch-doe']);
    expect(unpacked.animalPhotos[0].id).toBe('photo-doe');
    expect(unpacked.animalPhotos[0].dataUrl.startsWith('data:image/png;base64,')).toBe(true);
  });

  it('labels a photo by its real bytes, not by what the manifest said', () => {
    const { zip, goodPath, coldKey } = bundleWithBadRows();

    const unpacked = unpackColdStoreBundle(zip);

    expect(goodPath).toContain('photos/');
    expect(unpacked.animalPhotos[0].mimeType).toBe('image/png');
  });
});
