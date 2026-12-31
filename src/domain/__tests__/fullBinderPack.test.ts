/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */
import { describe, expect, it } from 'vitest';
import {
  buildFullBinderPack,
  buildFullBinderPackCages,
  buildFullBinderPackPedigrees,
  buildFullBinderPackRows,
  buildFullBinderPackWithdrawals,
  renderFullBinderPackHtml,
} from '../fullBinderPack';
import type { CareLog } from '../models';
import { makeAnimal, makeCage, makeEmptySnapshot, makeSettings } from './testFixtures';

const TS = '2026-12-01T00:00:00.000Z';

function makeLog(
  animalId: string,
  overrides: Partial<CareLog> & Record<string, unknown> = {}
): CareLog {
  return {
    id: 'log-1',
    species: 'Rabbit',
    animalId,
    dateIso: '2026-12-20',
    type: 'Health / Vet',
    title: 'Health / Vet',
    weightGrams: 0,
    showLegEarned: false,
    notes: '',
    createdAt: TS,
    updatedAt: TS,
    ...overrides,
  };
}

describe('full herd binder pack — document build', () => {
  it('scopes the active roster to the requested species and sorts it by name, then id', () => {
    const snap = makeEmptySnapshot({
      animals: [
        makeAnimal('r-z', { name: 'Zinnia', species: 'Rabbit', cageLocation: 'R-2' }),
        makeAnimal('r-a2', { name: 'Clover', species: 'Rabbit', cageLocation: 'R-1' }),
        makeAnimal('r-a1', { name: 'Clover', species: 'Rabbit', cageLocation: 'R-2' }),
        makeAnimal('r-arch', { name: 'Old Timer', species: 'Rabbit', archived: true }),
        makeAnimal('r-sold', { name: 'Sold Doe', species: 'Rabbit', status: 'Sold' }),
        makeAnimal('g-1', { name: 'Goat One', species: 'Goat' }),
      ],
    });

    const rows = buildFullBinderPackRows({ snapshot: snap, speciesName: 'Rabbit' });

    expect(rows.map((row) => row.animalId)).toEqual(['r-a1', 'r-a2', 'r-z']);
    expect(rows[1]).toMatchObject({
      name: 'Clover',
      tattoo: 'R-A2',
      sex: 'Unknown',
      birthDateIso: '2025-01-01',
      status: 'Active',
      cage: 'R-1',
    });
  });

  it('fills empty roster cells with the recorded fallbacks, not blank text', () => {
    const animal = makeAnimal('r-sparse', {
      name: '',
      tattoo: '',
      sex: '' as never,
      birthDateIso: '',
      status: '' as never,
      cageLocation: '',
    });
    const rows = buildFullBinderPackRows({ animals: [animal] });

    expect(rows).toHaveLength(1);
    expect(rows[0]).toMatchObject({
      name: 'Unnamed animal',
      tattoo: '—',
      sex: 'Unknown',
      birthDateIso: '—',
      status: 'Active',
      cage: 'Unassigned',
    });
  });

  it('takes animals from a plain options object, a snapshot, or positional arrays', () => {
    const animal = makeAnimal('r-1', { name: 'Maple' });
    const cage = makeCage('cage-1', { label: 'R-1', species: 'Rabbit' });
    const settings = makeSettings({ workspaceName: 'Maple Farm' });

    const fromOptions = buildFullBinderPack({
      animals: [animal],
      cages: [cage],
      settings,
      printedOnIso: '2026-12-27',
    });
    const fromSnapshot = buildFullBinderPack(
      makeEmptySnapshot({ animals: [animal], cages: [cage], settings })
    );
    const fromArrays = buildFullBinderPack([animal], [cage], '2026-12-27');

    expect(fromOptions.animalCount).toBe(1);
    expect(fromOptions.roster[0].name).toBe('Maple');
    expect(fromSnapshot.animalCount).toBe(1);
    expect(fromArrays.roster[0].name).toBe('Maple');
    expect(fromArrays.cages[0].label).toBe('R-1');
    expect(fromArrays.printedOnIso).toBe('2026-12-27');
  });

  it('keeps only active, unduplicated withdrawal holds and skips cleared or archived ones', () => {
    const today = '2026-12-27';
    const animals = [
      makeAnimal('r-1', { name: 'Hazel' }),
      makeAnimal('r-2', { name: 'Bramble' }),
      makeAnimal('r-arch', { name: 'Retired', archived: true }),
    ];
    const logs = [
      makeLog('r-1', {
        id: 'active',
        medicationName: 'Ivermectin',
        dosage: '1 mL',
        administrationRoute: 'Oral',
        withdrawalClearDateIso: '2026-12-31',
      }),
      makeLog('r-1', {
        id: 'duplicate',
        medicationName: 'ivermectin',
        dosage: '1 mL',
        withdrawalClearDateIso: '2026-12-31',
      }),
      makeLog('r-1', {
        id: 'cleared',
        medicationName: 'Penicillin',
        withdrawalClearDateIso: '2026-12-26',
      }),
      makeLog('r-2', {
        id: 'today-clears',
        medicationName: 'Penicillin',
        withdrawalClearDateIso: '2026-12-27',
      }),
      makeLog('r-2', {
        id: 'deleted',
        medicationName: 'Penicillin',
        withdrawalClearDateIso: '2026-12-31',
        deletedAtIso: TS,
      }),
      makeLog('r-2', {
        id: 'archived-log',
        medicationName: 'Penicillin',
        withdrawalClearDateIso: '2026-12-31',
        archived: true,
      }),
      makeLog('r-arch', {
        id: 'archived-animal',
        medicationName: 'Penicillin',
        withdrawalClearDateIso: '2026-12-31',
      }),
      makeLog('r-2', { id: 'not-medication', title: '', notes: 'Just a note' }),
    ];

    const rows = buildFullBinderPackWithdrawals({
      animals,
      careLogs: logs,
      todayIso: today,
    });

    expect(rows.map((row) => [row.animalId, row.medication, row.clearOnIso])).toEqual([
      ['r-2', 'Penicillin', '2026-12-27'],
      ['r-1', 'Ivermectin', '2026-12-31'],
    ]);
    expect(rows[0]).toMatchObject({
      animalName: 'Bramble',
      dosage: '',
      route: '',
      daysRemaining: 0,
    });
    expect(rows[1]).toMatchObject({
      animalName: 'Hazel',
      dosage: '1 mL',
      route: 'Oral',
      daysRemaining: 4,
    });
  });

  it('uses a neutral medication label and dash date when the hold has no name or clear date', () => {
    const animal = makeAnimal('r-1', { name: 'Hazel' });
    const rows = buildFullBinderPackWithdrawals({
      animals: [animal],
      careLogs: [makeLog('r-1', { id: 'nameless', title: '', dosage: '2 mL' })],
      todayIso: '2026-12-27',
    });

    expect(rows).toHaveLength(1);
    expect(rows[0]).toMatchObject({
      medication: 'Medication',
      dosage: '2 mL',
      clearOnIso: '—',
      daysRemaining: 0,
    });
  });

  it('counts cage occupants from active animals of the species and sorts labels naturally', () => {
    const cages = [
      makeCage('c-10', { label: 'R-10', species: 'Rabbit', capacity: 4, section: 'Row B' }),
      makeCage('c-2', { label: 'R-2', species: 'Rabbit', section: '', capacity: Number.NaN, notes: 'Top row' }),
      makeCage('c-empty-label', { label: '  ', species: 'Rabbit', capacity: 1 }),
      makeCage('c-goat', { label: 'G-1', species: 'Goat', capacity: 2 }),
    ];
    const animals = [
      makeAnimal('r-1', { species: 'Rabbit', cageLocation: 'R-2' }),
      makeAnimal('r-2', { species: 'Rabbit', cageLocation: 'R-2' }),
      makeAnimal('r-arch', { species: 'Rabbit', cageLocation: 'R-2', archived: true }),
      makeAnimal('g-1', { species: 'Goat', cageLocation: 'G-1' }),
    ];

    const rows = buildFullBinderPackCages({ animals, cages, speciesName: 'Rabbit' });

    expect(rows.map((row) => row.label)).toEqual(['R-2', 'R-10', 'Unlabeled']);
    expect(rows.find((row) => row.label === 'R-2')).toMatchObject({
      section: '',
      capacity: 0,
      occupants: 2,
      notes: 'Top row',
    });
    expect(rows.find((row) => row.label === 'R-10')?.occupants).toBe(0);
  });

  it('builds three-generation pedigree text for active animals and marks missing ancestors with a dash', () => {
    const pgs = makeAnimal('pgs', { name: 'Grand Sire', species: 'Rabbit', sex: 'Male' });
    const pgd = makeAnimal('pgd', { name: 'Grand Dam', species: 'Rabbit', sex: 'Female' });
    const sire = makeAnimal('sire', {
      name: 'Sire One',
      species: 'Rabbit',
      sex: 'Male',
      sireId: 'pgs',
      damId: 'pgd',
    });
    const dam = makeAnimal('dam', { name: 'Dam One', species: 'Rabbit', sex: 'Female' });
    const kit = makeAnimal('kit', {
      name: 'Kit One',
      species: 'Rabbit',
      sireId: 'sire',
      damId: 'dam',
    });
    const archived = makeAnimal('arch', {
      name: 'Archived Kit',
      species: 'Rabbit',
      archived: true,
      sireId: 'sire',
    });
    const goat = makeAnimal('goat', { name: 'Goat Kid', species: 'Goat', sireId: 'goat-sire' });

    const rows = buildFullBinderPackPedigrees({
      animals: [kit, sire, dam, pgs, pgd, archived, goat],
      speciesName: 'Rabbit',
    });

    expect(rows.map((row) => row.animalId)).toEqual(['dam', 'pgd', 'pgs', 'kit', 'sire']);
    expect(rows.find((row) => row.animalId === 'kit')?.text).toContain(
      [
        'Subject: Kit One',
        'Sire: Sire One',
        '  Paternal grandsire: Grand Sire',
        '  Paternal granddam: Grand Dam',
        'Dam: Dam One',
        '  Maternal grandsire: —',
        '  Maternal granddam: —',
      ].join('\n')
    );
  });

  it('includes three-generation pedigrees by default and drops the section when turned off', () => {
    const animal = makeAnimal('r-1', { name: 'Maple' });

    const withPedigrees = buildFullBinderPack({
      animals: [animal],
      printedOnIso: '2026-12-27',
    });
    expect(withPedigrees.includePedigrees).toBe(true);
    expect(withPedigrees.pedigrees).toHaveLength(1);
    expect(withPedigrees.sections).toContain('3-Generation Pedigrees');
    expect(withPedigrees.tableOfContents).toEqual(withPedigrees.sections);
    expect(withPedigrees.toc).toEqual(withPedigrees.sections);
    expect(withPedigrees.html).toContain('3-Generation Pedigrees');

    const withoutPedigrees = buildFullBinderPack({
      animals: [animal],
      includePedigrees: false,
      printedOnIso: '2026-12-27',
    });
    expect(withoutPedigrees.includePedigrees).toBe(false);
    expect(withoutPedigrees.pedigrees).toEqual([]);
    expect(withoutPedigrees.sections).not.toContain('3-Generation Pedigrees');
    expect(withoutPedigrees.html).not.toContain('3-Generation Pedigrees');

    const byGenerations = buildFullBinderPack({
      animals: [animal],
      generations: 3,
      printedOnIso: '2026-12-27',
    });
    expect(byGenerations.includePedigrees).toBe(true);
  });

  it('renders every section with counts, readable date, sections, and the owner farm name', () => {
    const doc = buildFullBinderPack({
      animals: [
        makeAnimal('r-1', { name: 'Hazel', cageLocation: 'R-1' }),
        makeAnimal('r-2', { name: 'Bramble', cageLocation: 'R-1' }),
      ],
      cages: [makeCage('c-1', { label: 'R-1', species: 'Rabbit', capacity: 2, notes: 'Corner' })],
      careLogs: [
        makeLog('r-1', {
          id: 'hold',
          medicationName: 'Ivermectin',
          withdrawalClearDateIso: '2026-12-31',
        }),
      ],
      speciesName: 'Rabbit',
      farmName: 'Sunny Ridge Farm',
      printedOnIso: '2026-12-27',
    });

    expect(doc.title).toBe('Rabbit Full Herd Binder');
    expect(doc.farmName).toBe('Sunny Ridge Farm');
    expect(doc.speciesName).toBe('Rabbit');
    expect(doc.printedOnIso).toBe('2026-12-27');
    expect(doc.empty).toBe(false);
    expect(doc.animalCount).toBe(2);
    expect(doc.activeAnimalCount).toBe(2);
    expect(doc.rows).toBe(doc.roster);
    expect(doc.activeAnimals).toBe(doc.roster);
    expect(doc.animals).toBe(doc.roster);
    expect(doc.activeWithdrawals).toBe(doc.withdrawals);
    expect(doc.cageLayout).toBe(doc.cages);
    expect(doc.threeGenPedigrees).toBe(doc.pedigrees);
    expect(doc.sections).toEqual([
      'Cover Sheet',
      'Table of Contents',
      'Active Herd Roster',
      'Active Withdrawal Summary',
      'Cage Layout',
      '3-Generation Pedigrees',
    ]);
    expect(doc.html).toContain('Sunny Ridge Farm');
    expect(doc.html).toContain('Dec 27, 2026');
    expect(doc.html).toContain('2 active animals · 1 active withdrawal hold');
    expect(doc.html).toContain('R-1');
    expect(doc.html).toContain('Corner');
  });

  it('prints honest empty-state sentences when there is nothing to list', () => {
    const doc = buildFullBinderPack({
      speciesName: 'Rabbit',
      printedOnIso: '2026-12-27',
    });

    expect(doc.empty).toBe(true);
    expect(doc.animalCount).toBe(0);
    expect(doc.html).toContain('No active animals.');
    expect(doc.html).toContain('No active withdrawal holds.');
    expect(doc.html).toContain('No cages recorded.');
    expect(doc.html).toContain('0 active animals · 0 active withdrawal holds');

    const one = buildFullBinderPack({
      animals: [makeAnimal('r-1', { name: 'Hazel' })],
      printedOnIso: '2026-12-27',
    });
    expect(one.html).toContain('1 active animal · 0 active withdrawal holds');
  });

  it('escapes user text in the document and builds a slugged filename', () => {
    const animal = makeAnimal('r-1', {
      name: '<script>alert("x")</script>',
      tattoo: '<b>TAG</b>',
      cageLocation: '<img src=x onerror=alert(1)>',
    });
    const doc = buildFullBinderPack({
      animals: [animal],
      speciesName: 'Rabbit',
      farmName: 'A & B Farm',
      printedOnIso: '2026-12-27',
    });

    expect(doc.html).not.toContain('<script>alert');
    expect(doc.html).not.toContain('<b>TAG</b>');
    expect(doc.html).not.toContain('<img src=x');
    expect(doc.html).toContain('&lt;script&gt;alert');
    expect(doc.html).toContain('A &amp; B Farm');
    expect(doc.filename).toBe('a-b-farm-rabbit-full-binder-2026-12-27.htm');
  });

  it('falls back to today and default names when optional identity and date fields are blank', () => {
    const doc = buildFullBinderPack({
      speciesName: '   ',
      farmName: '   ',
      printedOnIso: 'not-a-date',
    });

    expect(doc.printedOnIso).toMatch(/^\d{4}-\d{2}-\d{2}$/);
    expect(doc.farmName).toBe('The Free Pedigree Project');
    expect(doc.speciesName).toBe('Species');
    expect(doc.filename).toBe(
      `the-free-pedigree-project-species-full-binder-${doc.printedOnIso}.htm`
    );
    expect(doc.html).toContain('The Free Pedigree Project');
  });

  it('renders escaped HTML through the standalone HTML entry point and keeps alias exports', () => {
    const animal = makeAnimal('r-1', { name: 'Maple & <b>Star</b>' });
    const html = renderFullBinderPackHtml({
      animals: [animal],
      printedOnIso: '2026-12-27',
    });

    expect(html).toContain('Maple &amp; &lt;b&gt;Star&lt;/b&gt;');
    expect(html).not.toContain('Maple & <b>Star</b>');
    expect(html).toContain('<!DOCTYPE html>');
    expect(html).toContain('Full herd binder.');
  });
});
