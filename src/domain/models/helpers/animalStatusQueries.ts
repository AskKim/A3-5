/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Animal status, herd membership, cull, sale and availability queries and normalization.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Moved verbatim out of `src/domain/models/helpers.ts` (R10(a)); the barrel re-exports them.
 */

import type { AnimalStatus, CullKind } from '../primitives';
import type { Animal } from '../herdRecords';

/**
 * Returns true when an animal is archived (out of active herd tasks while kept for pedigree history).
 */
export function isAnimalArchived(
  animal: Partial<Pick<Animal, 'archived' | 'status'>> | undefined | null
): boolean {
  if (!animal) return false;
  if (
    animal.status === 'Archived' ||
    animal.status === 'Deceased' ||
    animal.status === 'Sold'
  ) {
    return true;
  }
  return Boolean(animal.archived);
}

/**
 * Formats a stored animal count with the Active/Archived split the Herd screen shows, so a restore
 * sentence never names the total row count as if it were the Active herd.
 */
export function formatAnimalCountsByHerd(
  animals: ReadonlyArray<Partial<Pick<Animal, 'archived' | 'status'>>>
): string {
  const archived = animals.filter((animal) => isAnimalArchived(animal)).length;
  const active = animals.length - archived;
  return `${animals.length} animal${animals.length === 1 ? '' : 's'} (${active} active, ${archived} archived)`;
}

/**
 * The short mark a chore shows beside a linked animal's name: `Sold` or `Archived` once the
 * animal has left the herd, and `''` while it is still active. Deleted-animal markers read
 * `Archived` because the stub keeps that status.
 */
export function linkedAnimalStatusLabel(
  animal: Partial<Pick<Animal, 'archived' | 'status'>> | undefined | null
): '' | 'Sold' | 'Archived' {
  if (!animal) return '';
  if (animal.status === 'Sold') return 'Sold';
  return isAnimalArchived(animal) ? 'Archived' : '';
}

/**
 * True for the marker that a delete leaves in place of an animal (DEF-DEL-INUSE). The record is gone;
 * the row stays so the pedigrees, breedings and offspring above and below it still read. A marker is
 * never treated as an incomplete record: no ARBA blocker and no missing-field warning.
 */
export function isDeletedAnimalStub(
  animal: Partial<Pick<Animal, 'deletedAtIso'>> | undefined | null
): boolean {
  return Boolean(animal?.deletedAtIso);
}

/**
 * Which cull a flagged animal carries. An older flagged record with no kind is a soft cull: the
 * copy that wrote it read "Cull / Breeding Removal", and a sale is the reversible reading.
 */
export function normalizeCullKind(raw?: string | null): CullKind {
  return (raw || '').trim().toLowerCase() === 'hard' ? 'Hard' : 'Soft';
}

/**
 * The cull an animal is marked for, or `null` when it is not flagged. The kind survives archiving,
 * so a finished hard cull still reads as a hard cull on its profile.
 */
export function getCullKind(
  animal: Partial<Pick<Animal, 'culled' | 'cullKind'>> | undefined | null
): CullKind | null {
  if (!animal?.culled) return null;
  return normalizeCullKind(animal.cullKind);
}

/**
 * Returns true while a culled animal is still in the working herd and waiting to leave it — a soft
 * cull waits to be sold, a hard cull waits to be finished. An archived animal is no longer pending.
 */
export function isAnimalCullPending(
  animal: Partial<Pick<Animal, 'culled' | 'cullKind' | 'archived' | 'status'>> | undefined | null
): boolean {
  if (!animal?.culled) return false;
  return !isAnimalArchived(animal);
}

/**
 * The one rule for "in the herd": the record has not been archived, sold or marked deceased.
 * A retired animal is still in the herd until its owner archives it. A cull flag alone never removes an animal, because a soft cull is still breeding stock
 * until it is sold and a hard cull is still there until it is finished. Every count and every
 * breeding list reads this; `isAnimalActive` is narrower on purpose and is only the Herd screen's
 * Active tab, which must not overlap the Cull tab beside it.
 */
export function isAnimalInHerd(
  animal: Partial<Pick<Animal, 'archived' | 'status'>> | undefined | null
): boolean {
  return !isAnimalArchived(animal);
}

/**
 * Returns true when an animal is considered active: in the working herd, not archived, sold,
 * deceased, or waiting on a cull. A retired animal is active until it is archived.
 */
