/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Unit tests for the Admin Quick Add generator, its qadd tagging, its parent
 * links, its no-pack text-only fallback, and the Clear row selector that must leave keeper records
 * alone.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Exercises `@domain/adminQuickAdd` without DOM or storage: count selection, deterministic seeds,
 * qadd ids and `admin-quick-add` tags, valid parent links, varied fields, no-pack batches, and the
 * safety predicate behind Clear when a real keeper animal is present.
 */

import { describe, expect, it } from 'vitest';
import {
  QUICK_ADD_COUNT_PRESETS,
  QUICK_ADD_ID_PREFIX,
  QUICK_ADD_TAG,
  buildQuickAddBatch,
  isQuickAddAnimal,
  normalizeQuickAddCount,
  resolveQuickAddCount,
  selectQuickAddRows,
  type QuickAddPhotoPack,
} from '../adminQuickAdd';
import type { Animal, AnimalPhoto, CareLog, SpeciesProfile } from '../models';
import { makeAnimal, makeEmptySnapshot, makeSpeciesProfile } from './testFixtures';

const PROFILE: SpeciesProfile = makeSpeciesProfile('Rabbit');
const TODAY = '2026-12-18';

function fakePack(): QuickAddPhotoPack {
  return {
    schema: 1,
    name: 'test-pack',
    version: 'test',
    source: 'test',
    photos: [
      {
        id: 'photo-a',
        fileName: 'photo-a.jpg',
        mimeType: 'image/jpeg',
        width: 160,
        height: 120,
        originalBytes: 1200,
        storedBytes: 1200,
        dataUrl: 'data:image/jpeg;base64,AAAA',
      },
      {
        id: 'photo-b',
        fileName: 'photo-b.jpg',
        mimeType: 'image/jpeg',
        width: 80,
        height: 80,
        originalBytes: 600,
        storedBytes: 600,
        dataUrl: 'data:image/jpeg;base64,BBBB',
      },
    ],
  };
}

function build(count: number, seed: number, extra?: Partial<Parameters<typeof buildQuickAddBatch>[0]>) {
  return buildQuickAddBatch({
    count,
    seed,
    speciesProfile: PROFILE,
    existingAnimals: [],
    todayIso: TODAY,
    ...extra,
  });
}

describe('Admin Quick Add counts', () => {
  it('offers the 10, 50 and 250 presets', () => {
    expect([...QUICK_ADD_COUNT_PRESETS]).toEqual([10, 50, 250]);
  });

  it('resolves presets and custom numbers and rejects invalid custom input', () => {
    expect(resolveQuickAddCount(10, '')).toBe(10);
    expect(resolveQuickAddCount(250, '999')).toBe(250);
    expect(resolveQuickAddCount(null, '7')).toBe(7);
    expect(resolveQuickAddCount(null, ' 500 ')).toBe(500);
    expect(resolveQuickAddCount(null, '')).toBeNull();
    expect(resolveQuickAddCount(null, '0')).toBeNull();
    expect(resolveQuickAddCount(null, '501')).toBeNull();
    expect(resolveQuickAddCount(null, 'abc')).toBeNull();
    expect(normalizeQuickAddCount(-3)).toBeNull();
  });
});

