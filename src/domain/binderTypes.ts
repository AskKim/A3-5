/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The shared vocabulary of the printable binder — the options a caller asks for,
 * the at-a-glance palette that was resolved for paper, and the relative-of-this-animal cards the
 * binder prints. They live on their own so the binder's page builders can describe their inputs
 * without importing the file that assembles them.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Pure types only, no runtime values: `binder.ts` (the assembler) and `binderSections.ts` (the page
 * builders) both import from here, which is what keeps those two modules acyclic. The repo's
 * circular-dependency test counts `import type` edges — a type-only cycle still scores as a cycle —
 * so a shared type belongs in this module rather than in either side of the pair.
 *
 * `binder.ts` re-exports every name below, so callers keep importing from `./binder`.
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
