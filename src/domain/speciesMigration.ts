/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Moves animals and their linked herd records from one species to another.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Pure TypeScript Cross-Species Animal & Herd Migration Engine (`src/domain/speciesMigration.ts`).
 *
 * Supports:
 * 1. Single-animal migration (`Move Species`)
 * 2. Multi-select pedigree-family migration (selected animals + their parents/ancestors +
 *    offspring/descendants + additional co-parents & pedigree ancestors linked to those offspring)
 * 3. Full-species bulk migration (`Migrate All` across ALL statuses and ALL species-scoped
 *    photos, care logs, chores, breedings, cages/pens, and show events)
 *
 * CROSS-PLATFORM MIGRATION GUARDRAIL:
 * Zero browser DOM (`window`, `document`) dependencies; portable directly into Expo / React Native.
 */

import {
  Animal,
  AnimalPhoto,
  WorkspaceSnapshot,
  WorkspaceTask,
  BreedingRecord,
  CageLocation,
  CareLog,
  generateUuid,
  isSameSpecies,
  nowIsoUtc,
  PREDEFINED_SPECIES_PRESETS,
  resolveSpeciesProfile,
  ShowEvent,
  SpeciesProfile,
} from './models';
import { countAllSpeciesRecords } from './models';
import { bumpRecordRevision } from './syncOutbox';
import {
  formatCustomFieldValue,
  type AnimalCustomFieldsMap,
  type CustomFieldDefinition,
} from './customSpeciesFields';

export interface SpeciesMigrationResult {
  snapshot: WorkspaceSnapshot;
  sourceSpecies: string;
  targetSpecies: string;
  animalsMigrated: number;
  photosMigrated: number;
  careLogsMigrated: number;
  tasksMigrated: number;
  breedingsMigrated: number;
  cagesMigratedOrAdded: number;
  showsUpdated: number;
  feedBatchesMigrated: number;
  feedAllocationsMigrated: number;
  createdTargetProfile: boolean;
  /** Migrated animals that still reference a sire/dam staying in another species (will reconnect if those parents are migrated too). */
  splitParentLinksCount: number;
  /** Breedings left in the source species because one parent was migrated and the other parent was not. */
  splitBreedingsCount: number;
  /** Linked records whose secondary link (breeding, feed batch, cage, youth book) stayed in another species. */
  splitLinkedRecordsCount: number;
  /** Total records of any type remaining in `sourceSpecies` after this migration. */
  remainingSourceRecordsCount: number;
  /** Animals remaining in `sourceSpecies` after this migration. */
  remainingSourceAnimalsCount: number;
}

export interface SpeciesMigrationOptions {
  /** When true, moves 100% of animals (all statuses) AND all chores, cages, breedings, shows, photos, and logs in `sourceSpeciesName`. */
  migrateEntireSpecies?: boolean;
  /** Explicit source species name (required when `migrateEntireSpecies` is true and animal count may be 0). */
  sourceSpeciesName?: string;
}

const MIGRATED_CUSTOM_FIELD_HEADING = 'Custom fields kept from the previous species:';

/**
 * Keeps every unmapped custom-field value on the animal and copies it into the Memo so it stays
 * visible after a species change. Mapped fields (defined on the target species) stay in the bag only.
 */
function preserveUnmappedCustomFields(
  animal: Animal,
  targetFieldIds: ReadonlySet<string>,
  sourceDefs: readonly CustomFieldDefinition[]
): { customFields?: AnimalCustomFieldsMap; notes: string } {
  const customFields = animal.customFields;
  if (!customFields) return { notes: animal.notes };
  const sourceDefById = new Map(sourceDefs.map((def) => [def.id, def]));
  const unmappedLines: string[] = [];
  for (const [fieldId, value] of Object.entries(customFields)) {
    if (!fieldId || targetFieldIds.has(fieldId)) continue;
    if (typeof value === 'string' && !value.trim()) continue;
    const def = sourceDefById.get(fieldId);
    const label = def?.label?.trim() || fieldId;
    const formatted = def
      ? formatCustomFieldValue(def, value)
      : typeof value === 'boolean'
        ? value
          ? 'Yes'
          : 'No'
        : String(value).trim();
    if (!formatted) continue;
    unmappedLines.push(`- ${label}: ${formatted}`);
  }
  if (unmappedLines.length === 0) return { customFields, notes: animal.notes };
  const existingNotes = animal.notes ?? '';
  const missingLines = unmappedLines.filter((line) => !existingNotes.includes(line));
  if (missingLines.length === 0) return { customFields, notes: existingNotes };
  const block = `${MIGRATED_CUSTOM_FIELD_HEADING}\n${missingLines.join('\n')}`;
  const notes = existingNotes.trim()
    ? `${existingNotes.trimEnd()}\n\n${block}`
    : block;
  return { customFields, notes };
}

