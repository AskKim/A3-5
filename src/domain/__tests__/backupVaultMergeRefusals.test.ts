/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: what the vault says when a canary file comes back wrong, when a cold archive
 * has no metadata or the wrong metadata, when a photo inside it is missing or is not a picture, and
 * when a restored animal belongs to a species the workspace no longer lists.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Row D8 of `workorder-coverage-repo-sweep-3`, rewritten before it was taken: the row asked for a
 * merge that changes nothing, an older incoming record and a same-field edit. This file does not
 * resolve field conflicts — it refuses bad archives and skips duplicate ids. What was really dark:
 * the canary header/schema/payload refusals, four refusals in each cold-store reader (no metadata,
 * bad root; the two size guards need a buffer over the limit and stay backlog), every photo skip in
 * the unpacker (no path, no bytes, an SVG, a non-image data URL), and the species re-add on merge.
 * The path-collision branch in the packager can never fire (recorded in `COVERAGE_DARK_LINES.md`).
 * Driven through the pure exports with hand-built zip archives.
 */

import { describe, expect, it } from 'vitest';
import { strToU8, zipSync } from 'fflate';
import {
  buildColdStoreBundle,
  buildExportCanaryProbe,
  extractColdIndexMetadataOnly,
  mergeRestoredBundleIntoSnapshot,
  sha256HexPure,
  unpackColdStoreBundle,
  verifyExportCanaryRoundTrip,
} from '../backupVaultMerge';
import { makeAnimal, makeEmptySnapshot } from './testFixtures';
import { makePhoto } from '../../storage/__tests__/support/collectionFixtures';

/** A 1x1 transparent PNG, so the packager has a real picture to decode. */
const PNG_DATA_URL =
  'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNkYPhfDwAChwGA60e6kgAAAABJRU5ErkJggg==';

const BUNDLE_KEY = 'cold-store-bundle.json';

/** The same PNG as bytes, for an archive that has to hold a picture rather than a data URL. */
const PNG_BYTES = Uint8Array.from(atob(PNG_DATA_URL.split(',')[1]), (ch) => ch.charCodeAt(0));

function zipOf(files: Record<string, Uint8Array>): Uint8Array {
  return zipSync(files);
}

function bundleJson(over: Record<string, unknown> = {}): string {
  const bundle: Record<string, unknown> = {
    format: 'pedigree-cold-store-cohort-v1',
    createdIso: '2026-01-01T00:00:00.000Z',
    coldKey: 'cold-1',
    animals: [makeAnimal('a-cold', { species: 'Rabbit' })],
    careLogs: [],
    photoManifest: [],
    ...over,
  };
  // Signed like a real bundle: a checksum-less bundle is refused before its photos are read.
  const body = JSON.stringify(
    {
      format: bundle.format,
      package: bundle.package,
      _schemaVersion: bundle._schemaVersion,
      coldKey: bundle.coldKey,
      createdAtIso: bundle.createdAtIso,
      animals: bundle.animals,
      careLogs: bundle.careLogs ?? [],
      photoManifest: bundle.photoManifest ?? [],
    },
    null,
    2
  );
  return JSON.stringify({ ...bundle, checksumSha256: sha256HexPure(body) });
}

describe('canary round trip — the read-back that does not match', () => {
  const probe = buildExportCanaryProbe(makeEmptySnapshot());

  it('refuses a file whose format header is wrong', () => {
    const result = verifyExportCanaryRoundTrip(
      probe,
      JSON.stringify({ ...probe, format: 'some-other-file' })
    );
    expect(result.ok).toBe(false);
    expect(result.reason).toContain('format header mismatch');
  });

  it('refuses a file whose payload changed after the write', () => {
    const result = verifyExportCanaryRoundTrip(
      probe,
      JSON.stringify({ ...probe, animalCount: probe.animalCount + 1 })
    );
    expect(result.ok).toBe(false);
    expect(result.reason).toContain('mismatch');
  });
});

describe('cold index reader — the archive it cannot read', () => {
  it('the cold index reader refuses an archive with no metadata entry', () => {
    expect(() => extractColdIndexMetadataOnly(zipOf({ 'notes.txt': strToU8('x') }), 'x.zip')).toThrow(
      /missing cold-store-bundle\.json/
    );
  });

  it('the cold index reader refuses metadata whose root is not a bundle', () => {
    expect(() =>
      extractColdIndexMetadataOnly(zipOf({ [BUNDLE_KEY]: strToU8('[1,2,3]') }), 'x.zip')
    ).toThrow(/invalid root structure/);
  });
});

