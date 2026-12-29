/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Finds missing or impossible animal details and duplicate-identity problems.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Collects animal structure and conflict issues for the health report.
 */

import { analyzeWorkspaceAnimalConflicts } from '../animalConflicts';
import {
  Animal,
  SpeciesProfile,
  WorkspaceSnapshot,
  isSameSpecies,
} from '../models';
import { buildSpeciesHerdMap, wouldCreateCycle } from '../pedigreeCalculator';
import {
  HealthIssue,
  safeStr,
  collectUsedSpeciesNames,
} from './shared';

export function collectAnimalStructureIssues(
  snapshot: WorkspaceSnapshot,
  rawSpeciesProfiles: SpeciesProfile[],
  rawAnimals: Animal[],
  issues: HealthIssue[]
): { configuredKeys: Set<string>; missingSpecies: string[]; allById: Map<string, Animal> } {
  // 1. Duplicate species profiles (case-insensitive)
  const seenSpeciesKeys = new Map<string, SpeciesProfile[]>();
  for (const sp of rawSpeciesProfiles) {
    const key = safeStr(sp.name).trim().toLowerCase();
    if (!key) continue;
    const arr = seenSpeciesKeys.get(key) || [];
    arr.push(sp);
    seenSpeciesKeys.set(key, arr);
  }
  const duplicateSpeciesNames: string[] = [];
  for (const arr of seenSpeciesKeys.values()) {
    if (arr.length > 1) {
      duplicateSpeciesNames.push(safeStr(arr[0].name).trim());
    }
  }
  if (duplicateSpeciesNames.length > 0) {
    issues.push({
      code: 'DUPLICATE_SPECIES_PROFILE',
      severity: 'warn',
      autoRepairable: true,
      count: duplicateSpeciesNames.length,
      title: `Duplicate species profile(s): ${duplicateSpeciesNames.join(', ')}`,
      detail: 'Two species profiles share the same name; merging keeps records unified under one hub.',
    });
  }

  // 2. Records belonging to a species missing from speciesProfiles (hidden from Home / UI)
  const configuredKeys = new Set(
    rawSpeciesProfiles.map((sp) => safeStr(sp.name).trim().toLowerCase()).filter(Boolean)
  );
  const usedSpecies = collectUsedSpeciesNames(snapshot);
  const missingSpecies = usedSpecies.filter((name) => !configuredKeys.has(name.toLowerCase()));
  if (missingSpecies.length > 0) {
    issues.push({
      code: 'ORPHANED_SPECIES',
      severity: 'error',
      autoRepairable: true,
      count: missingSpecies.length,
      title: `Records found for unconfigured species: ${missingSpecies.join(', ')}`,
      detail: 'Creating missing species hubs makes those hidden animals, breedings, and tasks visible again.',
    });
  }

  // 3. Animal parent links (dangling, cross-species, or cyclic) + negative/non-finite numeric values
  const allById = new Map(rawAnimals.map((a) => [a.id, a]));
  const herdMapsBySpecies = new Map<string, Map<string, Animal>>();
  for (const a of rawAnimals) {
    const spName = safeStr(a.species);
    const key = spName.trim().toLowerCase();
    if (!herdMapsBySpecies.has(key)) {
      herdMapsBySpecies.set(key, buildSpeciesHerdMap(rawAnimals, spName));
    }
  }

  let danglingCount = 0;
  let crossSpeciesCount = 0;
  let cyclicCount = 0;
  let negativeFieldCount = 0;

  for (const animal of rawAnimals) {
    const w = Number(animal.weightGrams);
    const l = Number(animal.legsCount);
    const s = Number(animal.salePriceCents ?? 0);
    const p = Number(animal.purchaseCostCents ?? 0);
    if (
      !Number.isFinite(w) ||
      w < 0 ||
      !Number.isFinite(l) ||
      l < 0 ||
      !Number.isFinite(s) ||
      s < 0 ||
      !Number.isFinite(p) ||
      p < 0
    ) {
      negativeFieldCount++;
    }
    const herdMap = herdMapsBySpecies.get(safeStr(animal.species).trim().toLowerCase()) || new Map();

    for (const parentId of [animal.sireId, animal.damId]) {
      if (!parentId || typeof parentId !== 'string') continue;
      const parent = allById.get(parentId);
      if (!parent) {
        danglingCount++;
      } else if (!isSameSpecies(safeStr(parent.species), safeStr(animal.species))) {
        crossSpeciesCount++;
      } else if (parent.id === animal.id || wouldCreateCycle(animal.id, parent.id, herdMap)) {
        // Because animal already points to parent, if parent's ancestors reach animal.id, a cycle exists!
        cyclicCount++;
      }
    }
  }

  if (danglingCount > 0) {
    issues.push({
      code: 'DANGLING_PARENT_LINK',
      severity: 'warn',
      autoRepairable: true,
      count: danglingCount,
      title: `${danglingCount} dangling parent link(s) pointing to deleted/missing animals`,
      detail: 'Auto-repair saves the old ID into Rabbit Note and clears the broken pointer cleanly.',
    });
  }
  if (crossSpeciesCount > 0) {
    issues.push({
      code: 'CROSS_SPECIES_PARENT_LINK',
      severity: 'error',
      autoRepairable: true,
      count: crossSpeciesCount,
      title: `${crossSpeciesCount} cross-species parent link(s)`,
      detail: 'Auto-repair documents the mismatched parent in Rabbit Note and unlinks it safely.',
    });
  }
  if (cyclicCount > 0) {
    issues.push({
      code: 'CYCLIC_PARENT_LINK',
      severity: 'error',
      autoRepairable: true,
      count: cyclicCount,
      title: `${cyclicCount} circular ancestor loop(s) in pedigree links`,
      detail: 'Circular ancestry loops break tree rendering; auto-repair breaks the loop safely with a note.',
    });
  }
  if (negativeFieldCount > 0) {
    issues.push({
      code: 'NEGATIVE_NUMERIC_FIELD',
      severity: 'warn',
      autoRepairable: true,
      count: negativeFieldCount,
      title: `${negativeFieldCount} animal(s) with negative weight or leg count`,
      detail: 'Resets negative numbers to 0 so weight & leg summaries compute properly.',
    });
  }

  // 3b. Warning-only checks: Duplicate within-species IDs/tattoos & parent sex mismatches
  const conflictSummaries = analyzeWorkspaceAnimalConflicts(rawAnimals);
  const dupGroups = new Map<string, { species: string; tattoo: string; count: number; sameSexCollision: boolean }>();
  let duplicateTattooAnimalsCount = 0;
  let parentSexMismatchCount = 0;
  let femaleSireCount = 0;
  let maleDamCount = 0;
  let unknownParentSexCount = 0;

  for (const animal of rawAnimals) {
    const summary = conflictSummaries.get(animal.id);
    if (!summary) continue;

    if (summary.duplicateTattooPeers.length > 0) {
      duplicateTattooAnimalsCount++;
      const cleanTat = safeStr(animal.tattoo).trim();
      const groupKey = `${safeStr(animal.species).trim().toLowerCase()}::${cleanTat.toLowerCase()}`;
      const existingGroup = dupGroups.get(groupKey);
      const hasSameSex = summary.duplicateTattooPeers.some((p) => p.sameSex);
      if (existingGroup) {
        existingGroup.count++;
        if (hasSameSex) existingGroup.sameSexCollision = true;
      } else {
        dupGroups.set(groupKey, {
          species: safeStr(animal.species).trim() || 'Unknown',
          tattoo: cleanTat,
          count: 1,
          sameSexCollision: hasSameSex,
        });
      }
    }

    if (summary.sireSexMismatch) {
      parentSexMismatchCount++;
      if (summary.sireSexMismatch.actualSex === 'Female') femaleSireCount++;
      else unknownParentSexCount++;
    }
    if (summary.damSexMismatch) {
      parentSexMismatchCount++;
      if (summary.damSexMismatch.actualSex === 'Male') maleDamCount++;
      else unknownParentSexCount++;
    }
  }

  if (duplicateTattooAnimalsCount > 0) {
    const sampleGroups = Array.from(dupGroups.values())
      .slice(0, 3)
      .map((g) => `${g.species}: "${g.tattoo}" (${g.count}x)`)
      .join(', ');
    issues.push({
      code: 'DUPLICATE_SPECIES_TATTOO',
      severity: 'warn',
      autoRepairable: false,
      count: dupGroups.size,
      title: `${dupGroups.size} duplicate ID/tattoo group(s) across ${duplicateTattooAnimalsCount} animal(s) within the same species`,
      detail: `Left untouched for zero data loss (${sampleGroups}${dupGroups.size > 3 ? ', ...' : ''}). Review or filter by Conflicts in Herd to verify or ignore.`,
    });
  }

  if (parentSexMismatchCount > 0) {
    const mismatchParts: string[] = [];
    if (femaleSireCount > 0) mismatchParts.push(`${femaleSireCount} female recorded as Sire`);
    if (maleDamCount > 0) mismatchParts.push(`${maleDamCount} male recorded as Dam`);
    if (unknownParentSexCount > 0) mismatchParts.push(`${unknownParentSexCount} Unknown-sex parent link(s)`);
    issues.push({
      code: 'PARENT_SEX_MISMATCH',
      severity: 'warn',
      autoRepairable: false,
      count: parentSexMismatchCount,
      title: `${parentSexMismatchCount} parent sex mismatch(es) (${mismatchParts.join(', ')})`,
      detail:
        'Left untouched so imported pedigrees stay intact. Open Herd -> Conflicts to correct parent sex or unlink mismatched parents.',
    });
  }

  return { configuredKeys, missingSpecies, allById };
}

