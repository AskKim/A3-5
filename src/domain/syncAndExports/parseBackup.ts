/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Reads a JSON backup into a workspace snapshot and reports its schema stamp.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * `parseWorkspaceBackupJson` and `parseWorkspaceBackupJsonWithStamp` moved verbatim out of
 * `src/domain/syncAndExports.ts` (R10(a)); the barrel re-exports both at the same path.
 */

import { WorkspaceSnapshot, WorkspaceSettings, nowIsoUtc } from '../models';
import { collectPreBirthDateWarnings } from '../models/helpers';
import { sanitizeImportedPedigreeLinks } from '../importers/conflictResolver';
import {
  checkedBackupPayload,
  BACKUP_MISMATCH_REFUSAL,
  BACKUP_UNSEALED_WARNING,
} from '../backupIntegrity';
import {
  parseWorkspaceBackupAnimals,
  parseWorkspaceBackupClientRegisters,
  parseWorkspaceBackupHeader,
  parseWorkspaceBackupHerdRecords,
  parseWorkspaceBackupOperations,
  parseWorkspaceBackupSettings,
  parseWorkspaceBackupSpeciesProfiles,
} from '../workspaceBackupParsing';
import { keepUnknownRawFields, safeId } from '../workspaceBackupParsing/shared';
import { moveTransferSpeciesMemoToAnimalNote } from './speciesBackup';

/** Plain words for a file that was written without photo image data. */
export const PHOTOS_OMITTED_WARNING =
  'This file was saved without photos, so it holds no photo images. Every other record was read.';

/**
 * Parses both current (`v5`) and legacy Kotlin demo (`v3`/`v4`) JSON backups into a normalized
 * `WorkspaceSnapshot`, automatically upgrading `earTag` -> `tattoo`, epoch millis -> ISO dates,
 * and `Buck`/`Doe` -> canonical biological sex + strict `species` scoping.
 */
export function parseWorkspaceBackupJson(
  jsonText: string,
  fallbackSettings: WorkspaceSettings
): WorkspaceSnapshot {
  return parseWorkspaceBackupJsonWithStamp(jsonText, fallbackSettings).snapshot;
}

/**
 * Parses a JSON backup and reports the schema stamp the file declared, so a screen that shows the
 * file to the user before restoring it (the pre-restore inspector, the archive reader) can report the
 * file's own schema instead of this build's.
 */
