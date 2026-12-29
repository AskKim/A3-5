/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The one plain line the keeper sees after a cut-off save, import, backup,
 * restore or factory wipe, including a save that left the animal without its staged photos.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Pure notice text for HALF-WRITE-NOTICE-1. The sentences live here once; nothing rewords,
 * translates or extends them.
 */

export const INTERRUPTED_ACTION_NOTICES = {
  save: 'Your last save was cut off. Go back to the screen you were on and save again.',
  savePhotos:
    'Your last save was cut off. The animal was saved without all its photos. Open its record and add the missing photos again.',
  import:
    'Your last import did not finish. Nothing was changed. Open Import / Export and import the file again.',
  backup:
    'Your last backup did not finish. Nothing was changed. Open Recovery & Backups and save again.',
  restore: 'Restore cut off.',
  wipe: 'Reset cut off.',
} as const;

export type InterruptedActionKind = keyof typeof INTERRUPTED_ACTION_NOTICES;

/** True only for an exact match of one of the notice sentences. */
export function isInterruptedActionNotice(message: string | null | undefined): boolean {
  return (Object.values(INTERRUPTED_ACTION_NOTICES) as string[]).includes(message as string);
}
