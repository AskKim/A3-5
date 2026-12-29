/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: what the restore screen reports before it touches the herd — for a photos-only
 * archive, for a backup whose photos weigh more than their stored bytes, and for a backup that carries
 * a father recorded as female.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Row D4 of `workorder-coverage-repo-sweep-3`, rewritten before it was taken: the row asked for a
 * truncated archive, a duplicate zip entry and a manifest that names a missing file, but this file
 * never opens a zip — it takes a `ParsedBackupArchive` that `backupArchive.ts` already built, so it
 * cannot see truncation. What was really dark: the whole `photos_only` branch (the existing suite
 * never built one), the payload estimate on a photo with no stored bytes, the species bucket for a
 * photo whose species has no animal, the current-side photo impact, and the parent-sex counter.
 * Driven through the two pure exports; no mocks, and nothing here calls the zip reader.
 */

import { describe, expect, it } from 'vitest';
import { inspectParsedArchiveBeforeRestorePure, inspectSnapshotBeforeRestorePure } from '../archiveInspector';
import type { AnimalPhoto, WorkspaceSnapshot } from '../models';
import { makeAnimal, makeEmptySnapshot } from './testFixtures';

function photo(over: Partial<AnimalPhoto> = {}): AnimalPhoto {
  return {
    id: 'ph-1',
    species: 'Rabbit',
    animalId: '',
    isPrimary: false,
    sortOrder: 0,
    caption: '',
    originalFileName: 'a.jpg',
    mimeType: 'image/jpeg',
    width: 4,
    height: 4,
    originalBytes: 0,
    storedBytes: 0,
    thumbnailDataUrl: '',
    dataUrl: '',
    createdAt: '2026-01-01T00:00:00.000Z',
    updatedAt: '2026-01-01T00:00:00.000Z',
    ...over,
  };
}

function snapshotWith(over: Partial<WorkspaceSnapshot>): WorkspaceSnapshot {
  return makeEmptySnapshot(over);
}

// 'data:image/jpeg;base64,' plus four base64 chars decodes to three bytes.
const THREE_BYTE_DATA_URL = 'data:image/jpeg;base64,AAAA';

describe('archiveInspector — the photos-only archive', () => {
  it('counts photos by species and says which ones the herd already holds', () => {
    const rabbitPhoto = photo({ id: 'ph-known', species: 'Rabbit', storedBytes: 10 });
    const parsed = {
      kind: 'photos_only' as const,
      photos: [
        rabbitPhoto,
        photo({ id: 'ph-goat', species: 'Goat', storedBytes: 0, dataUrl: THREE_BYTE_DATA_URL }),
        photo({ id: 'ph-unspoken', species: '', storedBytes: 0, dataUrl: '' }),
      ],
      manifestEntries: [],
      sourceFormat: 'zip' as const,
      declaredSchemaVersion: null,
    };

    const current = snapshotWith({
      animals: [makeAnimal('a1', { species: 'Rabbit' }), makeAnimal('a2', { species: 'Goat' })],
      animalPhotos: [photo({ id: 'ph-known', animalId: 'a1' })],
    });

    const inspection = inspectParsedArchiveBeforeRestorePure(parsed, current);

    expect(inspection.isPhotosOnly).toBe(true);
    expect(inspection.sourceFormat).toBe('zip');
    expect(inspection.fileName).toBe('photos.zip');
    expect(inspection.workspaceName).toBe(current.settings.workspaceName);
    expect(inspection.photoCount).toBe(3);
    // 10 stored bytes + the data URL that carries three + a photo that carries none.
    expect(inspection.photoBytes).toBe(13);

    // Every species holds one photo, so the tie breaks on the name: Goat, Rabbit, Unspecified.
    expect(inspection.speciesBreakdown.map((item) => item.species)).toEqual([
      'Goat',
      'Rabbit',
      'Unspecified',
    ]);
    expect(inspection.speciesBreakdown[0]).toMatchObject({
      animalCount: 0,
      photoCount: 1,
      photoBytes: 3,
    });
    expect(inspection.speciesBreakdown[2]).toMatchObject({ photoCount: 1, photoBytes: 0 });

    // No photo names an animal in the herd, so none counts as an animal or
    // as a photo that will land; sharing a species is not a match.
    expect(inspection.animalCount).toBe(0);
    expect(inspection.mergeImpact).toEqual({
      newAnimalsToAdd: 0,
      existingAnimalsMatched: 0,
      newPhotosToAdd: 0,
      existingPhotosMatched: 1,
      matchedPhotoNames: ['a.jpg'],
    });
    expect(inspection.fileWarnings?.join(' ')).toMatch(/match no animal/);
    expect(inspection.healthIssueCount).toBe(0);
  });

  it('keeps the archive report honest when there is no herd to compare against', () => {
    const inspection = inspectParsedArchiveBeforeRestorePure(
      {
        kind: 'photos_only' as const,
        photos: [photo({ id: 'ph-1', species: 'Rabbit', storedBytes: 7 })],
        manifestEntries: [],
        sourceFormat: 'zip' as const,
        declaredSchemaVersion: null,
      },
      null,
      { fileName: 'rabbits.zip', defaultPhotosOnlyName: 'Rabbit Photos' }
    );

    expect(inspection.fileName).toBe('rabbits.zip');
    expect(inspection.workspaceName).toBe('Rabbit Photos');
    expect(inspection.animalCount).toBe(0);
    expect(inspection.mergeImpact).toBeNull();
    expect(inspection.replaceImpact).toBeNull();
  });
});

