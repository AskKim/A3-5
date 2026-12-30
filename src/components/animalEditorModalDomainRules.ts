/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The validation, genetics and save-conflict helpers the animal editor form uses, gathered in one place.
 * PART 2 — FOR AI / DEVELOPERS: Local import-fan-out reducer for `AnimalEditorModal.tsx`. Re-exports the
 * same domain names unchanged so the modal imports them from here instead of separate modules. No logic
 * lives here.
 */

export { sanitizeAnimalCustomFields } from '../domain/customSpeciesFields';
export { resolveHerdBreedSpelling } from '../domain/breedSpelling';
export { buildLittermateDraft } from '../domain/cloneLittermateDraft';
export { isValidCalendarIsoDate } from '../domain/animalTimeline';
export {
  deceasedBeforeBirthDateMessage,
  duplicateTattooMessage,
  futureBirthDateMessage,
  parentBirthOrderMessage,
  grandChampionEntryMessage,
  missingIdentityMessage,
  showLegsEntryMessage,
} from '../domain/models/animalEditorGuards';
export { hasShowWithJudgeResult } from '@askkim/pedigree-shows/showResults';
export { ConcurrentEditConflictError } from '../domain/animalConflicts';
export type { AnimalSaveDraft } from '../domain/animalConflicts';
export { evaluateWithdrawalDispositionWarning } from '../domain/alerts';
export { reconcileCarrierTraitLists } from '../domain/carrierGenetics';
export { parseGenotypeString } from '../domain/geneticsEngine';
