/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: How one pairing is named on a screen, such as "Crimson Clover × Firestorm".
 * When the father was never recorded, the name says "Unknown Sire" instead of ending in a bare "×",
 * so a keeper is not left looking at a symbol with nothing after it.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * One name for a pairing, shared by every screen that prints one. Four places used to write
 * `{damName} × {sireName}` by hand, so a breeding record imported without a father rendered
 * "Crimson Clover × · Kindled" — a dangling symbol — while the calendar export already said
 * "Unknown Sire". Pure and DOM-free: the same words go to the screen, the ledger and the prints.
 */

export const UNKNOWN_DAM_LABEL = 'Unknown Dam';
export const UNKNOWN_SIRE_LABEL = 'Unknown Sire';

/** The dam and sire of a breeding, with the missing half named instead of left blank. */
export function formatPairingLabel(
  damName: string | null | undefined,
  sireName: string | null | undefined
): string {
  const dam = (damName ?? '').trim() || UNKNOWN_DAM_LABEL;
  const sire = (sireName ?? '').trim() || UNKNOWN_SIRE_LABEL;
  return `${dam} × ${sire}`;
}
