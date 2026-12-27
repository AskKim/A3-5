import { describe, expect, it } from 'vitest';
import { strToU8, unzipSync, zipSync } from 'fflate';
import {
  buildCompleteBackupZipArchive,
  buildPhotosOnlyZipArchive,
  mergePhotosOnlyIntoSnapshot,
  parseBackupArchiveInput,
  streamCompleteBackupZipArchive,
  type BackupPhotoManifestEntry,
} from '../backupArchive';
import { AnimalPhoto } from '../models';
import { makeAnimal, makeEmptySnapshot, makeSettings } from './testFixtures';

const TS = '2026-01-15T12:00:00.000Z';

// A real 1x1 PNG so the restore path moves decodable bytes rather than a placeholder.
const PNG_BYTES = Uint8Array.from(
  Buffer.from(
    'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==',
    'base64'
  )
);
const PNG_DATA_URL = `data:image/png;base64,${Buffer.from(PNG_BYTES).toString('base64')}`;

function dataUrlFor(mimeType: string): string {
  return PNG_DATA_URL.replace('image/png', mimeType);
}

function makePhoto(overrides: Partial<AnimalPhoto> = {}): AnimalPhoto {
  return {
    id: 'photo-1',
    species: 'Rabbit',
    animalId: 'ani-1',
    isPrimary: false,
    sortOrder: 1,
    caption: '',
    originalFileName: '',
    mimeType: 'image/png',
    width: 1,
    height: 1,
    originalBytes: PNG_BYTES.byteLength,
    storedBytes: PNG_BYTES.byteLength,
    thumbnailDataUrl: '',
    dataUrl: PNG_DATA_URL,
    createdAt: TS,
    updatedAt: TS,
    ...overrides,
  };
}

function makeManifestEntry(
  overrides: Partial<BackupPhotoManifestEntry> = {}
): BackupPhotoManifestEntry {
  return {
    id: 'photo-1',
    species: 'Rabbit',
    animalId: 'ani-1',
    animalName: '',
    animalTattoo: '',
    isPrimary: false,
    sortOrder: 1,
    caption: '',
    originalFileName: '',
    mimeType: 'image/png',
    width: 1,
    height: 1,
    originalBytes: PNG_BYTES.byteLength,
    storedBytes: PNG_BYTES.byteLength,
    archivePath: 'photos/Rabbit/AB12/01-cover.png',
    thumbnailDataUrl: '',
    createdAt: TS,
    updatedAt: TS,
    ...overrides,
  };
}

describe('backupArchive — photo folder layout and formats', () => {
  it('files every image under a clean species/animal folder with an extension that matches it', () => {
    const snapshot = makeEmptySnapshot({
      animals: [makeAnimal('ani-1', { tattoo: 'A:B*1', name: 'Clover / Star' })],
      animalPhotos: [
        makePhoto({ id: 'png', isPrimary: true, sortOrder: 1 }),
        makePhoto({ id: 'jpeg', sortOrder: 2, mimeType: 'image/jpeg', dataUrl: dataUrlFor('image/jpeg') }),
        makePhoto({ id: 'gif', sortOrder: 3, mimeType: 'image/gif', dataUrl: dataUrlFor('image/gif') }),
        makePhoto({ id: 'avif', sortOrder: 4, mimeType: 'image/avif', dataUrl: dataUrlFor('image/avif') }),
        makePhoto({
          id: 'heic',
          sortOrder: 5,
          mimeType: 'image/heic',
          originalFileName: 'Scan Sheet.HEIC',
          dataUrl: dataUrlFor('image/heic'),
        }),
        // No bytes at all: the archive must not write an empty entry for it.
        makePhoto({ id: 'unreadable', sortOrder: 6, dataUrl: '' }),
      ],
    });

    const archive = buildPhotosOnlyZipArchive(snapshot);
    expect(archive.photoCount).toBe(5);
    expect(archive.animalCount).toBe(1);
    expect(archive.totalImageBinaryBytes).toBe(PNG_BYTES.byteLength * 5);

    const entries = Object.keys(unzipSync(archive.bytes));
    const folder = 'photos/Rabbit/A-B-1_Clover-Star';
    expect(entries).toContain(`${folder}/01-cover.png`);
    expect(entries).toContain(`${folder}/02-photo.jpg`);
    expect(entries).toContain(`${folder}/03-photo.gif`);
    expect(entries).toContain(`${folder}/04-photo.avif`);
    expect(entries).toContain(`${folder}/05-photo-Scan-Sheet.heic`);

    const parsed = parseBackupArchiveInput(archive.bytes, 'photos.zip', snapshot.settings);
    expect(parsed.kind).toBe('photos_only');
    if (parsed.kind !== 'photos_only') return;
    expect(parsed.photos.map((photo) => photo.id).sort()).toEqual([
      'avif',
      'gif',
      'heic',
      'jpeg',
      'png',
    ]);
  });

  it('scopes a photos-only archive to the species the keeper asked for', () => {
    const snapshot = makeEmptySnapshot({
      animals: [
        makeAnimal('ani-1'),
        makeAnimal('ani-sheep', { species: 'Sheep', tattoo: 'SH-1', name: 'Woolly' }),
      ],
      animalPhotos: [makePhoto(), makePhoto({ id: 'sheep-photo', animalId: 'ani-sheep', species: 'Sheep' })],
    });

    expect(buildPhotosOnlyZipArchive(snapshot).photoCount).toBe(2);
    const sheepOnly = buildPhotosOnlyZipArchive(snapshot, 'Sheep');
    expect(sheepOnly.photoCount).toBe(1);
    const entries = unzipSync(sheepOnly.bytes);
    expect(Object.keys(entries)).toContain('photos/Sheep/SH-1_Woolly/01-photo.png');
    expect(Object.keys(entries).filter((entry) => entry.startsWith('photos/Rabbit/'))).toEqual([]);
  });
});

