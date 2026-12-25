/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Covers the remaining real branches of the backup archive module: odd photo
 * names and MIME types, folder collisions, old snapshots without a photo list, skipped photos,
 * surrogate-safe streaming, and the photo manifest restore edges.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * `src/domain/__tests__/backupArchiveArms.test.ts`
 *
 * The module under test is real and never mocked. Fixtures put the switches at its edges: input
 * snapshots, photo rows, hand-made ZIP entries and the streaming `onChunk` writer.
 */

import { describe, expect, it } from 'vitest';
import { strFromU8, strToU8, unzipSync, zipSync } from 'fflate';
import {
  buildCompleteBackupZipArchive,
  buildPhotosOnlyZipArchive,
  mergePhotosOnlyIntoSnapshot,
  parseBackupArchiveInput,
  streamCompleteBackupZipArchive,
  streamPhotosOnlyZipArchive,
  type BackupPhotoManifestEntry,
} from '../backupArchive';
import { exportAnimalsCsv } from '../csvExport';
import { AnimalPhoto, WorkspaceSnapshot } from '../models';
import { makeAnimal, makeEmptySnapshot, makeSettings, makeSpeciesProfile } from './testFixtures';

const TS = '2026-01-15T12:00:00.000Z';
const PNG_BYTES = Uint8Array.from(
  Buffer.from(
    'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==',
    'base64'
  )
);
const PNG_BASE64 = Buffer.from(PNG_BYTES).toString('base64');
const PNG_DATA_URL = `data:image/png;base64,${PNG_BASE64}`;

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
    archivePath: 'photos/Rabbit/AB12/01-photo.png',
    thumbnailDataUrl: '',
    createdAt: TS,
    updatedAt: TS,
    ...overrides,
  };
}

function withoutField(snapshot: WorkspaceSnapshot, field: keyof WorkspaceSnapshot): WorkspaceSnapshot {
  const copy: Record<string, unknown> = { ...snapshot };
  delete copy[field];
  return copy as unknown as WorkspaceSnapshot;
}

function concatChunks(chunks: Uint8Array[]): Uint8Array {
  const total = chunks.reduce((sum, chunk) => sum + chunk.byteLength, 0);
  const joined = new Uint8Array(total);
  let offset = 0;
  for (const chunk of chunks) {
    joined.set(chunk, offset);
    offset += chunk.byteLength;
  }
  return joined;
}

