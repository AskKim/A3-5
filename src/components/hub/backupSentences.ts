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

/** The promise every backup refusal makes: nothing was touched, and here is the next try. */
const NOTHING_CHANGED = 'Nothing in your records was changed. Try that file again, or pick another backup.';

/**
/**
 * The older-schema refusal already holds the reason; keep it in the keeper's words and do not send
 * them back to the same file, which cannot be upgraded in this build.
 */
function describeOlderSchemaRefusal(fileName: string, cause: unknown): string | null {
  if (!(cause instanceof Error)) return null;
  const match = /written by an older version of the app(?:\s*\(schema v(\d+))?[^.]*no upgrade path/i.exec(
    cause.message
  );
  if (!match) return null;
  const schema = match[1] ? ` (schema v${match[1]})` : '';
  return `"${fileName}" was written by an older version of the app${schema}, and this build cannot open it because there is no upgrade path. Nothing in your records was changed. Pick another backup.`;
}

/**
 * The newer-build refusal: the file is whole and this build is the old one, so the next step is an
 * update, never another copy of the same file.
 */
function describeNewerSchemaRefusal(fileName: string, cause: unknown): string | null {
  if (!(cause instanceof Error)) return null;
  const match = /written by a newer version of the app \(schema v(\d+); this build reads up to v(\d+)\)/i.exec(
    cause.message
  );
  if (!match) return null;
  return `"${fileName}" was written by a newer version of the app (schema v${match[1]}; this build reads up to v${match[2]}). Update the app, then open the file again. Nothing in your records was changed.`;
}

/**
 * The file has a backup format tag but no workspace collections at all. Say what is missing instead
 * of calling it a foreign file: a complete backup with zero animals still has its collections.
 */
function describeEmptyBackupStructureRefusal(fileName: string, cause: unknown): string | null {
  if (!(cause instanceof Error)) return null;
  if (!/has no workspace records/i.test(cause.message)) return null;
  return `"${fileName}" contains no animals, settings or other workspace records, so it is not a usable backup. Nothing in your records were changed. Pick another backup.`;
}

/**
 * A SQLite backup that is too short for the 100-byte header, or stops before the end its own header
 * names. Say it is cut short and keep the sizes; do not call it a foreign file or a .ZIP.
 */
function describeCutShortSqliteRefusal(fileName: string, cause: unknown): string | null {
  if (!(cause instanceof Error)) return null;
  const tooSmall = /is too small \((\d+) bytes\) to be a valid SQLite database/i.exec(cause.message);
  if (tooSmall) {
    return `"${fileName}" is only ${tooSmall[1]} bytes, too small to be a complete SQLite backup. Pick the complete backup file. Nothing in your records were changed.`;
  }
  const cutShort = /is cut short: its header names (\d+) bytes and the file holds (\d+)/i.exec(
    cause.message
  );
  if (cutShort) {
    return `"${fileName}" is cut short: its header names ${cutShort[1]} bytes and the file holds ${cutShort[2]}. Pick the complete backup file. Nothing in your records were changed.`;
  }
  return null;
}

/**
 * The file parsed and is not a backup from this app: the wrong file, not a damaged one. Each message
 * below is thrown by the reader itself, so the cause is proved, never guessed.
 */
function describeWrongFileRefusal(fileName: string, cause: unknown): string | null {
  if (!(cause instanceof Error)) return null;
  const notABackup =
    /not a valid JSON object|root structure is invalid|does not contain a backup from The Free Pedigree Project|does not have a valid SQLite 3 database header/i.test(
      cause.message
    );
  if (!notABackup) return null;
  return `"${fileName}" is not a backup file from this app. Choose a .JSON, .ZIP or .SQLITE backup. Nothing in your records was changed.`;
}

/** The archive could not be opened at all: a cut-short or damaged .ZIP. */
function describeDamagedArchiveRefusal(fileName: string, cause: unknown): string | null {
  if (!(cause instanceof Error)) return null;
  const damaged =
    /could not open zip archive|corrupted photos\/manifest\.json|is cut short/i.test(cause.message);
  if (!damaged) return null;
  return `"${fileName}" could not be opened as a backup archive. Check that it is a complete .ZIP backup, or pick another backup. Nothing in your records was changed.`;
}

/** A vault envelope is a backup, but the vault restores it, not this file picker. */
function describeVaultEnvelopeRefusal(fileName: string, cause: unknown): string | null {
  if (!(cause instanceof Error)) return null;
  if (!/vault backup envelope/i.test(cause.message)) return null;
  return `"${fileName}" is a local backup. Restore it from Local Backups in Import/Export, not from this file picker. Nothing in your records was changed.`;
}

/**
 * One plain sentence for a file that cannot be read as a backup.
 *
 * "Half a backup" is a claim about the file: it starts like a backup and stops partway. That claim
 * is only made when the file really did stop partway, which is a JSON parse failure on text that
 * starts with `{`. A whole backup refused for another reason — a schema this build cannot read, a
 * checksum that did not match — is not half a file, and telling a keeper that sent them to download
 * it again. When the caller passes the error, only a `SyntaxError` earns the half-a-backup sentence.
 * An older-schema refusal keeps its own reason instead of the generic unreadable sentence.
 */
export function describeUnreadableBackup(
  fileName: string,
  jsonText: string | null,
  cause?: unknown
): string {
  const olderSchema = describeOlderSchemaRefusal(fileName, cause);
  if (olderSchema) return olderSchema;
  const newerSchema = describeNewerSchemaRefusal(fileName, cause);
  if (newerSchema) return newerSchema;
  const emptyStructure = describeEmptyBackupStructureRefusal(fileName, cause);
  if (emptyStructure) return emptyStructure;
  const cutShortSqlite = describeCutShortSqliteRefusal(fileName, cause);
  if (cutShortSqlite) return cutShortSqlite;
  const wrongFile = describeWrongFileRefusal(fileName, cause);
  if (wrongFile) return wrongFile;
  const damagedArchive = describeDamagedArchiveRefusal(fileName, cause);
  if (damagedArchive) return damagedArchive;
  const vaultEnvelope = describeVaultEnvelopeRefusal(fileName, cause);
  if (vaultEnvelope) return vaultEnvelope;
  // A CSV spreadsheet or an Evans .XPEDX pedigree file is not an app backup: say what it is and
  // where it belongs instead of sending the keeper back to the same file.
  if (/\.csv$/i.test(fileName)) {
    return `"${fileName}" is a spreadsheet, not an app backup. Other programs' spreadsheets go in section 2B below, or pick the app's own JSON/ZIP/SQLITE backup. Nothing in your records were changed.`;
  }
  if (/\.xpedx$/i.test(fileName)) {
    return `"${fileName}" is an Evans .XPEDX pedigree file, not an app backup. The .XPEDX reader is not built yet. Nothing in your records were changed.`;
  }
  const startsLikeBackup = Boolean(jsonText && jsonText.trimStart().startsWith('{'));
  const stoppedPartway =
    startsLikeBackup && (cause === undefined || cause instanceof SyntaxError);
  return stoppedPartway
    ? `"${fileName}" is only half a backup: it starts like one and stops partway. ${NOTHING_CHANGED}`
    : `"${fileName}" could not be read as a backup. ${NOTHING_CHANGED}`;
}

/**
 * One plain sentence for a backup that was read and then could not be restored. A photos-only ZIP
 * cannot replace the records, so it is sent to the Merge door instead of being tried again.
 */
export function describeFailedRestore(fileName: string, cause?: unknown): string {
  if (
    cause instanceof Error &&
    /contains only animal photos|photos\/manifest\.json without herd tables/i.test(cause.message)
  ) {
    return `"${fileName}" holds only animal photos, so it cannot replace your records. Use Merge (.JSON / .ZIP) to add its photos. Nothing in your records were changed.`;
  }
  return `"${fileName}" could not be restored. ${NOTHING_CHANGED}`;
}
