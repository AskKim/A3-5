/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * Evans XML reader tests (EVANS-READER-1). Every XML string here is invented from the documented
 * `ExportedData` structure; no real Evans demo file or keeper data is copied into the repo.
 */
import { describe, expect, it } from 'vitest';
import {
  mapEvansAnimalsToImportRows,
  parseEvansXml,
} from '../importers/evans/evansReader';

const VALID_FIXTURE = `<?xml version="1.0" encoding="utf-8"?>
<ExportedData>
<Header>
<ExportTarget>
Creatures
</ExportTarget>
<Species>
Rabbit
</Species>
<Non-ASCII>
öÉ
</Non-ASCII>
<ExportDate>
2026-09-05T15:17:59Z
</ExportDate>
<XMLExportVersion>
15.003
</XMLExportVersion>
<ProgramVersion>
15.2609.2465.0
</ProgramVersion>
</Header>
<Animals>
<Record>
<CID>101</CID><Breed>Mini Rex</Breed><Storage_Area>Active_I:Active</Storage_Area><Ear_Num>TEST-1</Ear_Num><Name>ALPHA&apos;S TEST</Name><Sex>Buck</Sex><Variety>Black</Variety><Reg_>REG1</Reg_><DOB>2024-01-02</DOB><Weight>1200.4</Weight><SireKey>102</SireKey>
</Record>
<Record>
<CID>102</CID><Breed>Mini Rex</Breed><Storage_Area>Arch._I:Archive</Storage_Area><Ear_Num>TEST-2</Ear_Num><Name>BETA TEST</Name><Sex>Doe</Sex><Variety>Blue</Variety><Legs>2</Legs>
</Record>
</Animals>
<Contacts>
</Contacts>
<Winnings>
</Winnings>
<Litters>
<Record>
<ID>1</ID><DATEBRED>2025-03-01</DATEBRED><DATEBORN>2025-04-01</DATEBORN>
</Record>
</Litters>
<CritterWeights>
</CritterWeights>
<LitterWeights>
</LitterWeights>
<Mileage>
</Mileage>
<PictureMap>
<Record>
<PID>7</PID><CRITTERKEY>101</CRITTERKEY><FILENAME>alpha.jpg</FILENAME><CAPTION>Alpha</CAPTION><ISPRIMARYPICTURE>True</ISPRIMARYPICTURE>
</Record>
</PictureMap>
<Wool>
</Wool>
</ExportedData>`;

const MALFORMED_FIXTURE = `<ExportedData><Animals><Record><CID>1</CID><Ear_Num>A</Ear_Num></Animals></ExportedData>`;

const UNKNOWN_SECTION_FIXTURE = `<ExportedData>
<Animals>
<Record><CID>10</CID><Ear_Num>A1</Ear_Num><Name>Ann</Name></Record>
</Animals>
<Mystery>
<Record><ID>1</ID><THING>x</THING></Record>
</Mystery>
</ExportedData>`;

const MISSING_KEY_FIXTURE = `<ExportedData>
<Animals>
<Record><Ear_Num>A1</Ear_Num><Name>Ann</Name></Record>
</Animals>
</ExportedData>`;

const UNRESOLVED_SIRE_FIXTURE = `<ExportedData>
<Animals>
<Record><CID>11</CID><Ear_Num>A1</Ear_Num><Name>Ann</Name><SireKey>999</SireKey></Record>
</Animals>
</ExportedData>`;

const UNRESOLVED_DAM_FIXTURE = `<ExportedData>
<Animals>
<Record><CID>12</CID><Ear_Num>B1</Ear_Num><Name>Bea</Name><DamKey>888</DamKey></Record>
</Animals>
</ExportedData>`;

const NO_EAR_OR_NAME_FIXTURE = `<ExportedData>
<Animals>
<Record><CID>13</CID><Breed>Mini Rex</Breed><Sex>Buck</Sex></Record>
</Animals>
</ExportedData>`;

