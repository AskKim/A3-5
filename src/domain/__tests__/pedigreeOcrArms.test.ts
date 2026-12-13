/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: what a scanned pedigree does when the photo names a goat, a sheep, a cow or a
 * pig instead of a rabbit, and what happens when one scan shows the same ear number in two slots that
 * both belong to an animal the keeper already has.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Row D2 of `workorder-coverage-repo-sweep-3`. Both behaviours are driven through the module's own
 * exports (`parsePedigreeOcrResult`, `buildPlatformImportPreviewFromOcrDrafts`). The two arms that stay
 * dark are recorded in `docs/agent/COVERAGE_DARK_LINES.md`: line 748 (a slot map naming an animal that
 * was never created) and line 767 (a match map naming an animal that is not in the batch).
 */

import { describe, expect, it } from 'vitest';
import { parsePedigreeOcrResult } from '../importers/pedigreeOcrLayoutAndPreview';
import { buildPlatformImportPreviewFromOcrDrafts } from '../importers/pedigreeOcrLayoutAndPreview';
import type { PedigreeOcrSlotDraft, PedigreeOcrSlotKey } from '../importers/pedigreeOcrParser';
import { makeAnimal, makeEmptySnapshot } from './testFixtures';

function page(rawText: string, sourceFileName = 'scan.jpg') {
  return { rawText, sourceFileName };
}

function draft(slotKey: PedigreeOcrSlotKey, over: Partial<PedigreeOcrSlotDraft> = {}): PedigreeOcrSlotDraft {
  return {
    slotKey,
    label: slotKey,
    shortLabel: slotKey,
    generation: 0,
    name: '',
    tattoo: '',
    registrationNumber: '',
    grandChampionNumber: '',
    legsCount: 0,
    weightText: '',
    weightGrams: 0,
    breed: '',
    variety: '',
    birthDateIso: '',
    genotypeRaw: '',
    sex: 'Unknown',
    notes: '',
    confidence: 90,
    rawSnippet: '',
    included: true,
    ...over,
  };
}

describe('parsePedigreeOcrResult — the species a scan names', () => {
  it('reports the species the page text names, not the fallback', () => {
    const cases: Array<[string, string]> = [
      ['American Cavy Club of America entry', 'Guinea Pig'],
      ['ADGA sanctioned show, Nigerian Dwarf', 'Goat'],
      ['Suffolk ewe, lambing record', 'Sheep'],
      ['Angus heifer, calving record', 'Cattle'],
      ['Berkshire gilt, farrowing record', 'Swine / Pig'],
    ];
    for (const [text, expected] of cases) {
      expect(parsePedigreeOcrResult(page(text), { fallbackSpecies: 'Rabbit' }).detectedSpecies).toBe(
        expected
      );
    }
  });

  it('falls back to Rabbit when the page names no species and no fallback is given', () => {
    const parsed = parsePedigreeOcrResult(page('', 'lot.jpg'), { fallbackSpecies: '' });
    expect(parsed.detectedSpecies).toBe('Rabbit');
    // An empty scan fills no slot, so the keeper is told to fill them in by hand.
    expect(parsed.populatedSlotCount).toBe(0);
    expect(parsed.layoutMode).toBe('manual_empty');
    expect(parsed.warnings[0]).toContain('No pedigree entries');
  });

  it('keeps a fallback the keeper chose for a species the page does not name', () => {
    const parsed = parsePedigreeOcrResult(page('Lot 14 — unnamed entry', 'lot.jpg'), {
      fallbackSpecies: 'Alpaca',
    });
    expect(parsed.detectedSpecies).toBe('Alpaca');
  });
});

describe('buildPlatformImportPreviewFromOcrDrafts — one scan, two slots, one animal', () => {
  it('fills the blanks from the second slot and stages the animal once', () => {
    const existing = makeAnimal('ex-1', {
      name: 'Copper',
      tattoo: '',
      registrationNumber: 'R-9',
      grandChampionNumber: '',
      variety: '',
      breed: '',
      birthDateIso: '',
      weightGrams: 0,
    });
    const snapshot = makeEmptySnapshot({ animals: [existing] });

    const preview = buildPlatformImportPreviewFromOcrDrafts({
      slots: [
        draft('subject', { name: 'Copper', registrationNumber: 'R-9', sex: 'Female' }),
        draft('sire', {
          tattoo: 'OR-1',
          registrationNumber: 'R-9',
          breed: 'Holland Lop',
          variety: 'Broken Tort',
          grandChampionNumber: 'GC-1',
          birthDateIso: '2024-01-02',
          weightGrams: 1800,
          sex: 'Male',
        }),
      ],
      speciesName: 'Rabbit',
      sourceFileName: 'scan.jpg',
      existingSnapshot: snapshot,
    });

    // Both slots matched the keeper's own animal, so the scan stages no duplicate.
    expect(preview.animals).toHaveLength(1);
    const copper = preview.animals[0];
    expect(copper.id).toBe('ex-1');
    // Every blank the first slot left is filled from the second, the ear number included.
    expect(copper.tattoo).toBe('OR-1');
    expect(copper.grandChampionNumber).toBe('GC-1');
    expect(copper.variety).toBe('Broken Tort');
    expect(copper.breed).toBe('Holland Lop');
    expect(copper.birthDateIso).toBe('2024-01-02');
    expect(copper.weightGrams).toBe(1800);
    expect(preview.matchedExistingAnimalsCount).toBe(1);
    // The keeper's own record keeps the name and the registration number it already had.
    expect(copper.name).toBe('Copper');
    expect(copper.registrationNumber).toBe('R-9');
  });

  it('fills the registration number from a later slot when the animal was matched by its tag', () => {
    const existing = makeAnimal('ex-1', {
      name: 'Copper',
      tattoo: 'OR-1',
      registrationNumber: '',
    });

    const preview = buildPlatformImportPreviewFromOcrDrafts({
      slots: [
        draft('subject', { tattoo: 'OR-1', sex: 'Female' }),
        draft('dam', { tattoo: 'OR-1', registrationNumber: 'R-9', breed: 'Holland Lop' }),
      ],
      speciesName: 'Rabbit',
      sourceFileName: 'scan.jpg',
      existingSnapshot: makeEmptySnapshot({ animals: [existing] }),
    });

    expect(preview.animals).toHaveLength(1);
    expect(preview.animals[0].registrationNumber).toBe('R-9');
    expect(preview.animals[0].breed).toBe('Holland Lop');
  });

  it('leaves a slot the keeper excluded out of the preview', () => {
    const preview = buildPlatformImportPreviewFromOcrDrafts({
      slots: [
        draft('subject', { name: 'Copper', tattoo: 'OR-1' }),
        draft('dam', { name: 'Clover', tattoo: 'OR-2', included: false }),
        draft('sire', { name: '   ', tattoo: '  ' }),
      ],
      speciesName: 'Rabbit',
      sourceFileName: 'scan.jpg',
      existingSnapshot: makeEmptySnapshot(),
    });

    expect(preview.animals.map((animal) => animal.name)).toEqual(['Copper']);
  });
});
