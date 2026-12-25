/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * Audit #4 finding 1: an imported kid whose parent matches a sample animal by tag or name was
 * deleted in the import write and called starter data, with empty preview warnings. Every import
 * door must flag the newly sample-managed animals in the preview, by name, and the keeper's choice
 * (keep mine / keep as sample / skip) must be honoured without ever silently deleting them.
 */

import { describe, expect, it } from 'vitest';
import { zipSync, strToU8 } from 'fflate';
import { UniversalPedigreeImporter } from '../importers/csvPedigreeImporter';
import { HerdBossImporter } from '../importers/herdBossImporter';
import { getPlatformImporterById } from '../importers/registry';
import { buildPlatformImportPreviewFromOcrDrafts } from '../importers/pedigreeOcrLayoutAndPreview';
import type { PedigreeOcrSlotDraft, PedigreeOcrSlotKey } from '../importers/pedigreeOcrParser';
import { applySampleParentImportChoice } from '../importers/conflictResolver';
import { planKindlingImport } from '../importers/kindlingCsvImport';
import { purgeImportedSpeciesSamplesPure } from '../sampleDataPurge';
import { collectSampleManagedAnimalIds } from '../models';
import { makeAnimal, makeEmptySnapshot } from './testFixtures';
import { HERD_ROSTER_CSV_HEADERS } from '../csvExport';

const encode = (text: string) => new TextEncoder().encode(text);

function barnWithSampleSire() {
  return makeEmptySnapshot({
    animals: [
      makeAnimal('seed-rabbit-sire', {
        name: 'Sample Sire',
        tattoo: 'SMP-1',
        sex: 'Male',
      }),
    ],
  });
}

function flaggedNames(preview: {
  sampleParentImpact?: { animals: { name: string }[] } | null;
}) {
  return (preview.sampleParentImpact?.animals ?? []).map((a) => a.name);
}

