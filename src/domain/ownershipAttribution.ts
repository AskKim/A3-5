/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Builds the one ownership line a pedigree card shows when
 * an animal is co-owned, leased or at stud service. A custom line always wins.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Pure, dependency-free ownership attribution helper for the hidden `ownership` module.
 * A missing or blank arrangement falls back to the sole-owner wording; a missing partner falls back
 * to the owner-only line, so an animal with no arrangement keeps its existing owner display.
 */

/** How an animal is held; `sole` is the default and means no arrangement fields were entered. */
export type OwnershipArrangement = 'sole' | 'co-owned' | 'leased' | 'stud-service';

/** Coerces stored or typed text to an arrangement, or returns the fallback when unknown. */
export function normalizeOwnershipArrangement(
  raw: unknown,
  fallback: OwnershipArrangement = 'sole'
): OwnershipArrangement {
  if (typeof raw !== 'string') return fallback;
  const clean = raw.trim().toLowerCase();
  if (clean === 'sole' || clean === 'owned' || clean === 'sole owner') return 'sole';
  if (clean === 'co-owned' || clean === 'coowned' || clean === 'co owned') return 'co-owned';
  if (clean === 'leased' || clean === 'lease' || clean === 'on lease') return 'leased';
  if (clean === 'stud-service' || clean === 'stud service' || clean === 'stud') {
    return 'stud-service';
  }
  return fallback;
}

/** True only for a real calendar date written as `YYYY-MM-DD`; rolls like 2025-02-31 fail. */
export function isValidOwnershipReturnDate(raw: string): boolean {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(raw.trim());
  if (!match) return false;
  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  if (month < 1 || month > 12 || day < 1 || day > 31) return false;
  const date = new Date(Date.UTC(year, month - 1, day));
  return (
    date.getUTCFullYear() === year &&
    date.getUTCMonth() === month - 1 &&
    date.getUTCDate() === day
  );
}

/** One-line attribution shown on the pedigree card; blank when there is nothing to say. */
export function formatOwnershipAttribution(params: {
  arrangement: OwnershipArrangement;
  primaryOwner: string;
  partnerName?: string;
  customLine?: string;
}): string {
  const custom = (params.customLine || '').trim();
  if (custom) return custom;

  const owner = (params.primaryOwner || '').trim();
  const partner = (params.partnerName || '').trim();
  const ownerPart = owner ? `Owned by ${owner}` : '';

  let partnerPart = '';
  if (partner) {
    switch (params.arrangement) {
      case 'co-owned':
        partnerPart = `Co-owned with ${partner}`;
        break;
      case 'leased':
        partnerPart = `Leased to ${partner}`;
        break;
      case 'stud-service':
        partnerPart = `Stud service: ${partner}`;
        break;
      default:
        partnerPart = '';
    }
  }

  if (ownerPart && partnerPart) return `${ownerPart} / ${partnerPart}`;
  return ownerPart || partnerPart;
}

/** Attribution line for an animal record; blank when the animal has no arrangement. */
export function ownershipLine(subject: {
  ownershipArrangement?: OwnershipArrangement;
  ownerName?: string;
  ownershipPartnerName?: string;
  ownershipAttributionLine?: string;
}): string {
  const hasArrangement =
    Boolean(subject.ownershipArrangement) ||
    Boolean((subject.ownershipPartnerName || '').trim()) ||
    Boolean((subject.ownershipAttributionLine || '').trim());
  if (!hasArrangement) return '';
  return formatOwnershipAttribution({
    arrangement: subject.ownershipArrangement ?? 'sole',
    primaryOwner: subject.ownerName || '',
    partnerName: subject.ownershipPartnerName || '',
    customLine: subject.ownershipAttributionLine || '',
  });
}
