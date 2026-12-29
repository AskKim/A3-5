/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Summarises herd conflicts for the workspace and flags import conflicts that need attention.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Builds `AnimalConflictSummary` rows, applies import conflict attention flags and orders conflict cards.
 */

import {
  Animal,
  AnimalConflictKind,
  BiologicalSex,
  EarNumberUniquenessLevel,
  normalizeEarNumberUniqueness,
  normalizeIgnoredConflicts,
  nowIsoUtc,
} from '../models';
import { earNumberGroupKey } from './earNumberTattooCollisions';

export function analyzeWorkspaceAnimalConflicts(
  animals: Animal[],
  options?: { levelForSpecies?: (species: string) => EarNumberUniquenessLevel }
): Map<string, AnimalConflictSummary> {
  const result = new Map<string, AnimalConflictSummary>();

  const bySpecies = new Map<string, Animal[]>();
  for (const a of animals) {
    const spKey = (a.species || '')
      .trim()
      .toLowerCase()
      .replace(/\s*\/\s*/g, '/')
      .replace(/\s+/g, ' ');
    const list = bySpecies.get(spKey) || [];
    list.push(a);
    bySpecies.set(spKey, list);
  }

  for (const speciesGroup of bySpecies.values()) {
    const byId = new Map<string, Animal>();
    const byTattoo = new Map<string, Animal[]>();
    const speciesName = speciesGroup[0]?.species ?? '';
    // Without a resolver the grouping stays species-wide, which is what imports have always used.
    const level: EarNumberUniquenessLevel = options?.levelForSpecies
      ? normalizeEarNumberUniqueness(options.levelForSpecies(speciesName))
      : 'Species';

    for (const a of speciesGroup) {
      byId.set(a.id, a);
      const groupKey = earNumberGroupKey(a, level);
      if (groupKey) {
        const list = byTattoo.get(groupKey) || [];
        list.push(a);
        byTattoo.set(groupKey, list);
      }
    }

    for (const a of speciesGroup) {
      const groupKey = earNumberGroupKey(a, level);
      const duplicateTattooPeers: DuplicateTattooPeer[] = groupKey
        ? (byTattoo.get(groupKey) || [])
            .filter((peer) => peer.id !== a.id)
            .map((peer) => ({
              peer,
              sameSex: peer.sex === a.sex,
            }))
        : [];

      let sireSexMismatch: ParentSexMismatchDetail | null = null;
      if (a.sireId) {
        const sire = byId.get(a.sireId);
        if (sire && sire.id !== a.id && sire.sex !== 'Male') {
          sireSexMismatch = {
            role: 'sire',
            expectedSex: 'Male',
            parent: sire,
            actualSex: sire.sex,
          };
        }
      }

      let damSexMismatch: ParentSexMismatchDetail | null = null;
      if (a.damId) {
        const dam = byId.get(a.damId);
        if (dam && dam.id !== a.id && dam.sex !== 'Female') {
          damSexMismatch = {
            role: 'dam',
            expectedSex: 'Female',
            parent: dam,
            actualSex: dam.sex,
          };
        }
      }

      const conflictKinds: AnimalConflictKind[] = [];
      if (duplicateTattooPeers.length > 0) {
        conflictKinds.push('duplicate_tattoo');
      }
      if (sireSexMismatch || damSexMismatch) {
        conflictKinds.push('parent_sex_mismatch');
      }

      const rawIgnored = normalizeIgnoredConflicts(a.ignoredConflicts);
      const ignoredKinds = conflictKinds.filter((k) => rawIgnored.includes(k));
      const activeKinds = conflictKinds.filter((k) => !ignoredKinds.includes(k));

      const headlineReasons: string[] = [];
      if (duplicateTattooPeers.length > 0) {
        const sameSexCount = duplicateTattooPeers.filter((p) => p.sameSex).length;
        headlineReasons.push(
          sameSexCount > 0
            ? `Duplicate tattoo "${a.tattoo.trim()}" (${sameSexCount} same-sex match${sameSexCount === 1 ? '' : 'es'})`
            : `Duplicate tattoo "${a.tattoo.trim()}" (${duplicateTattooPeers.length} match${duplicateTattooPeers.length === 1 ? '' : 'es'} in species)`
        );
      }
      if (sireSexMismatch) {
        headlineReasons.push(
          `Sire "${sireSexMismatch.parent.name}" is recorded as ${sireSexMismatch.actualSex}`
        );
      }
      if (damSexMismatch) {
        headlineReasons.push(
          `Dam "${damSexMismatch.parent.name}" is recorded as ${damSexMismatch.actualSex}`
        );
      }

      result.set(a.id, {
        animalId: a.id,
        species: a.species,
        duplicateTattooPeers,
        duplicateTattooLevel: level,
        sireSexMismatch,
        damSexMismatch,
        conflictKinds,
        ignoredKinds,
        activeKinds,
        hasAnyConflict: conflictKinds.length > 0,
        hasActiveConflict: activeKinds.length > 0,
        isIgnoredWithSoftWarning: conflictKinds.length > 0 && activeKinds.length === 0,
        headlineReasons,
      });
    }
  }

  return result;
}

/**
 * Flags animals involved in active duplicate-tattoo or parent-sex-mismatch conflicts
 * after an import WITHOUT blocking the import.
 *
 * - If `importedAnimalIds` is provided (merge / platform import), flags imported animals AND any
 *   existing herd peers newly colliding with those imported animals (unless ignored).
 * - If `importedAnimalIds` is omitted (full backup replace), evaluates the entire imported herd.
 */
