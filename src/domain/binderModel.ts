/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The binder's settings, its print palette and the kinship rows a printed
 * dossier shows — the shapes both binder modules agree on.
 * PART 2 — FOR AI / DEVELOPERS: `binder.ts` and `binderSections.ts` both import these, so they live
 * in a leaf module: importing them from `binder.ts` made `binderSections -> binder -> binderSections`
 * a cycle. `binder.ts` re-exports every name here, so its public surface is unchanged.
 */
import type { Animal } from './models';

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
}

export interface ResolvedBinderPalette {
  mode: BinderColorMode;
  paperBg: '#FFFFFF';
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
