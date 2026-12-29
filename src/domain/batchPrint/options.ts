/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Batch-print options: defaults from settings, page count and species-scoped animal selection.
 * PART 2 — FOR AI / DEVELOPERS: Option types, defaults, page count and selection helpers for `batchPrint/`.
 */

import { Animal, WorkspaceSettings, isSameSpecies } from '../models';

import { BatchPrintLayout } from './layouts';

export interface BatchPrintOptions {
  layout: BatchPrintLayout;
  /** Pedigree depth for `stacked_pedigrees` (compact formats always use 3 generations). */
  generations: 3 | 4 | 5 | 6;
  /** Embed animal primary photos when available. */
  includePhotos: boolean;
  /** Display animal and ancestor weights in species weight unit. */
  showWeights: boolean;
  /** Display coat color genotypes (triggers unverified / in-dev notice). */
  showGenotypes: boolean;
  /** Display breeder signature / contact footer on pedigree formats. */
  showBreederFooter: boolean;
  /** Optional breeder phone, email, or website line. */
  breederContactLine: string;
  /** Draw dashed cut / trim guides around cards on multi-up sheets. */
  includeCutLines: boolean;
  /** Embed scannable QR profile links on printed cage cards. */
  includeQrCodes: boolean;
  /** Paper layout for 4x6 photo cards: 2 cards on US Letter portrait or 1 card per 6"x4" sheet. */
  photoCardPaperMode: 'letter_2up' | 'photo_4x6';
}

export function buildDefaultBatchPrintOptions(
  settings: WorkspaceSettings,
  overrides?: Partial<BatchPrintOptions>
): BatchPrintOptions {
  const inheritedGen =
    settings.defaultGenerations === 4 ||
    settings.defaultGenerations === 5 ||
    settings.defaultGenerations === 6
      ? settings.defaultGenerations
      : 3;

  return {
    layout: overrides?.layout ?? 'cage_cards',
    generations: overrides?.generations ?? inheritedGen,
    includePhotos: overrides?.includePhotos ?? true,
    showWeights: overrides?.showWeights ?? true,
    showGenotypes: overrides?.showGenotypes ?? false,
    showBreederFooter: overrides?.showBreederFooter ?? true,
    breederContactLine: overrides?.breederContactLine ?? '',
    includeCutLines: overrides?.includeCutLines ?? true,
    includeQrCodes: overrides?.includeQrCodes ?? true,
    photoCardPaperMode: overrides?.photoCardPaperMode ?? 'letter_2up',
  };
}

export function computeBatchPrintPageCount(
  animalCount: number,
  options: Pick<BatchPrintOptions, 'layout' | 'photoCardPaperMode'>
): number {
  const safeCount = Math.max(0, Math.floor(animalCount));
  if (safeCount === 0) return 0;
  if (options.layout === 'cage_cards' || options.layout === 'qr_cards') return Math.ceil(safeCount / 8);
  if (options.layout === 'mini_pedigree_4up') return Math.ceil(safeCount / 4);
  if (options.layout === 'photo_cards_4x6') {
    return options.photoCardPaperMode === 'photo_4x6'
      ? safeCount
      : Math.ceil(safeCount / 2);
  }
  return safeCount;
}

/**
 * Resolves checked animal IDs into a deduplicated, strictly species-scoped ordered array.
 * Preserves the caller's visible/sorted list order first, then appends any additional
 * checked IDs that still belong to the active species (e.g., if a filter narrowed the view).
 */
export function resolveBatchPrintAnimals(
  checkedIds: readonly string[],
  visibleAnimals: readonly Animal[],
  allSpeciesAnimals: readonly Animal[],
  speciesName: string
): Animal[] {
  if (checkedIds.length === 0) return [];
  const checkedSet = new Set(checkedIds);
  const seen = new Set<string>();
  const ordered: Animal[] = [];

  for (const animal of visibleAnimals) {
    if (
      checkedSet.has(animal.id) &&
      !seen.has(animal.id) &&
      isSameSpecies(animal.species, speciesName)
    ) {
      seen.add(animal.id);
      ordered.push(animal);
    }
  }

  if (ordered.length < checkedSet.size) {
    const byId = new Map<string, Animal>();
    for (const animal of allSpeciesAnimals) {
      if (isSameSpecies(animal.species, speciesName)) {
        byId.set(animal.id, animal);
      }
    }
    for (const id of checkedIds) {
      if (seen.has(id)) continue;
      const found = byId.get(id);
      if (found) {
        seen.add(id);
        ordered.push(found);
      }
    }
  }

  return ordered;
}
