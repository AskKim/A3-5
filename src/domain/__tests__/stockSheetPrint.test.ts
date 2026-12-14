// @vitest-environment jsdom
/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * The tick sheet: twelve animals on one portrait page, the keeper's naming setting, the number
 * always printed, the birth date, a twelve-character show-class blank, a tick box and a note rule.
 */
import { describe, expect, it } from 'vitest';
import type { Animal } from '../models';
import {
  STOCK_SHEET_ANIMALS_PER_SHEET,
  STOCK_SHEET_COLUMNS,
  buildStockSheetPrintHtml,
  buildStockSheetRows,
  stockSheetDisplayName,
} from '../stockSheetPrint';

function makeAnimal(index: number, overrides: Partial<Animal> = {}): Animal {
  return {
    id: `a-${index}`,
    tattoo: `NZR-${100 + index}`,
    name: `Copper Creek Clover ${index}`,
    species: 'Rabbit',
    breed: 'Mini Rex',
    variety: 'Castor',
    sex: 'Female',
    status: 'Active',
    birthDateIso: '2025-03-14',
    weightGrams: 1800,
    genotype: [],
    genotypeRaw: '',
    registrationNumber: '',
    grandChampionNumber: '',
    legsCount: 0,
    cageLocation: '',
    breederName: '',
    ownerName: '',
    sireId: '',
    damId: '',
    notes: '',
    createdAt: '2026-01-01T00:00:00.000Z',
    updatedAt: '2026-01-01T00:00:00.000Z',
    ...overrides,
  } as Animal;
}

const animals = (count: number) => Array.from({ length: count }, (_, i) => makeAnimal(i + 1));

describe('stock sheet naming setting', () => {
  it('reads the keeper naming setting for the display name', () => {
    const animal = makeAnimal(1);
    expect(stockSheetDisplayName(animal, 'name')).toBe('Copper Creek Clover 1');
    expect(stockSheetDisplayName(animal, 'tattoo')).toBe('NZR-101');
    expect(stockSheetDisplayName(animal, 'full')).toBe('Copper Creek Clover 1 (NZR-101)');
  });

  it('falls back to the other field when one is blank, so a line never goes empty', () => {
    expect(stockSheetDisplayName(makeAnimal(1, { name: '' }), 'name')).toBe('NZR-101');
    expect(stockSheetDisplayName(makeAnimal(1, { tattoo: '' }), 'tattoo')).toBe(
      'Copper Creek Clover 1'
    );
  });

  it('always prints the number beside the name', () => {
    const [row] = buildStockSheetRows([makeAnimal(7)], 'name');
    expect(row.name).toBe('Copper Creek Clover 7');
    expect(row.number).toBe('NZR-107');
  });
});

describe('stock sheet sheet', () => {
  it('holds twelve animals on one sheet', () => {
    expect(STOCK_SHEET_ANIMALS_PER_SHEET).toBe(12);
    const doc = buildStockSheetPrintHtml({
      animals: animals(12),
      speciesName: 'Rabbit',
      workspaceName: 'Meadowbrook Rabbitry',
      printedOnIso: '2026-12-14',
    });
    expect(doc.rows).toHaveLength(12);
    expect(doc.html.match(/class="tick-box"/g)).toHaveLength(12);
    expect(doc.html.match(/data-writing-line|class="note-line"/g)).toHaveLength(12);
    expect(doc.html).toContain('<meta name="workspace-print-fit" content="one-page" />');
    expect(doc.html).toContain('workspace-page-orientation" content="portrait"');
    expect(doc.html).toContain('pedigree-frame');
  });

  it('prints the show-class blank twelve characters wide and the birth date', () => {
    const doc = buildStockSheetPrintHtml({
      animals: animals(1),
      speciesName: 'Rabbit',
      printedOnIso: '2026-12-14',
    });
    expect(doc.html).toContain('width: 12ch');
    expect(doc.html).toContain('class="class-blank"');
    expect(doc.rows[0].birthDateIso).toBe('2025-03-14');
    expect(doc.rows[0].birthDateLabel).not.toBe('');
  });

  it('stops at twelve and says on the paper how many were selected', () => {
    const doc = buildStockSheetPrintHtml({
      animals: animals(13),
      speciesName: 'Rabbit',
      printedOnIso: '2026-12-14',
    });
    expect(doc.rows).toHaveLength(12);
    expect(doc.selectedCount).toBe(13);
    expect(doc.html).toContain('First 12 of 13 selected');
    expect(doc.html).not.toContain('Copper Creek Clover 13');
  });

  it('lists the fields in one place, with the number required', () => {
    const ids = STOCK_SHEET_COLUMNS.map((column) => column.id);
    expect(ids).toEqual(['tick', 'animal', 'number', 'birthDate', 'showClass', 'note']);
    expect(STOCK_SHEET_COLUMNS.find((column) => column.id === 'number')?.required).toBe(true);
  });

  it('escapes an animal name and names the file for the keeper', () => {
    const doc = buildStockSheetPrintHtml({
      animals: [makeAnimal(1, { name: 'Bad <script>alert(1)</script>' })],
      speciesName: 'Rabbit',
      workspaceName: 'Meadowbrook Rabbitry',
      printedOnIso: '2026-12-14',
    });
    expect(doc.html).not.toContain('<script>alert(1)</script>');
    expect(doc.filename).toBe('meadowbrook-rabbitry-rabbit-stock-sheet-2026-12-14.htm');
  });
});
