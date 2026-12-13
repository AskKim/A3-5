/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Everything the screens see about the selected species: its records, the
 * conflicts between its animals, and the inbreeding figures for the animal on screen.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Species selection and active-species data, extracted from `useWorkspaceStore` as a sub-hook
 * (Q7 slice: species selection and active species data).
 *
 * The store keeps the snapshot and the route; this slice derives one strictly species-isolated
 * view of it. Global routes (`home`, `settings`, …) skip the filtering entirely and return empty
 * collections, because a dashboard that is not inside a species must not pay for selecting one.
 *
 * The three builders are plain functions so the isolation rules can be tested without a React
 * renderer: `buildSpeciesBaseData` is the selector pass, `buildSpeciesConflictSummary` counts
 * what the herd screen badges, and `buildSpeciesCoiMap` evaluates only the animal the pedigree or
 * herd screen is showing.
 */
import { useMemo } from 'react';
import { NON_SPECIES_ROUTES, type WorkspaceRoute } from './workspaceRoutes';
import type {
  Animal,
  AnimalPhoto,
  AnimalReservation,
  BreedingRecord,
  CageLocation,
  CareLog,
  ClientContact,
  FeedAllocation,
  FeedBatch,
  JournalEntry,
  JudgeAssignment,
  JudgeClubContact,
  JudgeExpense,
  LedgerEntry,
  MileageLog,
  ProcessingLog,
  ShowEvent,
  SpeciesProfile,
  WaitlistEntry,
  WorkspaceSnapshot,
  WorkspaceTask,
  WoolHarvest,
  YouthProjectBook,
} from '../../domain/models';
import {
  isAnimalArchived,
  isAnimalInHerd,
  countAllSpeciesRecords,
  countSpeciesNonTestingRecords,
  countSpeciesTestingRecords,
  resolveSpeciesProfile,
  selectDefaultPedigreeSubjectId,
} from '../../domain/models';
import {
  buildSpeciesHerdMap,
  createSpeciesCoiEvaluator,
  type CoiAnalysis,
} from '../../domain/pedigreeCalculator';
import {
  analyzeWorkspaceAnimalConflicts,
  type AnimalConflictSummary,
} from '../../domain/animalConflicts';
import {
  selectSpeciesAnimalReservations,
  selectSpeciesAnimals,
  selectSpeciesBreedings,
  selectSpeciesCages,
  selectSpeciesCareLogs,
  selectSpeciesClientContacts,
  selectSpeciesFeedAllocations,
  selectSpeciesFeedBatches,
  selectSpeciesJudgeAssignments,
  selectSpeciesJudgeClubs,
  selectSpeciesJudgeExpenses,
  selectSpeciesJournalEntries,
  selectSpeciesLedgerEntries,
  selectSpeciesMileageLogs,
  selectSpeciesPhotoIndex,
  selectSpeciesProcessingLogs,
  selectSpeciesShows,
  selectSpeciesTasks,
  selectSpeciesWaitlistEntries,
  selectSpeciesWoolHarvests,
  selectSpeciesYouthProjectBooks,
} from './speciesSelectors';

/** The species-isolated slice of the snapshot, before conflicts and COI are layered on. */
export interface SpeciesBaseData {
  speciesProfile: SpeciesProfile;
  animals: Animal[];
  activeAnimals: Animal[];
  archivedAnimals: Animal[];
  animalPhotos: AnimalPhoto[];
  photosByAnimalId: Map<string, AnimalPhoto[]>;
  primaryPhotoByAnimalId: Map<string, AnimalPhoto>;
  herdById: Map<string, Animal>;
  cages: CageLocation[];
  breedings: BreedingRecord[];
  tasks: WorkspaceTask[];
  careLogs: CareLog[];
  shows: ShowEvent[];
  feedBatches: FeedBatch[];
  feedAllocations: FeedAllocation[];
  ledgerEntries: LedgerEntry[];
  processingLogs: ProcessingLog[];
  youthProjectBooks: YouthProjectBook[];
  clientContacts: ClientContact[];
  waitlistEntries: WaitlistEntry[];
  animalReservations: AnimalReservation[];
  woolHarvests: WoolHarvest[];
  mileageLogs: MileageLog[];
  journalEntries: JournalEntry[];
  judgeClubs: JudgeClubContact[];
  judgeAssignments: JudgeAssignment[];
  judgeExpenses: JudgeExpense[];
  testingRecordCount: number;
  nonTestingRecordCount: number;
  totalRecordCount: number;
}

interface SpeciesConflictSummary {
  map: Map<string, AnimalConflictSummary>;
  conflictedAnimalCount: number;
  activeConflictAnimalCount: number;
}