describe('Admin Quick Add generator', () => {
  it('is deterministic for one seed and different for another seed', () => {
    const first = build(12, 123456);
    const second = build(12, 123456);
    const other = build(12, 654321);

    expect(second.records).toEqual(first.records);
    expect(second.records.map((r) => r.id)).toEqual(first.records.map((r) => r.id));
    expect(other.records.map((r) => r.id)).not.toEqual(first.records.map((r) => r.id));
    expect(other.records.map((r) => r.draft.name)).not.toEqual(
      first.records.map((r) => r.draft.name)
    );
  });

  it('gives every record a qadd- id and the admin-quick-add tag', () => {
    const batch = build(50, 42);

    expect(batch.records).toHaveLength(50);
    expect(new Set(batch.records.map((r) => r.id)).size).toBe(50);
    for (const record of batch.records) {
      expect(record.id.startsWith(QUICK_ADD_ID_PREFIX)).toBe(true);
      expect(record.draft.id).toBe(record.id);
      expect(isQuickAddAnimal({ id: record.id, notes: record.draft.notes })).toBe(true);
      expect(record.draft.notes).toContain(QUICK_ADD_TAG);
      for (const log of record.careLogs) {
        expect(log.animalId).toBe(record.id);
        expect(log.notes).toContain(QUICK_ADD_TAG);
      }
      for (const photo of record.photos) {
        expect(photo.caption?.startsWith(QUICK_ADD_TAG)).toBe(true);
      }
    }
  });

  it('never looks like a keeper, sample or stress row', () => {
    const keeper = makeAnimal('keeper-1', { name: 'Clover', notes: 'my favorite doe' });
    const sample = makeAnimal('seed-rabbit-1', { name: 'Seed', notes: 'sample' });
    const stress = makeAnimal('stress-a-1', { name: 'Stress', notes: 'stress row' });
    const batch = build(20, 7, { existingAnimals: [keeper, sample, stress] });

    for (const record of batch.records) {
      expect(record.id).not.toBe(keeper.id);
      expect(record.id).not.toBe(sample.id);
      expect(record.id).not.toBe(stress.id);
      expect(record.id.startsWith('stress-')).toBe(false);
      expect(record.id.startsWith('seed-')).toBe(false);
    }
  });

  it('only links parents to older, opposite-sex animals and never to itself', () => {
    const existing: Animal[] = [
      makeAnimal('keeper-buck', {
        sex: 'Male',
        birthDateIso: '2022-01-01',
        breed: 'Rex',
        variety: 'Castor',
      }),
      makeAnimal('keeper-doe', {
        sex: 'Female',
        birthDateIso: '2022-06-01',
        breed: 'New Zealand Red',
        variety: 'Red',
      }),
    ];
    const batch = build(80, 98765, { existingAnimals: existing });
    const all = [...existing, ...batch.records.map((r) => r.draft)];
    const byId = new Map(all.map((row) => [row.id, row]));
    let linked = 0;

    for (const record of batch.records) {
      const draft = record.draft;
      for (const parentId of [draft.sireId, draft.damId]) {
        if (!parentId) continue;
        linked += 1;
        const parent = byId.get(parentId);
        expect(parent, `parent ${parentId} exists in the batch or herd`).toBeTruthy();
        expect(parentId).not.toBe(record.id);
        if (draft.sireId === parentId) expect(parent?.sex).toBe('Male');
        if (draft.damId === parentId) expect(parent?.sex).toBe('Female');
        if (draft.birthDateIso && parent?.birthDateIso) {
          expect(parent.birthDateIso < draft.birthDateIso).toBe(true);
        }
      }
    }
    expect(linked).toBeGreaterThan(0);
  });

  it('varies realistic fields including duplicates, unusual characters, empties and long text', () => {
    const batch = build(400, 20261218);

    const names = batch.records.map((r) => r.draft.name);
    const rawNames = names.join('\n');
    expect(new Set(names).size).toBeLessThan(names.length);
    expect(rawNames).toMatch(/[^\x00-\x7F]/);
    expect(names.some((name) => name.length > 60)).toBe(true);

    const drafts = batch.records.map((r) => r.draft);
    expect(new Set(drafts.map((d) => d.sex)).size).toBeGreaterThan(1);
    expect(new Set(drafts.map((d) => d.breed)).size).toBeGreaterThan(3);
    expect(new Set(drafts.map((d) => d.status)).size).toBeGreaterThan(2);
    expect(drafts.some((d) => d.birthDateIso === '')).toBe(true);
    expect(drafts.some((d) => d.weightGrams === 0)).toBe(true);
    expect(drafts.some((d) => d.tattoo === '')).toBe(true);
    expect(drafts.some((d) => d.registrationNumber === '')).toBe(true);
    expect(drafts.some((d) => d.notes.length > 400)).toBe(true);
    expect(batch.records.some((r) => r.careLogs.length > 0)).toBe(true);
    expect(batch.records.every((r) => r.draft.species === 'Rabbit')).toBe(true);
  });

  it('adds photos only when a pack is supplied and stays text-only without one', () => {
    const noPack = build(60, 111);
    expect(noPack.usedPhotoPack).toBe(false);
    expect(noPack.photoCount).toBe(0);
    expect(noPack.records.every((r) => r.photos.length === 0)).toBe(true);
    expect(noPack.records).toHaveLength(60);

    const withPack = build(60, 111, { photoPack: fakePack() });
    expect(withPack.usedPhotoPack).toBe(true);
    expect(withPack.photoCount).toBeGreaterThan(0);
    expect(withPack.photoCount).toBeLessThan(60);
    for (const record of withPack.records) {
      expect(record.photos.length).toBeLessThanOrEqual(1);
      for (const photo of record.photos) {
        expect(photo.dataUrl.startsWith('data:image/')).toBe(true);
        expect(photo.caption?.startsWith(QUICK_ADD_TAG)).toBe(true);
      }
    }
  });
});

