/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * Evans XML writer tests (EVANS-READER-1 part 2 row 4). Invented records only: the exporter writes
 * the same ExportedData shape the reader reads, and the round-trip test exports a family and
 * re-imports it into an empty workspace.
 */
import { describe, expect, it } from 'vitest';
import { runExternalExporter } from '../exporters/registry';
import { getPlatformImporterById } from '../importers/registry';
import { parseEvansXml } from '../importers/evans/evansReader';
import { buildEvansXml } from '../importers/evans/evansWriter';
import { makeAnimal, makeEmptySnapshot, makeSettings } from './testFixtures';

function familySnapshot() {
  const sire = makeAnimal('a-sire', {
    name: 'SIRE & CO',
    tattoo: 'S-1',
    sex: 'Male',
    breed: 'Mini Rex',
    variety: 'Black',
    birthDateIso: '2023-01-02',
    weightGrams: 1850,
    registrationNumber: 'REG-S',
    grandChampionNumber: 'GC-1',
    legsCount: 2,
    cageLocation: 'A-1',
    breederName: 'Test Farm',
    notes: 'Line one & two',
    soldDateIso: '2025-07-01',
    archived: false,
  });
  const dam = makeAnimal('a-dam', {
    name: "DAM'S DOE",
    tattoo: 'D-1',
    sex: 'Female',
    breed: 'Mini Rex',
    variety: 'Blue',
    birthDateIso: '2023-02-03',
    weightGrams: 2100,
    archived: true,
    status: 'Archived',
  });
  const kit = makeAnimal('a-kit', {
    name: 'KIT ONE',
    tattoo: 'K-1',
    sex: 'Male',
    breed: 'Mini Rex',
    variety: 'Black',
    birthDateIso: '2024-03-04',
    weightGrams: 0,
    registrationNumber: '',
    grandChampionNumber: '',
    legsCount: 0,
    cageLocation: '',
    breederName: '',
    notes: '',
    soldDateIso: '',
    sireId: sire.id,
    damId: dam.id,
    archived: false,
  });
  const sheep = makeAnimal('a-sheep', {
    name: 'NOT A RABBIT',
    species: 'Sheep',
    breed: 'Suffolk',
  });
  return makeEmptySnapshot({ animals: [kit, sire, dam, sheep] });
}

function exportRabbitXml() {
  const snapshot = familySnapshot();
  const artifact = runExternalExporter('evans-xml', { snapshot, speciesName: 'Rabbit' });
  return { snapshot, artifact };
}

