import { describe, expect, it, vi } from 'vitest';
import type { WorkspaceSnapshot } from '../../domain/models';
import type { SyncOperation } from '../../domain/syncOutbox';
import {
  deleteEntityRecord,
  saveEntityRecord,
  type EntityCrudPorts,
  type EntityDeleteSpec,
  type EntitySaveSpec,
} from '../workspaceStore/entityCrudController';

interface Widget {
  id: string;
  _rev?: number;
  createdAt: string;
  updatedAt: string;
  label: string;
}

interface WidgetDraft {
  id?: string;
  label: string;
}

const TS = '2026-02-01T00:00:00.000Z';
const widgetsOf = (snapshot: WorkspaceSnapshot | null): Widget[] | undefined =>
  (snapshot as unknown as { widgets?: Widget[] } | null)?.widgets;

function makePorts(over: Partial<EntityCrudPorts> = {}) {
  const calls: string[] = [];
  const batches: SyncOperation[][] = [];
  const ports: EntityCrudPorts = {
    snapshotRef: { current: null },
    fallbackSnapshot: () => null,
    enqueueStoreMutation: (task) => task(),
    nextEntityRev: (_entityUuid, currentRev) => (currentRev ?? 0) + 1,
    recordOutboxOps: async (ops) => {
      batches.push(ops);
      calls.push(`outbox:${ops.length}`);
    },
    reloadFromAdapter: async () => {
      calls.push('reload');
    },
    notify: (message) => calls.push(`notify:${message}`),
    reportPersistenceFailure: (action, _error, options) =>
      calls.push(`fail:${action}:${options?.partial ? 'partial' : 'full'}`),
    deviceId: 'device-1',
    allocateNextLogicalCounter: () => 11,
    nowIsoUtc: () => TS,
    generateId: () => 'generated-id',
    ...over,
  };
  return { ports, calls, batches };
}

const saveSpec = (
  persist: (row: Widget) => Promise<void>,
  over: Partial<EntitySaveSpec<Widget, WidgetDraft>> = {}
): EntitySaveSpec<Widget, WidgetDraft> => ({
  entityType: 'cage',
  readRows: widgetsOf,
  build: (draft, base) => ({ ...base, label: draft.label.trim() }),
  persist,
  describe: (row) => `Saved ${row.label}.`,
  failureLabel: (row) => `save ${row.label}`,
  ...over,
});

const deleteSpec = (
  remove: (id: string) => Promise<void>,
  over: Partial<EntityDeleteSpec<Widget>> = {}
): EntityDeleteSpec<Widget> => ({
  entityType: 'cage',
  readRows: widgetsOf,
  remove,
  message: 'Widget removed.',
  failureLabel: 'delete widget',
  ...over,
});

describe('saveEntityRecord extra paths', () => {
  it('runs a cascade before the outbox flush and appends the afterSave suffix to the toast', async () => {
    const order: string[] = [];
    const { ports, calls, batches } = makePorts({
      recordOutboxOps: async (ops) => {
        order.push(`outbox:${ops.length}`);
        batches.push(ops);
      },
    });
    const spec = saveSpec(async () => undefined, {
      cascade: async (context) => {
        order.push('cascade');
        context.ops.push({
          op_id: 'extra-op',
          entity_type: 'cage',
          entity_uuid: context.row.id,
          device_id: 'device-1',
          logical_counter: 99,
          field_name: '__extra__',
          new_value: true,
          timestamp: TS,
          record_rev: context.row._rev,
        } as SyncOperation);
      },
      afterSave: async (context) => `Linked ${context.row.label}.`,
    });

    await saveEntityRecord(ports, spec, { label: 'Barn A' });

    expect(order).toEqual(['cascade', 'outbox:2']);
    expect(batches[0]).toHaveLength(2);
    expect(calls).toContain('notify:Saved Barn A. Linked Barn A.');
  });

  it('reports a partial failure and reloads again when the outbox flush throws after the write', async () => {
    const { ports, calls } = makePorts({
      recordOutboxOps: async () => {
        throw new Error('outbox down');
      },
    });

    const row = await saveEntityRecord(ports, saveSpec(async () => undefined), { label: 'Barn B' });

    expect(row).toBeNull();
    expect(calls).toEqual(['reload', 'fail:save Barn B:partial']);
  });

  it('reports a full failure without a reload when the persist itself throws', async () => {
    const { ports, calls } = makePorts();

    const row = await saveEntityRecord(
      ports,
      saveSpec(async () => {
        throw new Error('disk locked');
      }),
      { label: 'Barn C' }
    );

    expect(row).toBeNull();
    expect(calls).toEqual(['fail:save Barn C:full']);
  });
});

describe('deleteEntityRecord extra paths', () => {
  it('runs a delete cascade with the removed target and reports a partial failure after the tombstone write', async () => {
    const target: Widget = {
      id: 'w1',
      _rev: 3,
      createdAt: TS,
      updatedAt: TS,
      label: 'Old',
    };
    const cascade = vi.fn(async () => undefined);
    const { ports, calls } = makePorts({
      snapshotRef: { current: { widgets: [target] } as unknown as WorkspaceSnapshot },
      recordOutboxOps: async () => {
        throw new Error('outbox down');
      },
    });

    await deleteEntityRecord(ports, deleteSpec(async () => undefined, { cascade }), 'w1');

    expect(cascade).toHaveBeenCalledWith(
      expect.objectContaining({ target, timestamp: TS })
    );
    expect(calls).toEqual(['reload', 'fail:delete widget:partial']);
  });

  it('stays silent on success when the spec has no message', async () => {
    const { ports, calls } = makePorts();
    const spec = deleteSpec(async () => undefined);
    delete spec.message;

    await deleteEntityRecord(ports, spec, 'w1');

    expect(calls).toEqual(['outbox:1', 'reload']);
  });
});
