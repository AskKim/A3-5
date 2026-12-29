/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Public binder section types: paper mode, options, resolved palette, related-animal entries, kinship summary and the per-binder context.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Moved verbatim out of `src/domain/binderSections.ts` (R10(a), fifth file); the barrel re-exports them.
 */

import type { getSpeciesIdentifierLabels } from '../models';
import type {
  Animal,
  AnimalPhoto,
  BreedingRecord,
  CageLocation,
  CareLog,
  ShowEvent,
  SpeciesProfile,
  WeightUnit,
  WorkspaceSettings,
} from '../models';
import type { CoiAnalysis } from '../pedigreeCalculator';

/** Color PS paper mode: workspace accents on white paper, or pure black ink. */
export type BinderColorMode = 'color' | 'ink_saver';

export interface BinderOptions {
  /** Uses Workspace Color Picker accents on pure `#FFFFFF` paper (`'color'`) or pure black ink (`'ink_saver'`). */
  colorMode: BinderColorMode;
  /** Default `false` (Active & Current stock) for interactive printable preview; `true` includes Archived, Sold & Deceased. */
  includeArchived: boolean;
  /** Pedigree chart depth; inherits `WorkspaceSettings.defaultGenerations` by default. */
  generations: 3 | 4 | 5 | 6;
  /** Include animal portrait & uploaded gallery photos with captions/notes. */
  includePhotos: boolean;
  /** Include Cover Page, inherited Workspace/Species overview metadata, and Breeder Certification Signature block. */
  includeCoverAndSignature: boolean;
  /** Include Herd Index (TOC), Species Schedule & Milestones, Species Memo, Cage Directory & Shows Overview. */
  includeSpeciesOverview: boolean;
  /** Include per-animal Medical/Care History & Litters/Birthings sections. */
  includeHealthAndLitters: boolean;
  /** Include per-animal Shows, Registration #, Related In-Herd Animals, Offspring, Noteworthy Relatives & Notes. */
  includeShowsAndKinship: boolean;
  /** Optional breeder contact or herd-transfer line shown on the cover certification & footer. */
  breederTransferNote?: string;
  /**
   * Embed photo thumbnails instead of full-resolution payloads. The backup
   * ZIP sets this (batch 11): the archive already carries every photo as a
   * real file, so the binder inside it needs only a readable preview, and
   * full-res embeds were most of its size and build time at herd scale. The
   * standalone printable binder keeps full photos.
   */
  preferThumbnails?: boolean;
}

export interface ResolvedBinderPalette {
  mode: BinderColorMode;
  paperBg: string;
  ink: string;
  mutedInk: string;
  primary: string;
  accent: string;
  male: string;
  female: string;
  border: string;
  hairline: string;
}

export interface BinderRelatedAnimalEntry {
  animal: Animal;
  relationLabel: string;
  inHerd: boolean;
  otherParentLabel?: string;
  achievementBadge?: string;
}

export interface AnimalKinshipSummary {
  directOffspring: BinderRelatedAnimalEntry[];
  inHerdRelatives: BinderRelatedAnimalEntry[];
  noteworthyRelatives: BinderRelatedAnimalEntry[];
}


/** Everything the page builders read, derived once by `generateSpeciesBinderHtml`. */
export interface BinderSectionContext {
  settings: WorkspaceSettings;
  options: BinderOptions;
  sp: SpeciesProfile;
  effectiveUnit: WeightUnit;
  unitInherited: boolean;
  palette: ResolvedBinderPalette;
  idLabels: ReturnType<typeof getSpeciesIdentifierLabels>;
  generatedIso: string;
  generatedDateLabel: string;
  workspaceTitle: string;
  breederTitle: string;
  herdById: Map<string, Animal>;
  allSpeciesAnimals: Animal[];
  photosByAnimalId: Map<string, AnimalPhoto[]>;
  speciesCareLogs: CareLog[];
  speciesBreedings: BreedingRecord[];
  speciesShows: ShowEvent[];
  speciesCages: CageLocation[];
  activeAnimals: Animal[];
  archivedAnimals: Animal[];
  includedAnimals: Animal[];
  careLogsByAnimal: Map<string, CareLog[]>;
  breedingsByAnimal: Map<string, BreedingRecord[]>;
  showsByAnimal: Map<string, ShowEvent[]>;
  speciesPhotos: AnimalPhoto[];
  transferNote: string;
  /** One animal's kinship, from the binder's own herd and care-log lookups, built once per binder. */
  kinshipFor: (subject: Animal) => AnimalKinshipSummary;
  /**
   * One animal's COI from the binder's single shared evaluator (batch 11):
   * index, pedigree table and dossier ask for the same animal, and a fresh
   * evaluator per ask threw away the kinship cache every time.
   */
  coiFor: (subject: Animal) => CoiAnalysis;
}
