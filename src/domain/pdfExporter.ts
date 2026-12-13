/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Writes a real PDF file directly, with no outside library, so pedigrees print sharp and stay searchable.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * The public entry for PDF export. Each printed document lives in its own module under
 * `src/domain/pdf/`: the pedigree chart, the breeding certificate, the pet birth certificate, the
 * printable HTML document and the blank pedigree. Every name and signature here is unchanged, so no
 * caller moves; `pdfExporterByteIdentity` holds the bytes of the three printed shapes.
 */

export type { PdfRasterImage } from './pdf/pdfPrimitives';
export {
  buildPedigreePdfBytes,
  pedigreeCellNameLineLimit,
  fitPedigreeCellLines,
  layoutPedigreeCellBlock,
} from './pdf/pedigreePdf';
export type {
  PedigreePdfExportParams,
  PedigreeCellLine,
  PedigreeCellBlock,
} from './pdf/pedigreePdf';
export { buildBreedingCertificatePdfBytes } from './pdf/breedingCertificatePdf';
export type {
  BreedingCertificatePdfOptions,
  BreedingCertificatePdfParams,
} from './pdf/breedingCertificatePdf';
export { buildPetBirthCertificatePdfBytes } from './pdf/petBirthCertificatePdf';
export type {
  PetBirthCertificatePdfOptions,
  PetBirthCertificatePdfParams,
} from './pdf/petBirthCertificatePdf';
export {
  buildHtmlDocumentPdfBytes,
  extractHtmlDocumentTextLines,
  PdfDocumentError,
} from './pdf/htmlDocumentPdf';
export type { HtmlDocumentPdfOptions, PdfDocumentOrientation } from './pdf/htmlDocumentPdf';
export { buildBlankPedigreePdfBytes } from './pdf/blankPedigreePdf';
export type { BlankPedigreePdfExportParams } from './pdf/blankPedigreePdf';

/** A document the PDF writer cannot print, with a code the caller can show. */
// Printed-text limits travel with the exporter that enforces them, so a caller that can build a PDF
// can also ask what that PDF would lose, without a second module in the bundle graph.
export {
  collectCertificatePrintIssues,
  collectPedigreePrintIssues,
  collectPetBirthCertificatePrintIssues,
  describePdfPrintCharacters,
  describePdfPrintLoss,
  type PdfPrintIssue,
  type PdfPrintIssueKind,
} from './pdfPrintability';
