/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: One printable-binder page builder per page kind (cover, species
 * overview, per-animal dossiers, the empty-scope notice and the document stylesheet) behind the
 * single `generateSpeciesBinderHtml` entry point in `binder.ts`.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Re-export barrel. The page builders, helpers and types live under `./binderSections/` by
 * concern (R10(a)); every public export name of the former single module is re-exported here so
 * all importers stay unchanged. Pure string builders only — no browser DOM (`window`, `document`),
 * no state and no snapshot reads of their own: every value arrives through the
 * `BinderSectionContext` the entry point derives once. Moving a template in or out of here must
 * keep the emitted bytes identical, so the header, CSS and section order are part of the
 * printable contract, not styling preferences.
 */

export { buildBinderCoverPageHtml } from './binderSections/coverPage';
export { buildBinderSpeciesOverviewHtml } from './binderSections/speciesOverview';
export { buildBinderAnimalDossiersHtml } from './binderSections/animalDossiers';
export { buildBinderEmptyDossierFallback } from './binderSections/emptyDossierFallback';
export { escapeHtml, renderBinderDocumentStyles } from './binderSections/helpers';
export type {
  AnimalKinshipSummary,
  BinderColorMode,
  BinderOptions,
  BinderRelatedAnimalEntry,
  BinderSectionContext,
  ResolvedBinderPalette,
} from './binderSections/types';
