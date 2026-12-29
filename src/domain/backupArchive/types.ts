/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The public shapes of the backup archive module: a photo row, a built archive, a streamed archive summary and a parsed archive.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Moved verbatim out of `src/domain/backupArchive.ts` (R10(a)); the barrel re-exports them.
 */

import type { AnimalPhoto, WorkspaceSnapshot } from '../models';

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
