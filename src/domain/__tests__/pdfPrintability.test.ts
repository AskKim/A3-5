/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * Which fields a pedigree or certificate would lose before the file is made: the field, the value
 * and the characters. A Cyrillic or Japanese name is reported as unprintable, a Polish `Ł` as a
 * folded mark, and names WinAnsi prints (é, ñ, ’, —) are not reported at all.
 */

import { describe, expect, it } from 'vitest';
import {
  collectCertificatePrintIssues,
  collectPedigreePrintIssues,
  collectPetBirthCertificatePrintIssues,
  describePdfPrintCharacters,
  describePdfPrintLoss,
} from '../pdfPrintability';
import { makeAnimal, makeSettings } from './testFixtures';
import type { BreedingRecord } from '../models';

const settings = makeSettings({ workspaceName: 'Oak Ridge', breederName: 'Les Trois Collines' });

function pedigree(subjectName: string, sireName: string, damName: string, gen2Name?: string) {
  const subject = makeAnimal('sub', { name: subjectName, tattoo: 'OR-1', sireId: 'sire', damId: 'dam' });
  const sire = makeAnimal('sire', { name: sireName, tattoo: 'S-1' });
  const dam = makeAnimal('dam', { name: damName, tattoo: 'D-1', sireId: gen2Name ? 'g2' : '' });
  const gen2 = gen2Name ? makeAnimal('g2', { name: gen2Name, tattoo: 'G2-1' }) : null;
  return {
    subject,
    allAnimals: [subject, sire, dam, ...(gen2 ? [gen2] : [])],
  };
}

describe('collectPetBirthCertificatePrintIssues', () => {
  it('reports the parents, the adopter and the note, and stays quiet on accented Latin', () => {
    const kit = makeAnimal('bc-kit', { name: 'Élodie d’Orléans', tattoo: 'BC-1', breed: 'Mini Rex' });
    const sire = makeAnimal('bc-sire', { name: 'Иван Петров' });

    const issues = collectPetBirthCertificatePrintIssues({
      animal: kit,
      sire,
      speciesName: 'Rabbit',
      companionFamilyName: 'Ольга',
      keepsakeMessage: 'Ładny rok',
    });

    expect(issues).toHaveLength(3);
    expect(issues[0]).toMatchObject({ field: 'Sire name', value: 'Иван Петров', kind: 'unsupported' });
    expect(issues[1]).toMatchObject({ field: 'Companion family name', value: 'Ольга', kind: 'unsupported' });
    expect(issues[2]).toMatchObject({ field: 'Keepsake message', value: 'Ładny rok', kind: 'folded' });
  });

  it('has nothing to say about a plain certificate', () => {
    const kit = makeAnimal('bc-kit', { name: 'Willow', tattoo: 'BC-2' });
    expect(
      collectPetBirthCertificatePrintIssues({
        animal: kit,
        speciesName: 'Rabbit',
        companionFamilyName: 'Kim Nowak',
        keepsakeMessage: 'Enjoy the years together.',
      })
    ).toEqual([]);
  });
});

describe('collectPedigreePrintIssues', () => {
  it('reports a Cyrillic ancestor with its field, value and characters', () => {
    const tree = pedigree('Willow', 'Иван Петров', 'Clover', '太郎');
    const issues = collectPedigreePrintIssues({ ...tree, generations: 2, ...settings });

    expect(issues).toHaveLength(2);
    expect(issues[0]).toMatchObject({ field: 'Ancestor name (Gen 1)', value: 'Иван Петров', kind: 'unsupported' });
    expect(issues[0].characters).toContain('И');
    expect(issues[0].characters).toContain('П');
    expect(issues[0].characters).not.toContain(' ');
    expect(issues[1]).toMatchObject({ field: 'Ancestor name (Gen 2)', kind: 'unsupported' });
    expect(issues[1].value).toBe('太郎');
  });

  it('reports a folded Polish letter as a lost mark, not as an unprintable character', () => {
    const tree = pedigree('Willow', 'Łukasz Żółć', 'Clover');
    const issues = collectPedigreePrintIssues({ ...tree, generations: 1, ...settings });

    expect(issues).toHaveLength(1);
    expect(issues[0]).toMatchObject({ field: 'Ancestor name (Gen 1)', value: 'Łukasz Żółć', kind: 'folded' });
    expect(issues[0].characters).toEqual(['Ł', 'Ż', 'ł', 'ć']);
  });

  it('stays quiet for accented Latin names and for ancestors past the printed depth', () => {
    const tree = pedigree('Élodie d’Orléans', 'Sébastien O’Cuivré — 2', 'Ålborg Øyvind', '太郎');
    expect(collectPedigreePrintIssues({ ...tree, generations: 1, ...settings })).toEqual([]);
  });

  it('names the subject and the page frame too, not just ancestors', () => {
    const subject = makeAnimal('sub', { name: 'Иван', tattoo: 'OR-1' });
    const issues = collectPedigreePrintIssues({
      subject,
      allAnimals: [subject],
      generations: 3,
      workspaceName: 'Ферма',
      breederName: 'Ünïcode Trim',
    });
    expect(issues.map((issue) => issue.field)).toEqual(['Subject name', 'Workspace name']);
  });
});

describe('collectCertificatePrintIssues', () => {
  const breeding = {
    id: 'b-1',
    species: 'Rabbit',
    sireId: 'sire',
    damId: 'dam',
    sireName: 'Иван Петров',
    damName: 'Élodie d’Orléans',
    bredDateIso: '2026-09-01',
    status: 'Born',
    notes: '',
  } as unknown as BreedingRecord;

  it('reports the sire name the certificate would print as question marks', () => {
    const sire = makeAnimal('sire', { name: 'Иван Петров' });
    const dam = makeAnimal('dam', { name: 'Élodie d’Orléans' });
    const issues = collectCertificatePrintIssues({
      breeding,
      sire,
      dam,
      workspaceName: settings.workspaceName,
      breederName: settings.breederName,
    });

    expect(issues).toHaveLength(1);
    expect(issues[0].field).toBe('Sire (buck) name');
    expect(issues[0].value).toBe('Иван Петров');
  });

  it('falls back to the breeding record name when the animal is gone', () => {
    const issues = collectCertificatePrintIssues({ breeding, workspaceName: 'Oak Ridge' });
    expect(issues.map((issue) => issue.value)).toEqual(['Иван Петров']);
  });

  it('describes the loss in plain words', () => {
    expect(describePdfPrintCharacters(['И', 'в'])).toBe('“И”, “в”');
    expect(describePdfPrintLoss('unsupported')).toContain('prints as “?”');
    expect(describePdfPrintLoss('folded')).toContain('accent mark');
  });
});
