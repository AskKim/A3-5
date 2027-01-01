/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Turns text into UTF-8 bytes and back, even on older phones that have no TextEncoder.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Pure-JS UTF-8 codec. `encodeUtf8` and `decodeUtf8` use the browser's TextEncoder / TextDecoder when
 * they exist and fall back to plain JavaScript when they do not, so a backup, a rescue bundle or a
 * bridge call never throws on an old WebView. Invalid bytes decode to U+FFFD, the same as TextDecoder.
 */

function encodeUtf8Pure(text: string): Uint8Array {
  const bytes: number[] = [];
  for (let index = 0; index < text.length; index += 1) {
    let code = text.charCodeAt(index);
    if (code >= 0xd800 && code <= 0xdbff && index + 1 < text.length) {
      const low = text.charCodeAt(index + 1);
      if (low >= 0xdc00 && low <= 0xdfff) {
        code = 0x10000 + ((code - 0xd800) << 10) + (low - 0xdc00);
        index += 1;
      }
    }
    // A lone surrogate cannot be encoded: write the replacement character instead of throwing.
    if (code >= 0xd800 && code <= 0xdfff) code = 0xfffd;
    if (code < 0x80) {
      bytes.push(code);
    } else if (code < 0x800) {
      bytes.push(0xc0 | (code >> 6), 0x80 | (code & 0x3f));
    } else if (code < 0x10000) {
      bytes.push(0xe0 | (code >> 12), 0x80 | ((code >> 6) & 0x3f), 0x80 | (code & 0x3f));
    } else {
      bytes.push(
        0xf0 | (code >> 18),
        0x80 | ((code >> 12) & 0x3f),
        0x80 | ((code >> 6) & 0x3f),
        0x80 | (code & 0x3f)
      );
    }
  }
  return new Uint8Array(bytes);
}

function decodeUtf8Pure(bytes: Uint8Array): string {
  const units: number[] = [];
  let index = 0;
  while (index < bytes.length) {
    const first = bytes[index];
    let code = 0;
    let extra = 0;
    if (first < 0x80) {
      code = first;
      index += 1;
    } else if ((first & 0xe0) === 0xc0) {
      code = first & 0x1f;
      extra = 1;
      index += 1;
    } else if ((first & 0xf0) === 0xe0) {
      code = first & 0x0f;
      extra = 2;
      index += 1;
    } else if ((first & 0xf8) === 0xf0) {
      code = first & 0x07;
      extra = 3;
      index += 1;
    } else {
      units.push(0xfffd);
      index += 1;
      continue;
    }
    let complete = true;
    for (let step = 0; step < extra; step += 1) {
      if (index >= bytes.length || (bytes[index] & 0xc0) !== 0x80) {
        complete = false;
        break;
      }
      code = (code << 6) | (bytes[index] & 0x3f);
      index += 1;
    }
    if (!complete || code > 0x10ffff) {
      units.push(0xfffd);
      continue;
    }
    if (code > 0xffff) {
      const value = code - 0x10000;
      units.push(0xd800 + (value >> 10), 0xdc00 + (value & 0x3ff));
    } else {
      units.push(code);
    }
  }
  let text = '';
  for (let start = 0; start < units.length; start += 4096) {
    text += String.fromCharCode(...units.slice(start, start + 4096));
  }
  return text;
}

/** UTF-8 bytes for text, with a pure-JS fallback when TextEncoder is missing. */
export function encodeUtf8(text: string): Uint8Array {
  if (typeof TextEncoder !== 'undefined') return new TextEncoder().encode(text);
  return encodeUtf8Pure(text);
}

/** Text for UTF-8 bytes, with a pure-JS fallback when TextDecoder is missing. */
export function decodeUtf8(bytes: Uint8Array): string {
  if (typeof TextDecoder !== 'undefined') return new TextDecoder('utf-8').decode(bytes);
  return decodeUtf8Pure(bytes);
}

/** UTF-8 byte length of text, with the same fallback. */
export function utf8ByteLength(text: string): number {
  return encodeUtf8(text).length;
}
