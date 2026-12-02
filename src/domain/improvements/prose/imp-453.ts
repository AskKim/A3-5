/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The written explanation for IMP-453, kept out of the boot payload.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Lazily resolved prose for one entry: `loadImprovementsProse()` dynamic-imports the generated
 * `./index.ts` beside this file, so the ledger renders exactly what this module holds without these
 * strings riding in the data chunk.
 */
import type { ImprovementProse } from '../types';

export const PROSE_IMP_453: ImprovementProse = {
  summary:
    '`generateSpeciesBinderHtml` owned every binder page template in one 1,176-line function. It is now a 156-line entry point that derives the binder context once and calls one builder per page kind from the new `src/domain/binderSections.ts`: `buildBinderCoverPageHtml` (cover, herd totals, breeder certification), `buildBinderSpeciesOverviewHtml` (herd index, care milestones, species memo, cage directory, shows), `buildBinderAnimalDossiersHtml` (the four dossier sheets, including the pedigree table helper that moved with them), `buildBinderEmptyDossierFallback`, and `renderBinderDocumentStyles` (the printable stylesheet). The builders take the immutable `BinderSectionContext` and share `escapeHtml`, `escapeMultilineHtml` and `formatUnitLabel`, which moved to the same module; `computeAnimalKinshipSummary` stays exported from `binder.ts` (syncAndExports and the suite import it) and reaches the dossier builder as `kinshipFor` so the two modules never import each other. Every template moved verbatim: five option combinations (default, archived, colour, 4-generation without photos, ink-saver without cover/overview) produce identical SHA-256 digests and byte lengths on the pre-split tree in a baseline worktree and on this one.',
  userIntent:
    'The spaghetti audit measured functions, not files, and this was the largest single function in the app: every page kind edited the same 1,176 lines, so a change to the show table risked the cover certificate and no reviewer could see one page in isolation. Splitting it by page kind gives each printable section one owner while keeping the printed document — which breeders sign and hand to buyers — byte-for-byte identical, because a binder that silently loses a page or a caption is a data-integrity problem, not a refactor.',
  restorePlaybook: [
    'Keep `generateSpeciesBinderHtml` as the only entry point in `src/domain/binder.ts`: the exporter registry, backup archive, sync/export path and the suite all import it from there, and IMP-220 pins it.',
    'Keep each builder a pure function of `BinderSectionContext`: the destructuring line at the top of a builder is its declared input, and adding a value means extending the context, never reading the snapshot inside a builder.',
    'Keep `kinshipFor` injected. `computeAnimalKinshipSummary` must stay exported from `binder.ts`; importing it back into `binderSections.ts` would make the two modules import each other, which the chunk gate treats as a cycle.',
    'Keep the section order and the stylesheet literal unchanged. Byte identity was proved by comparing SHA-256 digests of five option combinations against the pre-split tree, so reordering the body template or restyling the CSS is a behaviour change that needs the owner, not a tidy-up.',
    'Regenerate rather than hand-edit: `npm run regen:entries`, `npm run regen:ledgers`, `npx tsx scripts/list-modules.ts --write` and `npx tsx scripts/verify-inventory.ts --write` own `index.ts`, the ledgers, `MODULES.md` and the inventory bullet this entry added.',
  ],
};
