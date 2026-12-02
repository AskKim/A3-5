/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */
import { describe, expect, it } from 'vitest';
import { assemblePdfDocument } from '../pdf/pdfDocument';
import { encodeAsciiBytes } from '../pdf/pdfPrimitives';

function latin1(bytes: Uint8Array): string {
  let out = '';
  for (let i = 0; i < bytes.byteLength; i++) out += String.fromCharCode(bytes[i]);
  return out;
}

describe('assemblePdfDocument', () => {
  const objects = [
    { id: 1, bytes: encodeAsciiBytes('<< /Type /Catalog /Pages 2 0 R >>') },
    { id: 2, bytes: encodeAsciiBytes('<< /Type /Pages /Kids [3 0 R] /Count 1 >>') },
    { id: 3, bytes: encodeAsciiBytes('<< /Length 8 >>\nstream\n0 0 m 1 1 l\nendstream') },
  ];

  it('writes the header, the objects in order and the trailer', () => {
    const text = latin1(assemblePdfDocument(objects));
    expect(text.startsWith('%PDF-1.4\n')).toBe(true);
    expect(text.indexOf('1 0 obj')).toBeLessThan(text.indexOf('2 0 obj'));
    expect(text.indexOf('2 0 obj')).toBeLessThan(text.indexOf('3 0 obj'));
    expect(text).toContain('trailer\n<< /Size 4 /Root 1 0 R >>');
    expect(text.endsWith('%%EOF\n')).toBe(true);
  });

  it('points every xref offset at its object and startxref at the xref table', () => {
    const text = latin1(assemblePdfDocument(objects));
    const xrefAt = text.lastIndexOf('\nxref\n') + 1;
    const startxref = Number(text.slice(text.lastIndexOf('startxref') + 'startxref\n'.length).split('\n')[0]);
    expect(startxref).toBe(xrefAt);

    const entries = text.slice(xrefAt).split('\n').slice(3, 3 + objects.length);
    entries.forEach((entry, index) => {
      const offset = Number(entry.slice(0, 10));
      expect(text.slice(offset, offset + `${index + 1} 0 obj`.length)).toBe(`${index + 1} 0 obj`);
      expect(entry.slice(11, 16)).toBe('00000');
      expect(entry.slice(17)).toBe('n ');
    });
  });

  it('keeps binary payload bytes untouched and length-accurate', () => {
    const payload = new Uint8Array([0xff, 0xd8, 0x00, 0x80, 0xff, 0xd9]);
    const streamHead = encodeAsciiBytes(`<< /Length ${payload.byteLength} >>\nstream\n`);
    const streamObj = new Uint8Array(streamHead.byteLength + payload.byteLength);
    streamObj.set(streamHead, 0);
    streamObj.set(payload, streamHead.byteLength);
    const bytes = assemblePdfDocument([
      { id: 1, bytes: encodeAsciiBytes('<< /Type /Catalog >>') },
      { id: 2, bytes: streamObj },
    ]);
    expect(latin1(bytes)).toContain('<< /Length 6 >>');
    const at = latin1(bytes).indexOf('stream\n') + 'stream\n'.length;
    expect(Array.from(bytes.slice(at, at + payload.byteLength))).toEqual(Array.from(payload));
  });

  it('produces a single deterministic byte sequence for the same objects', () => {
    expect(Array.from(assemblePdfDocument(objects))).toEqual(Array.from(assemblePdfDocument(objects)));
  });
});
