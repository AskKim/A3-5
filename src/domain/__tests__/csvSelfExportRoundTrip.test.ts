/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * The herd CSV the app writes must be the herd CSV it can read. This suite exports a herd with
 * `exportAnimalsCsv`, feeds that exact text back through `UniversalPedigreeImporter`, and asserts
 * the recorded fields survive — the regression that keeps the two column sets in step.
 */
import { describe, expect, it } from 'vitest';
import { strToU8, zipSync } from 'fflate';
import {
  parseBooleanCell,
  parseCurrencyToCents,
  parseDelimitedTable,
} from '@engine/codecs/archiveAndCsvUtils';
import {
  exportAnimalsCsv,
  HERD_ROSTER_CSV_HEADERS,
  isHerdRosterCsvHeaders,
} from '../csvExport';
import {
  CSV_REBUILT_COLUMN_REASONS,
  resolveCsvColumnAssignments,
} from '../importers/csvColumnMapper';
import { UniversalPedigreeImporter } from '../importers/universalPedigreeImporter';
import { resolveAnimalsWithConflictChoices } from '../importers/conflictResolver';

const likelyMatchSkippedIds = (
  matches: { animalId: string }[] | undefined,
  choices: Record<string, string>
) => new Set((matches ?? []).filter((m) => choices[m.animalId] !== 'import').map((m) => m.animalId));
import { parseWeightInputToGrams } from '../models/weightInput';
import { makeAnimal, makeEmptySnapshot, makeSettings } from './testFixtures';

function importExportedCsv(csv: string) {
  return UniversalPedigreeImporter.parse(
    [{ fileName: 'herd.csv', bytes: new TextEncoder().encode(csv) }],
    makeEmptySnapshot(),
    { fallbackSpeciesName: 'Rabbit' }
  );
}

