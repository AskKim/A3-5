/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Builds the clean, timestamped names for backup files.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * The three backup file-name builders moved verbatim out of `src/domain/syncAndExports.ts` (R10(a));
 * the barrel re-exports them at the same path.
 */

import { todayDateIso } from '../models';
import { slugifySegment } from '../inputSanitization';
import { formatTimestampedBackupSlug } from '../backupTimestampSlug';
import { SpeciesBackupReason } from './speciesBackup';

/**
 * Builds clean, human-readable filenames for external backups and exports.
 * Default `"My Workspace"` normalizes to `"pedigree"` so downloads look tidy.
 */
export function buildCleanBackupFileName(
  workspaceName: string | undefined,
  format: 'json' | 'sqlite' | 'csv',
  dateSlug?: string
): string {
  const trimmed = (workspaceName || '').trim();
  const isDefault = !trimmed || trimmed.toLowerCase() === 'my workspace';
  const prefix = isDefault ? 'pedigree' : slugifySegment(trimmed, 'pedigree');
  const stamp = dateSlug || todayDateIso();
  if (format === 'sqlite') {
    return `${prefix}-${stamp}.sqlite`;
  }
  if (format === 'csv') {
    return `${prefix}-export-${stamp}.csv`;
  }
  return `${prefix}-backup-${stamp}.json`;
}

/**
 * Builds a collision-free timestamped safety backup filename for targeted species operations.
 */
export function buildSpeciesSafetyBackupFileName(
  workspaceName: string | undefined,
  speciesName: string,
  reason: SpeciesBackupReason = 'manual',
  timestampSlug?: string
): string {
  const trimmed = (workspaceName || '').trim();
  const isDefault = !trimmed || trimmed.toLowerCase() === 'my workspace';
  const prefix = isDefault ? 'pedigree' : slugifySegment(trimmed, 'pedigree');
  const spSlug = slugifySegment(speciesName, 'species');
  const reasonSlug =
    reason === 'pre-remove-non-testing'
      ? 'pre-clear-non-testing'
      : reason === 'pre-remove-species'
      ? 'pre-remove-species'
      : reason === 'pre-delete-all'
      ? 'pre-delete-all'
      : 'backup';
  const stamp = timestampSlug || formatTimestampedBackupSlug();
  return `${prefix}-${spSlug}-${reasonSlug}-${stamp}.json`;
}

/**
 * Builds a collision-free timestamped Species `.ZIP` backup filename (JSON + Photos + Printable Binder `.HTM`).
 */
export function buildSpeciesZipBackupFileName(
  workspaceName: string | undefined,
  speciesName: string,
  reason: SpeciesBackupReason = 'manual',
  timestampSlug?: string
): string {
  return buildSpeciesSafetyBackupFileName(workspaceName, speciesName, reason, timestampSlug).replace(
    /\.json$/i,
    '.zip'
  );
}
