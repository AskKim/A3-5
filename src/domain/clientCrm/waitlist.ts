/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Matches waitlist buyers to animals that fit their request.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * `findWaitlistMatches` over waitlist entries and available animals.
 */

import {
  Animal,
  AnimalReservation,
  BreedingRecord,
  formatReadableDate,
  isAnimalInHerd,
  isSameSpecies,
  WaitlistEntry,
  WaitlistMatchCandidate,
} from './shared';

export function findWaitlistMatches(
  entry: WaitlistEntry,
  animals: readonly Animal[],
  breedings: readonly BreedingRecord[],
  existingReservations: readonly AnimalReservation[]
): WaitlistMatchCandidate[] {
  const reservedAnimalIds = new Set<string>();
  for (const res of existingReservations) {
    if (res.status === 'Cancelled') continue;
    if (res.animalId) reservedAnimalIds.add(res.animalId);
  }

  const wantBreed = entry.desiredBreed.trim().toLowerCase();
  const wantVariety = entry.desiredVariety.trim().toLowerCase();
  const wantSex = entry.preferredSex;
  const candidates: WaitlistMatchCandidate[] = [];

  for (const a of animals) {
    if (!isSameSpecies(a.species, entry.species)) continue;
    if (!isAnimalInHerd(a)) {
      continue;
    }
    if (reservedAnimalIds.has(a.id)) continue;

    let score = 0;
    const reasons: string[] = [];

    if (wantSex === 'Any' || a.sex === wantSex) {
      score += wantSex === 'Any' ? 1 : 25;
      if (wantSex !== 'Any') reasons.push(`Matches ${wantSex} sex`);
    } else {
      continue;
    }

    const aBreed = (a.breed || '').trim().toLowerCase();
    const aVariety = (a.variety || '').trim().toLowerCase();

    if (wantBreed) {
      if (aBreed === wantBreed) {
        score += 40;
        reasons.push('Exact breed match');
      } else if (aBreed.includes(wantBreed) || wantBreed.includes(aBreed)) {
        score += 20;
        reasons.push('Partial breed match');
      } else {
        continue;
      }
    }

    if (wantVariety) {
      if (aVariety === wantVariety) {
        score += 25;
        reasons.push('Exact variety match');
      } else if (aVariety.includes(wantVariety) || wantVariety.includes(aVariety)) {
        score += 12;
        reasons.push('Partial variety match');
      }
    }

    if (reasons.length === 0) {
      reasons.push('Available in herd');
    }

    candidates.push({
      kind: 'animal',
      id: a.id,
      label: `${a.name}${a.tattoo ? ` (#${a.tattoo})` : ''}`,
      sublabel: `${a.breed || 'Unlisted breed'}${a.variety ? ` · ${a.variety}` : ''} · ${a.sex}`,
      score,
      reasons,
    });
  }

  for (const b of breedings) {
    if (!isSameSpecies(b.species, entry.species)) continue;
    if (b.status === 'Missed' || b.status === 'Weaned') continue;
    let score = entry.preferredBreedingId === b.id ? 60 : 15;
    const reasons: string[] = [];
    if (entry.preferredBreedingId === b.id) {
      reasons.push('Preferred pairing');
    } else {
      reasons.push(`Active ${b.status.toLowerCase()} pairing`);
    }
    if (b.expectedDueDateIso) {
      reasons.push(`Due ${formatReadableDate(b.expectedDueDateIso)}`);
    }
    candidates.push({
      kind: 'breeding',
      id: b.id,
      label: `${b.sireName || 'Sire'} × ${b.damName || 'Dam'}`,
      sublabel: `${b.status}${b.expectedDueDateIso ? ` · Due ${formatReadableDate(b.expectedDueDateIso)}` : ''}`,
      score,
      reasons,
    });
  }

  return candidates.sort((a, b) => b.score - a.score || a.label.localeCompare(b.label)).slice(0, 8);
}

/**
 * Exports buyer contacts for one species to UTF-8 BOM RFC-4180 CSV.
 */
