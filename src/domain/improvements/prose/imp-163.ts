/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The written explanation for IMP-163, kept out of the boot payload.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Lazily resolved prose for one frozen-part entry: `loadImprovementsProse()` dynamic-imports the
 * generated `./index.ts` beside this file, so the ledger renders the same words without them
 * riding in the data chunk.
 */
import type { ImprovementProse } from '../types';

export const PROSE_IMP_163: ImprovementProse = {
  summary: 'Adds `photoHomeMigration.render.test.tsx` (gallery footprint summary and primary promotion, full-size viewer stepping and closing, inline delete confirmation; home barn naming and species-hub opening across all 11 sample cards; migration configure → confirm step) and `pedigreeOcrGuards.test.ts` (an SVG upload is refused with the security message, a PDF with no text or embedded scan degrades to one manual-entry page with the requested species and unit). Coverage rises to 62.63/52.60/48.90/64.17, so the global floors move to 61/51/47/63, the component floors to 35/28/23/36 and the storage branch floor to 41. Real page OCR stays uncovered on purpose: it needs a raster image and a browser engine that jsdom does not provide.',
  userIntent: 'The animal photo gallery, the first-run home screen and the cross-species migration modal were the last three component modules at zero executable statements, and the offline pedigree scanner was at 2% because nothing exercised its file guards.',
  restorePlaybook: [
    'The gallery delete is a two-step inline control: the trash button arms it and a `Remove` button performs the delete.',
    'The OCR guards need no engine: an SVG File is rejected before any decode, and a `%PDF-1.4` header with junk bytes returns `pdf_unsupported` with one `manual_empty` page.',
    'Do not try to cover raster OCR in jsdom; it needs canvas/ImageBitmap and a Tesseract worker, so it stays a browser-only path.',
  ],
};
