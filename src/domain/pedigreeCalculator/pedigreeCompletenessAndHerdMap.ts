/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Summarises how complete a pedigree is and builds the species herd map.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Completeness counts, species herd map and cycle-creation check.
 */

import { Animal, isSameSpecies } from '../models';
import { CoiAnalysis } from './coiRisk';
export interface PedigreeCompletenessSummary {
  known3Gen: number;
  max3Gen: number;
  known4Gen: number;
  max4Gen: number;
  percent3Gen: number;
  isSparsePedigree: boolean;
  isIncompleteZeroOutcross: boolean;
}

/**
 * Summarizes recorded pedigree depth alongside a `CoiAnalysis` so breeders can distinguish
 * a true outcross (complete 3-generation pedigree with 0% overlap) from an incomplete pedigree
 * that simply lacks ancestor records.
 */
export function getPedigreeCompletenessSummary(
  coi: Pick<CoiAnalysis, 'coiPercent' | 'knownAncestorsIn3Gen' | 'knownAncestorsIn4Gen' | 'hasPedigreeCycle'>
): PedigreeCompletenessSummary {
  const max3Gen = 14;
  const max4Gen = 30;
  const known3Gen = Math.max(0, Math.min(max3Gen, coi.knownAncestorsIn3Gen || 0));
  const known4Gen = Math.max(0, Math.min(max4Gen, coi.knownAncestorsIn4Gen || 0));
  const percent3Gen = Math.round((known3Gen / max3Gen) * 100);
  const isIncompleteZeroOutcross =
    !coi.hasPedigreeCycle && (coi.coiPercent || 0) <= 0.0001 && known3Gen < max3Gen;
  return {
    known3Gen,
    max3Gen,
    known4Gen,
    max4Gen,
    percent3Gen,
    isSparsePedigree: known3Gen < 6,
    isIncompleteZeroOutcross,
  };
}

/**
 * Builds an ID lookup map strictly scoped to a single livestock species.
 */
export function buildSpeciesHerdMap(
  animals: Animal[],
  speciesName: string
): Map<string, Animal> {
  const map = new Map<string, Animal>();
  for (const animal of animals) {
    if (isSameSpecies(animal.species, speciesName)) {
      map.set(animal.id, animal);
    }
  }
  return map;
}

/**
 * Checks whether assigning `candidateAncestorId` as a parent of `childId` would introduce a cycle.
 */
export function wouldCreateCycle(
  childId: string,
  candidateAncestorId: string,
  herdById: Map<string, Animal>
): boolean {
  if (!childId || !candidateAncestorId) return false;
  if (childId === candidateAncestorId) return true;

  const visited = new Set<string>();
  const stack = [candidateAncestorId];

  while (stack.length > 0) {
    const curr = stack.pop();
    if (curr === undefined) break;
    if (curr === childId) return true;
    if (visited.has(curr)) continue;
    visited.add(curr);

    const rec = herdById.get(curr);
    if (!rec) continue;
    if (rec.sireId && herdById.has(rec.sireId)) stack.push(rec.sireId);
    if (rec.damId && herdById.has(rec.damId)) stack.push(rec.damId);
  }
  return false;
}