describe('backupArchive — complete archives and sparse restore', () => {
  it('packs a whole workspace with one binder per species and restores its photo', () => {
    const snapshot = makeEmptySnapshot({
      animals: [makeAnimal('ani-1'), makeAnimal('ani-sheep', { species: 'Sheep', tattoo: 'SH-1', name: 'Woolly' })],
      animalPhotos: [makePhoto()],
    });

    const archive = buildCompleteBackupZipArchive(snapshot);
    expect(archive.binderCount).toBe(2);

    const entries = unzipSync(archive.bytes);
    expect(Object.keys(entries)).toContain('pedigree-backup.json');
    expect(Object.keys(entries)).toContain('photos/manifest.json');
    expect(Object.keys(entries).filter((entry) => /^binder\/.*\.htm$/.test(entry))).toHaveLength(2);

    const parsed = parseBackupArchiveInput(archive.bytes, 'workspace.zip', snapshot.settings);
    expect(parsed.kind).toBe('full_snapshot');
    if (parsed.kind !== 'full_snapshot') return;
    expect(parsed.sourceFormat).toBe('zip');
    expect(parsed.snapshot.animals).toHaveLength(2);
    expect(parsed.photosReconstructed).toBe(1);
    expect(parsed.snapshot.animalPhotos).toHaveLength(1);
  });

  it('warns when a ZIP backup names a photo file that is missing', () => {
    const snapshot = makeEmptySnapshot({
      animals: [makeAnimal('ani-1')],
      animalPhotos: [makePhoto()],
    });
    const archive = buildCompleteBackupZipArchive(snapshot);
    const entries = unzipSync(archive.bytes);
    const photoKey = Object.keys(entries).find(
      (key) => key.startsWith('photos/') && key.endsWith('.png')
    );
    expect(photoKey).toBeTruthy();
    delete entries[photoKey!];
    const withoutPhoto = zipSync(entries);

    const parsed = parseBackupArchiveInput(withoutPhoto, 'missing-photo.zip', snapshot.settings);
    expect(parsed.kind).toBe('full_snapshot');
    if (parsed.kind !== 'full_snapshot') return;
    expect((parsed.readWarnings ?? []).join(' ')).toContain(
      '1 photo file(s) named in "missing-photo.zip" were missing and left out. Every other record was restored; add them again.'
    );
    expect(parsed.snapshot.animals).toHaveLength(1);
  });

  it('streams the same whole-workspace archive without a species filter', async () => {
    const snapshot = makeEmptySnapshot({
      animals: [makeAnimal('ani-1'), makeAnimal('ani-sheep', { species: 'Sheep', tattoo: 'SH-1', name: 'Woolly' })],
      animalPhotos: [makePhoto()],
    });

    const chunks: Uint8Array[] = [];
    await streamCompleteBackupZipArchive(snapshot, (chunk) => {
      chunks.push(chunk);
    });

    const total = chunks.reduce((sum, chunk) => sum + chunk.byteLength, 0);
    const joined = new Uint8Array(total);
    let offset = 0;
    for (const chunk of chunks) {
      joined.set(chunk, offset);
      offset += chunk.byteLength;
    }

    const entries = Object.keys(unzipSync(joined));
    expect(entries).toContain('binder/rabbit-binder.htm');
    expect(entries).toContain('binder/sheep-binder.htm');
    expect(entries).toContain('photos/Rabbit/ANI-1_Animal-ani-1/01-photo.png');

    const parsed = parseBackupArchiveInput(joined, 'streamed.zip', snapshot.settings);
    expect(parsed.kind).toBe('full_snapshot');
    if (parsed.kind !== 'full_snapshot') return;
    expect(parsed.snapshot.animals.map((animal) => animal.species).sort()).toEqual([
      'Rabbit',
      'Sheep',
    ]);
  });

  it('restores a bare-array photos manifest, filling in the defaults a row leaves out', () => {
    const zipBytes = zipSync({
      'photos/manifest.json': strToU8(
        JSON.stringify([
          {
            archivePath: 'photos/Rabbit/AB12/01-cover.png',
            animalId: 'ani-1',
            mimeType: 'image/png',
            width: 'not-a-number',
            sortOrder: 'also-not-a-number',
          },
        ])
      ),
      'photos/Rabbit/AB12/01-cover.png': PNG_BYTES,
    });

    const parsed = parseBackupArchiveInput(zipBytes, 'sparse-photos.zip', makeSettings());
    expect(parsed.kind).toBe('photos_only');
    if (parsed.kind !== 'photos_only') return;
    expect(parsed.photos).toHaveLength(1);
    const photo = parsed.photos[0];
    // A missing id is generated rather than leaving a photo the app cannot address.
    expect(photo.id).toMatch(/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/);
    expect(photo.species).toBe('Rabbit');
    expect(photo.sortOrder).toBe(0);
    expect(photo.width).toBe(0);
    expect(photo.originalBytes).toBe(PNG_BYTES.byteLength);
    expect(photo.caption).toBe('');
    expect(photo.createdAt).not.toBe('');
    expect(photo.dataUrl.startsWith('data:image/png;base64,')).toBe(true);
  });

  it('refuses a JSON file whose root is not a pedigree backup', () => {
    expect(() =>
      parseBackupArchiveInput(strToU8('{"hello":"world"}'), 'notes.json', makeSettings())
    ).toThrow(/root structure is invalid/);
  });
});