describe('backupArchive — remaining photo layout arms', () => {
  it('uses a webp extension for unknown or blank MIME types and unusable fallback names', () => {
    const snapshot = makeEmptySnapshot({
      animals: [makeAnimal('ani-1', { tattoo: 'AB12', name: 'Clover' })],
      animalPhotos: [
        makePhoto({
          id: 'blank-mime',
          mimeType: '',
          dataUrl: `data:;base64,${PNG_BASE64}`,
        }),
        makePhoto({
          id: 'no-dot',
          mimeType: 'application/octet-stream',
          originalFileName: 'photo',
          dataUrl: `data:application/octet-stream;base64,${PNG_BASE64}`,
        }),
        makePhoto({
          id: 'empty-ext',
          mimeType: 'application/octet-stream',
          originalFileName: 'photo.!!!',
          dataUrl: `data:application/octet-stream;base64,${PNG_BASE64}`,
        }),
      ],
    });

    const archive = buildPhotosOnlyZipArchive(snapshot);
    const entries = Object.keys(unzipSync(archive.bytes));
    expect(entries).toContain('photos/Rabbit/AB12_Clover/01-photo.webp');
    expect(entries).toContain('photos/Rabbit/AB12_Clover/02-photo-photo.webp');
    expect(entries).toContain('photos/Rabbit/AB12_Clover/03-photo-photo.webp');
  });

  it('falls back to the animal id for the folder and to Livestock for an unusable species', () => {
    const snapshot = makeEmptySnapshot({
      animals: [makeAnimal('abcdefgh-no-name', { tattoo: '', name: '', species: '???' })],
      animalPhotos: [makePhoto({ animalId: 'abcdefgh-no-name', species: '???' })],
    });

    const archive = buildPhotosOnlyZipArchive(snapshot);
    expect(Object.keys(unzipSync(archive.bytes))).toContain(
      'photos/Livestock/abcdefgh/01-photo.png'
    );
  });

  it('orders photos by species, animal id, primary first, then sort order', () => {
    const snapshot = makeEmptySnapshot({
      animals: [
        makeAnimal('ani-a', { tattoo: 'A1', name: 'Alpha' }),
        makeAnimal('ani-b', { tattoo: 'B1', name: 'Bravo' }),
      ],
      animalPhotos: [
        makePhoto({ id: 'a-plain', animalId: 'ani-a', isPrimary: false, sortOrder: 1 }),
        makePhoto({ id: 'a-cover', animalId: 'ani-a', isPrimary: true, sortOrder: 2 }),
        makePhoto({ id: 'b-plain', animalId: 'ani-b', isPrimary: false, sortOrder: 0 }),
      ],
    });

    const archive = buildPhotosOnlyZipArchive(snapshot);
    const photos = Object.keys(unzipSync(archive.bytes)).filter((path) =>
      path.startsWith('photos/Rabbit/')
    );
    expect(photos).toEqual([
      'photos/Rabbit/A1_Alpha/01-cover.png',
      'photos/Rabbit/A1_Alpha/02-photo.png',
      'photos/Rabbit/B1_Bravo/01-photo.png',
    ]);
  });

  it('adds a collision suffix when two different animals share one folder name', () => {
    const snapshot = makeEmptySnapshot({
      animals: [
        makeAnimal('left-id', { tattoo: 'DUP', name: 'Same' }),
        makeAnimal('right-id', { tattoo: 'DUP', name: 'Same' }),
      ],
      animalPhotos: [
        makePhoto({ id: 'left-photo', animalId: 'left-id' }),
        makePhoto({ id: 'right-photo', animalId: 'right-id' }),
      ],
    });

    const archive = buildPhotosOnlyZipArchive(snapshot);
    const entries = Object.keys(unzipSync(archive.bytes));
    expect(entries).toContain('photos/Rabbit/DUP_Same/01-photo.png');
    expect(entries).toContain('photos/Rabbit/DUP_Same/01-photo-2.png');
  });
});

