/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * Grouped sync helpers: diff envelope, same-entity operation order and conflict retention.
 */

import { describe, expect, it } from 'vitest';
import type { SyncConflictEntry } from '../syncOutbox';
import {
  buildDiffEnvelope,
  compareSameEntitySyncOperations,
  createOutboxOperation,
  diffEntityFieldsToOperations,
} from '../syncOutbox';
import { mergeDeltaOperations } from '../syncOutbox/merge';
import {
  DEFAULT_SYNC_CONFLICT_RETENTION_DAYS,
  planSyncConflictRetention,
} from '../syncConflictExpiry';
import { buildResolvedSyncConflict } from '../../hooks/workspaceStore/useSyncConflictDismissal';
import { makeAnimal, makeEmptySnapshot } from './testFixtures';

describe('buildDiffEnvelope', () => {
  type Row = { id: string; _rev?: number; name: string; notes: string };

  const deps = { deviceId: 'device-1', allocateNextLogicalCounter: () => 7 };

  it('carries every field the diff needs', () => {
    const previous: Row = { id: 'a1', name: 'Old', notes: '' };
    const next: Row = { id: 'a1', name: 'New', notes: '' };

    const envelope = buildDiffEnvelope(deps, 'animal', previous, next, '2026-12-02T00:00:00.000Z', 3);

    expect(envelope).toEqual({
      entityType: 'animal',
      previous,
      next,
      deviceId: 'device-1',
      nextCounter: deps.allocateNextLogicalCounter,
      timestamp: '2026-12-02T00:00:00.000Z',
      recordRev: 3,
    });
  });

  it('produces the same operations as the hand-built envelope', () => {
    const previous: Row = { id: 'a1', name: 'Old', notes: 'same' };
    const next: Row = { id: 'a1', name: 'New', notes: 'same' };
    const timestamp = '2026-12-02T00:00:00.000Z';

    const fromHelper = diffEntityFieldsToOperations(
      buildDiffEnvelope(deps, 'animal', previous, next, timestamp, 3)
    );
    const fromLiteral = diffEntityFieldsToOperations({
      entityType: 'animal',
      previous,
      next,
      deviceId: 'device-1',
      nextCounter: deps.allocateNextLogicalCounter,
      timestamp,
      recordRev: 3,
    });

    const withoutIds = (ops: typeof fromHelper) =>
      ops.map(({ op_id: _opId, ...rest }) => rest);
    expect(withoutIds(fromHelper)).toEqual(withoutIds(fromLiteral));
    expect(fromHelper).toHaveLength(1);
    expect(fromHelper[0]).toMatchObject({
      entity_type: 'animal',
      field_name: 'name',
      new_value: 'New',
    });
  });

  it('passes an undefined previous through for a create', () => {
    const next: Row = { id: 'a2', name: 'New', notes: '' };

    const envelope = buildDiffEnvelope(deps, 'animal', undefined, next, '2026-12-02T00:00:00.000Z');

    expect(envelope.previous).toBeUndefined();
    expect(envelope.recordRev).toBeUndefined();
  });
});

describe('the same-entity operation order is a total order', () => {
  const baseSnapshot = () =>
    makeEmptySnapshot({ animals: [makeAnimal('a1', { name: 'Ada', weightGrams: 10 })] });

  const operation = (
    deviceId: string,
    counter: number,
    timestamp: string,
    value: number,
    recordRev?: number
  ) =>
    createOutboxOperation({
      entityType: 'animal',
      entityUuid: 'a1',
      deviceId,
      logicalCounter: counter,
      fieldName: 'weightGrams',
      newValue: value,
      timestamp,
      recordRev,
    });

  const weightOf = (result: ReturnType<typeof mergeDeltaOperations>): number | undefined =>
    (result.nextSnapshot.animals.find((animal) => animal.id === 'a1') as
      | { weightGrams?: number }
      | undefined)?.weightGrams;

  const A = operation('d1', 1, '2026-12-05T00:00:00.000Z', 50, 5);
  const B = operation('d2', 2, '2026-12-01T00:00:00.000Z', 60, 6);
  // A bulk diff (`diffSnapshotsToSyncOperations`) carries no revision, so a delta can mix the two.
  const C = operation('d3', 3, '2026-12-02T00:00:00.000Z', 70);

  it('does not cycle when revisions and rev-less operations are mixed', () => {
    expect(compareSameEntitySyncOperations(A, B)).toBeLessThan(0);
    expect(compareSameEntitySyncOperations(B, A)).toBeGreaterThan(0);
    // The revised operation beats the rev-less one whichever way round it is asked.
    expect(compareSameEntitySyncOperations(A, C)).toBeGreaterThan(0);
    expect(compareSameEntitySyncOperations(C, A)).toBeLessThan(0);
    expect(compareSameEntitySyncOperations(B, C)).toBeGreaterThan(0);
    expect(compareSameEntitySyncOperations(C, B)).toBeLessThan(0);
  });

  it('makes two devices converge on the highest revision whatever order they receive it in', () => {
    const together = mergeDeltaOperations(baseSnapshot(), [], [A, B, C], 'dev-x');
    const inStages = mergeDeltaOperations(baseSnapshot(), [C], [A, B], 'dev-x');
    // B carries the highest revision, so it wins on both devices.
    expect(weightOf(together)).toBe(60);
    expect(weightOf(inStages)).toBe(60);
  });
});