interface PedigreeFamilyExpansion {
  directIds: string[];
  ancestorIds: string[];
  descendantIds: string[];
  linkedCoParentAndRelativeIds: string[];
  allExpandedIds: string[];
  expandedAnimals: Animal[];
}

/**
 * Expands a user-selected set of animals inside `sourceSpecies` to include:
 * - Their parents & ancestors (`sireId`, `damId` recursively)
 * - Their offspring & descendants (children where `sireId` or `damId` matches, recursively)
 * - Any additional co-parents (and their pedigree ancestors) linked to those offspring
 *
 * Only expands through animals currently in `sourceSpecies` so unrelated species are never touched.
 */
export function expandPedigreeFamilyInSpecies(
  allAnimals: Animal[],
  selectedIds: string[],
  sourceSpecies: string
): PedigreeFamilyExpansion {
  const speciesAnimals = allAnimals.filter((a) => isSameSpecies(a.species, sourceSpecies));
  const byId = new Map(speciesAnimals.map((a) => [a.id, a]));
  const childrenByParentId = new Map<string, Animal[]>();

  for (const a of speciesAnimals) {
    if (a.sireId && byId.has(a.sireId)) {
      const list = childrenByParentId.get(a.sireId) || [];
      list.push(a);
      childrenByParentId.set(a.sireId, list);
    }
    if (a.damId && byId.has(a.damId) && a.damId !== a.sireId) {
      const list = childrenByParentId.get(a.damId) || [];
      list.push(a);
      childrenByParentId.set(a.damId, list);
    }
  }

  const directIds: string[] = [];
  const directSet = new Set<string>();
  for (const id of selectedIds) {
    if (byId.has(id) && !directSet.has(id)) {
      directSet.add(id);
      directIds.push(id);
    }
  }

  // 1. Descendants (offspring, grand-offspring, ...) downward from direct selection
  const descendantSet = new Set<string>();
  const downQueue = [...directIds];
  const visitedDown = new Set<string>(directIds);
  while (downQueue.length > 0) {
    const currId = downQueue.shift();
    if (!currId) break;
    const children = childrenByParentId.get(currId) || [];
    for (const child of children) {
      if (!visitedDown.has(child.id)) {
        visitedDown.add(child.id);
        if (!directSet.has(child.id)) {
          descendantSet.add(child.id);
        }
        downQueue.push(child.id);
      }
    }
  }

  // 2. Direct ancestors upward from direct selection
  const directAncestorSet = new Set<string>();
  const upDirectQueue = [...directIds];
  const visitedUpDirect = new Set<string>(directIds);
  while (upDirectQueue.length > 0) {
    const nextId = upDirectQueue.shift();
    if (!nextId) break;
    const curr = byId.get(nextId);
    if (!curr) continue;
    for (const parentId of [curr.sireId, curr.damId]) {
      if (parentId && byId.has(parentId) && !visitedUpDirect.has(parentId)) {
        visitedUpDirect.add(parentId);
        if (!directSet.has(parentId) && !descendantSet.has(parentId)) {
          directAncestorSet.add(parentId);
        }
        upDirectQueue.push(parentId);
      }
    }
  }

  // 3. Additional co-parents & ancestors linked via offspring (or parent pedigrees)
  const linkedCoParentSet = new Set<string>();
  const upFromAllQueue = [...directIds, ...descendantSet, ...directAncestorSet];
  const visitedAllUp = new Set<string>(upFromAllQueue);
  while (upFromAllQueue.length > 0) {
    const nextId = upFromAllQueue.shift();
    if (!nextId) break;
    const curr = byId.get(nextId);
    if (!curr) continue;
    for (const parentId of [curr.sireId, curr.damId]) {
      if (parentId && byId.has(parentId) && !visitedAllUp.has(parentId)) {
        visitedAllUp.add(parentId);
        if (
          !directSet.has(parentId) &&
          !descendantSet.has(parentId) &&
          !directAncestorSet.has(parentId)
        ) {
          linkedCoParentSet.add(parentId);
        }
        upFromAllQueue.push(parentId);
      }
    }
  }

  const allSet = new Set<string>([
    ...directIds,
    ...directAncestorSet,
    ...descendantSet,
    ...linkedCoParentSet,
  ]);

  const expandedAnimals = speciesAnimals.filter((a) => allSet.has(a.id));

  return {
    directIds,
    ancestorIds: Array.from(directAncestorSet),
    descendantIds: Array.from(descendantSet),
    linkedCoParentAndRelativeIds: Array.from(linkedCoParentSet),
    allExpandedIds: expandedAnimals.map((a) => a.id),
    expandedAnimals,
  };
}

