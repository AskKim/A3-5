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
  Deflate,
  strFromU8,
  strToU8,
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
import { sliceUtf16Safe } from '@engine/storage/opfsStream';

export { base64ToBytesPure, binaryToDataUrl, bytesToBase64Pure, dataUrlToBinary };

import {
  isSvgImageInput,
  isZipMagicBytes,
  rasterMimeTypeFromBytes,
  MAX_JSON_BACKUP_BYTES,
  MAX_ZIP_ARCHIVE_BYTES,
  safeUnzipArchiveStrict,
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

function appendTargetSpecies(
  rawName: string | undefined,
  targetSpeciesNames: string[],
  seenSpecies: Set<string>
): void {
  const clean = (rawName || '').trim();
  if (!clean) return;
  const key = clean.toLowerCase();
  if (seenSpecies.has(key)) return;
  seenSpecies.add(key);
  targetSpeciesNames.push(clean);
}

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

/**
 * The warning when an archive's contents pass the size this app will accept
 * back on restore (batch 11): a backup the keeper cannot restore is a trap,
 * so it is named at export time with the way out, not discovered at restore.
 */
function backupZipOversizeWarning(totalContentBytes: number): string | null {
  if (totalContentBytes <= MAX_ZIP_ARCHIVE_BYTES) return null;
  const mb = Math.round(totalContentBytes / (1024 * 1024));
  const capMb = Math.round(MAX_ZIP_ARCHIVE_BYTES / (1024 * 1024));
  return `This backup is about ${mb} MB, over the ${capMb} MB this app can restore in one file, so it would be too large to restore as-is. Keep it as an archive, and also save a records-only backup, or back up one species at a time.`;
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
  /** Set when the archive passes the restore size cap; see `backupZipOversizeWarning`. */
  oversizeWarning: string | null;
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
  /** Set when the archive passes the restore size cap; see `backupZipOversizeWarning`. */
  oversizeWarning: string | null;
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
      /** 'single-animal' when the JSON marks itself as an Animal Transfer File, else null. */
      transferShape?: 'single-animal' | null;
    }
  | {
      kind: 'photos_only';
      photos: AnimalPhoto[];
      manifestEntries: BackupPhotoManifestEntry[];
      sourceFormat: 'zip';
      /** A photos-only archive carries no schema stamp. */
      declaredSchemaVersion: null;
      /** Photo rows named by the manifest that could not be read as images. */
      readWarnings?: string[];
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
 * The species-scoped copy of a workspace, shared by the in-memory writer and the streaming writer so
 * one filter change cannot reach only one of them. The key order is the JSON an archive emits, so it
 * stays as written; photos are dropped here because they travel as their own files in the archive.
 */
function scopeSnapshotToSpecies(
  snapshot: WorkspaceSnapshot,
  filterSpecies?: string
): WorkspaceSnapshot {
  if (!filterSpecies) return { ...snapshot, animalPhotos: [] };
  const sameSpecies = <T extends { species?: string }>(rows: readonly T[] | undefined): T[] =>
    (rows ?? []).filter((row) => isSameSpecies(row.species, filterSpecies));
  return {
    settings: snapshot.settings,
    speciesProfiles: snapshot.speciesProfiles.filter((sp) => isSameSpecies(sp.name, filterSpecies)),
    animals: sameSpecies(snapshot.animals),
    animalPhotos: [],
    cages: sameSpecies(snapshot.cages),
    breedings: sameSpecies(snapshot.breedings),
    tasks: sameSpecies(snapshot.tasks),
    careLogs: sameSpecies(snapshot.careLogs),
    shows: sameSpecies(snapshot.shows),
    feedBatches: sameSpecies(snapshot.feedBatches),
    feedAllocations: sameSpecies(snapshot.feedAllocations),
    ledgerEntries: sameSpecies(snapshot.ledgerEntries),
    processingLogs: sameSpecies(snapshot.processingLogs),
    youthProjectBooks: sameSpecies(snapshot.youthProjectBooks),
    clientContacts: sameSpecies(snapshot.clientContacts),
    waitlistEntries: sameSpecies(snapshot.waitlistEntries),
    animalReservations: sameSpecies(snapshot.animalReservations),
    woolHarvests: sameSpecies(snapshot.woolHarvests),
    mileageLogs: sameSpecies(snapshot.mileageLogs),
    journalEntries: sameSpecies(snapshot.journalEntries),
    judgeClubs: sameSpecies(snapshot.judgeClubs),
    judgeAssignments: sameSpecies(snapshot.judgeAssignments),
    judgeExpenses: sameSpecies(snapshot.judgeExpenses),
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
              `Skipped: ${skippedPhotoCount} unreadable photo(s). Add them again.`,
            ]
          : []),
        '',
        'Folders inside photos/ hold standard viewable image files (.webp / .jpg / .png).',
        'Use "Merge (.JSON / .ZIP)" in Settings -> Backup, Install & Shortcuts -> Open Import/Export',
        'to merge these photos back onto matching animals on any device.',
      ].join('\n')
    ),
    { level: 6 },
  ];

  const bytes = zipSync(zipFiles);
  return {
    bytes,
    photoCount: manifest.length,
    animalCount,
    binderCount: 0,
    totalImageBinaryBytes,
    skippedPhotoCount,
    oversizeWarning: backupZipOversizeWarning(bytes.byteLength),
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
  oversizeWarning: string | null;
} {
  const { zipFiles, manifest, totalImageBinaryBytes, skippedPhotoCount } =
    buildArchivePhotoEntries(snapshot, filterSpecies);

  const scopedSnapshot = scopeSnapshotToSpecies(snapshot, filterSpecies);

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
        snapshot.animalPhotos ?? [],
        snapshot.shows ?? [],
        snapshot.careLogs ?? []
      )
    ),
    { level: 6 },
  ];

  // Always auto-include human-readable Printable Binder (.HTM) per species
  // with ALL records (including archived/sold/deceased), photos, and all dossier sections.
  const targetSpeciesNames: string[] = [];
  const seenSpecies = new Set<string>();
      const registerTargetSpecies = (rawName: string | undefined) =>
      appendTargetSpecies(rawName, targetSpeciesNames, seenSpecies);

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
      // The archive carries every photo as a real file; the binder inside it
      // embeds thumbnails only (batch 11).
      preferThumbnails: true,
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
          ? [`Skipped: ${skippedPhotoCount} unreadable photo(s). Add them again.`]
          : []),
        '',
        'Contents:',
        '- pedigree-backup.json: Complete herd, lineage, breeding, task, care log, show, and species memo pad database, including cold-store animals with their photos, care logs and cold-store flag.',
        '- records/animals.csv: The herd roster as a spreadsheet (UTF-8 CSV), readable without this app.',
        ...(binderCount > 0
          ? [
              '- binder/*.htm: Complete human-readable Printable Binder per species (pedigrees, health, litters, shows, kinship, photos, and signature page).',
            ]
          : []),
        '- photos/: Standard viewable image files organized by species and animal, including cold-store photos.',
        '- photos/manifest.json: Index linking every image file to its animal UUID, tattoo, cover flag, and caption.',
        '',
        'To restore or merge everything back into The Free Pedigree Project on any phone or PC (a cold-store animal lands in the herd when its cold-store bundle is not on that phone):',
        'Open Settings -> Backup, Install & Shortcuts -> Open Import/Export -> Restore / Replace (.JSON / .ZIP).',
      ].join('\n')
    ),
    { level: 6 },
  ];

  const totalContentBytes = Object.values(zipFiles).reduce<number>(
    (sum, entry) => sum + (Array.isArray(entry) ? (entry[0] as Uint8Array).byteLength : 0),
    0
  );
  return {
    zipFiles,
    photoCount: manifest.length,
    animalCount: scopedSnapshot.animals.length,
    binderCount,
    totalImageBinaryBytes,
    skippedPhotoCount,
    oversizeWarning: backupZipOversizeWarning(totalContentBytes),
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
  const { zipFiles, photoCount, animalCount, binderCount, totalImageBinaryBytes, skippedPhotoCount, oversizeWarning } =
    buildCompleteBackupZipFiles(snapshot, filterSpecies, extraMeta);

  return {
    bytes: zipSync(zipFiles),
    photoCount,
    animalCount,
    binderCount,
    totalImageBinaryBytes,
    skippedPhotoCount,
    oversizeWarning,
  };
}

