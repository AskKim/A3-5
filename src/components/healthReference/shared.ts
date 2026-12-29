/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Small shared helpers for the Health Reference panel: field length hints and the active PDF preview shape.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Exports `fieldLengthHint` and `ActivePdfPreview` for the panel's parts.
 */

export function fieldLengthHint(value: string, max: number): string {
  const remaining = Math.max(0, max - value.length);
  const maxLabel = max.toLocaleString('en-US');
  return remaining === 0
    ? `Field is full (${maxLabel} characters max). Extra text is not added.`
    : `${remaining.toLocaleString('en-US')} character${remaining === 1 ? '' : 's'} left (${maxLabel} max).`;
}

export interface ActivePdfPreview {
  id: string;
  fileName: string;
  sizeBytes: number;
  objectUrl: string;
  blob: Blob;
}
