/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: the two sentences a keeper reads when a backup file cannot be read, or a
 * backup that read fine could not be restored. They are the app's own words: no parser message, no
 * stack and no code ever reaches a keeper.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Shared by the hub's restore doors and the wiped-storage recovery door, which used to print
 * `Error.message` — `Unexpected token '<', "<!DOCTYPE "... is not valid JSON` — from its file input.
 * Keeping the sentences in one module is what makes both doors say the same plain thing, and keeps the
 * hub's hook out of the recovery dialog's chunk.
 */

import {
  BACKUP_MISMATCH_REFUSAL,
  SQLITE_BACKUP_SEAL_MISMATCH_ERROR,
} from '../../domain/backupIntegrity';
import { isStorageFullError } from '@engine/storage/storageWatch';

/** The same promise without the next step, shared so the refusal sentences stay one copy. */
const NOTHING_CHANGED_TEXT = ' Nothing in your records was changed.';
/** The promise every backup refusal makes: nothing was touched, and here is the next try. */
const NOTHING_CHANGED = `${NOTHING_CHANGED_TEXT.slice(1)} Try that file again, or pick another backup.`;
const PICK_COMPLETE = ' Pick the complete backup file.';
const CHOOSE_BACKUP = ' Choose a .JSON, .ZIP or .SQLITE backup.';
const NOT_APP_BACKUP = ' is not a backup file from this app';
const PICK_APP = ' Pick an app backup instead; nothing was changed.';

/**
 * The older-schema refusal already holds the reason; keep it in the keeper's words and do not send
 * them back to the same file, which cannot be upgraded in this build.
 */
function describeOlderSchemaRefusal(fileName: string, message: string): string | null {
  const match = /older version.*?v(\d+)/i.exec(message);
  if (!match) return null;
  const schema = match[1] ? ` (schema v${match[1]})` : '';
  return `"${fileName}" was written by an older version of the app${schema}, and this build cannot open it as a backup. If it holds an animal list or an ancestor list, Import from a file in 2B can read it.${NOTHING_CHANGED_TEXT}`;
}

/**
 * The newer-build refusal: the file is whole and this build is the old one, so the next step is an
 * update, never another copy of the same file.
 */
function describeNewerSchemaRefusal(fileName: string, message: string): string | null {
  const match = /written by a newer version of the app \(schema v(\d+); this build reads up to v(\d+)\)/i.exec(
    message
  );
  if (!match) return null;
  return `"${fileName}" was written by a newer version of the app (schema v${match[1]}; this build reads up to v${match[2]}). Update the app, then open the file again.${NOTHING_CHANGED_TEXT}`;
}

/**
 * The file has a backup format tag but no workspace collections at all. Say what is missing instead
 * of calling it a foreign file: a complete backup with zero animals still has its collections.
 */
function describeEmptyBackupStructureRefusal(fileName: string, message: string): string | null {
  if (!/has no workspace records/i.test(message)) return null;
  return `"${fileName}" contains no animals, settings or other workspace records, so it is not a usable backup.${NOTHING_CHANGED_TEXT} Pick another backup.`;
}

/**
 * A SQLite backup that is too short for the 100-byte header, or stops before the end its own header
 * names. Say it is cut short and keep the sizes; do not call it a foreign file or a .ZIP.
 */
function describeCutShortSqliteRefusal(fileName: string, message: string): string | null {
  const match = /too small \((\d+) bytes\)|header names (\d+) bytes\D+holds (\d+)/.exec(
    message
  );
  if (!match) return null;
  const reason = match[1]
    ? `only ${match[1]} bytes, too small to be a complete SQLite backup`
    : `cut short: its header names ${match[2]} bytes and the file holds ${match[3]}`;
  return `"${fileName}" is ${reason}.${PICK_COMPLETE}${NOTHING_CHANGED_TEXT}`;
}

/**
 * A SQLite backup whose header passed the size check but whose pages are cut short or corrupt: the
 * SQLite engine throws `database disk image is malformed`. Say it is cut short or damaged, not that
 * the file could not be read and should be tried again.
 */
function describeDamagedSqliteRefusal(fileName: string, message: string): string | null {
  if (!/disk image is (malformed|corrupt)|malformed database schema|invalid rootpage|file is not a database|SQLITE_(CORRUPT|NOTADB)/i.test(message)) {
    return null;
  }
  return `"${fileName}" is cut short or damaged, so it cannot be read as a complete SQLite backup.${PICK_COMPLETE}${NOTHING_CHANGED_TEXT}`;
}

/**
 * The file declares a format tag this app does not write for a backup, so it came from another
 * product (or a retired header) even when it carries an `animals` or `settings` key.
 */
