/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 * Batch 7 importer fixes: Helium 5.2-5.9, print-title escape, same-name CSV fold,
 * pedigree sanity/preview honesty, kindling validation.
 */
import { describe, expect, it } from 'vitest';
import { inspectSnapshotBeforeRestorePure } from '../archiveInspector';
import { buildBreedingTickSheetPrintHtml } from '../breedingTickSheetPrint';
import { resolveCsvColumnAssignments } from '../importers/csvColumnMapper';
import {
  findPreexistingAnimalMatch,
  resolveAnimalsWithConflictChoices,
} from '../importers/conflictResolver';
import { parseEvansXml } from '../importers/evans/evansReader';
import { HerdBossImporter } from '../importers/herdBossImporter';
import { planKindlingImport } from '../importers/kindlingCsvImport';
import { parsePedigreeOcrResult } from '../importers/pedigreeOcrLayoutAndPreview';
import { UniversalPedigreeImporter } from '../importers/universalPedigreeImporter';
import { buildStockSheetPrintHtml } from '../stockSheetPrint';
import { buildTaskListPrintHtml } from '../taskListPrint';
import { buildTasksScreenPrintHtml } from '../tasksScreenPrint';
import { makeAnimal, makeEmptySnapshot } from './testFixtures';

const enc = (s: string) => new TextEncoder().encode(s);
const csvPreview = (csv: string, name = 'herd.csv') =>
  UniversalPedigreeImporter.parse([{ fileName: name, bytes: enc(csv) }], makeEmptySnapshot(), {
    fallbackSpeciesName: 'Rabbit',
  });
const hbPreview = (csv: string, name = 'animals.csv') =>
  HerdBossImporter.parse([{ fileName: name, bytes: enc(csv) }], makeEmptySnapshot(), {
    fallbackSpeciesName: 'Rabbit',
  });

describe('batch7 print titles', () => {
  it('escapes species/workspace in all four print sheets', () => {
    const evil = '</title><script>alert(1)</script>';
    const docs = [
      buildTasksScreenPrintHtml({ tasks: [], speciesName: evil, workspaceName: evil }),
      buildStockSheetPrintHtml({ animals: [], speciesName: evil, workspaceName: evil } as never),
      buildTaskListPrintHtml({ tasks: [], speciesName: evil, workspaceName: evil } as never),
      buildBreedingTickSheetPrintHtml({ breedings: [], animals: [], speciesName: evil, workspaceName: evil } as never),
    ];
    for (const d of docs) {
      expect(d.html).not.toContain('<script>alert(1)</script>');
      expect(d.html).toContain('&lt;script&gt;');
    }
  });
});

describe('batch7 evans 5.2', () => {
  it('prototype entity, duplicate CID/field, invalid values are reported not guessed', () => {
    const xml = `<ExportedData><Header><Species>Rabbit</Species></Header><Animals>
      <Record><CID>1</CID><Name>First &constructor; Doe</Name><Name>Second</Name><Ear_Num>E1</Ear_Num><Sex>Martian</Sex><DOB>not-a-date</DOB><Weight>999999999999</Weight><Legs>999999</Legs><SireKey>1</SireKey><DamKey>1</DamKey></Record>
      <Record><CID>1</CID><Name>Copy</Name><Ear_Num>E2</Ear_Num></Record>
      </Animals></ExportedData>`;
    const r = parseEvansXml(xml);
    expect(r.animals[0].name).not.toContain('function');
    expect(r.animals[0].weightGrams).toBeUndefined();
    expect(r.animals[0].legsCount).toBeUndefined();
    const msgs = r.problems.map((p) => p.message).join(' ');
    expect(msgs).toMatch(/duplicate/i);
    expect(msgs).toMatch(/Sex|sex/);
    expect(msgs).toMatch(/DOB|birth/i);
    expect(msgs).toMatch(/same animal|sire and dam/i);
  });
});

describe('batch7 ocr 5.3', () => {
  it('caps word boxes and drops non-finite coordinates without throwing', () => {
    const words = Array.from({ length: 30000 }, (_, i) => ({
      text: `W${i}`, x0: i % 900, y0: i % 700, x1: (i % 900) + 10, y1: (i % 700) + 10, confidence: 90,
    }));
    words.push({ text: 'Inf', x0: Infinity, y0: 0, x1: Infinity, y1: 10, confidence: Infinity });
    const r = parsePedigreeOcrResult({ sourceFileName: 'p.jpg', rawText: '', words, imageWidth: 1000, imageHeight: 800 });
    expect(r.warnings.join(' ')).toMatch(/word|too many|first/i);
    expect(r.slots.every((s) => Number.isFinite(s.confidence))).toBe(true);
  });
});