describe('backupArchive — legacy snapshots, skipped photos and scoped streams', () => {
  it('builds and streams archives from a legacy snapshot with no animalPhotos list', async () => {
    const base = makeEmptySnapshot({
      speciesProfiles: [makeSpeciesProfile('Rabbit')],
      animals: [makeAnimal('ani-1', { tattoo: 'AB12', name: 'Clover' })],
    });
    const legacy = withoutField(
      withoutField(base, 'animalPhotos'),
      'ledgerEntries'
    );

    const built = buildCompleteBackupZipArchive(legacy, 'Rabbit');
    expect(built.photoCount).toBe(0);
    expect(strFromU8(unzipSync(built.bytes)['pedigree-backup.json'])).toContain('"animals"');

    const chunks: Uint8Array[] = [];
    const streamed = await streamCompleteBackupZipArchive(
      legacy,
      (chunk) => {
        chunks.push(chunk);
      },
      'Rabbit'
    );
    expect(streamed.photoCount).toBe(0);
    expect(Object.keys(unzipSync(concatChunks(chunks)))).toContain('pedigree-backup.json');

    const merged = mergePhotosOnlyIntoSnapshot(legacy, [
      makePhoto({ id: 'legacy-photo', animalId: 'ani-1' }),
    ]);
    expect(merged.photosAdded).toBe(1);
    expect(merged.nextSnapshot.animalPhotos.map((photo) => photo.id)).toEqual(['legacy-photo']);
  });

  it('uses the requested species name when no profile matches and leaves binders out of a stream', async () => {
    const snapshot = makeEmptySnapshot({
      speciesProfiles: [makeSpeciesProfile('Rabbit')],
      animals: [makeAnimal('ani-1')],
    });

    const built = buildCompleteBackupZipArchive(snapshot, 'Goat');
    expect(built.binderCount).toBe(1);
    expect(Object.keys(unzipSync(built.bytes))).toContain('binder/goat-binder.htm');

    const chunks: Uint8Array[] = [];
    const streamed = await streamCompleteBackupZipArchive(
      snapshot,
      (chunk) => {
        chunks.push(chunk);
      },
      'Goat',
      { includeBinders: false }
    );
    expect(streamed.binderCount).toBe(0);
    const entries = unzipSync(concatChunks(chunks));
    expect(Object.keys(entries).some((path) => path.startsWith('binder/'))).toBe(false);
    expect(strFromU8(entries['README.txt'])).not.toContain('binder/*.htm');
  });

  it('names skipped photos in the complete README for built and streamed archives', async () => {
    const snapshot = makeEmptySnapshot({
      animals: [makeAnimal('ani-1')],
      animalPhotos: [
        makePhoto({ id: 'unreadable', dataUrl: 'data:image/png;base64', thumbnailDataUrl: '' }),
      ],
    });

    const built = buildCompleteBackupZipArchive(snapshot);
    expect(built.skippedPhotoCount).toBe(1);
    expect(strFromU8(unzipSync(built.bytes)['README.txt'])).toContain(
      'Skipped: 1 unreadable photo(s). Add them again.'
    );

    const chunks: Uint8Array[] = [];
    const streamed = await streamCompleteBackupZipArchive(snapshot, (chunk) => {
      chunks.push(chunk);
    });
    expect(streamed.skippedPhotoCount).toBe(1);
    expect(strFromU8(unzipSync(concatChunks(chunks))['README.txt'])).toContain(
      'Skipped: 1 unreadable photo(s). Add them again.'
    );
  });

  it('slices a long CSV text so a surrogate pair at the chunk boundary stays whole', async () => {
    const buildSnapshot = (pad: number) =>
      makeEmptySnapshot({
        speciesProfiles: [makeSpeciesProfile('Rabbit')],
        animals: [
          ...Array.from({ length: 4 }, (_, index) =>
            makeAnimal(`filler-${index}`, { notes: 'x'.repeat(15_500) })
          ),
          makeAnimal('marker', {
            name: 'ZZ marker',
            notes: 'x'.repeat(pad) + '\uD83D\uDE00' + 'x'.repeat(15_000),
          }),
        ],
      });

    let pad = 0;
    for (let attempt = 0; attempt < 3; attempt++) {
      const candidate = buildSnapshot(pad);
      const candidateCsv = exportAnimalsCsv(
        candidate.animals,
        candidate.speciesProfiles,
        candidate.settings,
        undefined,
        candidate.animalPhotos ?? []
      );
      const emojiIndex = candidateCsv.indexOf('\uD83D\uDE00');
      if (emojiIndex === 65535) break;
      pad += 65535 - emojiIndex;
    }
    expect(pad).toBeLessThanOrEqual(4998);

    // Pad the notes cell before the emoji so the pair starts on the first character of the second slice.
    const snapshot = buildSnapshot(pad);
    const chunks: Uint8Array[] = [];
    await streamCompleteBackupZipArchive(snapshot, (chunk) => {
      chunks.push(chunk);
    });
    const entries = unzipSync(concatChunks(chunks));
    const csv = strFromU8(entries['records/animals.csv']);
    // The ZIP decoder strips the leading BOM, so the pair lands one character earlier here.
    expect(csv.indexOf('\uD83D\uDE00')).toBe(65534);
  });

  it('streams a photo manifest larger than one text slice', async () => {
    const caption = 'caption-'.repeat(10_000);
    const snapshot = makeEmptySnapshot({
      animals: [makeAnimal('ani-1')],
      animalPhotos: [makePhoto({ id: 'big-caption', caption })],
    });
    const chunks: Uint8Array[] = [];
    const summary = await streamPhotosOnlyZipArchive(snapshot, (chunk) => {
      chunks.push(chunk);
    });
    expect(summary.photoCount).toBe(1);
    const manifest = JSON.parse(
      strFromU8(unzipSync(concatChunks(chunks))['photos/manifest.json'])
    ) as { photos: BackupPhotoManifestEntry[] };
    expect(manifest.photos[0].caption).toBe(caption);
  });

  it('rejects a stream when a photo folder name makes the zip entry name too long', async () => {
    const snapshot = makeEmptySnapshot({
      animals: [makeAnimal('ani-1')],
      animalPhotos: [
        makePhoto({
          id: 'long-name',
          mimeType: 'application/octet-stream',
          originalFileName: `photo.${'a'.repeat(70_000)}`,
          dataUrl: `data:application/octet-stream;base64,${PNG_BASE64}`,
        }),
      ],
    });

    await expect(
      streamPhotosOnlyZipArchive(snapshot, () => undefined)
    ).rejects.toThrow();
  });
});