describe('the herd CSV the app writes can be read back', () => {
  it('keeps every recorded disposition field and the exact gram weight', () => {
    const dam = makeAnimal('dam-1', {
      name: 'Daisy',
      tattoo: 'D-1',
      sex: 'Female',
      weightGrams: 4650,
      registrationNumber: 'REG-77',
    });
    const child = makeAnimal('kid-1', {
      name: 'Comet',
      tattoo: 'C-9',
      sex: 'Male',
      damId: 'dam-1',
      weightGrams: 4650,
      status: 'Sold',
      salePriceCents: 120050,
      soldDateIso: '2026-11-02',
      buyerName: 'Ada Lovelace',
      culled: true,
      cullDateIso: '2026-11-03',
      cullReason: 'Injury',
      deceasedDateIso: '2026-11-04',
      deathCause: 'Illness',
      ownershipType: 'Outside',
      needsAttention: true,
      rufusLevel: 'High',
      notes: 'line one\nline two, with comma',
      updatedAt: '2026-11-04T12:34:56.789Z',
    });

    const preview = importExportedCsv(
      exportAnimalsCsv([dam, child], [], makeSettings(), undefined, [])
    );

    const importedDam = preview.animals.find((a) => a.tattoo === 'D-1');
    const importedChild = preview.animals.find((a) => a.tattoo === 'C-9');
    expect(importedDam, 'the exported dam is imported').toBeTruthy();
    expect(importedChild, 'the exported child is imported').toBeTruthy();

    expect(importedDam!.registrationNumber).toBe('REG-77');
    expect(importedDam!.weightGrams).toBe(4650);
    expect(importedChild!.damId).toBe(importedDam!.id);

    expect(importedChild!.weightGrams).toBe(4650);
    expect(importedChild!.salePriceCents).toBe(120050);
    expect(importedChild!.soldDateIso).toBe('2026-11-02');
    expect(importedChild!.buyerName).toBe('Ada Lovelace');
    expect(importedChild!.culled).toBe(true);
    expect(importedChild!.cullDateIso).toBe('2026-11-03');
    expect(importedChild!.cullReason).toBe('Injury');
    expect(importedChild!.deceasedDateIso).toBe('2026-11-04');
    expect(importedChild!.deathCause).toBe('Illness');
    expect(importedChild!.ownershipType).toBe('Outside');
    expect(importedChild!.needsAttention).toBe(true);
    expect(importedChild!.rufusLevel).toBe('High');
    expect(importedChild!.notes).toBe('line one\nline two, with comma');
    expect(importedChild!.updatedAt).toBe('2026-11-04T12:34:56.789Z');
  });

  it('keeps a formula-looking name whole through the roster round trip', () => {
    const names = ['=Champion', '+Champion', '-Champion', '@Champion'];
    const animals = names.map((name, i) =>
      makeAnimal(`formula-${i}`, { name, tattoo: `F-${i}` })
    );
    const preview = importExportedCsv(
      exportAnimalsCsv(animals, [], makeSettings(), undefined, [])
    );
    for (let i = 0; i < names.length; i += 1) {
      const back = preview.animals.find((a) => a.tattoo === `F-${i}`);
      expect(back?.name).toBe(names[i]);
    }
  });

  it('row 1: keeps the cull kind through the roster round trip', () => {
    const animal = makeAnimal('a-1', {
      name: 'Rowan',
      tattoo: 'R-1',
      culled: true,
      cullKind: 'Hard',
      cullDateIso: '2026-10-02',
    });
    const preview = importExportedCsv(
      exportAnimalsCsv([animal], [], makeSettings(), undefined, [])
    );
    const back = preview.animals.find((a) => a.tattoo === 'R-1');
    expect(back, 'the exported culled animal is imported').toBeTruthy();
    expect(back!.culled).toBe(true);
    expect(back!.cullKind).toBe('Hard');
  });

  it('row 2: keeps the for-sale flag through the roster round trip', () => {
    const animal = makeAnimal('a-2', { name: 'Hazel', tattoo: 'H-2', forSale: true });
    const preview = importExportedCsv(
      exportAnimalsCsv([animal], [], makeSettings(), undefined, [])
    );
    const back = preview.animals.find((a) => a.tattoo === 'H-2');
    expect(back, 'the exported listed animal is imported').toBeTruthy();
    expect(back!.forSale).toBe(true);
  });

  it('row 3: keeps the asking price through the roster round trip', () => {
    const animal = makeAnimal('a-3', {
      name: 'Juniper',
      tattoo: 'J-3',
      askingPriceCents: 250050,
    });
    const preview = importExportedCsv(
      exportAnimalsCsv([animal], [], makeSettings(), undefined, [])
    );
    const back = preview.animals.find((a) => a.tattoo === 'J-3');
    expect(back, 'the exported animal with an asking price is imported').toBeTruthy();
    expect(back!.askingPriceCents).toBe(250050);
  });

  it('row 4: keeps the sale notes through the roster round trip', () => {
    const notes = 'Listed to a loving home, "ask for Mira"\nPickup only';
    const animal = makeAnimal('a-4', { name: 'Marlow', tattoo: 'M-4', saleNotes: notes });
    const preview = importExportedCsv(
      exportAnimalsCsv([animal], [], makeSettings(), undefined, [])
    );
    const back = preview.animals.find((a) => a.tattoo === 'M-4');
    expect(back, 'the exported animal with sale notes is imported').toBeTruthy();
    expect(back!.saleNotes).toBe(notes);
  });

  it('row 6: re-exports the same computed COI and 3-gen completeness after import', () => {
    const ancestor = makeAnimal('anc', { name: 'Founder', tattoo: 'F-1', sex: 'Male' });
    const sire = makeAnimal('sire', {
      name: 'Sire',
      tattoo: 'S-1',
      sex: 'Male',
      sireId: 'anc',
    });
    const dam = makeAnimal('dam', {
      name: 'Dam',
      tattoo: 'D-1',
      sex: 'Female',
      sireId: 'anc',
    });
    const kit = makeAnimal('kit', {
      name: 'Kit',
      tattoo: 'K-1',
      sex: 'Female',
      sireId: 'sire',
      damId: 'dam',
    });
    const csv = exportAnimalsCsv(
      [ancestor, sire, dam, kit],
      [],
      makeSettings(),
      undefined,
      []
    );
    const source = parseDelimitedTable(csv);
    const sourceKit = source.rows.find((row) => row.Tattoo_ID === 'K-1')!;
    expect(Number(sourceKit.COI_Percent)).toBeGreaterThan(0);
    expect(Number(sourceKit.COI_3Gen_Ancestors)).toBeGreaterThan(0);
    expect(sourceKit.COI_3Gen_Percent).not.toBe('');

    const preview = importExportedCsv(csv);
    const reexported = exportAnimalsCsv(
      preview.animals,
      [],
      makeSettings(),
      undefined,
      []
    );
    const outKit = parseDelimitedTable(reexported).rows.find((row) => row.Tattoo_ID === 'K-1')!;
    expect(outKit.COI_Percent).toBe(sourceKit.COI_Percent);
    expect(outKit.COI_3Gen_Ancestors).toBe(sourceKit.COI_3Gen_Ancestors);
    expect(outKit.COI_3Gen_Percent).toBe(sourceKit.COI_3Gen_Percent);
  });

  it('row 7: exports effective show legs and keeps them after import', () => {
    const animal = makeAnimal('a-7', {
      name: 'Clover',
      tattoo: 'C-7',
      legsCount: 0,
    });
    const show = {
      id: 'show-1',
      species: 'Rabbit',
      name: 'County Fair',
      location: '',
      sanctioningBody: '',
      eventDateIso: '2026-09-01',
      entryDeadlineIso: '',
      enteredAnimalIds: ['a-7'],
      results: [
        {
          animalId: 'a-7',
          classPlacement: '1st',
          awards: [],
          judgeNotes: '',
          legsEarned: 2,
          eLegAttachments: [],
        },
      ],
      notes: '',
      createdAt: '2026-09-01T00:00:00.000Z',
      updatedAt: '2026-09-01T00:00:00.000Z',
    };
    const csv = exportAnimalsCsv(
      [animal],
      [],
      makeSettings(),
      undefined,
      [],
      [show] as never,
      []
    );
    const source = parseDelimitedTable(csv).rows.find((row) => row.Tattoo_ID === 'C-7')!;
    expect(source.Show_Legs).toBe('2');

    const preview = importExportedCsv(csv);
    const back = preview.animals.find((a) => a.tattoo === 'C-7');
    expect(back, 'the exported animal is imported').toBeTruthy();
    expect(back!.legsCount).toBe(2);
  });

  it('row 11: stages the named primary photo from the CSV photo manifest', () => {
    const animal = makeAnimal('a-11', { name: 'Comet', tattoo: 'C-11' });
    const photos = [
      { animalId: 'a-11', isPrimary: true, originalFileName: 'cover.jpg' },
      { animalId: 'a-11', isPrimary: false, originalFileName: 'side.jpg' },
    ] as never;
    const csv = exportAnimalsCsv([animal], [], makeSettings(), undefined, photos);
    const jpeg = Uint8Array.from([0xff, 0xd8, 0xff, 0xd9]);
    const zip = zipSync({
      'herd.csv': strToU8(csv),
      'photos/cover.jpg': jpeg,
    });
    const preview = UniversalPedigreeImporter.parse(
      [{ fileName: 'herd-with-photo.zip', bytes: zip }],
      makeEmptySnapshot(),
      { fallbackSpeciesName: 'Rabbit' }
    );
    expect(preview.animals).toHaveLength(1);
    expect(preview.stagedPhotos).toHaveLength(1);
    expect(preview.stagedPhotos[0].animalId).toBe(preview.animals[0].id);
    expect(preview.stagedPhotos[0].originalFileName).toBe('cover.jpg');
    expect(preview.stagedPhotos[0].isPrimary).toBe(true);
  });

  it('PRE-BIRTH-DATE-PARENT-1: keeps the rows and warns when a child birth date is before its dam', () => {
    const dam = makeAnimal('dam-1', {
      name: 'Daisy',
      tattoo: 'D-1',
      sex: 'Female',
      birthDateIso: '2026-06-01',
    });
    const child = makeAnimal('kid-1', {
      name: 'Early Kit',
      tattoo: 'K-1',
      sex: 'Female',
      damId: 'dam-1',
      birthDateIso: '2026-05-01',
    });

    const preview = importExportedCsv(
      exportAnimalsCsv([dam, child], [], makeSettings(), undefined, [])
    );

    expect(preview.animals.find((a) => a.tattoo === 'D-1')).toBeTruthy();
    expect(preview.animals.find((a) => a.tattoo === 'K-1')).toBeTruthy();
    expect(preview.warnings).toContain(
      '"Early Kit" (born 2026-05-01) is born before its dam "Daisy" (born 2026-06-01). One of the two birth dates is wrong.'
    );
  });

  it('keeps the carrier flags a herd left with when it comes back', () => {
    const animal = makeAnimal('a-1', {
      name: 'Ember',
      tattoo: 'E-1',
      confirmedCarrierOf: ['Megacolon'],
      suspectedCarrierOf: ['Dilute Coat Color'],
      clearedCarrierOf: [
        { trait: 'Long Coat / Wool', proofType: 'dna_tested' },
        { trait: 'Red Eye', proofType: 'test_bred', testBreedingCount: 2 },
      ],
    });

    const preview = importExportedCsv(
      exportAnimalsCsv([animal], [], makeSettings(), undefined, [])
    );
    const back = preview.animals.find((a) => a.tattoo === 'E-1');
    expect(back, 'the exported animal is imported').toBeTruthy();

    expect(back!.confirmedCarrierOf).toEqual(['Megacolon']);
    expect(back!.suspectedCarrierOf).toEqual(['Dilute Coat Color']);
    expect(back!.clearedCarrierOf).toEqual([
      { trait: 'Long Coat / Wool', proofType: 'dna_tested' },
      { trait: 'Red Eye', proofType: 'test_bred', testBreedingCount: 2 },
    ]);
  });

  it('maps every roster export column and marks only the rebuilt ones', () => {
    const csv = exportAnimalsCsv(
      [makeAnimal('a-1', { name: 'Daisy', tattoo: 'D-1', registrationNumber: 'REG-1' })],
      [],
      makeSettings(),
      undefined,
      []
    );
    const headers = csv.replace(/^\uFEFF/, '').split('\r\n')[0].split(',');
    const resolution = resolveCsvColumnAssignments(headers, []);

    expect(resolution.columns.find((c) => c.header === 'Registration_No')?.assignedField).toBe(
      'registrationNumber'
    );
    expect(resolution.columns.find((c) => c.header === 'Weight_Grams')?.assignedField).toBe(
      'weightGrams'
    );
    expect(resolution.columns.find((c) => c.header === 'Updated_At_UTC')?.assignedField).toBe(
      'updatedAt'
    );
    // CSV-ROUNDTRIP-1: the derived columns are recognised and marked as rebuilt by the app,
    // not left in the unmapped list. Photo columns are now read and matched to ZIP photos.
    expect(resolution.unmappedColumns).toEqual([]);
    expect(resolution.rebuiltColumns.sort()).toEqual(
      [
        'Lineage_Potential_Carriers',
        'COI_Percent',
        'COI_3Gen_Ancestors',
        'COI_3Gen_Percent',
      ].sort()
    );
  });
});

