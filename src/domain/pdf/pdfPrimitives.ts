/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The small part of the PDF helpers that knows about the app's records — the generation column titles and the ancestor label — plus the shared PDF base-object table.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * `pdfPrimitives.ts` keeps the content-specific PDF helpers (the generation column titles and the
 * ancestor label) and the PDF base-object table. The stateless PDF 1.4 writer and its WinAnsi,
 * width, wrap, byte and JPEG helpers live in `@engine/render/pdfWriter` under
 * `2026-12-07-split-by-protocol-not-by-read-write`; they are re-exported here so existing callers
 * stay unchanged.
 */
import type { Animal } from '../models';
import { concatUint8Arrays, encodeAsciiBytes } from '@engine/render/pdfWriter';

export * from '@engine/render/pdfWriter';

export const GEN_COLUMN_TITLES: readonly string[] = [
  'Parents (Gen 1)',
  'Grandparents (Gen 2)',
  'Great-Grandparents (Gen 3)',
  '4th Gen (Gen 4)',
  '5th Gen (Gen 5)',
  '6th Gen (Gen 6)',
  '7th Gen (Gen 7)',
  '8th Gen (Gen 8)',
];

export function formatAncestorLabel(animal: Animal | null | undefined, roleFallback: string): string {
  if (!animal) return `${roleFallback} (Unknown)`;
  return animal.tattoo ? `${animal.name} (${animal.tattoo})` : animal.name;
}

export interface PdfBaseObject {
  id: number;
  bytes: Uint8Array;
}

export interface PdfBaseObjectsOptions {
  pageWidth: number;
  pageHeight: number;
  /** All page object ids in /Kids order. */
  pageIds: number[];
  /** Page object ids emitted in the base table; defaults to `pageIds`. */
  basePageIds?: number[];
  /** Content stream object ids for the base pages; defaults to each base page id + 1. */
  contentIds?: number[];
  /** Content streams for the base pages, in order. */
  pageStreams: Uint8Array[];
  fonts: { regular: number; bold: number; courier?: number };
  /** Extra page resource entries, already prefixed with a space, e.g. ` /XObject << ... >>`. */
  xObjDict?: string;
  /** Objects appended after the base table (images, extra pages). */
  extraObjects?: PdfBaseObject[];
  /** Single-page certificate order: page, fonts, stream; otherwise page+stream pairs then fonts. */
  streamAfterFonts?: boolean;
}

/** Builds the catalog, page tree, page/content objects and base-14 font objects for a PDF. */
export function buildPdfBaseObjects(options: PdfBaseObjectsOptions): PdfBaseObject[] {
  const {
    pageWidth,
    pageHeight,
    pageIds,
    pageStreams,
    fonts,
    xObjDict = '',
    extraObjects = [],
    streamAfterFonts = false,
  } = options;
  const basePageIds = options.basePageIds ?? pageIds;
  const contentIds = options.contentIds ?? basePageIds.map((id) => id + 1);
  const fontDict = `/F1 ${fonts.regular} 0 R /F2 ${fonts.bold} 0 R${
    fonts.courier !== undefined ? ` /F3 ${fonts.courier} 0 R` : ''
  }`;
  const objects: PdfBaseObject[] = [
    { id: 1, bytes: encodeAsciiBytes('<< /Type /Catalog /Pages 2 0 R >>') },
    {
      id: 2,
      bytes: encodeAsciiBytes(
        `<< /Type /Pages /Kids [${pageIds.map((id) => `${id} 0 R`).join(' ')}] /Count ${pageIds.length} >>`
      ),
    },
  ];
  const pageObjects: PdfBaseObject[] = pageStreams.map((_, index) => ({
    id: basePageIds[index],
    bytes: encodeAsciiBytes(
      `<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${pageWidth} ${pageHeight}] /Resources << /Font << ${fontDict} >>${xObjDict} >> /Contents ${contentIds[index]} 0 R >>`
    ),
  }));
  const streamObjects: PdfBaseObject[] = pageStreams.map((stream, index) => ({
    id: contentIds[index],
    bytes: concatUint8Arrays([
      encodeAsciiBytes(`<< /Length ${stream.byteLength} >>\nstream\n`),
      stream,
      encodeAsciiBytes('\nendstream'),
    ]),
  }));
  const fontObjects: PdfBaseObject[] = [
    {
      id: fonts.regular,
      bytes: encodeAsciiBytes(
        '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica /Encoding /WinAnsiEncoding >>'
      ),
    },
    {
      id: fonts.bold,
      bytes: encodeAsciiBytes(
        '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold /Encoding /WinAnsiEncoding >>'
      ),
    },
  ];
  if (fonts.courier !== undefined) {
    fontObjects.push({
      id: fonts.courier,
      bytes: encodeAsciiBytes(
        '<< /Type /Font /Subtype /Type1 /BaseFont /Courier /Encoding /WinAnsiEncoding >>'
      ),
    });
  }
  if (streamAfterFonts) {
    objects.push(...pageObjects, ...fontObjects, ...streamObjects);
  } else {
    pageObjects.forEach((pageObject, index) => {
      objects.push(pageObject, streamObjects[index]);
    });
    objects.push(...fontObjects);
  }
  objects.push(...extraObjects);
  return objects;
}
