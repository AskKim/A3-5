/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * Focused test for `buildDiffEnvelope`: the seven-field envelope the outbox writes used to spell out
 * at every `diffEntityFieldsToOperations` call must carry exactly the same values, in the same
 * fields, so the emitted operations stay identical.
 */

import { describe, expect, it } from 'vitest';
import { buildDiffEnvelope, diffEntityFieldsToOperations } from '../syncOutbox';

type Row = { id: string; _rev?: number; name: string; notes: string };

const deps = { deviceId: 'device-1', allocateNextLogicalCounter: () => 7 };

describe('buildDiffEnvelope', () => {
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
