/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * Evans XML preview tests (EVANS-READER-1 part 2 row 2). The XML strings are invented from the
 * `ExportedData` shape; no real Evans export is in the repo. The preview shows what the reader
 * found before anything is written.
 */
import { describe, expect, it } from 'vitest';
import { getPlatformImporterById } from '../importers/registry';
import { makeEmptySnapshot } from './testFixtures';

const PREVIEW_FIXTURE = `<?xml version="1.0" encoding="utf-8"?>
<ExportedData>
<Header>
<ExportTarget>Creatures</ExportTarget>
<Species>Rabbit</Species>
<ExportDate>2026-09-05T15:17:59Z</ExportDate>
<XMLExportVersion>15.003</XMLExportVersion>
<ProgramVersion>15.2609.2465.0</ProgramVersion>
</Header>
<Animals>
<Record>
<CID>101</CID><Breed>Mini Rex</Breed><Storage_Area>Active_I:Active</Storage_Area><Ear_Num>TEST-1</Ear_Num><Name>ALPHA TEST</Name><Sex>Buck</Sex><Variety>Black</Variety><Reg_>REG1</Reg_><DOB>2024-01-02</DOB><Weight>1200.4</Weight><SireKey>102</SireKey><Cage>C-4</Cage><Breeder1>Test Farm</Breeder1><Comments>First note</Comments><DateSold>2025-06-01</DateSold>
</Record>
<Record>
<CID>102</CID><Breed>Mini Rex</Breed><Storage_Area>Arch._I:Archive</Storage_Area><Ear_Num>TEST-2</Ear_Num><Name>BETA TEST</Name><Sex>Doe</Sex><Variety>Blue</Variety><Legs>2</Legs>
</Record>
</Animals>
<Contacts></Contacts>
<Winnings></Winnings>
<Litters></Litters>
<CritterWeights></CritterWeights>
<LitterWeights></LitterWeights>
<Mileage></Mileage>
<PictureMap></PictureMap>
<Wool></Wool>
</ExportedData>`;

const UNKNOWN_SECTION_FIXTURE = `<ExportedData>
<Animals>
<Record><CID>10</CID><Ear_Num>A1</Ear_Num><Name>Ann</Name></Record>
</Animals>
<Mystery><Record><ID>1</ID><THING>x</THING></Record></Mystery>
</ExportedData>`;

const MISSING_IDENTITY_FIXTURE = `<ExportedData>
<Animals>
<Record><CID>13</CID><Breed>Mini Rex</Breed><Sex>Buck</Sex></Record>
<Record><CID>14</CID><Ear_Num>OK-1</Ear_Num><Name>Kept One</Name></Record>
</Animals>
</ExportedData>`;

const UNRESOLVED_SIRE_FIXTURE = `<ExportedData>
<Animals>
<Record><CID>11</CID><Ear_Num>A1</Ear_Num><Name>Ann</Name><SireKey>999</SireKey></Record>
</Animals>
</ExportedData>`;

function xmlInput(fileName: string, text: string) {
  return { fileName, bytes: new TextEncoder().encode(text) };
}

function parsePreview(fileName: string, text: string) {
  return getPlatformImporterById('evans-xml').parse(
    [xmlInput(fileName, text)],
    makeEmptySnapshot(),
    { fallbackSpeciesName: 'Rabbit' }
  );
}

