/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Two devices that receive the same three edits in different orders now agree
 * on the animal's final weight instead of keeping whatever their arrival order happened to favour.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * `src/engine/primitives/genericSync.ts` — `compareSameEntityGenericSyncOperations` returned
 * `a.record_rev - b.record_rev` whenever both operations carried a revision, and otherwise fell back
 * to the timestamp/counter/device order. Mixing the two keys made the relation intransitive: with
 * A(rev 5, 2026-12-05), B(rev 6, 2026-12-01) and C(no rev, 2026-12-02), A < B by revision,
 * B < C by timestamp and C < A by timestamp. `mergeDeltaOperations` applies operations in that
 * order and skips one that loses to the recorded winner, so the same operation set left weight 70 on
 * one arrival order and 60 on another — two devices diverging on the same data.
 */
import { describe, expect, it } from 'vitest';
import { createOutboxOperation, compareSameEntitySyncOperations, mergeDeltaOperations } from '../syncOutbox';
import { makeAnimal, makeEmptySnapshot } from './testFixtures';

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

describe('the same-entity operation order is a total order', () => {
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
