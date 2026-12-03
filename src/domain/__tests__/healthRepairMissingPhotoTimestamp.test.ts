/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: A photo row from an older schema or a hand-edited import can arrive without a
 * `createdAt`. The analyse pass reads only `isPrimary`, so it reports the gallery as broken, while
 * "Repair workspace" sorted on `a.createdAt.localeCompare(...)` and threw a `TypeError` on the very
 * row it exists to fix. The repair now orders such rows deterministically and still assigns exactly
 * one Cover Photo.
 *
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Regression witness for IMP-586. Both tests drive the exported `repairWorkspaceDataHealth` and
 * `analyzeWorkspaceDataHealth` on a real `WorkspaceSnapshot`; neither reaches into a private helper.
 */

import { describe, expect, it } from 'vitest';
import { analyzeWorkspaceDataHealth, repairWorkspaceDataHealth } from '../dataHealthCheck';
import type { WorkspaceSnapshot } from '../models';
import { makeAnimal, makeEmptySnapshot } from './testFixtures';

const photo = (id: string, isPrimary: boolean) =>
  ({
    id,
    species: 'Rabbit',
    animalId: 'a1',
    isPrimary,
    sortOrder: 0,
    caption: '',
    originalFileName: `${id}.png`,
    mimeType: 'image/png',
    width: 10,
    height: 10,
    originalBytes: 100,
    storedBytes: 90,
    thumbnailDataUrl: '',
    dataUrl: '',
    updatedAt: '2026-01-01T00:00:00.000Z',
  } as never);

const snapshotWith = (patch: Partial<WorkspaceSnapshot>): WorkspaceSnapshot =>
  ({ ...makeEmptySnapshot({}), ...patch }) as WorkspaceSnapshot;

describe('repairWorkspaceDataHealth tolerates a photo row with no createdAt', () => {
  it('normalises the Cover Photo instead of throwing on the missing timestamp', () => {
    const snapshot = snapshotWith({
      animals: [makeAnimal('a1', { name: 'Dam', sex: 'Female' })],
      animalPhotos: [photo('p1', true), photo('p2', true)],
    });

    expect(analyzeWorkspaceDataHealth(snapshot).issues.map((i) => i.code)).toContain(
      'PHOTO_PRIMARY_MISMATCH'
    );

    const repair = repairWorkspaceDataHealth(snapshot);
    const photos = repair.nextSnapshot.animalPhotos ?? [];
    expect(photos.filter((p) => p.isPrimary).length).toBe(1);
    expect(photos.map((p) => p.id).sort()).toEqual(['p1', 'p2']);
  });

  it('leaves no auto-repairable issue behind on a snapshot that mixes every repairable kind', () => {
    const base = makeEmptySnapshot({});
    const species = base.speciesProfiles[0];
    const snapshot = snapshotWith({
      speciesProfiles: [species, { ...species, id: `${species.id}-duplicate` }],
      animals: [
        makeAnimal('a1', { name: 'Dam', sex: 'Female' }),
        makeAnimal('a2', { name: 'Kid', damId: 'missing', weightGrams: -5, legsCount: -1 }),
        makeAnimal('a3', { name: 'Cycle A', sireId: 'a4' }),
        makeAnimal('a4', { name: 'Cycle B', sireId: 'a3' }),
      ],
      animalPhotos: [
        photo('p1', true),
        photo('p2', true),
        photo('p3', true),
      ],
      settings: { ...base.settings, defaultSpecies: 'Cow' },
    });

    const before = analyzeWorkspaceDataHealth(snapshot);
    expect(before.autoRepairableCount).toBeGreaterThan(0);

    const after = analyzeWorkspaceDataHealth(repairWorkspaceDataHealth(snapshot).nextSnapshot);
    expect(after.autoRepairableCount).toBe(0);
  });
});
