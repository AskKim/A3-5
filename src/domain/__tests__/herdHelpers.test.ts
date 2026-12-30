/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * Grouped herd helpers: breed spelling, binder divider tabs and species record breakdown wording.
 */

import { describe, expect, it } from 'vitest';
import type { Animal, WorkspaceSnapshot } from '../models';
import {
  countSpeciesNonTestingRecords,
  countSpeciesRecordBreakdown,
  countSpeciesTestingRecords,
} from '../models';
import { resolveHerdBreedSpelling, suggestHerdBreedForTypedVariety } from '../breedSpelling';
import { listHerdBreeds } from '../../components/herd/herdSelectors';
import {
  BINDER_DIVIDER_UNSPECIFIED,
  binderDividerInitial,
  buildBinderDividerTabsFragment,
  groupBinderDividerAnimals,
  insertBinderDividerTabs,
} from '@askkim/binder/binderDividerTabs';
import { formatSpeciesRecordBreakdown } from '../speciesRecordBreakdown';
import { makeAnimal, makeCompactSampleSnapshot } from './testFixtures';

describe('resolveHerdBreedSpelling', () => {
  it("lands a hand-typed spelling on the herd's spelling for the same breed key", () => {
    const herd = [makeAnimal('a1', { breed: 'New Zealand Red' })];
    expect(resolveHerdBreedSpelling(herd, 'new zealand red')).toBe('New Zealand Red');
    expect(resolveHerdBreedSpelling(herd, '  NEW ZEALAND RED  ')).toBe('New Zealand Red');
  });

  it('does not invent an alias between two different breed keys', () => {
    const herd = [makeAnimal('a1', { breed: 'New Zealand Red' })];
    expect(resolveHerdBreedSpelling(herd, 'New Zealand')).toBe('New Zealand');
  });

  it('keeps the record spelling it already has when editing an unchanged breed', () => {
    const herd = [
      makeAnimal('a1', { breed: 'New Zealand Red' }),
      makeAnimal('a2', { breed: 'new zealand red' }),
    ];
    expect(resolveHerdBreedSpelling(herd, 'new zealand red', 'New Zealand Red')).toBe(
      'New Zealand Red'
    );
  });

  it('keeps a new breed as typed when the herd has no match, and keeps empty empty', () => {
    const herd = [makeAnimal('a1', { breed: 'New Zealand Red' })];
    expect(resolveHerdBreedSpelling(herd, ' Rex ')).toBe('Rex');
    expect(resolveHerdBreedSpelling(herd, '   ')).toBe('');
  });

  it('groups two case spellings of one breed into one herd count', () => {
    const herd = [
      makeAnimal('a1', { breed: 'New Zealand Red' }),
      makeAnimal('a2', { breed: 'new zealand red' }),
    ];
    expect(listHerdBreeds(herd)).toEqual([{ breed: 'New Zealand Red', count: 2 }]);
  });
});

describe('suggestHerdBreedForTypedVariety', () => {
  it('names the herd breed when the typed breed starts with it plus a space', () => {
    const herd = [makeAnimal('a1', { breed: 'New Zealand' })];
    expect(suggestHerdBreedForTypedVariety(herd, 'New Zealand Red')).toBe('New Zealand');
    expect(suggestHerdBreedForTypedVariety(herd, '  new zealand white ')).toBe('New Zealand');
  });

  it('stays silent for the same breed key and for an unrelated breed', () => {
    const herd = [makeAnimal('a1', { breed: 'New Zealand' })];
    expect(suggestHerdBreedForTypedVariety(herd, 'new zealand')).toBeNull();
    expect(suggestHerdBreedForTypedVariety(herd, 'Holland Lop')).toBeNull();
    expect(suggestHerdBreedForTypedVariety(herd, '')).toBeNull();
  });

  it('picks the longest herd spelling that prefixes the typed breed', () => {
    const herd = [
      makeAnimal('a1', { breed: 'New' }),
      makeAnimal('a2', { breed: 'New Zealand' }),
      makeAnimal('a3', { breed: 'Rex' }),
    ];
    expect(suggestHerdBreedForTypedVariety(herd, 'New Zealand Red')).toBe('New Zealand');
  });
});