describe('import preview flags sample-parent animals on every door', () => {
  it('CSV: kid linked to the sample sire by tag and by name is flagged, warnings non-empty', () => {
    const preview = UniversalPedigreeImporter.parse(
      [
        {
          fileName: 'herd.csv',
          bytes: encode('Name,Ear Tag,Sire\nRealKid,RK-1,SMP-1\nRealKid2,RK-2,Sample Sire\n'),
        },
      ],
      barnWithSampleSire(),
      { fallbackSpeciesName: 'Rabbit' }
    );
    expect(flaggedNames(preview)).toEqual(expect.arrayContaining(['RealKid', 'RealKid2']));
    expect(preview.warnings.join(' ')).toMatch(/sample/i);
    expect(preview.warnings.join(' ')).toContain('RealKid');
  });

  it('own herd CSV columns: same flag', () => {
    const row = HERD_ROSTER_CSV_HEADERS.map((header) =>
      header === 'Species'
        ? 'Rabbit'
        : header === 'Tattoo_ID'
          ? 'RK-1'
          : header === 'Name'
            ? 'RealKid'
            : header === 'Sire_Tattoo_ID'
              ? 'SMP-1'
              : ''
    ).join(',');
    const preview = UniversalPedigreeImporter.parse(
      [
        {
          fileName: 'herd.csv',
          bytes: encode(`${HERD_ROSTER_CSV_HEADERS.join(',')}\n${row}\n`),
        },
      ],
      barnWithSampleSire(),
      { fallbackSpeciesName: 'Rabbit' }
    );
    expect(flaggedNames(preview)).toContain('RealKid');
    expect(preview.warnings.join(' ')).toMatch(/sample/i);
  });

  it('HerdBoss: kid linked to the sample sire is flagged', () => {
    const zip = zipSync({
      'animals.csv': strToU8('Name,Ear Tag,Sire\nRealKid,RK-1,SMP-1\n'),
    });
    const preview = HerdBossImporter.parse(
      [{ fileName: 'herdboss.zip', bytes: zip }],
      barnWithSampleSire(),
      { fallbackSpeciesName: 'Rabbit' }
    );
    expect(flaggedNames(preview)).toContain('RealKid');
    expect(preview.warnings.join(' ')).toMatch(/sample/i);
  });

  it('JSON: parent in the file matching the sample by tag is flagged as the sample itself', () => {
    const tree = {
      name: 'RealKid',
      tattoo: 'RK-1',
      species: 'Rabbit',
      sire: { name: 'Imported Sire', tattoo: 'SMP-1' },
    };
    const preview = UniversalPedigreeImporter.parse(
      [{ fileName: 'tree.json', bytes: encode(JSON.stringify(tree)) }],
      barnWithSampleSire(),
      { fallbackSpeciesName: 'Rabbit' }
    );
    const flagged = preview.sampleParentImpact?.animals ?? [];
    expect(flagged.map((a) => a.name)).toEqual(
      expect.arrayContaining(['RealKid', 'Imported Sire'])
    );
    expect(flagged.find((a) => a.name === 'Imported Sire')?.matchedSampleItself).toBe(true);
    expect(preview.warnings.join(' ')).toMatch(/sample/i);
  });

  it('JSON name-only parent matching the sample name is flagged, not a silent duplicate', () => {
    const tree = {
      name: 'RealKid',
      tattoo: 'RK-1',
      species: 'Rabbit',
      sire: { name: 'Sample Sire' },
    };
    const preview = UniversalPedigreeImporter.parse(
      [{ fileName: 'tree.json', bytes: encode(JSON.stringify(tree)) }],
      barnWithSampleSire(),
      { fallbackSpeciesName: 'Rabbit' }
    );
    expect(flaggedNames(preview)).toContain('Sample Sire');
    expect(preview.warnings.join(' ')).toMatch(/sample/i);
  });

  it('Evans: parent in the file matching the sample by tag is flagged', () => {
    const xml = `<ExportedData><Header><Species>Rabbit</Species></Header><Animals>
<Record><CID>1</CID><Ear_Num>RK-1</Ear_Num><Name>RealKid</Name><Sex>Doe</Sex><SireKey>2</SireKey></Record>
<Record><CID>2</CID><Ear_Num>SMP-1</Ear_Num><Name>Imported Sire</Name><Sex>Buck</Sex></Record>
</Animals></ExportedData>`;
    const preview = getPlatformImporterById('evans-xml').parse(
      [{ fileName: 'rabbits.xml', bytes: encode(xml) }],
      barnWithSampleSire(),
      { fallbackSpeciesName: 'Rabbit' }
    );
    expect(flaggedNames(preview)).toEqual(
      expect.arrayContaining(['RealKid', 'Imported Sire'])
    );
    expect(preview.warnings.join(' ')).toMatch(/sample/i);
  });

  it('OCR: sire slot matching the sample by tag is flagged', () => {
    const draft = (
      slotKey: PedigreeOcrSlotKey,
      over: Partial<PedigreeOcrSlotDraft>
    ): PedigreeOcrSlotDraft => ({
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
    });
    const preview = buildPlatformImportPreviewFromOcrDrafts({
      slots: [
        draft('subject', { name: 'RealKid', tattoo: 'RK-1' }),
        draft('sire', { name: 'Imported Sire', tattoo: 'SMP-1', sex: 'Male' }),
      ],
      speciesName: 'Rabbit',
      sourceFileName: 'scan.jpg',
      existingSnapshot: barnWithSampleSire(),
    });
    expect(flaggedNames(preview)).toEqual(
      expect.arrayContaining(['RealKid', 'Imported Sire'])
    );
    expect(preview.warnings.join(' ')).toMatch(/sample/i);
  });

  it('no sample parent, no flag and no sample warning', () => {
    const preview = UniversalPedigreeImporter.parse(
      [{ fileName: 'herd.csv', bytes: encode('Name,Ear Tag\nPlain,PL-1\n') }],
      barnWithSampleSire(),
      { fallbackSpeciesName: 'Rabbit' }
    );
    expect(preview.sampleParentImpact ?? null).toBeNull();
    expect(preview.warnings.join(' ')).not.toMatch(/sample parent/i);
  });
});

