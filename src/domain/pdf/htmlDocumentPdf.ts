/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Prints a printable HTML document, such as the herd roster sheet, as a PDF.
 * PART 2 — FOR AI / DEVELOPERS: Split out of `pdfExporter.ts` with no change to what prints.
 */

import {
  assemblePdfDocument,
} from './pdfDocument';
import {
  PT_LETTER_LONG,
  PT_LETTER_SHORT,
  concatUint8Arrays,
  encodeAsciiBytes,
  escapePdfLiteral,
  estimateTextWidthPt,
  fmtPt,
  toWinAnsi,
  wrapPdfLines,
} from './pdfPrimitives';

export type PdfDocumentOrientation = 'portrait' | 'landscape';

export interface HtmlDocumentPdfOptions {
  /** A self-contained HTML document, as the printable `.HTM` generators produce. */
  htmlContent: string;
  /** Letter orientation, read from the document's own `@page` rule by the caller. */
  pageOrientation?: PdfDocumentOrientation;
  /** Document title drawn at the top of the first page. */
  title?: string;
}



export class PdfDocumentError extends Error {
  readonly code: 'empty-html' | 'no-readable-text';

  constructor(code: PdfDocumentError['code'], message: string) {
    super(message);
    this.name = 'PdfDocumentError';
    this.code = code;
  }
}

const HTML_ENTITIES: Record<string, string> = {
  nbsp: ' ',
  middot: '\u00B7',
  mdash: '\u2014',
  ndash: '\u2013',
  times: '\u00D7',
  quot: '"',
  apos: "'",
  lt: '<',
  gt: '>',
  amp: '&',
};

function decodeHtmlEntities(raw: string): string {
  return raw.replace(/&(#[xX]?[0-9a-fA-F]+|[a-z]+);/g, (match, key: string) => {
    const lower = key.toLowerCase();
    if (lower.startsWith('#')) {
      const codePoint = lower[1] === 'x' ? parseInt(lower.slice(2), 16) : Number(lower.slice(1));
      return Number.isFinite(codePoint) && codePoint > 0 ? String.fromCodePoint(codePoint) : match;
    }
    return HTML_ENTITIES[lower] ?? match;
  });
}

const HTML_BLOCK_END =
  /<\/(?:p|div|h[1-6]|li|tr|section|article|header|footer|table|ul|ol|blockquote|figure)>/gi;

/**
 * The readable text of an HTML document, one entry per block. Styles, scripts and tags are removed,
 * entities are decoded and the text is narrowed to the PDF font's WinAnsi range, so the page stays
 * selectable vector text instead of a screenshot and accented names keep their letters.
 */
export function extractHtmlDocumentTextLines(htmlContent: string): string[] {
  const text = (htmlContent ?? '')
    .replace(/<(style|script|head)\b[^>]*>[\s\S]*?<\/\1>/gi, ' ')
    .replace(/<br\s*\/?>/gi, '\n')
    .replace(HTML_BLOCK_END, '\n')
    .replace(/<\/(?:td|th)>/gi, '  ')
    .replace(/<[^>]*>/g, ' ');
  // A tag boundary leaves a space before its following punctuation (`2026 , and`).
  return decodeHtmlEntities(text)
    .split('\n')
    .map((line) => toWinAnsi(line).replace(/\s+([,.;:])/g, '$1'))
    .filter((line) => line.length > 0);
}

/**
 * Builds a selectable vector-text PDF from an arbitrary HTML document (the breeding certificate is
 * one). This module cannot lay out arbitrary CSS, so the document's text is reflowed into a Letter
 * page with the same text/font helpers the pedigrees use, and long documents paginate instead of
 * clipping. An empty or textless document throws `PdfDocumentError` rather than writing 0 bytes.
 */