function describeForeignFormatRefusal(fileName: string, message: string): string | null {
  if (!/format this app does not read as a backup/i.test(message)) return null;
  return `"${fileName}"${NOT_APP_BACKUP}: its format tag is not one this app writes.${CHOOSE_BACKUP}${NOTHING_CHANGED_TEXT}`;
}

/**
 * The file parsed and is not a backup from this app: the wrong file, not a damaged one. Each message
 * below is thrown by the reader itself, so the cause is proved, never guessed.
 */
function describeWrongFileRefusal(fileName: string, message: string): string | null {
  if (/not a backup from this app: it has no app tables/i.test(message)) {
    return `"${fileName}" is a SQLite database from another program, not an app backup.${PICK_APP}`;
  }
  const notABackup =
    /not a valid JSON object|root structure is invalid|does not contain a backup from The Free Pedigree Project|does not have a valid SQLite 3 database header/i.test(
      message
    );
  if (!notABackup) return null;
  return `"${fileName}"${NOT_APP_BACKUP}.${CHOOSE_BACKUP}${NOTHING_CHANGED_TEXT}`;
}

/** A ZIP reader open failure on bytes that start like a ZIP: the file is damaged or cut short. */
function describeCutZipRefusal(fileName: string, message: string): string | null {
  if (!/^Could not open ZIP archive/i.test(message) || !/damaged or cut short/i.test(message)) {
    return null;
  }
  return `"${fileName}" is damaged or cut short, so it cannot be opened as a backup archive. Pick the complete .ZIP backup. Nothing in your records was changed.`;
}

/** The archive could not be opened at all: a cut-short or damaged .ZIP. */
function describeDamagedArchiveRefusal(fileName: string, message: string): string | null {
  if (!/could not open zip archive|corrupted photos\/manifest\.json|is cut short/i.test(message)) {
    return null;
  }
  return `"${fileName}" could not be opened as a backup archive. Check that it is a complete .ZIP backup, or pick another backup.${NOTHING_CHANGED_TEXT}`;
}

/** A vault envelope is a backup, but the vault restores it, not this file picker. */
function describeVaultEnvelopeRefusal(fileName: string, message: string): string | null {
  if (!/vault backup envelope/i.test(message)) return null;
  return `"${fileName}" is a local backup. Restore it from Local Backups in Import/Export by choosing Open Backup Copy from Device, not from this file picker. Nothing in your records were changed.`;
}

/**
 * One plain sentence for a file that cannot be read as a backup.
 *
 * "Half a backup" is a claim about the file: it starts like a backup and stops partway. That claim
 * is only made when the file really did stop partway, which is a JSON parse failure on text that
 * starts with `{`. A whole backup refused for another reason — a schema this build cannot read, a
 * checksum that did not match — is not half a file, and telling a keeper that sent them to download
 * it again. When the caller passes the error, only a `SyntaxError` earns the half-a-backup sentence.
 * An older-schema refusal keeps its own reason instead of the fallback sentence. The fallback still
 * names what the reader could not find: no backup header or workspace records.
 */