describe('CSV-ROUNDTRIP-1: every roster export column is imported or explicitly rebuilt', () => {
  it('accounts for every header the roster export writes', () => {
    const resolution = resolveCsvColumnAssignments([...HERD_ROSTER_CSV_HEADERS], []);
    const unaccounted: string[] = [];
    for (const header of HERD_ROSTER_CSV_HEADERS) {
      const column = resolution.columns.find((c) => c.header === header);
      if (!column) {
        unaccounted.push(`${header}: missing from the mapper`);
        continue;
      }
      if (column.assignedField) continue;
      const reason = column.rebuiltByApp ?? CSV_REBUILT_COLUMN_REASONS[column.normalizedKey];
      if (!reason || !reason.trim()) {
        unaccounted.push(`${header}: no importer and no stated rebuild reason`);
      }
    }
    expect(unaccounted).toEqual([]);
    expect(HERD_ROSTER_CSV_HEADERS).toHaveLength(48);
  });

  it('fails a new export column that has neither an importer nor a stated rebuild reason', () => {
    const headersWithNewColumn = [...HERD_ROSTER_CSV_HEADERS, 'New_Export_Column_With_No_Importer'];
    const resolution = resolveCsvColumnAssignments(headersWithNewColumn, []);
    const newColumn = resolution.columns.find(
      (c) => c.header === 'New_Export_Column_With_No_Importer'
    );
    expect(newColumn?.assignedField).toBe('');
    expect(newColumn?.rebuiltByApp).toBeUndefined();
    expect(resolution.unmappedColumns).toContain('New_Export_Column_With_No_Importer');
  });
});

