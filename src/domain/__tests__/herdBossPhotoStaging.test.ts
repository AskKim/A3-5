/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Proves an imported photo lands on the right animal, and that a missing or
 * unmatched file is reported rather than silently attached to whatever looked closest.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * HerdBoss photo staging (`src/domain/__tests__/herdBossPhotoStaging.test.ts`).
 *
 * Photos are the one import path where a mistake is visible rather than merely wrong: a shared
 * filename (`front.jpg` in two herd folders) used to be handed to both animals, so the second
 * animal's primary photo was the first animal's picture. `resolveImageEntry` now refuses an entry
 * another animal already claimed, and the "shared basename" case below is the regression test for
 * it. The rest pins the resolution order callers rely on — exact path, suffix path, basename,
 * folder token — plus the honest counters for everything that could not be placed.
 */

import { describe, expect, it } from 'vitest';
import { HerdBossImporter } from '../importers/herdBossImporter';
import { makeEmptySnapshot } from './testFixtures';

const enc = (text: string): Uint8Array => new TextEncoder().encode(text);

/** Smallest valid-looking PNG header; the importer only inspects the extension and MIME hint. */
const PNG = new Uint8Array([
  0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0x00, 0x00, 0x00, 0x0d, 0x49, 0x48, 0x44, 0x52,
  0x00, 0x00, 0x00, 0x01, 0x00, 0x00, 0x00, 0x01, 0x08, 0x06, 0x00, 0x00, 0x00, 0x1f, 0x15, 0xc4,
  0x89, 0x00, 0x00, 0x00, 0x0a, 0x49, 0x44, 0x41, 0x54, 0x78, 0x9c, 0x63, 0x00, 0x01, 0x00, 0x00,
  0x05, 0x00, 0x05, 0x0d, 0x0d, 0x2d, 0x0d, 0x00, 0x00, 0x00, 0x00, 0x49, 0x45, 0x4e, 0x44, 0xae,
  0x42, 0x60, 0x82,
]);

const ANIMALS = 'ID,Species,Name,Tag,Sex\n1,Rabbit,Alpha Doe,PD1,Doe\n2,Rabbit,Beta Buck,TP2,Buck\n';

function parseFiles(files: Array<{ fileName: string; bytes: Uint8Array }>) {
  return HerdBossImporter.parse(files, makeEmptySnapshot(), { fallbackSpeciesName: 'Rabbit' });
}

function pathsByAnimal(preview: ReturnType<typeof parseFiles>): Map<string, string[]> {
  const out = new Map<string, string[]>();
  for (const photo of preview.stagedPhotos) {
    const list = out.get(photo.animalId) ?? [];
    list.push(`${photo.entryPath}${photo.isPrimary ? ' (primary)' : ''}`);
    out.set(photo.animalId, list);
  }
  return out;
}

