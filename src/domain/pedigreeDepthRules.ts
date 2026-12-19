/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Holds how many generations a printed or exported document may draw, in one place.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Ruled pedigree depth for documents (`src/domain/pedigreeDepthRules.ts`).
 *
 * Kim's rule, written out so a document cannot drift from it:
 * - The screen never goes below three. Its floor lives in `usePedigreeScreenBindings.tsx`
 *   (`MIN_DRAWN_PEDIGREE_GENERATIONS = 3`), not here.
 * - A QR code stops at three, because the full import file follows later.
 * - A printed or exported document has its own floor of four while the app is in development, because
 *   a printed page costs the phone nothing.
 * - Three is a depth the keeper may choose for a document. It is not a default and not a document
 *   floor: only the keeper's own request reaches it.
 * - The blank write-in form is the one document below that floor: it draws three, because ARBA
 *   registration needs three generations, and a fourth is too small to hand-write.
 * - Eight is the current target. Nine is not built and not a rule.
 * - Every document says where the drawing stopped, and how many generations it holds.
 */

import { normalizePedigreeGenerationDepth, type PedigreeGenerationDepth } from './models';

/** The depth the on-screen Pedigree preview opens at until the keeper chooses another. */
export const PEDIGREE_PREVIEW_DEFAULT_GENERATIONS: PedigreeGenerationDepth = 4;

/**
 * The depth the on-screen preview opens at: the keeper's last chosen preview depth when the
 * workspace remembers one, otherwise four. This is not a document floor and does not touch the
 * print or export depth.
 */
export function resolveOpeningPreviewGenerations(lastChosen: unknown): PedigreeGenerationDepth {
  return normalizePedigreeGenerationDepth(lastChosen, PEDIGREE_PREVIEW_DEFAULT_GENERATIONS);
}

/** A drawing carried inside a QR code stops here; the full import file follows later. */
export const PEDIGREE_QR_GENERATIONS = 3;

/** The lowest depth a printed or exported document draws while the app is in development. */
export const PEDIGREE_DOCUMENT_FLOOR_GENERATIONS = 4;

/** The current depth target for a document. Not a promise; nine is not built. */
export const PEDIGREE_DOCUMENT_TARGET_GENERATIONS = 8;

/**
 * The blank write-in form draws three generations: ARBA registration needs three, and a fourth is
 * too small to hand-write. It is the one document allowed below the floor of four.
 */
export const PEDIGREE_BLANK_WRITE_IN_GENERATIONS = 3;

/** The depth a document draws, and the sentence to print when a cap or the keeper's choice applied. */
export interface ResolvedDocumentDepth {
  /** The depth the document draws. */
  depth: PedigreeGenerationDepth;
  /** The depth the caller asked for, after normalising out anything that is not a depth. */
  requested: PedigreeGenerationDepth;
  /** Visible sentence saying where the drawing stopped; empty when nothing was cut. */
  stopNote: string;
  /** The same stop in one short line, for a PDF header where space is tight. */
  stopMark: string;
}

/**
 * Resolves the depth a printed or exported document draws.
 *
 * `ceiling` is the deepest a given document layout can draw. Its own practical limit is named by the
 * caller so the stop is always printed, never silent.
 */
export function resolveDocumentPedigreeDepth(
  requested: unknown,
  ceiling: PedigreeGenerationDepth = PEDIGREE_DOCUMENT_TARGET_GENERATIONS
): ResolvedDocumentDepth {
  const asked = normalizePedigreeGenerationDepth(requested, PEDIGREE_DOCUMENT_FLOOR_GENERATIONS);
  const max = Math.max(PEDIGREE_DOCUMENT_FLOOR_GENERATIONS, ceiling);
  // Three is the keeper's own choice for a document, so it passes the floor only when it is what
  // was asked for. Any other depth starts at four.
  const depth =
    asked < PEDIGREE_DOCUMENT_FLOOR_GENERATIONS
      ? asked
      : (Math.min(asked, max) as PedigreeGenerationDepth);

  const stopNote =
    depth < asked
      ? `Drawing stopped at generation ${depth}: this document layout goes no deeper.`
      : depth < PEDIGREE_DOCUMENT_FLOOR_GENERATIONS
        ? `Drawing stopped at generation ${depth}: you chose ${depth} generations for this document.`
        : '';

  const stopMark = stopNote ? `Drawing stopped at generation ${depth}.` : '';
  return { depth, requested: asked, stopNote, stopMark };
}

/**
 * Resolves the depth the blank write-in form draws. It is the one document that starts at three,
 * not four, because ARBA registration needs three generations and a fourth is hard to hand-write.
 * The keeper may still ask for 4, 5 or 6; the layout ceiling of six prints its stop as usual.
 */
export function resolveBlankWriteInPedigreeDepth(
  requested: unknown,
  ceiling: PedigreeGenerationDepth = 6
): ResolvedDocumentDepth {
  const asked = normalizePedigreeGenerationDepth(requested, PEDIGREE_BLANK_WRITE_IN_GENERATIONS);
  const max = Math.max(PEDIGREE_BLANK_WRITE_IN_GENERATIONS, ceiling);
  const depth = Math.min(asked, max) as PedigreeGenerationDepth;
  const stopNote =
    depth < asked
      ? `Drawing stopped at generation ${depth}: this document layout goes no deeper.`
      : '';

  const stopMark = stopNote ? `Drawing stopped at generation ${depth}.` : '';
  return { depth, requested: asked, stopNote, stopMark };
}

/** The one sentence every document prints: how many generations it holds, then why it stopped. */
export function describeDocumentDepth(resolved: ResolvedDocumentDepth): string {
  const count = `This document holds ${resolved.depth} generations.`;
  return resolved.stopNote ? `${count} ${resolved.stopNote}` : count;
}
