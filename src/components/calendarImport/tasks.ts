/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Works out the tasks each imported pairing implies for the calendar import review, using the same dates as the Breeding page so the review cannot promise a chore the write would not make.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Builds one `CalendarImportTaskPlan` per pairing with `planCalendarImportTasks` for each event id in the resolved import plan.
 */
import type { Animal, BreedingRecord, SpeciesProfile, WorkspaceTask } from '../../domain/models';
import { addDaysIso, resolveSpeciesProfile } from '../../domain/models';
import { resolveEffectiveSpeciesProfileForBreeding } from '../../domain/taskMaster';
import type { CalendarImportPlan } from './shared';
import type { resolveCalendarImportPlan } from '../../domain/calendarImportApply';
import { planCalendarImportTasks, type CalendarImportTaskPlan } from '../../domain/calendarImportTasks';

export function buildCalendarImportTaskPlans(
  plan: ReturnType<typeof resolveCalendarImportPlan>,
  speciesProfiles: SpeciesProfile[],
  tasks: WorkspaceTask[],
  animals: Animal[] = []
): Map<string, CalendarImportTaskPlan> {
  // The chores each pairing implies, split into the ones it adds and the ones the keeper already has.
  // The dates come from the same generator the Breeding page uses, so the review cannot promise a
  // chore the write would not make.
  const map = new Map<string, CalendarImportTaskPlan>();
  for (const pairing of plan.pairings) {
    const dam = animals.find((animal) => animal.id === pairing.dam.animalId);
    const sire = animals.find((animal) => animal.id === pairing.sire.animalId);
    const profile = resolveEffectiveSpeciesProfileForBreeding(
      resolveSpeciesProfile(pairing.speciesName, speciesProfiles),
      dam,
      sire
    ).profile;
    const breeding: BreedingRecord = {
      id: '',
      species: pairing.speciesName,
      sireId: pairing.sire.animalId,
      damId: pairing.dam.animalId,
      sireName: pairing.sire.name,
      damName: pairing.dam.name,
      bredDateIso: pairing.bredDateIso,
      expectedDueDateIso: addDaysIso(pairing.bredDateIso, profile.gestationDays),
      actualBirthDateIso: '',
      projectedCoiPercent: 0,
      liveCount: 0,
      stillbornCount: 0,
      fosteredCount: 0,
      weanedCount: 0,
      offspringCreated: false,
      status: pairing.status,
      notes: '',
      createdAt: '',
      updatedAt: '',
    };
    map.set(
      pairing.eventId,
      planCalendarImportTasks({ breeding, speciesProfile: profile, existingTasks: tasks })
    );
  }
  return map;
}