/** Strictly species-isolated slice of all records; empty collections on a non-species route. */
export function buildSpeciesBaseData(
  snapshot: WorkspaceSnapshot | null,
  activeSpeciesName: string,
  isNonSpeciesRoute: boolean
): SpeciesBaseData | null {
  if (!snapshot) return null;
  const speciesProfile = resolveSpeciesProfile(activeSpeciesName, snapshot.speciesProfiles);
  if (isNonSpeciesRoute) {
    return {
      speciesProfile,
      animals: [],
      activeAnimals: [],
      archivedAnimals: [],
      animalPhotos: [],
      photosByAnimalId: new Map<string, AnimalPhoto[]>(),
      primaryPhotoByAnimalId: new Map<string, AnimalPhoto>(),
      herdById: new Map<string, Animal>(),
      cages: [],
      breedings: [],
      tasks: [],
      careLogs: [],
      shows: [],
      feedBatches: [],
      feedAllocations: [],
      ledgerEntries: [],
      processingLogs: [],
      youthProjectBooks: [],
      clientContacts: [],
      waitlistEntries: [],
      animalReservations: [],
      woolHarvests: [],
      mileageLogs: [],
      journalEntries: [],
      judgeClubs: [],
      judgeAssignments: [],
      judgeExpenses: [],
      testingRecordCount: 0,
      nonTestingRecordCount: 0,
      totalRecordCount: 0,
    };
  }
  const animals = selectSpeciesAnimals(snapshot.animals, speciesProfile.name);

  const activeAnimals = animals.filter((a) => isAnimalInHerd(a));
  const archivedAnimals = animals.filter((a) => isAnimalArchived(a));

  const herdById = buildSpeciesHerdMap(animals, speciesProfile.name);
  const cages = selectSpeciesCages(snapshot.cages, speciesProfile.name);
  const breedings = selectSpeciesBreedings(snapshot.breedings, speciesProfile.name);
  // Archived animals stay in storage for pedigrees but do not generate active incomplete tasks
  const tasks = selectSpeciesTasks(snapshot.tasks, speciesProfile.name, archivedAnimals);
  const careLogs = selectSpeciesCareLogs(snapshot.careLogs, speciesProfile.name);
  const { animalPhotos, photosByAnimalId, primaryPhotoByAnimalId } = selectSpeciesPhotoIndex(
    snapshot.animalPhotos ?? [],
    speciesProfile.name
  );
  const shows = selectSpeciesShows(snapshot.shows, speciesProfile.name);
  const feedBatches = selectSpeciesFeedBatches(snapshot.feedBatches, speciesProfile.name);
  const feedAllocations = selectSpeciesFeedAllocations(
    snapshot.feedAllocations,
    speciesProfile.name
  );
  const ledgerEntries = selectSpeciesLedgerEntries(snapshot.ledgerEntries, speciesProfile.name);
  const processingLogs = selectSpeciesProcessingLogs(snapshot.processingLogs, speciesProfile.name);
  const youthProjectBooks = selectSpeciesYouthProjectBooks(
    snapshot.youthProjectBooks,
    speciesProfile.name
  );
  const clientContacts = selectSpeciesClientContacts(snapshot.clientContacts, speciesProfile.name);
  const waitlistEntries = selectSpeciesWaitlistEntries(
    snapshot.waitlistEntries,
    speciesProfile.name
  );
  const animalReservations = selectSpeciesAnimalReservations(
    snapshot.animalReservations,
    speciesProfile.name
  );
  const woolHarvests = selectSpeciesWoolHarvests(snapshot.woolHarvests, speciesProfile.name);
  const mileageLogs = selectSpeciesMileageLogs(snapshot.mileageLogs, speciesProfile.name);
  const journalEntries = selectSpeciesJournalEntries(snapshot.journalEntries, speciesProfile.name);
  const judgeClubs = selectSpeciesJudgeClubs(snapshot.judgeClubs, speciesProfile.name);
  const judgeAssignments = selectSpeciesJudgeAssignments(
    snapshot.judgeAssignments,
    speciesProfile.name
  );
  const judgeExpenses = selectSpeciesJudgeExpenses(snapshot.judgeExpenses, speciesProfile.name);

  const testingRecordCount = countSpeciesTestingRecords(snapshot, speciesProfile.name);
  const nonTestingRecordCount = countSpeciesNonTestingRecords(snapshot, speciesProfile.name);
  const totalRecordCount = countAllSpeciesRecords(snapshot, speciesProfile.name);

  return {
    speciesProfile,
    animals,
    activeAnimals,
    archivedAnimals,
    animalPhotos,
    photosByAnimalId,
    primaryPhotoByAnimalId,
    herdById,
    cages,
    breedings,
    tasks,
    careLogs,
    shows,
    feedBatches,
    feedAllocations,
    ledgerEntries,
    processingLogs,
    youthProjectBooks,
    clientContacts,
    waitlistEntries,
    animalReservations,
    woolHarvests,
    mileageLogs,
    journalEntries,
    judgeClubs,
    judgeAssignments,
    judgeExpenses,
    testingRecordCount,
    nonTestingRecordCount,
    totalRecordCount,
  };
}

