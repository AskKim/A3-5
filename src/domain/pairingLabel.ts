/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The one "Dam × Sire" pairing label and the keeper's words for each breeding
 * status, so every screen, report and print says the same thing.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Pairing and breeding-status wording (`src/domain/pairingLabel.ts`): `formatPairingLabel` falls back
 * to the Unknown Dam / Unknown Sire labels, and `formatKeeperBreedingStatus` maps Born to the
 * species' birth-event verb (Kindled, Kidded, and so on).
 */

export const UNKNOWN_DAM_LABEL = 'Unknown Dam';
export const UNKNOWN_SIRE_LABEL = 'Unknown Sire';

/** One "Dam × Sire" name for every screen that prints a pairing. */
export function formatPairingLabel(
  damName?: string | null,
  sireName?: string | null,
  opts?: { unknownDamLabel?: string; unknownSireLabel?: string }
): string {
  const dam = (damName || '').trim() || opts?.unknownDamLabel || UNKNOWN_DAM_LABEL;
  const sire = (sireName || '').trim() || opts?.unknownSireLabel || UNKNOWN_SIRE_LABEL;
  return `${dam} × ${sire}`;
}

/** The keeper's words for every breeding status, shared by the screens, reports and prints. */
export function formatKeeperBreedingStatus(
  status: string,
  speciesProfile?: { birthEventLabel?: string }
): string {
  if (status === 'Planned') return 'Planned pairing';
  if (status === 'Palpated Positive') return 'Pregnancy check confirmed';
  if (status === 'Missed') return 'Missed or slipped';
  if (status !== 'Born') return status;
  const event = (speciesProfile?.birthEventLabel || 'Birth').toLowerCase();
  if (event === 'kindling') return 'Kindled';
  if (event === 'kidding') return 'Kidded';
  if (event === 'lambing') return 'Lambed';
  if (event === 'farrowing') return 'Farrowed';
  if (event === 'calving') return 'Calved';
  if (event === 'unpacking') return 'Unpacked';
  if (event === 'whelping') return 'Whelped';
  if (event === 'queening') return 'Queened';
  return 'Born';
}
