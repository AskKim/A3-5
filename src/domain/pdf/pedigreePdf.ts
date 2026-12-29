/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Prints the multi-generation pedigree chart as a PDF.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Facade re-exporting pedigree PDF bytes, page ops and cell layout from `pedigreePdf/`.
 */

export type { PedigreePdfExportParams, PedigreeCellLine, PedigreeCellBlock } from './pedigreePdf/shared';
export { buildPedigreePdfBytes } from './pedigreePdf/bytesWriter';
export { createPedigreePageOps } from './pedigreePdf/pageOps';
export { pedigreeCellNameLineLimit, fitPedigreeCellLines, layoutPedigreeCellBlock } from './pedigreePdf/cellLayout';