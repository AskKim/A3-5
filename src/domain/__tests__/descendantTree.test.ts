import { describe, expect, it } from 'vitest';
import {
  buildDescendantPosterDocument,
  buildDescendantTree,
  type DescendantNode,
} from '@askkim/pedigree-charts/descendantTree';
import type { Animal } from '../models';

function animal(
  id: string,
  overrides: Partial<Animal> = {}
): Animal {
  return {
    id,
    tattoo: `T-${id}`,
    name: `Animal ${id}`,
    species: 'Rabbit',
    breed: 'Californian',
    variety: 'Standard',
    sex: 'Female',
    status: 'Active',
    birthDateIso: '2024-01-01',
    weightGrams: 3000,
    genotype: [],
    genotypeRaw: '',
    registrationNumber: '',
    grandChampionNumber: '',
    legsCount: 0,
    cageLocation: '',
    breederName: '',
    ownerName: '',
    sireId: '',
    damId: '',
    notes: '',
    createdAt: '2024-01-01T00:00:00.000Z',
    updatedAt: '2024-01-01T00:00:00.000Z',
    ...overrides,
  };
}

function countNodes(node: DescendantNode): number {
  return 1 + node.children.reduce((sum, child) => sum + countNodes(child), 0);
}

describe('descendantTree', () => {
  it('caps depth at the requested limit and never past four generations', () => {
    const herd = [
      animal('root'),
      animal('g1', { sireId: 'root' }),
      animal('g2', { sireId: 'g1' }),
      animal('g3', { sireId: 'g2' }),
      animal('g4', { sireId: 'g3' }),
      animal('g5', { sireId: 'g4' }),
    ];
    const two = buildDescendantTree('root', herd, { maxDepth: 2 });
    expect(two?.maxDepth).toBe(2);
    expect(two?.totals).toEqual({ children: 1, grandchildren: 1, totalDescendants: 2 });
    expect(two?.root.children[0].children[0].children).toEqual([]);
    expect(two?.root.children[0].children[0].generation).toBe(2);

    const capped = buildDescendantTree('root', herd, { maxDepth: 99 });
    expect(capped?.maxDepth).toBe(4);
    expect(capped?.totals).toEqual({ children: 1, grandchildren: 1, totalDescendants: 4 });
    expect(capped?.root.children[0].children[0].children[0].children[0].generation).toBe(4);
    expect(capped?.root.children[0].children[0].children[0].children[0].children).toEqual([]);
  });

  it('guards cycles per branch and still allows the same descendant on another branch', () => {
    const herd = [
      animal('A', { sireId: 'C' }),
      animal('B', { sireId: 'A' }),
      animal('C', { sireId: 'B' }),
    ];
    const cyclic = buildDescendantTree('A', herd);
    expect(cyclic?.cycleGuardTriggered).toBe(true);
    expect(cyclic?.totals).toEqual({ children: 1, grandchildren: 1, totalDescendants: 2 });

    const shared = [
      animal('root'),
      animal('x', { sireId: 'root' }),
      animal('y', { damId: 'root' }),
      animal('z', { sireId: 'x', damId: 'y' }),
    ];
    const branched = buildDescendantTree('root', shared);
    expect(branched?.cycleGuardTriggered).toBe(false);
    expect(branched?.totals).toEqual({ children: 2, grandchildren: 2, totalDescendants: 4 });
  });

  it('keeps archived and deceased descendants by default and filters them with active-only', () => {
    const herd = [
      animal('root'),
      animal('active', { sireId: 'root' }),
      animal('archived', { sireId: 'root', status: 'Archived', archived: true }),
      animal('deceased', { damId: 'root', status: 'Deceased' }),
      animal('active-grandchild', { sireId: 'active' }),
      animal('deceased-grandchild', { sireId: 'deceased' }),
    ];
    const all = buildDescendantTree('root', herd);
    expect(all?.totals.totalDescendants).toBe(5);
    expect(all?.root.children.map((child) => `${child.id}:${child.statusLabel}`)).toEqual([
      'active:',
      'archived:Archived',
      'deceased:Deceased',
    ]);
    expect(all?.root.children[2].children[0].statusLabel).toBe('');

    const activeOnly = buildDescendantTree('root', herd, { includeArchived: false });
    expect(activeOnly?.totals).toEqual({
      children: 1,
      grandchildren: 1,
      totalDescendants: 2,
    });
    expect(activeOnly?.root.children.map((child) => child.id)).toEqual(['active']);
  });

  it('counts multi-generation totals and stops the printed nodes at 100 with the true total', () => {
    const herd = [animal('root')];
    for (let i = 0; i < 4; i += 1) {
      herd.push(animal(`c${i}`, { sireId: 'root' }));
      for (let j = 0; j < 3; j += 1) {
        herd.push(animal(`c${i}-g${j}`, { sireId: `c${i}` }));
        for (let k = 0; k < 2; k += 1) {
          herd.push(animal(`c${i}-g${j}-u${k}`, { sireId: `c${i}-g${j}` }));
          for (let m = 0; m < 4; m += 1) {
            herd.push(
              animal(`c${i}-g${j}-u${k}-w${m}`, { sireId: `c${i}-g${j}-u${k}` })
            );
          }
        }
      }
    }
    const tree = buildDescendantTree('root', herd);
    expect(tree?.totals).toEqual({
      children: 4,
      grandchildren: 12,
      totalDescendants: 136,
    });
    expect(tree?.printedNodes).toBe(100);
    expect(tree?.truncated).toBe(true);
    expect(countNodes(tree!.root) - 1).toBe(100);

    const poster = buildDescendantPosterDocument('root', herd, {
      printedOnIso: '2026-12-28',
      workspaceName: 'Test Farm',
      speciesName: 'Rabbit',
    });
    expect(poster?.html).toContain('Showing first 100 of 136 descendants');
    expect(poster?.html).toContain('4 children · 12 grandchildren · 136 descendants');
    expect(poster?.html).toContain('<ul class="tree"><li class="node root">');
  });
});