const ZIP_TEXT_SLICE_CHARS = 64 * 1024;

const CRC32_TABLE = (() => {
  const table = new Uint32Array(256);
  for (let n = 0; n < 256; n += 1) {
    let c = n;
    for (let k = 0; k < 8; k += 1) {
      c = (c & 1) !== 0 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    }
    table[n] = c >>> 0;
  }
  return table;
})();

function crc32Update(crc: number, bytes: Uint8Array): number {
  let c = crc ^ 0xffffffff;
  for (let i = 0; i < bytes.byteLength; i += 1) {
    c = (CRC32_TABLE[(c ^ bytes[i]) & 0xff] as number) ^ (c >>> 8);
  }
  return (c ^ 0xffffffff) >>> 0;
}

interface ZipEntryRecord {
  nb: Uint8Array;
  flags: number;
  compression: 0 | 8;
  crc: number;
  cs: number;
  uncs: number;
  lo: number;
}

function writeZipU16(view: DataView, offset: number, value: number): void {
  view.setUint16(offset, value & 0xffff, true);
}

function writeZipU32(view: DataView, offset: number, value: number): void {
  view.setUint32(offset, value >>> 0, true);
}

/**
 * Streaming ZIP writer whose local headers carry the real sizes and CRC.
 *
 * The engine's `safeUnzipArchive` checks each entry's declared size while it streams, so
 * archives written with ZIP data descriptors (fflate's `Zip` writer) are refused as damaged.
 * Each entry is compressed before its local header is emitted; the archive still streams one
 * entry at a time and never holds the whole workspace in memory.
 */