export function isAnimalActive(
  animal:
    | Partial<Pick<Animal, 'archived' | 'status' | 'culled' | 'cullKind'>>
    | undefined
    | null
): boolean {
  if (!animal) return false;
  return !isAnimalArchived(animal) && !isAnimalCullPending(animal);
}

/**
 * Whether an archived record may come back to the herd. A finished sale can, because the record is
 * the animal's own history and a buyer may return it; a finished hard cull cannot, because the
 * animal was terminated and must never re-enter breeding stock.
 */
export function canRestoreToHerd(
  animal: Partial<Pick<Animal, 'culled' | 'cullKind'>> | undefined | null
): boolean {
  return getCullKind(animal) !== 'Hard';
}

/**
 * Returns true when an animal may be offered as a parent. Only a retired animal is out of breeding,
 * and only an archived one is out of the herd: a cull flag alone keeps the animal in the breeding
 * pool until the cull is actually done, because many breeders keep using an animal they have
 * flagged for sale. A per-user setting for whether cull-flagged animals are offered may come later.
 */
export function isAnimalAvailableForBreeding(
  animal:
    | Partial<Pick<Animal, 'archived' | 'status' | 'culled' | 'cullKind'>>
    | undefined
    | null
): boolean {
  if (!animal) return false;
  if (animal.status === 'Retired') return false;
  return !isAnimalArchived(animal);
}

/**
 * The pedigree subject a route opens on when no selection is stored: the first live animal in herd
 * order, and the first animal only when every animal is archived.
 *
 * One selector for both callers — the screen's `subject` and the store's COI map — so the drawn tree
 * and the Wright COI figure can never describe two different animals.
 */
export function selectDefaultPedigreeSubjectId(animals: readonly Animal[]): string | null {
  if (animals.length === 0) return null;
  const firstLive = animals.find((animal) => !isAnimalArchived(animal));
  return (firstLive ?? animals[0]).id;
}

/**
 * Returns true when an animal is actively listed For Sale and eligible for public showcase export
 * (excludes Sold, Deceased, Archived records and pedigree-only Reference stubs).
 */
export function isAnimalAvailableForSale(
  animal:
    | Partial<Pick<Animal, 'forSale' | 'archived' | 'status' | 'ownershipType'>>
    | undefined
    | null
): boolean {
  if (!animal || !animal.forSale) return false;
  if (
    animal.status === 'Sold' ||
    animal.status === 'Deceased' ||
    animal.status === 'Archived' ||
    animal.archived
  ) {
    return false;
  }
  if (animal.ownershipType === 'Reference') return false;
  return true;
}

/**
 * Normalizes imported or legacy livestock status strings and boolean flags into canonical `AnimalStatus`.
 */
export function normalizeAnimalStatus(
  rawStatus?: string,
  archivedFlag?: unknown,
  activeFlag?: unknown
): AnimalStatus {
  const s = (rawStatus || '').trim().toLowerCase();
  if (s) {
    if (/\b(?:dead|deceased|died|culled|cull|butchered|harvested|euthanized|lost)\b/.test(s)) {
      return 'Deceased';
    }
    if (/\b(?:sold|sale|transferred|marketed)\b/.test(s)) {
      return 'Sold';
    }
    // Only the explicit retired word is a Retired status. Reference, ancestor, pedigree,
    // historical and external describe where a record came from, not a keeper's status choice.
    if (/\bretired\b/.test(s)) {
      return 'Retired';
    }
    if (/\b(?:archived|inactive|not active|non-active|gone|pet)\b/.test(s)) {
      return 'Archived';
    }
    if (/\b(?:junior|weanling|nursing|jr)\b/.test(s)) {
      return 'Junior';
    }
    // `Kit` was never recognized here, so every kit read back from the database fell through to the
    // `Active` default and the Kits chip counted zero.
    if (/\bkit\b/.test(s)) {
      return 'Kit';
    }
    if (s === 'active') {
      return 'Active';
    }
  }

  if (archivedFlag === true || /^(?:1|true|yes|y)$/i.test(String(archivedFlag ?? '').trim())) {
    return 'Archived';
  }
  if (activeFlag === false || /^(?:0|false|no|n)$/i.test(String(activeFlag ?? '').trim())) {
    return 'Archived';
  }
  return 'Active';
}
