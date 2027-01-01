/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Reads a backup `.json` or `.zip` file back into records and photos, and merges a photos-only archive onto the local herd.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Parse and merge, moved verbatim out of `src/domain/backupArchive.ts` (R10(a)); the barrel re-exports them.
 */

import { strFromU8 } from 'fflate';
import { binaryToDataUrl } from '@engine/binaryEncoding';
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
} from '../inputSanitization';
import {
  Animal,
  AnimalPhoto,
  WorkspaceSnapshot,
  WorkspaceSettings,
  generateUuid,
  isSameSpecies,
  nowIsoUtc,
} from '../models';
import { parseWorkspaceBackupJsonWithStamp } from '../syncAndExports';
import type { BackupPhotoManifestEntry, ParsedBackupArchive } from './types';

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
  let mainBackupBytes =
    findEntryCaseInsensitive(unzipped, 'pedigree-backup.json') ||
    findEntryCaseInsensitive(unzipped, 'rescue/workspace-mirror.json');
  if (!mainBackupBytes) {
    for (const [entryKey, entryVal] of Object.entries(unzipped)) {
      const normalized = entryKey.replace(/\\/g, '/').toLowerCase();
      if (
        normalized.endsWith('.json') &&
        !normalized.endsWith('photos/manifest.json') &&
        !normalized.startsWith('binder/') &&
        !normalized.startsWith('diagnostics/') &&
        !normalized.startsWith('rescue/rolling-copies/') &&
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
