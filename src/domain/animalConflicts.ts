/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Finds duplicate ear numbers, clashing records and stale edits before they overwrite herd data.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Facade re-exporting ear-number and tattoo collision checks, litter conflict plans, import conflict analysis and concurrent-edit merging from `animalConflicts/`.
 */

export {
  findEarNumberCollisions,
  listEarNumberClashGroups,
  isOverrideConfirmationValid,
  findSameSexDuplicateTattooCollisions,
  findAllSpeciesDuplicateTattooPeers,
} from './animalConflicts/earNumberTattooCollisions';

export {
  listBreedingLitterKits,
  listBreedingStillbornRecords,
  planLitterStillbornRecords,
  planLitterKitRecords,
  findLitterOffspringTattooConflicts,
  findOffspringRequiringParentSex,
} from './animalConflicts/breedingLitter';
export type { LitterOffspringDraft } from './animalConflicts/breedingLitter';

export {
  analyzeWorkspaceAnimalConflicts,
  applyImportConflictAttentionFlags,
  describeImportConflictCard,
  getConflictSortPriority,
} from './animalConflicts/workspaceAnalysisImport';
export type { AnimalConflictSummary, ImportConflictFlagResult } from './animalConflicts/workspaceAnalysisImport';

export { STALE_ANIMAL_SAVE_MESSAGE } from './animalConflicts/concurrentEdit';
export type { AnimalSaveDraft, AnimalConcurrentConflictField } from './animalConflicts/concurrentEdit';
export { ConcurrentEditConflictError, getAnimalOverwriteChangedFields, mergeConcurrentAnimalEdit } from './animalConflicts/concurrentEdit';