describe('HerdBoss photo staging', () => {
  it('places manifest images on their animals and counts the reference it could not find', () => {
    const preview = parseFiles([
      { fileName: 'animals.csv', bytes: enc(ANIMALS) },
      {
        fileName: 'photos.csv',
        bytes: enc(
          'AnimalID,FileName,Caption\n1,front.jpg,Front\n1,missing.jpg,Gone\n2,side.jpg,Side\n'
        ),
      },
      { fileName: 'export/photos/1/front.jpg', bytes: PNG },
      { fileName: 'export/photos/2/side.jpg', bytes: PNG },
    ]);

    expect(preview.stagedPhotos).toHaveLength(2);
    expect(preview.deferredManifestRowCount).toBe(3);
    expect(preview.missingPhotoZipRefsCount).toBe(1);
    expect(preview.animalsWithMultipleImagesCount).toBe(1);

    const byAnimal = pathsByAnimal(preview);
    const [alphaId, betaId] = preview.animals.map((animal) => animal.id);
    expect(byAnimal.get(alphaId)).toEqual(['export/photos/1/front.jpg (primary)']);
    expect(byAnimal.get(betaId)).toEqual(['export/photos/2/side.jpg (primary)']);
    expect(preview.stagedPhotos.find((photo) => photo.animalId === alphaId)?.caption).toBe('Front');
  });

  it('never gives one animal the photo another already claimed when basenames collide', () => {
    const preview = parseFiles([
      { fileName: 'animals.csv', bytes: enc(ANIMALS) },
      { fileName: 'photos.csv', bytes: enc('AnimalID,FileName\n1,front.jpg\n2,front.jpg\n') },
      { fileName: 'exports/PD1/front.jpg', bytes: PNG },
      { fileName: 'exports/TP2/front.jpg', bytes: PNG },
    ]);

    const byAnimal = pathsByAnimal(preview);
    const [alphaId, betaId] = preview.animals.map((animal) => animal.id);
    expect(byAnimal.get(alphaId)).toEqual(['exports/PD1/front.jpg (primary)']);
    expect(byAnimal.get(betaId)).toEqual(['exports/TP2/front.jpg (primary)']);
    // The two animals must not end up sharing a single file.
    const stagedPaths = preview.stagedPhotos.map((photo) => photo.entryPath);
    expect(new Set(stagedPaths).size).toBe(stagedPaths.length);
  });

  it('resolves a shortened manifest path against the longer path inside the archive', () => {
    const preview = parseFiles([
      { fileName: 'animals.csv', bytes: enc('ID,Species,Name,Tag,Sex\n1,Rabbit,Alpha Doe,PD1,Doe\n') },
      { fileName: 'photos.csv', bytes: enc('AnimalID,FileName\n1,1/front.jpg\n') },
      { fileName: 'export/photos/1/front.jpg', bytes: PNG },
    ]);

    expect(preview.stagedPhotos).toHaveLength(1);
    expect(preview.stagedPhotos[0].entryPath).toBe('export/photos/1/front.jpg');
    expect(preview.stagedPhotos[0].isPrimary).toBe(true);
  });

  it('stages every inline photo token, marks the first as primary and counts the missing one', () => {
    const preview = parseFiles([
      {
        fileName: 'animals.csv',
        bytes: enc(
          'ID,Species,Name,Tag,Sex,Photo\n1,Rabbit,Alpha Doe,PD1,Doe,front.jpg|side.jpg|nope.jpg\n'
        ),
      },
      { fileName: 'export/photos/1/front.jpg', bytes: PNG },
      { fileName: 'export/photos/1/side.jpg', bytes: PNG },
    ]);

    expect(preview.stagedPhotos.map((photo) => photo.entryPath)).toEqual([
      'export/photos/1/front.jpg',
      'export/photos/1/side.jpg',
    ]);
    expect(preview.stagedPhotos.map((photo) => photo.isPrimary)).toEqual([true, false]);
    expect(preview.missingPhotoZipRefsCount).toBe(1);
    expect(preview.animalsWithMultipleImagesCount).toBe(1);
  });

  it('attaches a manifest-less folder of images by the animal token in the folder name', () => {
    const preview = parseFiles([
      { fileName: 'animals.csv', bytes: enc(ANIMALS) },
      { fileName: 'photos/PD1/side.jpg', bytes: PNG },
    ]);

    expect(preview.stagedPhotos).toHaveLength(1);
    expect(preview.stagedPhotos[0].entryPath).toBe('photos/PD1/side.jpg');
    expect(preview.stagedPhotos[0].animalName).toBe('Alpha Doe');
    // The only photo an animal has becomes its primary, even when the folder match did not ask for it.
    expect(preview.stagedPhotos[0].isPrimary).toBe(true);
  });

  it('reports an unmatched image and a non-image attachment as deferred media, capping the samples', () => {
    const preview = parseFiles([
      { fileName: 'animals.csv', bytes: enc('ID,Species,Name,Tag,Sex\n1,Rabbit,Alpha Doe,PD1,Doe\n') },
      { fileName: 'photos/orphan.jpg', bytes: PNG },
      { fileName: 'attachments/contract.pdf', bytes: new Uint8Array([1, 2, 3, 4]) },
    ]);

    expect(preview.stagedPhotos).toHaveLength(0);
    expect(preview.deferredMediaCount).toBe(2);
    expect(preview.deferredMediaBytes).toBe(PNG.byteLength + 4);
    // Non-image attachments are collected while walking the archive, so they are listed first.
    expect(preview.deferredMediaSampleNames).toEqual([
      'attachments/contract.pdf',
      'photos/orphan.jpg',
    ]);
  });

  it('keeps at most six deferred sample names no matter how many attachments arrive', () => {
    const extras = Array.from({ length: 8 }, (unused, index) => ({
      fileName: `attachments/file-${index}.pdf`,
      bytes: new Uint8Array([index]),
    }));
    const preview = parseFiles([
      { fileName: 'animals.csv', bytes: enc('ID,Species,Name,Tag,Sex\n1,Rabbit,Alpha Doe,PD1,Doe\n') },
      ...extras,
    ]);

    expect(preview.deferredMediaCount).toBe(8);
    expect(preview.deferredMediaSampleNames).toHaveLength(6);
  });

  it('warns that a companion photo archive is missing when only references were supplied', () => {
    const preview = parseFiles([
      {
        fileName: 'animals.csv',
        bytes: enc('ID,Species,Name,Tag,Sex,Photo\n1,Rabbit,Alpha Doe,PD1,Doe,front.jpg\n'),
      },
    ]);

    expect(preview.stagedPhotos).toHaveLength(0);
    expect(preview.missingPhotoZipRefsCount).toBe(1);
    expect(preview.warnings.join('\n')).toContain('companion HerdBoss Photos .ZIP');
  });
});
