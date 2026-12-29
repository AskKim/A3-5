/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The shared door to the pedigree import reader: turns pedigree rows and ancestor notes into draft animals and a review preview the keeper can check before saving.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Barrel for the pedigree import engine concerns under `src/domain/importers/pedigreeImportEngine/`: re-exports entity ids, text parsing, state and preview builders.
 */

export { pedigreeImportEntityId } from './pedigreeImportEngine/types';
export type { ParsedCellMeta, PedigreeImportScope } from './pedigreeImportEngine/types';
export { parseAncestorTextLines, normalizeSexLoose, detectSpeciesFromText } from './pedigreeImportEngine/textParsing';
export { createPedigreeImportState } from './pedigreeImportEngine/state';
export type { PedigreeImportState } from './pedigreeImportEngine/state';
export { buildPedigreeImportPreview, mergePedigreeImportPreviews } from './pedigreeImportEngine/preview';