class StreamingZipWriter {
  private readonly entries: ZipEntryRecord[] = [];
  private readonly tm: number;
  private readonly dd: number;
  private offset = 0;

  constructor(private readonly emit: (chunk: Uint8Array) => Promise<void> | void) {
    const now = new Date();
    this.tm = (now.getHours() << 11) | (now.getMinutes() << 5) | (now.getSeconds() >> 1);
    this.dd =
      ((Math.max(1980, now.getFullYear()) - 1980) << 9) |
      ((now.getMonth() + 1) << 5) |
      now.getDate();
  }

  private async write(chunk: Uint8Array): Promise<void> {
    if (chunk.byteLength === 0) return;
    this.offset += chunk.byteLength;
    await this.emit(chunk);
  }

  private async fe(
    entryPath: string,
    compression: 0 | 8,
    crc: number,
    uncs: number,
    dataChunks: Uint8Array[],
    cs: number
  ): Promise<void> {
    const nb = strToU8(entryPath);
    if (nb.byteLength > 0xffff) {
      throw new Error('ZIP entry name too long.');
    }
    const flags = nb.byteLength !== entryPath.length ? 0x0800 : 0;
    const lo = this.offset;
    const local = new Uint8Array(30 + nb.byteLength);
    const view = new DataView(local.buffer);
    writeZipU32(view, 0, 0x04034b50);
    writeZipU16(view, 4, 20);
    writeZipU16(view, 6, flags);
    writeZipU16(view, 8, compression);
    writeZipU16(view, 10, this.tm);
    writeZipU16(view, 12, this.dd);
    writeZipU32(view, 14, crc);
    writeZipU32(view, 18, cs);
    writeZipU32(view, 22, uncs);
    writeZipU16(view, 26, nb.byteLength);
    writeZipU16(view, 28, 0);
    local.set(nb, 30);
    await this.write(local);
    for (const chunk of dataChunks) await this.write(chunk);
    this.entries.push({
      nb,
      flags,
      compression,
      crc,
      cs,
      uncs,
      lo,
    });
  }