describe('Evans XML reader', () => {
  it('reads the header, animals, links and counts from an invented Evans export', () => {
    const result = parseEvansXml(VALID_FIXTURE);

    expect(result.ok).toBe(true);
    expect(result.problems).toEqual([]);
    expect(result.header).toMatchObject({
      exportTarget: 'Creatures',
      species: 'Rabbit',
      exportDate: '2026-09-05T15:17:59Z',
      xmlExportVersion: '15.003',
      programVersion: '15.2609.2465.0',
    });
    expect(result.counts).toEqual({
      animals: 2,
      contacts: 0,
      winnings: 0,
      litters: 1,
      critterWeights: 0,
      litterWeights: 0,
      mileage: 0,
      pictureMap: 1,
      wool: 0,
    });
    expect(result.animals).toHaveLength(2);

    const active = result.animals[0];
    expect(active).toMatchObject({
      key: '101',
      earNumber: 'TEST-1',
      name: "ALPHA'S TEST",
      registrationNumber: 'REG1',
      birthDateIso: '2024-01-02',
      sex: 'Male',
      breed: 'Mini Rex',
      variety: 'Black',
      weightGrams: 1200,
      storageArea: 'Active_I:Active',
      archived: false,
      sireKey: '102',
      sireName: 'BETA TEST',
    });
    expect(active?.damKey).toBeUndefined();
    expect(active?.damName).toBeUndefined();
    expect(active?.legsCount).toBeUndefined();

    const archived = result.animals[1];
    expect(archived).toMatchObject({
      key: '102',
      earNumber: 'TEST-2',
      name: 'BETA TEST',
      sex: 'Female',
      breed: 'Mini Rex',
      variety: 'Blue',
      storageArea: 'Arch._I:Archive',
      archived: true,
      legsCount: 2,
    });
    expect(archived?.registrationNumber).toBeUndefined();
    expect(archived?.birthDateIso).toBeUndefined();
    expect(archived?.weightGrams).toBeUndefined();
    expect(archived?.sireKey).toBeUndefined();
    expect(archived?.damKey).toBeUndefined();
  });

  it('maps parsed animals into the CSV import shape and leaves absent fields undefined', () => {
    const result = parseEvansXml(VALID_FIXTURE);
    const rows = mapEvansAnimalsToImportRows(result.animals);

    expect(rows).toHaveLength(2);
    expect(rows[0]).toMatchObject({
      key: '101',
      name: "ALPHA'S TEST",
      tattoo: 'TEST-1',
      sex: 'Male',
      birthDateIso: '2024-01-02',
      breed: 'Mini Rex',
      variety: 'Black',
      weightGrams: 1200,
      registrationNumber: 'REG1',
      archived: false,
      sireKey: '102',
      sireName: 'BETA TEST',
    });
    expect(rows[0]?.legsCount).toBeUndefined();
    expect(rows[0]?.grandChampionNumber).toBeUndefined();
    expect(rows[0]?.notes).toBeUndefined();
    expect(rows[0]?.damKey).toBeUndefined();
    expect(rows[0]?.damName).toBeUndefined();

    expect(rows[1]).toMatchObject({
      key: '102',
      name: 'BETA TEST',
      tattoo: 'TEST-2',
      sex: 'Female',
      breed: 'Mini Rex',
      variety: 'Blue',
      legsCount: 2,
      archived: true,
    });
    expect(rows[1]?.weightGrams).toBeUndefined();
    expect(rows[1]?.birthDateIso).toBeUndefined();
    expect(rows[1]?.registrationNumber).toBeUndefined();
  });

  it('refuses XML nested deeper than the reader cap as malformed', () => {
    const depth = 130;
    const xml = `<ExportedData>${'<A>'.repeat(depth)}${'</A>'.repeat(depth)}</ExportedData>`;
    const result = parseEvansXml(xml);

    expect(result.ok).toBe(false);
    expect(result.animals).toEqual([]);
    expect(result.problems[0]?.code).toBe('malformed-xml');
    expect(result.problems[0]?.message).toMatch(/deeper than 128/);
  });

  it('reports a malformed file and returns no animals', () => {
    const result = parseEvansXml(MALFORMED_FIXTURE);

    expect(result.ok).toBe(false);
    expect(result.animals).toEqual([]);
    expect(result.problems).toHaveLength(1);
    expect(result.problems[0]?.code).toBe('malformed-xml');
    expect(result.problems[0]?.message).toMatch(/not well-formed XML/i);
  });

  it('reports an unknown section and still reads the known sections', () => {
    const result = parseEvansXml(UNKNOWN_SECTION_FIXTURE);

    expect(result.ok).toBe(false);
    expect(result.animals).toHaveLength(1);
    expect(result.animals[0]?.key).toBe('10');
    const problem = result.problems.find((p) => p.code === 'unknown-section');
    expect(problem).toBeDefined();
    expect(problem?.message).toContain('Mystery');
    expect(problem?.section).toBe('Mystery');
  });

  it('reports an animal record with no CID key and skips only that record', () => {
    const result = parseEvansXml(MISSING_KEY_FIXTURE);

    expect(result.ok).toBe(false);
    expect(result.animals).toEqual([]);
    expect(result.problems).toHaveLength(1);
    expect(result.problems[0]).toMatchObject({
      code: 'missing-key',
      section: 'Animals',
      recordNumber: 1,
      field: 'CID',
    });
    expect(result.problems[0]?.message).toContain('CID');
  });

  it('reports a sire key that resolves to no animal in the file', () => {
    const result = parseEvansXml(UNRESOLVED_SIRE_FIXTURE);

    expect(result.ok).toBe(false);
    expect(result.animals).toHaveLength(1);
    expect(result.animals[0]?.sireKey).toBe('999');
    expect(result.animals[0]?.sireName).toBeUndefined();
    expect(result.problems).toHaveLength(1);
    expect(result.problems[0]).toMatchObject({
      code: 'unresolved-sire',
      section: 'Animals',
      recordNumber: 1,
      recordKey: '11',
      key: '999',
      field: 'SireKey',
    });
    expect(result.problems[0]?.message).toContain('11');
    expect(result.problems[0]?.message).toContain('999');
    expect(result.problems[0]?.message).toMatch(/SireKey/);
  });

  it('reports a dam key that resolves to no animal in the file', () => {
    const result = parseEvansXml(UNRESOLVED_DAM_FIXTURE);

    expect(result.ok).toBe(false);
    expect(result.animals).toHaveLength(1);
    expect(result.problems).toHaveLength(1);
    expect(result.problems[0]).toMatchObject({
      code: 'unresolved-dam',
      section: 'Animals',
      recordNumber: 1,
      recordKey: '12',
      key: '888',
      field: 'DamKey',
    });
    expect(result.problems[0]?.message).toContain('12');
    expect(result.problems[0]?.message).toContain('888');
    expect(result.problems[0]?.message).toMatch(/DamKey/);
  });

  it('reports a record with no ear number and no name instead of inventing one', () => {
    const result = parseEvansXml(NO_EAR_OR_NAME_FIXTURE);

    expect(result.ok).toBe(false);
    expect(result.animals).toHaveLength(1);
    expect(result.animals[0]?.key).toBe('13');
    expect(result.animals[0]?.earNumber).toBeUndefined();
    expect(result.animals[0]?.name).toBeUndefined();
    expect(result.problems).toHaveLength(1);
    expect(result.problems[0]).toMatchObject({
      code: 'missing-identity',
      section: 'Animals',
      recordNumber: 1,
      recordKey: '13',
    });
    expect(result.problems[0]?.message).toContain('13');
    expect(result.problems[0]?.message).toMatch(/ear number/i);
    expect(result.problems[0]?.message).toMatch(/name/i);
  });
});
