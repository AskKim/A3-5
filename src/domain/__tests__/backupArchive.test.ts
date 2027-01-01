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
import { AnimalPhoto, WorkspaceSnapshot } from '../models';
import { exportWorkspaceBackupJson } from '../syncAndExports';
import {
  makeClient,
  makeJournal,
  makeJudgeAssignment,
  makeJudgeClub,
  makeJudgeExpense,
  makeLedgerEntry,
  makeMileage,
  makeProcessingLog,
  makeReservation,
  makeWaitlist,
  makeWool,
  makeYouthBook,
} from '../../storage/__tests__/support/collectionFixtures';
import {
  makeAnimal,
  makeCompactSampleSnapshot,
  makeEmptySnapshot,
  makeSettings,
  makeSpeciesProfile,
} from './testFixtures';

const TS = '2026-01-15T12:00:00.000Z';

// A real 1x1 PNG: the archive code only moves bytes, so a decodable payload keeps the
// reconstructed data URL honest instead of a placeholder the sanitizer would drop.
const PNG_BYTES = Uint8Array.from(
  Buffer.from(
    'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==',
    'base64'
  )
);
const PNG_DATA_URL = `data:image/png;base64,${Buffer.from(PNG_BYTES).toString('base64')}`;
const SVG_BYTES = strToU8('<svg xmlns="http://www.w3.org/2000/svg"><script/></svg>');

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
    archivePath: 'photos/Rabbit/ANI-1/01-cover.png',
    thumbnailDataUrl: '',
    createdAt: TS,
    updatedAt: TS,
    ...overrides,
  };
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

async function collectStream(
  run: (onChunk: (chunk: Uint8Array) => void) => Promise<unknown>
): Promise<{ bytes: Uint8Array; chunkCount: number }> {
  const chunks: Uint8Array[] = [];
  await run((chunk) => {
    chunks.push(chunk);
  });
  return { bytes: concatChunks(chunks), chunkCount: chunks.length };
}

