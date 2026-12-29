/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: what a HerdBoss export does with a row that names an animal it cannot find, with
 * the words a breeder writes for a pregnancy check, and with a new photo for an animal that already has
 * one.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Row D3 of `workorder-coverage-repo-sweep-3`. The photo loop itself already ran in
 * `herdBossPhotoStaging.test.ts`; what never ran was the branch where the animal ALREADY HAS photos —
 * so the existing-photo filter, the primary probe and the same-photo lookup were all dark. The rest of
 * the file's dark arms are the breeding-status vocabulary and the two unmatched-row returns. Driven
 * through `HerdBossImporter.parse` with an archive fixture; nothing is mocked.
 */

import { describe, expect, it } from 'vitest';
import { HerdBossImporter } from '../importers/herdBossImporter';
import type { AnimalPhoto, WorkspaceSnapshot } from '../models';
import { makeAnimal, makeEmptySnapshot } from './testFixtures';

const enc = (text: string): Uint8Array => new TextEncoder().encode(text);

const PNG = new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);

const ANIMALS = 'ID,Species,Name,Tag,Sex\n1,Rabbit,Alpha Doe,PD1,Doe\n2,Rabbit,Beta Buck,TP2,Buck\n';

function parseFiles(
  files: Array<{ fileName: string; bytes: Uint8Array }>,
  snapshot: WorkspaceSnapshot = makeEmptySnapshot()
) {
  return HerdBossImporter.parse(files, snapshot, { fallbackSpeciesName: 'Rabbit' });
}

function existingPhoto(over: Partial<AnimalPhoto> = {}): AnimalPhoto {
  return {
    id: 'ph-old',
    species: 'Rabbit',
    animalId: 'ex-1',
    isPrimary: true,
    sortOrder: 0,
    caption: 'Already here',
    originalFileName: 'old.jpg',
    mimeType: 'image/jpeg',
    width: 10,
    height: 10,
    originalBytes: 100,
    storedBytes: 100,
    thumbnailDataUrl: '',
    dataUrl: '',
    createdAt: '2026-01-01T00:00:00.000Z',
    updatedAt: '2026-01-01T00:00:00.000Z',
    ...over,
  };
}

describe('HerdBoss secondary records — the rows it cannot place', () => {
  it('skips a weight and a treatment row whose tag names no animal', () => {
    const preview = parseFiles([
      { fileName: 'animals.csv', bytes: enc(ANIMALS) },
      {
        fileName: 'weights.csv',
        bytes: enc('Animal,Weight,Unit,Weigh_Date,Type\nGHOST-9,5,lbs,2025-02-01,Check\n'),
      },
      {
        fileName: 'treatments.csv',
        bytes: enc('Animal,Medication,Dosage,Date\nGHOST-9,Ivermectin,1 ml,2025-02-02\n'),
      },
    ]);

    // Neither row belongs to an animal in this export, so nothing is invented for it.
    expect(preview.animals).toHaveLength(2);
    expect(preview.careLogs).toHaveLength(0);
    for (const animal of preview.animals) {
      expect(animal.weightGrams).toBe(0);
    }
  });

  it('keeps the route and the body-condition score in the treatment note', () => {
    const preview = parseFiles([
      { fileName: 'animals.csv', bytes: enc(ANIMALS) },
      {
        fileName: 'treatments.csv',
        bytes: enc(
          'Animal,Medication,Dosage,Route,Score,Date\nPD1,Ivermectin,1 ml,SQ,3,2025-02-02\n'
        ),
      },
    ]);

    expect(preview.careLogs).toHaveLength(1);
    const log = preview.careLogs[0];
    expect(log.type).toBe('Health / Vet');
    expect(log.notes).toContain('Dose: 1 ml');
    expect(log.notes).toContain('Route: SQ');
    expect(log.notes).toContain('Score: 3');
  });

  it('reads open, pregnant and planned into the three breeding statuses', () => {
    const preview = parseFiles([
      { fileName: 'animals.csv', bytes: enc(ANIMALS) },
      {
        fileName: 'breedings.csv',
        bytes: enc(
          [
            'Sire,Dam,Bred_Date,Status',
            'TP2,PD1,2025-02-01,Open',
            'TP2,PD1,2025-02-01,Pregnancy confirmed',
            'TP2,PD1,2025-02-01,Planned',
          ].join('\n')
        ),
      },
    ]);

    const statuses = preview.breedings.map((breeding) => breeding.status);
    expect(statuses).toContain('Missed');
    expect(statuses).toContain('Palpated Positive');
    expect(statuses).toContain('Planned');
  });

  it('skips a breeding row that names neither parent', () => {
    const preview = parseFiles([
      { fileName: 'animals.csv', bytes: enc(ANIMALS) },
      {
        fileName: 'breedings.csv',
        bytes: enc('Sire,Dam,Bred_Date\n, ,2025-02-01\n'),
      },
    ]);

    expect(preview.breedings).toHaveLength(0);
  });
});

describe('HerdBoss photo staging — a file named after its animal and its shot', () => {
  it('matches an image whose name carries a shot suffix', () => {
    const preview = parseFiles([
      { fileName: 'animals.csv', bytes: enc(ANIMALS) },
      { fileName: 'export/PD1_2.jpg', bytes: PNG },
    ]);

    // `PD1_2` names no animal as written; the shot suffix is what hides the tag.
    expect(preview.stagedPhotos).toHaveLength(1);
    const alpha = preview.animals.find((animal) => animal.tattoo === 'PD1');
    expect(preview.stagedPhotos[0].animalId).toBe(alpha?.id);
    expect(preview.deferredMediaCount).toBe(0);
  });
});

describe('HerdBoss photo staging — the animal that already has a photo', () => {
  it('adds the new photo after the existing one and never makes it primary again', () => {
    const keeper = makeAnimal('ex-1', { name: 'Alpha Doe', tattoo: 'PD1', species: 'Rabbit' });
    const snapshot = makeEmptySnapshot({
      animals: [keeper],
      animalPhotos: [existingPhoto()],
    });

    const preview = parseFiles(
      [
        { fileName: 'animals.csv', bytes: enc(ANIMALS) },
        { fileName: 'photos.csv', bytes: enc('AnimalID,FileName,Caption\n1,front.jpg,Front\n') },
        { fileName: 'export/photos/1/front.jpg', bytes: PNG },
      ],
      snapshot
    );

    expect(preview.stagedPhotos).toHaveLength(1);
    const staged = preview.stagedPhotos[0];
    // The keeper's own primary photo keeps the slot; the new one follows it in the album.
    expect(staged.animalId).toBe('ex-1');
    expect(staged.isPrimary).toBe(false);
    expect(staged.sortOrder).toBe(1);
  });
});
