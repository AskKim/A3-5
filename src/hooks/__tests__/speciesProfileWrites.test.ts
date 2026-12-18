import { describe, expect, it, vi } from 'vitest';
import type { SpeciesProfile, WorkspaceSnapshot } from '../../domain/models';
import { makeAnimal, makeEmptySnapshot, makeSpeciesProfile } from '../../domain/__tests__/testFixtures';
import {
  deleteSpeciesProfileAction,
  saveAllSpeciesMemoAction,
  saveSpeciesMemoAction,
  updateSpeciesTargetWeightCurveAction,
  type SpeciesProfileWriteDeps,
} from '../workspaceStore/useSpeciesProfileWrites';

function createDeps(snapshot: WorkspaceSnapshot = makeEmptySnapshot()) {
  const saved: SpeciesProfile[] = [];
  const deleted: string[] = [];
  const recordOutboxOps = vi.fn(async () => {});
  const reloadFromAdapter = vi.fn(async () => {});
  const saveSafetyRollingBackup = vi.fn(async () => {});
  const updateSettingsInternal = vi.fn(async () => {});
  const active: string[] = [];
  const goHome = vi.fn();
  const notify = vi.fn();
  const reportPersistenceFailure = vi.fn();
  const deps: SpeciesProfileWriteDeps = {
    enqueueStoreMutation: async (task) => task(),
    snapshotRef: { current: snapshot },
    adapterRef: {
      current: {
        saveSpeciesProfile: async (profile) => {
          saved.push(profile);
        },
        deleteSpeciesProfile: async (id) => {
          deleted.push(id);
        },
      },
    },
    deviceId: 'device-test',
    nextEntityRev: (_id, rev) => (rev ?? 0) + 1,
    allocateNextLogicalCounter: () => 1,
    recordOutboxOps,
    reloadFromAdapter,
    notify,
    reportPersistenceFailure,
    saveSafetyRollingBackup,
    updateSettingsInternal,
    activeSpeciesName: 'Rabbit',
    setActiveSpeciesName: (name) => {
      active.push(name);
    },
    goHome,
  };
  return {
    deps,
    snapshot,
    saved,
    deleted,
    recordOutboxOps,
    reloadFromAdapter,
    saveSafetyRollingBackup,
    updateSettingsInternal,
    active,
    goHome,
    notify,
    reportPersistenceFailure,
  };
}

describe('updateSpeciesTargetWeightCurveAction', () => {
  it('saves the normalised curve, records the diff and reports the point count', async () => {
    const h = createDeps();
    const rabbit = h.snapshot.speciesProfiles[0];

    const ok = await updateSpeciesTargetWeightCurveAction(h.deps, rabbit.id, [
      { ageDays: 90, weightGrams: 2600 },
      { ageDays: 30, weightGrams: 1200 },
    ]);

    expect(ok).toBe(true);
    expect(h.saved[0].targetWeightCurve?.map((p) => p.ageDays)).toEqual([30, 90]);
    expect(h.saved[0]._rev).toBe((rabbit._rev ?? 0) + 1);
    expect(h.recordOutboxOps).toHaveBeenCalledTimes(1);
    expect(h.reloadFromAdapter).toHaveBeenCalledTimes(1);
    expect(h.notify).toHaveBeenCalledWith('Saved 2 target weight goal points for Rabbit.');
  });

  it('says "cleared" for an empty curve', async () => {
    const h = createDeps();
    const rabbit = h.snapshot.speciesProfiles[0];

    await updateSpeciesTargetWeightCurveAction(h.deps, rabbit.id, []);

    expect(h.saved[0].targetWeightCurve).toEqual([]);
    expect(h.notify).toHaveBeenCalledWith('Cleared target weight curve for Rabbit.');
  });

  it('returns false without writing for an unknown species', async () => {
    const h = createDeps();

    const ok = await updateSpeciesTargetWeightCurveAction(h.deps, 'species-nope', []);

    expect(ok).toBe(false);
    expect(h.saved).toHaveLength(0);
  });

  it('returns false and reports a rejected write', async () => {
    const h = createDeps();
    const rabbit = h.snapshot.speciesProfiles[0];
    h.deps.adapterRef.current = {
      saveSpeciesProfile: async () => {
        throw new Error('quota');
      },
      deleteSpeciesProfile: async () => {},
    };

    const ok = await updateSpeciesTargetWeightCurveAction(h.deps, rabbit.id, []);

    expect(ok).toBe(false);
    expect(h.reportPersistenceFailure).toHaveBeenCalledWith(
      'update Rabbit target weight curve',
      expect.any(Error)
    );
  });
});

describe('saveSpeciesMemoAction', () => {
  it('writes the sanitised memo and notifies', async () => {
    const h = createDeps();
    const rabbit = h.snapshot.speciesProfiles[0];

    await saveSpeciesMemoAction(h.deps, rabbit.id, 'Needs \u0007a heat lamp in winter');

    expect(h.saved[0].memoText).toBe('Needs a heat lamp in winter');
    expect(typeof h.saved[0].memoUpdatedAt).toBe('string');
    expect(h.notify).toHaveBeenCalledWith('Rabbit memo pad saved.');
  });

  it('stays silent on request', async () => {
    const h = createDeps();
    const rabbit = h.snapshot.speciesProfiles[0];

    await saveSpeciesMemoAction(h.deps, rabbit.id, 'note', { silent: true });

    expect(h.saved).toHaveLength(1);
    expect(h.notify).not.toHaveBeenCalled();
  });

  it('reports a refused memo write without telling the keeper it saved', async () => {
    const h = createDeps();
    const rabbit = h.snapshot.speciesProfiles[0];
    h.deps.adapterRef.current = {
      saveSpeciesProfile: async () => {
        throw new Error('quota');
      },
      deleteSpeciesProfile: async () => {},
    };

    await saveSpeciesMemoAction(h.deps, rabbit.id, 'Needs a heat lamp');

    expect(h.reportPersistenceFailure).toHaveBeenCalledWith(
      'save Rabbit memo pad',
      expect.any(Error)
    );
    expect(h.notify).not.toHaveBeenCalled();
    expect(h.reloadFromAdapter).not.toHaveBeenCalled();
  });

  it('does not rewrite an unchanged memo', async () => {
    const snapshot = makeEmptySnapshot();
    snapshot.speciesProfiles[0] = { ...snapshot.speciesProfiles[0], memoText: 'unchanged' };
    const h = createDeps(snapshot);

    await saveSpeciesMemoAction(h.deps, snapshot.speciesProfiles[0].id, 'unchanged');

    expect(h.saved).toHaveLength(0);
  });
});

