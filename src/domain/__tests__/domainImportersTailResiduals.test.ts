/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * Domain importer tail residuals — the scanned-pedigree reader's fallback ladder.
 *
 * `parsePedigreeOcrResult` has three ways to fill its fifteen slots: the 2D word-box tree, the line
 * heuristic, and the empty manual sheet. The tree needs at least four words and three fragments, and
 * only wins when it does at least as well as the heuristic; a thin or blank scan must therefore fall
 * back, not fail. The confidence figure a scan reports is clamped, and a non-finite one falls back to
 * the 75 the review queue trusts. `buildPlatformImportPreviewFromOcrDrafts` then has to turn those
 * drafts into a real preview, including a species the workspace has never seen.
 */

import { describe, expect, it } from 'vitest';
import {
  buildPlatformImportPreviewFromOcrDrafts,
  parsePedigreeOcrResult,
} from '../importers/pedigreeOcrLayoutAndPreview';
import { buildFullPredefinedSampleSnapshot } from '../sampleData';

const scan = (rawText: string, extra: Record<string, unknown> = {}) =>
  parsePedigreeOcrResult({ sourceFileName: 'bella-pedigree-scan.jpg', rawText, ...extra });

describe('parsePedigreeOcrResult fallback ladder', () => {
  it('opens an empty manual sheet when the scan holds no text', () => {
    const result = scan('   \n  ');

    expect(result.layoutMode).toBe('manual_empty');
    expect(result.populatedSlotCount).toBe(0);
    expect(result.slots).toHaveLength(15);
    expect(result.slots.every((slot) => slot.name === '')).toBe(true);
    expect(result.warnings).toHaveLength(1);
    expect(result.warnings[0]).toContain('No pedigree entries could be parsed automatically');
  });

  it('reads a thin scan with the line heuristic and warns that it is partial', () => {
    const result = scan('Name: Bella\nBreed: New Zealand Red');

    expect(result.layoutMode).toBe('line_heuristic');
    expect(result.populatedSlotCount).toBe(1);
    expect(result.warnings[0]).toContain('Only partial pedigree text was recognized');
    expect(result.detectedBreed).toBe('New Zealand Red');
    // The breed a scan names once is carried down to every other included slot.
    for (const slot of result.slots) {
      if (slot.included && slot.name) expect(slot.breed).toBe('New Zealand Red');
    }
  });

  it('keeps the line heuristic when the word boxes are too few for the 2D tree', () => {
    const result = scan('Name: Bella', {
      words: [
        { text: 'Bella', x0: 10, y0: 10, x1: 90, y1: 30 },
        { text: 'Cedar', x0: 10, y0: 40, x1: 90, y1: 60 },
        { text: 'Willow', x0: 10, y0: 70, x1: 90, y1: 90 },
      ],
    });

    expect(result.layoutMode).toBe('line_heuristic');
    expect(result.populatedSlotCount).toBe(1);
    expect(result.slots.find((slot) => slot.slotKey === 'subject')?.name).toBe('Bella');
  });

  it('clamps the reported scan confidence and falls back to 75 when it is not a number', () => {
    const subjectConfidence = (confidence?: number) =>
      scan('Name: Bella', confidence === undefined ? {} : { confidence }).slots.find(
        (slot) => slot.slotKey === 'subject'
      )?.confidence;

    expect(subjectConfidence()).toBe(75);
    expect(subjectConfidence(-10)).toBe(0);
    expect(subjectConfidence(250)).toBe(100);
    expect(subjectConfidence(Number.NaN)).toBe(75);
    expect(subjectConfidence(63.7)).toBe(64);
  });
});

describe('buildPlatformImportPreviewFromOcrDrafts', () => {
  const parsed = scan('Name: Bella\nBreed: New Zealand Red\nTattoo: B12');

  it('turns reviewed drafts into one preview animal with its tattoo and breed', () => {
    const preview = buildPlatformImportPreviewFromOcrDrafts({
      slots: parsed.slots,
      speciesName: 'Rabbit',
      sourceFileName: 'bella-pedigree-scan.jpg',
      existingSnapshot: buildFullPredefinedSampleSnapshot(),
    });

    expect(preview.animals).toHaveLength(1);
    expect(preview.animals[0].name).toBe('Bella');
    expect(preview.animals[0].tattoo).toBe('B12');
    expect(preview.animals[0].breed).toBe('New Zealand Red');
    expect(preview.animals[0].species).toBe('Rabbit');
    expect(preview.warnings).toEqual([]);
    expect(preview.speciesDetected).toEqual(['Rabbit']);
    expect(preview.schemaDiagnosticReport).toContain('Offline Pedigree OCR Scan');
    expect(preview.schemaDiagnosticReport).toContain('bella-pedigree-scan.jpg');
    expect(preview.newSpeciesProfiles).toEqual([]);
  });

  it('creates the species profile when the scan names a species the workspace lacks', () => {
    const preview = buildPlatformImportPreviewFromOcrDrafts({
      slots: parsed.slots,
      speciesName: 'Quokka',
      sourceFileName: 'bella-pedigree-scan.jpg',
      existingSnapshot: buildFullPredefinedSampleSnapshot(),
    });

    expect(preview.newSpeciesProfiles.map((profile) => profile.name)).toEqual(['Quokka']);
    expect(preview.animals).toHaveLength(1);
    expect(preview.animals[0].species).toBe('Quokka');
    expect(preview.speciesDetected).toContain('Quokka');
  });
});
