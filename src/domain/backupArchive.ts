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
 *
 * Re-export barrel. The archive code lives under `./backupArchive/` by concern (R10(a)); every
 * public export name of the former single module is re-exported here so all importers stay unchanged.
 */

export {
  base64ToBytesPure,
  binaryToDataUrl,
  bytesToBase64Pure,
  dataUrlToBinary,
} from '@engine/binaryEncoding';

export type {
  BackupPhotoManifestEntry,
  BackupArchiveBuildResult,
  StreamingZipArchiveSummary,
  ParsedBackupArchive,
} from './backupArchive/types';

export {
  buildPhotosOnlyZipArchive,
  buildCompleteBackupZipFiles,
  buildCompleteBackupZipArchive,
} from './backupArchive/archiveBuilders';

export {
  streamPhotosOnlyZipArchive,
  streamCompleteBackupZipArchive,
} from './backupArchive/streamingZip';

export {
  parseBackupArchiveInput,
  mergePhotosOnlyIntoSnapshot,
} from './backupArchive/parseMerge';
