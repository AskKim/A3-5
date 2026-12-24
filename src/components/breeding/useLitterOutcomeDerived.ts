/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The litter outcome's inheritance sentence, tattoo clash check and stale-chore count.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Moved verbatim out of `useBreedingBindings.tsx` as the kindling derived-values job. Reads the
 * outcome form values and keeps every memo dependency identical to the original hook.
 */

import { useMemo } from 'react';

import {
  findLitterOffspringTattooConflicts,
  listBreedingLitterKits,
  LitterOffspringDraft,
} from '../../domain/animalConflicts';
import { BreedingRecord, BreedingStatus } from '../../domain/models';
import {
  evaluateStalePostBirthTasksForBreeding,
  getPendingBreedingCleanupTasks,
  resolveEffectiveSpeciesProfileForBreeding,
} from '../../domain/taskMaster';
import type { ActiveSpeciesData } from '../../hooks/workspaceStore/storeFacades';
import { describeKitInheritance } from './litterOutcomeHelpers';

interface LitterOutcomeDerivedArgs {
  animals: ActiveSpeciesData['animals'];
  herdById: ActiveSpeciesData['herdById'];
  speciesProfile: ActiveSpeciesData['speciesProfile'];
  tasks: ActiveSpeciesData['tasks'];
  editingRecord: BreedingRecord | null;
  outStatus: BreedingStatus;
  outBirthIso: string;
  outOffspringDrafts: LitterOffspringDraft[];
}

export function useLitterOutcomeDerived({
  animals,
  herdById,
  speciesProfile,
  tasks,
  editingRecord,
  outStatus,
  outBirthIso,
  outOffspringDrafts,
}: LitterOutcomeDerivedArgs) {
  const outKitInheritance = useMemo(() => {
    if (!editingRecord) return '';
    const dam = herdById.get(editingRecord.damId);
    const sire = herdById.get(editingRecord.sireId);
    return describeKitInheritance(dam, sire, speciesProfile.offspringLabel);
  }, [editingRecord, herdById, speciesProfile.offspringLabel]);

  const litterTattooConflicts = useMemo(() => {
    if (outOffspringDrafts.length === 0) return [];
    // The litter's own kit records are being updated, not duplicated, so they are not clashes.
    const ownKitIds = new Set(
      editingRecord ? listBreedingLitterKits(editingRecord, animals).map((a) => a.id) : []
    );
    const existingAnimals =
      ownKitIds.size > 0 ? animals.filter((a) => !ownKitIds.has(a.id)) : animals;
    return findLitterOffspringTattooConflicts(
      outOffspringDrafts,
      speciesProfile.name,
      existingAnimals
    );
  }, [outOffspringDrafts, speciesProfile.name, animals, editingRecord]);

  const hasLitterTattooConflict = litterTattooConflicts.length > 0;

  const editingEffectiveProfile = useMemo(() => {
    if (!editingRecord) return speciesProfile;
    const dam = herdById.get(editingRecord.damId);
    const sire = herdById.get(editingRecord.sireId);
    return resolveEffectiveSpeciesProfileForBreeding(speciesProfile, dam, sire).profile;
  }, [editingRecord, herdById, speciesProfile]);

  const outcomeStalePostBirth = useMemo(() => {
    if (!editingRecord || (outStatus !== 'Born' && outStatus !== 'Weaned') || !outBirthIso) {
      return { anchorDateIso: '', staleEntries: [] };
    }
    return evaluateStalePostBirthTasksForBreeding(
      tasks,
      editingRecord,
      editingEffectiveProfile,
      outBirthIso
    );
  }, [editingRecord, outStatus, outBirthIso, tasks, editingEffectiveProfile]);

  const outcomeMissedCleanupCount = useMemo(() => {
    if (!editingRecord || outStatus !== 'Missed') return 0;
    return getPendingBreedingCleanupTasks(
      tasks,
      editingRecord.id,
      editingEffectiveProfile
    ).length;
  }, [editingRecord, outStatus, tasks, editingEffectiveProfile]);

  return {
    hasLitterTattooConflict,
    litterTattooConflicts,
    outKitInheritance,
    outcomeMissedCleanupCount,
    outcomeStalePostBirth,
  };
}
