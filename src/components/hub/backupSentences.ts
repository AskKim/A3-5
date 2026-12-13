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

/** One plain sentence for a file that cannot be read as a backup. */
export function describeUnreadableBackup(fileName: string, jsonText: string | null): string {
  const startsLikeBackup = Boolean(jsonText && jsonText.trimStart().startsWith('{'));
  return startsLikeBackup
    ? `"${fileName}" is only half a backup: it starts like one and stops partway. ${NOTHING_CHANGED}`
    : `"${fileName}" could not be read as a backup. ${NOTHING_CHANGED}`;
}

/** One plain sentence for a backup that was read and then could not be restored. */
export function describeFailedRestore(fileName: string): string {
  return `"${fileName}" could not be restored. ${NOTHING_CHANGED}`;
}
