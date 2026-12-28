/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Holds the shapes for sample herd data and builds the earlier ancestors in an example animal's family tree.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Sample animal parameters, species seed bundle shape and the archived ancestor builder.
 */

import type {
  Animal,
  AnimalPhoto,
  BreedingRecord,
  CageLocation,
  CareLog,
  FeedAllocation,
  FeedBatch,
  ShowEvent,
  SpeciesProfile,
  WoolHarvest,
  WorkspaceTask,
} from '../models';
import { seedId } from './seedSpecs';
import type { SeedFamilySpec } from './seedSpecs';

export interface SpeciesSeedBundle {
  speciesProfile: SpeciesProfile;
  animals: Animal[];
  cages: CageLocation[];
  breedings: BreedingRecord[];
  tasks: WorkspaceTask[];
  careLogs: CareLog[];
  shows: ShowEvent[];
  feedBatches: FeedBatch[];
  feedAllocations: FeedAllocation[];
  animalPhotos: AnimalPhoto[];
  woolHarvests: WoolHarvest[];
}

export interface SampleAnimalParams {
  id: string;
  idx: string;
  name: string;
  sex: 'Male' | 'Female';
  status: 'Active' | 'Junior' | 'Retired';
  archived?: boolean;
  daysOld: number;
  weightGrams: number;
  variety: string;
  genoRaw?: string;
  breed?: string;
  sireId?: string;
  damId?: string;
  cage: string;
  legs: number;
  regSuffix: string;
  notes: string;
}

export interface SampleAncestorParams {
  rootId: string;
  branchKey: string;
  branchCode: string;
  depth: number;
}

export interface SampleAncestorDeps {
  animals: Animal[];
  animalById: Map<string, Animal>;
  makeAnimal: (params: SampleAnimalParams) => Animal;
  today: string;
  generationDays: number;
  slug: string;
  spec: SeedFamilySpec;
  herdPrefixes: string[];
  maleAncestorNames: string[];
  femaleAncestorNames: string[];
  rabbitAncestorGeno: string;
}

export function attachSampleAncestors(deps: SampleAncestorDeps, params: SampleAncestorParams): void {
  const {
    animalById,
    animals,
    makeAnimal,
    today,
    generationDays,
    slug,
    spec,
    herdPrefixes,
    maleAncestorNames,
    femaleAncestorNames,
    rabbitAncestorGeno,
  } = deps;
  const root = animalById.get(params.rootId);
  if (!root || params.depth <= 0) return;

  // The root's own age, read back from its birth date, then one `generationDays` per level: an
  // ancestor can never be younger than its descendant plus a viable generation.
  const rootBirthDaysAgo = Math.round(
    (Date.parse(today) - Date.parse(root.birthDateIso)) / 86400000
  );

  let currentLevelIds: string[] = [root.id];

  for (let level = 1; level <= params.depth; level++) {
    const nextLevelIds: string[] = [];
    const levelDaysOld = rootBirthDaysAgo + level * generationDays;
    const ancNotes = `Archived pedigree ancestor (Gen +${level} from ${root.name}).`;

    for (let i = 0; i < currentLevelIds.length; i++) {
      const child = animalById.get(currentLevelIds[i]);
      if (!child) continue;
      const sireIdx = i * 2;
      const damIdx = i * 2 + 1;

      const ancSireId = seedId(slug, `anc-${params.branchKey}-l${level}-${sireIdx}`);
      const ancDamId = seedId(slug, `anc-${params.branchKey}-l${level}-${damIdx}`);
      const sireReg = `${params.branchCode}${level}${String(sireIdx + 1).padStart(2, '0')}`;
      const damReg = `${params.branchCode}${level}${String(damIdx + 1).padStart(2, '0')}`;

      const sirePrefix = herdPrefixes[(level * 3 + sireIdx) % herdPrefixes.length];
      const sireGiven = maleAncestorNames[(level * 5 + sireIdx) % maleAncestorNames.length];
      const damPrefix = herdPrefixes[(level * 3 + damIdx + 2) % herdPrefixes.length];
      const damGiven = femaleAncestorNames[(level * 5 + damIdx) % femaleAncestorNames.length];

      const ancSire = makeAnimal({
        id: ancSireId,
        idx: sireReg,
        name: `${sirePrefix} ${sireGiven} ${params.branchCode}${level}-${sireIdx + 1}`,
        sex: 'Male',
        status: 'Retired',
        archived: true,
        daysOld: levelDaysOld,
        weightGrams: spec.avgAdultGrams,
        variety: sireIdx % 4 === 0 ? spec.varietyB : spec.varietyA,
        genoRaw: rabbitAncestorGeno,
        cage: '',
        legs: level <= 2 && sireIdx === 0 ? 1 : 0,
        regSuffix: level <= 3 ? sireReg : '',
        notes: ancNotes,
      });

      const ancDam = makeAnimal({
        id: ancDamId,
        idx: damReg,
        name: `${damPrefix} ${damGiven} ${params.branchCode}${level}-${damIdx + 1}`,
        sex: 'Female',
        status: 'Retired',
        archived: true,
        daysOld: levelDaysOld - 15,
        weightGrams: Math.round(spec.avgAdultGrams * 1.02),
        variety: damIdx % 4 === 1 ? spec.varietyA : spec.varietyB,
        genoRaw: rabbitAncestorGeno,
        cage: '',
        legs: level === 1 ? 1 : 0,
        regSuffix: level <= 3 ? damReg : '',
        notes: ancNotes,
      });

      child.sireId = ancSireId;
      child.damId = ancDamId;

      animals.push(ancSire, ancDam);
      animalById.set(ancSireId, ancSire);
      animalById.set(ancDamId, ancDam);

      nextLevelIds.push(ancSireId, ancDamId);
    }

    currentLevelIds = nextLevelIds;
  }
}