describe('batch7 kindling 5.4', () => {
  const animals = [
    makeAnimal('s1', { name: 'Buck', sex: 'Male' }),
    makeAnimal('d1', { name: 'Doe', sex: 'Female' }),
    makeAnimal('d2', { name: 'Doe', sex: 'Female', tattoo: 'D2' }),
  ];
  const plan = (row: string) =>
    planKindlingImport(
      `species,sire,dam,bred_date,due_date,kindled_date,status,live_born,stillborn,fostered,weaned,notes\n${row}`,
      animals, [], { nowIso: '2026-01-01T00:00:00.000Z', newId: () => 'x1' }
    );
  it('refuses Infinity/negative counts, bad dates, unknown status, sire=dam, ambiguous dam', () => {
    expect(plan('Rabbit,Buck,Doe,2025-01-01,,2025-02-01,Born,1e999,0,0,0,').records).toHaveLength(0);
    expect(plan('Rabbit,Buck,Doe,not-a-date,,,Whatever,seven,-5,999999999,0,').records).toHaveLength(0);
    expect(plan('Rabbit,Buck,Buck,2025-01-01,,,Bred,0,0,0,0,').records).toHaveLength(0);
    const amb = plan('Rabbit,Buck,Doe,2025-01-01,,,Bred,0,0,0,0,');
    expect(amb.records).toHaveLength(0);
    expect(amb.skipped[0].reason).toMatch(/more than one|ambiguous/i);
  });
  it('normalizes slash dates and Kindled status, stray inch quote does not merge rows', () => {
    const p = planKindlingImport(
      'species,sire,dam,bred_date,due_date,kindled_date,status,live_born,stillborn,fostered,weaned,notes\nRabbit,Buck,D2,01/02/2025,,02/03/2025,Kindled,6,1,0,0,5" pipe\nRabbit,Buck,D2,2025-03-01,,,Bred,0,0,0,0,',
      animals, [], { nowIso: '2026-01-01T00:00:00.000Z', newId: () => Math.random().toString() }
    );
    expect(p.records).toHaveLength(2);
    expect(p.records[0].bredDateIso).toBe('2025-01-02');
    expect(p.records[0].status).toBe('Born');
  });
});

describe('batch7 herdboss 5.5', () => {
  it('duplicate ID keeps both, warning names both; shared tag warned, parent ref not synthesized', () => {
    const csv = [
      'ID,Species,Name,Tag,Sex,Sire',
      '7,Rabbit,First,HB-1,Doe,',
      '7,Rabbit,Second,HB-2,Doe,',
      '8,Rabbit,Third,HB-1,Buck,',
      '9,Rabbit,Kid,K1,Doe,HB-1',
    ].join('\n');
    const p = hbPreview(csv);
    const names = p.animals.map((a) => a.name);
    expect(names).toContain('First');
    expect(names).toContain('Second');
    expect(p.warnings.join(' ')).toMatch(/First/);
    expect(p.warnings.join(' ')).toMatch(/HB-1/);
    const kid = p.animals.find((a) => a.name === 'Kid');
    expect(kid?.sireId || '').toBe('');
    expect(names.filter((n) => n === 'HB-1')).toHaveLength(0);
  });
  it('secondary breeding counts/sire=dam and unknown weight animal are refused/warned', () => {
    const animalsCsv = 'ID,Species,Name,Tag,Sex\n1,Rabbit,Doe,D1,Doe\n2,Rabbit,Buck,B1,Buck';
    const breedingsCsv = 'Species,Sire,Dam,Bred_Date,Live_Count,Stillborn\nRabbit,B1,B1,2025-01-01,1e999,-3';
    const weightsCsv = 'Species,Animal,Date,Weight\nRabbit,NOPE,2025-01-01,9\nRabbit,D1,not-a-date,9';
    const p = HerdBossImporter.parse(
      [
        { fileName: 'animals.csv', bytes: enc(animalsCsv) },
        { fileName: 'breedings.csv', bytes: enc(breedingsCsv) },
        { fileName: 'weights.csv', bytes: enc(weightsCsv) },
      ],
      makeEmptySnapshot(), { fallbackSpeciesName: 'Rabbit' }
    );
    expect(p.breedings.every((b) => Number.isFinite(b.liveCount) && b.liveCount >= 0 && b.sireId !== b.damId)).toBe(true);
    expect(p.warnings.join(' ')).toMatch(/weight/i);
  });
});

