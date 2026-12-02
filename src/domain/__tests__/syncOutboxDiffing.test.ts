/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */
import { describe, expect, it } from 'vitest';
import { makeAnimal, makeEmptySnapshot, makeSettings, makeSpeciesProfile } from './testFixtures';
import {
  bumpRecordRevision,
  compareSameEntitySyncOperations,
  createOutboxOperation,
  diffSnapshotsToSyncOperations,
  stripPhotoBlobsForSync,
} from '../syncOutbox';
import type { SyncOperation } from '../inputSanitization';

const base = (over: Partial<SyncOperation> = {}): SyncOperation => ({
  op_id: 'op-1',
  entity_type: 'animal',
  entity_uuid: 'a1',
  device_id: 'dev-a',
  timestamp: '2026-06-01T10:00:00.000Z',
  logical_counter: 1,
  field_name: 'name',
  new_value: 'Clover',
  ...over,
});

describe('sync outbox diffing', () => {
  it('creates one operation envelope with a fresh id and the given fields', () => {
    const op = createOutboxOperation({
      entityType: 'animal',
      entityUuid: 'a1',
      deviceId: 'dev-a',
      timestamp: '2026-06-01T10:00:00.000Z',
      logicalCounter: 4,
      fieldName: 'weightGrams',
      newValue: 4600,
      recordRev: 2,
    });
    expect(op.op_id).toMatch(/[0-9a-f-]{8,}/);
    expect(op).toMatchObject({
      entity_type: 'animal',
      entity_uuid: 'a1',
      device_id: 'dev-a',
      timestamp: '2026-06-01T10:00:00.000Z',
      logical_counter: 4,
      field_name: 'weightGrams',
      new_value: 4600,
      record_rev: 2,
    });
  });

  it('bumps the revision monotonically from a missing or numeric previous', () => {
    expect(bumpRecordRevision(undefined)).toBe(1);
    expect(bumpRecordRevision(null)).toBe(1);
    expect(bumpRecordRevision({ _rev: 3 })).toBe(4);
  });

  it('orders same-entity operations by counter then device id', () => {
    const a = base({ logical_counter: 2, device_id: 'dev-b' });
    const b = base({ logical_counter: 2, device_id: 'dev-a' });
    const c = base({ logical_counter: 3, device_id: 'dev-a' });
    expect([a, b, c].sort(compareSameEntitySyncOperations).map((o) => o.device_id)).toEqual(['dev-a', 'dev-b', 'dev-a']);
  });

  it('strips image blobs but keeps the photo row', () => {
    const photo = {
      id: 'p1',
      animalId: 'a1',
      dataUrl: 'data:image/jpeg;base64,AAAA',
      thumbnailDataUrl: 'data:image/jpeg;base64,BBBB',
      caption: 'front',
    } as never;
    const stripped = stripPhotoBlobsForSync(photo);
    expect(stripped).toMatchObject({ id: 'p1', animalId: 'a1', caption: 'front', dataUrl: '', thumbnailDataUrl: '' });
  });

  it('diffs field edits, creations, deletions and settings across the snapshot', () => {
    const profile = makeSpeciesProfile('Rabbit');
    const settings = makeSettings({ workspaceName: 'Willow Creek' });
    const previous = makeEmptySnapshot({
      settings,
      speciesProfiles: [profile],
      animals: [
        makeAnimal('a1', { species: 'Rabbit', name: 'Clover', weightGrams: 4500 }),
        makeAnimal('a2', { species: 'Rabbit', name: 'Copper' }),
      ],
    });
    const next = makeEmptySnapshot({
      settings: { ...settings, workspaceName: 'Willow Creek 2' },
      speciesProfiles: [profile],
      animals: [
        makeAnimal('a1', { species: 'Rabbit', name: 'Clover', weightGrams: 4600 }),
        makeAnimal('a3', { species: 'Rabbit', name: 'Pip' }),
      ],
    });
    const ops = diffSnapshotsToSyncOperations({
      previous,
      next,
      deviceId: 'dev-a',
      nextCounter: () => 9,
      timestamp: '2026-06-01T10:00:00.000Z',
    });
    expect(ops.map((o) => `${o.entity_type}:${o.entity_uuid}:${o.field_name}`).sort()).toEqual([
      'animal:a1:weightGrams',
      'animal:a2:__delete__',
      'animal:a3:__create__',
    ]);
    for (const op of ops) {
      expect(op.device_id).toBe('dev-a');
      expect(op.timestamp).toBe('2026-06-01T10:00:00.000Z');
      expect(op.logical_counter).toBe(9);
    }
    const withSettings = diffSnapshotsToSyncOperations({
      previous,
      next,
      deviceId: 'dev-a',
      nextCounter: () => 9,
      timestamp: '2026-06-01T10:00:00.000Z',
      includeSettings: true,
    });
    expect(withSettings.map((o) => `${o.entity_type}:${o.field_name}`)).toContain('settings:workspaceName');
  });

  it('reports no operations when two snapshots are equal', () => {
    const profile = makeSpeciesProfile('Rabbit');
    const settings = makeSettings({});
    const snapshot = makeEmptySnapshot({ settings, speciesProfiles: [profile], animals: [makeAnimal('a1', { species: 'Rabbit' })] });
    expect(
      diffSnapshotsToSyncOperations({ previous: snapshot, next: makeEmptySnapshot({ settings, speciesProfiles: [profile], animals: [makeAnimal('a1', { species: 'Rabbit' })] }), deviceId: 'dev-a', nextCounter: () => 1, timestamp: '2026-06-01T10:00:00.000Z' })
    ).toEqual([]);
  });
});
