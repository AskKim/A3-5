/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */

export { BATCH_PRINT_LAYOUTS, getBatchPrintLayoutSpec } from './layouts';
export type { BatchPrintLayout, PhotoCardPaperMode, BatchPrintLayoutSpec } from './layouts';

export type { BatchPrintOptions } from './options';
export { buildDefaultBatchPrintOptions, computeBatchPrintPageCount, resolveBatchPrintAnimals } from './options';

export { buildBatchPrintFileName } from './fileName';

export { generateBatchPrintHtml } from './generate';
