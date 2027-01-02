/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The dashboard's derived view values: active gestations, open tasks, upcoming shows, alerts, cage occupancy and facility board.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Split out of `useSpeciesDashboardState` so the state hook does not pull the alerts, facility-board and task-master modules in.
 * The memos, dependencies and guards are unchanged.
 */

import { useMemo } from 'react';
import {
  evaluateSpeciesCagesOccupancy,
  evaluateSpeciesNeedsAttentionAlert,
  isCageOccupyingAnimal,
} from '../../domain/alerts';
import { buildFacilityBoardModel } from '@askkim/cages/facilityBoard';
import {
  ACTIVE_PREBIRTH_AND_BORN_STATUSES,
  countOpenTasks,
  type Animal,
  type BreedingRecord,
  type SpeciesProfile,
  type WorkspaceSnapshot,
} from '../../domain/models';
import {
  evaluateStalePostBirthTasksForBreeding,
  resolveEffectiveSpeciesProfileForBreeding,
} from '../../domain/taskMaster';

type SpeciesDashboardDerivedInput = [
  animals: WorkspaceSnapshot['animals'],
  breedings: BreedingRecord[],
  tasks: WorkspaceSnapshot['tasks'],
  cages: WorkspaceSnapshot['cages'],
  shows: WorkspaceSnapshot['shows'],
  speciesProfile: SpeciesProfile,
  herdById: Map<string, Animal>,
  today: string
];

export function useSpeciesDashboardDerived(
  animals: SpeciesDashboardDerivedInput[0],
  breedings: SpeciesDashboardDerivedInput[1],
  tasks: SpeciesDashboardDerivedInput[2],
  cages: SpeciesDashboardDerivedInput[3],
  shows: SpeciesDashboardDerivedInput[4],
  speciesProfile: SpeciesDashboardDerivedInput[5],
  herdById: SpeciesDashboardDerivedInput[6],
  today: SpeciesDashboardDerivedInput[7]
) {
  const activeGestations = useMemo(
    () =>
      breedings.filter((b) =>
        ACTIVE_PREBIRTH_AND_BORN_STATUSES.has(b.status)
      ),
    [breedings]
  );
  const breedingById = useMemo(
    () => new Map<string, BreedingRecord>(breedings.map((b) => [b.id, b])),
    [breedings]
  );
  const stalePostBirthByBreedingId = useMemo(() => {
    const counts = new Map<string, number>();
    for (const b of activeGestations) {
      if (!b.actualBirthDateIso || b.status === 'Missed') continue;
      const dam = herdById.get(b.damId);
      const sire = herdById.get(b.sireId);
      const effectiveSp = resolveEffectiveSpeciesProfileForBreeding(
        speciesProfile,
        dam,
        sire
      ).profile;
      const { staleEntries } = evaluateStalePostBirthTasksForBreeding(tasks, b, effectiveSp);
      if (staleEntries.length > 0) {
        counts.set(b.id, staleEntries.length);
      }
    }
    return counts;
  }, [activeGestations, herdById, speciesProfile, tasks]);

  const openTasksCount = useMemo(() => countOpenTasks(tasks), [tasks]);
  const upcomingShows = useMemo(
    () => shows.filter((s) => !s.eventDateIso || s.eventDateIso >= today),
    [shows, today]
  );
  const attentionAlert = useMemo(
    () => evaluateSpeciesNeedsAttentionAlert(animals, speciesProfile.name),
    [animals, speciesProfile.name]
  );
  const cagesOccupancySummary = useMemo(
    () => evaluateSpeciesCagesOccupancy(cages, animals, speciesProfile.name),
    [cages, animals, speciesProfile.name]
  );
  const facilityBoardModel = useMemo(
    () =>
      buildFacilityBoardModel({
        cages,
        animals,
        tasks,
        speciesName: speciesProfile.name,
        todayIso: today,
      }),
    [cages, animals, tasks, speciesProfile.name, today]
  );
  const assignableAnimals = useMemo(
    () => animals.filter((a) => isCageOccupyingAnimal(a)),
    [animals]
  );

  return {
    activeGestations,
    breedingById,
    stalePostBirthByBreedingId,
    openTasksCount,
    upcoming: upcomingShows,
    alert: attentionAlert,
    cagesOccupancySummary,
    facilityBoardModel,
    assignableAnimals,
  };
}