  async as(entryPath: string, bytes: Uint8Array): Promise<void> {
    const crc = crc32Update(0, bytes);
    await this.fe(entryPath, 0, crc, bytes.byteLength, [bytes], bytes.byteLength);
  }

  async ad(
    entryPath: string,
    feed: (push: (chunk: Uint8Array, final?: boolean) => void) => Promise<void> | void
  ): Promise<void> {
    // Stream through Deflate: only compressed output is retained, never the
    // whole uncompressed entry (local header needs sizes/CRC before emitting).
    const compressedChunks: Uint8Array[] = [];
    let cs = 0;
    const deflater = new Deflate({ level: 6 }, (chunk) => {
      if (chunk.byteLength) { compressedChunks.push(chunk); cs += chunk.byteLength; }
    });
    let crc = 0;
    let uncs = 0;
    let finished = false;
    await feed((chunk, final) => {
      if (chunk.byteLength) {
        crc = crc32Update(crc, chunk);
        uncs += chunk.byteLength;
      }
      if (final) finished = true;
      deflater.push(chunk, Boolean(final));
    });
    if (!finished) deflater.push(new Uint8Array(0), true);
    await this.fe(entryPath, 8, crc, uncs, compressedChunks, cs);
  }

  async finish(): Promise<void> {
    const centralOffset = this.offset;
    let centralSize = 0;
    for (const entry of this.entries) {
      const header = new Uint8Array(46 + entry.nb.byteLength);
      const view = new DataView(header.buffer);
      writeZipU32(view, 0, 0x02014b50);
      writeZipU16(view, 4, 20);
      writeZipU16(view, 6, 20);
      writeZipU16(view, 8, entry.flags);
      writeZipU16(view, 10, entry.compression);
      writeZipU16(view, 12, this.tm);
      writeZipU16(view, 14, this.dd);
      writeZipU32(view, 16, entry.crc);
      writeZipU32(view, 20, entry.cs);
      writeZipU32(view, 24, entry.uncs);
      writeZipU16(view, 28, entry.nb.byteLength);
      writeZipU16(view, 30, 0);
      writeZipU16(view, 32, 0);
      writeZipU16(view, 34, 0);
      writeZipU16(view, 36, 0);
      writeZipU32(view, 38, 0);
      writeZipU32(view, 42, entry.lo);
      header.set(entry.nb, 46);
      centralSize += header.byteLength;
      await this.write(header);
    }
    const eocd = new Uint8Array(22);
    const view = new DataView(eocd.buffer);
    writeZipU32(view, 0, 0x06054b50);
    writeZipU16(view, 4, 0);
    writeZipU16(view, 6, 0);
    writeZipU16(view, 8, this.entries.length);
    writeZipU16(view, 10, this.entries.length);
    writeZipU32(view, 12, centralSize);
    writeZipU32(view, 16, centralOffset);
    writeZipU16(view, 20, 0);
    await this.write(eocd);
  }

  terminate(): void {
    // Nothing listens for output after a caller aborts; the stream is simply dropped.
  }
}

async function pushTextToZipDeflate(
  zip: StreamingZipWriter,
  entryPath: string,
  text: string
): Promise<void> {
  await zip.ad(entryPath, (push) => {
    if (text.length <= ZIP_TEXT_SLICE_CHARS) {
      push(strToU8(text), true);
      return;
    }
    let offset = 0;
    while (offset < text.length) {
      const { slice, nextOffset } = sliceUtf16Safe(text, offset, ZIP_TEXT_SLICE_CHARS);
      push(strToU8(slice), nextOffset >= text.length);
      offset = nextOffset;
    }
  });
}

async function pushJsonGeneratorToZipDeflate(
  zip: StreamingZipWriter,
  entryPath: string,
  chunks: Generator<string, void, unknown>
): Promise<void> {
  await zip.ad(entryPath, (push) => {
    let curr = chunks.next();
    if (curr.done) {
      push(new Uint8Array(0), true);
      return;
    }
    while (!curr.done) {
      const next = chunks.next();
      push(strToU8(curr.value), Boolean(next.done));
      curr = next;
    }
  });
}