describe('backupArchive — merging edits back onto the herd', () => {
  it('keeps a newer caption when neither side carries image bytes', () => {
    const local = makeEmptySnapshot({
      animals: [makeAnimal('ani-1')],
      animalPhotos: [
        makePhoto({
          id: 'text-only',
          animalId: 'ani-1',
          dataUrl: '',
          thumbnailDataUrl: '',
          caption: 'Old caption',
          updatedAt: '2026-01-01T00:00:00.000Z',
        }),
      ],
    });
    const incoming = [
      makePhoto({
        id: 'text-only',
        animalId: 'ani-1',
        dataUrl: '',
        thumbnailDataUrl: '',
        caption: 'Edited on the other phone',
        updatedAt: '2026-06-01T00:00:00.000Z',
      }),
    ];

    const merged = mergePhotosOnlyIntoSnapshot(local, incoming);
    expect(merged.photosUpdated).toBe(1);
    const saved = (merged.nextSnapshot.animalPhotos ?? []).find((photo) => photo.id === 'text-only');
    expect(saved?.caption).toBe('Edited on the other phone');
    expect(saved?.dataUrl).toBe('');
  });

  it('refuses to attach a photo to an animal of another species that shares the tattoo', () => {
    const local = makeEmptySnapshot({
      animals: [makeAnimal('rabbit-1', { tattoo: 'AB12', name: 'Clover' })],
    });
    const incoming = [makePhoto({ id: 'sheep-photo', animalId: 'unknown-device-animal' })];
    const manifest = [
      makeManifestEntry({
        id: 'sheep-photo',
        species: 'Sheep',
        animalTattoo: 'AB12',
        animalName: '',
      }),
    ];

    const merged = mergePhotosOnlyIntoSnapshot(local, incoming, manifest);
    expect(merged.unmatchedSkipped).toBe(1);
    expect(merged.photosAdded).toBe(0);
    expect(merged.nextSnapshot.animalPhotos).toEqual([]);
  });
});
