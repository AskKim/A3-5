import { describe, expect, it } from 'vitest';
import {
  BINDER_DIVIDER_UNSPECIFIED,
  binderDividerInitial,
  buildBinderDividerTabsFragment,
  groupBinderDividerAnimals,
  insertBinderDividerTabs,
} from '../binderDividerTabs';
import type { Animal } from '../models';
import { makeAnimal } from './testFixtures';

function animal(id: string, overrides: Partial<Animal> = {}): Animal {
  return makeAnimal(id, overrides);
}

describe('binderDividerTabs', () => {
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