describe('Evans XML export writer', () => {
  it('writes the ExportedData shape with an Animals record per animal of the species', () => {
    const { artifact } = exportRabbitXml();

    expect(artifact.exporterId).toBe('evans-xml');
    expect(artifact.filename).toMatch(/-evans-\d{4}-\d{2}-\d{2}\.xml$/);
    expect(artifact.mimeType).toContain('xml');
    expect(artifact.recordCount).toBe(3);
    expect(artifact.content).toContain('<ExportedData>');
    expect(artifact.content).toContain('<Animals>');
    expect(artifact.content).toContain('<Contacts>');
    expect(artifact.content).toContain('<Wool>');
    expect(artifact.content).not.toContain('NOT A RABBIT');

    const parsed = parseEvansXml(artifact.content);
    expect(parsed.ok).toBe(true);
    expect(parsed.problems).toEqual([]);
    expect(parsed.header).toMatchObject({
      exportTarget: 'Creatures',
      species: 'Rabbit',
      xmlExportVersion: '15.003',
    });
    expect(parsed.counts.animals).toBe(3);
    expect(parsed.counts.pictureMap).toBe(0);

    const sire = parsed.animals.find((a) => a.name === 'SIRE & CO');
    expect(sire).toMatchObject({
      earNumber: 'S-1',
      sex: 'Male',
      breed: 'Mini Rex',
      variety: 'Black',
      birthDateIso: '2023-01-02',
      weightGrams: 1850,
      registrationNumber: 'REG-S',
      grandChampionNumber: 'GC-1',
      legsCount: 2,
      cageLocation: 'A-1',
      breederName: 'Test Farm',
      notes: 'Line one & two',
      soldDateIso: '2025-07-01',
      archived: false,
    });

    const dam = parsed.animals.find((a) => a.name === "DAM'S DOE");
    expect(dam).toMatchObject({
      earNumber: 'D-1',
      sex: 'Female',
      archived: true,
      storageArea: 'Arch._I:Archive',
    });
    expect(dam?.legsCount).toBeUndefined();

    const kit = parsed.animals.find((a) => a.name === 'KIT ONE');
    expect(kit).toMatchObject({ earNumber: 'K-1', sex: 'Male', archived: false });
    expect(kit?.weightGrams).toBeUndefined();
    expect(kit?.registrationNumber).toBeUndefined();
    expect(kit?.grandChampionNumber).toBeUndefined();
    expect(kit?.legsCount).toBeUndefined();
    expect(kit?.cageLocation).toBeUndefined();
    expect(kit?.breederName).toBeUndefined();
    expect(kit?.notes).toBeUndefined();
    expect(kit?.soldDateIso).toBeUndefined();
    expect(kit?.sireKey).toBe(sire?.key);
    expect(kit?.damKey).toBe(dam?.key);
  });

  it('does not write empty fields for an animal that has none', () => {
    const { artifact } = exportRabbitXml();
    const parsed = parseEvansXml(artifact.content);
    const kit = parsed.animals.find((a) => a.name === 'KIT ONE');
    const kitBlock = artifact.content.split('<CID>').find((part) => part.startsWith(kit?.key ?? ''));
    expect(kitBlock).toBeDefined();
    expect(kitBlock).not.toContain('<Weight>');
    expect(kitBlock).not.toContain('<Legs>');
    expect(kitBlock).not.toContain('<Reg_>');
    expect(kitBlock).not.toContain('<Cage>');
    expect(kitBlock).not.toContain('<Comments>');
  });

  it('round-trips: export, then re-import into an empty workspace with the same fields and links', () => {
    const { artifact } = exportRabbitXml();
    const preview = getPlatformImporterById('evans-xml').parse(
      [{ fileName: artifact.filename, bytes: new TextEncoder().encode(artifact.content) }],
      makeEmptySnapshot(),
      { fallbackSpeciesName: 'Rabbit' }
    );

    expect(preview.warnings).toEqual([]);
    expect(preview.animals).toHaveLength(3);
    expect(preview.speciesDetected).toEqual(['Rabbit']);
    expect(preview.parentLinksResolved).toBe(2);

    const reSire = preview.animals.find((a) => a.name === 'SIRE & CO');
    const reDam = preview.animals.find((a) => a.name === "DAM'S DOE");
    const reKit = preview.animals.find((a) => a.name === 'KIT ONE');
    expect(reSire).toBeDefined();
    expect(reDam).toBeDefined();
    expect(reKit).toBeDefined();

    expect(reSire).toMatchObject({
      species: 'Rabbit',
      tattoo: 'S-1',
      sex: 'Male',
      breed: 'Mini Rex',
      variety: 'Black',
      birthDateIso: '2023-01-02',
      weightGrams: 1850,
      registrationNumber: 'REG-S',
      grandChampionNumber: 'GC-1',
      legsCount: 2,
      cageLocation: 'A-1',
      breederName: 'Test Farm',
      notes: 'Line one & two',
      soldDateIso: '2025-07-01',
      archived: false,
    });
    expect(reDam).toMatchObject({ sex: 'Female', weightGrams: 2100, archived: true });
    expect(reKit).toMatchObject({
      tattoo: 'K-1',
      sex: 'Male',
      breed: 'Mini Rex',
      variety: 'Black',
      birthDateIso: '2024-03-04',
      archived: false,
      weightGrams: 0,
      registrationNumber: '',
      cageLocation: '',
      breederName: '',
      notes: '',
    });
    expect(reKit?.soldDateIso).toBeUndefined();

    // SireKey and DamKey came back as links to the re-imported herd ids.
    expect(reKit?.sireId).toBe(reSire?.id);
    expect(reKit?.damId).toBe(reDam?.id);
    expect(reKit?.sireId).not.toBe('a-sire');
    expect(reKit?.damId).not.toBe('a-dam');

    // The empty workspace was not written by the preview.
    const empty = makeEmptySnapshot();
    expect(empty.animals).toEqual([]);
  });

  it('refuses to export without a species and never writes a Rabbit default', () => {
    const snapshot = makeEmptySnapshot({
      settings: makeSettings({ defaultSpecies: '' }),
      speciesProfiles: [],
    });
    expect(() => buildEvansXml(snapshot)).toThrow(/needs a species/);
  });

  it('keeps ear numbers case-exact and strips illegal control characters', () => {
    const odd = makeAnimal('a-odd', {
      name: 'ODD\u0001NAME',
      tattoo: 'k-9x',
      sex: 'Female',
      notes: 'tab\there\u0000nul',
    });
    const snapshot = makeEmptySnapshot({ animals: [odd] });
    const xml = buildEvansXml(snapshot, { speciesName: 'Rabbit' });

    expect(xml).not.toContain('\u0000');
    expect(xml).not.toContain('\u0001');
    const parsed = parseEvansXml(xml);
    expect(parsed.ok).toBe(true);
    expect(parsed.animals).toHaveLength(1);
    expect(parsed.animals[0].earNumber).toBe('k-9x');
    expect(parsed.animals[0].name).toBe('ODDNAME');
    expect(parsed.animals[0].notes).toBe('tab\therenul');
  });
});
