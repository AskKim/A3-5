import { describe, expect, it } from 'vitest';
import { buildMemorialKeepsakeDocument } from '../memorialKeepsakeDocument';
import {
  buildMemorialSummary,
  isMemorialAnimal,
  memorialLifespanText,
} from '../memorialSummary';
import { computeAnimalShowSummary } from '@askkim/pedigree-shows/showResults';
import type { Animal, ShowEvent } from '../models';
import { makeAnimal, makeShow } from './testFixtures';

const TS = '2026-01-15T12:00:00.000Z';

function showWithAward(animalId: string): ShowEvent {
  return makeShow('show-1', {
    enteredAnimalIds: [animalId],
    results: [
      {
        animalId,
        classPlacement: '1st',
        awards: ['BOB'],
        judgeName: 'Judge Ada',
        judgeNotes: '',
        legsEarned: 1,
        pointsEarned: 2,
        legCertificateNumber: '',
        eLegAttachments: [],
      },
    ],
  });
}

describe('memorialSummary lifespan', () => {
  it('uses UTC date math for birth and exit dates', () => {
    const animal = makeAnimal('mem-1', {
      status: 'Deceased',
      birthDateIso: '2020-03-10',
      deceasedDateIso: '2025-06-09',
    });
    expect(memorialLifespanText(animal)).toContain('5 years, 2 months');
    expect(memorialLifespanText(animal)).toContain('2020');
    expect(memorialLifespanText(animal)).toContain('2025');
  });

  it('shows the birth year alone when the exit date is missing', () => {
    const animal = makeAnimal('mem-2', {
      status: 'Retired',
      birthDateIso: '2019-07-04',
      deceasedDateIso: '',
    });
    const text = memorialLifespanText(animal);
    expect(text).toBe('Born 2019');
    expect(text).not.toContain('–');
  });

  it('says Dates incomplete when the birth date is missing', () => {
    const animal = makeAnimal('mem-3', {
      status: 'Deceased',
      birthDateIso: '',
      deceasedDateIso: '2025-06-09',
    });
    expect(memorialLifespanText(animal)).toBe('Dates incomplete');
  });

  it('does not guess an end date when the exit date is before the birth date', () => {
    const animal = makeAnimal('mem-4', {
      status: 'Deceased',
      birthDateIso: '2024-01-01',
      deceasedDateIso: '2023-01-01',
    });
    expect(memorialLifespanText(animal)).toBe('Born 2024');
  });
});

describe('memorialSummary status and offspring counts', () => {
  it('recognises deceased, retired and archived animals only', () => {
    expect(isMemorialAnimal(makeAnimal('a', { status: 'Deceased' }))).toBe(true);
    expect(isMemorialAnimal(makeAnimal('b', { status: 'Retired' }))).toBe(true);
    expect(isMemorialAnimal(makeAnimal('c', { status: 'Archived' }))).toBe(true);
    expect(isMemorialAnimal(makeAnimal('d', { archived: true }))).toBe(true);
    expect(isMemorialAnimal(makeAnimal('e', { status: 'Active' }))).toBe(false);
  });

  it('counts direct offspring and grand-offspring', () => {
    const root = makeAnimal('root', { status: 'Deceased', deceasedDateIso: '2025-01-01' });
    const child1 = makeAnimal('c1', { sireId: 'root', damId: 'other' });
    const child2 = makeAnimal('c2', { sireId: 'root' });
    const grand = makeAnimal('g1', { damId: 'c1' });
    const summary = buildMemorialSummary(root, [root, child1, child2, grand]);
    expect(summary.directOffspringCount).toBe(2);
    expect(summary.grandOffspringCount).toBe(1);
    expect(summary.totalDescendantsCount).toBe(3);
  });

  it('is cycle-safe when parent links loop back', () => {
    const root = makeAnimal('root', { status: 'Retired' });
    const child = makeAnimal('child', { damId: 'root', sireId: 'child' });
    const summary = buildMemorialSummary(root, [root, child]);
    expect(summary.directOffspringCount).toBe(1);
    expect(summary.grandOffspringCount).toBe(0);
  });
});

describe('memorialSummary honors and print document', () => {
  it('includes show honors only when the record has them', () => {
    const plain = makeAnimal('plain', { status: 'Retired' });
    const plainSummary = buildMemorialSummary(plain, [plain], computeAnimalShowSummary(plain));
    expect(plainSummary.honorsText).toBe('');

    const winner = makeAnimal('winner', { status: 'Retired' });
    const show = showWithAward('winner');
    const winnerSummary = buildMemorialSummary(
      winner,
      [winner],
      computeAnimalShowSummary(winner, [show])
    );
    expect(winnerSummary.honorsText).toContain('BOB');
    expect(winnerSummary.honorsText).toContain('1 leg');
  });

  it('builds a grayscale-safe keepsake with alt text on the photo', () => {
    const animal = makeAnimal('keepsake', {
      name: 'Hazel',
      status: 'Deceased',
      birthDateIso: '2020-01-01',
      deceasedDateIso: '2025-01-01',
    });
    const summary = buildMemorialSummary(animal, [animal]);
    const doc = buildMemorialKeepsakeDocument(animal, summary, {
      workspaceName: 'Meadowbrook Rabbitry',
      speciesName: 'Rabbit',
      photoDataUrl: 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNk+A8AAQUBAScY42YAAAAASUVORK5CYII=',
      printedOnIso: '2026-12-29',
    });
    expect(doc.html).toContain('Memorial Keepsake');
    expect(doc.html).toContain('Hazel');
    expect(doc.html).toContain('alt="Photo of Hazel"');
    expect(doc.html).toContain('grayscale');
    expect(doc.filename).toContain('memorial-keepsake');
  });
});