describe('saveAllSpeciesMemoAction', () => {
  it('writes the shared memo to settings without touching species pads', async () => {
    const snapshot = makeEmptySnapshot();
    snapshot.speciesProfiles[0] = {
      ...snapshot.speciesProfiles[0],
      memoText: 'Rabbit only note',
    };
    const h = createDeps(snapshot);

    await saveAllSpeciesMemoAction(h.deps, 'Shared \u0007note');

    expect(h.updateSettingsInternal).toHaveBeenCalledWith(
      {
        allSpeciesMemoText: 'Shared note',
        allSpeciesMemoUpdatedAt: expect.any(String),
      },
      { silent: true }
    );
    expect(h.saved).toHaveLength(0);
    expect(h.notify).toHaveBeenCalledWith('All species memo pad saved.');
  });

  it('does not rewrite an unchanged shared memo and stays silent on request', async () => {
    const snapshot = makeEmptySnapshot();
    snapshot.settings = { ...snapshot.settings, allSpeciesMemoText: 'unchanged' };
    const h = createDeps(snapshot);

    await saveAllSpeciesMemoAction(h.deps, 'unchanged');
    expect(h.updateSettingsInternal).not.toHaveBeenCalled();

    await saveAllSpeciesMemoAction(h.deps, 'changed', { silent: true });
    expect(h.updateSettingsInternal).toHaveBeenCalledTimes(1);
    expect(h.notify).not.toHaveBeenCalled();
  });
});

describe('deleteSpeciesProfileAction', () => {
  it('refuses a species that still has records', async () => {
    const snapshot = makeEmptySnapshot();
    snapshot.animals = [makeAnimal('animal-1', { species: 'Rabbit' })];
    const h = createDeps(snapshot);

    await deleteSpeciesProfileAction(h.deps, snapshot.speciesProfiles[0]);

    expect(h.deleted).toHaveLength(0);
    expect(h.notify).toHaveBeenCalledWith(
      'Only empty species can be fully removed (Rabbit still has 1 record).'
    );
  });

  it('refuses to remove the last species', async () => {
    const snapshot = makeEmptySnapshot({ speciesProfiles: [makeSpeciesProfile('Rabbit')] });
    const h = createDeps(snapshot);

    await deleteSpeciesProfileAction(h.deps, snapshot.speciesProfiles[0]);

    expect(h.deleted).toHaveLength(0);
    expect(h.notify).toHaveBeenCalledWith('At least one species must stay in this app.');
  });

  it('takes a safety snapshot, deletes, clears the pin and moves the active species home', async () => {
    const snapshot = makeEmptySnapshot();
    snapshot.settings.pinnedLandingSpecies = 'Rabbit';
    const h = createDeps(snapshot);
    const rabbit = snapshot.speciesProfiles[0];

    await deleteSpeciesProfileAction(h.deps, rabbit);

    expect(h.saveSafetyRollingBackup).toHaveBeenCalledTimes(1);
    expect(h.deleted).toEqual([rabbit.id]);
    expect(h.updateSettingsInternal).toHaveBeenCalledWith(
      { pinnedLandingSpecies: '' },
      { silent: true }
    );
    expect(h.reloadFromAdapter).toHaveBeenCalledTimes(1);
    expect(h.active).toEqual(['Sheep']);
    expect(h.goHome).toHaveBeenCalledTimes(1);
    expect(h.notify).toHaveBeenCalledWith('Rabbit removed from configured species.');
  });

  it('reports a refused species removal and keeps the species listed', async () => {
    const snapshot = makeEmptySnapshot();
    const h = createDeps(snapshot);
    const rabbit = snapshot.speciesProfiles[0];
    h.deps.adapterRef.current = {
      saveSpeciesProfile: async () => {},
      deleteSpeciesProfile: async () => {
        throw new Error('quota');
      },
    };

    await deleteSpeciesProfileAction(h.deps, rabbit);

    expect(h.reportPersistenceFailure).toHaveBeenCalledWith(
      'remove Rabbit species',
      expect.any(Error)
    );
    expect(h.deleted).toHaveLength(0);
    expect(h.reloadFromAdapter).not.toHaveBeenCalled();
    expect(h.goHome).not.toHaveBeenCalled();
    expect(h.notify).not.toHaveBeenCalled();
  });

  it('leaves the active species alone when another one was removed', async () => {
    const snapshot = makeEmptySnapshot();
    const h = createDeps(snapshot);
    const sheep = snapshot.speciesProfiles[1];

    await deleteSpeciesProfileAction(h.deps, sheep);

    expect(h.deleted).toEqual([sheep.id]);
    expect(h.active).toEqual([]);
    expect(h.goHome).not.toHaveBeenCalled();
  });
});
