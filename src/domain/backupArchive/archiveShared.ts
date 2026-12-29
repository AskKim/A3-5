/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Small helpers shared by the archive builders and the streaming writer: safe folder names, species scoping and the oversize warning.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Moved verbatim out of `src/domain/backupArchive.ts` (R10(a)); the barrel re-exports the public functions.
 */

import { MAX_ZIP_ARCHIVE_BYTES } from '../inputSanitization';
import { isSameSpecies, WorkspaceSnapshot } from '../models';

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

export {
  appendTargetSpecies,
  backupZipOversizeWarning,
  sanitizePathSegment,
  scopeSnapshotToSpecies,
};
