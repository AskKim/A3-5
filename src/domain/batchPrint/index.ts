/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Public entry for batch print: re-exports layouts, options, file name and the HTML generator.
 * PART 2 — FOR AI / DEVELOPERS: Barrel for `src/domain/batchPrint/`.
 */

export { BATCH_PRINT_LAYOUTS, getBatchPrintLayoutSpec } from './layouts';

export type { BatchPrintOptions } from './options';
export { buildDefaultBatchPrintOptions, computeBatchPrintPageCount, resolveBatchPrintAnimals } from './options';

export { buildBatchPrintFileName } from './fileName';

export { generateBatchPrintHtml } from './generate';
