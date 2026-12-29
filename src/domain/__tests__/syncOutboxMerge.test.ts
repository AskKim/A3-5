/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */
import { describe, expect, it } from 'vitest';
import { makeAnimal, makeEmptySnapshot, makeSettings, makeSpeciesProfile } from './testFixtures';
import { mergeDeltaOperations } from '../syncOutbox/merge';
import { MAX_DELTA_OPERATIONS, type SyncOperation } from '../inputSanitization';

const profile = makeSpeciesProfile('Rabbit');
const settings = makeSettings({ workspaceName: 'Willow Creek' });

function snapshot() {
  return makeEmptySnapshot({
    settings,
    speciesProfiles: [profile],
    animals: [makeAnimal('a1', { species: 'Rabbit', name: 'Clover', weightGrams: 4500, cageLocation: 'A-1' })],
  });
}

const op = (over: Partial<SyncOperation>): SyncOperation => ({
  op_id: `op-${over.op_id ?? '1'}`,
  entity_type: 'animal',
  entity_uuid: 'a1',
  device_id: 'dev-a',
  timestamp: '2026-06-01T10:00:00.000Z',
  logical_counter: 1,
  field_name: 'weightGrams',
  new_value: 4600,
  ...over,
});

describe('sync outbox merge', () => {
  it('applies a field update and bumps the revision without touching other fields', () => {
    const result = mergeDeltaOperations(snapshot(), [], [op({ record_rev: 3 })], 'dev-a');
    expect(result.appliedOpCount).toBe(1);
    const animal = result.nextSnapshot.animals[0];
    expect(animal.weightGrams).toBe(4600);
    expect(animal.name).toBe('Clover');
    expect(animal.cageLocation).toBe('A-1');
    expect(animal._rev).toBe(3);
    expect(result.mergedOperations).toHaveLength(1);
    expect(result.newConflicts).toEqual([]);
  });

  it('creates and deletes a record through its operations', () => {
    const created = mergeDeltaOperations(
      snapshot(),
      [],
      [op({ op_id: 'c', entity_uuid: 'a2', field_name: '__create__', new_value: makeAnimal('a2', { species: 'Rabbit', name: 'Pip' }) })],
      'dev-a'
    );
    expect(created.nextSnapshot.animals.map((a) => a.id)).toEqual(['a1', 'a2']);

    const deleted = mergeDeltaOperations(
      created.nextSnapshot,
      created.mergedOperations,
      [op({ op_id: 'd', entity_uuid: 'a2', field_name: '__delete__', new_value: null, logical_counter: 5, timestamp: '2026-06-01T10:00:01.000Z' })],
      'dev-a'
    );
    expect(deleted.nextSnapshot.animals.map((a) => a.id)).toEqual(['a1']);
  });

  it('records a conflict when two devices write the same field at the same revision', () => {
    const mine = op({ op_id: 'mine', device_id: 'dev-a', record_rev: 2, logical_counter: 2 });
    const theirs = op({ op_id: 'theirs', device_id: 'dev-b', new_value: 4800, record_rev: 2, logical_counter: 2 });
    const result = mergeDeltaOperations(snapshot(), [mine], [theirs], 'dev-a');
    expect(result.newConflicts).toHaveLength(1);
    expect(result.newConflicts[0]).toMatchObject({ entity_type: 'animal', entity_uuid: 'a1', field_name: 'weightGrams' });
    expect(result.nextSnapshot.animals[0].weightGrams).toBe(4800);
  });

  it('keeps the higher record revision when a stale write arrives later', () => {
    const newer = op({ op_id: 'newer', device_id: 'dev-b', new_value: 'B-1', field_name: 'cageLocation', record_rev: 4, logical_counter: 4 });
    const older = op({ op_id: 'older', device_id: 'dev-a', new_value: 'B-2', field_name: 'cageLocation', record_rev: 1, logical_counter: 5, timestamp: '2026-06-01T10:00:02.000Z' });
    const result = mergeDeltaOperations(snapshot(), [newer], [older], 'dev-a');
    expect(result.nextSnapshot.animals[0].cageLocation).toBe('A-1');
    expect(result.mergedOperations.map((o) => o.op_id).sort()).toEqual(['newer', 'older']);
  });

  it('ignores duplicate operations it has already seen and keeps the merged list sorted', () => {
    const first = op({ op_id: 'x', record_rev: 2 });
    const result = mergeDeltaOperations(snapshot(), [first], [first], 'dev-a');
    expect(result.appliedOpCount).toBe(0);
    expect(result.mergedOperations).toHaveLength(1);
  });

  it('refuses an incoming delta above the rational operation limit', () => {
    const tooMany = Array.from({ length: MAX_DELTA_OPERATIONS + 1 }, (_, i) => op({ op_id: `bulk-${i}`, logical_counter: i + 1 }));
    expect(() => mergeDeltaOperations(snapshot(), [], tooMany, 'dev-a')).toThrow(/exceeding the rational limit/);
  });

  it('refuses an unsafe photo data URL', () => {
    const withPhoto = snapshot();
    withPhoto.animalPhotos = [
      { id: 'p1', animalId: 'a1', dataUrl: 'data:image/jpeg;base64,AAAA', thumbnailDataUrl: '', caption: 'front' } as never,
    ];
    const photos = mergeDeltaOperations(
      withPhoto,
      [op({ op_id: 'pc', entity_type: 'photo', entity_uuid: 'p1', field_name: 'caption', new_value: 'side' })],
      [op({ op_id: 'p2', entity_type: 'photo', entity_uuid: 'p1', field_name: 'dataUrl', new_value: 'javascript:alert(1)', logical_counter: 4 })],
      'dev-a'
    );
    expect(photos.nextSnapshot.animalPhotos?.[0]?.dataUrl).toBe('data:image/jpeg;base64,AAAA');
    expect(photos.nextSnapshot.animalPhotos?.[0]?.caption).toBe('front');


  });
});