describe('cold unpacker — the archive it cannot read', () => {
  it('the cold unpacker refuses an archive with no metadata entry', () => {
    expect(() => unpackColdStoreBundle(zipOf({ 'notes.txt': strToU8('x') }))).toThrow(
      /missing cold-store-bundle\.json/
    );
  });

  it('the cold unpacker refuses metadata whose root is not a bundle', () => {
    expect(() => unpackColdStoreBundle(zipOf({ [BUNDLE_KEY]: strToU8('{"nope":true}') }))).toThrow(
      /invalid root structure/
    );
  });

  it('keeps only the photos it can actually rebuild', () => {
    const archive = zipOf({
      [BUNDLE_KEY]: strToU8(
        bundleJson({
          photoManifest: [
            { id: 'p-no-path', animalId: 'a-cold' },
            { id: 'p-no-bytes', animalId: 'a-cold', archivePath: 'photos/a-cold/02.webp' },
            {
              id: 'p-svg',
              animalId: 'a-cold',
              archivePath: 'photos/a-cold/03.svg',
              mimeType: 'image/svg+xml',
            },
            {
              id: 'p-text',
              animalId: 'a-cold',
              archivePath: 'photos/a-cold/04.txt',
              mimeType: 'text/plain',
            },
            {
              id: 'p-real',
              animalId: 'a-cold',
              archivePath: 'photos/a-cold/05.webp',
              mimeType: 'image/webp',
            },
          ],
        })
      ),
      'photos/a-cold/03.svg': strToU8('<svg xmlns="http://www.w3.org/2000/svg"></svg>'),
      'photos/a-cold/04.txt': strToU8('not a picture'),
      'photos/a-cold/05.webp': PNG_BYTES,
    });

    const bundle = unpackColdStoreBundle(archive);

    // A row with no path is not a photo at all. A missing file, an SVG and a text file named as a
    // photo are each refused and named, because the manifest row is a claim and the bytes decide.
    // Only the real raster comes back.
    expect(bundle.animalPhotos.map((photo) => photo.id)).toEqual(['p-real']);
    expect(bundle.refusedPhotos?.map((refused) => refused.reason)).toEqual([
      'missing',
      'svg',
      'not-a-raster-image',
    ]);
    expect(bundle.animals.map((animal) => animal.id)).toEqual(['a-cold']);
  });
});

describe('cold packager — a photo with no picture in it', () => {
  it('skips the empty photo and archives the real one', () => {
    const snapshot = makeEmptySnapshot({
      animals: [makeAnimal('a-cold', { species: 'Rabbit' })],
      animalPhotos: [
        makePhoto('p-empty', { animalId: 'a-cold', dataUrl: '', thumbnailDataUrl: '' }),
        makePhoto('p-real', { animalId: 'a-cold', dataUrl: PNG_DATA_URL, mimeType: 'image/png' }),
      ],
    });

    const built = buildColdStoreBundle(snapshot, ['a-cold']);

    const unpacked = unpackColdStoreBundle(built.zipBytes);
    expect(unpacked.animalPhotos.map((photo) => photo.id)).toEqual(['p-real']);
  });
});

describe('merge — an animal from a species the workspace dropped', () => {
  it('puts the standard species profile back', () => {
    const current = makeEmptySnapshot();
    const before = current.speciesProfiles.map((profile) => profile.name);

    const result = mergeRestoredBundleIntoSnapshot(current, {
      coldKey: 'cold-1',
      createdAtIso: '2026-01-01T00:00:00.000Z',
      schemaVersion: 1,
      checksumSha256: '',
      animals: [makeAnimal('a-goat', { species: 'Goat' })],
      animalPhotos: [],
      careLogs: [],
    });

    const after = result.nextSnapshot.speciesProfiles.map((profile) => profile.name);
    expect(after).toContain('Goat');
    expect(after.length).toBe(before.length + 1);
    expect(result.restoredAnimalCount).toBe(1);
  });
});

describe('shared W7 helper — backupVaultMerge sha256HexPure export', () => {
  it('keeps the public hash helper and matches standard SHA-256 vectors', () => {
    expect(sha256HexPure('')).toBe('e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855');
    expect(sha256HexPure('abc')).toBe('ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad');
    expect(sha256HexPure('a'.repeat(1000))).toBe(
      '41edece42d63e8d9bf515a9ba6932e1c20cbc9f5a5d134645adb5db1b9737ea3'
    );
    expect(sha256HexPure('café 🐇')).toBe('1f65d95c37becba8edf9b78ba5047ff1b40639c71702fefece7d6b2c20fecd43');
    expect(sha256HexPure(new TextEncoder().encode('abc'))).toBe(
      'ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad'
    );
  });
});
