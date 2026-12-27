/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Plain sentences and byte sniffing shared by the hub backup and restore action units.
 * PART 2 — FOR AI / DEVELOPERS: Extracted module; see parent panel/hook for wiring.
 */
import type { PreRestoreArchiveInspection } from '../../domain/archiveInspector';
import { isQuotaExceededError, reportStorageWriteFailure } from '../../app/ports/storageProtection';

export const ENCRYPTION_PASSPHRASE_MIN_MESSAGE =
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