export function describeUnreadableBackup(
  fileName: string,
  jsonText: string | null,
  cause?: unknown
): string {
  if (
    cause instanceof Error &&
    (cause.message === BACKUP_MISMATCH_REFUSAL ||
      cause.message === SQLITE_BACKUP_SEAL_MISMATCH_ERROR)
  ) {
    return `"${fileName}" was not restored: its contents do not match the check saved with it, so the file is damaged.${NOTHING_CHANGED_TEXT} Try another backup.`;
  }
  const message = cause instanceof Error ? cause.message : '';
  // A file over a hard size cap keeps the cap sentence and the nothing-changed promise.
  if (/over .* limit|too large|entries|exceeds|expands|decompressed/i.test(message)) {
    return `${message}${NOTHING_CHANGED_TEXT}`;
  }
  if (/put back|^Restore/i.test(message)) return describeFailedRestore(fileName, cause);
  const olderSchema = describeOlderSchemaRefusal(fileName, message);
  if (olderSchema) return olderSchema;
  const newerSchema = describeNewerSchemaRefusal(fileName, message);
  if (newerSchema) return newerSchema;
  const emptyStructure = describeEmptyBackupStructureRefusal(fileName, message);
  if (emptyStructure) return emptyStructure;
  const cutShortSqlite = describeCutShortSqliteRefusal(fileName, message);
  if (cutShortSqlite) return cutShortSqlite;
  const damagedSqlite = describeDamagedSqliteRefusal(fileName, message);
  if (damagedSqlite) return damagedSqlite;
  const foreignFormat = describeForeignFormatRefusal(fileName, message);
  if (foreignFormat) return foreignFormat;
  if (/does not contain a backup from The Free Pedigree Project/i.test(message)) {
    return `"${fileName}" is missing parts: no pedigree-backup.json or photos/manifest.json. Pick a full backup.${NOTHING_CHANGED_TEXT}`;
  }
  const wrongFile = describeWrongFileRefusal(fileName, message);
  if (wrongFile) return wrongFile;
  const cutZip = describeCutZipRefusal(fileName, message);
  if (cutZip) return cutZip;
  const damagedArchive = describeDamagedArchiveRefusal(fileName, message);
  if (damagedArchive) return damagedArchive;
  const vaultEnvelope = describeVaultEnvelopeRefusal(fileName, message);
  if (vaultEnvelope) return vaultEnvelope;
  // A CSV spreadsheet, an Evans .XPEDX pedigree file or an Evans .HTM/.HTML pedigree chart is not
  // an app backup: say what it is and where it belongs instead of sending the keeper back to the
  // same file.
  if (/\.csv$/i.test(fileName)) {
    return `"${fileName}" is a spreadsheet, not an app backup. The app's 41-column Herd export goes in Import Herd (.CSV) in 2A. The 15-column starter template and other programs' spreadsheets belong in section 2B below. Or pick the app's own JSON/ZIP/SQLITE backup.${NOTHING_CHANGED_TEXT}`;
  }
  if (/\.xpedx$/i.test(fileName)) {
    return `"${fileName}" is an Evans .XPEDX pedigree file, not an app backup.${PICK_APP}`;
  }
  if (/\.html?$/i.test(fileName)) {
    const chartExt = /\.html$/i.test(fileName) ? '.HTML' : '.HTM';
    return `"${fileName}" is an Evans ${chartExt} pedigree chart, not an app backup. The ${chartExt} reader is not built yet. Pick a .JSON, .ZIP or .SQLITE backup instead.${NOTHING_CHANGED_TEXT}`;
  }
  const renamed = /^file bytes are (.+)$/.exec(message);
  if (renamed) {
    return `"${fileName}" is not a backup: it holds ${renamed[1]}. Pick a real backup.${NOTHING_CHANGED_TEXT}`;
  }
  const startsLikeBackup = Boolean(jsonText && jsonText.trimStart().startsWith('{'));
  const stoppedPartway =
    startsLikeBackup && (cause === undefined || cause instanceof SyntaxError);
  return stoppedPartway
    ? `"${fileName}" is only half a backup: it starts like one and stops partway. ${NOTHING_CHANGED}`
    : `"${fileName}" could not be read as a backup: no backup header or workspace records were found. ${NOTHING_CHANGED}`;
}

/**
 * One plain sentence for a backup that was read and then could not be restored. A photos-only ZIP
 * cannot replace the records, so it is sent to the Merge door instead of being tried again.
 */
/** True when the refusal sentence is the one for a full browser store, not a bad file. */
export function isStorageFullRestoreSentence(message: string | null | undefined): boolean {
  return Boolean(
    message &&
      message.includes(
        ' could not be restored because storage is full. Nothing in your records was changed.'
      )
  );
}

export function describeFailedRestore(fileName: string, cause?: unknown): string {
  if (isStorageFullError(cause)) {
    return `"${fileName}" could not be restored because storage is full. Nothing in your records was changed. Free some space, then try that file again.`;
  }
  const message = cause instanceof Error ? cause.message : '';
  if (/contains only animal photos|photos\/manifest\.json without herd tables/i.test(message)) {
    return `"${fileName}" holds only animal photos, so it cannot replace your records. Use Merge (.JSON / .ZIP) to add its photos.${NOTHING_CHANGED_TEXT}`;
  }
  if (message === BACKUP_MISMATCH_REFUSAL || message === SQLITE_BACKUP_SEAL_MISMATCH_ERROR) {
    return `"${fileName}" was not restored: its contents do not match the check saved with it, so the file is damaged.${NOTHING_CHANGED_TEXT} Try another backup.`;
  }
  if (/put back/i.test(message)) {
    return /could not be put back/i.test(message)
      ? `"${fileName}" could not be restored; your previous workspace could not be put back. Restore a Backup Copy from Local Backups.`
      : `"${fileName}" could not be restored. Your previous workspace was put back.${NOTHING_CHANGED_TEXT}`;
  }
  if (/verification failed/i.test(message)) {
    return `"${fileName}" could not be restored: the saved records do not match the backup.`;
  }
  return `"${fileName}" could not be restored. ${NOTHING_CHANGED}`;
}
