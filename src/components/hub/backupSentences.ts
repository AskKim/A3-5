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
const NOTHING_CHANGED = 'Nothing in your workspace was changed. Try that file again, or pick another backup.';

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
  return `"${fileName}" was written by an older version of the app${schema}, and this build cannot open it because there is no upgrade path. Nothing in your workspace was changed. Pick another backup.`;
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
  const startsLikeBackup = Boolean(jsonText && jsonText.trimStart().startsWith('{'));
  const stoppedPartway =
    startsLikeBackup && (cause === undefined || cause instanceof SyntaxError);
  return stoppedPartway
    ? `"${fileName}" is only half a backup: it starts like one and stops partway. ${NOTHING_CHANGED}`
    : `"${fileName}" could not be read as a backup. ${NOTHING_CHANGED}`;
}

/** One plain sentence for a backup that was read and then could not be restored. */
export function describeFailedRestore(fileName: string): string {
  return `"${fileName}" could not be restored. ${NOTHING_CHANGED}`;
}
