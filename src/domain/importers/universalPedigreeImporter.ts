/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: the old front door for the spreadsheet and Evans-chart importers. It now only
 * hands the two importers on from the files that own them.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Compatibility re-export for the pedigree importers (`src/domain/importers/universalPedigreeImporter.ts`).
 *
 * The readers moved apart so each format can leave the build on its own: the spreadsheet/JSON reader
 * lives in `csvPedigreeImporter.ts`, the Evans `.HTM` reader in `evansPedigreeImporter.ts`, and the
 * scaffolding they share in `pedigreeImportEngine.ts`. Each format module exports exactly one thing the
 * app graph imports — its `PlatformImporter` — which is what `MODULE_BUILD_STUBS` redirects.
 *
 * This file is kept only for the existing test imports (`universalPedigreeImporterFlows`,
 * `resilienceAndUniversalImport`, the residuals suites). Nothing in the app graph may import it: the
 * worker reaches the two entries through `registry.ts`, which names the owning modules directly, so a
 * hidden format's reader still leaves the worker bundle.
 */

export { UniversalPedigreeImporter } from './csvPedigreeImporter';
export { EvansPedigreeImporter } from './evansPedigreeImporter';
export type { PedigreeImportState, PedigreeImportScope } from './pedigreeImportEngine';
