/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * The harness must drive the real merge: two devices editing the same field to different values
 * has to produce conflict entries, and an unchanged copy must produce none.
 */
import { describe, expect, it, vi } from 'vitest';
import type { WorkspaceSnapshot } from '../../../domain/models';
import {
  buildConflictHarnessPayload,
  runSyncConflictMergeHarness,
} from '../syncConflictHarness';

const snapshotOf = (count: number) =>
  ({
    animals: Array.from({ length: count }, (_, i) => ({
      id: `a${i}`,
      name: `Animal ${i}`,
      species: 'Rabbit',
      weightGrams: 4000,
    })),
    speciesProfiles: [],
    animalPhotos: [],
    cages: [],
    breedings: [],
    tasks: [],
    careLogs: [],
    shows: [],
    settings: {},
  } as unknown as WorkspaceSnapshot);

describe('sync conflict harness', () => {
  it('builds two devices editing the same field to different values', () => {
    const { existingOps, incomingOps } = buildConflictHarnessPayload(snapshotOf(5));
    expect(existingOps).toHaveLength(5);
    expect(incomingOps).toHaveLength(5);
    expect(existingOps[0].field_name).toBe(incomingOps[0].field_name);
    expect(existingOps[0].entity_uuid).toBe(incomingOps[0].entity_uuid);
    expect(existingOps[0].new_value).not.toBe(incomingOps[0].new_value);
    expect(existingOps[0].device_id).not.toBe(incomingOps[0].device_id);
  });

  it('runs the real merge and reports the conflicts it logged', async () => {
    const notify = vi.fn();
    const result = await runSyncConflictMergeHarness(snapshotOf(4), notify);
    expect(result.appliedOpCount).toBe(4);
    expect(result.conflicts).toBe(4);
    expect(result.animals).toBe(4);
    expect(notify).toHaveBeenNthCalledWith(1, expect.stringContaining('Merging 4 conflicting'));
    expect(notify).toHaveBeenLastCalledWith(expect.stringContaining('4 conflicts'));
  });
});
