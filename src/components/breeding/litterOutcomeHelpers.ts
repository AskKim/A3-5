/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Pure helpers for the litter outcome dialog: the inheritance sentence and the kit draft rows.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Moved verbatim out of `useBreedingBindings.tsx` so the hook modules stay small. The draft-row
 * builder now takes the herd map and species profile as arguments instead of closing over them.
 */

import type { LitterOffspringDraft } from '../../domain/animalConflicts';
import {
  Animal,
  applyAnimalNamePrefix,
  BreedingRecord,
} from '../../domain/models';
import type { ActiveSpeciesData } from '../../hooks/workspaceStore/storeFacades';

/**
 * Explains the inheritance the litter creator already applies: breed from the dam then the sire,
 * colour / variety from the dam then the sire.
 */
export function describeKitInheritance(dam?: Animal, sire?: Animal, offspringLabel = 'Kit'): string {
  const young = (offspringLabel || 'kit').trim().toLowerCase() || 'kit';
  const damBreed = (dam?.breed || '').trim();
  const sireBreed = (sire?.breed || '').trim();
  const damVariety = (dam?.variety || '').trim();
  const sireVariety = (sire?.variety || '').trim();
  const breedPart = damBreed
    ? `breed from the dam (${damBreed})`
    : sireBreed
      ? `breed from the sire (${sireBreed})`
      : '';
  const varietyPart = damVariety
    ? `colour / variety from the dam (${damVariety})`
    : sireVariety
      ? `colour / variety from the sire (${sireVariety})`
      : '';
  if (breedPart && varietyPart) {
    return `Each ${young} inherits ${breedPart} and ${varietyPart}.`;
  }
  if (breedPart) {
    return `Each ${young} inherits ${breedPart}. No colour / variety is recorded on the parents yet.`;
  }
  if (varietyPart) {
    return `Each ${young} inherits ${varietyPart}. No breed is recorded on the parents yet.`;
  }
  return `No breed or colour / variety is recorded on the parents yet — finish these on the Herd page.`;
}

export function buildLitterDraftRows(
  rec: BreedingRecord,
  rawValue: string,
  prev: LitterOffspringDraft[],
  existingKits: Animal[],
  herdById: ActiveSpeciesData['herdById'],
  speciesProfile: ActiveSpeciesData['speciesProfile']
): LitterOffspringDraft[] {
  const parsed = Math.min(16, Math.max(0, Math.round(Number(rawValue) || 0)));
  if (parsed === 0) return [];
  const dam = herdById.get(rec.damId);
  const tatPrefix = (dam?.tattoo || speciesProfile.name.slice(0, 3).toUpperCase()).slice(0, 6);
  const next: LitterOffspringDraft[] = [];
  for (let i = 1; i <= parsed; i++) {
    const existingRow = prev[i - 1];
    const savedKit = existingKits[i - 1];
    if (existingRow) {
      next.push({ ...existingRow, index: i - 1 });
    } else if (savedKit) {
      next.push({
        index: i - 1,
        name: savedKit.name,
        tattoo: savedKit.tattoo,
        sex: savedKit.sex,
      });
    } else {
      next.push({
        index: i - 1,
        name: applyAnimalNamePrefix(
          `${rec.damName} ${speciesProfile.offspringLabel} #${i}`,
          speciesProfile.defaultAnimalPrefix
        ),
        tattoo: `${tatPrefix}-K${i}`,
        sex: i % 2 === 0 ? 'Male' : 'Female',
      });
    }
  }
  return next;
}
