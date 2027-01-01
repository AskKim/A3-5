/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Plain sentences and byte sniffing shared by the hub backup and restore action units.
 * PART 2 — FOR AI / DEVELOPERS: Extracted module; see parent panel/hook for wiring.
 */
import type { PreRestoreArchiveInspection } from '../../domain/archiveInspector';
import { isQuotaExceededError, reportStorageWriteFailure } from '../../app/ports/storageProtection';
import { hasJsonMagic, hasZipMagic, sanitizeFileName } from '../../domain/inputSanitization';
import { decodeUtf8 } from '../../utils/es2018Shims';

const ENCRYPTION_PASSPHRASE_MIN_MESSAGE =
  'Enter an encryption passphrase of at least 8 characters before exporting an encrypted backup.';

export function backupPassphraseMissing(
  encrypt: boolean,
  passphrase: string,
  onMissing: (message: string) => void
): boolean {
  if (!encrypt || passphrase.length >= 8) return false;
  onMissing(ENCRYPTION_PASSPHRASE_MIN_MESSAGE);
  return true;
}

export function handleBackupQuotaError(err: unknown): void {
  if (isQuotaExceededError(err)) reportStorageWriteFailure('save backup file', err);
}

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
  return `Restored ${kind} "${sanitizeFileName(fileName)}" — ${animals} (${active}, ${archived}${offloadedCount > 0 ? `, ${offloaded}` : ''}) and ${photos}.`;
}

export function skippedPhotoNote(count: number | undefined): string {
  const skipped = count ?? 0;
  if (skipped <= 0) return '';
  return ` · ${skipped} photo${skipped === 1 ? '' : 's'} skipped (image data unreadable)`;
}

/** Contents decide the backup kind: SQLite magic, ZIP magic, or a JSON object start. */
export function sniffBackupBytes(bytes: Uint8Array): 'sqlite' | 'zip' | 'json' | '' {
  if (bytes.length >= 16 && decodeUtf8(bytes.subarray(0, 16)) === 'SQLite format 3\0') {
    return 'sqlite';
  }
  if (hasZipMagic(bytes)) return 'zip';
  return hasJsonMagic(bytes.subarray(0, 64)) ? 'json' : '';
}

/**
 * Names what a file holds when its first bytes are not a backup, so a renamed image or text file is
 * refused by its real content instead of being told to try the same file again.
 */
export function sniffNonBackupKind(bytes: Uint8Array): string {
  if (bytes[0] === 0x89 && bytes[1] === 0x50) return 'PNG image';
  return bytes.every((b) => b === 9 || b === 10 || b === 13 || b >= 32) ? 'text' : 'other data';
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