/** Count the conflicts the herd screen badges, keyed by animal id. */
export function buildSpeciesConflictSummary(
  baseSpeciesData: SpeciesBaseData | null,
  isNonSpeciesRoute: boolean
): SpeciesConflictSummary {
  if (!baseSpeciesData || isNonSpeciesRoute || baseSpeciesData.animals.length === 0) {
    return {
      map: new Map<string, AnimalConflictSummary>(),
      conflictedAnimalCount: 0,
      activeConflictAnimalCount: 0,
    };
  }
  const map = analyzeWorkspaceAnimalConflicts(baseSpeciesData.animals);
  let conflictedAnimalCount = 0;
  let activeConflictAnimalCount = 0;
  for (const summary of map.values()) {
    if (summary.hasAnyConflict) conflictedAnimalCount++;
    if (summary.hasActiveConflict) activeConflictAnimalCount++;
  }
  return { map, conflictedAnimalCount, activeConflictAnimalCount };
}

/** Inbreeding figures for the one animal the pedigree or herd screen is showing. */
export function buildSpeciesCoiMap(
  baseSpeciesData: SpeciesBaseData | null,
  isNonSpeciesRoute: boolean,
  route: WorkspaceRoute,
  pedigreeAnimalId: string | null,
  selectedAnimalId: string | null
): Map<string, CoiAnalysis> {
  const map = new Map<string, CoiAnalysis>();
  if (!baseSpeciesData || isNonSpeciesRoute || baseSpeciesData.animals.length === 0) return map;
  if (route === 'pedigree') {
    const targetSubject =
      (pedigreeAnimalId && baseSpeciesData.herdById.get(pedigreeAnimalId)) ||
      baseSpeciesData.herdById.get(selectDefaultPedigreeSubjectId(baseSpeciesData.animals) ?? '') ||
      baseSpeciesData.animals[0] ||
      null;
    if (targetSubject) {
      const evaluator = createSpeciesCoiEvaluator(baseSpeciesData.herdById);
      map.set(targetSubject.id, evaluator.calculateAnimalCoi(targetSubject));
    }
  } else if (route === 'herd' && selectedAnimalId) {
    const selected = baseSpeciesData.herdById.get(selectedAnimalId);
    if (selected) {
      const evaluator = createSpeciesCoiEvaluator(baseSpeciesData.herdById);
      map.set(selected.id, evaluator.calculateAnimalCoi(selected));
    }
  }
  return map;
}

interface SpeciesSelectionDeps {
  snapshot: WorkspaceSnapshot | null;
  activeSpeciesName: string;
  route: WorkspaceRoute;
  pedigreeAnimalId: string | null;
  selectedAnimalId: string | null;
}

interface SpeciesSelection {
  isNonSpeciesRoute: boolean;
  baseSpeciesData: SpeciesBaseData | null;
  conflictsBySpeciesAnimalId: SpeciesConflictSummary;
  coiByAnimalId: Map<string, CoiAnalysis>;
}

export function useSpeciesSelection(deps: SpeciesSelectionDeps): SpeciesSelection {
  const { snapshot, activeSpeciesName, route, pedigreeAnimalId, selectedAnimalId } = deps;
  const isNonSpeciesRoute = NON_SPECIES_ROUTES.has(route);

  const baseSpeciesData = useMemo(
    () => buildSpeciesBaseData(snapshot, activeSpeciesName, isNonSpeciesRoute),
    [snapshot, activeSpeciesName, isNonSpeciesRoute]
  );

  const conflictsBySpeciesAnimalId = useMemo(
    () => buildSpeciesConflictSummary(baseSpeciesData, isNonSpeciesRoute),
    [baseSpeciesData, isNonSpeciesRoute]
  );

  const coiByAnimalId = useMemo(
    () =>
      buildSpeciesCoiMap(
        baseSpeciesData,
        isNonSpeciesRoute,
        route,
        pedigreeAnimalId,
        selectedAnimalId
      ),
    [baseSpeciesData, isNonSpeciesRoute, route, pedigreeAnimalId, selectedAnimalId]
  );

  return { isNonSpeciesRoute, baseSpeciesData, conflictsBySpeciesAnimalId, coiByAnimalId };
}