describe('a re-import of the same file', () => {
  it('says the rows were already here instead of finishing in silence', () => {
    const csv = exportAnimalsCsv(
      [makeAnimal('a-1', { name: 'Daisy', tattoo: 'D-1' }), makeAnimal('a-2', { name: 'Comet', tattoo: 'C-9' })],
      [],
      makeSettings(),
      undefined,
      []
    );
    const first = importExportedCsv(csv);
    expect(
      first.warnings.some((w) => /No new animals will be added/.test(w)),
      'the first import adds the herd'
    ).toBe(false);

    // The second pass reads the same file against a barn that already holds those rows.
    const barn = { ...makeEmptySnapshot(), animals: first.animals };
    const second = UniversalPedigreeImporter.parse(
      [{ fileName: 'herd.csv', bytes: new TextEncoder().encode(csv) }],
      barn,
      { fallbackSpeciesName: 'Rabbit' }
    );
    expect(second.warnings).toContain(
      'No new animals will be added: all 2 animals in this file already match animals in this workspace.'
    );
  });

  it('does not say nothing new was added when the matching rows are sample records being replaced', () => {
    const csv = exportAnimalsCsv(
      [makeAnimal('a-1', { name: 'Daisy', tattoo: 'D-1' })],
      [],
      makeSettings(),
      undefined,
      []
    );
    const first = importExportedCsv(csv);
    const barn = {
      ...makeEmptySnapshot(),
      animals: first.animals.map((animal) => ({
        ...animal,
        id: `seed-${animal.id}`,
        createdAt: '2025-01-01T00:00:00.000Z',
        updatedAt: '2025-01-01T00:00:00.000Z',
      })),
    };
    const second = UniversalPedigreeImporter.parse(
      [{ fileName: 'herd.csv', bytes: new TextEncoder().encode(csv) }],
      barn,
      { fallbackSpeciesName: 'Rabbit' }
    );
    expect(second.matchedExistingAnimalsCount).toBe(1);
    expect(second.warnings.some((warning) => /No new animals will be added/.test(warning))).toBe(false);
  });
});

