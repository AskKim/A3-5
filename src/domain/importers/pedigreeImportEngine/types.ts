/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The shared shapes for the pedigree import engine: the parsed cell record, the import scope and the helper that makes a stable animal id.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Types for the pedigree import engine: `ParsedCellMeta`, `PedigreeImportScope` (`tables` or `formal-pedigree-html`) and `pedigreeImportEntityId` via `fnv1a32Base36` and `slugifySegment`.
 */

import {
  BiologicalSex,
  fnv1a32Base36,
  slugifySegment,
} from './shared';

export function pedigreeImportEntityId(prefix: string, species: string, seed: string): string {
  const sSlug = slugifySegment(species, 'item');
  const cleanSeed = seed.trim().toLowerCase();
  return `${prefix}-${sSlug}-${fnv1a32Base36(cleanSeed)}`;
}

export interface ParsedCellMeta {
  name: string;
  tattoo: string;
  variety: string;
  breed: string;
  weightGrams: number;
  birthDateIso: string;
  registrationNumber: string;
  grandChampionNumber: string;
  legsCount: number;
  genotypeRaw: string;
  sex: BiologicalSex;
  notes: string;
  /**
   * A show sheet the chart names in full ("MAC Convention 2024"), kept verbatim so the card that
   * creates the show can use the breeder's own words. Never a stand-in for a leg count.
   */
  showName: string;
  /** The award exactly as the chart wrote it; the card maps it to a code when one matches. */
  showAward: string;
  isUnknown: boolean;
}


/** File families the shared pedigree parser reads; each registered importer picks one. */
export type PedigreeImportScope = 'tables' | 'formal-pedigree-html';
