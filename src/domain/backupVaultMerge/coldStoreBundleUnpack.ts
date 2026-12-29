/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Reads a cold-store ZIP bundle back into records, photos and metadata.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Validates bundle metadata and archive limits, returning an `UnpackedColdStoreBundle` or a metadata-only peek.
 */

import { strFromU8 } from 'fflate';
import { formatTagMatches } from '../formatTags';
import { binaryToDataUrl } from '@engine/binaryEncoding';
import { sha256HexPure } from '@engine/primitives/crypto';
import { isSvgImageInput, rasterMimeTypeFromBytes, sanitizeColdKey, MAX_JSON_BACKUP_BYTES, MAX_ZIP_ARCHIVE_BYTES, safeUnzipArchiveStrict, sanitizePlainText, sanitizeSafeRasterImageDataUrl, sanitizeSingleLineText, validateUploadFileSize } from '../inputSanitization';
import { AnimalPhoto, assertSchemaNotFromBefore, assertSchemaNotFromFuture, BACKUP_ENVELOPE_FORMAT_VERSION, buildEmptyFallbackSettings, CURRENT_BACKUP_SCHEMA_VERSION, generateUuid, nowIsoUtc, readDeclaredSchemaVersion, WorkspaceSettings } from '../models';
import { parseWorkspaceBackupJson } from '../syncAndExports';
import { UnpackedColdStoreBundle, ColdStoreIndexEntry } from './coldStoreBundle';

const COLD_STORE_MISSING_METADATA_MESSAGE = 'Archive ZIP is missing cold-store-bundle.json metadata.';
const COLD_STORE_METADATA_TOO_LARGE_MESSAGE = 'Cold-store bundle metadata exceeds the maximum safe JSON limit.';
const COLD_STORE_INVALID_ROOT_MESSAGE = 'Cold-store bundle metadata has an invalid root structure.';
const COLD_STORE_INVALID_JSON_MESSAGE = 'Cold-store bundle metadata is not valid JSON.';

/** Parses the cold-store bundle metadata and refuses malformed JSON with a clear message. */
function parseColdStoreBundleMetadata(bundleEntry: Uint8Array): Record<string, unknown> {
  try {
    return JSON.parse(strFromU8(bundleEntry)) as Record<string, unknown>;
  } catch {
    throw new Error(COLD_STORE_INVALID_JSON_MESSAGE);
  }
}

function validateArchiveBundleRoot(parsed: Record<string, unknown>): {
  declaredSchemaVersion: number | null;
} {
  const declaredSchemaVersion = readDeclaredSchemaVersion(parsed);
  assertSchemaNotFromFuture(declaredSchemaVersion, 'cold-store bundle');
  assertSchemaNotFromBefore(declaredSchemaVersion, 'cold-store bundle');

  const declaredChecksum =
    typeof parsed.checksumSha256 === 'string' ? parsed.checksumSha256.trim().toLowerCase() : '';
  // No checksum, no restore — whatever schema stamp the bundle claims. Relabelling a tampered
  // bundle to v3-v5, or stripping its stamp, must not dodge verification.
  if (!declaredChecksum) {
    throw new Error(
      'Cold-store bundle is missing its SHA-256 checksum, so it cannot be verified. It was not restored — re-export it from the app instead.'
    );
  }
  if (declaredChecksum) {
    const verificationBody = JSON.stringify(
      {
        format: parsed.format,
        package: parsed.package,
        _schemaVersion: parsed._schemaVersion,
        coldKey: parsed.coldKey,
        createdAtIso: parsed.createdAtIso,
        animals: parsed.animals,
        careLogs: parsed.careLogs ?? [],
        photoManifest: parsed.photoManifest ?? [],
      },
      null,
      2
    );
    if (sha256HexPure(verificationBody) !== declaredChecksum) {
      throw new Error('Cold-store bundle checksum verification failed.');
    }
  }
  return { declaredSchemaVersion };
}