describe('K3: a repeat import offers each same-name row as Skip (default) or Import as a new animal', () => {
  it('starts every likely match on Skip and adds only the checked rows as new ids', () => {
    const herd = [
      makeAnimal('r1', { name: 'B478', species: 'Rabbit', sex: 'Female', tattoo: '', birthDateIso: '' }),
      makeAnimal('r2', { name: 'B478', species: 'Rabbit', sex: 'Male', tattoo: '', birthDateIso: '' }),
      makeAnimal('r3', { name: 'Daisy', species: 'Rabbit', sex: 'Female', tattoo: '', birthDateIso: '' }),
    ];
    const csv = exportAnimalsCsv(herd, [], makeSettings(), undefined, []);
    const snapshot = makeEmptySnapshot({ animals: herd });
    const preview = UniversalPedigreeImporter.parse(
      [{ fileName: 'herd.csv', bytes: new TextEncoder().encode(csv) }],
      snapshot,
      { fallbackSpeciesName: 'Rabbit' }
    );
    expect(preview.likelyMatches).toHaveLength(3);
    const existingIds = new Set(herd.map((a) => a.id));
    for (const match of preview.likelyMatches!) {
      expect(existingIds.has(match.animalId), 'a likely match never reuses the herd id').toBe(false);
      expect(preview.animals.some((a) => a.id === match.animalId)).toBe(true);
    }
    expect(preview.likelyMatches!.filter((m) => m.reason.startsWith('B478 '))[0].reason).toContain(
      '2 share this name'
    );
    expect(preview.conflicts).toEqual([]);

    const skippedByDefault = likelyMatchSkippedIds(preview.likelyMatches, {});
    expect(skippedByDefault.size).toBe(3);
    const addedDefault = preview.animals.filter((a) => !skippedByDefault.has(a.id));
    expect(addedDefault).toHaveLength(0);

    const picked = preview.likelyMatches!.find((m) => m.reason.startsWith('Daisy '))!;
    const skippedWithPick = likelyMatchSkippedIds(preview.likelyMatches, { [picked.animalId]: 'import' });
    const addedWithPick = preview.animals.filter((a) => !skippedWithPick.has(a.id));
    expect(addedWithPick).toHaveLength(1);
    expect(addedWithPick[0].id).toBe(picked.animalId);
    expect(addedWithPick[0].id).not.toBe('r3');
    const resolved = resolveAnimalsWithConflictChoices(addedWithPick, snapshot, {});
    expect(resolved.map((a) => a.id)).toEqual([picked.animalId]);
  });

  it('names the agreeing birth date in the likely-match line data', () => {
    const existing = makeAnimal('r1', {
      name: 'Daisy',
      species: 'Rabbit',
      sex: 'Female',
      tattoo: '',
      birthDateIso: '2024-01-01',
    });
    const preview = UniversalPedigreeImporter.parse(
      [
        {
          fileName: 'herd.csv',
          bytes: new TextEncoder().encode(
            exportAnimalsCsv([existing], [], makeSettings(), undefined, [])
          ),
        },
      ],
      makeEmptySnapshot({ animals: [existing] }),
      { fallbackSpeciesName: 'Rabbit' }
    );
    const match = preview.likelyMatches?.[0];
    expect(match).toBeTruthy();
    expect(match!.reason).toContain('matches Daisy');
    expect(match!.reason).toContain('birth date agrees');
  });
});

