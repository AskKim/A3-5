/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The small writer that turns prepared page streams and images into one valid PDF file, byte for byte.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Shared PDF 1.4 object/xref writer for `src/domain/pdfExporter.ts`. The pedigree and blank-template
 * exporters each carried a copy of this block; it is moved verbatim here and called twice. Objects are
 * written in the order given, every xref offset is measured on the encoded bytes, and the header and
 * trailer strings are untouched, so the emitted bytes are identical to the copies it replaces.
 */
import { concatUint8Arrays, encodeAsciiBytes } from './pdfPrimitives';

export interface PdfObject {
  id: number;
  bytes: Uint8Array;
}

/** Writes the PDF 1.4 header, every object, the byte-offset xref table and the trailer. */
export function assemblePdfDocument(objects: PdfObject[]): Uint8Array {
  const pdfChunks: Uint8Array[] = [encodeAsciiBytes('%PDF-1.4\n%\xE2\xE3\xCF\xD3\n')];
  let byteOffset = pdfChunks[0].byteLength;
  const xrefOffsets: number[] = [0];

  for (const obj of objects) {
    xrefOffsets.push(byteOffset);
    const objHead = encodeAsciiBytes(`${obj.id} 0 obj\n`);
    const objTail = encodeAsciiBytes('\nendobj\n');
    pdfChunks.push(objHead, obj.bytes, objTail);
    byteOffset += objHead.byteLength + obj.bytes.byteLength + objTail.byteLength;
  }

  const xrefStartOffset = byteOffset;
  const xrefLines: string[] = [
    `xref\n0 ${objects.length + 1}\n`,
    '0000000000 65535 f \n',
  ];
  for (let i = 1; i <= objects.length; i++) {
    xrefLines.push(`${String(xrefOffsets[i]).padStart(10, '0')} 00000 n \n`);
  }
  xrefLines.push(
    `trailer\n<< /Size ${objects.length + 1} /Root 1 0 R >>\nstartxref\n${xrefStartOffset}\n%%EOF\n`
  );
  pdfChunks.push(encodeAsciiBytes(xrefLines.join('')));

  return concatUint8Arrays(pdfChunks);
}