describe('backupArchive — restore parsing arms', () => {
  it('parses a zip when the file name is blank', () => {
    const snapshot = makeEmptySnapshot({ animals: [makeAnimal('ani-1')] });
    const zipBytes = zipSync({
      'photos/manifest.json': strToU8(JSON.stringify({ photos: [makeManifestEntry()] })),
      'photos/Rabbit/AB12/01-photo.png': PNG_BYTES,
    });
    const parsed = parseBackupArchiveInput(zipBytes, '', snapshot.settings);
    expect(parsed.kind).toBe('photos_only');
  });

  it('treats a manifest object with no photos list as empty and fills blank row fields', () => {
    const emptyManifestZip = zipSync({
      'photos/manifest.json': strToU8(JSON.stringify({ format: 'pedigree-photos-archive-v1' })),
    });
    const emptyParsed = parseBackupArchiveInput(emptyManifestZip, 'empty.json.zip', makeSettings());
    expect(emptyParsed.kind).toBe('photos_only');
    if (emptyParsed.kind !== 'photos_only') return;
    expect(emptyParsed.photos).toHaveLength(0);

    const manifestZip = zipSync({
      'photos/manifest.json': strToU8(
        JSON.stringify({
          photos: [
            {
              id: 'missing-mime',
              species: '   ',
              animalId: 'ani-1',
              archivePath: 'photos/Rabbit/AB12/01.png',
              createdAt: '   ',
              updatedAt: '   ',
            },
            {
              id: 'blank-mime',
              species: 'Rabbit',
              animalId: 'ani-1',
              mimeType: '   ',
              archivePath: 'photos/Rabbit/AB12/02.png',
            },
          ],
        })
      ),
      'photos/Rabbit/AB12/01.png': PNG_BYTES,
      'photos/Rabbit/AB12/02.png': PNG_BYTES,
    });
    const parsed = parseBackupArchiveInput(manifestZip, 'manifest.zip', makeSettings());
    expect(parsed.kind).toBe('photos_only');
    if (parsed.kind !== 'photos_only') return;
    expect(parsed.photos).toHaveLength(2);
    expect(parsed.photos[0].species).toBe('Rabbit');
    expect(parsed.photos[0].mimeType).toBe('image/png'); // magic bytes win over the manifest claim
    expect(parsed.photos[0].createdAt).not.toBe('');
    expect(parsed.photos[0].updatedAt).not.toBe('');
    expect(parsed.photos[1].mimeType).toBe('image/png');
  });

  it('skips a photo whose data URL grows past the safe raster limit', () => {
    const hugeBytes = new Uint8Array(11_250_000);
    const zipBytes = zipSync({
      'photos/manifest.json': strToU8(
        JSON.stringify({
          photos: [
            makeManifestEntry({
              id: 'huge',
              archivePath: 'photos/Rabbit/AB12/huge.png',
            }),
          ],
        })
      ),
      'photos/Rabbit/AB12/huge.png': [hugeBytes, { level: 0 }],
    });
    const parsed = parseBackupArchiveInput(zipBytes, 'huge-photo.zip', makeSettings());
    expect(parsed.kind).toBe('photos_only');
    if (parsed.kind !== 'photos_only') return;
    expect(parsed.photos).toHaveLength(0);
  });

  it('skips a non-backup JSON entry and finds a backup JSON that names only speciesProfiles', () => {
    const zipBytes = zipSync({
      'exports/notes.json': strToU8('{"hello":"world"}'),
      'exports/profiles-only.json': strToU8('{"speciesProfiles":[]}'),
    });
    const parsed = parseBackupArchiveInput(zipBytes, 'profiles.zip', makeSettings());
    expect(parsed.kind).toBe('full_snapshot');
    if (parsed.kind !== 'full_snapshot') return;
    expect(parsed.snapshot.animals).toEqual([]);
  });
});