/**
 * Resolves a user-supplied target species name against configured species profiles first,
 * then predefined presets (including common aliases like "Pig" -> "Swine / Pig"), or creates
 * a clean custom `SpeciesProfile` if brand-new.
 */
function resolveOrCreateTargetSpeciesProfile(
  targetSpeciesInput: string,
  existingProfiles: SpeciesProfile[],
  ts: string
): { profile: SpeciesProfile; created: boolean } {
  const trimmed = targetSpeciesInput.trim();
  const aliasMap: Record<string, string> = {
    pig: 'Swine / Pig',
    pigs: 'Swine / Pig',
    swine: 'Swine / Pig',
    hog: 'Swine / Pig',
    hogs: 'Swine / Pig',
    rabbits: 'Rabbit',
    goats: 'Goat',
    cow: 'Cattle',
    cows: 'Cattle',
    cavy: 'Guinea Pig',
    cavies: 'Guinea Pig',
    chinchillas: 'Chinchilla',
    ferrets: 'Ferret',
    alpacas: 'Alpaca',
    dog: 'Dog',
    dogs: 'Dog',
    canine: 'Dog',
    cat: 'Cat',
    cats: 'Cat',
    feline: 'Cat',
  };

  const existingDirect = existingProfiles.find((p) => isSameSpecies(p.name, trimmed));
  if (existingDirect) {
    return { profile: existingDirect, created: false };
  }

  const aliasedName = aliasMap[trimmed.toLowerCase()];
  if (aliasedName) {
    const existingAliased = existingProfiles.find((p) => isSameSpecies(p.name, aliasedName));
    if (existingAliased) {
      return { profile: existingAliased, created: false };
    }
  }

  const lookupName = aliasedName || trimmed;
  const preset = PREDEFINED_SPECIES_PRESETS.find((p) => isSameSpecies(p.name, lookupName));
  if (preset) {
    return {
      profile: {
        ...preset,
        id: generateUuid(),
        sortOrder: existingProfiles.length,
        _rev: 1,
        createdAt: ts,
        updatedAt: ts,
      },
      created: true,
    };
  }

  const resolved = resolveSpeciesProfile(trimmed, existingProfiles);
  return {
    profile: {
      ...resolved,
      id: generateUuid(),
      sortOrder: existingProfiles.length,
      _rev: 1,
      createdAt: ts,
      updatedAt: ts,
    },
    created: true,
  };
}

/**
 * Migrates the specified `animalIds` (or 100% of a species when `options.migrateEntireSpecies` is true)
 * into `targetSpeciesInput` along with strictly isolated dependent records.
 *
 * Pedigree UUID links (`sireId`, `damId`) are always preserved so partial/batch migrations
 * automatically reconnect pedigree trees once parents/offspring are also migrated.
 */
