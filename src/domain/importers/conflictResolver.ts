export type { AnimalConflictFieldKey, FieldResolutionChoice, AnimalImportConflict, ConflictSelectionMap, PreexistingAnimalMatch, AnimalImportLikelyMatch, LikelyMatchChoice } from './conflictResolver/conflictTypes';
export { makeConflictSelectionKey } from './conflictResolver/conflictTypes';

export { findSameNameHerdAnimals, findPreexistingAnimalMatch } from './conflictResolver/preexistingMatchIndex';

export { buildAnimalContradictions } from './conflictResolver/contradictionBuilder';

export { rowFoldConflict, buildInitialConflictSelections, resolveAnimalsWithConflictChoices } from './conflictResolver/conflictResolution';

export type { SampleParentImportChoice, SampleParentImportImpact } from './conflictResolver/sampleParentImport';
export { applySampleParentImportChoice, sampleParentImpactFor, mergeSampleParentImpacts } from './conflictResolver/sampleParentImport';

export { sanitizeImportedPedigreeLinks } from './conflictResolver/pedigreeLinkSanitization';