describe('batch7 csv mapper 5.7 + csv importer 5.8 + same-name fold', () => {
  it('prototype headers are unmapped, not inherited functions', () => {
    const r = resolveCsvColumnAssignments(['constructor', 'toString', 'Name'], [{ Name: 'A' }], {});
    expect(r.columns[0].assignedField).toBe('');
    expect(r.columns[1].assignedField).toBe('');
    expect(r.columns[0].rebuiltByApp).toBeUndefined();
  });
  it('same name different tags keeps both; legs Infinity refused; sanity links cleared+warned', () => {
    const csv = [
      'Name,Tattoo,Sex,Birth Date,Legs,Sire,Dam',
      'Twin,T1,Female,2024-01-01,1e999,T2,T2',
      'Twin,T2,Male,2024-01-01,3,,',
      'CycleA,CA,Male,2099-01-01,0,CB,CB',
      'CycleB,CB,Female,2024-01-01,0,CA,CA',
    ].join('\n');
    const p = csvPreview(csv);
    expect(p.animals.filter((a) => a.name === 'Twin')).toHaveLength(2);
    expect(p.animals.every((a) => Number.isFinite(a.legsCount))).toBe(true);
    const a = p.animals.find((x) => x.name === 'CycleA')!;
    const b = p.animals.find((x) => x.name === 'CycleB')!;
    expect(a.sireId === b.id && b.sireId === a.id).toBe(false);
    expect(p.animals.every((x) => !x.sireId || x.sireId !== x.damId)).toBe(true);
    expect(p.warnings.join(' ')).toMatch(/cycle|same animal|future/i);
    const actualLinks = p.animals.reduce((n, x) => n + (x.sireId ? 1 : 0) + (x.damId ? 1 : 0), 0);
    expect(p.parentLinksResolved).toBe(actualLinks);
  });
  it('JSON string parents and depth truncation are warned, not silent', () => {
    const deep: Record<string, unknown> = { name: 'L0', tattoo: 'L0' };
    let cur = deep;
    for (let i = 1; i < 14; i++) { const n = { name: `L${i}`, tattoo: `L${i}` }; cur.sire = n; cur = n; }
    const p = csvPreview(JSON.stringify([{ name: 'Kid', tattoo: 'K1', sire: 'SMP-1' }, deep]), 'tree.json');
    expect(p.warnings.join(' ')).toMatch(/sire|parent/i);
    expect(p.warnings.join(' ')).toMatch(/deep|generation|truncat/i);
  });
});

describe('batch7 conflict resolver 5.9', () => {
  it('ambiguous tag does not pick first; archived default keeps archived', () => {
    const existing = [
      makeAnimal('a1', { name: 'One', tattoo: 'DUP' }),
      makeAnimal('a2', { name: 'Two', tattoo: 'DUP' }),
    ];
    expect(findPreexistingAnimalMatch(existing, {
      species: 'Rabbit', candidateDeterministicId: 'zz', tattoo: 'DUP', name: 'Other',
    })).toBeNull();
    const snap = makeEmptySnapshot({ animals: [makeAnimal('a1', { archived: true, status: 'Archived' })] });
    const inc = makeAnimal('a1', { archived: false, status: 'Active' });
    const [resolved] = resolveAnimalsWithConflictChoices([inc], snap, {});
    expect(resolved.archived).toBe(true);
  });
});

describe('batch7 preview honesty', () => {
  it('counts unique installable animals and matched replace/keep', () => {
    const current = makeEmptySnapshot({ animals: [
      makeAnimal('m1', { updatedAt: '2025-06-01T00:00:00.000Z' }),
      makeAnimal('m2', { updatedAt: '2025-01-01T00:00:00.000Z' }),
    ] });
    const incoming = makeEmptySnapshot({ animals: [
      makeAnimal('m1', { updatedAt: '2025-01-01T00:00:00.000Z' }),
      makeAnimal('m2', { updatedAt: '2025-06-01T00:00:00.000Z' }),
      makeAnimal('new1'),
      makeAnimal('new1'),
      makeAnimal('blank', { name: '', tattoo: '' }),
    ] });
    const i = inspectSnapshotBeforeRestorePure(incoming, current);
    expect(i.animalCount).toBe(3);
    expect(i.mergeImpact?.newAnimalsToAdd).toBe(1);
    expect(i.mergeImpact?.existingAnimalsMatched).toBe(2);
    expect(i.mergeImpact?.matchedAnimalsToReplace).toBe(1);
    expect(i.mergeImpact?.matchedAnimalsKept).toBe(1);
    expect((i.fileWarnings ?? []).join(' ')).toMatch(/duplicate|name or a tattoo/i);
  });
});
