/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Checks imported animals against the herd and asks before overwriting.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Facade re-exporting conflict types, existing-match lookup, contradictions, field resolution, sample-parent choices and pedigree-link sanitization from `conflictResolver/`.
 */

export type { AnimalConflictFieldKey, FieldResolutionChoice, AnimalImportConflict, ConflictSelectionMap, PreexistingAnimalMatch, AnimalImportLikelyMatch, LikelyMatchChoice } from './conflictResolver/conflictTypes';
export { makeConflictSelectionKey } from './conflictResolver/conflictTypes';

export { findSameNameHerdAnimals, findPreexistingAnimalMatch } from './conflictResolver/preexistingMatchIndex';

export { buildAnimalContradictions } from './conflictResolver/contradictionBuilder';

export { rowFoldConflict, buildInitialConflictSelections, resolveAnimalsWithConflictChoices } from './conflictResolver/conflictResolution';

export type { SampleParentImportChoice, SampleParentImportImpact } from './conflictResolver/sampleParentImport';
export { applySampleParentImportChoice, sampleParentImpactFor, mergeSampleParentImpacts } from './conflictResolver/sampleParentImport';

export { sanitizeImportedPedigreeLinks } from './conflictResolver/pedigreeLinkSanitization';
