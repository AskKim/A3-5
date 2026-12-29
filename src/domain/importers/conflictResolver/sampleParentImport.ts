/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Decides what an import does with animals linked to a sample parent.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Sample-parent import choices, impact summary and applying keep-mine, keep-as-sample or skip.
 */

import { fnv1a32Base36 } from '@engine/primitives/crypto';
import { Animal, BreedingRecord, collectSampleManagedAnimalIds, formatCountNoun, isSameSpecies, isSampleTestingId } from '../../models';
import { normStr } from './preexistingMatchIndex';

/**
 * What the keeper chose for imported animals a sample parent would make sample data.
 * `keep-mine` is the safe default: sample-parent links are cleared and a row that matched a
 * sample animal itself is imported as its own record. `keep-as-sample` keeps the links (and the
 * sample parents) so the animals are sample data too. `skip` leaves the flagged animals out.
 * No choice deletes an imported animal in the import write.
 */
export type SampleParentImportChoice = 'keep-mine' | 'keep-as-sample' | 'skip';

/** One imported animal the preview flags because a sample animal is its parent or its match. */
interface SampleParentImportAnimal {
  animalId: string;
  name: string;
  tattoo: string;
  /** The row matched a sample animal itself (by tag/registration/id), not just a sample parent. */
  matchedSampleItself: boolean;
  /** The row only shares a name with a sample animal; it would land as a second animal of that name. */
  nameMatchesSample: boolean;
  /** Names of the sample-managed parents this row links to, when it links to any. */
  sampleParentNames: string[];
}

/**
 * Everything about this import that touches sample data, computed for the preview so the keeper
 * chooses before anything is written. Absent when the import touches no sample animal.
 */
export interface SampleParentImportImpact {
  animals: SampleParentImportAnimal[];
  /** Imported breeding records with a sample parent; their offspring would be sample data. */
  breedingCount: number;
  /**
   * Animals already in the barn (not in this file) that have a sample parent in an imported
   * species. The import purge keeps them and clears the sample link; they are never deleted
   * unnamed in the import write.
   */
  existingDescendantNames: string[];
  /** The one plain warning sentence every door prints in its preview warnings. */
  warning: string;
}

/**
 * Sample-parent guard shared by every import door (audit #4 finding 1): an imported animal whose
 * parent matches a sample animal becomes sample data on landing, and a row matching a sample
 * animal itself would take it over. The preview flags each by name and the keeper chooses:
 * keep-mine (default; sample links cleared, matched sample row imported as its own record),
 * keep-as-sample (links and sample parents kept), or skip. Nothing flagged is deleted.
 */
const combinedOf = (existing: readonly Animal[], incoming: readonly Animal[]) => [
  ...new Map([...existing, ...incoming].map((a) => [a.id, a])).values(),
];
const sampleBreedingsOf = (managed: ReadonlySet<string>, breedings: readonly BreedingRecord[]) =>
  breedings.filter((b) => managed.has(b.sireId) || managed.has(b.damId));
const nameList = (names: string[]) =>
  names.slice(0, 5).join(', ') + (names.length > 5 ? ` and ${names.length - 5} more` : '');
const displayName = (a: Animal) => a.name || a.tattoo || a.id;