export function buildHtmlDocumentPdfBytes(options: HtmlDocumentPdfOptions): Uint8Array {
  if (!options.htmlContent || !options.htmlContent.trim()) {
    throw new PdfDocumentError('empty-html', 'The document has no HTML to convert.');
  }
  const lines = extractHtmlDocumentTextLines(options.htmlContent);
  if (lines.length === 0) {
    throw new PdfDocumentError('no-readable-text', 'The document has no readable text to print.');
  }

  const [pageWidth, pageHeight] =
    options.pageOrientation === 'landscape'
      ? [PT_LETTER_LONG, PT_LETTER_SHORT]
      : [PT_LETTER_SHORT, PT_LETTER_LONG];
  const margin = 48;
  const bodySize = 10;
  const leading = 13;
  const contentWidth = pageWidth - margin * 2;
  const title = toWinAnsi(options.title ?? '');
  const titleLines = title ? wrapPdfLines(title, contentWidth, 16, 2, true) : [];
  const wrappedLines = lines.flatMap((line) => wrapPdfLines(line, contentWidth, bodySize, 10_000));
  const firstLineTop = margin + (titleLines.length ? titleLines.length * 20 + 12 : 10);
  const perPage = Math.max(1, Math.floor((pageHeight - margin - 26 - firstLineTop) / leading));
  const pageCount = Math.max(1, Math.ceil(wrappedLines.length / perPage));
  const ink = [0.12, 0.12, 0.12] as const;
  const muted = [0.42, 0.42, 0.42] as const;

  const pageStreams: Uint8Array[] = [];
  for (let pageIndex = 0; pageIndex < pageCount; pageIndex++) {
    const ops: string[] = [];
    let cursorY = margin;
    const drawText = (
      x: number,
      yTop: number,
      line: string,
      font: 'F1' | 'F2',
      fontSize: number,
      color: readonly number[]
    ) => {
      const clean = escapePdfLiteral(line);
      if (clean) {
        ops.push(
          `BT /${font} ${fmtPt(fontSize)} Tf ${color.map((v) => v.toFixed(3)).join(' ')} rg 1 0 0 1 ${fmtPt(x)} ${fmtPt(pageHeight - yTop)} Tm (${clean}) Tj ET`
        );
      }
    };

    for (const titleLine of titleLines) {
      cursorY += 20;
      drawText(margin, cursorY, titleLine, 'F2', 16, ink);
    }
    for (const line of wrappedLines.slice(pageIndex * perPage, (pageIndex + 1) * perPage)) {
      cursorY += leading;
      drawText(margin, cursorY, line, 'F1', bodySize, ink);
    }
    const footer = `Page ${pageIndex + 1} of ${pageCount}`;
    drawText(
      pageWidth - margin - estimateTextWidthPt(footer, 9, false),
      pageHeight - margin + 10,
      footer,
      'F1',
      9,
      muted
    );
    pageStreams.push(encodeAsciiBytes(ops.join('\n')));
  }

  const fontBaseId = 3 + pageCount * 2;
  const objects: Array<{ id: number; bytes: Uint8Array }> = [
    { id: 1, bytes: encodeAsciiBytes('<< /Type /Catalog /Pages 2 0 R >>') },
    {
      id: 2,
      bytes: encodeAsciiBytes(
        `<< /Type /Pages /Kids [${pageStreams.map((_, i) => `${3 + i * 2} 0 R`).join(' ')}] /Count ${pageCount} >>`
      ),
    },
  ];
  pageStreams.forEach((stream, index) => {
    const pageId = 3 + index * 2;
    objects.push(
      {
        id: pageId,
        bytes: encodeAsciiBytes(
          `<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${pageWidth} ${pageHeight}] /Resources << /Font << /F1 ${fontBaseId} 0 R /F2 ${fontBaseId + 1} 0 R >> >> /Contents ${pageId + 1} 0 R >>`
        ),
      },
      {
        id: pageId + 1,
        bytes: concatUint8Arrays([
          encodeAsciiBytes(`<< /Length ${stream.byteLength} >>\nstream\n`),
          stream,
          encodeAsciiBytes('\nendstream'),
        ]),
      }
    );
  });
  objects.push(
    {
      id: fontBaseId,
      bytes: encodeAsciiBytes(
        '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica /Encoding /WinAnsiEncoding >>'
      ),
    },
    {
      id: fontBaseId + 1,
      bytes: encodeAsciiBytes(
        '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold /Encoding /WinAnsiEncoding >>'
      ),
    }
  );
  return assemblePdfDocument(objects);
}