describe('backupArchive — species-scoped and streamed archives', () => {
  it('builds a species-scoped archive that carries only that species and its single binder', () => {
    const snapshot = makeCompactSampleSnapshot();
    const rabbitCages = snapshot.cages.filter((cage) => cage.species === 'Rabbit');
    expect(rabbitCages.length).toBeGreaterThan(0);

    const archive = buildCompleteBackupZipArchive(snapshot, 'Rabbit');
    expect(archive.binderCount).toBe(1);
    expect(archive.photoCount).toBe(0);
    expect(archive.animalCount).toBe(
      snapshot.animals.filter((animal) => animal.species === 'Rabbit').length
    );

    const entries = Object.keys(unzipSync(archive.bytes));
    expect(entries).toContain('binder/rabbit-binder.htm');
    expect(entries).toContain('pedigree-backup.json');
    // A records spreadsheet rides along, readable without this app or a restore step.
    expect(entries).toContain('records/animals.csv');
    const csv = strFromU8(unzipSync(archive.bytes)['records/animals.csv']);
    expect(csv).toContain('Species,Tattoo_ID,Name');
    const csvRows = csv.replace(/^\uFEFF/, '').split('\r\n').filter(Boolean);
    expect(csvRows.length - 1).toBe(archive.animalCount);
    expect(csvRows.slice(1).every((row) => row.startsWith('Rabbit,'))).toBe(true);
    expect(entries.some((entry) => /^binder\//.test(entry) && /sheep|goat/i.test(entry))).toBe(
      false
    );

    const parsed = parseBackupArchiveInput(archive.bytes, 'rabbit-backup.zip', snapshot.settings);
    expect(parsed.kind).toBe('full_snapshot');
    if (parsed.kind !== 'full_snapshot') return;
    expect(parsed.sourceFormat).toBe('zip');
    expect(parsed.snapshot.speciesProfiles.map((profile) => profile.name)).toEqual(['Rabbit']);
    expect(parsed.snapshot.animals.every((animal) => animal.species === 'Rabbit')).toBe(true);
    expect(parsed.snapshot.animals.length).toBe(archive.animalCount);
    expect(parsed.snapshot.animalPhotos).toHaveLength(0);
    // Every filtered collection keeps its own species' rows and nothing else.
    expect(parsed.snapshot.cages.length).toBe(rabbitCages.length);
    expect(parsed.snapshot.breedings.length).toBe(
      snapshot.breedings.filter((record) => record.species === 'Rabbit').length
    );
    expect(parsed.snapshot.tasks.length).toBe(
      snapshot.tasks.filter((record) => record.species === 'Rabbit').length
    );
    expect(parsed.snapshot.careLogs.length).toBe(
      snapshot.careLogs.filter((record) => record.species === 'Rabbit').length
    );
    expect(parsed.snapshot.shows.length).toBe(
      snapshot.shows.filter((record) => record.species === 'Rabbit').length
    );
    expect(parsed.snapshot.feedBatches.length).toBe(
      snapshot.feedBatches.filter((record) => record.species === 'Rabbit').length
    );
    expect(parsed.snapshot.feedAllocations.length).toBe(
      snapshot.feedAllocations.filter((record) => record.species === 'Rabbit').length
    );
    expect(new Set(parsed.snapshot.cages.map((cage) => cage.species))).toEqual(new Set(['Rabbit']));
  });

  it('scopes every optional collection to the chosen species and drops the other one', async () => {
    const rabbit = makeAnimal('ra-1', { species: 'Rabbit' });
    const goat = makeAnimal('go-1', { species: 'Goat' });
    const both = <T extends { id: string; species: string }>(row: T, id: string, species: string): T => ({
      ...row,
      id,
      species,
    });
    const snapshot = makeEmptySnapshot({
      speciesProfiles: [makeSpeciesProfile('Rabbit'), makeSpeciesProfile('Goat')],
      animals: [rabbit, goat],
      ledgerEntries: [makeLedgerEntry('le-r'), both(makeLedgerEntry('le-g'), 'le-g', 'Goat')],
      processingLogs: [makeProcessingLog('pl-r'), both(makeProcessingLog('pl-g'), 'pl-g', 'Goat')],
      youthProjectBooks: [makeYouthBook('yp-r'), both(makeYouthBook('yp-g'), 'yp-g', 'Goat')],
      clientContacts: [makeClient('cc-r'), both(makeClient('cc-g'), 'cc-g', 'Goat')],
      waitlistEntries: [makeWaitlist('wl-r'), both(makeWaitlist('wl-g'), 'wl-g', 'Goat')],
      animalReservations: [makeReservation('ar-r'), both(makeReservation('ar-g'), 'ar-g', 'Goat')],
      woolHarvests: [makeWool('wh-r'), both(makeWool('wh-g'), 'wh-g', 'Goat')],
      mileageLogs: [makeMileage('ml-r'), both(makeMileage('ml-g'), 'ml-g', 'Goat')],
      journalEntries: [makeJournal('je-r'), both(makeJournal('je-g'), 'je-g', 'Goat')],
      judgeClubs: [makeJudgeClub('jc-r'), both(makeJudgeClub('jc-g'), 'jc-g', 'Goat')],
      judgeAssignments: [
        makeJudgeAssignment('ja-r'),
        both(makeJudgeAssignment('ja-g'), 'ja-g', 'Goat'),
      ],
      judgeExpenses: [makeJudgeExpense('jx-r'), both(makeJudgeExpense('jx-g'), 'jx-g', 'Goat')],
    });

    const archive = buildCompleteBackupZipArchive(snapshot, 'Rabbit');
    const parsed = parseBackupArchiveInput(archive.bytes, 'rabbit.zip', snapshot.settings);
    const streamed = await collectStream((onChunk) =>
      streamCompleteBackupZipArchive(snapshot, onChunk, 'Rabbit')
    );
    const streamedParsed = parseBackupArchiveInput(streamed.bytes, 'rabbit.zip', snapshot.settings);

    for (const result of [parsed, streamedParsed]) {
      expect(result.kind).toBe('full_snapshot');
      if (result.kind !== 'full_snapshot') return;
      const saved = result.snapshot;
      expect(saved.ledgerEntries?.map((row) => row.id)).toEqual(['le-r']);
      expect(saved.processingLogs?.map((row) => row.id)).toEqual(['pl-r']);
      expect(saved.youthProjectBooks?.map((row) => row.id)).toEqual(['yp-r']);
      expect(saved.clientContacts?.map((row) => row.id)).toEqual(['cc-r']);
      expect(saved.waitlistEntries?.map((row) => row.id)).toEqual(['wl-r']);
      expect(saved.animalReservations?.map((row) => row.id)).toEqual(['ar-r']);
      expect(saved.woolHarvests?.map((row) => row.id)).toEqual(['wh-r']);
      expect(saved.mileageLogs?.map((row) => row.id)).toEqual(['ml-r']);
      expect(saved.journalEntries?.map((row) => row.id)).toEqual(['je-r']);
      expect(saved.judgeClubs?.map((row) => row.id)).toEqual(['jc-r']);
      expect(saved.judgeAssignments?.map((row) => row.id)).toEqual(['ja-r']);
      expect(saved.judgeExpenses?.map((row) => row.id)).toEqual(['jx-r']);
    }
  });

  it('stamps an explicit backup reason into the scoped archive instead of the default one', () => {
    const snapshot = makeCompactSampleSnapshot();
    const archive = buildCompleteBackupZipArchive(snapshot, 'Sheep', {
      backupScope: 'species',
      backupReason: 'pre-remove-species',
      targetSpecies: 'Sheep',
    });

    const entries = unzipSync(archive.bytes);
    const backupJson = strFromU8(entries['pedigree-backup.json']);
    expect(backupJson).toContain('"targetSpecies": "Sheep"');
    expect(backupJson).toContain('"backupReason": "pre-remove-species"');
    expect(Object.keys(entries)).toContain('binder/sheep-binder.htm');
  });

  it('leaves the binder out and stops claiming one when the binder exporter is switched off', () => {
    const snapshot = makeCompactSampleSnapshot();
    const archive = buildCompleteBackupZipArchive(snapshot, 'Rabbit', { includeBinders: false });

    const entries = unzipSync(archive.bytes);
    expect(archive.binderCount).toBe(0);
    expect(Object.keys(entries).some((entry) => entry.startsWith('binder/'))).toBe(false);
    const readme = strFromU8(entries['README.txt']);
    expect(readme).toContain('records/animals.csv');
    expect(readme).not.toContain('binder/*.htm');
    // The records themselves are unchanged; only the human-readable book is gone.
    expect(Object.keys(entries)).toContain('pedigree-backup.json');
  });

  it('streams a species-scoped archive whose chunks reassemble into the same backup', async () => {
    const snapshot = makeCompactSampleSnapshot();
    const collected = await collectStream((onChunk) =>
      streamCompleteBackupZipArchive(snapshot, onChunk, 'Rabbit')
    );

    expect(collected.chunkCount).toBeGreaterThan(0);
    const entries = unzipSync(collected.bytes);
    expect(Object.keys(entries)).toContain('binder/rabbit-binder.htm');
    expect(Object.keys(entries).some((entry) => /^binder\/sheep/i.test(entry))).toBe(false);

    const parsed = parseBackupArchiveInput(
      collected.bytes,
      'rabbit-streamed.zip',
      snapshot.settings
    );
    expect(parsed.kind).toBe('full_snapshot');
    if (parsed.kind !== 'full_snapshot') return;
    expect(parsed.snapshot.animals.length).toBeGreaterThan(0);
    expect(parsed.snapshot.animals.every((animal) => animal.species === 'Rabbit')).toBe(true);
  });

  it('keeps a binder larger than one text chunk intact through the streamed builder', async () => {
    const animals = Array.from({ length: 140 }, (_, index) =>
      makeAnimal(`ani-${index}`, {
        name: `Clover ${index}`,
        notes: `Pedigree note ${'a'.repeat(1800)}`,
      })
    );
    const snapshot = makeEmptySnapshot({
      speciesProfiles: [makeSpeciesProfile('Rabbit')],
      animals,
    });

    const summary = await collectStream((onChunk) =>
      streamCompleteBackupZipArchive(snapshot, onChunk, 'Rabbit')
    ).then((collected) => ({ ...collected, unzipped: unzipSync(collected.bytes) }));

    const binderText = strFromU8(summary.unzipped['binder/rabbit-binder.htm']);
    // The slicing path only runs past 64 KiB of text; pin the size so this test cannot
    // silently stop exercising it.
    expect(binderText.length).toBeGreaterThan(64 * 1024);

    const parsed = parseBackupArchiveInput(
      summary.bytes,
      'large-rabbit-backup.zip',
      snapshot.settings
    );
    expect(parsed.kind).toBe('full_snapshot');
    if (parsed.kind !== 'full_snapshot') return;
    expect(parsed.snapshot.animals).toHaveLength(140);
    expect(parsed.snapshot.animals.find((animal) => animal.id === 'ani-77')?.notes).toBe(
      animals[77].notes
    );
  });

  it('streams real photos with their folder names and keeps a stray photo under its own folder', async () => {
    const snapshot = makeEmptySnapshot({
      animals: [makeAnimal('ani-1', { tattoo: 'AB12', name: 'Clover' })],
      animalPhotos: [
        makePhoto({ id: 'cover', isPrimary: true, sortOrder: 1 }),
        makePhoto({
          id: 'scan',
          sortOrder: 2,
          mimeType: 'image/heic',
          originalFileName: 'Scan Sheet.HEIC',
          dataUrl: PNG_DATA_URL.replace('image/png', 'image/heic'),
        }),
        makePhoto({ id: 'ghost', animalId: 'ghost-photo-animal', species: '', sortOrder: 3 }),
      ],
    });

    const collected = await collectStream((onChunk) =>
      streamPhotosOnlyZipArchive(snapshot, onChunk)
    );
    const entries = Object.keys(unzipSync(collected.bytes));
    expect(entries).toContain('photos/Rabbit/AB12_Clover/01-cover.png');
    expect(entries).toContain('photos/Rabbit/AB12_Clover/02-photo-Scan-Sheet.heic');
    // No animal record and no species on the photo: the archive still files it under a stable path.
    expect(entries).toContain('photos/Livestock/animal-ghost-ph/01-photo.png');

    const parsed = parseBackupArchiveInput(
      collected.bytes,
      'photos.zip',
      snapshot.settings
    );
    expect(parsed.kind).toBe('photos_only');
    if (parsed.kind !== 'photos_only') return;
    expect(parsed.photos).toHaveLength(3);
    // Photos are ordered by species, so the strays' blank species sorts before Rabbit.
    expect(parsed.manifestEntries.map((entry) => entry.archivePath)).toEqual([
      'photos/Livestock/animal-ghost-ph/01-photo.png',
      'photos/Rabbit/AB12_Clover/01-cover.png',
      'photos/Rabbit/AB12_Clover/02-photo-Scan-Sheet.heic',
    ]);
    expect(parsed.manifestEntries[2].mimeType).toBe('image/heic');
  });

  it('streams a photos-only archive with an empty manifest', async () => {
    const snapshot = makeEmptySnapshot();
    const collected = await collectStream((onChunk) =>
      streamPhotosOnlyZipArchive(snapshot, onChunk)
    );

    const entries = unzipSync(collected.bytes);
    const manifest = JSON.parse(strFromU8(entries['photos/manifest.json'])) as {
      photos: unknown[];
    };
    expect(manifest.photos).toEqual([]);

    const parsed = parseBackupArchiveInput(
      collected.bytes,
      'empty-photos.zip',
      snapshot.settings
    );
    expect(parsed.kind).toBe('photos_only');
    if (parsed.kind !== 'photos_only') return;
    expect(parsed.photos).toHaveLength(0);
    expect(parsed.declaredSchemaVersion).toBeNull();
  });

  it('packs a photo into a browsable folder path that survives a photos-only restore', () => {
    const snapshot = makeEmptySnapshot({
      animals: [makeAnimal('ani-1', { tattoo: 'AB12', name: 'Clover' })],
      animalPhotos: [makePhoto()],
    });

    const archive = buildPhotosOnlyZipArchive(snapshot);
    expect(archive.photoCount).toBe(1);
    expect(archive.animalCount).toBe(1);
    expect(archive.totalImageBinaryBytes).toBe(PNG_BYTES.byteLength);
    expect(Object.keys(unzipSync(archive.bytes))).toContain(
      'photos/Rabbit/AB12_Clover/01-photo.png'
    );

    const parsed = parseBackupArchiveInput(archive.bytes, 'photos.zip', snapshot.settings);
    expect(parsed.kind).toBe('photos_only');
    if (parsed.kind !== 'photos_only') return;
    expect(parsed.photos).toHaveLength(1);
    expect(parsed.photos[0].animalId).toBe('ani-1');
    expect(parsed.photos[0].mimeType).toBe('image/png');
    expect(parsed.photos[0].dataUrl.startsWith('data:image/png;base64,')).toBe(true);
    expect(parsed.manifestEntries[0].archivePath).toBe(
      'photos/Rabbit/AB12_Clover/01-photo.png'
    );
  });
});

describe('backupArchive — restore parsing', () => {
  it('parses a plain JSON backup and reports its reconstructed photo count', () => {
    const snapshot = makeEmptySnapshot({
      animals: [makeAnimal('ani-1')],
      animalPhotos: [makePhoto()],
    });
    const jsonText = exportWorkspaceBackupJson(snapshot);

    const parsed = parseBackupArchiveInput(strToU8(jsonText), 'flock.json', snapshot.settings);
    expect(parsed.kind).toBe('full_snapshot');
    if (parsed.kind !== 'full_snapshot') return;
    expect(parsed.sourceFormat).toBe('json');
    expect(parsed.snapshot.animals).toHaveLength(1);
    expect(parsed.photosReconstructed).toBe(1);
    expect(parsed.declaredSchemaVersion).toBeTypeOf('number');
  });

  it('finds a backup JSON stored under another name and ignores binder, macOS and text entries', () => {
    const snapshot = makeEmptySnapshot({
      animals: [makeAnimal('ani-1'), makeAnimal('ani-2')],
    });
    const zipBytes = zipSync({
      'binder/rabbit.json': strToU8('{"animals":[]}'),
      '__MACOSX/._flock.json': strToU8('{"animals":[]}'),
      'notes.txt': strToU8('not a backup'),
      'exports/MyFlock.JSON': strToU8(exportWorkspaceBackupJson(snapshot)),
    });

    const parsed = parseBackupArchiveInput(zipBytes, 'MyFlock.zip', snapshot.settings);
    expect(parsed.kind).toBe('full_snapshot');
    if (parsed.kind !== 'full_snapshot') return;
    expect(parsed.sourceFormat).toBe('zip');
    expect(parsed.snapshot.animals.map((animal) => animal.id)).toEqual(['ani-1', 'ani-2']);
  });

  it('restores the rescue workspace mirror instead of a rolling copy and ignores diagnostics entries', () => {
    const currentSnapshot = makeEmptySnapshot({
      animals: [makeAnimal('ani-current-1'), makeAnimal('ani-current-2')],
    });
    const olderSnapshot = makeEmptySnapshot({
      animals: [makeAnimal('ani-older')],
    });
    const diagnosticsBackup = strToU8(
      JSON.stringify({ animals: [{ id: 'ani-from-diagnostics' }], speciesProfiles: [] })
    );
    const zipBytes = zipSync({
      'rescue/database-image.sqlite': strToU8('sqlite image placeholder'),
      'diagnostics/support-report.txt': strToU8('support report'),
      'diagnostics/error-logs.json': diagnosticsBackup,
      'rescue/rolling-copies/older-rolling-copy.json': strToU8(
        exportWorkspaceBackupJson(olderSnapshot)
      ),
      'diagnostics/storage-lane-summary.json': diagnosticsBackup,
      'rescue/workspace-mirror.json': strToU8(exportWorkspaceBackupJson(currentSnapshot)),
    });

    const parsed = parseBackupArchiveInput(zipBytes, 'rescue-bundle.zip', currentSnapshot.settings);
    expect(parsed.kind).toBe('full_snapshot');
    if (parsed.kind !== 'full_snapshot') return;
    expect(parsed.sourceFormat).toBe('zip');
    expect(parsed.snapshot.animals.map((animal) => animal.id)).toEqual([
      'ani-current-1',
      'ani-current-2',
    ]);

    // Without the mirror, a rolling copy or diagnostics JSON must not be taken as the main backup.
    const withoutMirror = zipSync({
      'diagnostics/error-logs.json': diagnosticsBackup,
      'rescue/rolling-copies/older-rolling-copy.json': strToU8(
        exportWorkspaceBackupJson(olderSnapshot)
      ),
    });
    expect(() =>
      parseBackupArchiveInput(withoutMirror, 'rescue-bundle.zip', currentSnapshot.settings)
    ).toThrow(/does not contain a backup from The Free Pedigree Project/);
  });

  it('rejects a ZIP that carries neither a backup JSON nor a photo manifest', () => {
    const zipBytes = zipSync({
      'readme.txt': strToU8('some other archive'),
      'photos/holiday.png': PNG_BYTES,
    });
    expect(() =>
      parseBackupArchiveInput(zipBytes, 'holiday.zip', makeSettings())
    ).toThrow(/does not contain a backup from The Free Pedigree Project/);
  });

  it('rejects a ZIP whose photo manifest is corrupted', () => {
    const zipBytes = zipSync({
      'photos/manifest.json': strToU8('{"photos": ['),
    });
    expect(() => parseBackupArchiveInput(zipBytes, 'broken.zip', makeSettings())).toThrow(
      /corrupted photos\/manifest\.json index/
    );
  });

  it('rejects a photo manifest whose shape is neither an array nor a photos object', () => {
    for (const manifest of [{ photos: 'not-an-array' }, { unexpected: true }, 'not-an-array', null]) {
      const zipBytes = zipSync({
        'photos/manifest.json': strToU8(JSON.stringify(manifest)),
      });
      expect(() => parseBackupArchiveInput(zipBytes, 'bad-shape.zip', makeSettings())).toThrow(
        /corrupted photos\/manifest\.json index/
      );
    }
  });

  it('skips manifest rows with no path, no animal, a missing image or SVG bytes', () => {
    const manifest = {
      photos: [
        makeManifestEntry({ id: 'valid', archivePath: 'photos/Rabbit/AB12/01-cover.png' }),
        makeManifestEntry({ id: 'no-path', archivePath: '' }),
        makeManifestEntry({ id: 'no-animal', animalId: '', archivePath: 'photos/Rabbit/AB12/02.png' }),
        makeManifestEntry({ id: 'missing-image', archivePath: 'photos/Rabbit/AB12/03.png' }),
        makeManifestEntry({
          id: 'svg',
          mimeType: 'image/svg+xml',
          archivePath: 'photos/Rabbit/AB12/04.svg',
        }),
      ],
    };
    // The manifest and the image are stored under different casing on purpose: the restore
    // must still find the entry case-insensitively.
    const zipBytes = zipSync({
      'Photos/Manifest.JSON': strToU8(JSON.stringify(manifest)),
      'photos/rabbit/ab12/01-COVER.PNG': PNG_BYTES,
      'photos/Rabbit/AB12/04.svg': SVG_BYTES,
    });

    const parsed = parseBackupArchiveInput(zipBytes, 'photos-only.zip', makeSettings());
    expect(parsed.kind).toBe('photos_only');
    if (parsed.kind !== 'photos_only') return;
    expect(parsed.manifestEntries).toHaveLength(5);
    expect(parsed.photos.map((photo) => photo.id)).toEqual(['valid']);
    expect(parsed.photos[0].dataUrl.startsWith('data:image/png;base64,')).toBe(true);
    expect(parsed.readWarnings).toHaveLength(1);
    expect(parsed.readWarnings?.[0]).toContain('2 photo file(s) named in "photos-only.zip"');
    expect(parsed.readWarnings?.[0]).toContain('photos/Rabbit/AB12/03.png');
    expect(parsed.readWarnings?.[0]).toContain('photos/Rabbit/AB12/04.svg');
  });

  it('names renamed non-image photo files left out of a photos-only archive', () => {
    const manifest = {
      photos: [
        makeManifestEntry({ id: 'valid', archivePath: 'photos/Rabbit/AB12/01-cover.png' }),
        makeManifestEntry({
          id: 'pdf-as-jpg',
          mimeType: 'image/jpeg',
          originalFileName: 'renamed-pdf.jpg',
          archivePath: 'photos/Rabbit/AB12/02-photo-renamed-pdf.jpg',
        }),
        makeManifestEntry({
          id: 'plain-text',
          mimeType: 'text/plain',
          originalFileName: 'notes.txt',
          archivePath: 'photos/Rabbit/AB12/03-photo-notes.txt',
        }),
      ],
    };
    const zipBytes = zipSync({
      'photos/manifest.json': strToU8(JSON.stringify(manifest)),
      'photos/Rabbit/AB12/01-cover.png': PNG_BYTES,
      'photos/Rabbit/AB12/02-photo-renamed-pdf.jpg': strToU8('%PDF-1.4\n%%EOF\n'),
      'photos/Rabbit/AB12/03-photo-notes.txt': strToU8('just a plain text note\n'),
    });

    const parsed = parseBackupArchiveInput(zipBytes, 'photos-only.zip', makeSettings());
    expect(parsed.kind).toBe('photos_only');
    if (parsed.kind !== 'photos_only') return;
    expect(parsed.photos.map((photo) => photo.id)).toEqual(['valid']);
    expect(parsed.readWarnings).toHaveLength(1);
    expect(parsed.readWarnings?.[0]).toContain('2 photo file(s) named in "photos-only.zip"');
    expect(parsed.readWarnings?.[0]).toContain('02-photo-renamed-pdf.jpg');
    expect(parsed.readWarnings?.[0]).toContain('03-photo-notes.txt');
  });
});

describe('backupArchive — merging a photos-only archive onto the local herd', () => {
  it('matches by tattoo, then by name, and skips a photo no animal owns', () => {
    const local = makeEmptySnapshot({
      animals: [
        makeAnimal('ani-1', { tattoo: 'AB12', name: 'Clover' }),
        makeAnimal('ani-2', { tattoo: 'CD34', name: 'Maple' }),
      ],
    });
    const incoming = [
      makePhoto({ id: 'by-tattoo', animalId: 'from-another-device' }),
      makePhoto({ id: 'by-name', animalId: 'also-unknown' }),
      makePhoto({ id: 'stranger', animalId: 'nobody-here' }),
    ];
    const manifest = [
      makeManifestEntry({ id: 'by-tattoo', animalTattoo: 'ab12' }),
      makeManifestEntry({ id: 'by-name', animalName: ' maple ' }),
    ];

    const merged = mergePhotosOnlyIntoSnapshot(local, incoming, manifest);
    expect(merged.photosAdded).toBe(2);
    expect(merged.photosUpdated).toBe(0);
    expect(merged.unmatchedSkipped).toBe(1);
    expect(
      merged.nextSnapshot.animalPhotos?.map((photo) => [photo.id, photo.animalId])
    ).toEqual([
      ['by-tattoo', 'ani-1'],
      ['by-name', 'ani-2'],
    ]);
    expect(merged.nextSnapshot.animalPhotos?.map((photo) => photo.species)).toEqual([
      'Rabbit',
      'Rabbit',
    ]);
    // One photo each, so each animal ends up with exactly one primary.
    expect(merged.nextSnapshot.animalPhotos?.map((photo) => photo.isPrimary)).toEqual([
      true,
      true,
    ]);
  });

  it('fills a missing blob, keeps the newer edit and never leaves two primaries', () => {
    const local = makeEmptySnapshot({
      animals: [makeAnimal('ani-1')],
      animalPhotos: [
        makePhoto({
          id: 'no-blob',
          animalId: 'ani-1',
          dataUrl: '',
          thumbnailDataUrl: '',
          sortOrder: 1,
          updatedAt: '2025-12-01T00:00:00.000Z',
        }),
        makePhoto({
          id: 'with-blob',
          animalId: 'ani-1',
          isPrimary: true,
          sortOrder: 2,
          caption: 'Old caption',
          updatedAt: '2026-01-01T00:00:00.000Z',
        }),
      ],
    });
    const incoming = [
      makePhoto({ id: 'no-blob', animalId: 'ani-1', sortOrder: 1 }),
      makePhoto({
        id: 'with-blob',
        animalId: 'ani-1',
        isPrimary: true,
        sortOrder: 2,
        caption: 'Newer caption',
        updatedAt: '2026-06-01T00:00:00.000Z',
      }),
      makePhoto({ id: 'brand-new', animalId: 'ani-1', isPrimary: true, sortOrder: 3 }),
    ];

    const merged = mergePhotosOnlyIntoSnapshot(local, incoming);
    expect(merged.photosAdded).toBe(1);
    expect(merged.photosUpdated).toBe(2);
    expect(merged.unmatchedSkipped).toBe(0);

    const byId = new Map((merged.nextSnapshot.animalPhotos ?? []).map((photo) => [photo.id, photo]));
    expect(byId.get('no-blob')?.dataUrl.startsWith('data:image/png;base64,')).toBe(true);
    expect(byId.get('with-blob')?.caption).toBe('Newer caption');
    // 'with-blob' (sortOrder 2) is the first primary in sort order, so the other two lose it.
    expect(byId.get('with-blob')?.isPrimary).toBe(true);
    expect(byId.get('brand-new')?.isPrimary).toBe(false);
    expect(byId.get('no-blob')?.isPrimary).toBe(false);
  });

  it('keeps the local blob when a newer incoming row carries no image data', () => {
    const local = makeEmptySnapshot({
      animals: [makeAnimal('ani-1')],
      animalPhotos: [
        makePhoto({
          id: 'kept-blob',
          animalId: 'ani-1',
          caption: 'Old caption',
          updatedAt: '2026-01-01T00:00:00.000Z',
        }),
      ],
    });
    const incoming = [
      makePhoto({
        id: 'kept-blob',
        animalId: 'ani-1',
        caption: 'Edited elsewhere',
        dataUrl: '',
        thumbnailDataUrl: '',
        updatedAt: '2026-06-01T00:00:00.000Z',
      }),
    ];

    const merged = mergePhotosOnlyIntoSnapshot(local, incoming);
    expect(merged.photosUpdated).toBe(1);
    const kept = (merged.nextSnapshot.animalPhotos ?? []).find((photo) => photo.id === 'kept-blob');
    expect(kept?.caption).toBe('Edited elsewhere');
    expect(kept?.dataUrl).toBe(PNG_DATA_URL);
  });

  it('promotes the first photo when an animal has none marked primary', () => {
    const local = makeEmptySnapshot({
      animals: [makeAnimal('ani-1')],
      animalPhotos: [
        makePhoto({ id: 'first', animalId: 'ani-1', sortOrder: 5, isPrimary: false }),
        makePhoto({ id: 'second', animalId: 'ani-1', sortOrder: 6, isPrimary: false }),
      ],
    });

    const merged = mergePhotosOnlyIntoSnapshot(local, []);
    const photos = merged.nextSnapshot.animalPhotos ?? [];
    expect(photos.map((photo) => [photo.id, photo.isPrimary])).toEqual([
      ['first', true],
      ['second', false],
    ]);
  });

  it('falls back to the thumbnail when a photo full payload cannot be decoded, instead of dropping it', () => {
    const snapshot = makeEmptySnapshot({
      animals: [makeAnimal('ani-1')],
      animalPhotos: [
        makePhoto({ dataUrl: 'data:image/png;base64', thumbnailDataUrl: PNG_DATA_URL }),
      ],
    });

    const archive = buildPhotosOnlyZipArchive(snapshot);
    expect(archive.photoCount).toBe(1);
    expect(archive.skippedPhotoCount).toBe(0);

    const files = unzipSync(archive.bytes);
    const manifest = JSON.parse(strFromU8(files['photos/manifest.json'])) as {
      photos: BackupPhotoManifestEntry[];
    };
    expect(manifest.photos).toHaveLength(1);
    const written = files[manifest.photos[0].archivePath];
    expect(Buffer.from(written)).toEqual(Buffer.from(PNG_BYTES));
  });

  it('counts a photo with neither a decodable payload nor a thumbnail and names it in README.txt', () => {
    const snapshot = makeEmptySnapshot({
      animals: [makeAnimal('ani-1')],
      animalPhotos: [
        makePhoto({ dataUrl: 'data:image/png;base64', thumbnailDataUrl: '' }),
      ],
    });

    const archive = buildPhotosOnlyZipArchive(snapshot);
    expect(archive.photoCount).toBe(0);
    expect(archive.skippedPhotoCount).toBe(1);

    const files = unzipSync(archive.bytes);
    const manifest = JSON.parse(strFromU8(files['photos/manifest.json'])) as {
      photos: BackupPhotoManifestEntry[];
    };
    expect(manifest.photos).toHaveLength(0);
    expect(strFromU8(files['README.txt'])).toContain(
      'Skipped: 1 unreadable photo(s). Add them again.'
    );
  });

  it('reports zero skipped photos for a healthy archive and streams the same count', async () => {
    const snapshot = makeEmptySnapshot({
      animals: [makeAnimal('ani-1')],
      animalPhotos: [makePhoto()],
    });

    expect(buildPhotosOnlyZipArchive(snapshot).skippedPhotoCount).toBe(0);

    const chunks: Uint8Array[] = [];
    const summary = await streamPhotosOnlyZipArchive(snapshot, (chunk) => {
      chunks.push(chunk);
    });
    expect(summary.photoCount).toBe(1);
    expect(summary.skippedPhotoCount).toBe(0);
  });

  it('leaves the local herd untouched when an archive carries no photos', () => {
    const local: WorkspaceSnapshot = makeEmptySnapshot({
      animals: [makeAnimal('ani-1')],
      animalPhotos: [makePhoto({ id: 'kept' })],
    });

    const merged = mergePhotosOnlyIntoSnapshot(local, []);
    expect(merged.photosAdded).toBe(0);
    expect(merged.photosUpdated).toBe(0);
    expect(merged.unmatchedSkipped).toBe(0);
    expect(merged.nextSnapshot.animalPhotos?.map((photo) => photo.id)).toEqual(['kept']);
    expect(merged.nextSnapshot.animals).toBe(local.animals);
  });

describe('backupArchive — streamed zip writer memory', () => {
  it('keeps a streamed entry\'s size and CRC intact (no whole-entry buffer)', async () => {
    // A photo large enough to exercise the streaming path; the writer must not
    // allocate a second contiguous copy of the whole entry.
    const big = new Uint8Array(256 * 1024);
    for (let i = 0; i < big.length; i++) big[i] = i & 0xff;
    const photo = makePhoto();
    const snapshot = makeEmptySnapshot({
      animals: [makeAnimal('ani-1')],
      animalPhotos: [{ ...photo, dataUrl: `data:image/png;base64,${Buffer.from(big).toString('base64')}` }],
    });

    const collected = await collectStream((onChunk) =>
      streamCompleteBackupZipArchive(snapshot, onChunk)
    );

    // unzipSync validates CRC and sizes; if either drifted it throws.
    const entries = unzipSync(collected.bytes);
    const photoEntry = Object.keys(entries).find((k) => k.startsWith('photos/'));
    expect(photoEntry).toBeDefined();
    if (!photoEntry) return;
    // The stored (compressed) entry decodes back to the original bytes.
    expect(entries[photoEntry].byteLength).toBe(big.length);
    expect(Array.from(entries[photoEntry])).toEqual(Array.from(big));
  });
});

});