export function applyImportConflictAttentionFlags(
  animals: Animal[],
  importedAnimalIds?: Set<string>
): ImportConflictFlagResult {
  const summaries = analyzeWorkspaceAnimalConflicts(animals);
  const ts = nowIsoUtc();

  const touchedIds = new Set<string>();
  const newlyFlaggedIds: string[] = [];
  const dupAnimals = new Set<string>();
  const mismatchAnimals = new Set<string>();

  const nextAnimals = animals.map((animal) => {
    const summary = summaries.get(animal.id);
    if (!summary || !summary.hasActiveConflict) {
      return animal;
    }

    const involvesImport =
      !importedAnimalIds ||
      importedAnimalIds.has(animal.id) ||
      summary.duplicateTattooPeers.some((p) => importedAnimalIds.has(p.peer.id)) ||
      (summary.sireSexMismatch ? importedAnimalIds.has(summary.sireSexMismatch.parent.id) : false) ||
      (summary.damSexMismatch ? importedAnimalIds.has(summary.damSexMismatch.parent.id) : false);

    if (!involvesImport) {
      return animal;
    }

    touchedIds.add(animal.id);
    if (summary.activeKinds.includes('duplicate_tattoo')) {
      dupAnimals.add(animal.id);
    }
    if (summary.activeKinds.includes('parent_sex_mismatch')) {
      mismatchAnimals.add(animal.id);
    }

    if (animal.needsAttention) {
      return animal;
    }
    newlyFlaggedIds.push(animal.id);
    return {
      ...animal,
      needsAttention: true,
      _rev: (Number.isFinite(animal._rev) ? Math.floor(animal._rev as number) : 0) + 1,
      updatedAt: animal.updatedAt && animal.updatedAt > ts ? animal.updatedAt : ts,
    };
  });

  const conflictedAnimalIds = Array.from(touchedIds);
  const parts: string[] = [];
  if (dupAnimals.size > 0) {
    parts.push(`${dupAnimals.size} with duplicate ID/tattoo`);
  }
  if (mismatchAnimals.size > 0) {
    parts.push(`${mismatchAnimals.size} with parent sex mismatch`);
  }

  const alertMessage =
    conflictedAnimalIds.length > 0
      ? `Import completed with ${conflictedAnimalIds.length} record(s) needing review (${parts.join(', ')}). Profiles & pedigrees were flagged for attention.`
      : null;

  return {
    animals: nextAnimals,
    newlyFlaggedIds,
    conflictedAnimalIds,
    duplicateTattooAnimalCount: dupAnimals.size,
    parentSexMismatchAnimalCount: mismatchAnimals.size,
    alertMessage,
  };
}

/**
 * The card an import shows about the animals it flagged, built once for both import doors: the
 * platform merge and the snapshot installer. `extraMessage` lets a merge add its own note, and
 * `extraCount` adds the rows it skipped, so the card's number never disagrees with the toast.
 */
export function describeImportConflictCard(
  flagRes: ImportConflictFlagResult,
  extraMessage?: string | null,
  extraCount = 0
): { message: string; speciesNames: string[]; conflictedCount: number } | null {
  const message = [flagRes.alertMessage, extraMessage].filter(Boolean).join(' ');
  if (!message) return null;
  const conflicted = new Set(flagRes.conflictedAnimalIds);
  return {
    message,
    speciesNames: [
      ...new Set(
        flagRes.animals.filter((a) => conflicted.has(a.id)).map((a) => a.species)
      ),
    ],
    conflictedCount: flagRes.conflictedAnimalIds.length + extraCount,
  };
}

/**
 * Ranks animals so Active Conflicts come first, Ignored Soft Warnings second, and clean animals third.
 */
export function getConflictSortPriority(summary: AnimalConflictSummary | undefined): number {
  if (!summary || !summary.hasAnyConflict) return 2;
  if (summary.hasActiveConflict) return 0;
  return 1;
}

/**
 * The animal copy an editor opened on, plus the workspace restore stamp captured at open.
 * The stamp is internal save-guard bookkeeping and is never stored on the animal row.
 */

interface DuplicateTattooPeer {
  peer: Animal;
  sameSex: boolean;
}

interface ParentSexMismatchDetail {
  role: 'sire' | 'dam';
  expectedSex: 'Male' | 'Female';
  parent: Animal;
  actualSex: BiologicalSex;
}

export interface AnimalConflictSummary {
  animalId: string;
  species: string;
  duplicateTattooPeers: DuplicateTattooPeer[];
  /** The grouping this summary used, so the dialog and the species screen can name it. */
  duplicateTattooLevel: EarNumberUniquenessLevel;
  sireSexMismatch: ParentSexMismatchDetail | null;
  damSexMismatch: ParentSexMismatchDetail | null;
  conflictKinds: AnimalConflictKind[];
  ignoredKinds: AnimalConflictKind[];
  activeKinds: AnimalConflictKind[];
  hasAnyConflict: boolean;
  hasActiveConflict: boolean;
  isIgnoredWithSoftWarning: boolean;
  headlineReasons: string[];
}

export interface ImportConflictFlagResult {
  animals: Animal[];
  newlyFlaggedIds: string[];
  conflictedAnimalIds: string[];
  duplicateTattooAnimalCount: number;
  parentSexMismatchAnimalCount: number;
  alertMessage: string | null;
}

