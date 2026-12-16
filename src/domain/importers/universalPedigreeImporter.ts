/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: the old front door for the spreadsheet/JSON pedigree importer. It now only
 * hands that importer on from the file that owns it.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Compatibility re-export for the pedigree importer (`src/domain/importers/universalPedigreeImporter.ts`).
 *
 * The reader lives in `csvPedigreeImporter.ts`, and the scaffolding it shares in
 * `pedigreeImportEngine.ts`. The reader module exports the `PlatformImporter` the app graph imports,
 * which is what `MODULE_BUILD_STUBS` redirects.
 *
 * This file is kept only for the existing test imports (`universalPedigreeImporterFlows`,
 * `resilienceAndUniversalImport`, the residuals suites). Nothing in the app graph may import it: the
 * worker reaches the entry through `registry.ts`, which names the owning module directly, so a
 * hidden format's reader still leaves the worker bundle.
 */

export { UniversalPedigreeImporter } from './csvPedigreeImporter';
export type { PedigreeImportState, PedigreeImportScope } from './pedigreeImportEngine';