export function parseWorkspaceBackupJsonWithStamp(
  jsonText: string,
  fallbackSettings: WorkspaceSettings
): {
  snapshot: WorkspaceSnapshot;
  declaredSchemaVersion: number | null;
  /** Things the file held that could not be read as written, in keeper-facing words. */
  readWarnings: string[];
  /** 'single-animal' when the file marks itself as an Animal Transfer File, else null. */
  transferShape: 'single-animal' | null;
} {
  // A backup re-saved by a Windows editor starts with a UTF-8 BOM, which `JSON.parse` rejects: the
  // user only sees "not valid JSON" for a file that is otherwise perfectly intact.
  const { raw, declaredSchemaVersion } = parseWorkspaceBackupHeader(jsonText);
  const integrity = checkedBackupPayload(raw);
  if (integrity === 'mismatch') {
    throw new Error(BACKUP_MISMATCH_REFUSAL);
  }
  const ts = nowIsoUtc();

  const settings = parseWorkspaceBackupSettings(raw, fallbackSettings, ts);
  const speciesProfiles = parseWorkspaceBackupSpeciesProfiles(raw, ts);
  const readWarnings: string[] = [];
  if (integrity === 'unsealed') readWarnings.push(BACKUP_UNSEALED_WARNING);
  // A records-only file and a lighter-tier sync file carry no photo image data. Say so, so an
  // empty gallery after a restore is never read as lost photos.
  if (raw.photosOmitted === true) readWarnings.push(PHOTOS_OMITTED_WARNING);
  const animals = parseWorkspaceBackupAnimals(raw, ts, readWarnings);
  const animalById = new Map(animals.map((a) => [a.id, a]));

  const { cages, breedings, tasks, careLogs, shows, animalPhotos } =
    parseWorkspaceBackupHerdRecords(raw, ts, animalById, settings, readWarnings);
  const {
    feedBatches,
    feedAllocations,
    ledgerEntries,
    processingLogs,
    youthProjectBooks,
    woolHarvests,
    mileageLogs,
    journalEntries,
    judgeClubs,
    judgeAssignments,
    judgeExpenses,
  } = parseWorkspaceBackupOperations(raw, ts, settings);
  const { clientContacts, waitlistEntries, animalReservations } =
    parseWorkspaceBackupClientRegisters(raw, ts);
  const snapshot: WorkspaceSnapshot = {
    settings,
    speciesProfiles,
    animals,
    animalPhotos,
    cages,
    breedings,
    tasks,
    careLogs,
    shows,
    feedBatches,
    feedAllocations,
    ledgerEntries,
    processingLogs,
    youthProjectBooks,
    clientContacts,
    waitlistEntries,
    animalReservations,
    woolHarvests,
    mileageLogs,
    journalEntries,
    judgeClubs,
    judgeAssignments,
    judgeExpenses,
  };
  for (const key in snapshot) {
    if (key === 'settings') continue;
    const rows = snapshot[key as keyof WorkspaceSnapshot] as { id: string }[];
    const byId = new Map(rows.map((row) => [row.id, row]));
    const rawKey = key === 'speciesProfiles' && !Array.isArray(raw[key]) ? 'speciesConfigs' : key;
    const rawRows = raw[rawKey];
    if (Array.isArray(rawRows)) {
      for (const rawRow of rawRows) {
        if (!rawRow || typeof rawRow !== 'object' || Array.isArray(rawRow)) continue;
        const target =
          byId.get(String((rawRow as { id?: unknown }).id ?? '')) ??
          byId.get(safeId((rawRow as { id?: unknown }).id));
        if (target) keepUnknownRawFields(target, rawRow as Record<string, unknown>);
      }
    }
    const duplicateIds = rows.length - byId.size;
    if (duplicateIds) {
      readWarnings.push(`${duplicateIds} record id(s) appeared more than once ${key}`);
    }
    (snapshot as unknown as Record<string, unknown>)[key] = [...byId.values()];
  }
  const countParentLinks = (rows: WorkspaceSnapshot['animals']): number =>
    rows.reduce((total, animal) => total + (animal.sireId ? 1 : 0) + (animal.damId ? 1 : 0), 0);
  const linksBeforeCleanup = countParentLinks(snapshot.animals);
  const pedigreeWarnings = sanitizeImportedPedigreeLinks(snapshot.animals, snapshot.animals);
  const clearedParentLinks = linksBeforeCleanup - countParentLinks(snapshot.animals);
  if (pedigreeWarnings.length > 0) {
    if (clearedParentLinks > 0) {
      readWarnings.push(
        `${clearedParentLinks} bad parent link(s) cleared from this backup.`
      );
    }
    readWarnings.push(...pedigreeWarnings);
  }
  const transferShape = raw.transferShape === 'single-animal' ? 'single-animal' : null;
  // An Animal Transfer File carries the sender's species memo, which is their scratch pad. It
  // never lands in the receiver's species Memo Pad: it becomes a labeled note on the imported
  // animal instead, beside the animal's own note when it has one.
  const arrivedSnapshot = transferShape === 'single-animal' ? moveTransferSpeciesMemoToAnimalNote(snapshot) : snapshot;
  readWarnings.push(...collectPreBirthDateWarnings(arrivedSnapshot));
  return {
    snapshot: arrivedSnapshot,
    declaredSchemaVersion,
    readWarnings,
    transferShape,
  };
}
