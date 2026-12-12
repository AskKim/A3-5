// @vitest-environment node
/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: One herd of five animals, and every count and filter asked about it, so a cull
 * that is still in the barn can never silently vanish from the numbers.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Cull count rules (`cullCounts.test.ts`).
 *
 * The herd, by the owner's rule:
 * - normal: in the herd, in breeding.
 * - soft cull, not finished: in the herd, in breeding; the Herd screen's Active tab leaves it out
 *   because the Cull tab shows it, and no animal may sit in two tabs.
 * - finished soft cull: sold and archived; leaves the herd, its record stays, and it can come back.
 * - hard cull, not finished: in the herd and in breeding until it is finished.
 * - hard cull, finished: archived, and `canRestoreToHerd` refuses it, so it never breeds again.
 * - archived (plain): out of the herd.
 */

import { describe, expect, it } from 'vitest';
import { buildFullPredefinedSampleSnapshot } from '../sampleData';
import {
  canRestoreToHerd,
  isAnimalActive,
  isAnimalArchived,
  isAnimalAvailableForBreeding,
  isAnimalInHerd,
} from '../models/helpers';
import type { Animal } from '../models';
import { countHerdFilterTabCounts } from '../../components/herd/herdSelectors';

const template = buildFullPredefinedSampleSnapshot().animals[0];

function animal(id: string, patch: Partial<Animal>): Animal {
  return {
    ...template,
    id,
    name: id,
    status: 'Active',
    archived: false,
    culled: false,
    cullKind: undefined,
    ...patch,
  };
}

const normal = animal('a-normal', {});
const softCull = animal('b-soft', { culled: true, cullKind: 'Soft' });
const soldSoftCull = animal('c-sold', {
  culled: true,
  cullKind: 'Soft',
  status: 'Sold',
  archived: true,
});
const hardCull = animal('d-hard', { culled: true, cullKind: 'Hard' });
const hardCullFinished = animal('e-hard-done', {
  culled: true,
  cullKind: 'Hard',
  status: 'Deceased',
  archived: true,
});
const plainArchived = animal('f-archived', { status: 'Archived', archived: true });

const herd = [normal, softCull, soldSoftCull, hardCull, hardCullFinished, plainArchived];

const tabCounts = (scope: 'Active' | 'Cull' | 'Archived') =>
  countHerdFilterTabCounts(herd, new Map(), scope);

describe('one herd, every count', () => {
  it('keeps a pending cull in the herd, whichever kind it is', () => {
    expect(isAnimalInHerd(normal)).toBe(true);
    expect(isAnimalInHerd(softCull)).toBe(true);
    expect(isAnimalInHerd(hardCull)).toBe(true);
    expect(isAnimalInHerd(soldSoftCull)).toBe(false);
    expect(isAnimalInHerd(hardCullFinished)).toBe(false);
    expect(isAnimalInHerd(plainArchived)).toBe(false);
  });

  it('never lets a cull flag alone take an animal out of breeding', () => {
    expect(isAnimalAvailableForBreeding(normal)).toBe(true);
    expect(isAnimalAvailableForBreeding(softCull)).toBe(true);
    expect(isAnimalAvailableForBreeding(hardCull)).toBe(true);
    expect(isAnimalAvailableForBreeding(soldSoftCull)).toBe(false);
    expect(isAnimalAvailableForBreeding(hardCullFinished)).toBe(false);
    expect(isAnimalAvailableForBreeding(plainArchived)).toBe(false);
  });

  it('splits the Herd tabs so no animal is in two of them', () => {
    expect(isAnimalActive(normal)).toBe(true);
    // The Active tab is a view: the Cull tab shows this animal, so Active must not.
    expect(isAnimalActive(softCull)).toBe(false);
    expect(isAnimalActive(hardCull)).toBe(false);
    expect(tabCounts('Active').activeCount).toBe(1);
    expect(tabCounts('Cull').cullCount).toBe(2);
    expect(tabCounts('Archived').archivedCount).toBe(3);
  });

  it('counts the three status totals over the whole herd', () => {
    const counts = tabCounts('Active');
    expect(counts.archivedCount).toBe(3);
    expect(counts.soldCount).toBe(1);
    expect(counts.deceasedCount).toBe(1);
    expect(counts.retiredCount).toBe(0);
  });

  it('lets a finished sale come back, and keeps a finished hard cull out for good', () => {
    expect(canRestoreToHerd(soldSoftCull)).toBe(true);
    expect(canRestoreToHerd(normal)).toBe(true);
    expect(canRestoreToHerd(hardCullFinished)).toBe(false);
    expect(canRestoreToHerd(hardCull)).toBe(false);
  });

  it('treats a restored sale as a live animal, not as a hard cull', () => {
    const restored: Animal = { ...soldSoftCull, archived: false, status: 'Active' };
    expect(isAnimalArchived(restored)).toBe(false);
    expect(isAnimalInHerd(restored)).toBe(true);
    expect(isAnimalAvailableForBreeding(restored)).toBe(true);
    expect(canRestoreToHerd(restored)).toBe(true);
    expect(isAnimalActive(restored)).toBe(false);
  });
});
