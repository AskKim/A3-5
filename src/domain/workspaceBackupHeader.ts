/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Checks a JSON backup's envelope — size, JSON syntax, format tag, schema
 * version and root collection — before the full backup reader loads.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * The small header half of `workspaceBackupParsing.ts`. The recovery modal calls
 * `parseWorkspaceBackupHeader` to refuse a wrong or unreadable file with the same sentences, so
 * this module stays independent of the row readers and their large dependency graph.
 */

import { formatTagMatches } from './formatTags';
import {
  MAX_JSON_BACKUP_BYTES,
  utf8ByteLengthOverCap,
  validateUploadFileSize,
} from './inputSanitization';
import {
  assertSchemaNotFromBefore,
  assertSchemaNotFromFuture,
  readDeclaredSchemaVersion,
} from './models';

/** The parsed document root plus the schema number the file itself declared. */
export interface ParsedWorkspaceBackupHeader {
  raw: Record<string, unknown>;
  declaredSchemaVersion: number | null;
}

/**
 * Validates the document envelope — BOM, size, JSON, format tag, schema version and a known
 * root collection — and returns the parsed root for every reader below.
 *
 * Each top-level collection (animals, speciesProfiles, speciesConfigs, cages, breedings, tasks,
 * careLogs, shows, animalPhotos, feedBatches, feedAllocations, ledgerEntries, processingLogs,
 * youthProjectBooks, woolHarvests, mileageLogs, journalEntries, judgeClubs, judgeAssignments,
 * judgeExpenses, clientContacts, waitlistEntries, animalReservations) is capped at 25,000 entries
 * before any record is mapped. 25,000 is far above a real herd and far below a phone-breaking
 * count: 25,000 mapped records are tens of MB.
 */
export function parseWorkspaceBackupHeader(jsonText: string): ParsedWorkspaceBackupHeader {
  const text = jsonText.charCodeAt(0) === 0xfeff ? jsonText.slice(1) : jsonText;
  const sizeCheck = validateUploadFileSize(
    'backup.json',
    utf8ByteLengthOverCap(text, MAX_JSON_BACKUP_BYTES),
    MAX_JSON_BACKUP_BYTES,
    'a JSON backup file'
  );
  if (!sizeCheck.ok) {
    throw new Error(sizeCheck.error);
  }
  let raw: Record<string, unknown>;
  try {
    raw = JSON.parse(text);
  } catch {
    // Keep SyntaxError so the UI still calls this a cut-short file, with clear words.
    throw new SyntaxError('Backup file is not valid JSON.');
  }
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) {
    throw new Error('Backup file is not a valid JSON object.');
  }
  // A backup written by a newer build can carry fields this build has never heard of. Parsing it
  // succeeds, and then the next save writes this build's own field list back — the newer data is
  // gone with no error to show for it. Refuse it by name while the file is still intact.
  // `version` is the schema number on a direct payload — including a legacy `pedigree-backup` one —
  // and the container-format revision on a vault envelope, which this parser refuses just below.
  const isEnvelopeRoot =
    formatTagMatches(raw.format, 'pedigree-vault-backup') ||
    (typeof raw.snapshot === 'object' && raw.snapshot !== null);
  // A file from another product can carry an `animals` or `settings` key too. A format tag that is
  // not one this app writes for a backup proves it is not ours, so refuse it before reading rows.
  const rawFormat = raw.format;
  if (
    typeof rawFormat === 'string' &&
    rawFormat.length > 0 &&
    !formatTagMatches(rawFormat, 'pedigree-backup') &&
    !formatTagMatches(rawFormat, 'pedigree-vault-backup')
  ) {
    throw new Error(
      'This backup file has a format this app does not read as a backup, so nothing was imported.'
    );
  }
  const declaredSchemaVersion = readDeclaredSchemaVersion(raw, {
    legacyVersionField: !isEnvelopeRoot,
  });
  assertSchemaNotFromFuture(declaredSchemaVersion, 'backup file');
  // The other end of the same rule: a v1 or v2 file predates every record shape read below, and
  // reading it would fill the gaps with defaults. It is refused whole while it is still intact.
  assertSchemaNotFromBefore(declaredSchemaVersion, 'backup file');

  if (formatTagMatches(raw.format, 'pedigree-vault-backup')) {
    throw new Error(
      'This file is a vault backup envelope. Restore it through the backup vault so its SHA-256 checksum is verified.'
    );
  }

  const hasKnownRootCollection =
    Array.isArray(raw.animals) ||
    Array.isArray(raw.speciesProfiles) ||
    Array.isArray(raw.speciesConfigs) ||
    (raw.settings && typeof raw.settings === 'object') ||
    (raw.profile && typeof raw.profile === 'object');
  if (!hasKnownRootCollection) {
    if (formatTagMatches(raw.format, 'pedigree-backup')) {
      throw new Error(
        'Backup JSON has no workspace records (missing animals, speciesProfiles, settings or profile collections).'
      );
    }
    throw new Error(
      'Backup JSON root structure is invalid (missing animals, speciesProfiles, or settings collections).'
    );
  }

  for (const [collection, value] of Object.entries(raw)) {
    if (Array.isArray(value) && value.length > 25_000) {
      throw new Error(
        `File "backup.json" holds ${value.length.toLocaleString('en-US')} ${collection} entries, over the 25,000 limit, so it was not imported and nothing was changed. Split the herd or remove old ${collection} records, then export again.`
      );
    }
  }
  return { raw, declaredSchemaVersion };
}