function collectSampleParentImportImpact(params: {
  existingAnimals: readonly Animal[];
  incomingAnimals: readonly Animal[];
  incomingBreedings?: readonly BreedingRecord[];
  speciesDetected?: readonly string[];
}): SampleParentImportImpact | null {
  const { existingAnimals: existing, incomingAnimals: incoming } = params;
  const combined = combinedOf(existing, incoming);
  const byId = new Map(combined.map((a) => [a.id, a]));
  const managed = collectSampleManagedAnimalIds(combined);
  const managedExisting = collectSampleManagedAnimalIds(existing);
  if (!managedExisting.size && !incoming.some((a) => isSampleTestingId(a.id))) return null;
  const sampleNames = new Set(
    existing
      .filter((a) => managedExisting.has(a.id) && normStr(a.name))
      .map((a) => `${normStr(a.species)}::${normStr(a.name)}`)
  );
  const animals: SampleParentImportAnimal[] = [];
  for (const a of incoming) {
    const isManaged = managed.has(a.id);
    const nameMatchesSample =
      !isManaged &&
      sampleNames.has(`${normStr(a.species)}::${normStr(a.name)}`) &&
      !managedExisting.has(a.id);
    if (!isManaged && !nameMatchesSample) continue;
    animals.push({
      animalId: a.id,
      name: displayName(a),
      tattoo: a.tattoo || '',
      matchedSampleItself: isSampleTestingId(a.id) || managedExisting.has(a.id),
      nameMatchesSample,
      sampleParentNames: [
        ...new Set(
          [a.sireId, a.damId]
            .filter((id) => id && managed.has(id))
            .map((id) => byId.get(id)?.name || id)
        ),
      ],
    });
  }
  const breedingCount = sampleBreedingsOf(managed, params.incomingBreedings ?? []).length;
  const incomingIds = new Set(incoming.map((a) => a.id));
  const existingDescendantNames = existing
    .filter(
      (a) =>
        !incomingIds.has(a.id) &&
        !isSampleTestingId(a.id) &&
        managedExisting.has(a.id) &&
        (params.speciesDetected ?? []).some((name) => isSameSpecies(a.species, name))
    )
    .map(displayName);
  if (!animals.length && !breedingCount && !existingDescendantNames.length) return null;
  const parts: string[] = [];
  if (animals.length) {
    parts.push(
      `${formatCountNoun(animals.length, 'imported animal')} (${nameList(
        animals.map(
          (a) =>
            `${a.name} — ${a.matchedSampleItself ? 'matched a sample animal' : a.sampleParentNames.length ? `sample parent ${a.sampleParentNames.join(', ')}` : 'shares a sample name'}`
        )
      )}) — sample link/match, would become sample data too`
    );
  }
  if (breedingCount) {
    parts.push(
      `${formatCountNoun(breedingCount, 'imported breeding')}, sample parent — offspring sample data`
    );
  }
  if (existingDescendantNames.length) {
    parts.push(
      `${formatCountNoun(existingDescendantNames.length, 'animal')} already here (${nameList(existingDescendantNames)}) sample parent — stay yours, link cleared`
    );
  }
  return {
    animals,
    breedingCount,
    existingDescendantNames,
    warning:
      `Sample parent warning: ${parts.join('; ')}. Choose below: yours, sample data, or skip. ` +
      'Nothing flagged is deleted.',
  };
}

interface SampleParentImportChoiceResult {
  animals: Animal[];
  breedings: BreedingRecord[];
  idRemap: Map<string, string>;
  skippedAnimalIds: Set<string>;
  keepSampleAnimalIds: Set<string>;
  clearedParentLinks: number;
  droppedBreedings: number;
}