export function migrateAnimalsToSpecies(
  snapshot: WorkspaceSnapshot,
  animalIds: string[],
  targetSpeciesInput: string,
  options?: SpeciesMigrationOptions
): SpeciesMigrationResult {
  const cleanTargetInput = targetSpeciesInput.trim();
  if (!cleanTargetInput) {
    throw new Error('Please choose or enter a target livestock species.');
  }

  const ts = nowIsoUtc();
  const { profile: targetProfile, created: createdTargetProfile } =
    resolveOrCreateTargetSpeciesProfile(cleanTargetInput, snapshot.speciesProfiles, ts);
  const targetName = targetProfile.name;

  const migrateEntireSpecies = Boolean(options?.migrateEntireSpecies);
  const explicitSource = (options?.sourceSpeciesName || '').trim();

  const idSet = new Set(animalIds);
  if (migrateEntireSpecies && explicitSource) {
    for (const a of snapshot.animals) {
      if (isSameSpecies(a.species, explicitSource)) {
        idSet.add(a.id);
      }
    }
  }

  const animalsToMove = snapshot.animals.filter((a) => idSet.has(a.id));
  const actuallyMovingIds = new Set(
    animalsToMove.filter((a) => !isSameSpecies(a.species, targetName)).map((a) => a.id)
  );

  const sourceSpeciesSet = new Set(
    animalsToMove.filter((a) => actuallyMovingIds.has(a.id)).map((a) => a.species)
  );
  if (explicitSource && !isSameSpecies(explicitSource, targetName)) {
    sourceSpeciesSet.add(explicitSource);
  }
  const sourceSpecies = Array.from(sourceSpeciesSet).join(', ');
  const isFullSpeciesFromSource = (recordSpecies: string): boolean =>
    Boolean(
      migrateEntireSpecies &&
        sourceSpeciesSet.size > 0 &&
        Array.from(sourceSpeciesSet).some((src) => isSameSpecies(recordSpecies, src))
    );

  const hasSpeciesRecordsToMove =
    migrateEntireSpecies &&
    explicitSource &&
    !isSameSpecies(explicitSource, targetName) &&
    countAllSpeciesRecords(snapshot, explicitSource) > 0;

  if (actuallyMovingIds.size === 0 && !hasSpeciesRecordsToMove) {
    throw new Error(
      animalsToMove.length > 0
        ? `Selected animal(s) are already in ${targetName}.`
        : 'No animals or records were selected to migrate.'
    );
  }

  // 1. Update species on selected animals (ALL statuses; preserving sireId & damId UUIDs).
  // Unmapped custom-field values stay in the animal's customFields bag and are copied into the
  // Memo so a species change never drops them silently (IDEA-238).
  const targetCustomFieldIds = new Set((targetProfile.customFields ?? []).map((field) => field.id));
  const nextAnimals: Animal[] = snapshot.animals.map((a) => {
    if (!actuallyMovingIds.has(a.id)) return a;
    const sourceDefs =
      snapshot.speciesProfiles.find((profile) => isSameSpecies(profile.name, a.species))
        ?.customFields ?? [];
    const preserved = preserveUnmappedCustomFields(a, targetCustomFieldIds, sourceDefs);
    return {
      ...a,
      species: targetName,
      ...(preserved.customFields ? { customFields: preserved.customFields } : {}),
      notes: preserved.notes,
      _rev: bumpRecordRevision(a),
      updatedAt: ts,
    };
  });

  const nextAnimalById = new Map(nextAnimals.map((a) => [a.id, a]));

  // Count migrated animals whose parent(s) still live in a different species
  let splitParentLinksCount = 0;
  for (const id of actuallyMovingIds) {
    const moved = nextAnimalById.get(id);
    if (!moved) continue;
    const sire = moved.sireId ? nextAnimalById.get(moved.sireId) : undefined;
    const dam = moved.damId ? nextAnimalById.get(moved.damId) : undefined;
    if (
      (sire && !isSameSpecies(sire.species, targetName)) ||
      (dam && !isSameSpecies(dam.species, targetName))
    ) {
      splitParentLinksCount++;
    }
  }

  // 2. Migrate AnimalPhotos belonging to moved animals (or all in source species during bulk migrate)
  let photosMigrated = 0;
  const nextPhotos: AnimalPhoto[] = (snapshot.animalPhotos ?? []).map((p) => {
    if (
      (actuallyMovingIds.has(p.animalId) || isFullSpeciesFromSource(p.species)) &&
      !isSameSpecies(p.species, targetName)
    ) {
      photosMigrated++;
      return { ...p, species: targetName, _rev: bumpRecordRevision(p), updatedAt: ts };
    }
    return p;
  });

  // 3. Migrate CareLogs belonging to moved animals (or all in source species during bulk migrate)
  let careLogsMigrated = 0;
  const nextCareLogs: CareLog[] = snapshot.careLogs.map((l) => {
    if (
      (actuallyMovingIds.has(l.animalId) || isFullSpeciesFromSource(l.species)) &&
      !isSameSpecies(l.species, targetName)
    ) {
      careLogsMigrated++;
      return { ...l, species: targetName, _rev: bumpRecordRevision(l), updatedAt: ts };
    }
    return l;
  });

  // 4. Migrate BreedingRecords where both present parents end up in targetName (or all in full-species mode)
  let breedingsMigrated = 0;
  let splitBreedingsCount = 0;
  const migratedBreedingIds = new Set<string>();

  const nextBreedings: BreedingRecord[] = snapshot.breedings.map((b) => {
    const sireMoved = Boolean(b.sireId && actuallyMovingIds.has(b.sireId));
    const damMoved = Boolean(b.damId && actuallyMovingIds.has(b.damId));
    const fullSpeciesBreeding = isFullSpeciesFromSource(b.species);
    if (!sireMoved && !damMoved && !fullSpeciesBreeding) return b;

    const sire = b.sireId ? nextAnimalById.get(b.sireId) : undefined;
    const dam = b.damId ? nextAnimalById.get(b.damId) : undefined;
    const sireInTarget = !sire || isSameSpecies(sire.species, targetName);
    const damInTarget = !dam || isSameSpecies(dam.species, targetName);

    if (sireInTarget && damInTarget && !isSameSpecies(b.species, targetName)) {
      breedingsMigrated++;
      migratedBreedingIds.add(b.id);
      return { ...b, species: targetName, _rev: bumpRecordRevision(b), updatedAt: ts };
    }
    splitBreedingsCount++;
    return b;
  });

  // 5. Migrate WorkspaceTasks linked to moved animals/breedings (plus unlinked species tasks in full-species mode)
  let tasksMigrated = 0;
  const nextTasks: WorkspaceTask[] = snapshot.tasks.map((t) => {
    const linkedToMovedAnimal = Boolean(t.linkedAnimalId && actuallyMovingIds.has(t.linkedAnimalId));
    const linkedToMovedBreeding = Boolean(
      t.linkedBreedingId && migratedBreedingIds.has(t.linkedBreedingId)
    );
    const fullSpeciesTask = isFullSpeciesFromSource(t.species);
    // Primary link decides: a chore for a staying animal stays, even if its breeding moved.
    const taskMoves = t.linkedAnimalId
      ? linkedToMovedAnimal
      : t.linkedBreedingId
        ? linkedToMovedBreeding
        : fullSpeciesTask;
    if (taskMoves && !isSameSpecies(t.species, targetName)) {
      tasksMigrated++;
      return { ...t, species: targetName, _rev: bumpRecordRevision(t), updatedAt: ts };
    }
    return t;
  });

  // 6. Migrate / deduplicate CageLocations
  let cagesMigratedOrAdded = 0;
  const usedCageKeysInTarget = new Set(
    snapshot.cages
      .filter((c) => isSameSpecies(c.species, targetName))
      .map((c) => c.label.trim().toLowerCase())
  );

  const movedCageLabelsBySource = new Map<string, { sourceSpecies: string; label: string }>();
  for (const id of actuallyMovingIds) {
    const moved = nextAnimalById.get(id);
    const rawLabel = moved?.cageLocation.trim();
    if (!moved || !rawLabel) continue;
    const origSource = animalsToMove.find((a) => a.id === id)?.species || '';
    movedCageLabelsBySource.set(`${origSource.trim().toLowerCase()}::${rawLabel.toLowerCase()}`, {
      sourceSpecies: origSource,
      label: rawLabel,
    });
  }

  const cagesToAppend: CageLocation[] = [];
  const nextCages: CageLocation[] = [];
  // Cage id -> surviving target cage id, for feed allocations pointing at a deduped/moved cage.
  const cageRemapToTarget = new Map<string, string>();
  const targetCageIdByLabel = new Map(
    snapshot.cages
      .filter((c) => isSameSpecies(c.species, targetName))
      .map((c) => [c.label.trim().toLowerCase(), c.id])
  );
  let splitLinkedRecordsCount = 0;

  for (const c of snapshot.cages) {
    const labelKey = c.label.trim().toLowerCase();
    const pairKey = `${c.species.trim().toLowerCase()}::${labelKey}`;
    const fullSpeciesCage = isFullSpeciesFromSource(c.species) && !isSameSpecies(c.species, targetName);

    if (fullSpeciesCage) {
      if (!usedCageKeysInTarget.has(labelKey)) {
        usedCageKeysInTarget.add(labelKey);
        targetCageIdByLabel.set(labelKey, c.id);
        cagesMigratedOrAdded++;
        nextCages.push({ ...c, species: targetName, _rev: bumpRecordRevision(c), updatedAt: ts });
      }
      // Duplicate source cage is omitted; allocations pointing at it remap to the surviving cage.
      const surviving = targetCageIdByLabel.get(labelKey);
      if (surviving) cageRemapToTarget.set(c.id, surviving);
      continue;
    }

    if (!movedCageLabelsBySource.has(pairKey)) {
      nextCages.push(c);
      continue;
    }

    const stillUsedInSource = nextAnimals.some(
      (a) =>
        isSameSpecies(a.species, c.species) && a.cageLocation.trim().toLowerCase() === labelKey
    );

    if (!stillUsedInSource && !usedCageKeysInTarget.has(labelKey)) {
      usedCageKeysInTarget.add(labelKey);
      targetCageIdByLabel.set(labelKey, c.id);
      cageRemapToTarget.set(c.id, c.id);
      cagesMigratedOrAdded++;
      nextCages.push({ ...c, species: targetName, _rev: bumpRecordRevision(c), updatedAt: ts });
      continue;
    }

    if (!usedCageKeysInTarget.has(labelKey)) {
      usedCageKeysInTarget.add(labelKey);
      cagesMigratedOrAdded++;
      cagesToAppend.push({
        ...c,
        id: generateUuid(),
        species: targetName,
        _rev: 1,
        createdAt: ts,
        updatedAt: ts,
      });
    }
    nextCages.push(c);
  }

  // 7. Update ShowEvents cleanly
  let showsUpdated = 0;
  const showsToAppend: ShowEvent[] = [];
  const nextShows: ShowEvent[] = snapshot.shows.map((s) => {
    if (isSameSpecies(s.species, targetName)) return s;

    const fullSpeciesShow = isFullSpeciesFromSource(s.species);
    const movedEntered = s.enteredAnimalIds.filter((id) => actuallyMovingIds.has(id));
    const movedResults = (s.results ?? []).filter((r) => actuallyMovingIds.has(r.animalId));
    if (movedEntered.length === 0 && movedResults.length === 0 && !fullSpeciesShow) return s;

    const remainingEntered = s.enteredAnimalIds.filter((id) => !actuallyMovingIds.has(id));
    const remainingResults = (s.results ?? []).filter((r) => !actuallyMovingIds.has(r.animalId));
    const sourceHasRemainingAnimals = nextAnimals.some((a) => isSameSpecies(a.species, s.species));
    showsUpdated++;

    if (
      fullSpeciesShow ||
      (remainingEntered.length === 0 && remainingResults.length === 0 && !sourceHasRemainingAnimals)
    ) {
      return { ...s, species: targetName, _rev: bumpRecordRevision(s), updatedAt: ts };
    }

    showsToAppend.push({
      ...s,
      id: generateUuid(),
      species: targetName,
      enteredAnimalIds: movedEntered,
      results: movedResults.length > 0 ? movedResults : undefined,
      _rev: 1,
      createdAt: ts,
      updatedAt: ts,
    });
    return {
      ...s,
      enteredAnimalIds: remainingEntered,
      results: remainingResults.length > 0 ? remainingResults : undefined,
      _rev: bumpRecordRevision(s),
      updatedAt: ts,
    };
  });

  const nextSpeciesProfiles = createdTargetProfile
    ? [...snapshot.speciesProfiles, targetProfile]
    : snapshot.speciesProfiles;

  // Primary-link rule for records naming both an animal and a breeding: the animal decides
  // which species the record lives in; a disagreeing secondary link is counted as split so
  // the keeper is told, instead of the record silently splitting its links either way.
  const nextBreedingById = new Map(nextBreedings.map((b) => [b.id, b]));
  const animalInTarget = (id?: string): boolean | null => {
    if (!id) return null;
    const a = nextAnimalById.get(id);
    return a ? isSameSpecies(a.species, targetName) : null;
  };
  const breedingInTarget = (id?: string): boolean | null => {
    if (!id) return null;
    const b = nextBreedingById.get(id);
    return b ? isSameSpecies(b.species, targetName) : null;
  };
  const moveByPrimaryLink = (
    species: string,
    animalId?: string,
    breedingId?: string
  ): boolean => {
    if (isSameSpecies(species, targetName)) return false;
    const aIn = animalInTarget(animalId);
    const bIn = breedingInTarget(breedingId);
    if (aIn !== null && bIn !== null && aIn !== bIn) splitLinkedRecordsCount++;
    if (aIn !== null) return aIn;
    if (bIn !== null) return bIn;
    return isFullSpeciesFromSource(species);
  };

  const nextLedgerEntries = (snapshot.ledgerEntries ?? []).map((le) =>
    moveByPrimaryLink(le.species, le.linkedAnimalId, le.linkedBreedingId)
      ? { ...le, species: targetName, _rev: bumpRecordRevision(le), updatedAt: ts }
      : le
  );

  const nextProcessingLogs = (snapshot.processingLogs ?? []).map((pl) =>
    moveByPrimaryLink(pl.species, pl.linkedAnimalId, pl.linkedBreedingId)
      ? { ...pl, species: targetName, _rev: bumpRecordRevision(pl), updatedAt: ts }
      : pl
  );

  const nextYouthBooks = (snapshot.youthProjectBooks ?? []).map((yp) => {
    if (isSameSpecies(yp.species, targetName)) return yp;
    const linkStates = [
      ...yp.linkedAnimalIds.map((id) => animalInTarget(id)),
      ...yp.linkedBreedingIds.map((id) => breedingInTarget(id)),
    ].filter((v): v is boolean => v !== null);
    const anyIn = linkStates.some(Boolean);
    const anyOut = linkStates.some((v) => !v);
    if (anyIn && anyOut) {
      // Partial: the book (and its inventory values) stays whole in the source species.
      splitLinkedRecordsCount++;
      return yp;
    }
    if (anyIn || isFullSpeciesFromSource(yp.species)) {
      return { ...yp, species: targetName, _rev: bumpRecordRevision(yp), updatedAt: ts };
    }
    return yp;
  });

  let feedBatchesMigrated = 0;
  const migratedFeedBatchIds = new Set<string>();
  const nextFeedBatches = (snapshot.feedBatches ?? []).map((fb) => {
    const fullSpecies = isFullSpeciesFromSource(fb.species);
    if (fullSpecies && !isSameSpecies(fb.species, targetName)) {
      feedBatchesMigrated++;
      migratedFeedBatchIds.add(fb.id);
      return { ...fb, species: targetName, _rev: bumpRecordRevision(fb), updatedAt: ts };
    }
    return fb;
  });

  let feedAllocationsMigrated = 0;
  const nextFeedBatchById = new Map(nextFeedBatches.map((fb) => [fb.id, fb]));
  const nextFeedAllocations = (snapshot.feedAllocations ?? []).map((fa) => {
    if (isSameSpecies(fa.species, targetName)) return fa;
    const batch = fa.feedBatchId ? nextFeedBatchById.get(fa.feedBatchId) : undefined;
    const batchInTarget = batch ? isSameSpecies(batch.species, targetName) : null;
    const cageRemap =
      fa.targetType === 'cage' && fa.targetId ? cageRemapToTarget.get(fa.targetId) : undefined;
    let targetIn: boolean | null = null;
    if (cageRemap) targetIn = true;
    else if (fa.targetType === 'animal') targetIn = animalInTarget(fa.targetId);
    else if (fa.targetType === 'litter') targetIn = breedingInTarget(fa.targetId);
    const moves =
      targetIn !== null ? targetIn : batchInTarget !== null ? batchInTarget : isFullSpeciesFromSource(fa.species);
    if (targetIn !== null && batchInTarget !== null && targetIn !== batchInTarget) {
      splitLinkedRecordsCount++;
    }
    if (!moves) return fa;
    feedAllocationsMigrated++;
    return {
      ...fa,
      ...(cageRemap ? { targetId: cageRemap } : {}),
      species: targetName,
      _rev: bumpRecordRevision(fa),
      updatedAt: ts,
    };
  });

  const nextClientContacts = (snapshot.clientContacts ?? []).map((cc) => {
    const fullSpecies = isFullSpeciesFromSource(cc.species);
    if (fullSpecies && !isSameSpecies(cc.species, targetName)) {
      return { ...cc, species: targetName, _rev: bumpRecordRevision(cc), updatedAt: ts };
    }
    return cc;
  });

  const nextWaitlistEntries = (snapshot.waitlistEntries ?? []).map((wl) => {
    const linkedBreedingMoved = Boolean(
      wl.preferredBreedingId && migratedBreedingIds.has(wl.preferredBreedingId)
    );
    const fullSpecies = isFullSpeciesFromSource(wl.species);
    if ((linkedBreedingMoved || fullSpecies) && !isSameSpecies(wl.species, targetName)) {
      return { ...wl, species: targetName, _rev: bumpRecordRevision(wl), updatedAt: ts };
    }
    return wl;
  });

  const nextAnimalReservations = (snapshot.animalReservations ?? []).map((ar) =>
    moveByPrimaryLink(ar.species, ar.animalId, ar.breedingId)
      ? { ...ar, species: targetName, _rev: bumpRecordRevision(ar), updatedAt: ts }
      : ar
  );

  const nextWoolHarvests = (snapshot.woolHarvests ?? []).map((wh) => {
    const linkedAnimalMoved = Boolean(wh.animalId && actuallyMovingIds.has(wh.animalId));
    const fullSpecies = isFullSpeciesFromSource(wh.species);
    if ((linkedAnimalMoved || fullSpecies) && !isSameSpecies(wh.species, targetName)) {
      return { ...wh, species: targetName, _rev: bumpRecordRevision(wh), updatedAt: ts };
    }
    return wh;
  });

  const nextMileageLogs = (snapshot.mileageLogs ?? []).map((ml) => {
    const fullSpecies = isFullSpeciesFromSource(ml.species);
    if (fullSpecies && !isSameSpecies(ml.species, targetName)) {
      return { ...ml, species: targetName, _rev: bumpRecordRevision(ml), updatedAt: ts };
    }
    return ml;
  });

  const journalToAppend: typeof snapshot.journalEntries = [];
  const nextJournalEntries = (snapshot.journalEntries ?? []).map((je) => {
    if (isSameSpecies(je.species, targetName)) return je;
    const linked = je.linkedAnimalIds ?? [];
    const movedIds = linked.filter((id) => animalInTarget(id) === true);
    const stayingIds = linked.filter((id) => animalInTarget(id) === false);
    if (movedIds.length > 0 && stayingIds.length > 0) {
      // Split like shows: each species keeps the note naming only its own animals.
      splitLinkedRecordsCount++;
      journalToAppend.push({
        ...je,
        id: generateUuid(),
        species: targetName,
        linkedAnimalIds: movedIds,
        _rev: 1,
        createdAt: ts,
        updatedAt: ts,
      });
      return {
        ...je,
        linkedAnimalIds: stayingIds,
        _rev: bumpRecordRevision(je),
        updatedAt: ts,
      };
    }
    if (movedIds.length > 0 || isFullSpeciesFromSource(je.species)) {
      return { ...je, species: targetName, _rev: bumpRecordRevision(je), updatedAt: ts };
    }
    return je;
  });

  const nextJudgeClubs = (snapshot.judgeClubs ?? []).map((jc) => {
    if (isFullSpeciesFromSource(jc.species) && !isSameSpecies(jc.species, targetName)) {
      return { ...jc, species: targetName, _rev: bumpRecordRevision(jc), updatedAt: ts };
    }
    return jc;
  });

  const nextJudgeAssignments = (snapshot.judgeAssignments ?? []).map((ja) => {
    if (isFullSpeciesFromSource(ja.species) && !isSameSpecies(ja.species, targetName)) {
      return { ...ja, species: targetName, _rev: bumpRecordRevision(ja), updatedAt: ts };
    }
    return ja;
  });

  const nextJudgeExpenses = (snapshot.judgeExpenses ?? []).map((jx) => {
    if (isFullSpeciesFromSource(jx.species) && !isSameSpecies(jx.species, targetName)) {
      return { ...jx, species: targetName, _rev: bumpRecordRevision(jx), updatedAt: ts };
    }
    return jx;
  });

  const nextSnapshot: WorkspaceSnapshot = {
    ...snapshot,
    speciesProfiles: nextSpeciesProfiles,
    animals: nextAnimals,
    animalPhotos: nextPhotos,
    cages: [...nextCages, ...cagesToAppend],
    breedings: nextBreedings,
    tasks: nextTasks,
    careLogs: nextCareLogs,
    shows: [...nextShows, ...showsToAppend],
    feedBatches: nextFeedBatches,
    feedAllocations: nextFeedAllocations,
    ledgerEntries: nextLedgerEntries,
    processingLogs: nextProcessingLogs,
    youthProjectBooks: nextYouthBooks,
    clientContacts: nextClientContacts,
    waitlistEntries: nextWaitlistEntries,
    animalReservations: nextAnimalReservations,
    woolHarvests: nextWoolHarvests,
    mileageLogs: nextMileageLogs,
    journalEntries: [...nextJournalEntries, ...journalToAppend],
    judgeClubs: nextJudgeClubs,
    judgeAssignments: nextJudgeAssignments,
    judgeExpenses: nextJudgeExpenses,
  };

  let remainingSourceRecordsCount = 0;
  let remainingSourceAnimalsCount = 0;
  for (const src of sourceSpeciesSet) {
    remainingSourceRecordsCount += countAllSpeciesRecords(nextSnapshot, src);
    remainingSourceAnimalsCount += nextAnimals.filter((a) => isSameSpecies(a.species, src)).length;
  }

  return {
    snapshot: nextSnapshot,
    sourceSpecies,
    targetSpecies: targetName,
    animalsMigrated: actuallyMovingIds.size,
    photosMigrated,
    careLogsMigrated,
    tasksMigrated,
    breedingsMigrated,
    cagesMigratedOrAdded,
    showsUpdated,
    feedBatchesMigrated,
    feedAllocationsMigrated,
    createdTargetProfile,
    splitParentLinksCount,
    splitBreedingsCount,
    splitLinkedRecordsCount,
    remainingSourceRecordsCount,
    remainingSourceAnimalsCount,
  };
}
