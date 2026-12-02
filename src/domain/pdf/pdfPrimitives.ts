/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The low-level PDF bits — turning text into PDF-safe ASCII, measuring and wrapping lines, and writing strings as bytes.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * `pdfPrimitives.ts` holds the byte and text helpers `pdfExporter.ts` used to define inline: the
 * WinAnsi-safe ASCII folding, literal escaping, width estimate and word wrap, the ASCII and uint8
 * encoders, the fixed-2-decimal point formatter, the JPEG guard used before embedding an image, the
 * generation column titles and the ancestor label. They were moved verbatim — same replacements, same
 * factors, same truncation — and re-exported through `pdfExporter.ts`, so no call site moved.
 */
import type { Animal } from '../models';

export interface PdfRasterImage {
  /** Raw JPEG bytes (`FF D8 ... FF D9`) for native PDF `/DCTDecode` embedding. */
  bytes: Uint8Array;
  width: number;
  height: number;
}

export const PT_LETTER_SHORT = 612; // 8.5 in * 72 pt/in
export const PT_LETTER_LONG = 792; // 11.0 in * 72 pt/in

export function toPdfAscii(raw: string): string {
  return (raw || '')
    .replace(/[\u2014\u2013]/g, '-')
    .replace(/[\u2018\u2019]/g, "'")
    .replace(/[\u201C\u201D]/g, '"')
    .replace(/\u00B7|\u2022/g, '|')
    .replace(/\u2192/g, '->')
    .replace(/\u00D7/g, 'x')
    .replace(/[^\x20-\x7E]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

export function escapePdfLiteral(raw: string): string {
  return toPdfAscii(raw)
    .replace(/\\/g, '\\\\')
    .replace(/\(/g, '\\(')
    .replace(/\)/g, '\\)');
}

export function estimateTextWidthPt(text: string, fontSize: number, isBold = false): number {
  const avgFactor = isBold ? 0.56 : 0.52;
  return text.length * fontSize * avgFactor;
}

export function wrapPdfLines(
  rawText: string,
  maxWidthPt: number,
  fontSize: number,
  maxLines: number,
  isBold = false
): string[] {
  const clean = toPdfAscii(rawText);
  if (!clean || maxLines <= 0 || maxWidthPt <= 8) return [];
  const maxCharsPerLine = Math.max(4, Math.floor(maxWidthPt / (fontSize * (isBold ? 0.56 : 0.52))));
  const words = clean.split(' ');
  const lines: string[] = [];
  let current = '';

  const pushTruncated = (text: string) => {
    if (text.length <= maxCharsPerLine) {
      lines.push(text);
    } else {
      lines.push(`${text.slice(0, Math.max(1, maxCharsPerLine - 3))}...`);
    }
  };

  for (const word of words) {
    if (!current) {
      if (word.length <= maxCharsPerLine) {
        current = word;
      } else {
        current = word.slice(0, maxCharsPerLine);
      }
      continue;
    }
    const candidate = `${current} ${word}`;
    if (candidate.length <= maxCharsPerLine) {
      current = candidate;
    } else {
      lines.push(current);
      if (lines.length >= maxLines) {
        const last = lines[lines.length - 1];
        if (last.length > maxCharsPerLine - 3) {
          lines[lines.length - 1] = `${last.slice(0, Math.max(1, maxCharsPerLine - 3))}...`;
        } else {
          lines[lines.length - 1] = `${last}...`;
        }
        return lines;
      }
      current = word.length <= maxCharsPerLine ? word : word.slice(0, maxCharsPerLine);
    }
  }

  if (current && lines.length < maxLines) {
    pushTruncated(current);
  }
  return lines.slice(0, maxLines);
}

export function encodeAsciiBytes(str: string): Uint8Array {
  const out = new Uint8Array(str.length);
  for (let i = 0; i < str.length; i++) {
    out[i] = str.charCodeAt(i) & 0xff;
  }
  return out;
}

export function concatUint8Arrays(chunks: Uint8Array[]): Uint8Array {
  let total = 0;
  for (const c of chunks) total += c.byteLength;
  const result = new Uint8Array(total);
  let offset = 0;
  for (const c of chunks) {
    result.set(c, offset);
    offset += c.byteLength;
  }
  return result;
}

export function fmtPt(n: number): string {
  return Number.isFinite(n) ? n.toFixed(2) : '0.00';
}

export function isValidJpegImage(img?: PdfRasterImage): img is PdfRasterImage {
  return Boolean(
    img &&
      img.bytes &&
      img.bytes.byteLength >= 4 &&
      img.width > 0 &&
      img.height > 0 &&
      img.bytes[0] === 0xff &&
      img.bytes[1] === 0xd8
  );
}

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