describe('recognising the app\'s own roster export', () => {
  it('recognises the exact roster header set and rejects any other table', () => {
    expect(isHerdRosterCsvHeaders([...HERD_ROSTER_CSV_HEADERS])).toBe(true);
    expect(isHerdRosterCsvHeaders(HERD_ROSTER_CSV_HEADERS.slice(0, 41))).toBe(true);
    expect(isHerdRosterCsvHeaders(HERD_ROSTER_CSV_HEADERS.slice(0, -1))).toBe(false);
    expect(
      isHerdRosterCsvHeaders([...HERD_ROSTER_CSV_HEADERS.slice(0, -1), 'Extra_Column'])
    ).toBe(false);
    expect(isHerdRosterCsvHeaders(['Name', 'Species'])).toBe(false);
  });
});

describe('parseCurrencyToCents', () => {
  it('reads the money shapes a spreadsheet writes', () => {
    expect(parseCurrencyToCents('$1,200.50')).toBe(120050);
    expect(parseCurrencyToCents('1 200,50 €')).toBe(120050);
    expect(parseCurrencyToCents('1,234')).toBe(123400);
    expect(parseCurrencyToCents('12.5')).toBe(1250);
    expect(parseCurrencyToCents('12,5')).toBe(1250);
    expect(parseCurrencyToCents('0.01')).toBe(1);
  });

  it('answers "no amount" for what it cannot read', () => {
    expect(parseCurrencyToCents('')).toBe(0);
    expect(parseCurrencyToCents('free')).toBe(0);
    expect(parseCurrencyToCents('-5')).toBe(0);
    expect(parseCurrencyToCents('1e400')).toBe(0);
  });
});

describe('parseBooleanCell', () => {
  it('reads the yes/no spellings and leaves an unstated value unknown', () => {
    expect(parseBooleanCell('Yes')).toBe(true);
    expect(parseBooleanCell('true')).toBe(true);
    expect(parseBooleanCell('1')).toBe(true);
    expect(parseBooleanCell('No')).toBe(false);
    expect(parseBooleanCell('false')).toBe(false);
    expect(parseBooleanCell('0')).toBe(false);
    expect(parseBooleanCell('')).toBeUndefined();
    expect(parseBooleanCell('maybe')).toBeUndefined();
  });
});

describe('parseWeightInputToGrams refuses a non-finite weight', () => {
  it('treats an exponent overflow as unweighed rather than storing Infinity', () => {
    expect(parseWeightInputToGrams('1e400', 'lbs')).toBe(0);
    expect(parseWeightInputToGrams('Infinity', 'kg')).toBe(0);
    expect(parseWeightInputToGrams('10.25', 'lbs')).toBe(4649);
  });
});
