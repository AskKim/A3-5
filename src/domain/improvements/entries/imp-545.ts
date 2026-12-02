/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The PDF exporter's byte-level helpers and its file-writing tail now live in two small modules, and every pedigree PDF it produces is byte-for-byte the same as before.
 * PART 2 — FOR AI / DEVELOPERS: IMP-545, row 1 of `handoff-component-decomposition`'s much-larger-than-1,000 cluster (the `src/domain/pdfExporter.ts` slice), allocated from `claims/IMP-545.json`.
 *
 * `pdfExporter.ts` carried the text/byte primitives inline and two copies of the PDF 1.4
 * object/xref/trailer writer. `src/domain/pdf/pdfPrimitives.ts` now holds the ASCII folding, literal
 * escaping, width estimate, word wrap, ASCII/uint8 encoders, point formatter, JPEG guard, generation
 * titles and ancestor label; `src/domain/pdf/pdfDocument.ts` holds `assemblePdfDocument`, the one
 * copy of the writer both exporters call. The primitives moved verbatim — same replacements, same
 * factors, same truncation — and are re-exported through `pdfExporter.ts`, which went 1,248 → 1,081
 * lines with no call site moved and no builder body edited.
 */
import type { ImprovementEntry } from '../types';

export const IMP_545: ImprovementEntry = {
  id: 'IMP-545',
  claimToken: 'd841f587-63f4-417a-a711-12272c76202a',
  title: 'The PDF Writer Byte Helpers And File Tail Are Two Modules',
  category: 'diagnostics-sync',
  release: 'post-alpha.3',
  source: 'session',
  decidedOn: '2026-12-02',
  status: 'active',
  files: [
    'src/domain/pdfExporter.ts',
    'src/domain/pdf/pdfPrimitives.ts',
    'src/domain/pdf/pdfDocument.ts',
    'src/domain/__tests__/pdfPrimitives.test.ts',
    'src/domain/__tests__/pdfDocument.test.ts',
    'src/domain/improvements/entries/imp-545.ts',
    'src/domain/improvements/prose/imp-545.ts',
    'src/domain/improvements/claims/IMP-545.json',
  ],
  invariants: [
    {
      filePath: 'src/domain/pdfExporter.ts',
      requiredSubstrings: [
        "import { assemblePdfDocument } from './pdf/pdfDocument';",
        'return assemblePdfDocument(objects);',
        "export type { PdfRasterImage };",
      ],
      forbiddenSubstrings: ['const pdfChunks: Uint8Array[]'],
    },
    {
      filePath: 'src/domain/pdf/pdfDocument.ts',
      requiredSubstrings: ['export function assemblePdfDocument(', '%PDF-1.4'],
    },
    {
      filePath: 'src/domain/pdf/pdfPrimitives.ts',
      requiredSubstrings: ['export function toPdfAscii(', 'export function isValidJpegImage('],
    },
  ],
};