describe('planSyncConflictRetention', () => {
  const NOW = '2026-06-01T00:00:00.000Z';

  const conflict = (over: Partial<SyncConflictEntry> = {}): SyncConflictEntry =>
    ({
      conflict_id: 'c1',
      entity_type: 'animal',
      entity_uuid: 'a1',
      entity_label: 'Doe',
      field_name: 'name',
      winning_value: 'a',
      winning_device_id: 'dev-2',
      winning_timestamp: '2026-01-01T00:00:00.000Z',
      losing_value: 'b',
      losing_device_id: 'dev-1',
      losing_timestamp: '2026-01-02T00:00:00.000Z',
      detected_at: '2026-01-03T00:00:00.000Z',
      resolved: true,
      ...over,
    }) as SyncConflictEntry;

  it('never expires an unresolved conflict, however old', () => {
    const unresolved = conflict({ conflict_id: 'open', resolved: false, detected_at: '2020-01-01T00:00:00.000Z' });
    const plan = planSyncConflictRetention([unresolved], NOW);
    expect(plan.expired).toEqual([]);
    expect(plan.kept).toEqual([unresolved]);
  });

  it('expires a resolved conflict older than the window', () => {
    const old = conflict({ conflict_id: 'old', detected_at: '2026-01-01T00:00:00.000Z' });
    const plan = planSyncConflictRetention([old], NOW);
    expect(plan.expired.map((c) => c.conflict_id)).toEqual(['old']);
    expect(plan.kept).toEqual([]);
  });

  it('keeps a recently resolved conflict', () => {
    const recent = conflict({ conflict_id: 'recent', detected_at: '2026-05-25T00:00:00.000Z' });
    const plan = planSyncConflictRetention([recent], NOW);
    expect(plan.expired).toEqual([]);
    expect(plan.kept).toHaveLength(1);
  });

  it('preserves the input order of survivors', () => {
    const a = conflict({ conflict_id: 'a', detected_at: '2026-05-30T00:00:00.000Z' });
    const b = conflict({ conflict_id: 'b', detected_at: '2026-05-29T00:00:00.000Z' });
    const plan = planSyncConflictRetention([a, b], NOW);
    expect(plan.kept.map((c) => c.conflict_id)).toEqual(['a', 'b']);
  });

  it('treats an unparseable timestamp as recent, not ancient', () => {
    const broken = conflict({ conflict_id: 'broken', detected_at: 'not-a-date' });
    const plan = planSyncConflictRetention([broken], NOW);
    expect(plan.expired).toEqual([]);
    expect(plan.kept).toHaveLength(1);
  });

  it('runs the window from when the conflict was resolved, not detected', () => {
    // Detected months ago, resolved yesterday: the decision is fresh and must survive.
    const resolvedRecently = conflict({
      conflict_id: 'recent-resolution',
      detected_at: '2025-12-01T00:00:00.000Z',
      resolved_at: '2026-05-31T00:00:00.000Z',
    });
    // Detected yesterday but resolved months ago: the decision has aged out.
    const resolvedLongAgo = conflict({
      conflict_id: 'old-resolution',
      detected_at: '2026-05-31T00:00:00.000Z',
      resolved_at: '2026-01-01T00:00:00.000Z',
    });

    const plan = planSyncConflictRetention([resolvedRecently, resolvedLongAgo], NOW);

    expect(plan.kept.map((c) => c.conflict_id)).toEqual(['recent-resolution']);
    expect(plan.expired.map((c) => c.conflict_id)).toEqual(['old-resolution']);
  });

  it('stamps the resolution time so retention has a clock to read', () => {
    const stamped = buildResolvedSyncConflict(conflict({ resolved: false }), NOW);
    expect(stamped.resolved).toBe(true);
    expect(stamped.resolved_at).toBe(NOW);
  });

  it('is a no-op for an empty log, a disabled window or a bad clock', () => {
    expect(planSyncConflictRetention([], NOW)).toEqual({ kept: [], expired: [] });
    const entry = conflict();
    expect(planSyncConflictRetention([entry], NOW, 0).expired).toEqual([]);
    expect(planSyncConflictRetention([entry], 'nonsense').expired).toEqual([]);
    expect(DEFAULT_SYNC_CONFLICT_RETENTION_DAYS).toBe(30);
  });
});
