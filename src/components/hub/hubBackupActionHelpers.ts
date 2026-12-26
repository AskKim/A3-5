/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The small text and byte helpers the backup exports and restores use — note lines, counts, archive size and the saved-archive sentence.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Moved verbatim out of `useHubBackupActions.ts` so each export and restore unit reads the same
 * helper without duplicating it. Behaviour and wording are unchanged.
 */
import type { PreRestoreArchiveInspection } from '../../domain/archiveInspector';
import { formatByteSizePure } from '../../domain/imageOptimizationSpec';
import type { WorkspaceSnapshot } from '../../domain/models';
import {
  mergeColdStoreBundlesIntoExportSnapshot,
  type UnpackedColdStoreBundle,
} from '../../domain/backupVaultMerge';
import { stripSampleDataFromSnapshot } from '../../domain/syncAndExports';
import { loadOpfsColdBundlesForExport } from '../../app/ports/opfsStorage';
import { buildCompleteArchiveSavedLine } from './backupSavedSentence';

/**
 * Names skipped photos in an export message instead of leaving only a smaller count — an archive
 * that quietly omits an unreadable image still looks complete to the keeper.
 */
export function embeddedPhotosNote(count: number): string {
  return `${count} embedded photo${count === 1 ? '' : 's'}`;
}

/** Names what a replace restore put back, so the result card says the counts plainly. */
export function restoredBackupLine(
  kind: string,
  fileName: string,
  inspection: PreRestoreArchiveInspection
): string {
  const animalCount = inspection.animalCount ?? 0;
  const activeCount = inspection.activeAnimalCount ?? 0;
  const offloadedCount = inspection.offloadedAnimalCount ?? 0;
  const archivedCount = Math.max(0, (inspection.archivedAnimalCount ?? 0) - offloadedCount);
  const photoCount = inspection.photoCount ?? 0;
  const animals = `${animalCount.toLocaleString()} animal${animalCount === 1 ? '' : 's'}`;
  const active = `${activeCount.toLocaleString()} active`;
  const archived = `${archivedCount.toLocaleString()} archived`;
  const offloaded = `${offloadedCount.toLocaleString()} offloaded`;
  const photos = `${photoCount.toLocaleString()} photo${photoCount === 1 ? '' : 's'}`;
  return `Restored ${kind} "${fileName}" — ${animals} (${active}, ${archived}${offloadedCount > 0 ? `, ${offloaded}` : ''}) and ${photos}.`;
}

export function skippedPhotoNote(count: number | undefined): string {
  const skipped = count ?? 0;
  if (skipped <= 0) return '';
  return ` · ${skipped} photo${skipped === 1 ? '' : 's'} skipped (image data unreadable)`;
}

/** Contents decide the backup kind: SQLite magic, ZIP magic, or a JSON object start. */
export function sniffBackupBytes(bytes: Uint8Array): 'sqlite' | 'zip' | 'json' | '' {
  const decoder = new TextDecoder('utf-8');
  if (bytes.length >= 16 && decoder.decode(bytes.subarray(0, 16)) === 'SQLite format 3\0') {
    return 'sqlite';
  }
  if (
    bytes.length >= 4 &&
    bytes[0] === 0x50 &&
    bytes[1] === 0x4b &&
    (bytes[2] === 3 || bytes[2] === 5 || bytes[2] === 7) &&
    (bytes[3] === 4 || bytes[3] === 6 || bytes[3] === 8)
  ) {
    return 'zip';
  }
  try {
    return decoder.decode(bytes.subarray(0, 64)).replace(/^\uFEFF/, '').trimStart().startsWith('{')
      ? 'json'
      : '';
  } catch {
    // Absence is the answer: bytes that do not decode as UTF-8 are not a JSON backup.
    return '';
  }
}

/**
 * Names a cold-store bundle that could not be read during an export, so a file never silently
 * misses an offloaded animal while its sentence still reads complete.
 */
export function unreadableColdStoreNote(count: number | undefined): string {
  const skipped = count ?? 0;
  if (skipped <= 0) return '';
  return ` · ${skipped} offloaded animal backup${skipped === 1 ? '' : 's'} skipped (could not be read)`;
}

/** Byte-size text for an archive sentence, kept with the other archive text helpers. */
export function archiveSizeText(bytes: number): string {
  return formatByteSizePure(bytes);
}

/** The saved-archive sentence, kept with the other archive text helpers. */
export function completeArchiveSavedLine(args: {
  filename: string;
  animalCount: number;
  photoCount: number;
  binderCount: number;
  binderExportEnabled: boolean;
  sizeText: string;
  skippedPhotoNote: string;
  encrypted?: boolean;
  oversizeWarning?: string | null;
}): string {
  return buildCompleteArchiveSavedLine(args);
}

/**
 * Prepares the snapshot an export writes — adds offloaded cold-store bundles, then applies the
 * keeper's sample-data choice. Shared by the JSON and ZIP export units.
 */
export function createHubBackupSnapshotPrep(
  loadColdStoreBundlesForExport:
    | ((
        settings: WorkspaceSnapshot['settings']
      ) => Promise<{ bundles: UnpackedColdStoreBundle[]; unreadableCount: number }>)
    | undefined,
  excludeSampleDataFromBackups: boolean
) {
  const readColdStoreBundles = loadColdStoreBundlesForExport ?? loadOpfsColdBundlesForExport;
  /** Adds every cold-store bundle to the snapshot an export writes, so nothing offloaded is left out. */
  const includeColdStoreForExport = async (base: WorkspaceSnapshot) => {
    let loaded: { bundles: UnpackedColdStoreBundle[]; unreadableCount: number };
    try {
      loaded = await readColdStoreBundles(base.settings);
    } catch {
      // A failed cold-store read is counted, not hidden: the export sentence names it.
      loaded = { bundles: [], unreadableCount: 1 };
    }
    const merged = mergeColdStoreBundlesIntoExportSnapshot(base, loaded.bundles);
    return { snapshot: merged.snapshot, unreadableColdCount: loaded.unreadableCount };
  };
  /** Applies the keeper's sample-data choice after the empty-export guard has run. */
  const applySampleBackupChoice = (base: WorkspaceSnapshot): WorkspaceSnapshot =>
    excludeSampleDataFromBackups ? stripSampleDataFromSnapshot(base) : base;

  return { includeColdStoreForExport, applySampleBackupChoice };
}
