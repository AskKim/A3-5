/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Reads the six fields a scanned pedigree card shows — name, tattoo, birth
 * date, registration number, breed and weight — out of OCR text.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * The pedigree app's own OCR field rules, on top of the generic extractor in `@features/ocr-parser`.
 *
 * It lives in its own module because the OCR module is hidden: while `ocr-parser` is switched off
 * its panel is stubbed out of the build and its payload deleted, so anything that statically imports
 * the feature from the wiring puts the hidden module's pipeline back into the boot closure. This
 * file is reached only when a caller asks for it — load it at the click that runs a scan.
 */
import {
  extractStructuredFieldsFromOcr,
  type OcrExtractionOutput,
  type OcrFieldExtractionRule,
  type OcrWordToken,
} from '@features/ocr-parser';

/** The summary fields a scanned pedigree card is read for. */
export type PedigreeOcrSummaryField =
  | 'name'
  | 'tattoo'
  | 'birthDateIso'
  | 'registrationNumber'
  | 'breed'
  | 'weight';

const PEDIGREE_OCR_RULES: readonly OcrFieldExtractionRule<PedigreeOcrSummaryField>[] = [
  { key: 'name', patterns: [/(?:name|animal)\s*[:#]\s*([^\n\r]+)/i] },
  { key: 'tattoo', patterns: [/(?:tattoo|ear(?:\s*tag|\s*id)?)\s*[:#]\s*([A-Za-z0-9-]+)/i] },
  { key: 'birthDateIso', patterns: [/(?:dob|born|kindled|birth\s*date)\s*[:#]\s*([0-9/\-]+)/i] },
  { key: 'registrationNumber', patterns: [/(?:reg(?:istration)?(?:\s*no\.?)?)\s*[:#]\s*([A-Za-z0-9-]+)/i] },
  { key: 'breed', patterns: [/breed\s*[:#]\s*([^\n\r]+)/i] },
  { key: 'weight', patterns: [/(?:wt|weight)\s*[:#]\s*([0-9.]+\s*(?:lbs?|oz|kg|g)?)/i] },
];

/**
 * Extracts the pedigree summary fields from recognized text.
 *
 * @param rawText Text the OCR engine returned, one line per card row
 * @param wordBoxes Optional word positions, so a field can keep where it was found
 * @returns The fields found, with the tokens that matched nothing
 */
export function extractPedigreeOcrSummary(
  rawText: string,
  wordBoxes?: readonly OcrWordToken[]
): OcrExtractionOutput<PedigreeOcrSummaryField> {
  return extractStructuredFieldsFromOcr(rawText, PEDIGREE_OCR_RULES, wordBoxes);
}