export function applySampleParentImportChoice(params: {
  existingAnimals: readonly Animal[];
  animals: readonly Animal[];
  breedings: readonly BreedingRecord[];
  choice: SampleParentImportChoice;
}): SampleParentImportChoiceResult {
  const { existingAnimals: existing, animals, breedings, choice } = params;
  const base: SampleParentImportChoiceResult = {
    animals: [...animals],
    breedings: [...breedings],
    idRemap: new Map(),
    skippedAnimalIds: new Set(),
    keepSampleAnimalIds: new Set(),
    clearedParentLinks: 0,
    droppedBreedings: 0,
  };
  const impact = collectSampleParentImportImpact({
    existingAnimals: existing,
    incomingAnimals: animals,
    incomingBreedings: breedings,
  });
  if (!impact) return base;
  const combined = combinedOf(existing, animals);
  const byId = new Map(combined.map((a) => [a.id, a]));
  const managed = collectSampleManagedAnimalIds(combined);
  const flagged = new Set(impact.animals.map((a) => a.animalId));
  const sampleBreedingIds = new Set(sampleBreedingsOf(managed, breedings).map((b) => b.id));
  const incomingIds = new Set(animals.map((a) => a.id));
  const parentIds = (row: { sireId: string; damId: string }) => [row.sireId, row.damId];

  if (choice === 'keep-as-sample') {
    // Sample parents (and their sample ancestors) must survive the purge or the choice is undone.
    const keep = base.keepSampleAnimalIds;
    const keepSampleParentChain = (id: string) => {
      if (!id || keep.has(id) || !managed.has(id)) return;
      keep.add(id);
      const a = byId.get(id);
      if (a) parentIds(a).forEach(keepSampleParentChain);
    };
    for (const a of animals) if (flagged.has(a.id)) [...parentIds(a), a.id].forEach(keepSampleParentChain);
    for (const b of breedings) if (sampleBreedingIds.has(b.id)) parentIds(b).forEach(keepSampleParentChain);
    return base;
  }
  if (choice === 'skip') {
    base.animals = animals
      .filter((a) => !flagged.has(a.id))
      .map((a) =>
        parentIds(a).some((id) => flagged.has(id))
          ? { ...a, sireId: flagged.has(a.sireId) ? '' : a.sireId, damId: flagged.has(a.damId) ? '' : a.damId }
          : a
      );
    base.breedings = breedings.filter(
      (b) => !sampleBreedingIds.has(b.id) && !parentIds(b).some((id) => flagged.has(id))
    );
    base.skippedAnimalIds = flagged;
    base.droppedBreedings = breedings.length - base.breedings.length;
    return base;
  }
  // keep-mine: matched sample rows get a fresh id; direct links to sample animals not in the
  // file are cleared. Links to imported animals stay — they become the keeper's with them.
  const taken = new Set(combined.map((a) => a.id));
  for (const a of animals) {
    if (!isSampleTestingId(a.id)) continue;
    const slug = a.species.trim().toLowerCase().replace(/[^a-z0-9]+/g, '-') || 'item';
    const seed = `${a.tattoo || a.registrationNumber || a.name}|${a.id}`;
    let id = '';
    for (let n = 0; !id || taken.has(id); n++) {
      id = `univ-${slug}-${fnv1a32Base36(n ? `${seed}::${n}` : seed)}`;
    }
    taken.add(id);
    base.idRemap.set(a.id, id);
  }
  const outsideSample = (id: string) => managed.has(id) && !incomingIds.has(id);
  const resolveParent = (id: string) => {
    if (!id || base.idRemap.has(id)) return base.idRemap.get(id) ?? id;
    if (outsideSample(id)) return base.clearedParentLinks++, '';
    return id;
  };
  base.animals = animals.map((a) => {
    const id = base.idRemap.get(a.id) ?? a.id;
    const sireId = resolveParent(a.sireId);
    const damId = resolveParent(a.damId);
    return id === a.id && sireId === a.sireId && damId === a.damId ? a : { ...a, id, sireId, damId };
  });
  base.breedings = breedings.flatMap((b) => {
    if (parentIds(b).some(outsideSample)) return base.droppedBreedings++, [];
    const sireId = base.idRemap.get(b.sireId) ?? b.sireId;
    const damId = base.idRemap.get(b.damId) ?? b.damId;
    return [sireId === b.sireId && damId === b.damId ? b : { ...b, sireId, damId }];
  });
  return base;
}

/** Positional form for the import doors, which hold animals/species in maps and sets. */
export const sampleParentImpactFor = (
  existing: readonly Animal[],
  incoming: Iterable<Animal>,
  species: Iterable<string>,
  breedings?: readonly BreedingRecord[]
) =>
  collectSampleParentImportImpact({
    existingAnimals: existing,
    incomingAnimals: [...incoming],
    incomingBreedings: breedings,
    speciesDetected: [...species],
  });

/** One impact for a merged preview: flagged animals and names deduped, counts added. */
export function mergeSampleParentImpacts(
  impacts: readonly (SampleParentImportImpact | null | undefined)[]
): SampleParentImportImpact | null {
  const present = impacts.filter((i): i is SampleParentImportImpact => Boolean(i));
  if (!present.length) return null;
  return {
    animals: [...new Map(present.flatMap((i) => i.animals).map((a) => [a.animalId, a])).values()],
    breedingCount: present.reduce((sum, i) => sum + i.breedingCount, 0),
    existingDescendantNames: [...new Set(present.flatMap((i) => i.existingDescendantNames))],
    warning: [...new Set(present.map((i) => i.warning))].join(' '),
  };
}
