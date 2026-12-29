/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Removes hidden photo data such as camera details and location from JPEG and WebP images, without re-encoding the picture.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Pure byte-level metadata strippers shared by the browser image optimizer and its tests.
 */
/**
 * Strips EXIF/GPS/XMP metadata (and appended polyglot bytes) from JPEG/WebP bytes without
 * re-encoding. Returns null when the container cannot be parsed safely, so callers fall
 * back to the re-encoded image instead of storing the original verbatim.
 */
export function stripImageMetadataBytes(
  bytes: Uint8Array,
  mimeType: string
): Uint8Array | null {
  if (mimeType === 'image/jpeg') return stripJpegMetadata(bytes);
  if (mimeType === 'image/webp') return stripWebpMetadata(bytes);
  return null;
}

function stripJpegMetadata(bytes: Uint8Array): Uint8Array | null {
  if (bytes.length < 4 || bytes[0] !== 0xff || bytes[1] !== 0xd8) return null;
  const parts: Uint8Array[] = [bytes.subarray(0, 2)];
  let pos = 2;
  while (pos + 1 < bytes.length) {
    if (bytes[pos] !== 0xff) return null;
    let markerPos = pos;
    while (markerPos < bytes.length && bytes[markerPos] === 0xff) markerPos += 1;
    if (markerPos >= bytes.length) return null;
    const marker = bytes[markerPos];
    if (marker === 0xd9) {
      parts.push(bytes.subarray(pos, markerPos + 1));
      return concatBytes(parts);
    }
    if (marker === 0x01 || (marker >= 0xd0 && marker <= 0xd7)) {
      parts.push(bytes.subarray(pos, markerPos + 1));
      pos = markerPos + 1;
      continue;
    }
    if (markerPos + 3 > bytes.length) return null;
    const segmentLength = (bytes[markerPos + 1] << 8) | bytes[markerPos + 2];
    if (segmentLength < 2) return null;
    const segmentEnd = markerPos + 1 + segmentLength;
    if (segmentEnd > bytes.length) return null;
    if (marker === 0xda) {
      // Start of scan: entropy data runs to EOI; keep it, drop anything appended after.
      let eoi = -1;
      for (let i = segmentEnd; i + 1 < bytes.length; i += 1) {
        if (bytes[i] === 0xff && bytes[i + 1] === 0xd9) {
          eoi = i;
          break;
        }
        if (bytes[i] === 0xff && bytes[i + 1] === 0x00) i += 1;
      }
      if (eoi < 0) return null;
      parts.push(bytes.subarray(pos, eoi + 2));
      return concatBytes(parts);
    }
    // APP1 (EXIF/XMP), APP2 (ICC/MPF), APP13 (Photoshop IRB), COM: metadata, drop.
    const isMetadata =
      marker === 0xe1 || marker === 0xe2 || marker === 0xed || marker === 0xfe;
    if (!isMetadata) parts.push(bytes.subarray(pos, segmentEnd));
    pos = segmentEnd;
  }
  return null;
}

function stripWebpMetadata(bytes: Uint8Array): Uint8Array | null {
  const tag = (offset: number) =>
    String.fromCharCode(bytes[offset], bytes[offset + 1], bytes[offset + 2], bytes[offset + 3]);
  if (bytes.length < 20 || tag(0) !== 'RIFF' || tag(8) !== 'WEBP') return null;
  const riffEnd = Math.min(bytes.length, 8 + ((bytes[4] | (bytes[5] << 8) | (bytes[6] << 16) | (bytes[7] << 24)) >>> 0));
  const parts: Uint8Array[] = [];
  let pos = 12;
  while (pos + 8 <= riffEnd) {
    const chunkTag = tag(pos);
    const chunkSize =
      (bytes[pos + 4] | (bytes[pos + 5] << 8) | (bytes[pos + 6] << 16) | (bytes[pos + 7] << 24)) >>> 0;
    const chunkEnd = pos + 8 + chunkSize + (chunkSize % 2);
    if (chunkEnd > riffEnd) return null;
    if (chunkTag !== 'EXIF' && chunkTag !== 'XMP ') {
      const chunk = new Uint8Array(bytes.subarray(pos, chunkEnd));
      if (chunkTag === 'VP8X' && chunk.length >= 18) {
        // Clear EXIF (0x08) and XMP (0x04) feature flags in the VP8X header.
        chunk[8] &= ~(0x08 | 0x04);
      }
      parts.push(chunk);
    }
    pos = chunkEnd;
  }
  if (pos !== riffEnd || parts.length === 0) return null;
  const body = concatBytes(parts);
  const out = new Uint8Array(12 + body.length);
  out.set(bytes.subarray(0, 12), 0);
  const riffSize = 4 + body.length;
  out[4] = riffSize & 0xff;
  out[5] = (riffSize >> 8) & 0xff;
  out[6] = (riffSize >> 16) & 0xff;
  out[7] = (riffSize >> 24) & 0xff;
  out.set(body, 12);
  return out;
}

function concatBytes(parts: Uint8Array[]): Uint8Array {
  const total = parts.reduce((sum, part) => sum + part.length, 0);
  const out = new Uint8Array(total);
  let offset = 0;
  for (const part of parts) {
    out.set(part, offset);
    offset += part.length;
  }
  return out;
}