async function pushPhotoManifestToZipDeflate(
  zip: StreamingZipWriter,
  manifest: BackupPhotoManifestEntry[],
  filterSpecies: string | undefined
): Promise<void> {
  const headerObj = {
    format: 'pedigree-photos-archive-v1',
    package: 'Pedigree',
    exportedAtIsoUtc: nowIsoUtc(),
    filterSpecies: filterSpecies || null,
    photoCount: manifest.length,
  };
  const headerJson = JSON.stringify(headerObj, null, 2);
  const prefix = headerJson.slice(0, -1).trimEnd() + ',\n';

  await zip.ad('photos/manifest.json', (push) => {
    if (manifest.length === 0) {
      push(strToU8(prefix + '  "photos": []\n}'), true);
      return;
    }
    let buffer = prefix + '  "photos": [\n';
    for (let i = 0; i < manifest.length; i++) {
      const itemJson = JSON.stringify(manifest[i], null, 2);
      buffer += `    ${itemJson.replace(/\n/g, '\n    ')}`;
      buffer += i < manifest.length - 1 ? ',\n' : '\n';
      if (buffer.length >= ZIP_TEXT_SLICE_CHARS) {
        push(strToU8(buffer), false);
        buffer = '';
      }
    }
    buffer += '  ]\n}';
    push(strToU8(buffer), true);
  });
}