describe('backupArchive — restore merge fallbacks', () => {
  it('matches by photo species when the manifest species is blank and ignores an older edit', () => {
    const local = makeEmptySnapshot({
      animals: [
        makeAnimal('ani-1', { tattoo: 'AB12', name: 'Clover' }),
        makeAnimal('ani-2', { tattoo: 'CD34', name: 'Maple' }),
      ],
      animalPhotos: [
        makePhoto({
          id: 'tie-a',
          animalId: 'ani-1',
          sortOrder: 1,
          createdAt: '2026-01-02T00:00:00.000Z',
        }),
        makePhoto({
          id: 'tie-b',
          animalId: 'ani-1',
          sortOrder: 1,
          createdAt: '2026-01-01T00:00:00.000Z',
        }),
      ],
    });
    const incoming = [
      makePhoto({ id: 'by-name', animalId: 'from-elsewhere', species: 'Rabbit' }),
      makePhoto({
        id: 'tie-a',
        animalId: 'ani-1',
        updatedAt: '2025-01-01T00:00:00.000Z',
        caption: 'older edit',
      }),
    ];
    const manifest = [
      makeManifestEntry({
        id: 'by-name',
        species: '',
        animalName: ' Maple ',
        animalTattoo: '',
      }),
    ];

    const merged = mergePhotosOnlyIntoSnapshot(local, incoming, manifest);
    expect(merged.photosAdded).toBe(1);
    const byId = new Map(merged.nextSnapshot.animalPhotos.map((photo) => [photo.id, photo]));
    expect(byId.get('by-name')?.animalId).toBe('ani-2');
    expect(byId.get('tie-a')?.caption).toBe('');
  });

  it('fills a missing blob and keeps existing metadata when incoming fields are blank', () => {
    const local = makeEmptySnapshot({
      animals: [makeAnimal('ani-1')],
      animalPhotos: [
        makePhoto({
          id: 'fill',
          animalId: 'ani-1',
          dataUrl: '',
          thumbnailDataUrl: '',
          mimeType: 'image/png',
          width: 10,
          height: 20,
          originalBytes: 30,
          storedBytes: 40,
          updatedAt: '',
        }),
        makePhoto({
          id: 'left-empty',
          animalId: 'ani-1',
          updatedAt: TS,
        }),
        makePhoto({
          id: 'right-empty',
          animalId: 'ani-1',
          updatedAt: '',
        }),
      ],
    });
    const incoming = [
      makePhoto({
        id: 'fill',
        animalId: 'ani-1',
        dataUrl: PNG_DATA_URL,
        mimeType: '',
        width: 0,
        height: 0,
        originalBytes: 0,
        storedBytes: 0,
        updatedAt: '',
      }),
      makePhoto({
        id: 'left-empty',
        animalId: 'ani-1',
        updatedAt: '',
      }),
      makePhoto({
        id: 'right-empty',
        animalId: 'ani-1',
        updatedAt: '2025-01-01T00:00:00.000Z',
        caption: 'newer',
      }),
    ];

    const merged = mergePhotosOnlyIntoSnapshot(local, incoming);
    const byId = new Map(merged.nextSnapshot.animalPhotos.map((photo) => [photo.id, photo]));
    expect(byId.get('fill')?.dataUrl).toBe(PNG_DATA_URL);
    expect(byId.get('fill')?.mimeType).toBe('image/png');
    expect(byId.get('fill')?.width).toBe(10);
    expect(byId.get('fill')?.height).toBe(20);
    expect(byId.get('fill')?.originalBytes).toBe(30);
    expect(byId.get('fill')?.storedBytes).toBe(40);
    expect(byId.get('right-empty')?.caption).toBe('newer');
  });
});