describe('Evans XML preview before anything is written', () => {
  it('maps the animals into the review with the app field values and leaves absent fields empty', () => {
    const snapshot = makeEmptySnapshot();
    const preview = parsePreview('rabbits.xml', PREVIEW_FIXTURE);

    expect(preview.platformId).toBe('evans-xml');
    expect(preview.platformName).toMatch(/Evans XML/i);
    expect(preview.archiveNames).toEqual(['rabbits.xml']);
    // The fixture sire is a doe: the sanity warning is the honest preview.
    expect(preview.warnings).toEqual([
      'BETA TEST is Female but named sire of ALPHA TEST.',
    ]);
    expect(preview.diagnostics).toHaveLength(1);
    expect(preview.diagnostics[0]).toMatchObject({
      classification: 'animals',
      rowCount: 2,
      animalsRead: 2,
      refusedRowCount: 0,
    });
    expect(preview.animals).toHaveLength(2);
    expect(preview.speciesDetected).toEqual(['Rabbit']);

    const active = preview.animals[0];
    expect(active).toMatchObject({
      species: 'Rabbit',
      name: 'ALPHA TEST',
      tattoo: 'TEST-1',
      sex: 'Male',
      breed: 'Mini Rex',
      variety: 'Black',
      birthDateIso: '2024-01-02',
      weightGrams: 1200,
      registrationNumber: 'REG1',
      archived: false,
      cageLocation: 'C-4',
      breederName: 'Test Farm',
      notes: 'First note',
      soldDateIso: '2025-06-01',
      legsCount: 0,
      grandChampionNumber: '',
    });
    // The sire key resolves to the other animal in the file, which has no dam key.
    expect(active?.sireId).toBe(preview.animals[1]?.id);
    expect(active?.damId).toBe('');
    expect(preview.parentLinksResolved).toBe(1);

    const archived = preview.animals[1];
    expect(archived).toMatchObject({
      species: 'Rabbit',
      name: 'BETA TEST',
      tattoo: 'TEST-2',
      sex: 'Female',
      breed: 'Mini Rex',
      variety: 'Blue',
      archived: true,
      legsCount: 2,
    });
    expect(archived?.birthDateIso).toBe('');
    expect(archived?.weightGrams).toBe(0);
    expect(archived?.registrationNumber).toBe('');
    expect(archived?.cageLocation).toBe('');
    expect(archived?.breederName).toBe('');
    expect(archived?.notes).toBe('');
    expect(archived?.soldDateIso).toBeUndefined();
    expect(archived?.grandChampionNumber).toBe('');

    // Nothing was written: the snapshot handed in is unchanged.
    expect(snapshot.animals).toEqual([]);
  });

  it('shows a broken file as a plain warning with no animals', () => {
    const preview = parsePreview('broken.xml', '<ExportedData><Animals><Record>');
    expect(preview.animals).toEqual([]);
    expect(preview.warnings).toHaveLength(1);
    expect(preview.warnings[0]).toContain('broken.xml');
    expect(preview.warnings[0]).toMatch(/not well-formed XML/i);
  });

  it('keeps the known sections and warns about an unknown section', () => {
    const preview = parsePreview('mystery.xml', UNKNOWN_SECTION_FIXTURE);
    expect(preview.animals).toHaveLength(1);
    expect(preview.animals[0]?.name).toBe('Ann');
    expect(preview.warnings.join(' ')).toContain('Mystery');
  });

  it('skips a record with no ear number and no name and names it in the warnings', () => {
    const preview = parsePreview('no-identity.xml', MISSING_IDENTITY_FIXTURE);
    expect(preview.animals).toHaveLength(1);
    expect(preview.animals[0]?.name).toBe('Kept One');
    expect(preview.diagnostics[0]).toMatchObject({
      rowCount: 2,
      animalsRead: 1,
      refusedRowCount: 1,
    });
    expect(preview.warnings.join(' ')).toContain('13');
    expect(preview.warnings.join(' ')).toMatch(/ear number/i);
  });

  it('warns about a sire key that points at no animal and still shows the animal', () => {
    const preview = parsePreview('unresolved.xml', UNRESOLVED_SIRE_FIXTURE);
    expect(preview.animals).toHaveLength(1);
    expect(preview.animals[0]?.name).toBe('Ann');
    expect(preview.warnings.join(' ')).toContain('999');
    expect(preview.warnings.join(' ')).toMatch(/SireKey/);
  });
});