describe('binderDividerTabs', () => {
  function animal(id: string, overrides: Partial<Animal> = {}): Animal {
    return makeAnimal(id, overrides);
  }

  const herd = [
    animal('a1', { name: 'A', breed: 'Rex', sex: 'Female', cageLocation: 'Row B' }),
    animal('a2', { name: 'B', breed: '  ', sex: 'Male', cageLocation: '' }),
    animal('a3', { name: 'C', breed: 'New Zealand', sex: 'Unknown', cageLocation: 'Row A' }),
    animal('a4', { name: 'D', breed: 'rex', sex: 'Female', cageLocation: 'Row B' }),
    animal('a5', { name: 'E', breed: 'Flemish Giant', sex: 'Male', cageLocation: 'Row B' }),
  ];

  it('groups by breed with deterministic sorting and blank values under Unspecified last', () => {
    const groups = groupBinderDividerAnimals(herd, 'breed');
    expect(groups.map((group) => [group.label, group.count])).toEqual([
      ['Flemish Giant', 1],
      ['New Zealand', 1],
      ['Rex', 2],
      [BINDER_DIVIDER_UNSPECIFIED, 1],
    ]);
    expect(groups[3].key).toBe('unspecified');
    expect(groups[2].animals.map((item) => item.id)).toEqual(['a1', 'a4']);
    expect(groups.map((group) => group.animals.map((item) => item.id))).toContainEqual(['a2']);
  });

  it('groups by sex and cage section, using cageLocation when cageSection is absent', () => {
    expect(groupBinderDividerAnimals(herd, 'sex').map((group) => group.label)).toEqual([
      'Female',
      'Male',
      'Unknown',
    ]);
    const sections = groupBinderDividerAnimals(herd, 'cageSection');
    expect(sections.map((group) => [group.label, group.count])).toEqual([
      ['Row A', 1],
      ['Row B', 3],
      [BINDER_DIVIDER_UNSPECIFIED, 1],
    ]);
    const explicit = groupBinderDividerAnimals(
      [{ breed: 'Rex', sex: 'Female', cageSection: 'Row C', cageLocation: 'Row A' }],
      'cageSection'
    );
    expect(explicit.map((group) => group.label)).toEqual(['Row C']);
  });

  it('cleans whitespace, keeps counts, and handles empty herds', () => {
    const groups = groupBinderDividerAnimals(
      [
        { id: 'x', breed: '  New   Zealand ' },
        { id: 'y', breed: 'New Zealand' },
      ],
      'breed'
    );
    expect(groups).toHaveLength(1);
    expect(groups[0]).toMatchObject({ label: 'New Zealand', count: 2 });
    expect(groupBinderDividerAnimals([], 'breed')).toEqual([]);
    expect(buildBinderDividerTabsFragment([], 'breed')).toBe('');
  });

  it('builds escaped divider tab pages with initial badges and animal counts', () => {
    const fragment = buildBinderDividerTabsFragment(
      [
        { id: 'x', breed: '<Rex>' },
        { id: 'y', breed: '' },
      ],
      'breed'
    );
    expect(fragment).toContain('Binder Divider &middot; Breed');
    expect(fragment).toContain('&lt;Rex&gt;');
    expect(fragment).toContain('binder-divider-badge');
    expect(fragment).toContain('1 animal<');
    expect(fragment).toContain('Unspecified');
    expect(binderDividerInitial('  new zealand')).toBe('N');
    expect(binderDividerInitial('')).toBe('?');
  });

  it('inserts the divider pages at the start of the batch body', () => {
    const base = '<html><head><style></style></head><body class="batch"><section>Card</section></body></html>';
    const out = insertBinderDividerTabs(base, '<section id="tab">Tab</section>');
    expect(out.indexOf('id="tab"')).toBeLessThan(out.indexOf('<section>Card</section>'));
    expect(out).toContain('<body class="batch">');
    expect(insertBinderDividerTabs(base, '')).toBe(base);
  });
});

describe('species record breakdown wording', () => {
  function realRabbitSnapshot(): WorkspaceSnapshot {
    const base = makeCompactSampleSnapshot();
    const realDoe = {
      ...base.animals[0],
      id: 'animal-real-doe',
      name: 'Real Doe',
      tattoo: 'REAL1',
      createdAt: '2026-12-01T00:00:00.000Z',
      updatedAt: '2026-12-01T00:00:00.000Z',
    };
    const realBuck = {
      ...base.animals[1],
      id: 'animal-real-buck',
      name: 'Real Buck',
      tattoo: 'REAL2',
      createdAt: '2026-12-01T00:00:00.000Z',
      updatedAt: '2026-12-01T00:00:00.000Z',
    };
    const realBreeding = {
      ...base.breedings[0],
      id: 'breeding-real-1',
      sireId: realBuck.id,
      damId: realDoe.id,
      sireName: realBuck.name,
      damName: realDoe.name,
    };
    const realChore = {
      ...base.tasks[0],
      id: 'task-real-1',
      title: 'Fill hay feeders',
      linkedAnimalId: realDoe.id,
      linkedAnimalName: realDoe.name,
      linkedBreedingId: realBreeding.id,
    };
    return {
      ...base,
      animals: [...base.animals, realDoe, realBuck],
      breedings: [...base.breedings, realBreeding],
      tasks: [...base.tasks, realChore],
    };
  }

  it('breaks non-testing records down by kind in plain words', () => {
    const snapshot = realRabbitSnapshot();
    const breakdown = countSpeciesRecordBreakdown(snapshot, 'Rabbit', 'non-testing');

    expect(countSpeciesRecordBreakdown(snapshot, 'Rabbit', 'all').total).toBe(
      countSpeciesRecordBreakdown(snapshot, 'Rabbit', 'testing').total + breakdown.total
    );
    expect(countSpeciesRecordBreakdown(snapshot, 'Rabbit', 'testing').total).toBe(
      countSpeciesTestingRecords(snapshot, 'Rabbit')
    );
    expect(breakdown.total).toBe(countSpeciesNonTestingRecords(snapshot, 'Rabbit'));
    expect(breakdown).toMatchObject({ animals: 2, breedings: 1, chores: 1 });
    expect(formatSpeciesRecordBreakdown(breakdown, 'Rabbit')).toBe(
      '2 rabbits, 1 breeding, 1 task'
    );
  });

  it('names the sample records by kind instead of a bare number', () => {
    const breakdown = countSpeciesRecordBreakdown(makeCompactSampleSnapshot(), 'Rabbit', 'testing');
    const text = formatSpeciesRecordBreakdown(breakdown, 'Rabbit');

    expect(breakdown.animals).toBeGreaterThan(0);
    expect(text).toMatch(/\d+ rabbits?/);
    expect(text).not.toMatch(/^\d+$/);
  });

  it('says no records when the breakdown is empty', () => {
    expect(
      formatSpeciesRecordBreakdown(countSpeciesRecordBreakdown(makeCompactSampleSnapshot(), 'Rabbit', 'non-testing'), 'Rabbit')
    ).toBe('no records');
  });
});