describe("the keeper's sample-parent choice", () => {
  const existing = barnWithSampleSire().animals;
  const kid = () =>
    makeAnimal('univ-rk-1', { name: 'RealKid', tattoo: 'RK-1', sireId: 'seed-rabbit-sire' });
  const takeoverSire = () =>
    makeAnimal('seed-rabbit-sire', { name: 'Imported Sire', tattoo: 'SMP-1', sex: 'Male' });

  it('keep mine (default): sample link cleared, kid stays and is not sample-managed', () => {
    const result = applySampleParentImportChoice({
      existingAnimals: existing,
      animals: [kid()],
      breedings: [],
      choice: 'keep-mine',
    });
    expect(result.animals).toHaveLength(1);
    expect(result.animals[0].sireId).toBe('');
    const afterPurge = purgeImportedSpeciesSamplesPure(
      makeEmptySnapshot({ animals: [...existing, ...result.animals] }),
      ['Rabbit'],
      result.animals.map((a) => a.id)
    );
    expect(afterPurge.snapshot.animals.map((a) => a.id)).toEqual(['univ-rk-1']);
    expect(collectSampleManagedAnimalIds(afterPurge.snapshot.animals).size).toBe(0);
  });

  it('keep mine: a parent matching the sample itself is imported as its own record, child relinked', () => {
    const child = makeAnimal('univ-rk-1', {
      name: 'RealKid',
      tattoo: 'RK-1',
      sireId: 'seed-rabbit-sire',
    });
    const result = applySampleParentImportChoice({
      existingAnimals: existing,
      animals: [takeoverSire(), child],
      breedings: [],
      choice: 'keep-mine',
    });
    const sire = result.animals.find((a) => a.name === 'Imported Sire')!;
    expect(sire.id).not.toBe('seed-rabbit-sire');
    expect(sire.id.startsWith('seed-')).toBe(false);
    expect(result.animals.find((a) => a.name === 'RealKid')?.sireId).toBe(sire.id);
    expect(result.idRemap.get('seed-rabbit-sire')).toBe(sire.id);
  });

  it('keep as sample: link kept and the sample parent is exempt from the import purge', () => {
    const result = applySampleParentImportChoice({
      existingAnimals: existing,
      animals: [kid()],
      breedings: [],
      choice: 'keep-as-sample',
    });
    expect(result.animals[0].sireId).toBe('seed-rabbit-sire');
    expect(result.keepSampleAnimalIds.has('seed-rabbit-sire')).toBe(true);
    const afterPurge = purgeImportedSpeciesSamplesPure(
      makeEmptySnapshot({ animals: [...existing, ...result.animals] }),
      ['Rabbit'],
      result.animals.map((a) => a.id),
      [...result.keepSampleAnimalIds]
    );
    expect(afterPurge.snapshot.animals.map((a) => a.id).sort()).toEqual([
      'seed-rabbit-sire',
      'univ-rk-1',
    ]);
    expect(collectSampleManagedAnimalIds(afterPurge.snapshot.animals).has('univ-rk-1')).toBe(true);
  });

  it('skip: flagged animals are not imported and links to them are cleared', () => {
    const grandkid = makeAnimal('univ-gk-1', { name: 'GrandKid', damId: 'univ-rk-1' });
    const result = applySampleParentImportChoice({
      existingAnimals: existing,
      animals: [kid(), grandkid],
      breedings: [],
      choice: 'skip',
    });
    // GrandKid is sample-managed through RealKid, so it is flagged and skipped too.
    expect(result.animals).toHaveLength(0);
    expect(result.skippedAnimalIds.size).toBe(2);
  });
});

describe('import purge never silently deletes a pre-existing sample descendant', () => {
  it('keeps the real kid already in the barn, clears the link, and says so', () => {
    const snapshot = makeEmptySnapshot({
      animals: [
        makeAnimal('seed-rabbit-sire', { name: 'Sample Sire', tattoo: 'SMP-1', sex: 'Male' }),
        makeAnimal('barn-kid', { name: 'BarnKid', sireId: 'seed-rabbit-sire' }),
        makeAnimal('imported-own', { name: 'ImportedOwn' }),
      ],
    });
    const result = purgeImportedSpeciesSamplesPure(snapshot, ['Rabbit'], ['imported-own']);
    const ids = result.snapshot.animals.map((a) => a.id);
    expect(ids).toContain('barn-kid');
    expect(ids).not.toContain('seed-rabbit-sire');
    expect(result.snapshot.animals.find((a) => a.id === 'barn-kid')?.sireId).toBe('');
    expect(result.note).toMatch(/already here/i);
  });
});

describe('kindling plan names its sample-parent rows before anything is written', () => {
  it('exposes the sample-parent record ids so the keeper can skip just those rows', () => {
    const animals = [
      makeAnimal('seed-rabbit-sire', { name: 'Sample Sire', tattoo: 'SMP-1', sex: 'Male' }),
      makeAnimal('dam-1', { name: 'Real Dam', tattoo: 'RD-1', sex: 'Female' }),
    ];
    const csv = [
      'Dam,Sire,Bred Date,Kindling Date,Live Born',
      'Real Dam,Sample Sire,2026-01-01,2026-02-01,5',
    ].join('\n');
    const plan = planKindlingImport(csv, animals, [], {
      nowIso: '2026-03-01T00:00:00.000Z',
      newId: () => 'kindling-1',
    });
    expect(plan.records).toHaveLength(1);
    expect(plan.sampleParentRecords).toBe(1);
    expect(plan.sampleParentRecordIds).toEqual(['kindling-1']);
  });
});
