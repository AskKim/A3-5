/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: One rule decides how many kit records a litter holds: stillborn kits are
 * never records, still-nursing kits are, died kits keep their Deceased record, fostered-out kits
 * do not count, and counts that leave a kit unaccounted for ask what happened instead of guessing.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * `survivorCountForLitter` and `litterKitCount` return the record count or `null` with the
 * missing-kit prompt; `litterKitCountMessage` words that prompt. Kept out of `animalConflicts.ts`
 * and lazy-loaded by the save action so it stays off the boot bundle.
 */

import type { Animal } from './models';

interface LitterKitCountResult {
  liveBornCount: number;
  weanedCount: number;
  fosteredOutCount: number;
  diedCount: number;
  /** Live-born kits that remain in this herd: live born minus fostered out. */
  expectedKitCount: number;
  /** When true, the counts do not add up and no record count may be chosen. */
  needsAnswer: boolean;
  /** Positive is a missing kit; negative is more weaned or died than were born alive. */
  unaccountedCount: number;
  /** The number of kit records to hold, or null when the keeper must answer first. */
  recordCount: number | null;
}

const countValue = (raw: number | undefined): number =>
  Math.max(0, Math.round(Number(raw) || 0));

/** Counts a litter's own records already marked Deceased, never including stillborn records. */
export function countDiedLitterKits(kits: Animal[]): number {
  return kits.filter((kit) => kit.status === 'Deceased').length;
}

/**
 * Decides how many kit records a litter holds. A stillborn kit is never a kit record; a live kit that
 * is still nursing is one, a kit that died keeps its Deceased record, and a kit fostered out does not
 * belong to this herd. Once a weaning count is entered, weaned plus died must equal the live kits
 * that remain here; otherwise the result asks what happened to the missing kit and chooses no count.
 */
/** `bornCount` is total born before stillbirths; negative `fosteredCount` is fostered out. */
export function survivorCountForLitter(
  bornCount: number,
  stillbornCount: number,
  weanedCount: number,
  fosteredCount = 0,
  diedCount = 0
): LitterKitCountResult {
  const liveBornCount = Math.max(0, countValue(bornCount) - countValue(stillbornCount));
  const weaned = countValue(weanedCount);
  const fosteredOutCount = Math.max(0, -Math.round(Number(fosteredCount) || 0));
  const died = countValue(diedCount);
  const expectedKitCount = Math.max(0, liveBornCount - fosteredOutCount);
  let unaccountedCount = expectedKitCount - (weaned > 0 ? weaned + died : died);
  if (weaned === 0 && unaccountedCount > 0) unaccountedCount = 0;
  const needsAnswer = unaccountedCount !== 0;
  return {
    liveBornCount,
    weanedCount: weaned,
    fosteredOutCount,
    diedCount: died,
    expectedKitCount,
    needsAnswer,
    unaccountedCount,
    recordCount: needsAnswer ? null : expectedKitCount,
  };
}

/** Reads a litter's stored counts and its own kit records through the same rule. */
export function litterKitCount(
  live: number,
  stillborn: number,
  weaned: number,
  fostered: number | undefined,
  kits: Animal[]
): LitterKitCountResult {
  return survivorCountForLitter(live, stillborn, weaned, fostered, countDiedLitterKits(kits));
}

/** Plain words for a litter whose counts do not add up. */
export function litterKitCountMessage(result: LitterKitCountResult, youngSingular = 'kit'): string {
  if (result.unaccountedCount < 0) {
    return `More ${youngSingular}s are weaned or died than were born alive. Lower Weaned or Died to fit Born alive.`;
  }
  const young = Math.abs(result.unaccountedCount) === 1 ? youngSingular : `${youngSingular}s`;
  return `${result.unaccountedCount} ${young} ${result.unaccountedCount === 1 ? 'is' : 'are'} not accounted for. What happened to the missing ${young}? Record the death, record the foster-out, or set Weaned to 0 if still nursing.`;
}