describe('archiveInspector — the full snapshot', () => {
  it('weighs photos by stored bytes, by data URL, and by nothing at all', () => {
    const incoming = snapshotWith({
      animals: [makeAnimal('a1', { species: 'Rabbit' })],
      animalPhotos: [
        photo({ id: 'p-stored', species: 'Rabbit', storedBytes: 100 }),
        photo({ id: 'p-url', species: 'Rabbit', storedBytes: 0, dataUrl: THREE_BYTE_DATA_URL }),
        photo({ id: 'p-bare', species: 'Goat', storedBytes: 0, dataUrl: '' }),
      ],
    });

    const inspection = inspectSnapshotBeforeRestorePure(incoming);

    expect(inspection.photoCount).toBe(3);
    expect(inspection.photoBytes).toBe(103);
    // A photo can name a species the backup holds no animal for; it still gets its own row.
    const goat = inspection.speciesBreakdown.find((item) => item.species === 'Goat');
    expect(goat).toMatchObject({ animalCount: 0, photoCount: 1, photoBytes: 0 });
    expect(inspection.replaceImpact).toBeNull();
    expect(inspection.mergeImpact).toBeNull();
  });

  it('reports what a replace and a merge would do to the herd it already holds', () => {
    const incoming = snapshotWith({
      animals: [makeAnimal('a1'), makeAnimal('a2'), makeAnimal('a3')],
      animalPhotos: [
        photo({ id: 'p-shared', species: 'Rabbit', storedBytes: 5 }),
        photo({ id: 'p-new', species: 'Rabbit', storedBytes: 5 }),
      ],
    });
    const current = snapshotWith({
      animals: [
        makeAnimal('a1'),
        makeAnimal('a9', { name: 'Willow', registrationNumber: 'NZR-504' }),
      ],
      animalPhotos: [photo({ id: 'p-shared', animalId: 'a1' })],
    });

    const inspection = inspectSnapshotBeforeRestorePure(incoming, current);

    expect(inspection.replaceImpact).toEqual({
      currentAnimalCount: 2,
      currentActiveAnimalCount: 2,
      currentArchivedAnimalCount: 0,
      currentPhotoCount: 1,
      netAnimalDelta: 1,
      currentAnimalsNotInIncoming: 1,
      droppedAnimals: [
        { id: 'a9', name: 'Willow', registrationNumber: 'NZR-504' },
      ],
    });
    expect(inspection.mergeImpact).toEqual({
      newAnimalsToAdd: 2,
      existingAnimalsMatched: 1,
      matchedAnimalsToReplace: 0,
      matchedAnimalsKept: 1,
      newPhotosToAdd: 1,
      existingPhotosMatched: 1,
      matchedPhotoNames: ['a.jpg'],
    });
  });

  it('counts a father recorded as female as a parent-sex problem', () => {
    const incoming = snapshotWith({
      animals: [
        makeAnimal('sire', { sex: 'Female', species: 'Rabbit' }),
        makeAnimal('kid', { sex: 'Male', sireId: 'sire', species: 'Rabbit' }),
      ],
    });

    const inspection = inspectSnapshotBeforeRestorePure(incoming);

    expect(inspection.parentSexMismatchCount).toBe(1);
    expect(inspection.duplicateTattooCount).toBe(0);
  });

  it('PRE-BIRTH-DATE-RESTORE-1: lists all three kinds of bad date in a SQLite backup inspection', () => {
    const incoming = snapshotWith({
      animals: [
        makeAnimal('sire', { name: 'Buck', sex: 'Male', birthDateIso: '2025-01-01' }),
        makeAnimal('dam', { name: 'Daisy', sex: 'Female', birthDateIso: '2026-06-01' }),
        makeAnimal('kit', {
          name: 'Early Kit',
          sex: 'Male',
          birthDateIso: '2026-05-01',
          sireId: 'sire',
          damId: 'dam',
        }),
      ],
      breedings: [
        {
          id: 'b-1',
          species: 'Rabbit',
          sireId: 'sire',
          damId: 'dam',
          sireName: 'Buck',
          damName: 'Daisy',
          bredDateIso: '2026-04-01',
          expectedDueDateIso: '2026-05-01',
          actualBirthDateIso: '2026-05-01',
          projectedCoiPercent: 0,
          liveCount: 1,
          stillbornCount: 0,
          fosteredCount: 0,
          weanedCount: 0,
          offspringCreated: true,
          status: 'Born',
          notes: '',
          createdAt: '2026-01-01T00:00:00.000Z',
          updatedAt: '2026-01-01T00:00:00.000Z',
        },
      ],
      careLogs: [
        {
          id: 'log-1',
          species: 'Rabbit',
          animalId: 'kit',
          dateIso: '2026-04-20',
          type: 'Weight Check',
          title: 'Weigh-in before birth',
          weightGrams: 1200,
          showLegEarned: false,
          notes: '',
          createdAt: '2026-01-01T00:00:00.000Z',
          updatedAt: '2026-01-01T00:00:00.000Z',
        },
      ],
    });

    const inspection = inspectSnapshotBeforeRestorePure(incoming, null, {
      fileName: 'backup.sqlite',
      sourceFormat: 'sqlite',
    });

    expect(inspection.sourceFormat).toBe('sqlite');
    expect(inspection.preBirthDateWarnings).toHaveLength(3);
    expect(inspection.preBirthDateWarnings).toEqual(
      expect.arrayContaining([
        'Weigh-in 2026-04-20 for Early Kit (Rabbit born 2026-05-01).',
        'Kindling 2026-05-01 for dam Daisy (born 2026-06-01).',
        'Kit Early Kit born 2026-05-01 before its Dam Daisy born 2026-06-01.',
      ])
    );
  });
});
