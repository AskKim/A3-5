/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The one plain line the keeper sees after a cut-off save, import or ZIP backup
 * comes back in the old state.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Pure notice text for HALF-WRITE-NOTICE-1. The three sentences live here once; nothing rewords,
 * translates or extends them.
 */

export const INTERRUPTED_ACTION_NOTICES = {
  save: 'Your last save did not finish. Nothing was changed. Open Herd and save again.',
  import:
    'Your last import did not finish. Nothing was changed. Open Import / Export and import the file again.',
  backup:
    'Your last backup did not finish. Nothing was changed. Open Import / Export and download the backup again.',
} as const;

export type InterruptedActionKind = keyof typeof INTERRUPTED_ACTION_NOTICES;

/** True only for an exact match of one of the three notice sentences. */
export function isInterruptedActionNotice(message: string | null | undefined): boolean {
  return (
    message === INTERRUPTED_ACTION_NOTICES.save ||
    message === INTERRUPTED_ACTION_NOTICES.import ||
    message === INTERRUPTED_ACTION_NOTICES.backup
  );
}
