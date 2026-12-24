import { describe, expect, it, vi } from 'vitest';
import type { WorkspaceSettings, WorkspaceSnapshot } from '../../domain/models';
import { makeEmptySnapshot } from '../../domain/__tests__/testFixtures';
import {
  togglePinSpeciesLandingAction,
  updateSettingsAction,
  updateSettingsInternalAction,
  type SettingsActionDeps,
} from '../workspaceStore/useSettingsActions';

function createDeps(snapshot: WorkspaceSnapshot | null = makeEmptySnapshot()) {
  const saved: WorkspaceSettings[] = [];
  const renderUpdates: Array<(prev: WorkspaceSnapshot | null) => WorkspaceSnapshot | null> = [];
  const recordOutboxOps = vi.fn(async () => {});
  const setPedigreeGenerations = vi.fn();
  const notify = vi.fn();
  const reportPersistenceFailure = vi.fn();
  const deps: SettingsActionDeps = {
    enqueueStoreMutation: async (task) => task(),
    snapshotRef: { current: snapshot },
    setSnapshot: (updater) => {
      renderUpdates.push(updater as (prev: WorkspaceSnapshot | null) => WorkspaceSnapshot | null);
    },
    adapterRef: {
      current: {
        saveSettings: async (next) => {
          saved.push(next);
        },
      },
    },
    deviceId: 'device-test',
    nextEntityRev: (_id, rev) => (rev ?? 0) + 1,
    allocateNextLogicalCounter: () => 1,
    recordOutboxOps,
    setPedigreeGenerations,
    notify,
    reportPersistenceFailure,
  };
  return {
    deps,
    saved,
    renderUpdates,
    recordOutboxOps,
    setPedigreeGenerations,
    notify,
    reportPersistenceFailure,
  };
}

describe('updateSettingsInternalAction', () => {
  it('persists the patch, bumps the revision and records the field diff', async () => {
    const snapshot = makeEmptySnapshot();
    const h = createDeps(snapshot);

    await updateSettingsInternalAction(h.deps, { defaultSpecies: 'Sheep' });

    const saved = h.saved[0];
    expect(saved.defaultSpecies).toBe('Sheep');
    expect(saved._rev).toBe((snapshot.settings._rev ?? 0) + 1);
    expect(typeof saved.updatedAt).toBe('string');
    expect(h.recordOutboxOps).toHaveBeenCalledTimes(1);
    expect((h.recordOutboxOps.mock.calls[0] as unknown as [unknown[]])[0].length).toBeGreaterThan(0);
    expect(h.deps.snapshotRef.current?.settings.defaultSpecies).toBe('Sheep');
    expect(h.renderUpdates).toHaveLength(1);
    expect(h.notify).toHaveBeenCalledWith('Workspace preferences saved locally.');
  });

  it('stays quiet when the caller asks for silence', async () => {
    const h = createDeps();

    await updateSettingsInternalAction(h.deps, { defaultSpecies: 'Sheep' }, {
      silent: true,
    });

    expect(h.saved).toHaveLength(1);
    expect(h.notify).not.toHaveBeenCalled();
  });

  it('mirrors a defaultGenerations patch into the pedigree depth state', async () => {
    const h = createDeps();

    await updateSettingsInternalAction(h.deps, { defaultGenerations: 4 });

    expect(h.setPedigreeGenerations).toHaveBeenCalledWith(4);
  });

  it('reports a failed save and leaves the snapshot alone', async () => {
    const snapshot = makeEmptySnapshot();
    const h = createDeps(snapshot);
    h.deps.adapterRef.current = {
      saveSettings: async () => {
        throw new Error('quota');
      },
    };

    await expect(updateSettingsInternalAction(h.deps, { defaultSpecies: 'Sheep' })).resolves.toBe(
      false
    );

    expect(h.reportPersistenceFailure).toHaveBeenCalledWith(
      'save workspace preferences',
      expect.any(Error)
    );
    expect(h.recordOutboxOps).not.toHaveBeenCalled();
    expect(h.deps.snapshotRef.current).toBe(snapshot);
    expect(h.renderUpdates).toHaveLength(0);
  });

  it('updateSettingsInternalAction does nothing without a loaded snapshot', async () => {
    const h = createDeps(null);

    await updateSettingsInternalAction(h.deps, { defaultSpecies: 'Sheep' });

    expect(h.saved).toHaveLength(0);
    expect(h.notify).not.toHaveBeenCalled();
  });
});

describe('updateSettingsAction', () => {
  it('runs through the write queue', async () => {
    const h = createDeps();
    const queued: string[] = [];
    h.deps.enqueueStoreMutation = async (task) => {
      queued.push('queued');
      return task();
    };

    await updateSettingsAction(h.deps, { locale: 'en-GB' } as Partial<WorkspaceSettings>);

    expect(queued).toEqual(['queued']);
    expect(h.saved).toHaveLength(1);
  });
});

describe('togglePinSpeciesLandingAction', () => {
  it('pins an unpinned species and says so once', async () => {
    const h = createDeps();

    await togglePinSpeciesLandingAction(h.deps, 'Sheep');

    expect(h.saved[0].pinnedLandingSpecies).toBe('Sheep');
    expect(h.notify).toHaveBeenCalledTimes(1);
    expect(h.notify).toHaveBeenCalledWith('Pinned Sheep hub as your startup landing page.');
  });

  it('clears the pin when the same species is pinned again in another case', async () => {
    const snapshot = makeEmptySnapshot();
    snapshot.settings.pinnedLandingSpecies = 'sheep';
    const h = createDeps(snapshot);

    await togglePinSpeciesLandingAction(h.deps, 'Sheep');

    expect(h.saved[0].pinnedLandingSpecies).toBe('');
    expect(h.notify).toHaveBeenCalledWith(
      'Unpinned startup species — app will open on All-Species Home.'
    );
  });

  it('togglePinSpeciesLandingAction does nothing without a loaded snapshot', async () => {
    const h = createDeps(null);

    await togglePinSpeciesLandingAction(h.deps, 'Sheep');

    expect(h.saved).toHaveLength(0);
    expect(h.notify).not.toHaveBeenCalled();
  });

  it('does not report a pin when the settings save is refused', async () => {
    const h = createDeps();
    h.deps.adapterRef.current = {
      saveSettings: async () => {
        throw new Error('quota');
      },
    };

    await togglePinSpeciesLandingAction(h.deps, 'Sheep');

    expect(h.reportPersistenceFailure).toHaveBeenCalledWith(
      'save workspace preferences',
      expect.any(Error)
    );
    expect(h.notify).not.toHaveBeenCalled();
  });
});
