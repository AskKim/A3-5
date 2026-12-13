/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Packs the whole workspace, photos included, into one zip or JSON file, and unpacks it again.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Pure TypeScript Image-Inclusive Archive Packager & Restorer (.ZIP + .JSON).
 *
 * CROSS-PLATFORM MIGRATION GUARDRAIL:
 * 100% pure TypeScript + `fflate` Uint8Array zip/unzip with ZERO browser DOM
 * (`window`, `document`, `<canvas>`) dependencies so full-workspace and photo-folder
 * portability archives run identically on Web PWA and React Native / Expo.
 */

import {
  strFromU8,
  strToU8,
  Zip,
  ZipDeflate,
  ZipPassThrough,
  zipSync,
  Zippable,
} from 'fflate';
import { generateSpeciesBinderHtml } from './binder';
import { exportAnimalsCsv } from './csvExport';
import {
  base64ToBytesPure,
  binaryToDataUrl,
  bytesToBase64Pure,
  dataUrlToBinary,
} from '@engine/binaryEncoding';

export { base64ToBytesPure, binaryToDataUrl, bytesToBase64Pure, dataUrlToBinary };
import {
  isSvgImageInput,
  MAX_JSON_BACKUP_BYTES,
  MAX_ZIP_ARCHIVE_BYTES,
  safeUnzipArchive,
  sanitizePlainText,
  sanitizeSafeRasterImageDataUrl,
  sanitizeSingleLineText,
  validateUploadFileSize,
} from './inputSanitization';
import {
  Animal,
  AnimalPhoto,
  WorkspaceSnapshot,
  WorkspaceSettings,
  generateUuid,
  isSameSpecies,
  nowIsoUtc,
} from './models';
import {
  exportWorkspaceBackupJson,
  generateWorkspaceBackupJsonChunks,
  parseWorkspaceBackupJsonWithStamp,
  SpeciesBackupReason,
} from './syncAndExports';

/** Photo manifest row inside a backup archive. */
export interface BackupPhotoManifestEntry {
  id: string;
  species: string;
  animalId: string;
  animalName: string;
  animalTattoo: string;
  isPrimary: boolean;
  sortOrder: number;
  caption: string;
  originalFileName: string;
  mimeType: string;
  width: number;
  height: number;
  originalBytes: number;
  storedBytes: number;
  archivePath: string;
  thumbnailDataUrl: string;
  createdAt: string;
  updatedAt: string;
}

/** Built archive plus the counts it wrote. */
export interface BackupArchiveBuildResult {
  bytes: Uint8Array;
  photoCount: number;
  animalCount: number;
  binderCount: number;
  totalImageBinaryBytes: number;
  /** Photos that could not be read even as a thumbnail, so the caller can name them. */
  skippedPhotoCount: number;
}

/** Summary of a streamed ZIP archive. */
export interface StreamingZipArchiveSummary {
  totalZipBytes: number;
  photoCount: number;
  animalCount: number;
  binderCount: number;
  totalImageBinaryBytes: number;
  /** Photos that could not be read even as a thumbnail, so the caller can name them. */
  skippedPhotoCount: number;
}

/** Decoded backup archive: snapshot, photos and format. */
export type ParsedBackupArchive =
  | {
      kind: 'full_snapshot';
      snapshot: WorkspaceSnapshot;
      photosReconstructed: number;
      sourceFormat: 'json' | 'zip';
      /** The schema the file declared, so the pre-restore screen can name the file, not this build. */
      declaredSchemaVersion: number | null;
      /** What the file held that could not be read as written, for the same toast the JSON door uses. */
      readWarnings?: string[];
    }
  | {
      kind: 'photos_only';
      photos: AnimalPhoto[];
      manifestEntries: BackupPhotoManifestEntry[];
      sourceFormat: 'zip';
      /** A photos-only archive carries no schema stamp. */
      declaredSchemaVersion: null;
    };

// Base64 & data-URL binary helpers are imported and re-exported from `./binaryEncoding`.

function extensionForMime(mimeType: string, fallbackName?: string): string {
  const m = (mimeType || '').toLowerCase();
  if (m === 'image/webp') return 'webp';
  if (m === 'image/jpeg' || m === 'image/jpg') return 'jpg';
  if (m === 'image/png') return 'png';
  if (m === 'image/avif') return 'avif';
  if (m === 'image/gif') return 'gif';
  if (fallbackName) {
    const dot = fallbackName.lastIndexOf('.');
    if (dot !== -1 && dot < fallbackName.length - 1) {
      const ext = fallbackName
        .slice(dot + 1)
        .toLowerCase()
        .replace(/[^a-z0-9]/g, '');
      if (ext) return ext;
    }
  }
  return 'webp';
}