describe('Admin Quick Add Clear selection', () => {
  it('selects only tagged qadd rows and leaves a real keeper animal, its photos and logs untouched', () => {
    const keeper = makeAnimal('keeper-1', { notes: 'My best doe, do not delete' });
    const decoy = makeAnimal('qadd-a-decoy-1', { notes: 'keeper note without the tag' });
    const generatedA = makeAnimal('qadd-a-abc-0001', {
      notes: `${QUICK_ADD_TAG} friendly`,
    });
    const generatedB = makeAnimal('qadd-a-abc-0002', {
      notes: `${QUICK_ADD_TAG}`,
    });
    const keeperPhoto = {
      id: 'photo-keeper',
      animalId: keeper.id,
      caption: `${QUICK_ADD_TAG} copied caption on keeper photo`,
    } as AnimalPhoto;
    const generatedPhoto = {
      id: 'photo-qadd',
      animalId: generatedA.id,
      caption: `${QUICK_ADD_TAG} rabbit-bright`,
    } as AnimalPhoto;
    const keeperLog = {
      id: 'log-keeper',
      animalId: keeper.id,
      notes: `${QUICK_ADD_TAG} copied note on keeper log`,
    } as CareLog;
    const generatedLog = {
      id: 'log-qadd',
      animalId: generatedB.id,
      notes: `${QUICK_ADD_TAG} routine`,
    } as CareLog;
    const snapshot = makeEmptySnapshot({
      animals: [keeper, decoy, generatedA, generatedB],
      animalPhotos: [keeperPhoto, generatedPhoto],
      careLogs: [keeperLog, generatedLog],
    });

    const rows = selectQuickAddRows(snapshot);

    expect(rows.animalIds).toEqual([generatedA.id, generatedB.id]);
    expect(rows.animalIds).not.toContain(keeper.id);
    expect(rows.animalIds).not.toContain(decoy.id);
    expect(rows.photoIds).toEqual([generatedPhoto.id]);
    expect(rows.photoIds).not.toContain(keeperPhoto.id);
    expect(rows.careLogIds).toEqual([generatedLog.id]);
    expect(rows.careLogIds).not.toContain(keeperLog.id);
    expect(isQuickAddAnimal(keeper)).toBe(false);
    expect(isQuickAddAnimal(decoy)).toBe(false);
  });

  it('returns nothing for an empty workspace or keeper-only rows', () => {
    expect(selectQuickAddRows(makeEmptySnapshot())).toEqual({
      animalIds: [],
      photoIds: [],
      careLogIds: [],
    });
    const keeper = makeAnimal('keeper-2', { notes: 'kept' });
    const rows = selectQuickAddRows(makeEmptySnapshot({ animals: [keeper] }));
    expect(rows).toEqual({ animalIds: [], photoIds: [], careLogIds: [] });
  });
});