/**
 * Lightweight metadata-only extractor for `.cold.zip` files used during OPFS
 * `/cold` index self-healing so rebuilding the directory manifest never inflates
 * or base64-encodes binary photos.
 */
export function unpackColdStoreBundle(
  zipBytes: Uint8Array,
  fallbackSettings: WorkspaceSettings = buildEmptyFallbackSettings()
): UnpackedColdStoreBundle {
  const sizeCheck = validateUploadFileSize(
    'herd.cold.zip',
    zipBytes.byteLength,
    MAX_ZIP_ARCHIVE_BYTES,
    'an archived animal bundle'
  );
  if (!sizeCheck.ok) {
    throw new Error(sizeCheck.error);
  }

  // Two passes: read the bundle index first, then inflate only the photos it names, so an
  // unreferenced entry is never retained in memory.
  const indexOnly = safeUnzipArchiveStrict(zipBytes, {
    archiveName: 'herd.cold.zip',
    entryFilter: (entryPath) => entryPath === 'cold-store-bundle.json',
  });
  const bundleEntry = indexOnly['cold-store-bundle.json'];
  if (!bundleEntry) {
    throw new Error(COLD_STORE_MISSING_METADATA_MESSAGE);
  }
  if (bundleEntry.byteLength > MAX_JSON_BACKUP_BYTES) {
    throw new Error(COLD_STORE_METADATA_TOO_LARGE_MESSAGE);
  }

  const parsed = parseColdStoreBundleMetadata(bundleEntry);
  if (
    !parsed ||
    typeof parsed !== 'object' ||
    Array.isArray(parsed) ||
    !formatTagMatches(parsed.format, 'pedigree-cold-store-cohort-v1') ||
    !Array.isArray(parsed.animals)
  ) {
    throw new Error(COLD_STORE_INVALID_ROOT_MESSAGE);
  }

  const { declaredSchemaVersion } = validateArchiveBundleRoot(parsed);
  const manifestPaths = new Set(
    (Array.isArray(parsed.photoManifest) ? parsed.photoManifest : [])
      .map((e) => sanitizeSingleLineText(String((e as Record<string, unknown> | null)?.archivePath || ''), 400))
      .filter(Boolean)
  );
  const unzipped = safeUnzipArchiveStrict(zipBytes, {
    archiveName: 'herd.cold.zip',
    entryFilter: (entryPath) => entryPath === 'cold-store-bundle.json' || manifestPaths.has(entryPath),
  });

  // Re-normalize animals & care logs through existing pure parser
  const normalizedSnap = parseWorkspaceBackupJson(
    JSON.stringify({
      format: 'pedigree-backup',
      version: BACKUP_ENVELOPE_FORMAT_VERSION,
      // Carry the bundle's own stamp so the shared guard sees it: a synthesised "current" root is
      // exactly how a newer archive used to slip past the JSON check unnoticed.
      _schemaVersion: declaredSchemaVersion ?? CURRENT_BACKUP_SCHEMA_VERSION,
      settings: fallbackSettings,
      speciesProfiles: [],
      animals: parsed.animals,
      careLogs: Array.isArray(parsed.careLogs) ? parsed.careLogs : [],
      cages: [],
      breedings: [],
      tasks: [],
      shows: [],
      animalPhotos: [],
      feedBatches: [],
      feedAllocations: [],
      ledgerEntries: [],
      processingLogs: [],
      youthProjectBooks: [],
      clientContacts: [],
      waitlistEntries: [],
      animalReservations: [],
      woolHarvests: [],
      mileageLogs: [],
      journalEntries: [],
      judgeClubs: [],
      judgeAssignments: [],
      judgeExpenses: [],
    }),
    fallbackSettings
  );

  const ts = nowIsoUtc();
  const reconstructedPhotos: AnimalPhoto[] = [];
  const rawManifest = Array.isArray(parsed.photoManifest) ? parsed.photoManifest : [];
  // The bundle carries no file name of its own; its cold-store key is how the keeper knows it.
  const archiveFileName =
    sanitizeColdKey(parsed.coldKey) || 'the archived herd bundle';
  const refusedPhotos: NonNullable<UnpackedColdStoreBundle['refusedPhotos']> = [];
  const refusePhotoEntry = (archivePath: string, reason: 'missing' | 'not-a-raster-image' | 'svg') =>
    refusedPhotos.push({ archivePath, fileName: archiveFileName, reason });
  for (let i = 0; i < rawManifest.length; i++) {
    const entry = rawManifest[i] as Record<string, unknown> | null | undefined;
    const archivePath = sanitizeSingleLineText(String(entry?.archivePath || ''), 400);
    if (!archivePath || !entry?.animalId) continue;
    const imgBytes = unzipped[archivePath];
    // A row that names no file is not a photo; say so rather than dropping it in silence.
    if (!imgBytes || imgBytes.byteLength === 0) {
      refusePhotoEntry(archivePath, 'missing');
      continue;
    }
    const declaredMimeType = sanitizeSingleLineText(String(entry.mimeType || 'image/webp'), 80) || 'image/webp';
    if (isSvgImageInput(declaredMimeType, archivePath, imgBytes)) {
      refusePhotoEntry(archivePath, 'svg');
      continue;
    }
    // The declared type is a claim. Read the bytes; a text file named as a photo is not a photo.
    const mimeType = rasterMimeTypeFromBytes(imgBytes);
    if (!mimeType) {
      refusePhotoEntry(archivePath, 'not-a-raster-image');
      continue;
    }
    const dataUrl = sanitizeSafeRasterImageDataUrl(binaryToDataUrl(mimeType, imgBytes));
    if (!dataUrl) {
      refusePhotoEntry(archivePath, 'not-a-raster-image');
      continue;
    }
    const safeThumb = sanitizeSafeRasterImageDataUrl(entry.thumbnailDataUrl) || dataUrl;
    reconstructedPhotos.push({
      id: sanitizeSingleLineText(String(entry.id || ''), 120) || generateUuid(),
      species: sanitizeSingleLineText(String(entry.species || 'Rabbit'), 100) || 'Rabbit',
      animalId: sanitizeSingleLineText(String(entry.animalId), 120),
      isPrimary: Boolean(entry.isPrimary),
      sortOrder: typeof entry.sortOrder === 'number' && Number.isFinite(entry.sortOrder) ? entry.sortOrder : i,
      caption: sanitizePlainText(String(entry.caption || ''), 2000),
      originalFileName: sanitizeSingleLineText(String(entry.originalFileName || ''), 260),
      mimeType,
      width: Math.max(0, Number(entry.width) || 0),
      height: Math.max(0, Number(entry.height) || 0),
      originalBytes: Math.max(0, Number(entry.originalBytes) || imgBytes.byteLength),
      storedBytes: imgBytes.byteLength,
      thumbnailDataUrl: safeThumb,
      dataUrl,
      createdAt: sanitizeSingleLineText(String(entry.createdAt || ts), 64) || ts,
      updatedAt: sanitizeSingleLineText(String(entry.updatedAt || ts), 64) || ts,
    });
  }

  return {
    coldKey: sanitizeColdKey(parsed.coldKey) || 'archive',
    createdAtIso: sanitizeSingleLineText(String(parsed.createdAtIso || ts), 64) || ts,
    schemaVersion: declaredSchemaVersion ?? CURRENT_BACKUP_SCHEMA_VERSION,
    checksumSha256: String(parsed.checksumSha256 || ''),
    animals: normalizedSnap.animals,
    animalPhotos: reconstructedPhotos,
    careLogs: normalizedSnap.careLogs,
    refusedPhotos,
  };
}