function sanitizePathSegment(raw: string, fallback: string): string {
  const cleaned = (raw || '')
    .trim()
    .replace(/[<>:"/\\|?*\x00-\x1f]+/g, '-')
    .replace(/\s+/g, '-')
    .replace(/-+/g, '-')
    .replace(/^-|-$/g, '')
    .slice(0, 48);
  return cleaned || fallback;
}


/** Picks and orders the photos an archive carries, with the animals that name their folders. */
function selectArchivePhotos(snapshot: WorkspaceSnapshot, filterSpecies?: string) {
  const animals = filterSpecies
    ? snapshot.animals.filter((a) => isSameSpecies(a.species, filterSpecies))
    : snapshot.animals;
  const animalById = new Map(animals.map((a) => [a.id, a]));

  const photos = (snapshot.animalPhotos ?? [])
    .filter((p) =>
      filterSpecies
        ? isSameSpecies(p.species, filterSpecies) || animalById.has(p.animalId)
        : true
    )
    .sort((a, b) => {
      if (a.species !== b.species) return a.species.localeCompare(b.species);
      if (a.animalId !== b.animalId) return a.animalId.localeCompare(b.animalId);
      if (a.isPrimary !== b.isPrimary) return a.isPrimary ? -1 : 1;
      return a.sortOrder - b.sortOrder;
    });

  return { photos, animalById };
}

/** The archive path and manifest row for one decoded photo; both builders share this layout. */
function archivePhotoPlacement(
  photo: AnimalPhoto,
  animal: Animal | undefined,
  decoded: NonNullable<ReturnType<typeof dataUrlToBinary>>,
  countPerAnimal: Map<string, number>,
  usedPaths: Set<string>
): { archivePath: string; manifestEntry: BackupPhotoManifestEntry } {
  const speciesFolder = sanitizePathSegment(
    animal?.species || photo.species || 'Livestock',
    'Livestock'
  );
  const animalFolderRaw = animal
    ? [animal.tattoo, animal.name].filter(Boolean).join('_') || animal.id.slice(0, 8)
    : `animal-${photo.animalId.slice(0, 8)}`;
  const animalFolder = sanitizePathSegment(animalFolderRaw, photo.animalId.slice(0, 8));

  const idx = (countPerAnimal.get(photo.animalId) || 0) + 1;
  countPerAnimal.set(photo.animalId, idx);
  const numPrefix = String(idx).padStart(2, '0');
  const roleTag = photo.isPrimary ? 'cover' : 'photo';

  const origBaseRaw = (photo.originalFileName || '').replace(/\.[^.]+$/, '');
  const origBase = origBaseRaw ? `-${sanitizePathSegment(origBaseRaw, 'img')}` : '';
  const ext = extensionForMime(decoded.mimeType, photo.originalFileName);

  let archivePath = `photos/${speciesFolder}/${animalFolder}/${numPrefix}-${roleTag}${origBase}.${ext}`;
  let collision = 2;
  while (usedPaths.has(archivePath)) {
    archivePath = `photos/${speciesFolder}/${animalFolder}/${numPrefix}-${roleTag}${origBase}-${collision}.${ext}`;
    collision++;
  }
  usedPaths.add(archivePath);

  const manifestEntry: BackupPhotoManifestEntry = {
    id: photo.id,
    species: animal?.species || photo.species,
    animalId: photo.animalId,
    animalName: animal?.name || '',
    animalTattoo: animal?.tattoo || '',
    isPrimary: photo.isPrimary,
    sortOrder: photo.sortOrder,
    caption: photo.caption,
    originalFileName: photo.originalFileName || `${numPrefix}-${roleTag}.${ext}`,
    mimeType: decoded.mimeType,
    width: photo.width,
    height: photo.height,
    originalBytes: photo.originalBytes,
    storedBytes: decoded.bytes.byteLength,
    archivePath,
    thumbnailDataUrl: photo.thumbnailDataUrl || '',
    createdAt: photo.createdAt,
    updatedAt: photo.updatedAt,
  };

  return { archivePath, manifestEntry };
}

/**
 * Decodes the best image bytes an archive can carry for one photo: its full payload when that
 * reads, otherwise its thumbnail. A photo with neither is skipped and counted, never dropped
 * silently — a backup that quietly omits an image still looks complete to the keeper.
 */
function decodeArchivePhotoPayload(
  photo: AnimalPhoto
): { decoded: { mimeType: string; bytes: Uint8Array }; usedThumbnail: boolean } | null {
  const full = dataUrlToBinary(photo.dataUrl, photo.mimeType);
  if (full && full.bytes.byteLength > 0) return { decoded: full, usedThumbnail: false };
  const thumbnail = dataUrlToBinary(photo.thumbnailDataUrl, photo.mimeType);
  if (thumbnail && thumbnail.bytes.byteLength > 0) {
    return { decoded: thumbnail, usedThumbnail: true };
  }
  return null;
}

function buildArchivePhotoEntries(
  snapshot: WorkspaceSnapshot,
  filterSpecies?: string
): {
  zipFiles: Zippable;
  manifest: BackupPhotoManifestEntry[];
  animalCount: number;
  totalImageBinaryBytes: number;
  skippedPhotoCount: number;
} {
  const { photos, animalById } = selectArchivePhotos(snapshot, filterSpecies);

  const zipFiles: Zippable = {};
  const manifest: BackupPhotoManifestEntry[] = [];
  const usedPaths = new Set<string>();
  const countPerAnimal = new Map<string, number>();
  const uniqueAnimalsWithPhotos = new Set<string>();
  let totalImageBinaryBytes = 0;
  let skippedPhotoCount = 0;

  for (const photo of photos) {
    const payload = decodeArchivePhotoPayload(photo);
    if (!payload) {
      skippedPhotoCount += 1;
      continue;
    }
    const { decoded } = payload;

    const animal = animalById.get(photo.animalId);
    const { archivePath, manifestEntry } = archivePhotoPlacement(
      photo,
      animal,
      decoded,
      countPerAnimal,
      usedPaths
    );

    // Store images uncompressed (level 0) inside the ZIP — WebP/JPEG are already compressed
    zipFiles[archivePath] = [decoded.bytes, { level: 0 }];
    totalImageBinaryBytes += decoded.bytes.byteLength;
    uniqueAnimalsWithPhotos.add(photo.animalId);

    manifest.push(manifestEntry);
  }

  return {
    zipFiles,
    manifest,
    animalCount: uniqueAnimalsWithPhotos.size,
    totalImageBinaryBytes,
    skippedPhotoCount,
  };
}

/**
 * Builds a browsable, self-contained **Photos-Only `.ZIP`** archive containing organized
 * real image files (`photos/<Species>/<Tattoo_Name>/01-cover.webp`) + `photos/manifest.json`.
 */
export function buildPhotosOnlyZipArchive(
  snapshot: WorkspaceSnapshot,
  filterSpecies?: string
): BackupArchiveBuildResult {
  const { zipFiles, manifest, animalCount, totalImageBinaryBytes, skippedPhotoCount } =
    buildArchivePhotoEntries(snapshot, filterSpecies);

  const manifestPayload = {
    format: 'pedigree-photos-archive-v1',
    package: 'Pedigree',
    exportedAtIsoUtc: nowIsoUtc(),
    filterSpecies: filterSpecies || null,
    photoCount: manifest.length,
    photos: manifest,
  };

  zipFiles['photos/manifest.json'] = [
    strToU8(JSON.stringify(manifestPayload, null, 2)),
    { level: 6 },
  ];
  zipFiles['README.txt'] = [
    strToU8(
      [
        'The Free Pedigree Project — Portable Animal Photos Archive',
        `Exported: ${nowIsoUtc()}`,
        `Photos Included: ${manifest.length} across ${animalCount} animal(s)`,
        ...(skippedPhotoCount > 0
          ? [
              `Skipped: ${skippedPhotoCount} photo(s) whose image data could not be read.`,
            ]
          : []),
        '',
        'Folders inside photos/ hold standard viewable image files (.webp / .jpg / .png).',
        'Use "Merge Backup (.JSON / .ZIP)" in Workspace Settings -> Open Data Portability & Backups',
        'to merge these photos back onto matching animals on any device.',
      ].join('\n')
    ),
    { level: 6 },
  ];

  return {
    bytes: zipSync(zipFiles),
    photoCount: manifest.length,
    animalCount,
    binderCount: 0,
    totalImageBinaryBytes,
    skippedPhotoCount,
  };
}

/**
 * Builds a **Complete Workspace Archive + Photos (`.ZIP`)** containing:
 * - `pedigree-backup.json`: Full tabular database (settings, species, animals, cages, breedings, tasks, care logs, shows)
 * - `photos/manifest.json`: Full photo metadata + lightweight thumbnails
 * - `photos/<Species>/<Tattoo_Name>/...`: Every stored image as a real viewable binary file
 *
 * Avoids base64 bloat inside the ZIP while allowing 1-click full restore or merge.
 */
export function buildCompleteBackupZipFiles(
  snapshot: WorkspaceSnapshot,
  filterSpecies?: string,
  extraMeta?: {
    backupScope?: 'workspace' | 'species';
    backupReason?: SpeciesBackupReason;
    targetSpecies?: string;
    /** False when the binder module is switched off, so the archive does not promise one. */
    includeBinders?: boolean;
  }
): {
  zipFiles: Zippable;
  photoCount: number;
  animalCount: number;
  binderCount: number;
  totalImageBinaryBytes: number;
  skippedPhotoCount: number;
} {
  const { zipFiles, manifest, totalImageBinaryBytes, skippedPhotoCount } =
    buildArchivePhotoEntries(snapshot, filterSpecies);

  const scopedSnapshot: WorkspaceSnapshot = filterSpecies
    ? {
        settings: snapshot.settings,
        speciesProfiles: snapshot.speciesProfiles.filter((sp) =>
          isSameSpecies(sp.name, filterSpecies)
        ),
        animals: snapshot.animals.filter((a) => isSameSpecies(a.species, filterSpecies)),
        animalPhotos: [],
        cages: snapshot.cages.filter((c) => isSameSpecies(c.species, filterSpecies)),
        breedings: snapshot.breedings.filter((b) => isSameSpecies(b.species, filterSpecies)),
        tasks: snapshot.tasks.filter((t) => isSameSpecies(t.species, filterSpecies)),
        careLogs: snapshot.careLogs.filter((l) => isSameSpecies(l.species, filterSpecies)),
        shows: snapshot.shows.filter((s) => isSameSpecies(s.species, filterSpecies)),
        feedBatches: (snapshot.feedBatches ?? []).filter((f) => isSameSpecies(f.species, filterSpecies)),
        feedAllocations: (snapshot.feedAllocations ?? []).filter((a) =>
          isSameSpecies(a.species, filterSpecies)
        ),
        ledgerEntries: (snapshot.ledgerEntries ?? []).filter((e) =>
          isSameSpecies(e.species, filterSpecies)
        ),
        processingLogs: (snapshot.processingLogs ?? []).filter((p) =>
          isSameSpecies(p.species, filterSpecies)
        ),
        youthProjectBooks: (snapshot.youthProjectBooks ?? []).filter((y) =>
          isSameSpecies(y.species, filterSpecies)
        ),
        clientContacts: (snapshot.clientContacts ?? []).filter((c) =>
          isSameSpecies(c.species, filterSpecies)
        ),
        waitlistEntries: (snapshot.waitlistEntries ?? []).filter((w) =>
          isSameSpecies(w.species, filterSpecies)
        ),
        animalReservations: (snapshot.animalReservations ?? []).filter((r) =>
          isSameSpecies(r.species, filterSpecies)
        ),
        woolHarvests: (snapshot.woolHarvests ?? []).filter((w) =>
          isSameSpecies(w.species, filterSpecies)
        ),
        mileageLogs: (snapshot.mileageLogs ?? []).filter((m) =>
          isSameSpecies(m.species, filterSpecies)
        ),
        journalEntries: (snapshot.journalEntries ?? []).filter((j) =>
          isSameSpecies(j.species, filterSpecies)
        ),
        judgeClubs: (snapshot.judgeClubs ?? []).filter((c) =>
          isSameSpecies(c.species, filterSpecies)
        ),
        judgeAssignments: (snapshot.judgeAssignments ?? []).filter((a) =>
          isSameSpecies(a.species, filterSpecies)
        ),
        judgeExpenses: (snapshot.judgeExpenses ?? []).filter((e) =>
          isSameSpecies(e.species, filterSpecies)
        ),
      }
    : {
        ...snapshot,
        animalPhotos: [],
      };

  // `includeBinders` is a choice for this archive, not part of the backup's own metadata.
  const { includeBinders = true, ...backupMeta } = extraMeta ?? {};
  const resolvedMeta = extraMeta
    ? backupMeta
    : filterSpecies
    ? {
        backupScope: 'species' as const,
        backupReason: 'manual' as SpeciesBackupReason,
        targetSpecies: filterSpecies,
      }
    : undefined;

  const mainJsonText = exportWorkspaceBackupJson(scopedSnapshot, resolvedMeta);
  zipFiles['pedigree-backup.json'] = [strToU8(mainJsonText), { level: 6 }];

  // The same records in a spreadsheet anyone can open without this app or a restore step.
  zipFiles['records/animals.csv'] = [
    strToU8(
      exportAnimalsCsv(
        scopedSnapshot.animals,
        scopedSnapshot.speciesProfiles,
        scopedSnapshot.settings,
        filterSpecies,
        snapshot.animalPhotos ?? []
      )
    ),
    { level: 6 },
  ];

  // Always auto-include human-readable Printable Binder (.HTM) per species
  // with ALL records (including archived/sold/deceased), photos, and all dossier sections.
  const targetSpeciesNames: string[] = [];
  const seenSpecies = new Set<string>();
  const registerTargetSpecies = (rawName: string | undefined) => {
    const clean = (rawName || '').trim();
    if (!clean) return;
    const key = clean.toLowerCase();
    if (seenSpecies.has(key)) return;
    seenSpecies.add(key);
    targetSpeciesNames.push(clean);
  };

  if (filterSpecies) {
    const matched = snapshot.speciesProfiles.find((sp) => isSameSpecies(sp.name, filterSpecies));
    registerTargetSpecies(matched?.name || filterSpecies);
  } else {
    for (const sp of snapshot.speciesProfiles) {
      registerTargetSpecies(sp.name);
    }
    for (const a of snapshot.animals) {
      registerTargetSpecies(a.species);
    }
  }

  let binderCount = 0;
  const usedBinderPaths = new Set<string>();
  for (const spName of includeBinders ? targetSpeciesNames : []) {
    const spSlug = sanitizePathSegment(spName.toLowerCase(), 'species');
    let binderPath = `binder/${spSlug}-binder.htm`;
    let suffix = 2;
    while (usedBinderPaths.has(binderPath)) {
      binderPath = `binder/${spSlug}-${suffix}-binder.htm`;
      suffix++;
    }
    usedBinderPaths.add(binderPath);

    const binderHtml = generateSpeciesBinderHtml(snapshot, spName, {
      colorMode: 'color',
      includeArchived: true,
      includePhotos: true,
      includeCoverAndSignature: true,
      includeSpeciesOverview: true,
      includeHealthAndLitters: true,
      includeShowsAndKinship: true,
    });
    zipFiles[binderPath] = [strToU8(binderHtml), { level: 6 }];
    binderCount++;
  }

  const manifestPayload = {
    format: 'pedigree-photos-archive-v1',
    package: 'Pedigree',
    exportedAtIsoUtc: nowIsoUtc(),
    filterSpecies: filterSpecies || null,
    photoCount: manifest.length,
    photos: manifest,
  };
  zipFiles['photos/manifest.json'] = [
    strToU8(JSON.stringify(manifestPayload, null, 2)),
    { level: 6 },
  ];

  zipFiles['README.txt'] = [
    strToU8(
      [
        'The Free Pedigree Project — Complete Portable Backup Archive (.ZIP)',
        `Workspace: ${snapshot.settings.workspaceName}`,
        `Exported: ${nowIsoUtc()}`,
        `Animals: ${scopedSnapshot.animals.length}`,
        `Photos: ${manifest.length}`,
        `Printable Binders: ${binderCount}`,
        ...(skippedPhotoCount > 0
          ? [`Skipped: ${skippedPhotoCount} photo(s) whose image data could not be read.`]
          : []),
        '',
        'Contents:',
        '- pedigree-backup.json: Complete herd, lineage, breeding, chore, care log, and species memo pad database.',
        '- records/animals.csv: The herd roster as a spreadsheet (UTF-8 CSV), readable without this app.',
        ...(binderCount > 0
          ? [
              '- binder/*.htm: Complete human-readable Printable Binder per species (pedigrees, health, litters, shows, kinship, photos, and signature page).',
            ]
          : []),
        '- photos/: Standard viewable image files organized by species and animal.',
        '- photos/manifest.json: Index linking every image file to its animal UUID, tattoo, cover flag, and caption.',
        '',
        'To restore or merge everything back into The Free Pedigree Project on any phone or PC:',
        'Open Settings -> Open Data Portability & Backups -> Restore or Merge (.JSON / .ZIP).',
      ].join('\n')
    ),
    { level: 6 },
  ];

  return {
    zipFiles,
    photoCount: manifest.length,
    animalCount: scopedSnapshot.animals.length,
    binderCount,
    totalImageBinaryBytes,
    skippedPhotoCount,
  };
}

/** Builds the complete backup ZIP archive. */
export function buildCompleteBackupZipArchive(
  snapshot: WorkspaceSnapshot,
  filterSpecies?: string,
  extraMeta?: {
    backupScope?: 'workspace' | 'species';
    backupReason?: SpeciesBackupReason;
    targetSpecies?: string;
    includeBinders?: boolean;
  }
): BackupArchiveBuildResult {
  const { zipFiles, photoCount, animalCount, binderCount, totalImageBinaryBytes, skippedPhotoCount } =
    buildCompleteBackupZipFiles(snapshot, filterSpecies, extraMeta);

  return {
    bytes: zipSync(zipFiles),
    photoCount,
    animalCount,
    binderCount,
    totalImageBinaryBytes,
    skippedPhotoCount,
  };
}

const ZIP_TEXT_SLICE_CHARS = 64 * 1024;

function sliceUtf16Safe(
  text: string,
  start: number,
  maxChars: number
): { slice: string; nextOffset: number } {
  let end = Math.min(text.length, start + maxChars);
  if (end < text.length && end > start) {
    const lastCode = text.charCodeAt(end - 1);
    if (lastCode >= 0xd800 && lastCode <= 0xdbff) {
      end = Math.min(text.length, end + 1);
    }
  }
  return { slice: text.slice(start, end), nextOffset: end };
}

async function pushTextToZipDeflate(
  zip: Zip,
  entryPath: string,
  text: string,
  flushChunks: () => Promise<void>
): Promise<void> {
  const def = new ZipDeflate(entryPath, { level: 6 });
  zip.add(def);
  if (text.length <= ZIP_TEXT_SLICE_CHARS) {
    def.push(strToU8(text), true);
    await flushChunks();
    return;
  }
  let offset = 0;
  while (offset < text.length) {
    const { slice, nextOffset } = sliceUtf16Safe(text, offset, ZIP_TEXT_SLICE_CHARS);
    const isFinal = nextOffset >= text.length;
    def.push(strToU8(slice), isFinal);
    await flushChunks();
    offset = nextOffset;
  }
}

async function pushJsonGeneratorToZipDeflate(
  zip: Zip,
  entryPath: string,
  chunks: Generator<string, void, unknown>,
  flushChunks: () => Promise<void>
): Promise<void> {
  const def = new ZipDeflate(entryPath, { level: 6 });
  zip.add(def);
  let curr = chunks.next();
  if (curr.done) {
    def.push(new Uint8Array(0), true);
    await flushChunks();
    return;
  }
  while (!curr.done) {
    const next = chunks.next();
    const isFinal = Boolean(next.done);
    def.push(strToU8(curr.value), isFinal);
    await flushChunks();
    curr = next;
  }
}

async function pushPhotoManifestToZipDeflate(
  zip: Zip,
  manifest: BackupPhotoManifestEntry[],
  filterSpecies: string | undefined,
  flushChunks: () => Promise<void>
): Promise<void> {
  const def = new ZipDeflate('photos/manifest.json', { level: 6 });
  zip.add(def);

  const headerObj = {
    format: 'pedigree-photos-archive-v1',
    package: 'Pedigree',
    exportedAtIsoUtc: nowIsoUtc(),
    filterSpecies: filterSpecies || null,
    photoCount: manifest.length,
  };
  const headerJson = JSON.stringify(headerObj, null, 2);
  let buffer = headerJson.slice(0, -1).trimEnd() + ',\n';

  if (manifest.length === 0) {
    buffer += '  "photos": []\n}';
    def.push(strToU8(buffer), true);
    await flushChunks();
    return;
  }

  buffer += '  "photos": [\n';
  for (let i = 0; i < manifest.length; i++) {
    const itemJson = JSON.stringify(manifest[i], null, 2);
    buffer += `    ${itemJson.replace(/\n/g, '\n    ')}`;
    buffer += i < manifest.length - 1 ? ',\n' : '\n';
    if (buffer.length >= ZIP_TEXT_SLICE_CHARS) {
      def.push(strToU8(buffer), false);
      await flushChunks();
      buffer = '';
    }
  }
  buffer += '  ]\n}';
  def.push(strToU8(buffer), true);
  await flushChunks();
}

async function streamArchivePhotoEntries(
  zip: Zip,
  snapshot: WorkspaceSnapshot,
  filterSpecies: string | undefined,
  flushChunks: () => Promise<void>
): Promise<{
  manifest: BackupPhotoManifestEntry[];
  animalCount: number;
  totalImageBinaryBytes: number;
  skippedPhotoCount: number;
}> {
  const { photos, animalById } = selectArchivePhotos(snapshot, filterSpecies);

  const manifest: BackupPhotoManifestEntry[] = [];
  const usedPaths = new Set<string>();
  const countPerAnimal = new Map<string, number>();
  const uniqueAnimalsWithPhotos = new Set<string>();
  let totalImageBinaryBytes = 0;
  let skippedPhotoCount = 0;

  for (const photo of photos) {
    const payload = decodeArchivePhotoPayload(photo);
    if (!payload) {
      skippedPhotoCount += 1;
      continue;
    }
    const { decoded } = payload;

    const animal = animalById.get(photo.animalId);
    const { archivePath, manifestEntry } = archivePhotoPlacement(
      photo,
      animal,
      decoded,
      countPerAnimal,
      usedPaths
    );

    const storedBytesLen = decoded.bytes.byteLength;
    const pass = new ZipPassThrough(archivePath);
    zip.add(pass);
    pass.push(decoded.bytes, true);
    await flushChunks();

    totalImageBinaryBytes += storedBytesLen;
    uniqueAnimalsWithPhotos.add(photo.animalId);

    manifest.push(manifestEntry);
  }

  return {
    manifest,
    animalCount: uniqueAnimalsWithPhotos.size,
    totalImageBinaryBytes,
    skippedPhotoCount,
  };
}

function createStreamingZipDriver(onChunk: (chunk: Uint8Array) => Promise<void> | void) {
  const pendingChunks: Uint8Array[] = [];
  let streamError: Error | null = null;
  let totalZipBytes = 0;

  const zip = new Zip((err, chunk) => {
    if (err) {
      streamError = err instanceof Error ? err : new Error(String(err));
      return;
    }
    if (chunk && chunk.byteLength > 0) {
      pendingChunks.push(chunk);
    }
  });

  const flushChunks = async (): Promise<void> => {
    if (streamError) {
      throw streamError;
    }
    while (pendingChunks.length > 0) {
      const batch = pendingChunks.splice(0, pendingChunks.length);
      for (const chunk of batch) {
        totalZipBytes += chunk.byteLength;
        await onChunk(chunk);
      }
    }
    if (streamError) {
      throw streamError;
    }
  };

  return {
    zip,
    flushChunks,
    getTotalZipBytes: () => totalZipBytes,
  };
}

/**
 * Streams a **Photos-Only `.ZIP`** archive incrementally chunk-by-chunk (one decoded photo at a time)
 * so large photo libraries never materialize the full archive in JS heap beforehand.
 */
export async function streamPhotosOnlyZipArchive(
  snapshot: WorkspaceSnapshot,
  onChunk: (chunk: Uint8Array) => Promise<void> | void,
  filterSpecies?: string
): Promise<StreamingZipArchiveSummary> {
  const { zip, flushChunks, getTotalZipBytes } = createStreamingZipDriver(onChunk);

  try {
    const { manifest, animalCount, totalImageBinaryBytes, skippedPhotoCount } =
      await streamArchivePhotoEntries(zip, snapshot, filterSpecies, flushChunks);

    await pushPhotoManifestToZipDeflate(zip, manifest, filterSpecies, flushChunks);

    const readme = [
      'The Free Pedigree Project — Portable Animal Photos Archive',
      `Exported: ${nowIsoUtc()}`,
      `Photos Included: ${manifest.length} across ${animalCount} animal(s)`,
      ...(skippedPhotoCount > 0
        ? [`Skipped: ${skippedPhotoCount} photo(s) whose image data could not be read.`]
        : []),
      '',
      'Folders inside photos/ hold standard viewable image files (.webp / .jpg / .png).',
      'Use "Merge Backup (.JSON / .ZIP)" in Workspace Settings -> Open Data Portability & Backups',
      'to merge these photos back onto matching animals on any device.',
    ].join('\n');
    await pushTextToZipDeflate(zip, 'README.txt', readme, flushChunks);

    zip.end();
    await flushChunks();

    return {
      totalZipBytes: getTotalZipBytes(),
      photoCount: manifest.length,
      animalCount,
      binderCount: 0,
      totalImageBinaryBytes,
      skippedPhotoCount,
    };
  } catch (err) {
    try {
      zip.terminate();
    } catch {
      // Ignore terminate cleanup errors
    }
    throw err;
  }
}

/**
 * Streams a **Complete Workspace Archive + Photos (`.ZIP`)** incrementally chunk-by-chunk
 * (`pedigree-backup.json` JSON chunks, one species `binder/*.htm` at a time, and one
 * decoded photo binary at a time) so large ZIP backups write directly to OPFS `/tmp` in low RAM.
 */
export async function streamCompleteBackupZipArchive(
  snapshot: WorkspaceSnapshot,
  onChunk: (chunk: Uint8Array) => Promise<void> | void,
  filterSpecies?: string,
  extraMeta?: {
    backupScope?: 'workspace' | 'species';
    backupReason?: SpeciesBackupReason;
    targetSpecies?: string;
    /** False when the binder module is switched off, so the archive does not promise one. */
    includeBinders?: boolean;
  }
): Promise<StreamingZipArchiveSummary> {
  const { zip, flushChunks, getTotalZipBytes } = createStreamingZipDriver(onChunk);

  try {
    const { manifest, totalImageBinaryBytes, skippedPhotoCount } =
      await streamArchivePhotoEntries(zip, snapshot, filterSpecies, flushChunks);

    const scopedSnapshot: WorkspaceSnapshot = filterSpecies
      ? {
          settings: snapshot.settings,
          speciesProfiles: snapshot.speciesProfiles.filter((sp) =>
            isSameSpecies(sp.name, filterSpecies)
          ),
          animals: snapshot.animals.filter((a) => isSameSpecies(a.species, filterSpecies)),
          animalPhotos: [],
          cages: snapshot.cages.filter((c) => isSameSpecies(c.species, filterSpecies)),
          breedings: snapshot.breedings.filter((b) => isSameSpecies(b.species, filterSpecies)),
          tasks: snapshot.tasks.filter((t) => isSameSpecies(t.species, filterSpecies)),
          careLogs: snapshot.careLogs.filter((l) => isSameSpecies(l.species, filterSpecies)),
          shows: snapshot.shows.filter((s) => isSameSpecies(s.species, filterSpecies)),
          feedBatches: (snapshot.feedBatches ?? []).filter((f) =>
            isSameSpecies(f.species, filterSpecies)
          ),
          feedAllocations: (snapshot.feedAllocations ?? []).filter((a) =>
            isSameSpecies(a.species, filterSpecies)
          ),
          ledgerEntries: (snapshot.ledgerEntries ?? []).filter((e) =>
            isSameSpecies(e.species, filterSpecies)
          ),
          processingLogs: (snapshot.processingLogs ?? []).filter((p) =>
            isSameSpecies(p.species, filterSpecies)
          ),
          youthProjectBooks: (snapshot.youthProjectBooks ?? []).filter((y) =>
            isSameSpecies(y.species, filterSpecies)
          ),
          clientContacts: (snapshot.clientContacts ?? []).filter((c) =>
            isSameSpecies(c.species, filterSpecies)
          ),
          waitlistEntries: (snapshot.waitlistEntries ?? []).filter((w) =>
            isSameSpecies(w.species, filterSpecies)
          ),
          animalReservations: (snapshot.animalReservations ?? []).filter((r) =>
            isSameSpecies(r.species, filterSpecies)
          ),
          woolHarvests: (snapshot.woolHarvests ?? []).filter((w) =>
            isSameSpecies(w.species, filterSpecies)
          ),
          mileageLogs: (snapshot.mileageLogs ?? []).filter((m) =>
            isSameSpecies(m.species, filterSpecies)
          ),
          journalEntries: (snapshot.journalEntries ?? []).filter((j) =>
            isSameSpecies(j.species, filterSpecies)
          ),
          judgeClubs: (snapshot.judgeClubs ?? []).filter((c) =>
            isSameSpecies(c.species, filterSpecies)
          ),
          judgeAssignments: (snapshot.judgeAssignments ?? []).filter((a) =>
            isSameSpecies(a.species, filterSpecies)
          ),
          judgeExpenses: (snapshot.judgeExpenses ?? []).filter((e) =>
            isSameSpecies(e.species, filterSpecies)
          ),
        }
      : {
          ...snapshot,
          animalPhotos: [],
        };

    // `includeBinders` is a choice for this archive, not part of the backup's own metadata.
    const { includeBinders = true, ...backupMeta } = extraMeta ?? {};
    const resolvedMeta = extraMeta
      ? backupMeta
      : filterSpecies
      ? {
          backupScope: 'species' as const,
          backupReason: 'manual' as SpeciesBackupReason,
          targetSpecies: filterSpecies,
        }
      : undefined;

    await pushJsonGeneratorToZipDeflate(
      zip,
      'pedigree-backup.json',
      generateWorkspaceBackupJsonChunks(scopedSnapshot, resolvedMeta),
      flushChunks
    );

    // The same records in a spreadsheet anyone can open without this app or a restore step.
    await pushTextToZipDeflate(
      zip,
      'records/animals.csv',
      exportAnimalsCsv(
        scopedSnapshot.animals,
        scopedSnapshot.speciesProfiles,
        scopedSnapshot.settings,
        filterSpecies,
        snapshot.animalPhotos ?? []
      ),
      flushChunks
    );

    const targetSpeciesNames: string[] = [];
    const seenSpecies = new Set<string>();
    const registerTargetSpecies = (rawName: string | undefined) => {
      const clean = (rawName || '').trim();
      if (!clean) return;
      const key = clean.toLowerCase();
      if (seenSpecies.has(key)) return;
      seenSpecies.add(key);
      targetSpeciesNames.push(clean);
    };

    if (filterSpecies) {
      const matched = snapshot.speciesProfiles.find((sp) =>
        isSameSpecies(sp.name, filterSpecies)
      );
      registerTargetSpecies(matched?.name || filterSpecies);
    } else {
      for (const sp of snapshot.speciesProfiles) {
        registerTargetSpecies(sp.name);
      }
      for (const a of snapshot.animals) {
        registerTargetSpecies(a.species);
      }
    }

    let binderCount = 0;
    const usedBinderPaths = new Set<string>();
    for (const spName of includeBinders ? targetSpeciesNames : []) {
      const spSlug = sanitizePathSegment(spName.toLowerCase(), 'species');
      let binderPath = `binder/${spSlug}-binder.htm`;
      let suffix = 2;
      while (usedBinderPaths.has(binderPath)) {
        binderPath = `binder/${spSlug}-${suffix}-binder.htm`;
        suffix++;
      }
      usedBinderPaths.add(binderPath);

      const binderHtml = generateSpeciesBinderHtml(snapshot, spName, {
        colorMode: 'color',
        includeArchived: true,
        includePhotos: true,
        includeCoverAndSignature: true,
        includeSpeciesOverview: true,
        includeHealthAndLitters: true,
        includeShowsAndKinship: true,
      });
      await pushTextToZipDeflate(zip, binderPath, binderHtml, flushChunks);
      binderCount++;
    }

    await pushPhotoManifestToZipDeflate(zip, manifest, filterSpecies, flushChunks);

    const readme = [
      'The Free Pedigree Project — Complete Portable Backup Archive (.ZIP)',
      `Workspace: ${snapshot.settings.workspaceName}`,
      `Exported: ${nowIsoUtc()}`,
      `Animals: ${scopedSnapshot.animals.length}`,
      `Photos: ${manifest.length}`,
      `Printable Binders: ${binderCount}`,
      ...(skippedPhotoCount > 0
        ? [`Skipped: ${skippedPhotoCount} photo(s) whose image data could not be read.`]
        : []),
      '',
      'Contents:',
      '- pedigree-backup.json: Complete herd, lineage, breeding, chore, care log, and species memo pad database.',
      '- records/animals.csv: The herd roster as a spreadsheet (UTF-8 CSV), readable without this app.',
      ...(binderCount > 0
        ? [
            '- binder/*.htm: Complete human-readable Printable Binder per species (pedigrees, health, litters, shows, kinship, photos, and signature page).',
          ]
        : []),
      '- photos/: Standard viewable image files organized by species and animal.',
      '- photos/manifest.json: Index linking every image file to its animal UUID, tattoo, cover flag, and caption.',
      '',
      'To restore or merge everything back into The Free Pedigree Project on any phone or PC:',
      'Open Settings -> Open Data Portability & Backups -> Restore or Merge (.JSON / .ZIP).',
    ].join('\n');
    await pushTextToZipDeflate(zip, 'README.txt', readme, flushChunks);

    zip.end();
    await flushChunks();

    return {
      totalZipBytes: getTotalZipBytes(),
      photoCount: manifest.length,
      animalCount: scopedSnapshot.animals.length,
      binderCount,
      totalImageBinaryBytes,
      skippedPhotoCount,
    };
  } catch (err) {
    try {
      zip.terminate();
    } catch {
      // Ignore terminate cleanup errors
    }
    throw err;
  }
}

function isZipMagicBytes(bytes: Uint8Array): boolean {
  return bytes.length >= 4 && bytes[0] === 0x50 && bytes[1] === 0x4b;
}

function findEntryCaseInsensitive(
  unzipped: Record<string, Uint8Array>,
  expectedPath: string
): Uint8Array | undefined {
  if (unzipped[expectedPath]) return unzipped[expectedPath];
  const targetLower = expectedPath.replace(/\\/g, '/').toLowerCase();
  for (const [key, val] of Object.entries(unzipped)) {
    if (key.replace(/\\/g, '/').toLowerCase() === targetLower) {
      return val;
    }
  }
  return undefined;
}

/**
 * Parses either a standalone `.json` backup or a `.zip` archive (Complete Archive OR Photos-Only ZIP).
 */
export function parseBackupArchiveInput(
  bytes: Uint8Array,
  fileName: string,
  fallbackSettings: WorkspaceSettings
): ParsedBackupArchive {
  const lowerName = (fileName || '').toLowerCase();
  const isZip = isZipMagicBytes(bytes) || lowerName.endsWith('.zip');

  const sizeCheck = validateUploadFileSize(
    fileName || 'backup',
    bytes.byteLength,
    isZip ? MAX_ZIP_ARCHIVE_BYTES : MAX_JSON_BACKUP_BYTES,
    isZip ? 'a backup .ZIP archive' : 'a JSON backup file'
  );
  if (!sizeCheck.ok) {
    throw new Error(sizeCheck.error);
  }

  if (!isZip) {
    const jsonText = strFromU8(bytes);
    const { snapshot, declaredSchemaVersion, readWarnings } = parseWorkspaceBackupJsonWithStamp(
      jsonText,
      fallbackSettings
    );
    return {
      kind: 'full_snapshot',
      snapshot,
      photosReconstructed: snapshot.animalPhotos.length,
      sourceFormat: 'json',
      declaredSchemaVersion,
      readWarnings,
    };
  }

  const unzipped = safeUnzipArchive(bytes, { archiveName: fileName || 'backup.zip' });

  const ts = nowIsoUtc();
  const manifestBytes = findEntryCaseInsensitive(unzipped, 'photos/manifest.json');
  let manifestEntries: BackupPhotoManifestEntry[] = [];
  const reconstructedPhotos: AnimalPhoto[] = [];

  if (manifestBytes) {
    if (manifestBytes.byteLength > MAX_JSON_BACKUP_BYTES) {
      throw new Error('ZIP archive photos/manifest.json exceeds the maximum safe JSON size limit.');
    }
    try {
      const parsedManifest = JSON.parse(strFromU8(manifestBytes)) as
        | { photos?: unknown }
        | unknown[];
      const rawList: BackupPhotoManifestEntry[] = Array.isArray(
        (parsedManifest as { photos?: unknown })?.photos
      )
        ? ((parsedManifest as { photos: BackupPhotoManifestEntry[] }).photos)
        : Array.isArray(parsedManifest)
        ? (parsedManifest as BackupPhotoManifestEntry[])
        : [];
      manifestEntries = rawList;

      for (let i = 0; i < rawList.length; i++) {
        const entry = rawList[i];
        const archivePath = sanitizeSingleLineText(entry?.archivePath || '', 400);
        if (!archivePath || !entry?.animalId) continue;
        const imgBytes = findEntryCaseInsensitive(unzipped, archivePath);
        if (!imgBytes || imgBytes.byteLength === 0) continue;

        const mimeType = sanitizeSingleLineText(entry.mimeType || 'image/webp', 80) || 'image/webp';
        if (isSvgImageInput(mimeType, archivePath, imgBytes)) {
          continue;
        }
        const dataUrl = sanitizeSafeRasterImageDataUrl(binaryToDataUrl(mimeType, imgBytes));
        if (!dataUrl) continue;
        const safeThumb = sanitizeSafeRasterImageDataUrl(entry.thumbnailDataUrl) || dataUrl;
        reconstructedPhotos.push({
          id: sanitizeSingleLineText(entry.id, 120) || generateUuid(),
          species: sanitizeSingleLineText(entry.species || 'Rabbit', 100) || 'Rabbit',
          animalId: sanitizeSingleLineText(entry.animalId, 120),
          isPrimary: Boolean(entry.isPrimary),
          sortOrder: typeof entry.sortOrder === 'number' && Number.isFinite(entry.sortOrder) ? entry.sortOrder : i,
          caption: sanitizePlainText(entry.caption || '', 2000),
          originalFileName: sanitizeSingleLineText(entry.originalFileName || '', 260),
          mimeType,
          width: Math.max(0, Number(entry.width) || 0),
          height: Math.max(0, Number(entry.height) || 0),
          originalBytes: Math.max(0, Number(entry.originalBytes) || imgBytes.byteLength),
          storedBytes: imgBytes.byteLength,
          thumbnailDataUrl: safeThumb,
          dataUrl,
          createdAt: sanitizeSingleLineText(entry.createdAt || ts, 64) || ts,
          updatedAt: sanitizeSingleLineText(entry.updatedAt || ts, 64) || ts,
        });
      }
    } catch {
      throw new Error('ZIP archive has a corrupted photos/manifest.json index.');
    }
  }

  // Locate main backup JSON inside ZIP
  let mainBackupBytes = findEntryCaseInsensitive(unzipped, 'pedigree-backup.json');
  if (!mainBackupBytes) {
    for (const [entryKey, entryVal] of Object.entries(unzipped)) {
      const normalized = entryKey.replace(/\\/g, '/').toLowerCase();
      if (
        normalized.endsWith('.json') &&
        !normalized.endsWith('photos/manifest.json') &&
        !normalized.startsWith('binder/') &&
        !normalized.includes('__macosx') &&
        entryVal.byteLength <= MAX_JSON_BACKUP_BYTES
      ) {
        const txt = strFromU8(entryVal);
        if (txt.includes('"animals"') || txt.includes('"speciesProfiles"')) {
          mainBackupBytes = entryVal;
          break;
        }
      }
    }
  }

  if (mainBackupBytes) {
    if (mainBackupBytes.byteLength > MAX_JSON_BACKUP_BYTES) {
      throw new Error('Backup JSON inside ZIP archive exceeds the rational 150 MB size limit.');
    }
    const { snapshot: parsedSnap, declaredSchemaVersion, readWarnings } =
      parseWorkspaceBackupJsonWithStamp(strFromU8(mainBackupBytes), fallbackSettings);
    const mergedPhotos =
      reconstructedPhotos.length > 0 ? reconstructedPhotos : parsedSnap.animalPhotos;
    return {
      kind: 'full_snapshot',
      snapshot: {
        ...parsedSnap,
        animalPhotos: mergedPhotos,
      },
      photosReconstructed: mergedPhotos.length,
      sourceFormat: 'zip',
      declaredSchemaVersion,
      readWarnings,
    };
  }

  if (manifestBytes) {
    return {
      kind: 'photos_only',
      photos: reconstructedPhotos,
      manifestEntries,
      sourceFormat: 'zip',
      declaredSchemaVersion: null,
    };
  }

  throw new Error(
    'This ZIP does not contain a backup from The Free Pedigree Project (pedigree-backup.json or photos/manifest.json). For third-party exports (HerdBoss / Evans), use the Multi-Platform Importer above.'
  );
}

/**
 * Merges reconstructed photos from a Photos-Only ZIP into the local snapshot,
 * matching by exact `animalId` first and falling back to `(species + tattoo)` or `(species + name)`.
 */
export function mergePhotosOnlyIntoSnapshot(
  local: WorkspaceSnapshot,
  incomingPhotos: AnimalPhoto[],
  manifestEntries: BackupPhotoManifestEntry[] = []
): {
  nextSnapshot: WorkspaceSnapshot;
  photosAdded: number;
  photosUpdated: number;
  unmatchedSkipped: number;
} {
  const animalById = new Map<string, Animal>(local.animals.map((a) => [a.id, a]));
  const manifestByPhotoId = new Map(manifestEntries.map((m) => [m.id, m]));

  const findMatchingAnimal = (photo: AnimalPhoto): Animal | undefined => {
    const direct = animalById.get(photo.animalId);
    if (direct) return direct;
    const meta = manifestByPhotoId.get(photo.id);
    if (!meta) return undefined;
    const targetSpecies = meta.species || photo.species;
    const targetTattoo = (meta.animalTattoo || '').trim().toLowerCase();
    const targetName = (meta.animalName || '').trim().toLowerCase();

    if (targetTattoo) {
      const byTattoo = local.animals.find(
        (a) =>
          isSameSpecies(a.species, targetSpecies) &&
          a.tattoo.trim().toLowerCase() === targetTattoo
      );
      if (byTattoo) return byTattoo;
    }
    if (targetName) {
      return local.animals.find(
        (a) =>
          isSameSpecies(a.species, targetSpecies) &&
          a.name.trim().toLowerCase() === targetName
      );
    }
    return undefined;
  };

  const photoMap = new Map<string, AnimalPhoto>();
  for (const p of local.animalPhotos ?? []) {
    photoMap.set(p.id, p);
  }

  let photosAdded = 0;
  let photosUpdated = 0;
  let unmatchedSkipped = 0;

  for (const inc of incomingPhotos) {
    const matchedAnimal = findMatchingAnimal(inc);
    if (!matchedAnimal) {
      unmatchedSkipped++;
      continue;
    }
    const normalizedInc: AnimalPhoto = {
      ...inc,
      animalId: matchedAnimal.id,
      species: matchedAnimal.species,
    };
    const existing = photoMap.get(normalizedInc.id);
    const existingHasBlob = Boolean(existing?.dataUrl || existing?.thumbnailDataUrl);
    const incHasBlob = Boolean(normalizedInc.dataUrl || normalizedInc.thumbnailDataUrl);
    if (!existing) {
      photoMap.set(normalizedInc.id, normalizedInc);
      photosAdded++;
    } else if (!existingHasBlob && incHasBlob) {
      const incIsNewer = (normalizedInc.updatedAt || '') > (existing.updatedAt || '');
      photoMap.set(normalizedInc.id, {
        ...(incIsNewer ? normalizedInc : existing),
        dataUrl: normalizedInc.dataUrl,
        thumbnailDataUrl: normalizedInc.thumbnailDataUrl,
        mimeType: normalizedInc.mimeType || existing.mimeType,
        width: normalizedInc.width || existing.width,
        height: normalizedInc.height || existing.height,
        originalBytes: normalizedInc.originalBytes || existing.originalBytes,
        storedBytes: normalizedInc.storedBytes || existing.storedBytes,
      });
      photosUpdated++;
    } else if ((normalizedInc.updatedAt || '') > (existing.updatedAt || '')) {
      photoMap.set(
        normalizedInc.id,
        !incHasBlob && existingHasBlob
          ? {
              ...normalizedInc,
              dataUrl: existing.dataUrl,
              thumbnailDataUrl: existing.thumbnailDataUrl,
            }
          : normalizedInc
      );
      photosUpdated++;
    }
  }

  // Ensure every animal with photos has at least one primary photo and not multiple primaries
  const mergedList = Array.from(photoMap.values());
  const byAnimal = new Map<string, AnimalPhoto[]>();
  for (const p of mergedList) {
    const arr = byAnimal.get(p.animalId) || [];
    arr.push(p);
    byAnimal.set(p.animalId, arr);
  }
  for (const arr of byAnimal.values()) {
    arr.sort((a, b) => a.sortOrder - b.sortOrder || a.createdAt.localeCompare(b.createdAt));
    const primaries = arr.filter((p) => p.isPrimary);
    if (primaries.length === 0 && arr.length > 0) {
      arr[0].isPrimary = true;
    } else if (primaries.length > 1) {
      let keptFirst = false;
      for (const p of arr) {
        if (p.isPrimary) {
          if (!keptFirst) keptFirst = true;
          else p.isPrimary = false;
        }
      }
    }
  }

  return {
    nextSnapshot: {
      ...local,
      animalPhotos: mergedList,
    },
    photosAdded,
    photosUpdated,
    unmatchedSkipped,
  };
}
