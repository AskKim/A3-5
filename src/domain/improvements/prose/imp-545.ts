/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The written explanation for IMP-545, kept out of the boot payload.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Lazily resolved prose for one frozen-part entry: `loadImprovementsProse()` dynamic-imports the
 * generated `./index.ts` beside this file, so the ledger renders the same words without them
 * riding in the data chunk.
 */
import type { ImprovementProse } from '../types';

export const PROSE_IMP_545: ImprovementProse = {
  summary:
    '`src/domain/pdfExporter.ts` wrote PDFs with a stack of byte-level helpers defined inline at the top of the file and, at the bottom of each exporter, its own copy of the PDF 1.4 object/xref/trailer writer — the pedigree builder and the blank-template builder each carried one. The helpers are now `src/domain/pdf/pdfPrimitives.ts` (the ASCII folding that replaces typographic dashes and quotes, the literal escaping, the width estimate and word wrap, the ASCII and uint8 encoders, the fixed-2-decimal point formatter, the JPEG magic-byte guard, the generation column titles and the ancestor label), moved verbatim with the same replacement table, the same 0.52/0.56 width factors and the same truncation rules, and re-exported through `pdfExporter.ts` so nothing outside moved. The writer is `src/domain/pdf/pdfDocument.ts`: one `assemblePdfDocument(objects)` that writes the header, every object in the order given, the byte-offset xref table and the trailer. Both exporters now finish with `return assemblePdfDocument(objects);`, so the duplicated copy is gone and the file went from 1,248 to 1,081 lines. 52 PDFs — three to eight generations in landscape and portrait across the default, compact-ledger and show-certificate layouts, with weights, ARBA dot notation, genotypes, breeder footer, logo and subject photo toggled, the breed-with contact line, a show result, plus blank 3–6 generation templates with and without the farm header and logo — are byte-identical between a worktree at 32852c94 and the new tree: 1,513,620 bytes in total, SHA-256 `e40947f9…` over the concatenated files with nothing normalised. `pdfPrimitives.test.ts` and `pdfDocument.test.ts` cover the helpers and the writer directly, including that every xref offset lands on its object and `startxref` on the xref table.',
  userIntent:
    'Take the byte-level plumbing out of the PDF exporter so a reader can work on the pedigree layout without scrolling past ASCII folding and xref offsets, without changing a single byte of a printed pedigree.',
  restorePlaybook: [
    'The two modules are pure: `pdfPrimitives.ts` has no imports beyond the `Animal` type and no state, and `assemblePdfDocument` only reads its `objects` argument, so both can be tested or moved again without the exporter.',
    'Object ids and order are the contract, not an implementation detail: `objects` is written in the array order given and the xref is measured from the encoded bytes, so reordering that array changes every offset. Keep the existing reserves (1 catalog, 2 pages, 3 page 1, 4–6 fonts, 7 first content stream, then XObjects and extra pages).',
    '`PdfRasterImage` now lives in `pdfPrimitives.ts` and is re-exported through `pdfExporter.ts`; keep that re-export or the component call sites break.',
    'Re-run the 52-case comparison against 32852c94 before touching a replacement table, a width factor or a stream header — the PDFs are byte-comparable and the hashes catch a single changed space.',
  ],
};