/** Merges a restored cold-store bundle back into a snapshot. */

export function extractColdIndexMetadataOnly(
  zipBytes: Uint8Array,
  fileName: string
): ColdStoreIndexEntry {
  const sizeCheck = validateUploadFileSize(
    fileName || 'herd.cold.zip',
    zipBytes.byteLength,
    MAX_ZIP_ARCHIVE_BYTES,
    'an archived animal bundle'
  );
  if (!sizeCheck.ok) {
    throw new Error(sizeCheck.error);
  }

  const unzipped = safeUnzipArchiveStrict(zipBytes, {
    archiveName: fileName || 'herd.cold.zip',
    entryFilter: (entryPath) => entryPath === 'cold-store-bundle.json',
  });
  const bundleEntry = unzipped['cold-store-bundle.json'];
  if (!bundleEntry) {
    throw new Error(COLD_STORE_MISSING_METADATA_MESSAGE);
  }
  if (bundleEntry.byteLength > MAX_JSON_BACKUP_BYTES) {
    throw new Error(COLD_STORE_METADATA_TOO_LARGE_MESSAGE);
  }

  const parsed = parseColdStoreBundleMetadata(bundleEntry);
  if (
    !parsed ||
    typeof parsed !== 'object' ||
    Array.isArray(parsed) ||
    !formatTagMatches(parsed.format, 'pedigree-cold-store-cohort-v1') ||
    !Array.isArray(parsed.animals)
  ) {
    throw new Error(COLD_STORE_INVALID_ROOT_MESSAGE);
  }

  const { declaredSchemaVersion } = validateArchiveBundleRoot(parsed);

  const ts = nowIsoUtc();
  const fallback = buildEmptyFallbackSettings();
  const normalizedSnap = parseWorkspaceBackupJson(
    JSON.stringify({
      format: 'pedigree-backup',
      version: BACKUP_ENVELOPE_FORMAT_VERSION,
      // Carry the bundle's own stamp so the shared guard sees it: a synthesised "current" root is
      // exactly how a newer archive used to slip past the JSON check unnoticed.
      _schemaVersion: declaredSchemaVersion ?? CURRENT_BACKUP_SCHEMA_VERSION,
      settings: fallback,
      speciesProfiles: [],
      animals: parsed.animals,
      careLogs: Array.isArray(parsed.careLogs) ? parsed.careLogs : [],
      cages: [],
      breedings: [],
      tasks: [],
      shows: [],
      animalPhotos: [],
      feedBatches: [],
      feedAllocations: [],
      ledgerEntries: [],
      processingLogs: [],
      youthProjectBooks: [],
      clientContacts: [],
      waitlistEntries: [],
      animalReservations: [],
      woolHarvests: [],
      mileageLogs: [],
      journalEntries: [],
      judgeClubs: [],
      judgeAssignments: [],
      judgeExpenses: [],
    }),
    fallback
  );
  const rawManifest = Array.isArray(parsed.photoManifest) ? parsed.photoManifest : [];

  return {
    coldKey: sanitizeColdKey(parsed.coldKey) || 'archive',
    fileName: sanitizeSingleLineText(fileName, 260) || 'herd.cold.zip',
    createdAtIso: sanitizeSingleLineText(String(parsed.createdAtIso || ts), 64) || ts,
    schemaVersion: declaredSchemaVersion ?? CURRENT_BACKUP_SCHEMA_VERSION,
    byteSize: zipBytes.byteLength,
    checksumSha256: String(parsed.checksumSha256 || ''),
    speciesSummary: Array.from(new Set(normalizedSnap.animals.map((a) => a.species).filter(Boolean))),
    animalCount: normalizedSnap.animals.length,
    photoCount: rawManifest.length,
    careLogCount: normalizedSnap.careLogs.length,
    animals: normalizedSnap.animals.map((a) => ({
      id: a.id,
      name: a.name,
      tattoo: a.tattoo,
      species: a.species,
      breed: a.breed,
      variety: a.variety,
      sex: a.sex,
      status: a.status,
      birthDateIso: a.birthDateIso,
      soldDateIso: a.soldDateIso,
      deceasedDateIso: a.deceasedDateIso,
      buyerName: a.buyerName,
      deathCause: a.deathCause,
      hasPedigreeStubInDb: false,
    })),
  };
}

/** Decodes one archived animal bundle. */
