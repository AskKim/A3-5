import { describe, expect, it, vi } from 'vitest';
import type { WorkspaceSnapshot } from '../../domain/models';
import {
  deleteEntityRecord,
  saveEntityRecord,
  type EntityCrudPorts,
  type EntityDeleteSpec,
  type EntitySaveSpec,
} from '../workspaceStore/entityCrudController';

interface Row {
  id: string;
  _rev?: number;
  createdAt: string;
  updatedAt: string;
  label: string;
}

const TS = '2026-02-01T00:00:00.000Z';
const rowsOf = (snapshot: WorkspaceSnapshot | null): Row[] | undefined =>
  (snapshot as unknown as { rows?: Row[] } | null)?.rows;

function makePorts(over: Partial<EntityCrudPorts> = {}) {
  const calls: string[] = [];
  const ports: EntityCrudPorts = {
    snapshotRef: { current: null },
    fallbackSnapshot: () => null,
    enqueueStoreMutation: async (task) => task(),
    nextEntityRev: (_id, rev) => (rev ?? 0) + 1,
    recordOutboxOps: async () => {},
    reloadFromAdapter: async () => {},
    notify: vi.fn(),
    reportPersistenceFailure: (action, _err, options) =>
      calls.push(options?.partial ? `partial:${action}` : `fail:${action}`),
    deviceId: 'device-1',
    allocateNextLogicalCounter: () => 1,
    nowIsoUtc: () => TS,
    generateId: () => 'id-1',
    ...over,
  };
  return { ports, calls };
}

const spec = (over: Partial<EntitySaveSpec<Row, { id?: string; label: string }>> = {}): EntitySaveSpec<Row, { id?: string; label: string }> => ({
  entityType: 'cage',
  readRows: rowsOf,
  build: (draft, base) => ({ ...base, label: draft.label }),
  persist: async () => {},
  describe: (row) => `Saved ${row.label}`,
  failureLabel: (row) => `save ${row.label}`,
  ...over,
});

describe('entity CRUD controller partial-write recovery', () => {
  it('does not fail when the resync itself throws after a partial save', async () => {
    const { ports, calls } = makePorts({
      recordOutboxOps: async () => {
        throw new Error('outbox failed after persist');
      },
      reloadFromAdapter: async () => {
        throw new Error('reload failed too');
      },
    });

    const result = await saveEntityRecord(ports, spec(), { label: 'Doe' });

    expect(result).toBeNull();
    expect(calls).toEqual(['partial:save Doe']);
  });

  it('does not fail when the resync throws after a partial delete', async () => {
    const { ports, calls } = makePorts({
      recordOutboxOps: async () => {
        throw new Error('outbox failed after remove');
      },
      reloadFromAdapter: async () => {
        throw new Error('reload failed too');
      },
    });
    const deleteSpec: EntityDeleteSpec<Row> = {
      entityType: 'cage',
      readRows: rowsOf,
      remove: vi.fn(async () => {}),
      failureLabel: 'delete Doe',
    };

    await deleteEntityRecord(ports, deleteSpec, 'r1');

    expect(deleteSpec.remove).toHaveBeenCalledWith('r1');
    expect(calls).toEqual(['partial:delete Doe']);
  });
});