async function streamArchivePhotoEntries(
  zip: StreamingZipWriter,
  snapshot: WorkspaceSnapshot,
  filterSpecies: string | undefined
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
    await zip.as(archivePath, decoded.bytes);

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
  let totalZipBytes = 0;
  const pendingChunks: Uint8Array[] = [];
  let flushing = false;

  const drain = async (): Promise<void> => {
    if (flushing) return;
    flushing = true;
    try {
      while (pendingChunks.length > 0) {
        const batch = pendingChunks.splice(0, pendingChunks.length);
        for (const chunk of batch) {
          totalZipBytes += chunk.byteLength;
          await onChunk(chunk);
        }
      }
    } finally {
      flushing = false;
    }
  };

  const zip = new StreamingZipWriter((chunk) => {
    pendingChunks.push(chunk);
    return drain();
  });

  const flushChunks = async (): Promise<void> => {
    await drain();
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
  const { zip, getTotalZipBytes } = createStreamingZipDriver(onChunk);

  try {
    const { manifest, animalCount, totalImageBinaryBytes, skippedPhotoCount } =
      await streamArchivePhotoEntries(zip, snapshot, filterSpecies);

    await pushPhotoManifestToZipDeflate(zip, manifest, filterSpecies);

    const readme = [
      'The Free Pedigree Project — Portable Animal Photos Archive',
      `Exported: ${nowIsoUtc()}`,
      `Photos Included: ${manifest.length} across ${animalCount} animal(s)`,
      ...(skippedPhotoCount > 0
        ? [`Skipped: ${skippedPhotoCount} unreadable photo(s). Add them again.`]
        : []),
      '',
      'Folders inside photos/ hold standard viewable image files (.webp / .jpg / .png).',
      'Use "Merge (.JSON / .ZIP)" in Settings -> Backup, Install & Shortcuts -> Open Import/Export',
      'to merge these photos back onto matching animals on any device.',
    ].join('\n');
    await pushTextToZipDeflate(zip, 'README.txt', readme);

    await zip.finish();

    return {
      totalZipBytes: getTotalZipBytes(),
      photoCount: manifest.length,
      animalCount,
      binderCount: 0,
      totalImageBinaryBytes,
      skippedPhotoCount,
      oversizeWarning: backupZipOversizeWarning(getTotalZipBytes()),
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
  const { zip, getTotalZipBytes } = createStreamingZipDriver(onChunk);

  try {
    const { manifest, totalImageBinaryBytes, skippedPhotoCount } =
      await streamArchivePhotoEntries(zip, snapshot, filterSpecies);

    const scopedSnapshot = scopeSnapshotToSpecies(snapshot, filterSpecies);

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
      generateWorkspaceBackupJsonChunks(scopedSnapshot, resolvedMeta)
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
        snapshot.animalPhotos ?? [],
        snapshot.shows ?? [],
        snapshot.careLogs ?? []
      )
    );

    const targetSpeciesNames: string[] = [];
    const seenSpecies = new Set<string>();
    const registerTargetSpecies = (rawName: string | undefined) =>
      appendTargetSpecies(rawName, targetSpeciesNames, seenSpecies);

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
        preferThumbnails: true,
      });
      await pushTextToZipDeflate(zip, binderPath, binderHtml);
      binderCount++;
    }

    await pushPhotoManifestToZipDeflate(zip, manifest, filterSpecies);

    const readme = [
      'The Free Pedigree Project — Complete Portable Backup Archive (.ZIP)',
      `Workspace: ${snapshot.settings.workspaceName}`,
      `Exported: ${nowIsoUtc()}`,
      `Animals: ${scopedSnapshot.animals.length}`,
      `Photos: ${manifest.length}`,
      `Printable Binders: ${binderCount}`,
      ...(skippedPhotoCount > 0
        ? [`Skipped: ${skippedPhotoCount} unreadable photo(s). Add them again.`]
        : []),
      '',
      'Contents:',
      '- pedigree-backup.json: Complete herd, lineage, breeding, task, care log, show, and species memo pad database, including cold-store animals with their photos, care logs and cold-store flag.',
      '- records/animals.csv: The herd roster as a spreadsheet (UTF-8 CSV), readable without this app.',
      ...(binderCount > 0
        ? [
            '- binder/*.htm: Complete human-readable Printable Binder per species (pedigrees, health, litters, shows, kinship, photos, and signature page).',
          ]
        : []),
      '- photos/: Standard viewable image files organized by species and animal, including cold-store photos.',
      '- photos/manifest.json: Index linking every image file to its animal UUID, tattoo, cover flag, and caption.',
      '',
      'To restore or merge everything back into The Free Pedigree Project on any phone or PC (a cold-store animal lands in the herd when its cold-store bundle is not on that phone):',
      'Open Settings -> Backup, Install & Shortcuts -> Open Import/Export -> Restore / Replace (.JSON / .ZIP).',
    ].join('\n');
    await pushTextToZipDeflate(zip, 'README.txt', readme);

    await zip.finish();

    return {
      totalZipBytes: getTotalZipBytes(),
      photoCount: manifest.length,
      animalCount: scopedSnapshot.animals.length,
      binderCount,
      totalImageBinaryBytes,
      skippedPhotoCount,
      oversizeWarning: backupZipOversizeWarning(getTotalZipBytes()),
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
  // Read the contents, not the name: a JSON backup renamed `.zip` stays JSON, and a ZIP renamed
  // `.json` stays a ZIP. The extension only breaks the tie when the bytes match neither shape.
  const head = strFromU8(bytes.subarray(0, 64)).replace(/^\uFEFF/, '').trimStart();
  const isZip = isZipMagicBytes(bytes) || (!head.startsWith('{') && lowerName.endsWith('.zip'));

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
    const { snapshot, declaredSchemaVersion, readWarnings, transferShape } = parseWorkspaceBackupJsonWithStamp(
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
      transferShape,
    };
  }

  const unzipped = safeUnzipArchiveStrict(bytes, { archiveName: fileName || 'backup.zip' });

  const ts = nowIsoUtc();
  const manifestBytes = findEntryCaseInsensitive(unzipped, 'photos/manifest.json');
  let manifestEntries: BackupPhotoManifestEntry[] = [];
  const reconstructedPhotos: AnimalPhoto[] = [];
  let missingPhotoFiles = 0;
  const refusedPhotoPaths: string[] = [];

  if (manifestBytes) {
    if (manifestBytes.byteLength > MAX_JSON_BACKUP_BYTES) {
      throw new Error('ZIP archive photos/manifest.json exceeds the maximum safe JSON size limit.');
    }
    try {
      const parsedManifest = JSON.parse(strFromU8(manifestBytes)) as unknown;
      const hasPhotosArray =
        parsedManifest !== null &&
        typeof parsedManifest === 'object' &&
        !Array.isArray(parsedManifest) &&
        Array.isArray((parsedManifest as { photos?: unknown }).photos);
      if (!Array.isArray(parsedManifest) && !hasPhotosArray) {
        throw new Error('ZIP archive has a corrupted photos/manifest.json index.');
      }
      const rawList: BackupPhotoManifestEntry[] = Array.isArray(parsedManifest)
        ? (parsedManifest as BackupPhotoManifestEntry[])
        : ((parsedManifest as { photos: BackupPhotoManifestEntry[] }).photos);
      manifestEntries = rawList;

      for (let i = 0; i < rawList.length; i++) {
        const entry = rawList[i];
        const archivePath = sanitizeSingleLineText(entry?.archivePath || '', 400);
        if (!archivePath || !entry?.animalId) continue;
        const imgBytes = findEntryCaseInsensitive(unzipped, archivePath);
        if (!imgBytes || imgBytes.byteLength === 0) {
          missingPhotoFiles += 1;
          refusedPhotoPaths.push(archivePath);
          continue;
        }

        const declaredMimeType = sanitizeSingleLineText(entry.mimeType || 'image/webp', 80) || 'image/webp';
        if (isSvgImageInput(declaredMimeType, archivePath, imgBytes)) {
          refusedPhotoPaths.push(archivePath);
          continue;
        }
        // The manifest claim is not proof: only real raster bytes become a photo.
        const mimeType = rasterMimeTypeFromBytes(imgBytes);
        if (!mimeType) {
          missingPhotoFiles += 1;
          refusedPhotoPaths.push(archivePath);
          continue;
        }
        const dataUrl = sanitizeSafeRasterImageDataUrl(binaryToDataUrl(mimeType, imgBytes));
        if (!dataUrl) {
          refusedPhotoPaths.push(archivePath);
          continue;
        }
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
        // Bounded prefix only: decoding every JSON entry whole to sniff two keys
        // held up to 150 MB per entry in memory.
        const txt = strFromU8(entryVal.subarray(0, 262144));
        if (txt.includes('"animals"') || txt.includes('"speciesProfiles"') || txt.includes('pedigree-backup')) {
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
    const missingPhotoWarning =
      missingPhotoFiles > 0
        ? `${missingPhotoFiles} photo file(s) named in "${fileName || 'backup.zip'}" were missing and left out. Every other record was restored; add them again.`
        : null;
    return {
      kind: 'full_snapshot',
      snapshot: {
        ...parsedSnap,
        animalPhotos: mergedPhotos,
      },
      photosReconstructed: mergedPhotos.length,
      sourceFormat: 'zip',
      declaredSchemaVersion,
      readWarnings: missingPhotoWarning
        ? [...readWarnings, missingPhotoWarning]
        : readWarnings,
    };
  }

  if (manifestBytes) {
    const refusedPhotoCount = Math.max(refusedPhotoPaths.length, missingPhotoFiles);
    const refusedPhotoWarning =
      refusedPhotoCount > 0
        ? `${refusedPhotoCount} photo file(s) named in "${fileName || 'backup.zip'}" were left out because they are missing or are not readable images (${refusedPhotoPaths
            .slice(0, 3)
            .join(', ')}${refusedPhotoPaths.length > 3 ? ', and more' : ''}). Add them again.`
        : null;
    return {
      kind: 'photos_only',
      photos: reconstructedPhotos,
      manifestEntries,
      sourceFormat: 'zip',
      declaredSchemaVersion: null,
      readWarnings: refusedPhotoWarning ? [refusedPhotoWarning] : [],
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
