/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Chooses the photos an archive carries and places each one in its species and animal folder.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Photo entries and placement, moved verbatim out of `src/domain/backupArchive.ts` (R10(a)).
 */

import { dataUrlToBinary } from '@engine/binaryEncoding';
import { Zippable } from 'fflate';
import { Animal, AnimalPhoto, isSameSpecies, WorkspaceSnapshot } from '../models';
import { sanitizePathSegment } from './archiveShared';
import type { BackupPhotoManifestEntry } from './types';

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

export {
  archivePhotoPlacement,
  buildArchivePhotoEntries,
  decodeArchivePhotoPayload,
  extensionForMime,
  selectArchivePhotos,
};
