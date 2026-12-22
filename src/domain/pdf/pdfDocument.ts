/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The old address for the PDF object/xref writer, now kept only so existing imports keep working.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Re-export shim for `src/domain/pdf/pdfDocument.ts` -> `@engine/render/pdfWriter`. The stateless
 * PDF 1.4 writer moved to the engine under `2026-12-07-split-by-protocol-not-by-read-write`;
 * callers stay unchanged.
 */

export { assemblePdfDocument, type PdfObject } from '@engine/render/pdfWriter';
